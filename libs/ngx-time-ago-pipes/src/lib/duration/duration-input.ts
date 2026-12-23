import { TimeUnit, UNIT_MS } from '../time-unit'
import { warn } from '../warn'

export type DurationObject = { readonly [unit in TimeUnit]?: number }

/** A duration of moment or Day.js. */
export interface HumanizedDuration {
  humanize(): string
  toISOString(): string
}

/** `{ hours: 2, minutes: 15 }`, a `Temporal.Duration` or an ISO text such as `'PT2H15M'`. */
export type DurationInput =
  DurationObject | HumanizedDuration | string | null | undefined

/** Months have no fixed length, so they stay apart from the milliseconds. */
export interface ParsedDuration {
  months: number
  time: number
  hasWeeks: boolean
}

const TIME_UNITS = [
  'weeks',
  'days',
  'hours',
  'minutes',
  'seconds',
  'milliseconds'
] as const

const ISO_DURATION =
  /^([+-])?P(?=.)(?:([\d.]+)Y)?(?:([\d.]+)M)?(?:([\d.]+)W)?(?:([\d.]+)D)?(?:T(?=.)(?:([\d.]+)H)?(?:([\d.]+)M)?(?:([\d.]+)S)?)?$/
const ISO_NUMBER = /^\d+(\.\d+)?$/

export function parseDuration(
  value: DurationInput | number,
  unit?: TimeUnit
): ParsedDuration | null {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const duration = toDurationObject(value, unit)
  const parsed = duration && {
    months: (duration.years ?? 0) * 12 + (duration.months ?? 0),
    // 4.35 hours are 15659999.999999998 ms for a computer.
    time: Math.round(sumOf(duration, TIME_UNITS) * 1000) / 1000,
    hasWeeks: !!duration.weeks
  }

  // Nobody can say whether a month without 30 days is something or nothing.
  if (
    !parsed ||
    !isFinite(parsed.time + parsed.months) ||
    parsed.months * parsed.time < 0
  ) {
    warn(`${toText(value)} is not a duration.`)
    return null
  }

  return parsed
}

function toText(value: object | string | number): string {
  return typeof value === 'object' ? JSON.stringify(value) : `"${value}"`
}

/** In milliseconds. */
export function sumOf(
  duration: DurationObject,
  units: readonly TimeUnit[]
): number {
  return units.reduce(
    (total, unit) => total + (duration[unit] ?? 0) * UNIT_MS[unit],
    0
  )
}

function toDurationObject(
  value: NonNullable<DurationInput> | number,
  unit?: TimeUnit
): DurationObject | null {
  if (typeof value === 'number') {
    if (!unit || !(unit in UNIT_MS)) {
      throw new Error('A number needs its unit, such as "seconds".')
    }

    return { [unit]: value }
  }

  if (typeof value === 'object') {
    return 'humanize' in value ? toDurationObject(value.toISOString()) : value
  }

  const match = ISO_DURATION.exec(value)

  if (!match) {
    return null
  }

  const [years, months, weeks, days, hours, minutes, seconds] = match
    .slice(2)
    .map((text = '0') =>
      ISO_NUMBER.test(text) ? Number(`${match[1] ?? ''}${text}`) : NaN
    )

  return { years, months, weeks, days, hours, minutes, seconds }
}
