import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  signal
} from '@angular/core'
import { RouterLink } from '@angular/router'
import { SessionTimeout } from 'ngx-session-timeout'
import { CodeBlockComponent } from '../../shared/code-block/code-block.component'
import { BUTTON_ONLY_KEY } from './demo-storage'

@Component({
  selector: 'ngx-libs-workspace-session-timeout-demo',
  templateUrl: './session-timeout.component.html',
  styleUrls: ['./session-timeout.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CodeBlockComponent, RouterLink]
})
export class SessionTimeoutDemoComponent {
  protected readonly isButtonOnly = signal(
    !!localStorage.getItem(BUTTON_ONLY_KEY)
  )

  protected readonly pause = new SessionTimeout({
    name: 'draft',
    storage: 'memory',
    idle: 2,
    warning: false
  })
  protected readonly text = signal('')
  protected readonly savedText = signal('')
  protected readonly draftState = computed(() => {
    if (this.text() !== this.savedText()) {
      return 'Not saved yet'
    }

    return this.savedText() ? 'Draft saved' : 'Nothing to save'
  })

  protected readonly setupSnippet = `// app.config.ts
provideSessionTimeout({
  idle: 14 * 60,
  warning: 60,
  keepalive: {
    every: 5 * 60,
    run: () => firstValueFrom(inject(AuthApi).refresh())
  },
  onEnd: reason =>
    inject(Router).navigate(['/login'], {
      queryParams: { reason }
    })
})`

  protected readonly lifeSnippet = `session.start()       // after every login
session.resume()      // app start, when the user is signed in
session.endSession()  // logout, ends the session in all tabs
session.stop()        // stops watching in this tab only`

  protected readonly dialogSnippet = `@if (session.state() === 'warning') {
  <p>You will be signed out in {{ session.remaining() }} s</p>
  <button (click)="session.extend()">Stay signed in</button>
  <button (click)="session.endSession()">Sign out</button>
}`

  protected readonly settingsSnippet = `provideSessionTimeout({
  idle: 14 * 60,
  maxSession: 8 * 60 * 60,      // ends an active session too
  resumeOnActivity: false,      // only extend() continues
  events: ['click', 'keydown'], // what counts as activity
  sources: [iframeActivity],    // activity outside the page
  storage: 'memory'             // nothing stored, one tab
})

// later, for example from the settings of the user
session.configure({ idle: 30 * 60 })`

  protected readonly pauseSnippet = `readonly pause = new SessionTimeout({
  name: 'draft',
  storage: 'memory',
  idle: 2,
  warning: false
})

constructor() {
  this.pause.start()

  effect(() => {
    if (this.pause.state() === 'idle') {
      this.saveDraft()
    }
  })
}`

  constructor() {
    this.pause.start()

    effect(() => {
      if (this.pause.state() === 'idle') {
        this.savedText.set(this.text())
      }
    })
  }

  protected setButtonOnly(event: Event): void {
    const { checked } = event.target as HTMLInputElement

    this.isButtonOnly.set(checked)
    localStorage.setItem(BUTTON_ONLY_KEY, checked ? 'true' : '')
  }

  protected setText(event: Event): void {
    this.text.set((event.target as HTMLTextAreaElement).value)
  }
}
