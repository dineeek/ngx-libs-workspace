import { Pipe, PipeTransform } from '@angular/core'
import { LiveText } from '../live-text'
import { TimeInput } from '../time-input'
import { timeAgo, TimeAgoOptions } from './time-ago'

/** `{{ date | timeAgo }}` is "5 minutes ago" and updates itself. */
@Pipe({ name: 'timeAgo', pure: false })
export class TimeAgoPipe implements PipeTransform {
  private readonly liveText = new LiveText('timeAgo')

  transform(value: TimeInput, options?: TimeAgoOptions): string | null {
    return this.liveText.get([value], options, (settings, now) =>
      timeAgo(value, { ...settings, now })
    )
  }
}
