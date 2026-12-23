import { Pipe, PipeTransform } from '@angular/core'
import { LiveText } from '../live-text'
import { TimeInput } from '../time-input'
import { countdown, CountdownOptions } from './countdown'

/** `{{ deadline | countdown }}` is "2 days, 4 hours", updates itself and ends at zero. */
@Pipe({ name: 'countdown', pure: false })
export class CountdownPipe implements PipeTransform {
  private readonly liveText = new LiveText('countdown')

  transform(value: TimeInput, options?: CountdownOptions): string | null {
    return this.liveText.get([value], options, (settings, now) =>
      countdown(value, { ...settings, now })
    )
  }
}
