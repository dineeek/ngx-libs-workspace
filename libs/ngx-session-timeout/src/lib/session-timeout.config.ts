import { warn } from './warn'

export type SessionState = 'stopped' | 'active' | 'idle' | 'warning' | 'ended'

export type SessionEndReason = 'idle' | 'maxSession' | 'signedOut'

/**
 * Calls `report` on every activity it sees and returns its cleanup, which only disconnects and
 * never calls a method of the session.
 */
export type SessionActivitySource = (report: () => void) => () => void

export type SessionStore = Pick<Storage, 'getItem' | 'setItem'>

export interface SessionKeepalive {
  /** Seconds between two calls while the user is active. */
  readonly every: number
  /** Runs in an injection context. */
  readonly run: () => Promise<unknown>
}

export interface SessionTimeoutConfig {
  /** Seconds without activity before the warning starts. */
  idle: number
  /** Seconds of countdown before the end, default 60. `false` never ends an idle session. */
  warning?: number | false
  /** Seconds from `start()` to the end, whatever the user does. Default `Infinity`, which is off. */
  maxSession?: number
  /** Whether activity during the warning continues the session, default `true`. */
  resumeOnActivity?: boolean
  /** Window events that count as activity. Replaces the default list. */
  events?: readonly (keyof WindowEventMap)[]
  /** Return `false` to ignore an event. */
  isActivity?: (event: Event) => boolean
  /** Activity from outside the page, such as an iframe or a running upload. */
  sources?: readonly SessionActivitySource[]
  /** Milliseconds in which repeated activity counts once, default 500. */
  throttleMs?: number
  /** Default `'local'`, which all tabs share. */
  storage?: 'local' | 'session' | 'memory' | SessionStore
  /** Separates two sessions on one origin, default `'default'`. */
  name?: string
  /** When `remaining` counts down, default `'warning'`. */
  tick?: 'warning' | 'always'
  /** `false` turns it off again in `configure()`. */
  keepalive?: SessionKeepalive | false
  /** Runs in an injection context, in every tab that watches the session. */
  onEnd?: (reason: SessionEndReason) => unknown
}

export type SessionSettings = Required<SessionTimeoutConfig>

const MIN_WARNING_SECONDS = 20

const DEFAULTS: SessionSettings = {
  idle: 0,
  warning: 60,
  maxSession: Infinity,
  resumeOnActivity: true,
  events: [
    'pointerdown',
    'pointermove',
    'keydown',
    'click',
    'wheel',
    'touchmove'
  ],
  isActivity: () => true,
  sources: [],
  throttleMs: 500,
  storage: 'local',
  name: 'default',
  tick: 'warning',
  keepalive: false,
  onEnd: () => undefined
}

/** A setting that is missing or `undefined` keeps its current value. */
export function resolveSettings(
  config: Partial<SessionTimeoutConfig>,
  current = DEFAULTS
): SessionSettings {
  const {
    idle = current.idle,
    warning = current.warning,
    maxSession = current.maxSession,
    resumeOnActivity = current.resumeOnActivity,
    events = current.events,
    isActivity = current.isActivity,
    sources = current.sources,
    throttleMs = current.throttleMs,
    storage = current.storage,
    name = current.name,
    tick = current.tick,
    keepalive = current.keepalive,
    onEnd = current.onEnd
  } = config
  const periods = [idle, maxSession, keepalive ? keepalive.every : Infinity]

  if (!periods.every(seconds => seconds > 0)) {
    throw new Error(
      'ngx-session-timeout: idle, maxSession and keepalive.every must be above 0.'
    )
  }

  if (warning !== false && !(warning >= 0 && warning < Infinity)) {
    throw new Error(
      'ngx-session-timeout: warning must be false or a finite number from 0.'
    )
  }

  if (!(throttleMs >= 0 && throttleMs < idle * 1000)) {
    throw new Error(
      'ngx-session-timeout: throttleMs must be 0 or more and below idle.'
    )
  }

  if (warning && warning < MIN_WARNING_SECONDS) {
    warn('WCAG 2.2.1 asks for a warning of at least 20 seconds.')
  }

  return {
    idle,
    warning,
    maxSession,
    resumeOnActivity,
    events,
    isActivity,
    sources,
    throttleMs,
    storage,
    name,
    tick,
    keepalive,
    onEnd
  }
}
