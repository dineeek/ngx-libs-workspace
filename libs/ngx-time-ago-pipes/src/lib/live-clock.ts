import { DOCUMENT, isPlatformBrowser } from '@angular/common'
import {
  computed,
  DestroyRef,
  inject,
  Injectable,
  NgZone,
  PLATFORM_ID,
  untracked
} from '@angular/core'
import { TIME_PIPES_CONFIG } from './time-pipes.config'

const TICK_MS = 1_000
const MAX_DELAY_MS = 30_000

/** One timer for every text on the page. It sleeps while nobody can see the page. */
@Injectable({ providedIn: 'root' })
export class LiveClock {
  private readonly zone = inject(NgZone)
  private readonly document = inject(DOCUMENT)
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID))
  private readonly readTime = inject(TIME_PIPES_CONFIG).now ?? Date.now

  /** What to call for each text, and when. */
  private readonly renewals = new Map<() => void, number>()
  private timer?: ReturnType<typeof setTimeout>
  private wakesAt = Infinity
  private lastRun = -Infinity

  constructor() {
    if (!this.isBrowser) {
      return
    }

    const listeners = new AbortController()
    const options = { signal: listeners.signal }
    const run = () => this.run()

    this.zone.runOutsideAngular(() => {
      this.document.addEventListener('visibilitychange', run, options)
      this.document.defaultView?.addEventListener('pageshow', run, options)
    })

    inject(DestroyRef).onDestroy(() => listeners.abort())
  }

  /**
   * How far the clock is ahead of the one in the computer. It changes only when `now` reads a signal,
   * such as a server time that is known later.
   */
  readonly offset = computed(() => this.readTime() - Date.now())

  now(): number {
    return untracked(this.readTime)
  }

  /** Calls `renew` once, at the first full second after `changesAt`. */
  schedule(renew: () => void, changesAt: number): void {
    if (!this.isBrowser || changesAt === Infinity) {
      this.cancel(renew)
      return
    }

    // On a common tick all texts of the page change together. It is never now, a wrong
    // moment in the past would keep the page busy.
    const tick =
      Math.ceil(Math.max(changesAt, this.now() + 1) / TICK_MS) * TICK_MS

    this.renewals.set(renew, tick)

    if (tick < this.wakesAt) {
      this.wakeAt(tick)
    }
  }

  cancel(renew: () => void): void {
    this.renewals.delete(renew)

    if (!this.renewals.size) {
      this.wakeAt(Infinity)
    }
  }

  private run(): void {
    clearTimeout(this.timer)
    this.wakesAt = Infinity

    if (this.document.hidden) {
      return
    }

    const now = this.now()
    const isSetBack = now < this.lastRun
    const due = [...this.renewals].filter(
      ([, tick]) => tick <= now || isSetBack
    )

    this.lastRun = now

    if (due.length) {
      // Angular 16 and 17 render a changed signal only after something ran in their zone.
      this.zone.run(() => {
        for (const [renew] of due) {
          this.renewals.delete(renew)
          renew()
        }
      })
    }

    let next = Infinity

    for (const tick of this.renewals.values()) {
      next = Math.min(next, tick)
    }

    this.wakeAt(next)
  }

  // Timers stand still while a computer sleeps, so none may be long.
  private wakeAt(tick: number): void {
    clearTimeout(this.timer)
    this.wakesAt = tick

    if (tick < Infinity) {
      this.zone.runOutsideAngular(() => {
        this.timer = setTimeout(
          () => this.run(),
          Math.min(Math.max(tick - this.now(), 0), MAX_DELAY_MS)
        )
      })
    }
  }
}
