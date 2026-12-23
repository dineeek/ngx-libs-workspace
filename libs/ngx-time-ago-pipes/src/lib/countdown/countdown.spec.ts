import { createRandom } from '../testing/random'
import { countdown, CountdownOptions, formatCountdown } from './countdown'

const SECOND = 1_000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const NOW = Date.UTC(2027, 2, 12, 13, 30)

function left(distance: number, options?: CountdownOptions): string | null {
  return formatCountdown(NOW + distance, {
    now: NOW,
    locale: 'en',
    ...options
  })
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation()
})

describe('countdown', () => {
  it.each([
    [2 * DAY + 4 * HOUR + 59 * MINUTE, '2 days, 4 hours'],
    [DAY, '1 day'],
    [DAY - SECOND, '23 hours, 59 minutes'],
    [90 * SECOND, '1 minute, 30 seconds'],
    [1_001, '2 seconds'],
    [1_000, '1 second'],
    [1, '1 second'],
    [0, '0 seconds'],
    [-1, '0 seconds'],
    [-5 * DAY, '0 seconds']
  ])('shows zero only when the time is over, %d ms', (distance, text) => {
    expect(left(distance)).toBe(text)
  })

  it('shows at least one of its smallest unit until the end', () => {
    const units = ['hours', 'minutes'] as const

    expect(left(90 * SECOND, { units })).toBe('2 minutes')
    expect(left(1, { units })).toBe('1 minute')
    expect(left(0, { units })).toBe('0 minutes')
  })

  it('shows another text at the end', () => {
    expect(left(1, { ended: 'Sale is over' })).toBe('1 second')
    expect(left(0, { ended: 'Sale is over' })).toBe('Sale is over')
    expect(left(0, { ended: '' })).toBe('')
  })

  it('takes the options of a duration', () => {
    const distance = 2 * HOUR + 15 * MINUTE

    expect(left(distance, { style: 'digital' })).toBe('2:15:00')
    expect(left(distance, { style: 'narrow' })).toBe('2h 15m')
    expect(left(distance, { maxUnits: 1 })).toBe('2 hours')
    expect(left(distance, { locale: 'de' })).toBe('2 Stunden, 15 Minuten')
  })

  it('counts the smallest number of a clock', () => {
    const distance = 2 * HOUR + 14 * MINUTE + SECOND

    expect(left(distance, { style: 'digital', units: ['hours'] })).toBe('2:15')
  })

  it('counts to the beginning of a day in the time zone', () => {
    const until = (timeZone?: string) =>
      formatCountdown('2027-03-13', { now: NOW, locale: 'en', timeZone })

    expect(until('UTC')).toBe('10 hours, 30 minutes')
    expect(until('Asia/Tokyo')).toBe('1 hour, 30 minutes')
    expect(until()).toBe('9 hours, 30 minutes')
  })

  it.each([null, undefined, '', 'garbage'])('has no text for %p', value => {
    expect(formatCountdown(value)).toBeNull()
  })

  it('takes the current time by default', () => {
    jest.useFakeTimers({ now: NOW })

    expect(formatCountdown(NOW + MINUTE)).toBe('1 minute')

    jest.useRealTimers()
  })
})

describe('the moment of the next change', () => {
  const variants: CountdownOptions[] = [
    {},
    { maxUnits: 1 },
    { maxUnits: 4 },
    { units: ['minutes', 'hours'] },
    { units: ['weeks', 'days'] },
    { style: 'digital' },
    { style: 'digital', units: ['hours', 'minutes'] },
    { style: 'digital', units: ['days', 'hours'] },
    { units: ['seconds', 'milliseconds'] }
  ]

  it.each(variants)('keeps the text until then and not longer, %j', options => {
    const random = createRandom(20270313)

    for (let i = 0; i < 1_000; i++) {
      const distance = Math.ceil(10 ** (random() * 10))
      const deadline = NOW + distance
      const at = (now: number) =>
        countdown(deadline, { ...options, now, locale: 'en' })
      const { text, changesAt } = at(NOW) ?? { text: '', changesAt: NaN }
      const between = NOW + Math.floor(random() * (changesAt - NOW))

      expect([distance, changesAt > NOW]).toEqual([distance, true])
      expect([distance, at(between)?.text]).toEqual([distance, text])
      expect([distance, at(changesAt - 1)?.text]).toEqual([distance, text])
      expect([distance, at(changesAt)?.text]).not.toEqual([distance, text])
    }
  })

  it('never comes after the end', () => {
    expect(countdown(NOW, { now: NOW })?.changesAt).toBe(Infinity)
  })
})
