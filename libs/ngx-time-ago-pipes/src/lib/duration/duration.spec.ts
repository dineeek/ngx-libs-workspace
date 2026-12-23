import { formatDuration } from './duration'
import { DurationInput } from './duration-input'

const locale = 'en'

let warn: jest.SpyInstance

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation()
})

/** moment and Day.js have methods where others have numbers. */
function momentDuration(iso: string): DurationInput {
  return { humanize: () => 'some time', toISOString: () => iso }
}

describe('formatDuration', () => {
  it.each([
    [0, '0 seconds'],
    [0.9, '0 seconds'],
    [1, '1 second'],
    [59.9, '59 seconds'],
    [59.9995, '59 seconds'],
    [60, '1 minute'],
    [8_100, '2 hours, 15 minutes'],
    [8_159, '2 hours, 15 minutes'],
    [86_400, '1 day'],
    [90_000, '1 day, 1 hour'],
    [86_460, '1 day'],
    [40 * 86_400, '40 days'],
    [-8_100, '-2 hours, 15 minutes'],
    [-0.5, '0 seconds']
  ])('writes %d seconds', (seconds, text) => {
    expect(formatDuration(seconds, 'seconds', { locale })).toBe(text)
  })

  it.each([
    [500, 'milliseconds', '0 seconds'],
    [90, 'minutes', '1 hour, 30 minutes'],
    [4.35, 'hours', '4 hours, 21 minutes'],
    [3, 'weeks', '3 weeks'],
    [14, 'months', '1 year, 2 months'],
    [2, 'years', '2 years']
  ] as const)('takes %d %s', (value, unit, text) => {
    expect(formatDuration(value, unit, { locale })).toBe(text)
  })

  it.each<[DurationInput, string]>([
    [{ hours: 2, minutes: 15 }, '2 hours, 15 minutes'],
    [{ hours: 36 }, '1 day, 12 hours'],
    [{ hours: 1, minutes: -15 }, '45 minutes'],
    [{ weeks: 2, days: 3 }, '2 weeks, 3 days'],
    [{ years: 1, months: 14, days: 3 }, '2 years, 2 months'],
    [{ months: 1, days: 3 }, '1 month, 3 days'],
    [{ years: -1, days: -3 }, '-1 year'],
    [{ years: -1, months: -2 }, '-1 year, 2 months'],
    [momentDuration('PT2H15M'), '2 hours, 15 minutes'],
    [{}, '0 seconds'],
    ['PT2H15M', '2 hours, 15 minutes'],
    ['P1Y2M10D', '1 year, 2 months'],
    ['P3W', '3 weeks'],
    ['PT0.5H', '30 minutes'],
    ['-PT90S', '-1 minute, 30 seconds'],
    ['P1DT12H', '1 day, 12 hours']
  ])('reads %j', (value, text) => {
    expect(formatDuration(value, { locale })).toBe(text)
  })

  it('counts at most the given number of units from the largest one on', () => {
    const text = (maxUnits: number) =>
      formatDuration(93_784, 'seconds', { locale, maxUnits })

    expect(text(1)).toBe('1 day')
    expect(text(2)).toBe('1 day, 2 hours')
    expect(text(3)).toBe('1 day, 2 hours, 3 minutes')
    expect(text(9)).toBe('1 day, 2 hours, 3 minutes, 4 seconds')
  })

  it('uses only the given units, in any order', () => {
    const text = (value: number, units: ('days' | 'hours' | 'minutes')[]) =>
      formatDuration(value, 'minutes', { locale, units })

    expect(text(2_160, ['hours'])).toBe('36 hours')
    expect(text(2_190, ['minutes', 'hours'])).toBe('36 hours, 30 minutes')
    expect(text(0.5, ['hours', 'minutes'])).toBe('0 minutes')
    expect(formatDuration('P1M', { locale, units: ['hours'] })).toBe('1 month')
    expect(
      formatDuration(1.5, 'seconds', {
        locale,
        units: ['seconds', 'milliseconds']
      })
    ).toBe('1 second, 500 milliseconds')
  })

  it('rounds to the nearest smallest unit', () => {
    const text = (seconds: number, maxUnits = 2) =>
      formatDuration(seconds, 'seconds', {
        locale,
        maxUnits,
        rounding: 'nearest'
      })

    expect(text(8_129)).toBe('2 hours, 15 minutes')
    expect(text(8_130)).toBe('2 hours, 16 minutes')
    expect(text(3_599.7)).toBe('1 hour')
    expect(text(86_370)).toBe('1 day')
    expect(text(5_400, 1)).toBe('2 hours')
    expect(text(-5_400, 1)).toBe('-2 hours')
    expect(text(0.4)).toBe('0 seconds')
  })

  it('writes short, narrow and other languages', () => {
    const text = (options: object) => formatDuration(8_100, 'seconds', options)

    expect(text({ locale, style: 'short' })).toBe('2 hr, 15 min')
    expect(text({ locale, style: 'narrow' })).toBe('2h 15m')
    expect(text({ locale: 'de' })).toBe('2 Stunden, 15 Minuten')
    expect(text({ locale: 'hr' })).toBe('2 sata i 15 minuta')
  })

  it.each<[DurationInput | number, string]>([
    [null, 'null'],
    [undefined, 'undefined'],
    ['', 'an empty text']
  ])('has no text and no warning for %p', value => {
    expect(formatDuration(value as DurationInput)).toBeNull()
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    'P',
    'PT',
    'P.Y',
    'PT1.S',
    'PT.5S',
    '2 hours',
    'PT2X',
    'PT1.2.3S',
    '2:15'
  ])('warns about %p', value => {
    expect(formatDuration(value)).toBeNull()
    expect(warn).toHaveBeenCalledWith(
      `ngx-time-ago-pipes: "${value}" is not a duration.`
    )
  })

  it('has a text in a Safari without Intl.ListFormat', () => {
    const { ListFormat } = Intl
    Object.assign(Intl, { ListFormat: undefined })

    const texts = [
      formatDuration(8_100, 'seconds', { locale }),
      formatDuration(8_100, 'seconds', { locale, style: 'narrow' }),
      formatDuration(8_100, 'seconds', { locale, style: 'digital' })
    ]

    Object.assign(Intl, { ListFormat })
    expect(texts).toEqual(['2 hours, 15 minutes', '2h 15m', '2:15:00'])
  })

  it('does not guess the unit of a number', () => {
    const untyped = 8_100 as unknown as string

    expect(formatDuration(untyped)).toBeNull()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('A number needs its unit')
    )
    expect(formatDuration(8_100, 'second' as 'seconds')).toBeNull()
  })

  it('explains options that show nothing', () => {
    expect(formatDuration(5, 'seconds', { units: [] })).toBeNull()
    expect(formatDuration(5, 'seconds', { maxUnits: 0 })).toBeNull()
    expect(warn.mock.calls.flat()).toEqual([
      'ngx-time-ago-pipes: Error: "units" needs at least one unit.',
      'ngx-time-ago-pipes: Error: "maxUnits" has to be 1 or more.'
    ])
  })

  it('has no text for a month without some days', () => {
    expect(formatDuration({ months: 1, days: -3 })).toBeNull()
    expect(formatDuration(NaN, 'seconds')).toBeNull()
    expect(formatDuration(Infinity, 'months')).toBeNull()
    expect(formatDuration(Infinity, 'seconds')).toBeNull()
  })
})

describe('formatDuration as a clock', () => {
  const clock = (value: number, options = {}) =>
    formatDuration(value, 'seconds', { locale, style: 'digital', ...options })

  it.each([
    [0, '0:00'],
    [7, '0:07'],
    [307, '5:07'],
    [3_600, '1:00:00'],
    [8_100, '2:15:00'],
    [97_200, '27:00:00'],
    [4_000_000, '1111:06:40'],
    [-5, '-0:05'],
    [-8_100, '-2:15:00'],
    [-0.5, '0:00']
  ])('writes %d seconds', (value, text) => {
    expect(clock(value)).toBe(text)
  })

  it('shows all the given units', () => {
    expect(clock(307, { units: ['hours', 'minutes', 'seconds'] })).toBe(
      '0:05:07'
    )
    expect(clock(8_100, { units: ['hours', 'minutes'] })).toBe('2:15')
    expect(clock(8_100, { units: ['minutes', 'seconds'] })).toBe('135:00')
    expect(clock(8_100, { units: ['days'] })).toBe('0 days')
    expect(clock(97_200, { units: ['days'] })).toBe('1 day')
  })

  it('writes days and months as words', () => {
    const units = ['days', 'hours', 'minutes', 'seconds']

    expect(clock(97_200, { units })).toBe('1 day, 3:00:00')
    expect(clock(86_400, { units })).toBe('1 day, 0:00:00')
    expect(clock(3_600, { units })).toBe('1:00:00')
    expect(clock(-97_200, { units })).toBe('-1 day, 3:00:00')
    expect(formatDuration('P1MT5M', { locale, style: 'digital' })).toBe(
      '1 mth, 0:05:00'
    )
  })

  it('fills the gaps between the given units', () => {
    expect(clock(8_100, { units: ['hours', 'seconds'] })).toBe('2:15:00')
    expect(clock(90_061, { units: ['days', 'seconds'] })).toBe('1 day, 1:01:01')
    expect(clock(90_061, { units: ['days', 'minutes'] })).toBe('1 day, 1:01')
  })

  it('has at least two numbers, seconds can stand alone', () => {
    expect(clock(8_100, { units: ['hours'] })).toBe('2:15')
    expect(clock(8_100, { units: ['days', 'hours'] })).toBe('2:15')
    expect(clock(307, { units: ['minutes'] })).toBe('5:07')
    expect(clock(75, { units: ['seconds'] })).toBe('75')
  })

  it('writes milliseconds as a fraction of the second', () => {
    const units = ['minutes', 'seconds', 'milliseconds']
    const text = (value: number, options = {}) =>
      formatDuration(value, 'milliseconds', {
        locale,
        style: 'digital',
        units: ['minutes', 'seconds', 'milliseconds'],
        ...options
      })

    expect(text(5_000)).toBe('0:05.000')
    expect(text(75_005)).toBe('1:15.005')
    expect(text(-5)).toBe('-0:00.005')
    expect(text(75_005, { units: ['milliseconds'] })).toBe('75.005')
    expect(text(75_005, { locale: 'de' })).toBe('1:15,005')
    expect(clock(75, { units })).toBe('1:15.000')
  })

  it('rounds to its last unit', () => {
    expect(clock(59.6, { rounding: 'nearest' })).toBe('1:00')
    expect(clock(3_599.6, { rounding: 'nearest' })).toBe('1:00:00')
    expect(clock(59.6)).toBe('0:59')
  })

  it('uses the digits and the separator of the language', () => {
    expect(clock(8_100, { locale: 'da' })).toBe('2.15.00')
    expect(clock(8_100, { locale: 'fi' })).toBe('2.15.00')
    expect(clock(8_100, { locale: 'ar-EG' })).toBe('٢:١٥:٠٠')
    expect(clock(8_100, { locale: 'fa' })).toBe('۲:۱۵:۰۰')
    expect(clock(8_100, { locale: 'fr-CA' })).toBe('2:15:00')
  })
})
