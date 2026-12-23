import { Pipe, PipeTransform } from '@angular/core'
import { untimed } from '../format-options'
import { LiveText } from '../live-text'
import { TimeUnit } from '../time-unit'
import { duration, DurationOptions } from './duration'
import { DurationInput } from './duration-input'

/** `{{ 8100 | duration: 'seconds' }}` is "2 hours, 15 minutes". */
@Pipe({ name: 'duration', pure: false })
export class DurationPipe implements PipeTransform {
  private readonly liveText = new LiveText('duration')

  transform(
    value: number | null | undefined,
    unit: TimeUnit,
    options?: DurationOptions
  ): string | null
  transform(value: DurationInput, options?: DurationOptions): string | null
  transform(
    value: number | DurationInput,
    unitOrOptions?: TimeUnit | DurationOptions,
    options?: DurationOptions
  ): string | null {
    const isNumber = typeof unitOrOptions === 'string'
    const unit = isNumber ? unitOrOptions : undefined

    return this.liveText.get(
      [value, unit],
      isNumber ? options : unitOrOptions,
      settings => untimed(duration(value, unit, settings))
    )
  }
}
