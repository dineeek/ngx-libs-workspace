import { fromLargeToSmall, Rounding, TimeUnit, UNIT_MS } from '../time-unit'
import { CalendarDate } from './calendar-date'

/** Rounded half a February is 0.46 of an average month, no unit starts earlier. */
const EARLIEST_START = 0.45

export interface UnitCount<Unit extends TimeUnit> {
  /** 0 when the distance is too short for the smallest unit. */
  count: number
  unit: Unit
  /** The text stays the same while the distance is at least this long. */
  from: number
  /** The text changes when the distance reaches this length. */
  to: number
}

/**
 * Finds the largest unit that fits into a distance and how often it does. A distance is always
 * measured from the date itself, because its days and months have different lengths.
 */
export class UnitScale<Unit extends TimeUnit> {
  private readonly units: Unit[]

  constructor(
    private readonly date: CalendarDate,
    private readonly direction: 1 | -1,
    units: readonly Unit[],
    private readonly rounding: Rounding
  ) {
    this.units = fromLargeToSmall(units)
  }

  measure(distance: number): UnitCount<Unit> {
    const fits = this.units.findIndex(
      (unit, i) =>
        // The calendar is slow, and most texts are far below a day.
        distance > UNIT_MS[unit] * EARLIEST_START &&
        distance >= this.unitStart(i)
    )

    if (fits < 0) {
      const smallest = this.units.length - 1

      return {
        count: 0,
        unit: this.units[smallest],
        from: 0,
        to: this.unitStart(smallest)
      }
    }

    const unit = this.units[fits]
    let count = Math.floor(distance / UNIT_MS[unit]) + 2

    while (count > 1 && distance < this.countStart(unit, count)) {
      count--
    }

    return {
      count,
      unit,
      from: count > 1 ? this.countStart(unit, count) : this.unitStart(fits),
      to: Math.min(
        this.countStart(unit, count + 1),
        fits > 0 ? this.unitStart(fits - 1) : Infinity
      )
    }
  }

  /** The distance from which a unit is used: 59.5 minutes are already an hour when rounding. */
  private unitStart(index: number): number {
    const unit = this.units[index]
    const smaller = this.units[index + 1]
    const exact = this.distanceOf(unit, 1)

    if (!smaller) {
      return this.countStart(unit, 1)
    }

    let count = Math.floor(exact / UNIT_MS[smaller])

    while (this.distanceOf(smaller, count) < exact) {
      count++
    }

    return Math.min(exact, this.countStart(smaller, count))
  }

  /** The distance from which `count` units are shown. */
  private countStart(unit: Unit, count: number): number {
    const exact = this.distanceOf(unit, count)

    return this.rounding === 'nearest'
      ? (this.distanceOf(unit, count - 1) + exact) / 2
      : exact
  }

  private distanceOf(unit: Unit, count: number): number {
    return this.date.distanceTo({ [unit]: count }, this.direction)
  }
}
