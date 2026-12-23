import { InjectionToken } from '@angular/core'
import { CalendarTimeOptions } from './calendar-time/calendar-time'
import { CountdownOptions } from './countdown/countdown'
import { DateRangeOptions } from './date-range/date-range'
import { DateTimeOptions } from './date-time/date-time'
import { DurationOptions } from './duration/duration'
import { TimeAgoOptions } from './time-ago/time-ago'

export interface TimePipesConfig {
  /** Default `LOCALE_ID`. A signal or a function changes the language at run time. */
  locale?: string | (() => string)
  /** Default is the time zone of the browser. */
  timeZone?: string | (() => string | undefined)
  /** The current time in milliseconds. For a server clock that differs, and for tests. */
  now?: () => number
  /** `false` keeps the first text of every pipe, which leaves no timer in a test. */
  live?: boolean
  /** Defaults for each pipe. The options in a template win. */
  timeAgo?: TimeAgoOptions
  duration?: DurationOptions
  countdown?: CountdownOptions
  dateRange?: DateRangeOptions
  calendarTime?: CalendarTimeOptions
  dateTime?: DateTimeOptions
}

export const TIME_PIPES_CONFIG = new InjectionToken<TimePipesConfig>(
  'ngx-time-ago-pipes config',
  { providedIn: 'root', factory: () => ({}) }
)
