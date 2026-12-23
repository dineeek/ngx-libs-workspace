import { toDateFormat } from '../date-time/date-time'
import {
  AtTime,
  browserLocale,
  LiveOptions,
  TimedText
} from '../format-options'
import { intl } from '../intl'
import { safely } from '../safely'
import { parseTime, TimeInput } from '../time-input'
import { nextMidnight, toDayNumber, toWallClock } from '../wall-clock'

type DateStyle = Intl.DateTimeFormatOptions['dateStyle']

export interface CalendarTimeOptions extends LiveOptions {
  /** `false` shows the date for every day but yesterday, today and tomorrow. */
  weekdays?: boolean
  /** Default `'medium'`. */
  dateStyle?: DateStyle
  /** Default `'short'`, `'none'` leaves the time out. */
  timeStyle?: DateStyle | 'none'
  /** `false` is 14:30 and `true` is 2:30 PM. Default is what the language uses. */
  hour12?: boolean
  /** Default is the time zone of the browser. */
  timeZone?: string
}

const NEAR_DAYS = 6

/** `formatCalendarTime(date)` is "yesterday 2:30 PM". */
export function formatCalendarTime(
  value: TimeInput,
  options?: CalendarTimeOptions & AtTime
): string | null {
  return calendarTime(value, options)?.text ?? null
}

export function calendarTime(
  value: TimeInput,
  options: CalendarTimeOptions & AtTime = {}
): TimedText | null {
  return safely(() => {
    const parsed = parseTime(value)

    if (!parsed) {
      return null
    }

    const { now = Date.now(), timeZone } = options
    const { time, isDay } = parsed
    const day = toDayNumber(isDay ? time : toWallClock(time, timeZone))
    const daysAhead = day - toDayNumber(toWallClock(now, timeZone))

    return {
      text: toText(
        time,
        daysAhead,
        isDay ? { ...options, timeZone: 'UTC', timeStyle: 'none' } : options
      ),
      changesAt: daysAhead < -NEAR_DAYS ? Infinity : nextMidnight(now, timeZone)
    }
  })
}

function toText(
  time: number,
  daysAhead: number,
  {
    weekdays = true,
    dateStyle = 'medium',
    timeStyle = 'short',
    hour12,
    locale = browserLocale(),
    timeZone
  }: CalendarTimeOptions
): string {
  const format = (fields: Intl.DateTimeFormatOptions) =>
    toDateFormat(locale, { ...fields, hour12, timeZone }, {}).format(time)
  const clock = timeStyle === 'none' ? {} : { timeStyle }
  const isNamed = Math.abs(daysAhead) <= 1

  if (!isNamed && !(weekdays && Math.abs(daysAhead) <= NEAR_DAYS)) {
    return format({ dateStyle, ...clock })
  }

  const day = isNamed
    ? intl(Intl.RelativeTimeFormat, locale, { numeric: 'auto' }).format(
        daysAhead,
        'day'
      )
    : format({ weekday: 'long' })

  return timeStyle === 'none' ? day : day + dayEnd(locale) + format(clock)
}

/** What a language writes between a day and a time: a space, a comma or nothing. */
function dayEnd(locale: string): string {
  const [first, second] = intl(Intl.DateTimeFormat, locale, {
    weekday: 'long',
    hour: 'numeric'
  }).formatToParts(0)

  // Japanese and Korean put the weekday in brackets, which does not fit "yesterday".
  if (first.type !== 'weekday') {
    return ' '
  }

  return second.type === 'literal' ? second.value : ''
}
