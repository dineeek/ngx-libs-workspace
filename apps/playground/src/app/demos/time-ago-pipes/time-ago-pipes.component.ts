import { DatePipe } from '@angular/common'
import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { RouterLink } from '@angular/router'
import { TextStyle, TIME_PIPES } from 'ngx-time-ago-pipes'
import { CodeBlockComponent } from '../../shared/code-block/code-block.component'
import { demoLanguage } from './demo-language'

interface FeedEntry {
  id: number
  text: string
  date: Date
}

const SECOND = 1_000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const NEWS = [
  'Ana shared a document with you',
  'Your report is ready',
  'Luka answered your comment',
  'Version 2.4 is live'
]

@Component({
  selector: 'ngx-libs-workspace-time-ago-pipes-demo',
  templateUrl: './time-ago-pipes.component.html',
  styleUrls: ['./time-ago-pipes.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CodeBlockComponent, DatePipe, RouterLink, TIME_PIPES]
})
export class TimeAgoPipesDemoComponent {
  private readonly now = Date.now()

  protected readonly language = demoLanguage
  protected readonly languages = [
    { code: 'en', name: 'English' },
    { code: 'de', name: 'Deutsch' },
    { code: 'hr', name: 'Hrvatski' },
    { code: 'ja', name: '日本語' },
    { code: 'ar-EG', name: 'العربية' }
  ]

  protected readonly style = signal<TextStyle>('long')
  protected readonly styles: TextStyle[] = ['long', 'short', 'narrow']

  protected readonly feed = signal<FeedEntry[]>([
    this.entry(0, 'Ana commented on your plan', 5 * SECOND),
    this.entry(1, 'The build has finished', 52 * SECOND),
    this.entry(2, 'Luka opened a pull request', 14 * MINUTE),
    this.entry(3, 'You signed in on a new phone', 3 * HOUR),
    this.entry(4, 'The invoice was paid', 2 * DAY)
  ])

  protected readonly meeting = new Date(this.now)
  protected readonly timeZones = [
    { name: 'Europe/Zagreb', city: 'Zagreb' },
    { name: 'America/New_York', city: 'New York' },
    { name: 'Asia/Tokyo', city: 'Tokyo' }
  ]

  protected readonly newYear = new Date(
    new Date(this.now).getFullYear() + 1,
    0,
    1
  )
  protected readonly teaTime = signal<Date | null>(null)

  protected readonly seconds = signal(8_100)

  protected readonly start = signal(this.toDay(3))
  protected readonly end = signal(this.toDay(6))

  protected readonly days = [1, 0, -1, -3, -20].map(
    days => new Date(this.now + days * DAY)
  )

  protected readonly setupSnippet = `imports: [TimeAgoPipe]

<time>{{ comment.date | timeAgo }}</time>`

  protected readonly providerSnippet = `// app.config.ts, only if you need it
provideTimePipes({
  locale: language,      // a signal, all texts follow it
  timeZone: 'Europe/Zagreb',
  timeAgo: { until: { days: 7 } }
})`

  protected readonly zoneSnippet = `{{ meeting | dateTime: { timeZone: 'Asia/Tokyo' } }}`

  protected readonly countdownSnippet = `{{ newYear | countdown: { maxUnits: 4 } }}
{{ tea | countdown: { style: 'digital', ended: 'Tea is ready' } }}`

  protected readonly durationSnippet = `{{ seconds | duration: 'seconds' }}
{{ seconds | duration: 'seconds' : { style: 'narrow' } }}
{{ seconds | duration: 'seconds' : { style: 'digital' } }}`

  protected readonly rangeSnippet = `{{ start | dateRange: end }}`

  protected readonly calendarSnippet = `{{ date | calendarTime }}`

  protected readonly replacements = [
    { old: 'amTimeAgo', new: 'timeAgo' },
    { old: 'amTimeAgo: true', new: 'timeAgo: { suffix: false }' },
    { old: 'amCalendar', new: 'calendarTime' },
    {
      old: "amDuration: 'seconds'",
      new: "duration: 'seconds' : { maxUnits: 1, rounding: 'nearest' }"
    },
    { old: "amDateFormat: 'LL'", new: "dateTime: { dateStyle: 'long' }" },
    { old: "amLocale: 'de'", new: "timeAgo: { locale: 'de' }" },
    { old: 'amUtc', new: "dateTime: { timeZone: 'UTC' }" }
  ]

  protected addNews(): void {
    this.feed.update(feed => {
      const id = feed[0].id < 5 ? 5 : feed[0].id + 1

      return [this.entry(id, NEWS[id % NEWS.length], 0), ...feed.slice(0, 5)]
    })
  }

  protected makeTea(): void {
    this.teaTime.set(new Date(Date.now() + 5 * SECOND))
  }

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement).value
  }

  private entry(id: number, text: string, age: number): FeedEntry {
    return { id, text, date: new Date(Date.now() - age) }
  }

  private toDay(daysAhead: number): string {
    return new Date(this.now + daysAhead * DAY).toISOString().slice(0, 10)
  }
}
