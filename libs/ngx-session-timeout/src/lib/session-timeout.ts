import { DOCUMENT, isPlatformBrowser } from '@angular/common'
import {
  computed,
  DestroyRef,
  EnvironmentProviders,
  ErrorHandler,
  inject,
  Injector,
  makeEnvironmentProviders,
  NgZone,
  PLATFORM_ID,
  runInInjectionContext,
  signal,
  untracked
} from '@angular/core'
import { RecordStorage } from './record-storage'
import {
  EndedRecord,
  isBehind,
  isEnded,
  latestRecord,
  RunningRecord,
  SessionRecord,
  sessionTimes,
  withoutFutureTimes
} from './session-record'
import {
  resolveSettings,
  SessionActivitySource,
  SessionEndReason,
  SessionSettings,
  SessionState,
  SessionTimeoutConfig
} from './session-timeout.config'
import { warn } from './warn'

interface SessionStatus {
  state: SessionState
  remaining: number | null
  endReason: SessionEndReason | null
  canExtend: boolean
}

const MOVE_EVENTS = ['pointermove', 'mousemove']
const MAX_RECHECK_DELAY_MS = 30_000
const MIN_KEEPALIVE_GAP_MS = 1000

const STOPPED: SessionStatus = {
  state: 'stopped',
  remaining: null,
  endReason: null,
  canExtend: false
}

export class SessionTimeout {
  private readonly injector = inject(Injector)
  private readonly errorHandler = inject(ErrorHandler)
  private readonly zone = inject(NgZone)
  /** `null` on the server and after destroy, where nothing runs. */
  private window = isPlatformBrowser(inject(PLATFORM_ID))
    ? inject(DOCUMENT).defaultView
    : null

  // Without the comparison every counted activity would schedule change detection.
  private readonly status = signal(STOPPED, { equal: isSameStatus })

  readonly state = computed(() => this.status().state)
  /** Whole seconds to the end, `null` while nothing counts down. */
  readonly remaining = computed(() => this.status().remaining)
  readonly endReason = computed(() => this.status().endReason)
  /** `false` when `maxSession` is what ends the session. */
  readonly canExtend = computed(() => this.status().canExtend)

  private readonly storage: RecordStorage | null
  private settings: SessionSettings
  private record: SessionRecord | null = null
  private listeners?: AbortController
  private timer?: ReturnType<typeof setTimeout>
  private lastPosition?: string
  private isResuming = false

  constructor(config: SessionTimeoutConfig) {
    this.settings = resolveSettings(config)
    this.storage = this.window && new RecordStorage(this.window, this.settings)

    inject(DestroyRef).onDestroy(() => {
      this.stopWatching()
      this.storage?.release()
      this.window = null
    })
  }

  /** Begins a new session. Call it after every login. */
  start(): void {
    if (!this.window) {
      return
    }

    const now = Date.now()
    const previousStart = this.readLatest()?.startedAt ?? 0

    // Tabs tell two sessions apart by startedAt, so it must grow with every login.
    const startedAt = Math.max(now, previousStart + 1)

    const record = { startedAt, lastActivity: now, lastKeepalive: now }

    this.record = record
    this.storage?.writeStart(record)
    this.startWatching()
  }

  /**
   * Continues the stored session, or ends it when its time has passed. After an end it waits for
   * a login in another tab. Begins a session when nothing is stored.
   */
  resume(): void {
    const latest = this.readLatest()

    if (!latest) {
      this.start()
      return
    }

    // An end stays out of the record until update() has told the app about it.
    if (!isEnded(latest)) {
      this.record = latest
    }

    this.isResuming = true

    try {
      this.startWatching()
    } finally {
      this.isResuming = false
    }
  }

  /** Keeps the user signed in, also when `resumeOnActivity` is `false`. */
  extend(): void {
    const running = this.update()

    if (running) {
      this.callKeepalive(this.saveActivity(running), MIN_KEEPALIVE_GAP_MS)
    }
  }

  /** Counts as user activity. Unlike `extend()` it follows `resumeOnActivity`. */
  reportActivity(): void {
    this.onActivity()
  }

  /** Stops watching in this tab. The session goes on in the other tabs. */
  stop(): void {
    if (this.currentState() !== 'ended') {
      this.status.set(STOPPED)
    }

    this.stopWatching()
  }

  /** Ends the session in every tab. Call it at logout. */
  endSession(): void {
    this.update()

    const record = this.readLatest()

    if (this.window && record && !isEnded(record)) {
      this.saveEnd({ startedAt: record.startedAt, reason: 'signedOut' })
    }
  }

  /** Changes the settings in this tab. They apply to the running session at once. */
  configure(
    changes: Partial<Omit<SessionTimeoutConfig, 'name' | 'storage'>>
  ): void {
    this.settings = resolveSettings(changes, this.settings)

    if (this.listeners) {
      this.startWatching()
    }
  }

  private startWatching(): void {
    this.stopWatching()
    this.zone.runOutsideAngular(() => this.addListeners())
    this.update()
  }

  private stopWatching(): void {
    const listeners = this.listeners

    clearTimeout(this.timer)
    this.listeners = undefined
    listeners?.abort()
  }

  private addListeners(): void {
    if (!this.window) {
      return
    }

    this.listeners = new AbortController()

    const stopSignal = this.listeners.signal
    const options = { signal: stopSignal }
    const recheck = () => this.recheck()

    for (const event of this.settings.events) {
      this.window.addEventListener(event, this.onActivity, {
        ...options,
        capture: true,
        passive: true
      })
    }

    this.window.addEventListener('storage', this.onStorage, options)
    this.window.addEventListener('focus', recheck, options)
    this.window.addEventListener('pageshow', recheck, options)
    this.window.document.addEventListener('visibilitychange', recheck, options)

    for (const source of this.settings.sources) {
      this.connectSource(source, stopSignal)
    }
  }

  private connectSource(
    source: SessionActivitySource,
    stopSignal: AbortSignal
  ): void {
    try {
      const cleanup = untracked(() =>
        runInInjectionContext(this.injector, () =>
          source(() => this.reportActivity())
        )
      )

      // A source may report while it connects, and that report can end the session.
      if (stopSignal.aborted) {
        cleanup()
      } else {
        stopSignal.addEventListener('abort', () => cleanup())
      }
    } catch (error) {
      this.errorHandler.handleError(error)
    }
  }

  private readonly onActivity = (event?: Event): void => {
    if (event && this.isRepeatedPosition(event)) {
      this.update()
      return
    }

    if (!this.listeners || !this.record || isEnded(this.record)) {
      return
    }

    const { throttleMs, isActivity, resumeOnActivity } = this.settings
    const sinceActivity = Date.now() - this.record.lastActivity
    const isThrottled = sinceActivity >= 0 && sinceActivity < throttleMs

    if (isThrottled || (event && !isActivity(event))) {
      return
    }

    // The first event after sleep arrives before the timer, so the deadline comes first.
    const running = this.update()
    const wasActive = this.currentState() === 'active'

    if (!running || (!wasActive && !resumeOnActivity)) {
      return
    }

    // Each activity moves the timer of an overdue call, so the activity itself has to make the call.
    this.callKeepalive(
      this.saveActivity(running),
      wasActive ? this.keepaliveInterval() : MIN_KEEPALIVE_GAP_MS
    )
  }

  // Browsers send move events without a move when the layout shifts under the pointer.
  private isRepeatedPosition(event: Event): boolean {
    if (!MOVE_EVENTS.includes(event.type)) {
      return false
    }

    const { screenX, screenY } = event as MouseEvent
    const position = `${screenX},${screenY}`
    const hasMoved = !!this.lastPosition && this.lastPosition !== position

    this.lastPosition = position
    return !hasMoved
  }

  private readonly onStorage = (event: StorageEvent): void => {
    this.update(this.storage?.readChange(event) ?? null)
  }

  private recheck(): void {
    this.callKeepalive(this.update(), this.keepaliveInterval())
  }

  private keepaliveInterval(): number {
    const { keepalive } = this.settings

    return keepalive
      ? Math.max(keepalive.every * 1000, MIN_KEEPALIVE_GAP_MS)
      : Infinity
  }

  private saveActivity(running: RunningRecord): RunningRecord | null {
    this.save({ ...running, lastActivity: Date.now() })
    return this.update()
  }

  /** Does nothing when any tab made the last call less than `gap` milliseconds ago. */
  private async callKeepalive(
    running: RunningRecord | null,
    gap: number
  ): Promise<void> {
    const { keepalive } = this.settings

    if (!keepalive || !this.isKeepaliveDue(running, gap)) {
      return
    }

    await this.storage?.runInOneTab(async () => {
      const latest = this.update()

      if (this.isKeepaliveDue(latest, gap)) {
        this.save({ ...latest, lastKeepalive: Date.now() })

        if (this.update()) {
          await this.runCallback(keepalive.run)
        }
      }
    })
  }

  private isKeepaliveDue(
    running: RunningRecord | null,
    gap: number
  ): running is RunningRecord {
    return (
      !!running &&
      this.currentState() === 'active' &&
      Date.now() - running.lastKeepalive >= gap
    )
  }

  /** Returns `null` when the session is not watched or has just ended. */
  private update(change: SessionRecord | null = null): RunningRecord | null {
    if (!this.listeners) {
      return null
    }

    const stored = this.storage?.read() ?? null
    const latest = latestRecord(latestRecord(this.record, change), stored)

    if (!latest) {
      return null
    }

    if (isEnded(latest)) {
      const isTold = latest === this.record

      if (isTold) {
        this.scheduleRecheck(Infinity)
      } else {
        this.end(latest)
      }

      return null
    }

    const now = Date.now()
    const running = withoutFutureTimes(latest, now)
    const times = sessionTimes(running, this.settings, now)

    this.record = running

    if (running !== latest || isBehind(stored, running)) {
      this.storage?.writeStart(running)
    }

    if (times.state === 'ended') {
      this.saveEnd({ startedAt: running.startedAt, reason: times.reason })
      return null
    }

    let keepaliveAt = Infinity

    if (times.state === 'active') {
      const dueAt = running.lastKeepalive + this.keepaliveInterval()

      // An overdue call may be running in another tab, a timer of zero would spin until it is done.
      keepaliveAt = dueAt > now ? dueAt : now + MIN_KEEPALIVE_GAP_MS
    }

    this.scheduleRecheck(Math.min(times.nextChangeAt, keepaliveAt) - now)
    this.status.set({
      state: times.state,
      remaining: times.remaining,
      endReason: null,
      canExtend: times.reason !== 'maxSession'
    })
    return running
  }

  // Timers stand still while a computer sleeps, so a long one would end the session late.
  private scheduleRecheck(delay: number): void {
    clearTimeout(this.timer)

    if (delay < Infinity || this.storage?.isSilent) {
      this.zone.runOutsideAngular(() => {
        this.timer = setTimeout(
          () => this.recheck(),
          Math.min(delay, MAX_RECHECK_DELAY_MS)
        )
      })
    }
  }

  private saveEnd(record: EndedRecord): void {
    this.save(record)
    this.end(record)
  }

  private end(record: EndedRecord): void {
    const { reason } = record

    this.record = record
    this.status.set({
      state: 'ended',
      remaining: null,
      endReason: reason,
      canExtend: false
    })
    this.stopWatching()

    // The app may know about a login in another tab before its session arrives here.
    if (this.isResuming) {
      this.startWatching()
    }

    this.runCallback(() => this.settings.onEnd(reason))
  }

  private async runCallback(callback: () => unknown): Promise<void> {
    try {
      const result = await untracked(() =>
        this.zone.run(() => runInInjectionContext(this.injector, callback))
      )

      if (isSubscribable(result)) {
        warn('A callback returned an Observable, which nobody subscribes to.')
      }
    } catch (error) {
      this.errorHandler.handleError(error)
    }
  }

  // An effect that calls these methods must not depend on the state they change.
  private currentState(): SessionState {
    return untracked(this.status).state
  }

  private readLatest(): SessionRecord | null {
    return latestRecord(this.record, this.storage?.read() ?? null)
  }

  private save(record: SessionRecord): void {
    this.record = record
    this.storage?.write(record)
  }
}

export function provideSessionTimeout(
  config: SessionTimeoutConfig
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: SessionTimeout, useFactory: () => new SessionTimeout(config) }
  ])
}

function isSubscribable(value: unknown): boolean {
  return typeof value === 'object' && !!value && 'subscribe' in value
}

function isSameStatus(a: SessionStatus, b: SessionStatus): boolean {
  return (
    a.state === b.state &&
    a.remaining === b.remaining &&
    a.endReason === b.endReason &&
    a.canExtend === b.canExtend
  )
}
