import { toDateFormat, toDayFormat } from '../date-time/date-time'
import { DurationObject } from '../duration/duration-input'
import {
  AtTime,
  browserLocale,
  LiveOptions,
  TimedText
} from '../format-options'
import { intl } from '../intl'
import { safely } from '../safely'
import { ParsedTime, parseTime, TimeInput } from '../time-input'
import { Rounding, TextStyle, TimeUnit, UNIT_MS } from '../time-unit'
import { toSingular, toUnitText } from '../unit-text'
import { nextMidnight, toDayNumber, toWallClock } from '../wall-clock'
import { CalendarDate } from './calendar-date'
import { UnitCount, UnitScale } from './unit-scale'

export type TimeAgoUnit = Exclude<TimeUnit, 'milliseconds'>

export interface TimeAgoOptions extends LiveOptions {
  /** Default `'long'`. */
  style?: TextStyle
  /** `false` leaves out "ago" and "in". */
  suffix?: boolean
  /** Units the text may use, default all. Without `'seconds'` the first minute is "now". */
  units?: readonly TimeAgoUnit[]
  /** From this distance on the date is shown, for example `{ days: 7 }`. */
  until?: DurationObject
  /** Format of that date, default is a medium date. */
  dateFormat?: Intl.DateTimeFormatOptions
  /** Default `'floor'` for the past and `'nearest'` for the future. */
  rounding?: Rounding
  /** Default is the time zone of the browser. */
  timeZone?: string
}

const ALL_UNITS: readonly TimeAgoUnit[] = [
  'years',
  'months',
  'weeks',
  'days',
  'hours',
  'minutes',
  'seconds'
]
const DAY_UNITS: readonly TimeAgoUnit[] = ['years', 'months', 'weeks', 'days']

/** `formatTimeAgo(date)` is "5 minutes ago". */
export function formatTimeAgo(
  value: TimeInput,
  options?: TimeAgoOptions & AtTime
): string | null {
  return timeAgo(value, options)?.text ?? null
}

export function timeAgo(
  value: TimeInput,
  options: TimeAgoOptions & AtTime = {}
): TimedText | null {
  return safely(() => {
    const parsed = parseTime(value)

    if (!parsed) {
      return null
    }

    const { now = Date.now(), timeZone } = options

    if (!parsed.isDay) {
      return describe(parsed, now, options)
    }

    const today = toDayNumber(toWallClock(now, timeZone)) * UNIT_MS.days
    const { text, changesAt } = describe(parsed, today, options)

    // Another day begins at midnight in the time zone, not in UTC.
    return {
      text,
      changesAt: changesAt < Infinity ? nextMidnight(now, timeZone) : changesAt
    }
  })
}

function describe(
  parsed: ParsedTime,
  now: number,
  options: TimeAgoOptions
): TimedText {
  const { time, isDay } = parsed
  const date = new CalendarDate(time, isDay, options.timeZone)
  const age = now - time
  const direction = age < 0 ? -1 : 1
  const distance = Math.abs(age)
  const limit = options.until
    ? date.distanceTo(options.until, direction)
    : Infinity

  if (distance >= limit) {
    return {
      text: toDateText(parsed, options),
      changesAt: age < 0 ? time - limit + 1 : Infinity
    }
  }

  const measured = toScale(date, direction, options).measure(distance)

  return {
    text: toText(measured, direction, isDay, options),
    changesAt:
      direction < 0
        ? nextChangeAhead(date, measured, options)
        : Math.ceil(time + Math.min(measured.to, limit))
  }
}

function toScale(
  date: CalendarDate,
  direction: 1 | -1,
  { units = ALL_UNITS, rounding }: TimeAgoOptions
): UnitScale<TimeAgoUnit> {
  const dayUnits = units.filter(unit => DAY_UNITS.includes(unit))

  return new UnitScale(
    date,
    direction,
    date.isDay ? (dayUnits.length ? dayUnits : ['days']) : units,
    rounding ?? (direction < 0 ? 'nearest' : 'floor')
  )
}

/** For a date in the future. Its distance gets shorter. */
function nextChangeAhead(
  date: CalendarDate,
  { count, unit, from }: UnitCount<TimeAgoUnit>,
  options: TimeAgoOptions
): number {
  if (count) {
    // The text stays up to and including the distance `from`.
    return Math.floor(date.time - from) + 1
  }

  // "now" goes on after the date, "in 0 days" becomes "0 days ago".
  return isNow(unit)
    ? date.time + toScale(date, 1, options).measure(0).to
    : date.time
}

function isNow(unit: TimeAgoUnit): boolean {
  return unit === 'seconds' || unit === 'minutes'
}

function toText(
  { count, unit }: UnitCount<TimeAgoUnit>,
  direction: 1 | -1,
  isDay: boolean,
  { style = 'long', suffix = true, locale = browserLocale() }: TimeAgoOptions
): string {
  if (!suffix) {
    return toUnitText(count, unit, style, locale)
  }

  const format = (numeric: 'auto' | 'always') =>
    intl(Intl.RelativeTimeFormat, locale, { style, numeric })

  if (!count && isNow(unit)) {
    return format('auto').format(0, 'second')
  }

  // Only a day has a yesterday. 30 hours ago can be the day before yesterday.
  return format(isDay && unit === 'days' ? 'auto' : 'always').format(
    -direction * count,
    toSingular(unit)
  )
}

function toDateText(
  { time, isDay }: ParsedTime,
  { dateFormat, locale = browserLocale(), timeZone }: TimeAgoOptions
): string {
  return isDay
    ? toDayFormat(locale, dateFormat ?? {}).format(time)
    : toDateFormat(
        locale,
        { ...dateFormat, timeZone },
        { dateStyle: 'medium' }
      ).format(time)
}
