import { toDateFormat, toDayFormat } from '../date-time/date-time'
import { browserLocale, FormatOptions } from '../format-options'
import { safely } from '../safely'
import { ParsedTime, parseTime, TimeInput } from '../time-input'
import { fromWallClock } from '../wall-clock'

/** Everything `Intl.DateTimeFormat` knows. Default is a medium date. */
export interface DateRangeOptions
  extends FormatOptions, Intl.DateTimeFormatOptions {}

/** Writes what both dates share once. Without an end only the start is shown. */
export function formatDateRange(
  start: TimeInput,
  end?: TimeInput,
  { locale = browserLocale(), ...format }: DateRangeOptions = {}
): string | null {
  return safely(() => {
    const from = parseTime(start)
    const isOpen = end === null || end === undefined || end === ''
    const to = isOpen ? from : parseTime(end)

    if (!from || !to) {
      return null
    }

    if (from.isDay && to.isDay) {
      return formatInOrder(toDayFormat(locale, format), from.time, to.time)
    }

    const toInstant = ({ time, isDay }: ParsedTime) =>
      isDay ? fromWallClock(time, format.timeZone) : time

    return formatInOrder(
      toDateFormat(locale, format, { dateStyle: 'medium' }),
      toInstant(from),
      toInstant(to)
    )
  })
}

function formatInOrder(
  format: Intl.DateTimeFormat,
  start: number,
  end: number
): string {
  return format.formatRange(Math.min(start, end), Math.max(start, end))
}
