import {
  latestRecord,
  parseRecord,
  RunningRecord,
  sessionTimes
} from './session-record'
import { resolveSettings, SessionTimeoutConfig } from './session-timeout.config'

const START = 1_000_000
const CONFIG: SessionTimeoutConfig = { idle: 100, warning: 20 }

const running = (changes: Partial<RunningRecord> = {}): RunningRecord => ({
  startedAt: START,
  lastActivity: START,
  lastKeepalive: START,
  ...changes
})

const timesAfter = (
  seconds: number,
  config: Partial<SessionTimeoutConfig> = {},
  record = running()
) =>
  sessionTimes(
    record,
    resolveSettings({ ...CONFIG, ...config }),
    START + seconds * 1000
  )

describe('sessionTimes', () => {
  it.each([
    [0, 'active'],
    [99.999, 'active'],
    [100, 'warning'],
    [119.999, 'warning'],
    [120, 'ended'],
    [90_000, 'ended']
  ])('after %s seconds of silence the state is %s', (seconds, state) => {
    expect(timesAfter(seconds).state).toBe(state)
  })

  it('warns for 60 seconds by default', () => {
    expect(timesAfter(159, { warning: undefined }).state).toBe('warning')
    expect(timesAfter(160, { warning: undefined }).state).toBe('ended')
  })

  it('counts whole seconds, from the full warning to one', () => {
    expect(timesAfter(100).remaining).toBe(20)
    expect(timesAfter(100.001).remaining).toBe(20)
    expect(timesAfter(101).remaining).toBe(19)
    expect(timesAfter(119.999).remaining).toBe(1)
  })

  it('has no remaining time while nothing counts down', () => {
    expect(timesAfter(50).remaining).toBeNull()
    expect(timesAfter(120).remaining).toBeNull()
  })

  it('counts from the start with tick always', () => {
    const times = timesAfter(50.5, { tick: 'always' })

    expect(times.remaining).toBe(70)
    expect(times.nextChangeAt).toBe(START + 51_000)
  })

  it('names the next moment something changes', () => {
    expect(timesAfter(50).nextChangeAt).toBe(START + 100_000)
    expect(timesAfter(100).nextChangeAt).toBe(START + 101_000)
    expect(timesAfter(119.5).nextChangeAt).toBe(START + 120_000)
    expect(timesAfter(120).nextChangeAt).toBe(Infinity)
  })

  it('ends without a warning when the warning is zero', () => {
    expect(timesAfter(99, { warning: 0 }).state).toBe('active')
    expect(timesAfter(100, { warning: 0 }).state).toBe('ended')
  })

  it('only goes idle when the warning is off', () => {
    const times = timesAfter(90_000, { warning: false, tick: 'always' })

    expect(times.state).toBe('idle')
    expect(times.remaining).toBeNull()
    expect(times.nextChangeAt).toBe(Infinity)
  })

  it('ends at the maximum length although the user is active', () => {
    const record = running({ lastActivity: START + 290_000 })
    const config = { maxSession: 300 }

    expect(timesAfter(279, config, record).state).toBe('active')
    expect(timesAfter(280, config, record)).toMatchObject({
      state: 'warning',
      reason: 'maxSession',
      remaining: 20
    })
    expect(timesAfter(300, config, record).state).toBe('ended')
  })

  it('ends for idleness when that comes before the maximum length', () => {
    expect(timesAfter(120, { maxSession: 121 }).reason).toBe('idle')
    expect(timesAfter(120, { maxSession: 120 }).reason).toBe('maxSession')
  })

  it('applies the maximum length to an idle session without a warning', () => {
    const config = { warning: false, maxSession: 300 } as const

    expect(timesAfter(200, config).nextChangeAt).toBe(START + 300_000)
    expect(timesAfter(200, config).state).toBe('idle')
    expect(timesAfter(300, config)).toMatchObject({
      state: 'ended',
      reason: 'maxSession'
    })
  })
})

describe('latestRecord', () => {
  const ended = { startedAt: START, reason: 'signedOut' } as const

  it('keeps the latest times of one session', () => {
    const mine = running({ lastActivity: START + 5, lastKeepalive: START + 1 })
    const theirs = running({
      lastActivity: START + 2,
      lastKeepalive: START + 9
    })
    const latest = running({
      lastActivity: START + 5,
      lastKeepalive: START + 9
    })

    expect(latestRecord(mine, theirs)).toEqual(latest)
    expect(latestRecord(theirs, mine)).toEqual(latest)
  })

  it('never brings an ended session back', () => {
    const active = running({ lastActivity: START + 5 })

    expect(latestRecord(active, ended)).toBe(ended)
    expect(latestRecord(ended, active)).toBe(ended)
  })

  it('prefers the session that started later', () => {
    const newLogin = running({ startedAt: START + 1 })

    expect(latestRecord(newLogin, ended)).toBe(newLogin)
    expect(latestRecord(ended, newLogin)).toBe(newLogin)
  })

  it('uses the only record there is', () => {
    expect(latestRecord(null, ended)).toBe(ended)
    expect(latestRecord(ended, null)).toBe(ended)
    expect(latestRecord(null, null)).toBeNull()
  })
})

describe('parseRecord', () => {
  it('reads both kinds of records', () => {
    const ended = { startedAt: START, reason: 'idle' }

    expect(parseRecord(JSON.stringify(running()))).toEqual(running())
    expect(parseRecord(JSON.stringify(ended))).toEqual(ended)
  })

  it.each([
    null,
    '',
    '{',
    'null',
    '5',
    '{}',
    '{"startedAt":1}',
    '{"startedAt":1,"reason":"other"}',
    '{"startedAt":1,"lastActivity":1,"lastKeepalive":1,"reason":"other"}',
    '{"startedAt":"1","lastActivity":1,"lastKeepalive":1}',
    '{"startedAt":1,"lastActivity":null,"lastKeepalive":1}'
  ])('treats %s as missing', value => {
    expect(parseRecord(value)).toBeNull()
  })
})
