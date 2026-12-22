import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild
} from '@angular/core'
import { SessionEndReason, SessionTimeout } from 'ngx-session-timeout'
import { BUTTON_ONLY_KEY, SIGNED_IN_KEY } from '../demo-storage'
import { KeepaliveCounter } from './keepalive-counter'

const SESSION_SECONDS = 30

const END_MESSAGES: Record<SessionEndReason, string> = {
  idle: 'Signed out after 30 seconds without activity.',
  maxSession: 'Signed out at the maximum session length.',
  signedOut: 'Signed out in one tab, so signed out in all of them.'
}

@Component({
  selector: 'ngx-libs-workspace-root',
  templateUrl: './session-tab.component.html',
  styleUrls: ['./session-tab.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:storage)': 'followOtherTabs()' }
})
export class SessionTabComponent {
  protected readonly session = inject(SessionTimeout)
  protected readonly keepaliveCalls = inject(KeepaliveCounter).count

  protected readonly isSignedIn = computed(
    () => !['stopped', 'ended'].includes(this.session.state())
  )
  protected readonly isWarning = computed(
    () => this.session.state() === 'warning'
  )
  protected readonly percent = computed(
    () => ((this.session.remaining() ?? 0) / SESSION_SECONDS) * 100
  )
  protected readonly message = computed(() => {
    const reason = this.session.endReason()

    return reason ? END_MESSAGES[reason] : 'Nobody is signed in.'
  })
  protected readonly isButtonOnly = signal(false)

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog')

  constructor() {
    this.followOtherTabs()

    afterRenderEffect(() => {
      const dialog = this.dialog().nativeElement

      if (this.isWarning()) {
        // The other tab on the page must keep the focus while somebody types there.
        dialog.inert = !document.hasFocus()
        dialog.showModal()
        dialog.inert = false
      } else {
        dialog.close()
      }
    })
  }

  protected signIn(): void {
    this.session.start()
    localStorage.setItem(SIGNED_IN_KEY, 'true')
  }

  protected followOtherTabs(): void {
    const isButtonOnly = !!localStorage.getItem(BUTTON_ONLY_KEY)

    if (isButtonOnly !== this.isButtonOnly()) {
      this.isButtonOnly.set(isButtonOnly)
      this.session.configure({ resumeOnActivity: !isButtonOnly })
    }

    if (localStorage.getItem(SIGNED_IN_KEY) && !this.isSignedIn()) {
      this.session.resume()
    }
  }
}
