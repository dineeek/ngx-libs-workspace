# ngx-session-timeout

Idle detection and session timeout for Angular 21 and 22. It warns the user with
a countdown, signs out in all tabs at once and keeps the server session alive
while somebody works. You read signals and bring your own dialog.

![Two tabs with one session: both count down, activity in one refills both, a sign-out in one ends both](./screenshots/00-two-tabs.gif)

<p align="start">
    <a href="https://www.npmjs.com/package/ngx-session-timeout"><img alt="weekly downloads from npm" src="https://img.shields.io/npm/dw/ngx-session-timeout.svg?style=flat-square"></a>
    <a href="https://www.npmjs.com/package/ngx-session-timeout"><img alt="npm version" src="https://img.shields.io/npm/v/ngx-session-timeout.svg?style=flat-square"></a>
    <a href="https://bundlephobia.com/package/ngx-session-timeout"><img alt="minzipped size" src="https://img.shields.io/bundlephobia/minzip/ngx-session-timeout?style=flat-square"></a>
</p>

[![CI](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml)
[![Coverage Status](https://coveralls.io/repos/github/dineeek/ngx-libs-workspace/badge.svg?branch=main)](https://coveralls.io/github/dineeek/ngx-libs-workspace?branch=main)
[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat-square)](https://github.com/prettier/prettier)

**[Live demo with two tabs side by side](https://dineeek.github.io/ngx-libs-workspace/ngx-session-timeout)**
· **[Changelog](./CHANGELOG.md)** ·
**[Moving from @ng-idle](#moving-from-ng-idle)**

## Features

- All tabs share one session. Activity in one tab counts for all of them, and a
  sign-out or a timeout ends all of them.
- A reload continues the countdown where it was.
- After sleep the session ends, also when the first thing the user does is move
  the mouse.
- Signals for the state and the countdown. The library does not trigger change
  detection for every mouse move or key press.
- Works without zone.js and with it, and with server rendering.
- Keepalive calls your function on an interval, from one tab only.
- Optional maximum session length, idle detection without a timeout, and several
  independent timers in one app.
- No dialog and no styles. It needs only Angular and adds less than 4 kB
  compressed.

## Install

```shell
npm install ngx-session-timeout
```

## Setup

```ts
// app.config.ts
import { ApplicationConfig, inject } from '@angular/core'
import { provideRouter, Router } from '@angular/router'
import { provideSessionTimeout } from 'ngx-session-timeout'
import { firstValueFrom } from 'rxjs'
import { routes } from './app.routes'
import { AuthApi } from './auth-api' // your service

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideSessionTimeout({
      idle: 14 * 60, // seconds without activity before the warning
      warning: 60, // seconds of countdown before the end
      keepalive: {
        every: 5 * 60,
        run: () => firstValueFrom(inject(AuthApi).refresh())
      },
      onEnd: reason =>
        inject(Router).navigate(['/login'], { queryParams: { reason } })
    })
  ]
}
```

Nothing runs until you start it:

```ts
import { SessionTimeout } from 'ngx-session-timeout'

const session = inject(SessionTimeout)

session.start() // after every login
session.resume() // when the app starts and the user is already signed in
session.endSession() // at logout, ends the session in all tabs
```

Call `start()` after a login that returns through a redirect as well, for
example in the callback route of OpenID Connect. `resume()` ends at once when
the stored session has already ended, so it cannot replace `start()`.

A tab that has ended stays ended when the user signs in again in another tab.
Call `resume()` there once your app knows about the new login, it then waits for
the new session. In the tab that signs in, call `start()` before you store a
token or tell the other tabs. Otherwise a freshly loaded tab first hears about
the old end and runs `onEnd` for it. When a library stores the token for you,
tell the other tabs yourself after `start()`.

A tab whose `resume()` ends the session waits in the same way and joins the next
login. Call `stop()` in `onEnd` if it should stay out, for example when every
tab keeps its own token. Otherwise the tab also makes keepalive calls, without a
token.

Call `endSession()` before the first `await` of your logout, so a slow answer of
the server cannot end the next login. The end is kept in the storage, so do not
clear it at logout.

## The warning dialog

![The warning is open in both tabs with the same countdown](./screenshots/01-warning.png)

The native `<dialog>` keeps the focus inside, and Escape counts as "Stay signed
in":

```html
<dialog
  #dialog
  aria-labelledby="session-title"
  aria-describedby="session-text"
  (cancel)="session.extend()"
>
  <h2 id="session-title">Are you still there?</h2>
  <p id="session-text">
    You will be signed out in
    <span role="timer">{{ session.remaining() }}</span> seconds.
  </p>
  @if (session.canExtend()) {
  <button type="button" autofocus (click)="session.extend()">
    Stay signed in
  </button>
  } @else {
  <button type="button" autofocus (click)="dialog.close()">Close</button>
  }
  <button type="button" (click)="session.endSession()">Sign out</button>
</dialog>
```

```ts
protected readonly session = inject(SessionTimeout)

private readonly dialog =
  viewChild.required<ElementRef<HTMLDialogElement>>('dialog')

constructor() {
  // Browser only. effect() would call close() during server rendering too.
  afterRenderEffect(() => {
    const dialog = this.dialog().nativeElement

    if (this.session.state() === 'warning') {
      dialog.showModal()
    } else {
      dialog.close()
    }
  })
}
```

By default any activity closes the warning, so the dialog disappears as soon as
the user moves the mouse. Set `resumeOnActivity: false` when only the button may
continue the session.

Nobody can continue a session that reaches `maxSession`. `canExtend()` is
`false` then, so the dialog above offers "Close" instead, and the user can still
save their work.

[WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html)
asks for a warning of at least 20 seconds and a simple way to continue. The
default is 60 seconds, and a shorter warning than 20 logs a message in
development.

## Keepalive

`run` is called every `every` seconds while the user is active. It pauses during
the warning and runs again when the user continues, but never twice within a
second. A failed call goes to the Angular `ErrorHandler` and does not end the
session.

Make the timeout on the server longer than `every + warning`. Add room for a
call that fails, since the next one comes `every` seconds later, and for the
minute that browsers may add in a hidden tab. After sleep the gap between two
calls can grow to `every + idle + warning`, so the server may have ended the
session already. If a call tells you so, end it here too:

```ts
run: async () => {
  const session = inject(SessionTimeout)
  const response = await fetch('/api/session', { method: 'POST' })

  if (response.status === 401) {
    session.endSession()
  }
}
```

A call that is running at logout can answer after it. Before you store a new
token or end a session because of the answer, check that the token you sent is
still the current one. The state alone is not enough, after the next login it is
`'active'` again.

With several tabs open, one of them makes the call. While it is running, for up
to five minutes, the others leave it out. This uses the
[Web Locks API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API),
which browsers offer on HTTPS and localhost. On plain HTTP all open tabs can
call at the same moment. With `storage: 'session'` or `'memory'` every tab has
its own session and calls for itself. Locks also end at the origin: with a
cookie for several subdomains, each subdomain makes its own calls.

## Settings

All of them go into `provideSessionTimeout()`. Only `idle` is required.

| Setting            | Default                                                                | What it does                                                                                                                                         |
| ------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `idle`             |                                                                        | Seconds without activity before the warning                                                                                                          |
| `warning`          | `60`                                                                   | Seconds of countdown before the end. `0` ends without a warning, `false` never ends an idle session                                                  |
| `maxSession`       | `Infinity`                                                             | Seconds from `start()` to the end. Activity does not extend it, and the `warning` runs before it too, unless it is `0` or `false`                    |
| `resumeOnActivity` | `true`                                                                 | `false` leaves `extend()` as the only way to continue during the warning, or while `'idle'`                                                          |
| `events`           | `pointerdown`, `pointermove`, `keydown`, `click`, `wheel`, `touchmove` | Window events that count as activity. `[]` turns them off, `sources` still count                                                                     |
| `isActivity`       |                                                                        | Function that gets the event and returns `false` to ignore it                                                                                        |
| `sources`          | `[]`                                                                   | [Activity from outside the page](#activity-the-page-does-not-see)                                                                                    |
| `throttleMs`       | `500`                                                                  | Milliseconds in which repeated activity counts once                                                                                                  |
| `storage`          | `'local'`                                                              | `'local'` syncs tabs. `'session'` is one tab that survives a reload. `'memory'` stores nothing. Or [your own](#your-own-storage)                     |
| `name`             | `'default'`                                                            | Separates two sessions on one origin                                                                                                                 |
| `tick`             | `'warning'`                                                            | `'always'` makes `remaining()` count down from the start, not only during the warning                                                                |
| `keepalive`        | off                                                                    | `{ every, run }`, see [Keepalive](#keepalive). `run` may use `inject()` before its first `await`                                                     |
| `onEnd`            |                                                                        | Runs in every tab that watches the session when it ends, with `'idle'`, `'maxSession'` or `'signedOut'`. May use `inject()` before its first `await` |

Change them at any time, for example after you have loaded the times from your
backend. The running session follows at once, in this tab. A value that is
`undefined` leaves the setting as it is. Call `configure()` before `start()` and
`resume()`: a tab that still has shorter times ends the session in all tabs.

```ts
session.configure({ idle: settings.idleMinutes * 60 })
```

`name` and `storage` are fixed once the service exists.

## SessionTimeout

| Signal        | Value                                                                                  |
| ------------- | -------------------------------------------------------------------------------------- |
| `state()`     | `'stopped'`, `'active'`, `'warning'`, `'ended'`, or `'idle'` when `warning` is `false` |
| `remaining()` | Whole seconds to the end, `null` while nothing counts down                             |
| `endReason()` | `'idle'`, `'maxSession'` or `'signedOut'`, `null` before the end                       |
| `canExtend()` | `false` when `maxSession` is what ends the session. Hide the button then               |

| Method             | What it does                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start()`          | Begins a new session                                                                                                                                             |
| `resume()`         | Continues the stored session, or ends it when its time has passed. After an end it waits for a new login in another tab. Begins a session when nothing is stored |
| `extend()`         | Continues the session and calls keepalive                                                                                                                        |
| `endSession()`     | Ends the session in all tabs                                                                                                                                     |
| `stop()`           | Stops watching in this tab. The session goes on in the other tabs                                                                                                |
| `reportActivity()` | Counts as activity, for events the page does not see                                                                                                             |
| `configure()`      | Changes settings                                                                                                                                                 |

## Recipes

### Idle detection only

Create a second timer wherever `inject()` works. With `warning: false` it never
ends. It tells you when the user pauses:

```ts
private readonly pause = new SessionTimeout({
  name: 'draft',
  storage: 'memory',
  idle: 10,
  warning: false
})

constructor() {
  this.pause.start()

  effect(() => {
    if (this.pause.state() === 'idle') {
      this.saveDraft()
    }
  })
}
```

Give each timer its own `name`. Two that store their times under the same name
share them.

### Activity the page does not see

Clicks and keys inside an iframe stay in the iframe. For one from the same
origin, report them:

```html
<iframe #editor src="/editor" (load)="watchEditor(editor)"></iframe>
```

```ts
protected watchEditor(frame: HTMLIFrameElement): void {
  for (const event of ['pointerdown', 'keydown']) {
    frame.contentWindow?.addEventListener(event, () =>
      this.session.reportActivity()
    )
  }
}
```

A source runs as long as the session is watched. This one keeps the session
active while an upload is running:

```ts
const runningUploads: SessionActivitySource = report => {
  const { count } = inject(UploadService) // a signal with the running uploads
  const id = setInterval(() => count() && report(), 1_000)

  return () => clearInterval(id)
}

provideSessionTimeout({ idle: 14 * 60, sources: [runningUploads] })
```

Report only what the user has started. If polling or the keepalive call counted
too, the session would never become idle. The function you return only
disconnects. Do not call a method of the session in it.

### Your own storage

Any object with a synchronous `getItem` and `setItem` works. A cookie shares the
session between subdomains:

```ts
const cookieStore: SessionStore = {
  getItem: key => {
    const name = `${encodeURIComponent(key)}=`
    const cookie = document.cookie
      .split('; ')
      .find(item => item.startsWith(name))

    return cookie ? decodeURIComponent(cookie.slice(name.length)) : null
  },
  setItem: (key, value) => {
    document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}; path=/; domain=example.com; SameSite=Lax; Secure`
  }
}
```

Browsers announce changes of `localStorage` to other tabs, but not of your own
store. There a tab notices a sign-out within 30 seconds, or sooner when the user
does something or returns to the tab. The other tabs read the end from the
entries, so do not delete them at logout.

### Minutes and seconds

```ts
protected readonly time = computed(() => {
  const seconds = this.session.remaining() ?? 0

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
})
```

## Moving from @ng-idle

| `@ng-idle/core` and `@ng-idle/keepalive`          | `ngx-session-timeout`                                                              |
| ------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `setIdle(n)`                                      | `idle: n`                                                                          |
| `setTimeout(n)`                                   | `warning: n`                                                                       |
| `setTimeout(false)` or `setTimeout(0)`            | `warning: false`                                                                   |
| `setInterrupts(DEFAULT_INTERRUPTSOURCES)`         | nothing, built in                                                                  |
| `new DocumentInterruptSource('click keydown')`    | `events: ['click', 'keydown']`                                                     |
| your own `InterruptSource`                        | `sources` or `reportActivity()`                                                    |
| `filterEvent()`                                   | `isActivity`, which returns `true` for activity                                    |
| `throttleDelay`                                   | `throttleMs`                                                                       |
| `AutoResume.idle`                                 | the default                                                                        |
| `AutoResume.notIdle`                              | `resumeOnActivity: false`                                                          |
| `AutoResume.disabled`                             | `events: []` and no `sources`                                                      |
| `watch()`                                         | `start()` after login, `resume()` when the app starts                              |
| `interrupt()`                                     | `reportActivity()`                                                                 |
| `watch()` or `interrupt(true)` from the dialog    | `extend()`                                                                         |
| `stop()`                                          | `stop()` for this tab, `endSession()` at logout                                    |
| `timeout()`                                       | `endSession()`                                                                     |
| `isRunning()`, `isIdling()`                       | `state()`                                                                          |
| `onIdleStart`, `onIdleEnd`, `onTimeoutWarning`    | `state()` and `remaining()`                                                        |
| `onTimeout`                                       | `onEnd`                                                                            |
| `setIdleName(x)`                                  | `name: x`                                                                          |
| `SimpleExpiry`                                    | `storage: 'memory'`                                                                |
| your own `LocalStorage`                           | `storage`                                                                          |
| your own `IdleExpiry`                             | `storage`, rewritten with `getItem` and `setItem`. An own clock has no counterpart |
| `Keepalive.interval(n)`, `Keepalive.request(...)` | `keepalive: { every: n, run }`                                                     |
| `setKeepaliveEnabled(false)`                      | `configure({ keepalive: false })`                                                  |

Four things behave differently:

- Scrolling with the wheel, a finger or the keyboard counts as activity, but the
  `scroll` event does not, because scripts cause it too. Add it to `events` if
  you need it.
- Settings you change with `configure()` apply at once. You do not have to stop
  and watch again.
- `timeout()` ended one tab, `endSession()` ends all of them. The old `stop()`
  cleared the time that all tabs share, the new one leaves the other tabs alone.
- There is no event for every single interrupt.

## Good to know

- The server has to end the session too. A timer in the browser helps the user,
  and it is
  [not a security control](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#session-expiration).
- Browsers slow down timers in hidden tabs. Chrome checks them once a minute
  after five minutes, so a hidden tab can react up to a minute late. It checks
  the time again as soon as the user returns.
- The storage holds the times of the session and, after its end, the reason. It
  holds no user data.
- An app inside an iframe of another site gets separate storage or none,
  depending on the browser and its privacy settings. It works, but it does not
  sync with the same app in a normal tab, and without storage each reload starts
  a new session.
- On the server nothing runs and the state is always `'stopped'`.

## In your tests

The service is a class with signals, so a small stand-in is enough:

```ts
const session = {
  state: signal<SessionState>('warning'),
  remaining: signal(20),
  canExtend: signal(true),
  extend: jest.fn(),
  endSession: jest.fn()
}

TestBed.configureTestingModule({
  providers: [{ provide: SessionTimeout, useValue: session }]
})
```

jsdom has no `showModal()` and `close()` on `<dialog>` yet. A component test
with the dialog above needs them on `HTMLDialogElement.prototype`.

## License

MIT © Dino Klicek
