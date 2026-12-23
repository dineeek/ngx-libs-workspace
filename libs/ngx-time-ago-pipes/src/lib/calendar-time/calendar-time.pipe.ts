import { Pipe, PipeTransform } from '@angular/core'
import { LiveText } from '../live-text'
import { TimeInput } from '../time-input'
import { calendarTime, CalendarTimeOptions } from './calendar-time'

/** `{{ date | calendarTime }}` is "yesterday 2:30 PM" and updates itself at midnight. */
@Pipe({ name: 'calendarTime', pure: false })
export class CalendarTimePipe implements PipeTransform {
  private readonly liveText = new LiveText('calendarTime')

  transform(value: TimeInput, options?: CalendarTimeOptions): string | null {
    return this.liveText.get([value], options, (settings, now) =>
      calendarTime(value, { ...settings, now })
    )
  }
}
