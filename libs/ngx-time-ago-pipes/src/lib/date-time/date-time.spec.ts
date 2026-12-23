import { plain } from '../testing/plain'
import { DateTimeOptions, formatDateTime } from './date-time'

const NOON = '2027-03-12T12:00:00Z'

function text(value: string, options?: DateTimeOptions): string | null {
  return plain(
    formatDateTime(value, { locale: 'en-GB', timeZone: 'UTC', ...options })
  )
}

let warn: jest.SpyInstance

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation()
})

describe('formatDateTime', () => {
  it('shows a medium date and a short time', () => {
    expect(text(NOON)).toBe('12 Mar 2027 12:00')
  })

  it.each([
    ['Europe/Zagreb', '12 Mar 2027 13:00'],
    ['America/New_York', '12 Mar 2027 07:00'],
    ['Asia/Kolkata', '12 Mar 2027 17:30'],
    ['Pacific/Kiritimati', '13 Mar 2027 02:00']
  ])('knows time zones by name, %s', (timeZone, expected) => {
    expect(text(NOON, { timeZone })).toBe(expected)
  })

  it('uses the zone of the browser by default', () => {
    expect(plain(formatDateTime(NOON, { locale: 'en-GB' }))).toBe(
      '12 Mar 2027 13:00'
    )
  })

  it('keeps its defaults when the options name no field', () => {
    expect(
      text('2027-03-12T14:30:00Z', { locale: 'en-US', hour12: false })
    ).toBe('Mar 12 2027 14:30')
  })

  it.each<[DateTimeOptions, string]>([
    [{ dateStyle: 'full' }, 'Friday 12 March 2027'],
    [{ timeStyle: 'medium' }, '12:00:00'],
    [{ weekday: 'long' }, 'Friday'],
    [{ year: 'numeric' }, '2027'],
    [{ month: 'long' }, 'March'],
    [{ day: 'numeric' }, '12'],
    [{ hour: 'numeric' }, '12'],
    [{ timeZoneName: 'short' }, '12/03/2027 UTC'],
    [{ hour: 'numeric', minute: 'numeric' }, '12:00']
  ])('shows only what is asked for, %j', (options, expected) => {
    expect(text(NOON, options)).toBe(expected)
  })

  it('asks for hours from 00 to 23, older versions of Chrome write 24:05', () => {
    const { DateTimeFormat } = Intl
    const asked: object[] = []

    Object.assign(Intl, {
      DateTimeFormat: class extends DateTimeFormat {
        constructor(locale: string, options: Intl.DateTimeFormatOptions) {
          super(locale, options)
          asked.push(options)
        }
      }
    })
    const time = text('2027-03-12T00:05:00Z', {
      locale: 'en-US',
      timeStyle: 'short',
      hour12: false
    })
    Object.assign(Intl, { DateTimeFormat })

    expect(time).toBe('00:05')
    expect(asked).toEqual([
      {
        timeStyle: 'short',
        timeZone: 'UTC',
        hour12: undefined,
        hourCycle: 'h23'
      }
    ])
  })

  it('writes a day without a time and never moves it', () => {
    expect(text('2027-03-12')).toBe('12 Mar 2027')
    expect(text('2027-03-12', { timeZone: 'America/Los_Angeles' })).toBe(
      '12 Mar 2027'
    )
    expect(text('2027-03-12', { dateStyle: 'long' })).toBe('12 March 2027')
  })

  it('gives a day no time', () => {
    expect(text('2027-03-12', { dateStyle: 'long', timeStyle: 'short' })).toBe(
      '12 March 2027'
    )
    expect(text('2027-03-12', { timeStyle: 'short' })).toBe('12 Mar 2027')
    expect(
      text('2027-03-12', { month: 'long', day: 'numeric', hour: 'numeric' })
    ).toBe('12 March')
  })

  it('gives a day no name of a time zone', () => {
    const options = {
      day: 'numeric',
      month: 'short',
      timeZone: 'America/New_York',
      timeZoneName: 'short'
    } as const

    expect(text('2027-03-12', options)).toBe('12 Mar')
    expect(text('2027-03-12', { timeZoneName: 'short' })).toBe('12 Mar 2027')
  })

  it('reads the month of an input as that month', () => {
    expect(
      text('2027-03', {
        month: 'long',
        year: 'numeric',
        timeZone: 'America/New_York'
      })
    ).toBe('March 2027')
  })

  it.each([null, undefined, '', 'garbage'])('has no text for %p', value => {
    expect(formatDateTime(value)).toBeNull()
  })

  it('warns about an unknown time zone instead of showing a wrong time', () => {
    expect(text(NOON, { timeZone: 'Europe/Atlantis' })).toBeNull()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Atlantis'))
  })
})
