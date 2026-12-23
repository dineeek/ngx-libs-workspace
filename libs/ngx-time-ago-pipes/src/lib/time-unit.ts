export type TimeUnit =
  | 'years'
  | 'months'
  | 'weeks'
  | 'days'
  | 'hours'
  | 'minutes'
  | 'seconds'
  | 'milliseconds'

/** `'long'` is 5 minutes, `'short'` 5 min and `'narrow'` 5m. */
export type TextStyle = 'long' | 'short' | 'narrow'

/** `'floor'` drops what is left of a unit, `'nearest'` rounds half a unit up. */
export type Rounding = 'floor' | 'nearest'

/** From large to small. Months and years are averages, exact ones need a date. */
export const UNIT_MS: Record<TimeUnit, number> = {
  years: 31_556_952_000,
  months: 2_629_746_000,
  weeks: 604_800_000,
  days: 86_400_000,
  hours: 3_600_000,
  minutes: 60_000,
  seconds: 1_000,
  milliseconds: 1
}

export function fromLargeToSmall<Unit extends TimeUnit>(
  units: readonly Unit[]
): Unit[] {
  if (!units.length) {
    throw new Error('"units" needs at least one unit.')
  }

  return [...units].sort((a, b) => UNIT_MS[b] - UNIT_MS[a])
}
