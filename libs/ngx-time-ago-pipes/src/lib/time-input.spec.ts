import { parseTime, TimeInput } from './time-input'

const TIME = Date.parse('2027-03-12T13:30:00Z')

let warn: jest.SpyInstance

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation()
})

describe('parseTime', () => {
  it.each<[string, TimeInput]>([
    ['a Date', new Date(TIME)],
    ['milliseconds', TIME],
    ['an ISO text', '2027-03-12T13:30:00Z'],
    ['an ISO text with an offset', '2027-03-12T14:30:00+01:00'],
    ['a local ISO text', '2027-03-12T14:30:00'],
    ['Temporal.Instant', { epochMilliseconds: TIME }],
    ['Temporal.PlainDateTime', { toJSON: () => '2027-03-12T14:30:00' }],
    ['a Luxon DateTime', { toMillis: () => TIME }],
    ['a moment or Day.js object', { toDate: () => new Date(TIME) }]
  ])('reads %s', (_, value) => {
    expect(parseTime(value)).toEqual({ time: TIME, isDay: false })
    expect(warn).not.toHaveBeenCalled()
  })

  it.each<[string, TimeInput]>([
    ['a text', '2027-03-12'],
    ['Temporal.PlainDate', { toJSON: () => '2027-03-12' }]
  ])('reads a day without a time from %s', (_, value) => {
    expect(parseTime(value)).toEqual({
      time: Date.UTC(2027, 2, 12),
      isDay: true
    })
  })

  it('warns about a text that may start with the day or the month', () => {
    expect(parseTime('12.03.2027')).not.toBeNull()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('"12.03.2027" is not an ISO date')
    )
  })

  it('reads the date of an HTTP header', () => {
    expect(parseTime('Fri, 12 Mar 2027 13:30:00 GMT')?.time).toBe(TIME)
    expect(warn).not.toHaveBeenCalled()
  })

  it('reads the leap day', () => {
    expect(parseTime('2028-02-29')?.time).toBe(Date.UTC(2028, 1, 29))
  })

  it.each([null, undefined, ''])('has no time and no warning for %p', value => {
    expect(parseTime(value)).toBeNull()
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    'tomorrow',
    '0',
    'Room 12',
    '2027-13-45',
    '2027-02-29',
    '2027-02-30T10:00:00Z',
    NaN,
    Infinity,
    new Date(NaN)
  ])('warns about %p', value => {
    expect(parseTime(value)).toBeNull()
    expect(warn).toHaveBeenCalledWith(
      `ngx-time-ago-pipes: "${value}" is not a date.`
    )
  })

  it('warns once for the same value', () => {
    parseTime('nonsense')
    parseTime('nonsense')

    expect(warn.mock.calls).toEqual([
      ['ngx-time-ago-pipes: "nonsense" is not a date.']
    ])
  })

  it('warns about seconds and still reads them as milliseconds', () => {
    expect(parseTime(1_805_000_000)?.time).toBe(1_805_000_000)
    expect(parseTime(90)?.time).toBe(90)
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('90 looks like seconds')
    )
  })

  it.each([TIME, -1, 1e10])('does not take %d for seconds', value => {
    parseTime(value)

    expect(warn).not.toHaveBeenCalled()
  })
})
