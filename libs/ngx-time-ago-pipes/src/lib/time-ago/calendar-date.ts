import { DurationObject, sumOf } from '../duration/duration-input'
import { UNIT_MS } from '../time-unit'
import { addMonths, fromWallClock, toWallClock } from '../wall-clock'

/** A date that knows how long the days and months before and after it are. */
export class CalendarDate {
  private readonly wallClock: number

  constructor(
    readonly time: number,
    readonly isDay: boolean,
    private readonly timeZone?: string
  ) {
    this.wallClock = isDay ? time : toWallClock(time, timeZone)
  }

  /** Milliseconds to the date that is `duration` later, or earlier with direction -1. */
  distanceTo(duration: DurationObject, direction: 1 | -1): number {
    const { years = 0, months = 0, weeks = 0, days = 0 } = duration
    const allMonths = years * 12 + months
    const fullMonths = Math.trunc(allMonths)
    const allDays = weeks * 7 + days
    const rest =
      Math.round((allMonths - fullMonths) * UNIT_MS.months) +
      sumOf(duration, ['hours', 'minutes', 'seconds', 'milliseconds'])

    if (!fullMonths && !allDays) {
      return rest
    }

    const wallClock =
      addMonths(this.wallClock, direction * fullMonths) +
      direction * allDays * UNIT_MS.days
    const time = this.isDay
      ? wallClock
      : fromWallClock(wallClock, this.timeZone)

    return Math.abs(time - this.time) + rest
  }
}
