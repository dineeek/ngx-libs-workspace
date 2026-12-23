import { createRandom } from '../testing/random'
import { formatTimeAgo, timeAgo, TimeAgoOptions } from './time-ago'

const SECOND = 1_000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const NOW = Date.UTC(2027, 2, 12, 13, 30)

function ago(distance: number, options?: TimeAgoOptions): string | null {
  return formatTimeAgo(NOW - distance, { now: NOW, locale: 'en', ...options })
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation()
})

describe('timeAgo', () => {
  it.each([
    [0, 'now'],
    [SECOND - 1, 'now'],
    [SECOND, '1 second ago'],
    [MINUTE - 1, '59 seconds ago'],
    [MINUTE, '1 minute ago'],
    [HOUR - 1, '59 minutes ago'],
    [HOUR, '1 hour ago'],
    [2 * HOUR - 1, '1 hour ago'],
    [DAY - 1, '23 hours ago'],
    [DAY, '1 day ago'],
    [47 * HOUR, '1 day ago'],
    [7 * DAY - 1, '6 days ago'],
    [7 * DAY, '1 week ago'],
    [14 * DAY - 1, '1 week ago'],
    [28 * DAY - 1, '3 weeks ago']
  ])('rounds the past down, %d ms', (distance, text) => {
    expect(ago(distance)).toBe(text)
  })

  it.each([
    [400, 'now'],
    [500, 'in 1 second'],
    [59.4 * SECOND, 'in 59 seconds'],
    [59.5 * SECOND, 'in 1 minute'],
    [59.4 * MINUTE, 'in 59 minutes'],
    [59.5 * MINUTE, 'in 1 hour'],
    [89 * MINUTE, 'in 1 hour'],
    [90 * MINUTE, 'in 2 hours'],
    [23.4 * HOUR, 'in 23 hours'],
    [23.5 * HOUR, 'in 1 day'],
    [3 * DAY - 1, 'in 3 days'],
    [6.4 * DAY, 'in 6 days'],
    [6.5 * DAY, 'in 1 week']
  ])('rounds the future to the nearest unit, %d ms', (distance, text) => {
    expect(ago(-distance)).toBe(text)
  })

  it('takes the rounding from the options', () => {
    expect(ago(90 * MINUTE, { rounding: 'nearest' })).toBe('2 hours ago')
    expect(ago(59.5 * MINUTE, { rounding: 'nearest' })).toBe('1 hour ago')
    expect(ago(-3 * DAY + 1, { rounding: 'floor' })).toBe('in 2 days')
  })

  it.each([
    ['2027-02-12T13:30:00Z', '1 month ago'],
    ['2027-02-12T13:30:01Z', '3 weeks ago'],
    ['2027-01-12T13:30:00Z', '2 months ago'],
    ['2026-03-12T13:30:00Z', '1 year ago'],
    ['2026-03-12T13:30:01Z', '11 months ago'],
    ['2024-03-12T13:30:00Z', '3 years ago'],
    ['2024-03-12T13:30:01Z', '2 years ago']
  ])('counts months and years by the calendar, %s', (value, text) => {
    expect(formatTimeAgo(value, { now: NOW, locale: 'en' })).toBe(text)
  })

  it('measures the months before a date and not those after it', () => {
    const until = (value: string, now: string) =>
      formatTimeAgo(value, { now: Date.parse(now), locale: 'en' })

    // February has 28 days, March has 31.
    expect(until('2027-03-12T12:00:00Z', '2027-02-12T12:00:00Z')).toBe(
      'in 1 month'
    )
    // 30 and 61 days before, so the middle is 45.5 days.
    expect(until('2027-05-12T12:00:00Z', '2027-03-27T21:00:00Z')).toBe(
      'in 2 months'
    )
    expect(until('2027-05-12T12:00:00Z', '2027-03-28T01:00:00Z')).toBe(
      'in 1 month'
    )
  })

  it('has days of 23 and 25 hours when the clocks change', () => {
    // Zagreb goes to summer time on 28 March and back on 31 October.
    const text = (value: string, now: string) =>
      formatTimeAgo(value, {
        now: Date.parse(now),
        locale: 'en',
        timeZone: 'Europe/Zagreb'
      })

    expect(text('2027-02-28T12:00:00+01:00', '2027-03-28T12:00:00+02:00')).toBe(
      '1 month ago'
    )
    expect(text('2027-03-27T12:00:00+01:00', '2027-03-28T11:59:59+02:00')).toBe(
      '22 hours ago'
    )
    expect(text('2027-03-27T12:00:00+01:00', '2027-03-28T12:00:00+02:00')).toBe(
      '1 day ago'
    )
    expect(text('2027-10-30T12:00:00+02:00', '2027-10-31T11:59:59+01:00')).toBe(
      '24 hours ago'
    )
    expect(text('2027-10-30T12:00:00+02:00', '2027-10-31T12:00:00+01:00')).toBe(
      '1 day ago'
    )
    expect(text('2027-03-28T12:00:00+02:00', '2027-03-27T12:00:00+01:00')).toBe(
      'in 1 day'
    )
  })

  it('rounds from the first of two equal hours', () => {
    // The clock in Zagreb shows 02:30 twice on this day, which has 25 hours.
    const text = (now: string) =>
      formatTimeAgo('2027-10-31T02:30:00+02:00', {
        now: Date.parse(now),
        locale: 'en',
        timeZone: 'Europe/Zagreb',
        units: ['days'],
        rounding: 'nearest'
      })

    expect(text('2027-10-31T12:59:59Z')).toBe('0 days ago')
    expect(text('2027-10-31T13:00:00Z')).toBe('1 day ago')
  })

  it('counts months in the time zone', () => {
    // The first of March in Zagreb, still February in UTC.
    const text = (timeZone: string) =>
      formatTimeAgo('2027-02-28T23:30:00Z', {
        now: Date.parse('2027-03-30T12:00:00Z'),
        locale: 'en',
        timeZone
      })

    expect(text('Europe/Zagreb')).toBe('4 weeks ago')
    expect(text('UTC')).toBe('1 month ago')
  })

  it('ends a month at the last day when the next month is shorter', () => {
    const after = (value: string, now: string) =>
      formatTimeAgo(value, { now: Date.parse(now), locale: 'en' })

    expect(after('2027-01-31T12:00:00Z', '2027-02-28T11:59:59Z')).toBe(
      '3 weeks ago'
    )
    expect(after('2027-01-31T12:00:00Z', '2027-02-28T12:00:00Z')).toBe(
      '1 month ago'
    )
    expect(after('2028-02-29T12:00:00Z', '2029-02-28T12:00:00Z')).toBe(
      '1 year ago'
    )
  })

  it.each([
    ['2028-03-12T13:30:00Z', 'in 1 year'],
    ['2028-03-06T13:30:00Z', 'in 1 year'],
    ['2028-02-20T13:30:00Z', 'in 11 months'],
    ['2027-04-12T13:30:00Z', 'in 1 month'],
    ['2027-04-10T13:30:00Z', 'in 4 weeks']
  ])('never says 12 months, %s', (value, text) => {
    expect(formatTimeAgo(value, { now: NOW, locale: 'en' })).toBe(text)
  })

  it('writes short and narrow texts', () => {
    expect(ago(5 * MINUTE, { style: 'short' })).toBe('5 min. ago')
    expect(ago(5 * MINUTE, { style: 'narrow' })).toBe('5m ago')
    expect(ago(5 * MINUTE, { style: 'narrow', suffix: false })).toBe('5m')
  })

  it('leaves out "ago" and "in"', () => {
    expect(ago(5 * MINUTE, { suffix: false })).toBe('5 minutes')
    expect(ago(-5 * MINUTE, { suffix: false })).toBe('5 minutes')
    expect(ago(0, { suffix: false })).toBe('0 seconds')
    expect(ago(20_000, { suffix: false, units: ['minutes'] })).toBe('0 minutes')
  })

  it('uses only the given units, in any order', () => {
    const units = ['minutes', 'days', 'hours'] as const

    expect(ago(59 * SECOND, { units })).toBe('now')
    expect(ago(-20 * SECOND, { units })).toBe('now')
    expect(ago(MINUTE, { units })).toBe('1 minute ago')
    expect(ago(45 * DAY, { units })).toBe('45 days ago')
    expect(ago(400 * DAY, { units: ['years', 'days'] })).toBe('1 year ago')
  })

  it('says "now" only within a minute', () => {
    expect(ago(40 * MINUTE, { units: ['hours'] })).toBe('0 hours ago')
    expect(ago(20 * HOUR, { units: ['days'] })).toBe('0 days ago')
    expect(ago(-9 * HOUR, { units: ['days'] })).toBe('in 0 days')
  })

  it('shows the date from the given distance on', () => {
    const until = { days: 7 }

    expect(ago(7 * DAY - 1, { until })).toBe('6 days ago')
    expect(ago(7 * DAY, { until })).toBe('Mar 5, 2027')
    expect(ago(-7 * DAY, { until })).toBe('Mar 19, 2027')
    expect(ago(7 * DAY, { until, dateFormat: { month: 'long' } })).toBe('March')
    expect(ago(7 * DAY, { until: { weeks: 1, hours: 1 } })).toBe('1 week ago')
  })

  it('measures that distance by the calendar', () => {
    const text = (value: string, now: string) =>
      formatTimeAgo(value, {
        now: Date.parse(now),
        locale: 'en',
        timeZone: 'Europe/Zagreb',
        until: { days: 1 }
      })

    expect(text('2027-10-30T12:00:00+02:00', '2027-10-31T11:59:59+01:00')).toBe(
      '24 hours ago'
    )
    expect(text('2027-10-30T12:00:00+02:00', '2027-10-31T12:00:00+01:00')).toBe(
      'Oct 30, 2027'
    )
    expect(
      formatTimeAgo('2027-01-31T12:00:00Z', {
        now: Date.parse('2027-02-28T12:00:00Z'),
        locale: 'en',
        until: { months: 1 }
      })
    ).toBe('Jan 31, 2027')
  })

  it('takes half a month for that distance', () => {
    const until = { months: 0.5 }

    expect(ago(SECOND, { until })).toBe('1 second ago')
    expect(ago(15 * DAY, { until })).toBe('2 weeks ago')
    expect(ago(16 * DAY, { until })).toBe('Feb 24, 2027')
    expect(ago(-15 * DAY, { until })).toBe('in 2 weeks')
    expect(ago(-16 * DAY, { until })).toBe('Mar 28, 2027')
  })

  it('shows that date in the given time zone', () => {
    const value = '2027-03-01T23:30:00Z'
    const options = { now: NOW, locale: 'en', until: { days: 1 } }

    expect(formatTimeAgo(value, { ...options, timeZone: 'UTC' })).toBe(
      'Mar 1, 2027'
    )
    expect(formatTimeAgo(value, { ...options, timeZone: 'Asia/Tokyo' })).toBe(
      'Mar 2, 2027'
    )
  })

  it('speaks other languages', () => {
    expect(ago(5 * MINUTE, { locale: 'de' })).toBe('vor 5 Minuten')
    expect(ago(5 * MINUTE, { locale: 'hr' })).toBe('prije 5 minuta')
    expect(ago(0, { locale: 'de' })).toBe('jetzt')
  })

  it.each([null, undefined, '', 'garbage', NaN, new Date(NaN)])(
    'has no text for %p',
    value => {
      expect(formatTimeAgo(value)).toBeNull()
    }
  )

  it('takes the current time and the language of the browser by default', () => {
    jest.useFakeTimers({ now: NOW })

    expect(formatTimeAgo(NOW - 5 * MINUTE)).toBe('5 minutes ago')

    jest.useRealTimers()
  })
})

describe('timeAgo of a day', () => {
  const NIGHT = Date.parse('2027-03-12T23:30:00Z')

  it.each([
    ['2027-03-14', 'in 2 days'],
    ['2027-03-13', 'tomorrow'],
    ['2027-03-12', 'today'],
    ['2027-03-11', 'yesterday'],
    ['2027-03-10', '2 days ago'],
    ['2027-03-05', '1 week ago'],
    ['2027-02-12', '1 month ago']
  ])('compares days and not hours, %s', (value, text) => {
    const options = { locale: 'en', timeZone: 'UTC' }

    expect(formatTimeAgo(value, { now: NIGHT, ...options })).toBe(text)
    expect(formatTimeAgo(value, { now: NIGHT - 23 * HOUR, ...options })).toBe(
      text
    )
  })

  it('knows that it is already tomorrow in another time zone', () => {
    const inZone = (timeZone: string) =>
      formatTimeAgo('2027-03-13', { now: NIGHT, locale: 'en', timeZone })

    expect(inZone('America/New_York')).toBe('tomorrow')
    expect(inZone('Asia/Tokyo')).toBe('today')
    expect(
      formatTimeAgo('2027-03-11', {
        now: NIGHT,
        locale: 'en',
        timeZone: 'America/New_York'
      })
    ).toBe('yesterday')
    expect(
      formatTimeAgo('2027-03-12', {
        now: NIGHT,
        locale: 'en',
        timeZone: 'Asia/Tokyo'
      })
    ).toBe('yesterday')
  })

  it('is never moved by a time zone', () => {
    expect(
      formatTimeAgo('2027-01-01', {
        now: NIGHT,
        locale: 'en',
        until: { days: 7 },
        timeZone: 'America/Los_Angeles'
      })
    ).toBe('Jan 1, 2027')
  })

  it('has no units smaller than a day', () => {
    const text = (options: TimeAgoOptions) =>
      formatTimeAgo('2027-03-10', {
        now: NIGHT,
        locale: 'en',
        timeZone: 'UTC',
        ...options
      })

    expect(text({ units: ['hours', 'minutes'] })).toBe('2 days ago')
    expect(text({ units: ['weeks'] })).toBe('0 weeks ago')
    expect(text({ suffix: false })).toBe('2 days')
  })

  it('changes from a date to a distance at midnight', () => {
    const options = {
      now: NOW,
      timeZone: 'UTC',
      locale: 'en',
      until: { days: 7 }
    }

    expect(timeAgo('2027-03-19', options)).toEqual({
      text: 'Mar 19, 2027',
      changesAt: Date.parse('2027-03-13T00:00:00Z')
    })
    expect(timeAgo('2027-03-05', options)).toEqual({
      text: 'Mar 5, 2027',
      changesAt: Infinity
    })
  })

  it('changes at the next midnight', () => {
    const changesAt = (timeZone: string) =>
      timeAgo('2027-03-12', { now: NIGHT, timeZone })?.changesAt

    expect(changesAt('UTC')).toBe(Date.parse('2027-03-13T00:00:00Z'))
    expect(changesAt('Asia/Tokyo')).toBe(Date.parse('2027-03-13T15:00:00Z'))
  })
})

describe('the moment of the next change', () => {
  const random = createRandom(20270312)
  const unitLists: TimeAgoOptions['units'][] = [
    undefined,
    ['minutes', 'hours', 'days'],
    ['years', 'months', 'days'],
    ['weeks', 'months'],
    ['days'],
    ['years', 'seconds']
  ]

  it.each([undefined, 'floor', 'nearest'] as const)(
    'keeps the text until then and not longer, rounding %s',
    rounding => {
      for (let i = 0; i < 3_000; i++) {
        const now = NOW + Math.floor(random() * 1_500 * DAY)
        const span = 10 ** (2 + random() * 9)
        const time = now + Math.floor((random() * 2 - 1) * span)
        const options: TimeAgoOptions = {
          rounding,
          locale: 'en',
          units: unitLists[i % unitLists.length],
          until: i % 5 ? undefined : { days: 3 },
          timeZone: i % 4 ? undefined : 'America/New_York'
        }
        const textAt = (at: number) =>
          formatTimeAgo(time, { ...options, now: at })
        const result = timeAgo(time, { ...options, now })
        const changesAt = result?.changesAt ?? NaN
        const context = `${new Date(time).toISOString()} at ${new Date(now).toISOString()} ${JSON.stringify(options)}`

        if (changesAt === Infinity) {
          expect([context, textAt(now + 5_000 * DAY)]).toEqual([
            context,
            result?.text
          ])
          continue
        }

        const between = now + Math.floor(random() * (changesAt - now))

        expect([context, changesAt > now]).toEqual([context, true])
        expect([context, textAt(between)]).toEqual([context, result?.text])
        expect([context, textAt(changesAt - 1)]).toEqual([
          context,
          result?.text
        ])
        expect([context, textAt(changesAt)]).not.toEqual([
          context,
          result?.text
        ])
      }
    }
  )
})
