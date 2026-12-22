import {
  SessionEndReason,
  SessionSettings,
  SessionState
} from './session-timeout.config'

export interface RunningRecord {
  startedAt: number
  lastActivity: number
  lastKeepalive: number
}

export interface EndedRecord {
  startedAt: number
  reason: SessionEndReason
}

export type SessionRecord = RunningRecord | EndedRecord

export interface SessionTimes {
  state: Exclude<SessionState, 'stopped'>
  reason: SessionEndReason
  remaining: number | null
  nextChangeAt: number
}

const END_REASONS: readonly unknown[] = ['idle', 'maxSession', 'signedOut']

export function isEnded(record: SessionRecord): record is EndedRecord {
  return 'reason' in record
}

export function parseRecord(value: string | null): SessionRecord | null {
  if (!value) {
    return null
  }

  try {
    const record = JSON.parse(value)
    const isValid =
      Number.isFinite(record.startedAt) &&
      (isEnded(record)
        ? END_REASONS.includes(record.reason)
        : Number.isFinite(record.lastActivity) &&
          Number.isFinite(record.lastKeepalive))

    return isValid ? record : null
  } catch {
    return null
  }
}

/** Tabs that hear of changes in a different order still agree whether the session runs. */
export function latestRecord(
  known: SessionRecord | null,
  other: SessionRecord | null
): SessionRecord | null {
  if (!known || !other) {
    return known ?? other
  }

  if (known.startedAt !== other.startedAt) {
    return known.startedAt > other.startedAt ? known : other
  }

  if (isEnded(known)) {
    return known
  }

  if (isEnded(other)) {
    return other
  }

  return {
    startedAt: known.startedAt,
    lastActivity: Math.max(known.lastActivity, other.lastActivity),
    lastKeepalive: Math.max(known.lastKeepalive, other.lastKeepalive)
  }
}

/** Tabs that write at the same moment can overwrite a newer login, activity or keepalive, and an app can clear the storage. */
export function isBehind(
  stored: SessionRecord | null,
  running: RunningRecord
): boolean {
  return (
    !stored ||
    stored.startedAt < running.startedAt ||
    (!isEnded(stored) &&
      (stored.lastActivity < running.lastActivity ||
        stored.lastKeepalive < running.lastKeepalive))
  )
}

/** A clock set back leaves times in the future, which would keep the session active. */
export function withoutFutureTimes(
  record: RunningRecord,
  now: number
): RunningRecord {
  if (record.lastActivity <= now && record.lastKeepalive <= now) {
    return record
  }

  return {
    startedAt: record.startedAt,
    lastActivity: Math.min(record.lastActivity, now),
    lastKeepalive: Math.min(record.lastKeepalive, now)
  }
}

export function sessionTimes(
  record: RunningRecord,
  { idle, warning, maxSession, tick }: SessionSettings,
  now: number
): SessionTimes {
  const idleAt = record.lastActivity + idle * 1000
  const idleEnd = warning === false ? Infinity : idleAt + warning * 1000
  const maxEnd = record.startedAt + maxSession * 1000
  const endsAt = Math.min(idleEnd, maxEnd)
  const warnsAt = warning === false ? Infinity : endsAt - warning * 1000
  const isEndedByMax = maxEnd < Infinity && maxEnd <= idleEnd

  let state: SessionTimes['state'] = 'active'

  if (now >= endsAt) {
    state = 'ended'
  } else if (now >= warnsAt) {
    state = 'warning'
  } else if (now >= idleAt) {
    state = 'idle'
  }

  const isCounting =
    state === 'warning' ||
    (tick === 'always' && state !== 'ended' && endsAt < Infinity)
  const seconds = Math.ceil((endsAt - now) / 1000)
  const nextSecondAt = isCounting ? endsAt - (seconds - 1) * 1000 : Infinity
  const changes = [idleAt, warnsAt, endsAt, nextSecondAt]

  return {
    state,
    reason: isEndedByMax ? 'maxSession' : 'idle',
    remaining: isCounting ? seconds : null,
    nextChangeAt: Math.min(...changes.filter(time => time > now))
  }
}
