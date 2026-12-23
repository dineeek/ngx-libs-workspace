import { Pipe, PipeTransform } from '@angular/core'
import { mergeDateOptions } from '../date-time/date-time'
import { untimed } from '../format-options'
import { LiveText } from '../live-text'
import { TimeInput } from '../time-input'
import { DateRangeOptions, formatDateRange } from './date-range'

/** `{{ start | dateRange: end }}` is "Mar 12 – 15, 2027". */
@Pipe({ name: 'dateRange', pure: false })
export class DateRangePipe implements PipeTransform {
  private readonly liveText = new LiveText('dateRange', mergeDateOptions)

  transform(
    start: TimeInput,
    end?: TimeInput,
    options?: DateRangeOptions
  ): string | null {
    return this.liveText.get([start, end], options, settings =>
      untimed(formatDateRange(start, end, settings))
    )
  }
}
