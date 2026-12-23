import { Pipe, PipeTransform } from '@angular/core'
import { untimed } from '../format-options'
import { LiveText } from '../live-text'
import { TimeInput } from '../time-input'
import { DateTimeOptions, formatDateTime, mergeDateOptions } from './date-time'

/** `{{ date | dateTime: { timeZone: 'Europe/Zagreb' } }}` */
// Impure, a pure pipe would keep the old language after a change.
@Pipe({ name: 'dateTime', pure: false })
export class DateTimePipe implements PipeTransform {
  private readonly liveText = new LiveText('dateTime', mergeDateOptions)

  transform(value: TimeInput, options?: DateTimeOptions): string | null {
    return this.liveText.get([value], options, settings =>
      untimed(formatDateTime(value, settings))
    )
  }
}
