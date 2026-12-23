import {
  ApplicationRef,
  ChangeDetectorRef,
  Component,
  inject,
  LOCALE_ID,
  NgModule,
  PLATFORM_ID,
  Provider,
  signal,
  Type
} from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { provideTimePipes } from './provide-time-pipes'
import { TimeInput } from './time-input'
import { TIME_PIPES } from './time-pipes'
import { TimePipesConfig } from './time-pipes.config'

const SECOND = 1_000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const NOW = Date.UTC(2027, 2, 12, 13, 30)

const FORMATS = [
  'DateTimeFormat',
  'NumberFormat',
  'RelativeTimeFormat',
  'ListFormat'
] as const
const originalFormats = {
  DateTimeFormat: Intl.DateTimeFormat,
  NumberFormat: Intl.NumberFormat,
  RelativeTimeFormat: Intl.RelativeTimeFormat,
  ListFormat: Intl.ListFormat
}

let isHidden = false

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  jest.spyOn(console, 'warn').mockImplementation()
  isHidden = false
  jest.spyOn(document, 'hidden', 'get').mockImplementation(() => isHidden)
})

afterEach(() => {
  TestBed.resetTestingModule()
  jest.useRealTimers()
})

/** Renders and then never asks for change detection, that is the job of the pipes. */
function render<T>(
  component: Type<T>,
  config?: TimePipesConfig,
  providers: Provider[] = []
): ComponentFixture<T> {
  TestBed.configureTestingModule({
    providers: [config ? provideTimePipes(config) : [], providers]
  })

  const fixture = TestBed.createComponent(component)

  jest.advanceTimersByTime(0)
  return fixture
}

function textOf(fixture: ComponentFixture<unknown>, selector = 'p'): string {
  return fixture.nativeElement.querySelector(selector).textContent
}

function wait(ms: number): void {
  // Angular renders in a frame after a signal has changed.
  jest.advanceTimersByTime(ms + 20)
}

@Component({
  imports: [TIME_PIPES],
  template: `<p>{{ value() | timeAgo: options() }}</p>`
})
class TimeAgoComponent {
  readonly value = signal<TimeInput>(NOW - 57 * SECOND)
  readonly options = signal<{ locale?: string; live?: boolean } | undefined>(
    undefined
  )
}

describe('a live text', () => {
  it('updates itself', () => {
    const fixture = render(TimeAgoComponent)

    expect(textOf(fixture)).toBe('57 seconds ago')

    wait(SECOND)
    expect(textOf(fixture)).toBe('58 seconds ago')

    wait(2 * SECOND)
    expect(textOf(fixture)).toBe('1 minute ago')

    wait(HOUR)
    expect(textOf(fixture)).toBe('1 hour ago')

    wait(3 * DAY)
    expect(textOf(fixture)).toBe('3 days ago')
  })

  it('shows a new value with the current time', () => {
    const fixture = render(TimeAgoComponent)
    wait(30 * MINUTE)
    fixture.componentInstance.value.set(Date.now() - 10 * SECOND)
    wait(0)

    expect(textOf(fixture)).toBe('10 seconds ago')

    wait(2 * SECOND)
    expect(textOf(fixture)).toBe('11 seconds ago')
  })

  it('has one timer for a thousand texts and none after they are gone', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `
        @if (isShown()) {
          @for (row of rows; track row) {
            <p>{{ row | timeAgo }}</p>
          }
        }
      `
    })
    class ListComponent {
      readonly isShown = signal(true)
      readonly rows = Array.from({ length: 1_000 }, (_, i) => NOW - i * MINUTE)
    }

    const fixture = render(ListComponent)

    expect(fixture.nativeElement.querySelectorAll('p')).toHaveLength(1_000)
    expect(jest.getTimerCount()).toBe(1)

    fixture.componentInstance.isShown.set(false)
    wait(MINUTE)

    expect(jest.getTimerCount()).toBe(0)
  })

  it('leaves nothing behind when the app is gone', () => {
    const listen = jest.spyOn(document, 'addEventListener')
    render(TimeAgoComponent)
    const [, , options] =
      listen.mock.calls.find(([type]) => type === 'visibilitychange') ?? []

    expect(jest.getTimerCount()).toBe(1)

    TestBed.resetTestingModule()

    expect(jest.getTimerCount()).toBe(0)
    expect(options).toMatchObject({ signal: { aborted: true } })
  })

  it('changes all texts of the page on the same tick', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `<p>{{ first | timeAgo }} {{ second | timeAgo }}</p>`
    })
    class PairComponent {
      readonly first = NOW - 10_300
      readonly second = NOW - 20_700
    }

    const fixture = render(PairComponent)

    jest.advanceTimersByTime(980)
    expect(textOf(fixture)).toBe('10 seconds ago 20 seconds ago')

    jest.advanceTimersByTime(40)
    expect(textOf(fixture)).toBe('11 seconds ago 21 seconds ago')
  })

  it('makes a text once for options that are written in the template', () => {
    const now = jest.fn(() => NOW)

    @Component({
      imports: [TIME_PIPES],
      template: `<p>{{ value | timeAgo: { style: 'short' } }}{{ other() }}</p>`
    })
    class LiteralComponent {
      readonly value = NOW - 5 * HOUR
      readonly other = signal('')
    }

    const fixture = render(LiteralComponent, { now, live: false })
    now.mockClear()
    fixture.componentInstance.other.set('!')
    wait(0)

    expect(textOf(fixture)).toBe('5 hr. ago!')
    expect(now).not.toHaveBeenCalled()
  })

  it('rests in the hour before a midnight that does not exist', () => {
    jest.setSystemTime(Date.parse('2027-04-29T21:10:00Z'))
    const now = jest.fn(() => Date.now())

    @Component({
      imports: [TIME_PIPES],
      template: `<p>{{ '2027-04-29T18:00:00Z' | calendarTime }}</p>`
    })
    class EveningComponent {}

    render(EveningComponent, { now, timeZone: 'Africa/Cairo' })
    now.mockClear()
    wait(10 * SECOND)

    expect(now.mock.calls.length).toBeLessThan(10)
  })

  it('can be imported by an NgModule', () => {
    @NgModule({ imports: [TIME_PIPES], exports: [TIME_PIPES] })
    class SharedModule {}

    @Component({
      imports: [SharedModule],
      template: `<p>{{ 60 | duration: 'seconds' }}</p>`
    })
    class ModuleComponent {}

    expect(textOf(render(ModuleComponent))).toBe('1 minute')
  })

  it('builds no new formatters for new values', () => {
    let built = 0
    const originals = { ...originalFormats }

    for (const name of FORMATS) {
      const Original = originals[name] as new (...args: unknown[]) => object

      Object.assign(Intl, {
        [name]: class extends Original {
          constructor(...args: unknown[]) {
            super(...args)
            built++
          }
        }
      })
    }

    @Component({
      imports: [TIME_PIPES],
      template: `
        {{ value() | timeAgo: { until: { days: 1 } } }}
        {{ value() | countdown: { style: 'digital' } }}
        {{ value() | calendarTime }} {{ value() | dateTime }}
        {{ value() | dateRange: value() }}
        {{ value() | duration: 'milliseconds' }}
      `
    })
    class PollingComponent {
      readonly value = signal(NOW)
    }

    const fixture = render(PollingComponent)
    const poll = () => {
      fixture.componentInstance.value.set(Date.now() - 2 * DAY)
      wait(7)
    }

    poll()
    built = 0
    for (let i = 0; i < 50; i++) {
      poll()
    }

    Object.assign(Intl, originals)
    expect(built).toBe(0)
  })

  it('does not wait for a later text', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `<p>{{ seconds | timeAgo }} {{ hours | timeAgo }}</p>`
    })
    class OrderComponent {
      readonly seconds = NOW - 10 * SECOND
      readonly hours = NOW - 3 * HOUR
    }

    const fixture = render(OrderComponent)
    wait(SECOND)

    expect(textOf(fixture)).toBe('11 seconds ago 3 hours ago')
  })

  it('does not ask again and again for a text that is not rendered', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `<p>{{ value | timeAgo }}</p>`
    })
    class DetachedComponent {
      readonly view = inject(ChangeDetectorRef)
      readonly value = NOW - 10 * SECOND
    }

    const fixture = render(DetachedComponent)
    fixture.componentInstance.view.detach()
    wait(5 * SECOND)

    expect(textOf(fixture)).toBe('10 seconds ago')
    expect(jest.getTimerCount()).toBe(0)

    fixture.componentInstance.view.reattach()
    fixture.componentInstance.view.markForCheck()
    wait(0)

    expect(textOf(fixture)).toBe('15 seconds ago')
  })

  it('checks a component only when one of its texts changes', () => {
    let checks = 0

    @Component({
      imports: [TIME_PIPES],
      template: `<p>{{ value | timeAgo }}{{ count() }}</p>`
    })
    class CountingComponent {
      readonly value = NOW - 2 * HOUR
      count(): string {
        checks++
        return ''
      }
    }

    render(CountingComponent)
    checks = 0
    wait(59 * MINUTE)

    expect(checks).toBe(0)

    wait(MINUTE)

    expect(checks).toBeGreaterThan(0)
  })

  it('sleeps while the page is hidden and catches up', () => {
    const fixture = render(TimeAgoComponent)
    isHidden = true
    document.dispatchEvent(new Event('visibilitychange'))

    expect(jest.getTimerCount()).toBe(0)

    jest.setSystemTime(NOW + 2 * HOUR)
    isHidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    wait(0)

    expect(textOf(fixture)).toBe('2 hours ago')
  })

  it('starts in a hidden page and wakes with it', () => {
    isHidden = true
    const fixture = render(TimeAgoComponent)

    expect(textOf(fixture)).toBe('57 seconds ago')

    wait(MINUTE)
    expect(jest.getTimerCount()).toBe(0)

    isHidden = false
    window.dispatchEvent(new Event('pageshow'))
    wait(0)

    expect(textOf(fixture)).toBe('1 minute ago')
  })

  it('notices within 30 seconds that the computer was asleep', () => {
    const fixture = render(TimeAgoComponent)
    fixture.componentInstance.value.set(NOW - 5 * HOUR)
    wait(0)
    jest.setSystemTime(NOW + 3 * HOUR)
    wait(30 * SECOND)

    expect(textOf(fixture)).toBe('8 hours ago')
  })

  it('notices that the clock was set back', () => {
    const fixture = render(TimeAgoComponent)
    fixture.componentInstance.value.set(NOW - 5 * HOUR)
    wait(MINUTE)
    jest.setSystemTime(NOW - 3 * HOUR)
    wait(30 * SECOND)

    expect(textOf(fixture)).toBe('2 hours ago')
  })

  it('keeps the first text with live: false', () => {
    const fixture = render(TimeAgoComponent, { timeAgo: { live: false } })

    expect(jest.getTimerCount()).toBe(0)

    wait(DAY)
    expect(textOf(fixture)).toBe('57 seconds ago')

    fixture.componentInstance.options.set({ live: true })
    wait(0)
    expect(textOf(fixture)).toBe('1 day ago')
    expect(jest.getTimerCount()).toBe(1)

    fixture.componentInstance.options.set({ live: false })
    wait(0)
    expect(jest.getTimerCount()).toBe(0)
  })

  it('has an empty text and no timer without a value', () => {
    const fixture = render(TimeAgoComponent)
    fixture.componentInstance.value.set(null)
    wait(0)

    expect(textOf(fixture)).toBe('')
    expect(jest.getTimerCount()).toBe(0)
  })

  it('has a text and no timer on the server', () => {
    const fixture = render(TimeAgoComponent, undefined, [
      { provide: PLATFORM_ID, useValue: 'server' }
    ])

    expect(textOf(fixture)).toBe('57 seconds ago')
    expect(jest.getTimerCount()).toBe(0)
  })

  it('does not keep the app from being stable', async () => {
    render(TimeAgoComponent)

    await expect(TestBed.inject(ApplicationRef).whenStable()).resolves.toBe(
      undefined
    )
  })
})

@Component({
  imports: [TIME_PIPES],
  template: `
    <p id="ago">{{ now - 300000 | timeAgo }}</p>
    <p id="countdown">{{ now + 300000 | countdown }}</p>
    <p id="duration">{{ 300 | duration: 'seconds' }}</p>
    <p id="range">{{ '2027-05-12' | dateRange: '2027-05-15' }}</p>
    <p id="start">{{ '2027-05-12' | dateRange }}</p>
    <p id="calendar">{{ now | calendarTime }}</p>
    <p id="date">{{ now | dateTime }}</p>
  `
})
class AllComponent {
  readonly now = NOW
}

const PIPES = ['ago', 'countdown', 'duration', 'range', 'calendar', 'date']

function allTexts(fixture: ComponentFixture<AllComponent>): string[] {
  return PIPES.map(id => textOf(fixture, `#${id}`))
}

describe('provideTimePipes', () => {
  it('uses LOCALE_ID and the zone of the browser without it', () => {
    const texts = allTexts(
      render(AllComponent, undefined, [{ provide: LOCALE_ID, useValue: 'de' }])
    )

    expect(texts[0]).toBe('vor 5 Minuten')
    expect(texts[1]).toBe('5 Minuten')
    expect(texts[4]).toBe('heute, 14:30')
  })

  it('accepts a LOCALE_ID with an underscore', () => {
    const fixture = render(AllComponent, undefined, [
      { provide: LOCALE_ID, useValue: 'de_AT' }
    ])

    expect(textOf(fixture, '#ago')).toBe('vor 5 Minuten')
  })

  it('changes the language of every pipe at run time', () => {
    const locale = signal('en')
    const fixture = render(AllComponent, { locale })
    const english = allTexts(fixture)

    locale.set('hr')
    wait(0)

    const croatian = allTexts(fixture)

    expect(croatian[0]).toBe('prije 5 minuta')
    PIPES.forEach((_, i) => expect(croatian[i]).not.toBe(english[i]))
  })

  it('changes the time zone at run time', () => {
    const timeZone = signal<string | undefined>('UTC')
    const fixture = render(AllComponent, { timeZone, locale: 'en-GB' })

    expect(textOf(fixture, '#calendar')).toContain('13:30')
    expect(textOf(fixture, '#date')).toContain('13:30')

    timeZone.set('Asia/Tokyo')
    wait(0)

    expect(textOf(fixture, '#calendar')).toContain('22:30')
    expect(textOf(fixture, '#date')).toContain('22:30')
  })

  it('takes the time from another clock', () => {
    const fixture = render(TimeAgoComponent, {
      now: () => Date.now() + 10 * MINUTE
    })

    expect(textOf(fixture)).toBe('10 minutes ago')

    fixture.componentInstance.value.set(Date.now())
    wait(MINUTE)
    expect(textOf(fixture)).toBe('11 minutes ago')
  })

  it('counts the seconds of another clock', () => {
    const fixture = render(TimeAgoComponent, {
      now: () => Date.now() + 10 * SECOND
    })
    fixture.componentInstance.value.set(NOW)
    wait(0)

    expect(textOf(fixture)).toBe('10 seconds ago')

    wait(SECOND)
    expect(textOf(fixture)).toBe('11 seconds ago')
  })

  it('follows a server clock that is known later', () => {
    const serverOffset = signal(0)
    const fixture = render(AllComponent, {
      now: () => Date.now() + serverOffset()
    })
    wait(HOUR)

    expect(textOf(fixture, '#countdown')).toBe('0 seconds')

    serverOffset.set(-HOUR)
    wait(0)

    expect(textOf(fixture, '#countdown')).toBe('5 minutes')
    expect(textOf(fixture, '#ago')).toBe('5 minutes ago')
  })

  it('has defaults for each pipe, the template wins', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `
        <p id="default">{{ value | timeAgo }}</p>
        <p id="own">{{ value | timeAgo: { suffix: false, style: 'long' } }}</p>
        <p id="unset">{{ value | timeAgo: { style: undefined } }}</p>
        <p id="other">{{ 300 | duration: 'seconds' }}</p>
      `
    })
    class DefaultsComponent {
      readonly value = NOW - 5 * MINUTE
    }

    const fixture = render(DefaultsComponent, { timeAgo: { style: 'narrow' } })

    expect(textOf(fixture, '#default')).toBe('5m ago')
    expect(textOf(fixture, '#own')).toBe('5 minutes')
    expect(textOf(fixture, '#unset')).toBe('5m ago')
    expect(textOf(fixture, '#other')).toBe('5 minutes')
  })

  it('switches all timers off, one pipe can stay live', () => {
    const still = render(AllComponent, { live: false })

    expect(textOf(still, '#ago')).toBe('5 minutes ago')
    expect(jest.getTimerCount()).toBe(0)

    TestBed.resetTestingModule()
    render(AllComponent, { live: false, countdown: { live: true } })

    expect(jest.getTimerCount()).toBe(1)
  })

  it('replaces the date format of the app with that of a template', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `
        <p id="app">{{ value | dateTime }}</p>
        <p id="fields">
          {{ value | dateTime: { month: 'short', day: 'numeric' } }}
        </p>
        <p id="zone">{{ value | dateTime: { timeZone: 'Asia/Tokyo' } }}</p>
        <p id="range">
          {{ value | dateRange: value : { month: 'long', day: 'numeric' } }}
        </p>
        <p id="calendar">{{ value | calendarTime: { timeStyle: 'none' } }}</p>
      `
    })
    class FormatComponent {
      readonly value = '2027-01-12T16:30:00Z'
    }

    const fixture = render(FormatComponent, {
      dateTime: { dateStyle: 'long' },
      dateRange: { dateStyle: 'long' },
      calendarTime: { dateStyle: 'long' }
    })

    expect(textOf(fixture, '#app')).toBe('January 12, 2027')
    expect(textOf(fixture, '#fields').trim()).toBe('Jan 12')
    expect(textOf(fixture, '#zone')).toBe('January 13, 2027')
    expect(textOf(fixture, '#range').trim()).toBe('January 12')
    expect(textOf(fixture, '#calendar')).toBe('January 12, 2027')
  })

  it('takes a language from the options of one text', () => {
    const fixture = render(TimeAgoComponent, { locale: 'de' })
    fixture.componentInstance.options.set({ locale: 'hr' })
    wait(0)

    expect(textOf(fixture)).toBe('prije 57 sekundi')
  })
})

describe('the other pipes', () => {
  it('counts down and stops at the end', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `<p>{{ end | countdown: { ended: 'over' } }}</p>`
    })
    class CountdownComponent {
      readonly end = NOW + 3 * SECOND
    }

    const fixture = render(CountdownComponent)
    const seen = [textOf(fixture)]

    for (let i = 0; i < 4; i++) {
      wait(SECOND)
      seen.push(textOf(fixture))
    }

    expect(seen).toEqual(['3 seconds', '2 seconds', '1 second', 'over', 'over'])
    expect(jest.getTimerCount()).toBe(0)
  })

  it('takes a duration with and without a unit', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `
        <p id="number">{{ 8100 | duration: 'seconds' }}</p>
        <p id="options">
          {{ 8100 | duration: 'seconds' : { style: 'digital' } }}
        </p>
        <p id="object">{{ { hours: 2 } | duration }}</p>
        <p id="iso">{{ 'PT2H' | duration: { style: 'narrow' } }}</p>
      `
    })
    class DurationComponent {}

    const fixture = render(DurationComponent)

    expect(textOf(fixture, '#number')).toBe('2 hours, 15 minutes')
    expect(textOf(fixture, '#options').trim()).toBe('2:15:00')
    expect(textOf(fixture, '#object')).toBe('2 hours')
    expect(textOf(fixture, '#iso')).toBe('2h')
  })

  it('turns today into yesterday at midnight', () => {
    const fixture = render(AllComponent, { timeZone: 'UTC' })

    expect(textOf(fixture, '#calendar')).toContain('today')

    wait(10.5 * HOUR)

    expect(textOf(fixture, '#calendar')).toContain('yesterday')
  })

  it('changes the end of a range', () => {
    @Component({
      imports: [TIME_PIPES],
      template: `<p>{{ '2027-05-12' | dateRange: end() }}</p>`
    })
    class RangeComponent {
      readonly end = signal<string | null>(null)
    }

    const fixture = render(RangeComponent)

    expect(textOf(fixture)).toBe('May 12, 2027')

    fixture.componentInstance.end.set('2027-05-15')
    wait(0)

    expect(textOf(fixture)).toContain('15')
  })
})
