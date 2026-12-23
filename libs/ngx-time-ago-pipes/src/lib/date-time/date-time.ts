import { browserLocale, FormatOptions } from '../format-options'
import { intl } from '../intl'
import { safely } from '../safely'
import { parseTime, TimeInput } from '../time-input'

/** Everything `Intl.DateTimeFormat` knows. Default is a medium date and a short time. */
export interface DateTimeOptions
  extends FormatOptions, Intl.DateTimeFormatOptions {}

const DATE_FIELDS = [
  'dateStyle',
  'weekday',
  'era',
  'year',
  'month',
  'day'
] as const
const TIME_FIELDS = [
  'timeStyle',
  'dayPeriod',
  'hour',
  'minute',
  'second',
  'fractionalSecondDigits',
  'timeZoneName'
] as const
const FIELDS = [...DATE_FIELDS, ...TIME_FIELDS]

/** `formatDateTime(date, { timeZone: 'Europe/Zagreb' })` */
export function formatDateTime(
  value: TimeInput,
  { locale = browserLocale(), ...format }: DateTimeOptions = {}
): string | null {
  return safely(() => {
    const parsed = parseTime(value)

    if (!parsed) {
      return null
    }

    const { time, isDay } = parsed

    return isDay
      ? toDayFormat(locale, format).format(time)
      : toDateFormat(locale, format, {
          dateStyle: 'medium',
          timeStyle: 'short'
        }).format(time)
  })
}

/** `defaults` say what to show when `format` names no field of a date. */
export function toDateFormat(
  locale: string,
  format: Intl.DateTimeFormatOptions,
  defaults: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  // Chrome 112 writes 24:05 for `hour12: false`.
  const hours: Intl.DateTimeFormatOptions =
    format.hour12 === false ? { hour12: undefined, hourCycle: 'h23' } : {}

  return intl(Intl.DateTimeFormat, locale, {
    ...format,
    ...(hasFields(format) ? {} : defaults),
    ...hours
  })
}

/** For a date without a time, which is stored as its midnight in UTC and shows no time. */
export function toDayFormat(
  locale: string,
  format: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  return toDateFormat(
    locale,
    { ...without(format, TIME_FIELDS), timeZone: 'UTC' },
    { dateStyle: 'medium' }
  )
}

/** Intl refuses a style next to a single field, so the fields of a template replace all others. */
export function mergeDateOptions(
  defaults: DateTimeOptions,
  options: DateTimeOptions
): DateTimeOptions {
  return {
    ...(hasFields(options) ? without(defaults, FIELDS) : defaults),
    ...options
  }
}

function hasFields(format: Intl.DateTimeFormatOptions): boolean {
  return FIELDS.some(field => format[field] !== undefined)
}

function without(
  format: DateTimeOptions,
  fields: readonly (keyof Intl.DateTimeFormatOptions)[]
): DateTimeOptions {
  const rest = { ...format }

  fields.forEach(field => delete rest[field])
  return rest
}
