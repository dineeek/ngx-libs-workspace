import { plain } from '../testing/plain'
import {
  calendarTime,
  CalendarTimeOptions,
  formatCalendarTime
} from './calendar-time'

// A Friday.
const NOW = Date.parse('2027-03-12T13:30:00Z')

function text(value: string, options?: CalendarTimeOptions): string | null {
  return plain(
    formatCalendarTime(value, {
      now: NOW,
      locale: 'en-GB',
      timeZone: 'UTC',
      ...options
    })
  )
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation()
})

describe('calendarTime', () => {
  it.each([
    ['2027-03-05T09:05:00Z', '5 Mar 2027 09:05'],
    ['2027-03-06T09:05:00Z', 'Saturday 09:05'],
    ['2027-03-10T23:59:59Z', 'Wednesday 23:59'],
    ['2027-03-11T00:00:00Z', 'yesterday 00:00'],
    ['2027-03-12T00:00:00Z', 'today 00:00'],
    ['2027-03-12T23:59:59Z', 'today 23:59'],
    ['2027-03-13T23:59:59Z', 'tomorrow 23:59'],
    ['2027-03-14T00:00:00Z', 'Sunday 00:00'],
    ['2027-03-18T23:59:59Z', 'Thursday 23:59'],
    ['2027-03-19T00:00:00Z', '19 Mar 2027 00:00']
  ])('compares calendar days, %s', (value, expected) => {
    expect(text(value)).toBe(expected)
  })

  it('takes day and time from the time zone', () => {
    const value = '2027-03-11T23:30:00Z'

    expect(text(value)).toBe('yesterday 23:30')
    expect(text(value, { timeZone: 'Europe/Zagreb' })).toBe('today 00:30')
    expect(text(value, { timeZone: 'America/New_York' })).toBe(
      'yesterday 18:30'
    )
    expect(
      plain(formatCalendarTime(value, { now: NOW, locale: 'en-GB' }))
    ).toBe('today 00:30')
  })

  it.each([
    ['2027-03-13', 'tomorrow'],
    ['2027-03-12', 'today'],
    ['2027-03-10', 'Wednesday'],
    ['2027-01-31', '31 Jan 2027']
  ])('writes a day without a time, %s', (value, expected) => {
    expect(text(value)).toBe(expected)
  })

  it('compares a day with the day in the time zone', () => {
    const late = Date.parse('2027-03-12T23:30:00Z')
    const options = { now: late, locale: 'en-GB' }

    expect(
      formatCalendarTime('2027-03-13', { ...options, timeZone: 'Asia/Tokyo' })
    ).toBe('today')
    expect(
      formatCalendarTime('2027-03-13', {
        ...options,
        timeZone: 'America/New_York'
      })
    ).toBe('tomorrow')
  })

  it('never moves a day', () => {
    const timeZone = 'America/New_York'

    expect(text('2027-01-31', { timeZone })).toBe('31 Jan 2027')
    expect(text('2027-03-10', { timeZone })).toBe('Wednesday')
  })

  it('writes the date instead of a weekday', () => {
    expect(text('2027-03-10T09:05:00Z', { weekdays: false })).toBe(
      '10 Mar 2027 09:05'
    )
    expect(text('2027-03-11T09:05:00Z', { weekdays: false })).toBe(
      'yesterday 09:05'
    )
  })

  it('takes the styles', () => {
    const old = '2027-01-31T09:05:07Z'

    expect(text(old, { dateStyle: 'full' })).toBe(
      'Sunday 31 January 2027 at 09:05'
    )
    expect(text(old, { timeStyle: 'medium' })).toBe('31 Jan 2027 09:05:07')
    expect(text(old, { timeStyle: 'none' })).toBe('31 Jan 2027')
    expect(text('2027-03-11T09:05:07Z', { timeStyle: 'medium' })).toBe(
      'yesterday 09:05:07'
    )
    expect(text('2027-03-11T09:05:07Z', { timeStyle: 'none' })).toBe(
      'yesterday'
    )
    expect(
      text('2027-03-11T14:05:07Z', { locale: 'en-US', hour12: false })
    ).toBe('yesterday 14:05')
  })

  // Korean writes AM or 오전, that depends on the version of the language data.
  it.each([
    ['de', /^gestern 09:05$/, /^Mittwoch 09:05$/],
    ['hr', /^jučer 09:05$/, /^srijeda 09:05$/],
    ['ja', /^昨日 9:05$/, /^水曜日 9:05$/],
    ['ko', /^어제 \S+ 9:05$/, /^수요일 \S+ 9:05$/]
  ])('joins day and time the way of %s', (locale, yesterday, weekday) => {
    expect(text('2027-03-11T09:05:00Z', { locale })).toMatch(yesterday)
    expect(text('2027-03-10T09:05:00Z', { locale })).toMatch(weekday)
  })

  it('changes at midnight and stays when the day is long gone', () => {
    const changesAt = (value: string, timeZone = 'UTC') =>
      calendarTime(value, { now: NOW, timeZone })?.changesAt

    expect(changesAt('2027-03-12T09:00:00Z')).toBe(
      Date.parse('2027-03-13T00:00:00Z')
    )
    expect(changesAt('2027-03-12T09:00:00Z', 'Asia/Tokyo')).toBe(
      Date.parse('2027-03-12T15:00:00Z')
    )
    expect(changesAt('2027-03-06T09:00:00Z')).toBe(
      Date.parse('2027-03-13T00:00:00Z')
    )
    expect(changesAt('2027-03-05T09:00:00Z')).toBe(Infinity)
    expect(changesAt('2028-03-05T09:00:00Z')).toBe(
      Date.parse('2027-03-13T00:00:00Z')
    )
  })

  it.each([null, undefined, '', 'garbage'])('has no text for %p', value => {
    expect(formatCalendarTime(value)).toBeNull()
  })

  it('takes the current time by default', () => {
    jest.useFakeTimers({ now: NOW })

    expect(
      formatCalendarTime(NOW, { locale: 'en-GB', timeStyle: 'none' })
    ).toBe('today')

    jest.useRealTimers()
  })
})
