import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { RouterLink } from '@angular/router'

type LibCard = {
  readonly name: string
  readonly npm: string
  readonly route: string
  readonly tagline: string
  readonly preview: string
  readonly npmUrl: string
  readonly bullets: readonly string[]
}

@Component({
  selector: 'ngx-libs-workspace-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink]
})
export class HomeComponent {
  protected readonly libs: readonly LibCard[] = [
    {
      name: 'ngx-pass-code',
      npm: 'ngx-pass-code',
      route: '/ngx-pass-code',
      tagline:
        'OTP / pass-code input — one box per character. Autofocus, autoblur, paste-anywhere, exact-length validation.',
      preview: 'assets/preview-pass-code.png',
      npmUrl: 'https://www.npmjs.com/package/ngx-pass-code',
      bullets: [
        'text · number · password',
        'paste-anywhere',
        'passCodeComplete'
      ]
    },
    {
      name: 'ngx-numeric-range-form-field',
      npm: 'ngx-numeric-range-form-field',
      route: '/ngx-numeric-range-form-field',
      tagline:
        'Composite numeric range — two number inputs, one value. Four composable validators for order, bounds, completeness and span.',
      preview: 'assets/preview-numeric-range.png',
      npmUrl: 'https://www.npmjs.com/package/ngx-numeric-range-form-field',
      bullets: [
        'numericRangeOrderValid',
        'numericRangeBounds',
        'numericRangeWidth'
      ]
    },
    {
      name: 'ngx-phone-form-field',
      npm: 'ngx-phone-form-field',
      route: '/ngx-phone-form-field',
      tagline:
        'International phone number input. Country picker with SVG flags, AsYouType formatting via libphonenumber-js, E.164 output.',
      preview: 'assets/preview-phone.png',
      npmUrl: 'https://www.npmjs.com/package/ngx-phone-form-field',
      bullets: ['country picker', 'AsYouType format', 'phoneTypeIn validator']
    },
    {
      name: 'ngx-time-range-form-field',
      npm: 'ngx-time-range-form-field',
      route: '/ngx-time-range-form-field',
      tagline:
        'Composite time range — two <input type="time"> fields, one value. Four composable validators for order, bounds, completeness and span.',
      preview: 'assets/preview-time-range.png',
      npmUrl: 'https://www.npmjs.com/package/ngx-time-range-form-field',
      bullets: ['timeRangeOrderValid', 'timeRangeBounds', 'timeRangeWidth']
    },
    {
      name: 'ngx-overflow-tooltip',
      npm: 'ngx-overflow-tooltip',
      route: '/ngx-overflow-tooltip',
      tagline:
        'Headless directive that flags when text is ellipsized — ResizeObserver + MutationObserver, isTruncated signal. Compose with any tooltip surface.',
      preview: 'assets/preview-overflow-tooltip.png',
      npmUrl: 'https://www.npmjs.com/package/ngx-overflow-tooltip',
      bullets: [
        'isTruncated signal',
        'auto / single / multi',
        'no Material dep'
      ]
    },
    {
      name: 'ngx-chips-field',
      npm: 'ngx-chips-field',
      route: '/ngx-chips-field',
      tagline:
        'Chips / tags input — type, press Enter or comma, get a string array. Works with Signal Forms, Reactive Forms and ngModel.',
      preview: 'assets/preview-chips.png',
      npmUrl: 'https://www.npmjs.com/package/ngx-chips-field',
      bullets: ['paste a list', 'chipsUnique', 'Angular 22.3+']
    },
    {
      name: 'ngx-session-timeout',
      npm: 'ngx-session-timeout',
      route: '/ngx-session-timeout',
      tagline:
        'Idle detection and session timeout with signals. Warning countdown, sign-out in all tabs, keepalive, correct after reload and sleep.',
      preview: 'assets/preview-session-timeout.png',
      npmUrl: 'https://www.npmjs.com/package/ngx-session-timeout',
      bullets: ['all tabs in sync', 'keepalive', 'no zone.js needed']
    },
    {
      name: 'ngx-time-ago-pipes',
      npm: 'ngx-time-ago-pipes',
      route: '/ngx-time-ago-pipes',
      tagline:
        'Pipes for time ago, countdowns, durations, date ranges and time zones. Live texts in every language of the browser, without a date library.',
      preview: 'assets/preview-time-ago.png',
      npmUrl: 'https://www.npmjs.com/package/ngx-time-ago-pipes',
      bullets: ['one timer', 'Angular 16+', 'replaces ngx-moment']
    }
  ]

  protected readonly copiedNpm = signal<string | null>(null)

  protected copyInstall(pkg: string): void {
    if (!navigator.clipboard) {
      return
    }
    void navigator.clipboard.writeText(`npm install ${pkg}`).then(() => {
      this.copiedNpm.set(pkg)
      setTimeout(() => {
        if (this.copiedNpm() === pkg) {
          this.copiedNpm.set(null)
        }
      }, 1500)
    })
  }
}
