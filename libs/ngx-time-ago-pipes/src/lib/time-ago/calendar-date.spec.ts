import { CalendarDate } from './calendar-date'

const DAY = 86_400_000

describe('CalendarDate', () => {
  const date = new CalendarDate(Date.UTC(2027, 2, 12), false, 'UTC')

  it('knows the length of the months before and after it', () => {
    expect(date.distanceTo({ months: 1 }, 1)).toBe(31 * DAY)
    expect(date.distanceTo({ months: 1 }, -1)).toBe(28 * DAY)
    expect(date.distanceTo({ years: 1, days: 1 }, 1)).toBe(367 * DAY)
  })

  it('measures whole milliseconds', () => {
    // 0.1 years are 1.2000000000000002 months for a computer.
    expect(date.distanceTo({ years: 0.1 }, 1) % 1).toBe(0)
  })
})
