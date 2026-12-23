# ngx-time-ago-pipes

Angular pipes for everything an app says about time: "5 minutes ago", a
countdown of "2 days, 4 hours", "2 hours, 15 minutes", "Mar 12 – 15, 2027",
"yesterday 2:30 PM", and any date in any time zone. The texts update themselves
and come in every language the browser knows. For Angular 16 and later, without
a date library.

![A list of times that updates itself while the language changes](./screenshots/00-live-feed.gif)

<p align="start">
    <a href="https://www.npmjs.com/package/ngx-time-ago-pipes"><img alt="weekly downloads from npm" src="https://img.shields.io/npm/dw/ngx-time-ago-pipes.svg?style=flat-square"></a>
    <a href="https://www.npmjs.com/package/ngx-time-ago-pipes"><img alt="npm version" src="https://img.shields.io/npm/v/ngx-time-ago-pipes.svg?style=flat-square"></a>
    <a href="https://bundlephobia.com/package/ngx-time-ago-pipes"><img alt="minzipped size" src="https://img.shields.io/bundlephobia/minzip/ngx-time-ago-pipes?style=flat-square"></a>
</p>

[![CI](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml)
[![Coverage Status](https://coveralls.io/repos/github/dineeek/ngx-libs-workspace/badge.svg?branch=main)](https://coveralls.io/github/dineeek/ngx-libs-workspace?branch=main)
[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat-square)](https://github.com/prettier/prettier)

**[Live demo](https://dineeek.github.io/ngx-libs-workspace/ngx-time-ago-pipes)**
· **[Changelog](./CHANGELOG.md)** ·
**[Replace ngx-moment](#replace-ngx-moment)**

| Template                                             | Text                   |
| ---------------------------------------------------- | ---------------------- |
| `{{ date \| timeAgo }}`                              | 5 minutes ago          |
| `{{ deadline \| countdown }}`                        | 2 days, 4 hours        |
| `{{ 8100 \| duration: 'seconds' }}`                  | 2 hours, 15 minutes    |
| `{{ start \| dateRange: end }}`                      | Mar 12 – 15, 2027      |
| `{{ date \| calendarTime }}`                         | yesterday 2:30 PM      |
| `{{ date \| dateTime: { timeZone: 'Asia/Tokyo' } }}` | Mar 12, 2027, 10:30 PM |

## Features

- One timer for all texts of a page. It stops while nobody can see the page and
  catches up when they return.
- The timer does not check your `OnPush` components until one of their texts is
  due.
- "1 hour ago" and not "60 minutes ago". A missing or broken value gives an
  empty text and never "Invalid date".
- The language can change at run time, for all pipes at once.
- Takes dates, milliseconds, ISO texts and the date objects of Temporal, Luxon,
  moment, Day.js and Firestore.
- Works with zone.js and without it, and with server rendering.
- The same texts as plain functions for your TypeScript code.
- Needs only Angular. `timeAgo` adds about 4.5 kB compressed, all six pipes
  about 7 kB.

## Install

```shell
npm install ngx-time-ago-pipes
```

Import the pipes you use, or all of them with `TIME_PIPES`:

```ts
import { Component, Input } from '@angular/core'
import { TimeAgoPipe } from 'ngx-time-ago-pipes'

@Component({
  selector: 'app-comment',
  standalone: true, // the default from Angular 19 on
  imports: [TimeAgoPipe],
  template: `<time [attr.datetime]="date">{{ date | timeAgo }}</time>`
})
export class CommentComponent {
  @Input() date = ''
}
```

There is nothing to set up. In an NgModule the pipes go into `imports` as well.

## Time ago pipe

| Template                                        | Text                                     |
| ----------------------------------------------- | ---------------------------------------- |
| `{{ date \| timeAgo }}`                         | 5 minutes ago                            |
| `{{ date \| timeAgo: { style: 'narrow' } }}`    | 5m ago                                   |
| `{{ date \| timeAgo: { suffix: false } }}`      | 5 minutes                                |
| `{{ date \| timeAgo: { until: { days: 7 } } }}` | 5 minutes ago, after a week Mar 12, 2027 |

| Option       | Default                   | What it does                                                                                                                                                                                                   |
| ------------ | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `style`      | `'long'`                  | `'long'`, `'short'` or `'narrow'`                                                                                                                                                                              |
| `suffix`     | `true`                    | `false` leaves out "ago" and "in"                                                                                                                                                                              |
| `units`      | all                       | Units the text may use, from `'years'` to `'seconds'`. Without `'seconds'` the first minute is "now", without `'weeks'` you read "10 days ago". When `'days'` is the smallest one, five hours are "0 days ago" |
| `until`      |                           | From this distance on the date is shown, for example `{ days: 7 }`                                                                                                                                             |
| `dateFormat` | `{ dateStyle: 'medium' }` | Format of that date                                                                                                                                                                                            |
| `rounding`   |                           | The past is rounded down and the future to the nearest unit. `'floor'` or `'nearest'` sets one rule for both                                                                                                   |
| `live`       | `true`                    | `false` keeps the first text                                                                                                                                                                                   |

59 minutes and 40 seconds are "59 minutes ago", because the hour is not over. A
task due in three days is still due "in 3 days" a moment later. Days, weeks,
months and years follow the calendar of the time zone, so a day has 23 or 25
hours when the clocks change.

A date without a time, such as `'2027-03-12'`, is a day: `timeAgo` compares
calendar days and says "yesterday", "today" or "tomorrow", then "2 days ago".

## Countdown pipe

| Template                                               | Text                             |
| ------------------------------------------------------ | -------------------------------- |
| `{{ deadline \| countdown }}`                          | 2 days, 4 hours                  |
| `{{ deadline \| countdown: { style: 'digital' } }}`    | 52:14:09                         |
| `{{ deadline \| countdown: { ended: 'Time is up' } }}` | 2 days, 4 hours, then Time is up |

Takes the options `style`, `units` and `maxUnits` of a
[duration](#duration-pipe), and `live`. It shows at least one second until the
time is over, then zero or your text for `ended`.

## Duration pipe

| Template                                                   | Text                |
| ---------------------------------------------------------- | ------------------- |
| `{{ 8100 \| duration: 'seconds' }}`                        | 2 hours, 15 minutes |
| `{{ 8100 \| duration: 'seconds' : { style: 'narrow' } }}`  | 2h 15m              |
| `{{ 8100 \| duration: 'seconds' : { style: 'digital' } }}` | 2:15:00             |
| `{{ { hours: 2, minutes: 15 } \| duration }}`              | 2 hours, 15 minutes |
| `{{ 'PT2H15M' \| duration }}`                              | 2 hours, 15 minutes |

A number needs its unit. An object, a `Temporal.Duration` and an ISO text bring
their own.

| Option     | Default         | What it does                                                                                                                                          |
| ---------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `style`    | `'long'`        | `'long'`, `'short'`, `'narrow'` or `'digital'`                                                                                                        |
| `units`    | days to seconds | Units the text may use. `['hours', 'minutes']` writes 36 hours instead of 1 day, 12 hours. `'digital'` shows `'milliseconds'` as a fraction, 1:15.005 |
| `maxUnits` | `2`             | How many units count, from the largest one on. Zeros are left out, so 1 day and 5 minutes are "1 day" with `2`. Not for `'digital'`                   |
| `rounding` | `'floor'`       | `'nearest'` rounds the last unit                                                                                                                      |

## Date range pipe

| Template                                                                      | Text                          |
| ----------------------------------------------------------------------------- | ----------------------------- |
| `{{ start \| dateRange: end }}`                                               | Mar 12 – 15, 2027             |
| `{{ start \| dateRange: end : { dateStyle: 'medium', timeStyle: 'short' } }}` | Mar 12, 2027, 9:00 – 10:30 AM |

What both dates share is written once. Without an end you see the start. The
options are those of
[`Intl.DateTimeFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#options).

## Today, yesterday, tomorrow

| Template                                            | Text              |
| --------------------------------------------------- | ----------------- |
| `{{ date \| calendarTime }}`                        | yesterday 2:30 PM |
| `{{ date \| calendarTime: { timeStyle: 'none' } }}` | yesterday         |

The six days before and after say their weekday, older and later ones the date.
The text changes at midnight.

| Option      | Default    | What it does                                                                                                    |
| ----------- | ---------- | --------------------------------------------------------------------------------------------------------------- |
| `weekdays`  | `true`     | `false` shows the date instead of a weekday. Use it when a list has past and future dates, "Monday" can be both |
| `dateStyle` | `'medium'` | Style of the date                                                                                               |
| `timeStyle` | `'short'`  | Style of the time, `'none'` leaves it out                                                                       |
| `hour12`    |            | `false` is 14:30, `true` is 2:30 PM. Default is what the language uses                                          |

## Time zone names in a date pipe

| Template                                                                | Text                   |
| ----------------------------------------------------------------------- | ---------------------- |
| `{{ date \| dateTime: { timeZone: 'Asia/Tokyo' } }}`                    | Mar 12, 2027, 10:30 PM |
| `{{ date \| dateTime: { timeZone: 'Asia/Tokyo', dateStyle: 'full' } }}` | Friday, March 12, 2027 |

Angular's own `date` pipe takes offsets such as `'+0200'`. It does not know
names such as `'Europe/Zagreb'` and shows the time of the browser instead,
without a warning. `dateTime` knows the names, with their summer time, and takes
all options of
[`Intl.DateTimeFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#options).
Without a format it shows a medium date and a short time. A style such as
`dateStyle` cannot stand next to a single field such as `month`, the browser
refuses that and the text is empty.

A date without a time stays the same day in every time zone and never shows a
time.

## Language, time zone and defaults

The pipes speak the language of `LOCALE_ID` and need no `registerLocaleData()`.
Every pipe takes `locale`, and all but `duration` take `timeZone`. For the whole
app:

```ts
// app.config.ts
import { ApplicationConfig, signal } from '@angular/core'
import { provideTimePipes, TimePipesConfig } from 'ngx-time-ago-pipes'

export const language = signal('en')

export const timeSettings: TimePipesConfig = {
  locale: language, // a signal, all texts follow it
  timeZone: 'Europe/Zagreb',
  timeAgo: { style: 'short' },
  dateTime: { dateStyle: 'long' }
}

export const appConfig: ApplicationConfig = {
  providers: [provideTimePipes(timeSettings)]
}
```

| Setting                                                                     | What it does                                                                                                                 |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `locale`                                                                    | A language such as `'de'`, or a signal or function that returns it. Default `LOCALE_ID`                                      |
| `timeZone`                                                                  | A name such as `'Asia/Tokyo'`, or a signal or function. Default is the zone of the browser                                   |
| `now`                                                                       | Returns the current time in milliseconds, see below                                                                          |
| `live`                                                                      | `false` keeps the first text of every pipe                                                                                   |
| `timeAgo`, `countdown`, `duration`, `dateRange`, `calendarTime`, `dateTime` | Default options of each pipe. The options in a template win, and one field of a date there replaces the whole default format |

A second `provideTimePipes`, for a route or for the server, replaces the first
one as a whole.

When the clock of a computer is wrong, "in 2 minutes" can stand next to a new
comment. Take the time from your server. When `serverOffset` is a signal, it may
arrive later:

```ts
provideTimePipes({ now: () => Date.now() + serverOffset() })
```

## In TypeScript code

```ts
import { formatDuration, formatTimeAgo } from 'ngx-time-ago-pipes'

formatTimeAgo(date, { locale: 'de' }) // vor 5 Minuten
formatDuration(8100, 'seconds', { style: 'narrow' }) // 2h 15m
```

There are also `formatCountdown`, `formatDateRange`, `formatCalendarTime` and
`formatDateTime`. They take the options of the pipes, use the language of the
browser by default and do not read `provideTimePipes`.

## Server rendering

On the server each text is written once. In the browser it goes on from there.

A prerendered page is older. A blog post says "2 days ago" from the day of the
build until the page is hydrated, and search engines may read that. Let the
server write the date:

```ts
// app.config.server.ts, timeSettings are those of the app
provideTimePipes({ ...timeSettings, timeAgo: { until: { seconds: 0 } } })
```

## Replace ngx-moment

| ngx-moment                                                       | ngx-time-ago-pipes                                             |
| ---------------------------------------------------------------- | -------------------------------------------------------------- |
| `amTimeAgo`                                                      | `timeAgo`                                                      |
| `amTimeAgo: true`                                                | `timeAgo: { suffix: false }`                                   |
| `amCalendar`                                                     | `calendarTime`                                                 |
| `amDuration: 'seconds'`                                          | `duration: 'seconds' : { maxUnits: 1, rounding: 'nearest' }`   |
| `amDateFormat: 'LL'`                                             | `dateTime: { dateStyle: 'long' }`                              |
| `amDateFormat: 'LLL'`                                            | `dateTime: { dateStyle: 'long', timeStyle: 'short' }`          |
| `amDateFormat: 'DD.MM.YYYY'`                                     | `date: 'dd.MM.yyyy'` from Angular                              |
| `amLocale: 'de'`                                                 | the option `locale`, or `provideTimePipes`                     |
| `amUtc`                                                          | the option `timeZone: 'UTC'`                                   |
| `amFromUtc`                                                      | the option `timeZone: 'UTC'`, and the text has to end with `Z` |
| `amLocal`                                                        | leave it out                                                   |
| `amFromUnix`                                                     | multiply by 1000                                               |
| `amParse`, `amParseZone`                                         | parse in the component                                         |
| `amAdd`, `amSubtract`, `amDifference`, `amIsBefore`, `amIsAfter` | `computed()` in the component                                  |

What reads differently:

- moment says "an hour ago" from 45 minutes on and "a few seconds ago" below 45
  seconds. Here you read "45 minutes ago" and "20 seconds ago". Durations differ
  the same way: 22 hours are "a day" in moment, and 26 days "a month". For fewer
  changes use `units: ['minutes', 'hours', 'days', 'months', 'years']` with
  `rounding: 'nearest'`.
- `amCalendar` writes "Yesterday at 2:30 PM", "Last Monday at 2:30 PM" and older
  days as 03/04/2027. `calendarTime` writes "yesterday 2:30 PM", "Monday 2:30
  PM" and Mar 4, 2027, 2:30 PM.
- moment has no weeks. Leave `'weeks'` out of `units` to keep "10 days ago".
- Missing and broken dates give an empty text and not "Invalid date".
- moment dates and durations still work as values, so you can move one template
  at a time. Angular's `date` pipe does not take them, and it needs
  `registerLocaleData()` for other languages.

moment leaves your bundle only when nothing else imports it, for example the
moment adapter of Angular Material.

## In your tests

```ts
TestBed.configureTestingModule({
  providers: [
    provideTimePipes({
      now: () => Date.parse('2027-03-12T12:00:00Z'),
      timeZone: 'UTC',
      live: false // no timers
    })
  ]
})
```

## Good to know

- The texts come from the browser. Chrome, Firefox and Safari have different
  versions of the language data, so a comma or a short form can differ between
  them.
- Second by second texts can be up to one second late, because all texts of a
  page change on the same tick.
- A text without a time zone, such as `'2027-03-12T14:30:00'`, is in the zone of
  the browser. If your backend means UTC, it has to end with `Z`.
- Like Angular's `date` pipe, the pipes compare values by reference. Pass a new
  `Date` instead of changing the old one.
- Pass ISO texts. A year needs four digits, `'3/12/27'` gives an empty text.
  `'12.03.2027'` is 3 December for a browser, and a number below ten billion is
  most likely in seconds. All of them log a message in development.

## License

MIT © Dino Klicek
