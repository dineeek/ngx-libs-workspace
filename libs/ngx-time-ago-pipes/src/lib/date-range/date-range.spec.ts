import { plain } from '../testing/plain'
import { DateRangeOptions, formatDateRange } from './date-range'

function text(
  start: string | null,
  end: string | null,
  options?: DateRangeOptions
): string | null {
  return plain(
    formatDateRange(start, end, {
      locale: 'en-GB',
      timeZone: 'UTC',
      ...options
    })
  )
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation()
})

describe('formatDateRange', () => {
  it.each([
    ['2027-03-12', '2027-03-15', '12–15 Mar 2027'],
    ['2027-03-12', '2027-04-02', '12 Mar–2 Apr 2027'],
    ['2027-12-30', '2028-01-02', '30 Dec 2027–2 Jan 2028'],
    ['2027-03-12', '2027-03-12', '12 Mar 2027']
  ])('writes what both dates share once, %s to %s', (start, end, expected) => {
    expect(text(start, end)).toBe(expected)
  })

  it('takes the fields of the date', () => {
    expect(
      text('2027-03-12T09:00:00Z', '2027-03-12T10:30:00Z', {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    ).toBe('12 Mar 2027 09:00–10:30')
    expect(text('2027-03-12', '2027-05-12', { month: 'long' })).toBe(
      'March–May'
    )
  })

  it('gives days no time', () => {
    expect(
      text('2027-03-12', '2027-03-15', {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    ).toBe('12–15 Mar 2027')
  })

  it('shows only the start when there is no end', () => {
    expect(text('2027-03-12', null)).toBe('12 Mar 2027')
    expect(plain(formatDateRange('2027-03-12'))).toBe('Mar 12 2027')
    expect(text('2027-03-12', '')).toBe('12 Mar 2027')
    expect(text(null, '2027-03-12')).toBeNull()
  })

  it('has no text for a broken end', () => {
    expect(text('2027-03-12', 'garbage')).toBeNull()
    expect(text('2027-03-12', '2027-02-30')).toBeNull()
  })

  it('starts on a day that has no midnight', () => {
    expect(
      text('2027-04-30', '2027-05-01T16:00:00Z', { timeZone: 'Africa/Cairo' })
    ).toBe('30 Apr–1 May 2027')
  })

  it('puts the dates in order', () => {
    expect(text('2027-03-15', '2027-03-12')).toBe('12–15 Mar 2027')
  })

  it('never moves a day, also next to a date with a time', () => {
    const timeZone = 'America/Los_Angeles'

    expect(text('2027-03-12', '2027-03-15', { timeZone })).toBe(
      '12–15 Mar 2027'
    )
    expect(text('2027-03-12', '2027-03-15T20:00:00Z', { timeZone })).toBe(
      '12–15 Mar 2027'
    )
    expect(text('2027-03-12T20:00:00Z', '2027-03-15', { timeZone })).toBe(
      '12–15 Mar 2027'
    )
  })

  it('shows times in the time zone', () => {
    const start = '2027-03-12T23:00:00Z'
    const end = '2027-03-13T01:00:00Z'

    expect(text(start, end)).toBe('12–13 Mar 2027')
    expect(text(start, end, { timeZone: 'Asia/Tokyo' })).toBe('13 Mar 2027')
  })

  it('speaks other languages', () => {
    expect(text('2027-03-12', '2027-03-15', { locale: 'de' })).toBe(
      '12.–15.03.2027'
    )
  })
})
