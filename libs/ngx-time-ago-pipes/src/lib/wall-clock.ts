import { intl } from './intl'
import { UNIT_MS } from './time-unit'

/** What a clock on the wall in `timeZone` shows, as if it were UTC. */
export function toWallClock(time: number, timeZone?: string): number {
  if (!timeZone) {
    return time - new Date(time).getTimezoneOffset() * UNIT_MS.minutes
  }

  const parts: Record<string, string> = {}

  for (const { type, value } of intl(Intl.DateTimeFormat, 'en-US', {
    timeZone,
    calendar: 'gregory',
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric'
  }).formatToParts(time)) {
    parts[type] = value
  }

  return Date.UTC(
    Number(parts['year']),
    Number(parts['month']) - 1,
    Number(parts['day']),
    Number(parts['hour']),
    Number(parts['minute']),
    Number(parts['second']),
    new Date(time).getUTCMilliseconds()
  )
}

/** The moment when the clock in `timeZone` shows `wallClock`. */
export function fromWallClock(wallClock: number, timeZone?: string): number {
  const offsetAt = (time: number) => toWallClock(time, timeZone) - time
  const guess = wallClock - offsetAt(wallClock)
  const time = wallClock - offsetAt(guess)

  // Where summer time starts at midnight, that midnight does not exist. The day begins an hour later.
  return toWallClock(time, timeZone) === wallClock
    ? time
    : Math.max(time, guess)
}

/** Number of the calendar day, one higher for every day. */
export function toDayNumber(wallClock: number): number {
  return Math.floor(wallClock / UNIT_MS.days)
}

export function nextMidnight(time: number, timeZone?: string): number {
  const nextDay = toDayNumber(toWallClock(time, timeZone)) + 1

  return fromWallClock(nextDay * UNIT_MS.days, timeZone)
}

/** The same day and time some months later, or the last day of a shorter month. */
export function addMonths(wallClock: number, months: number): number {
  const date = new Date(wallClock)
  const day = date.getUTCDate()

  // Day 0 of the month after is the last day of the month.
  date.setUTCMonth(date.getUTCMonth() + months + 1, 0)
  date.setUTCDate(Math.min(day, date.getUTCDate()))
  return date.getTime()
}
