import {
  addMonths,
  fromWallClock,
  nextMidnight,
  toDayNumber,
  toWallClock
} from './wall-clock'

const utc = (text: string) => Date.parse(`${text}Z`)

describe('the clock on the wall', () => {
  it.each([
    ['UTC', '2027-03-12T13:30:15.250'],
    ['Europe/Zagreb', '2027-03-12T14:30:15.250'],
    ['America/New_York', '2027-03-12T08:30:15.250'],
    ['Asia/Kathmandu', '2027-03-12T19:15:15.250'],
    [undefined, '2027-03-12T14:30:15.250']
  ])('shows the time in %s and back', (timeZone, expected) => {
    const time = utc('2027-03-12T13:30:15.250')

    expect(toWallClock(time, timeZone)).toBe(utc(expected))
    expect(fromWallClock(utc(expected), timeZone)).toBe(time)
  })

  it.each([
    ['Europe/Zagreb', '2027-03-28', '2027-03-27T23:00:00'],
    ['Europe/Zagreb', '2027-03-29', '2027-03-28T22:00:00'],
    ['Europe/Zagreb', '2027-10-31', '2027-10-30T22:00:00'],
    ['Europe/Zagreb', '2027-11-01', '2027-10-31T23:00:00'],
    ['Pacific/Auckland', '2027-04-04', '2027-04-03T11:00:00'],
    ['Pacific/Auckland', '2027-09-26', '2027-09-25T12:00:00'],
    ['America/New_York', '2027-03-14', '2027-03-14T05:00:00'],
    ['America/New_York', '2027-11-07', '2027-11-07T04:00:00']
  ])('finds midnight on a day with a time change, %s %s', (zone, day, time) => {
    expect(fromWallClock(utc(`${day}T00:00:00`), zone)).toBe(utc(time))
  })

  it('takes the first hour of a day that has no midnight', () => {
    // Chile turns the clock from 24:00 to 01:00.
    const time = fromWallClock(utc('2026-09-06T00:00:00'), 'America/Santiago')

    expect(time).toBe(utc('2026-09-06T04:00:00'))
    expect(toWallClock(time, 'America/Santiago')).toBe(
      utc('2026-09-06T01:00:00')
    )
  })

  it.each([
    ['Africa/Cairo', '2027-04-30', '2027-04-29T22:00:00'],
    ['Asia/Beirut', '2027-03-28', '2027-03-27T22:00:00']
  ])('does the same east of Greenwich, %s', (zone, day, time) => {
    const midnight = utc(`${day}T00:00:00`)

    expect(fromWallClock(midnight, zone)).toBe(utc(time))
    expect(toWallClock(utc(time), zone)).toBe(utc(`${day}T01:00:00`))
    expect(nextMidnight(utc(time) - 1, zone)).toBe(utc(time))
  })

  it.each([
    ['UTC', '2027-03-28T23:59:59', '2027-03-29T00:00:00'],
    ['UTC', '2027-03-28T00:00:00', '2027-03-29T00:00:00'],
    ['Europe/Zagreb', '2027-03-28T00:30:00', '2027-03-28T22:00:00'],
    ['Europe/Zagreb', '2027-10-31T00:30:00', '2027-10-31T23:00:00']
  ])('knows the next midnight in %s, %s', (zone, now, midnight) => {
    expect(nextMidnight(utc(now), zone)).toBe(utc(midnight))
  })

  it('numbers the days', () => {
    expect(toDayNumber(utc('1970-01-01T23:59:59'))).toBe(0)
    expect(toDayNumber(utc('1970-01-02T00:00:00'))).toBe(1)
    expect(toDayNumber(utc('1969-12-31T23:59:59'))).toBe(-1)
  })
})

describe('addMonths', () => {
  it.each([
    ['2027-01-15T10:00:00', 1, '2027-02-15T10:00:00'],
    ['2027-01-31T10:00:00', 1, '2027-02-28T10:00:00'],
    ['2028-01-31T10:00:00', 1, '2028-02-29T10:00:00'],
    ['2028-02-29T10:00:00', 12, '2029-02-28T10:00:00'],
    ['2027-03-31T10:00:00', -1, '2027-02-28T10:00:00'],
    ['2027-01-15T10:00:00', -1, '2026-12-15T10:00:00'],
    ['2027-11-30T10:00:00', 3, '2028-02-29T10:00:00'],
    ['2027-05-31T10:00:00', 0, '2027-05-31T10:00:00']
  ])('from %s by %d', (from, months, to) => {
    expect(addMonths(utc(from), months)).toBe(utc(to))
  })
})
