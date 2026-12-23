import {
  DurationOptions,
  toClockUnits,
  toDurationText
} from '../duration/duration'
import { AtTime, LiveOptions, TimedText } from '../format-options'
import { safely } from '../safely'
import { parseTime, TimeInput } from '../time-input'
import { UNIT_MS } from '../time-unit'
import { fromWallClock } from '../wall-clock'

export interface CountdownOptions
  extends LiveOptions, Omit<DurationOptions, 'rounding'> {
  /** Text at the end, default is zero. */
  ended?: string
  /** Time zone in which a day without a time begins. Default is the one of the browser. */
  timeZone?: string
}

/** `formatCountdown(deadline)` is "2 days, 4 hours". */
export function formatCountdown(
  value: TimeInput,
  options?: CountdownOptions & AtTime
): string | null {
  return countdown(value, options)?.text ?? null
}

export function countdown(
  value: TimeInput,
  options: CountdownOptions & AtTime = {}
): TimedText | null {
  return safely(() => {
    const parsed = parseTime(value)

    if (!parsed) {
      return null
    }

    const { now = Date.now(), units = ['seconds'], ended, timeZone } = options
    const deadline = parsed.isDay
      ? fromWallClock(parsed.time, timeZone)
      : parsed.time
    const visible = options.style === 'digital' ? toClockUnits(units) : units
    const smallest = Math.min(...visible.map(unit => UNIT_MS[unit]))

    // Rounded up, zero means that the time is over.
    const left = Math.ceil(Math.max(deadline - now, 0) / smallest) * smallest
    const { text, step } = toDurationText(
      { months: 0, time: left, hasWeeks: false },
      options
    )

    if (!left) {
      return { text: ended ?? text, changesAt: Infinity }
    }

    const shown = Math.floor(left / step) * step

    return { text, changesAt: deadline - shown + smallest }
  })
}
