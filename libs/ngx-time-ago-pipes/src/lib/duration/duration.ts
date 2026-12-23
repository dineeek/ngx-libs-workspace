import { browserLocale, FormatOptions } from '../format-options'
import { intl } from '../intl'
import { safely } from '../safely'
import {
  fromLargeToSmall,
  Rounding,
  TextStyle,
  TimeUnit,
  UNIT_MS
} from '../time-unit'
import { joinTexts, toUnitText } from '../unit-text'
import { DurationInput, ParsedDuration, parseDuration } from './duration-input'

export type DurationUnit = Exclude<TimeUnit, 'years' | 'months'>

export interface DurationOptions extends FormatOptions {
  /** `'digital'` is 2:15:00. Default `'long'`. */
  style?: TextStyle | 'digital'
  /**
   * Units the text may use, default days to seconds. Years and months of the value are always
   * shown, nothing else can stand for them.
   */
  units?: readonly DurationUnit[]
  /** How many units are shown at most, from the largest one on. Default 2. Not for `'digital'`. */
  maxUnits?: number
  /** Default `'floor'`. */
  rounding?: Rounding
}

const DEFAULT_UNITS: readonly DurationUnit[] = [
  'days',
  'hours',
  'minutes',
  'seconds'
]
const CLOCK_UNITS: readonly DurationUnit[] = [
  'hours',
  'minutes',
  'seconds',
  'milliseconds'
]

interface DurationPart {
  unit: TimeUnit
  count: number
}

export interface DurationText {
  text: string
  /** Length of the smallest unit that can be seen, in milliseconds. */
  step: number
}

/** `formatDuration(8100, 'seconds')` is "2 hours, 15 minutes". */
export function formatDuration(
  value: number | null | undefined,
  unit: TimeUnit,
  options?: DurationOptions
): string | null
export function formatDuration(
  value: DurationInput,
  options?: DurationOptions
): string | null
export function formatDuration(
  value: DurationInput | number,
  unitOrOptions?: TimeUnit | DurationOptions,
  options?: DurationOptions
): string | null {
  return typeof unitOrOptions === 'string'
    ? duration(value, unitOrOptions, options)
    : duration(value, undefined, unitOrOptions)
}

export function duration(
  value: DurationInput | number,
  unit?: TimeUnit,
  options: DurationOptions = {}
): string | null {
  return safely(() => {
    const parsed = parseDuration(value, unit)

    return parsed && toDurationText(parsed, options).text
  })
}

export function toDurationText(
  duration: ParsedDuration,
  options: DurationOptions
): DurationText {
  return options.style === 'digital'
    ? toDigitalText(duration, options)
    : toWordText(duration, options, options.style ?? 'long')
}

function toWordText(
  duration: ParsedDuration,
  { units, maxUnits = 2, rounding, locale = browserLocale() }: DurationOptions,
  style: TextStyle
): DurationText {
  if (!(maxUnits >= 1)) {
    throw new Error('"maxUnits" has to be 1 or more.')
  }

  const allowed = fromLargeToSmall(
    units ?? (duration.hasWeeks ? ['weeks', ...DEFAULT_UNITS] : DEFAULT_UNITS)
  )
  const { parts, step } = round(duration, rounding, time => {
    const all = split(duration.months, time, allowed)
    const first = all.findIndex(({ count }) => count)

    return first < 0 ? all.slice(-1) : all.slice(first, first + maxUnits)
  })
  const visible = parts.filter(({ count }) => count || parts.length === 1)

  return {
    text: joinTexts(
      toTexts(visible, isNegative(duration, parts), style, locale),
      style,
      locale
    ),
    step
  }
}

/** Units larger than an hour are words: 1 day, 2:15:00 */
function toDigitalText(
  duration: ParsedDuration,
  { units, rounding, locale = browserLocale() }: DurationOptions
): DurationText {
  const allowed = fromLargeToSmall(toClockUnits(units ?? ['hours', 'seconds']))
  const { parts, step } = round(duration, rounding, time =>
    split(duration.months, time, allowed)
  )
  const words = parts.filter(
    ({ unit, count }) =>
      UNIT_MS[unit] > UNIT_MS.hours && (count || UNIT_MS[unit] === step)
  )
  const digits = parts.filter(
    ({ unit, count }) =>
      UNIT_MS[unit] <= UNIT_MS.hours &&
      (units || words.length || count || unit !== 'hours')
  )
  const hasMinus = isNegative(duration, parts)
  const texts = toTexts(words, hasMinus, 'short', locale)

  if (digits.length) {
    texts.push(toClockText(digits, hasMinus && !words.length, locale))
  }

  return { text: joinTexts(texts, 'short', locale), step }
}

function toTexts(
  parts: DurationPart[],
  hasMinus: boolean,
  style: TextStyle,
  locale: string
): string[] {
  return parts.map(({ unit, count }, index) =>
    toUnitText(hasMinus && !index ? -count : count, unit, style, locale)
  )
}

/** 2:15:00, or 2:15:00.500 with milliseconds */
function toClockText(
  parts: DurationPart[],
  hasMinus: boolean,
  locale: string
): string {
  const counts = parts
    .filter(({ unit }) => unit !== 'milliseconds')
    .map(({ count }) => count)
  const last = counts.length - 1
  const milliseconds = parts.find(({ unit }) => unit === 'milliseconds')

  counts[last] += (milliseconds?.count ?? 0) / 1000

  return counts
    .map((count, index) =>
      intl(Intl.NumberFormat, locale, {
        minimumIntegerDigits: index ? 2 : 1,
        minimumFractionDigits: milliseconds && index === last ? 3 : 0,
        useGrouping: false
      }).format(hasMinus && !index ? -count : count)
    )
    .join(clockSeparator(locale))
}

/** A clock leaves no unit out between the first and the last one, and has at least two numbers. */
export function toClockUnits(units: readonly DurationUnit[]): DurationUnit[] {
  const words = units.filter(unit => UNIT_MS[unit] > UNIT_MS.hours)
  const positions = units
    .filter(unit => !words.includes(unit))
    .map(unit => CLOCK_UNITS.indexOf(unit))

  if (!positions.length) {
    return words
  }

  const seconds = CLOCK_UNITS.indexOf('seconds')
  const first = words.length ? 0 : Math.min(...positions, seconds)
  const last = Math.max(...positions, Math.min(first + 1, seconds))

  return [...words, ...CLOCK_UNITS.slice(first, last + 1)]
}

/** Danish and Finnish write 2.15.00. */
function clockSeparator(locale: string): string {
  const separator = intl(Intl.DateTimeFormat, locale, {
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23'
  })
    .formatToParts(0)
    .find(({ type }) => type === 'literal')?.value

  // Canadian French writes 14 h 30 for a time of day, but 2:15 for a duration.
  return separator?.length === 1 ? separator : ':'
}

function split(
  months: number,
  time: number,
  units: readonly DurationUnit[]
): DurationPart[] {
  const parts: DurationPart[] = []
  let rest = Math.abs(time)

  if (months) {
    parts.push(
      { unit: 'years', count: Math.floor(Math.abs(months) / 12) },
      { unit: 'months', count: Math.abs(months) % 12 }
    )
  }

  for (const unit of units) {
    const count = Math.floor(rest / UNIT_MS[unit])

    rest -= count * UNIT_MS[unit]
    parts.push({ unit, count })
  }

  return parts
}

function round(
  { time }: ParsedDuration,
  rounding: Rounding = 'floor',
  toParts: (time: number) => DurationPart[]
): { parts: DurationPart[]; step: number } {
  const parts = toParts(time)
  const step = UNIT_MS[parts[parts.length - 1].unit]

  return {
    // Rounding 59.9 minutes up makes an hour, so the parts are taken again.
    parts:
      rounding === 'nearest'
        ? toParts(Math.round(Math.abs(time) / step) * step)
        : parts,
    step
  }
}

/** Less than the smallest unit is 0 and not -0. */
function isNegative(
  { months, time }: ParsedDuration,
  parts: DurationPart[]
): boolean {
  return (months < 0 || time < 0) && parts.some(({ count }) => count)
}
