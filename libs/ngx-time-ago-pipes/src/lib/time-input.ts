import { warn } from './warn'

/**
 * A point in time. Objects of Temporal, Luxon, Firestore, moment and Day.js work as they are.
 * A string without a time, such as `'2027-03-12'` or `'2027-03'`, is that day in every time zone.
 */
export type TimeInput =
  | Date
  | number
  | string
  | { readonly epochMilliseconds: number }
  | { toMillis(): number }
  | { toDate(): Date }
  | { toJSON(): string }
  | null
  | undefined

export interface ParsedTime {
  /** Milliseconds since 1970. For a day without a time its midnight in UTC. */
  time: number
  isDay: boolean
}

const ISO_DAY = /^\d{4}(-\d{2}(-\d{2})?)?$/
const DAY_OR_MONTH_FIRST = /^\d{1,2}[./-]/

export function parseTime(value: TimeInput): ParsedTime | null {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const input = toDateInput(value)
  const time = new Date(input).getTime()

  if (
    Number.isNaN(time) ||
    (typeof input === 'string' && isImpossible(input))
  ) {
    warn(`"${value}" is not a date.`)
    return null
  }

  if (typeof input === 'string' && DAY_OR_MONTH_FIRST.test(input)) {
    warn(`"${input}" is not an ISO date, browsers take the month first.`)
  }

  if (typeof value === 'number' && value >= 0 && value < 1e10) {
    warn(`${value} looks like seconds. A date needs milliseconds since 1970.`)
  }

  return { time, isDay: typeof input === 'string' && ISO_DAY.test(input) }
}

function toDateInput(value: NonNullable<TimeInput>): Date | number | string {
  if (typeof value !== 'object' || value instanceof Date) {
    return value
  }

  if ('epochMilliseconds' in value) {
    return value.epochMilliseconds
  }

  if ('toMillis' in value) {
    return value.toMillis()
  }

  return 'toDate' in value ? value.toDate() : value.toJSON()
}

/** Browsers read '12' as December 2001, and 30 February as 2 March. */
function isImpossible(input: string): boolean {
  const [day] = /^\d{4}-\d{2}-\d{2}/.exec(input) ?? []

  return day
    ? !new Date(day).toISOString().startsWith(day)
    : !/\d{4}/.test(input)
}
