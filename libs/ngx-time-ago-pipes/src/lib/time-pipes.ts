import { CalendarTimePipe } from './calendar-time/calendar-time.pipe'
import { CountdownPipe } from './countdown/countdown.pipe'
import { DateRangePipe } from './date-range/date-range.pipe'
import { DateTimePipe } from './date-time/date-time.pipe'
import { DurationPipe } from './duration/duration.pipe'
import { TimeAgoPipe } from './time-ago/time-ago.pipe'

/** All six pipes, for the `imports` of a component or an NgModule. */
// Not `as const`, an NgModule takes no readonly list.
export const TIME_PIPES: [
  typeof CalendarTimePipe,
  typeof CountdownPipe,
  typeof DateRangePipe,
  typeof DateTimePipe,
  typeof DurationPipe,
  typeof TimeAgoPipe
] = [
  CalendarTimePipe,
  CountdownPipe,
  DateRangePipe,
  DateTimePipe,
  DurationPipe,
  TimeAgoPipe
]
