import {
  afterEveryRender,
  Component,
  effect,
  ErrorHandler,
  inject,
  InjectionToken,
  PLATFORM_ID,
  signal
} from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideSessionTimeout, SessionTimeout } from './session-timeout'
import { SessionStore, SessionTimeoutConfig } from './session-timeout.config'

const KEY = 'ngx-session-timeout:times:default'
const START_KEY = 'ngx-session-timeout:start:default'
const END_KEY = 'ngx-session-timeout:end:default'
const NOW = new Date('2026-01-01T12:00:00Z').getTime()
const API = new InjectionToken('api', { factory: () => 'api' })

const handleError = jest.fn()
let warn: jest.SpyInstance

function setup(config: Partial<SessionTimeoutConfig> = {}): SessionTimeout {
  TestBed.configureTestingModule({
    providers: [
      provideSessionTimeout({ idle: 100, warning: 20, ...config }),
      { provide: ErrorHandler, useValue: { handleError } }
    ]
  })

  return TestBed.inject(SessionTimeout)
}

function started(config: Partial<SessionTimeoutConfig> = {}): SessionTimeout {
  const session = setup(config)
  session.start()

  return session
}

const wait = (seconds: number) => jest.advanceTimersByTime(seconds * 1000)
const sleep = (seconds: number) =>
  jest.setSystemTime(Date.now() + seconds * 1000)
const settle = () => jest.advanceTimersByTimeAsync(0)
// Lets the calls that finish on the way settle, as a browser does.
const waitAndSettle = (seconds: number) =>
  jest.advanceTimersByTimeAsync(seconds * 1000)
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? 'null')
const storedEnd = () => JSON.parse(localStorage.getItem(END_KEY) ?? 'null')

const pressKey = (target: EventTarget = document.body) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))

const movePointer = (screenX: number, screenY: number) =>
  document.body.dispatchEvent(
    new MouseEvent('pointermove', { bubbles: true, screenX, screenY })
  )

function writeInOtherTab(record: object): void {
  const key = 'reason' in record ? END_KEY : KEY
  const newValue = JSON.stringify(record)
  localStorage.setItem(key, newValue)
  announceFromOtherTab(newValue, localStorage, key)
}

function announceFromOtherTab(
  newValue: string | null,
  storageArea = localStorage,
  key: string | null = KEY
): void {
  window.dispatchEvent(
    new StorageEvent('storage', { key, newValue, storageArea })
  )
}

const activityInOtherTab = () =>
  writeInOtherTab({ ...stored(), lastActivity: Date.now() })

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  handleError.mockReset()
  warn = jest.spyOn(console, 'warn').mockImplementation()
  jest.useFakeTimers({ now: NOW })
})

afterEach(() => {
  TestBed.resetTestingModule()
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('life of a session', () => {
  it('does nothing until it is started', () => {
    const session = setup()
    pressKey()
    wait(1000)

    expect(session.state()).toBe('stopped')
    expect(session.remaining()).toBeNull()
    expect(session.canExtend()).toBe(false)
    expect(stored()).toBeNull()
  })

  it('goes from active to the warning to the end', () => {
    const onEnd = jest.fn()
    const session = started({ onEnd })

    expect(session.state()).toBe('active')
    expect(session.remaining()).toBeNull()

    wait(99.9)

    expect(session.state()).toBe('active')

    wait(0.1)

    expect(session.state()).toBe('warning')
    expect(session.remaining()).toBe(20)
    expect(session.canExtend()).toBe(true)

    wait(1)

    expect(session.remaining()).toBe(19)

    wait(18.9)

    expect(session.remaining()).toBe(1)
    expect(onEnd).not.toHaveBeenCalled()

    wait(0.1)

    expect(session.state()).toBe('ended')
    expect(session.endReason()).toBe('idle')
    expect(session.remaining()).toBeNull()
    expect(session.canExtend()).toBe(false)

    wait(1000)

    expect(onEnd.mock.calls).toEqual([['idle']])
  })

  it('starts fresh after an ended session', () => {
    const session = started()
    wait(120)
    session.start()

    expect(session.state()).toBe('active')
    expect(session.endReason()).toBeNull()

    wait(99)

    expect(session.state()).toBe('active')
  })

  it('starts fresh when it is started again while running', () => {
    const session = started()
    wait(110)
    session.start()
    wait(99)

    expect(session.state()).toBe('active')
  })

  it('stops watching and keeps the stored session for the other tabs', () => {
    const onEnd = jest.fn()
    const session = started({ onEnd })
    const before = stored()
    session.stop()
    pressKey()
    wait(1000)

    expect(session.state()).toBe('stopped')
    expect(onEnd).not.toHaveBeenCalled()
    expect(stored()).toEqual(before)
  })

  it('leaves no timer and no listener behind after destroy', () => {
    started({ keepalive: { every: 10, run: async () => undefined } })
    TestBed.resetTestingModule()
    const before = stored()

    expect(jest.getTimerCount()).toBe(0)

    wait(5)
    pressKey()
    announceFromOtherTab(JSON.stringify({ startedAt: NOW, reason: 'idle' }))

    expect(stored()).toEqual(before)
    expect(jest.getTimerCount()).toBe(0)
  })

  it('cannot be started after destroy', () => {
    const session = setup()
    TestBed.resetTestingModule()
    session.start()
    session.resume()
    session.endSession()

    expect(session.state()).toBe('stopped')
    expect(stored()).toBeNull()
    expect(jest.getTimerCount()).toBe(0)
  })

  it('leaves the stored session alone after destroy', () => {
    const session = started()
    TestBed.resetTestingModule()
    session.endSession()

    expect(storedEnd()).toBeNull()
    expect(session.state()).toBe('active')
  })

  it('survives a period longer than the largest browser timer', () => {
    const days = 24 * 60 * 60
    const session = started({ idle: 30 * days })
    wait(25 * days)

    expect(session.state()).toBe('active')

    wait(5 * days)

    expect(session.state()).toBe('warning')
  })
})

describe('resume', () => {
  it('continues the stored session after a reload', () => {
    started()
    wait(60)
    TestBed.resetTestingModule()
    wait(30)
    const session = setup()
    session.resume()

    expect(session.state()).toBe('active')

    wait(10)

    expect(session.state()).toBe('warning')
  })

  it('opens the warning at once when the reload happens during it', () => {
    started()
    TestBed.resetTestingModule()
    wait(105)
    const session = setup()
    session.resume()

    expect(session.state()).toBe('warning')
    expect(session.remaining()).toBe(15)
  })

  it('ends a session whose time has passed', () => {
    started()
    TestBed.resetTestingModule()
    wait(120)
    const onEnd = jest.fn()
    const session = setup({ onEnd })
    session.resume()

    expect(session.state()).toBe('ended')
    expect(onEnd.mock.calls).toEqual([['idle']])
  })

  it('does not bring back a session that was signed out', () => {
    started().endSession()
    TestBed.resetTestingModule()
    const session = setup()
    session.resume()

    expect(session.state()).toBe('ended')
    expect(session.endReason()).toBe('signedOut')
  })

  it.each([null, 'broken', '{"startedAt":1}'])(
    'starts a session when the storage holds %s',
    value => {
      if (value) {
        localStorage.setItem(KEY, value)
      }

      const session = setup()
      session.resume()

      expect(session.state()).toBe('active')
      expect(stored().startedAt).toBe(NOW)
    }
  )

  it('tells about the end only once', () => {
    const onEnd = jest.fn()
    const session = started({ onEnd })
    session.endSession()
    session.resume()
    session.resume()

    expect(session.state()).toBe('ended')
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('waits for a login whose session has not arrived yet', () => {
    const onEnd = jest.fn()
    const session = started({ onEnd })
    session.endSession()
    session.resume()

    expect(session.state()).toBe('ended')

    wait(1)
    writeInOtherTab({
      startedAt: Date.now(),
      lastActivity: Date.now(),
      lastKeepalive: Date.now()
    })

    expect(session.state()).toBe('active')
    expect(onEnd).toHaveBeenCalledTimes(1)

    wait(100)

    expect(session.state()).toBe('warning')
  })

  it.each([
    ['ended', 0],
    ['is out of time', 3600]
  ])('waits for a login in a new tab when the old session %s', (_, seconds) => {
    const old = started()

    if (!seconds) {
      old.endSession()
    }

    TestBed.resetTestingModule()
    sleep(seconds + 1)
    const onEnd = jest.fn()
    const session = setup({ onEnd })
    session.resume()

    expect(session.state()).toBe('ended')
    expect(onEnd).toHaveBeenCalledTimes(1)

    writeInOtherTab({
      startedAt: Date.now(),
      lastActivity: Date.now(),
      lastKeepalive: Date.now()
    })

    expect(session.state()).toBe('active')
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('stays out of a new login when onEnd stops it', () => {
    started()
    TestBed.resetTestingModule()
    sleep(3600)
    const session = setup({ onEnd: () => session.stop() })
    session.resume()
    writeInOtherTab({
      startedAt: Date.now(),
      lastActivity: Date.now(),
      lastKeepalive: Date.now()
    })

    expect(session.state()).toBe('ended')
    expect(jest.getTimerCount()).toBe(0)
  })

  it('waits only once', () => {
    started().endSession()
    TestBed.resetTestingModule()
    const session = setup()
    session.resume()
    session.start()
    session.endSession()
    wait(1)
    writeInOtherTab({
      startedAt: Date.now(),
      lastActivity: Date.now(),
      lastKeepalive: Date.now()
    })

    expect(session.state()).toBe('ended')
  })

  it('tells about a later session that ended while it was away', () => {
    const onEnd = jest.fn()
    const session = started({ onEnd })
    session.endSession()
    localStorage.setItem(
      END_KEY,
      JSON.stringify({ startedAt: NOW + 5, reason: 'idle' })
    )
    session.resume()
    session.resume()

    expect(session.endReason()).toBe('idle')
    expect(onEnd.mock.calls).toEqual([['signedOut'], ['idle']])
  })

  it('tells about a session that began and ended between two looks into an own store', () => {
    const values = new Map<string, string>()
    const storage: SessionStore = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
    const onEnd = jest.fn()
    const session = started({ storage, onEnd })
    session.endSession()
    session.resume()
    values.set(END_KEY, JSON.stringify({ startedAt: NOW + 5, reason: 'idle' }))
    wait(60)

    expect(onEnd.mock.calls).toEqual([['signedOut'], ['idle']])
  })

  it('does not wait forever after an error handler that throws', () => {
    const session = setup({
      sources: [
        () => {
          throw new Error('no iframe')
        }
      ]
    })
    session.start()
    handleError.mockImplementationOnce(error => {
      throw error
    })

    expect(() => session.resume()).toThrow('no iframe')

    session.endSession()
    writeInOtherTab({
      startedAt: NOW + 5,
      lastActivity: NOW + 5,
      lastKeepalive: NOW + 5
    })

    expect(session.state()).toBe('ended')
  })

  it('waits for a login in an own store too', () => {
    const values = new Map<string, string>()
    const storage: SessionStore = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
    const session = started({ storage })
    session.endSession()
    session.resume()
    const login = NOW + 1000
    values.set(
      KEY,
      JSON.stringify({
        startedAt: login,
        lastActivity: login,
        lastKeepalive: login
      })
    )
    wait(30)

    expect(session.state()).toBe('active')
  })

  it('does not tell about the end again after stop', () => {
    const onEnd = jest.fn()
    const session = started({ onEnd })
    session.endSession()
    session.stop()
    session.resume()

    expect(session.state()).toBe('ended')
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('does not extend a running session', () => {
    const session = started()
    wait(110)
    session.resume()

    expect(session.state()).toBe('warning')
    expect(session.remaining()).toBe(10)
  })
})

describe('activity', () => {
  it.each(['pointerdown', 'keydown', 'click', 'wheel', 'touchmove'])(
    'counts %s',
    type => {
      const session = started()
      wait(50)
      document.body.dispatchEvent(new Event(type, { bubbles: true }))
      wait(99)

      expect(session.state()).toBe('active')
    }
  )

  it.each(['scroll', 'mousemove', 'mouseover'])('does not count %s', type => {
    const session = started()
    wait(50)
    document.body.dispatchEvent(new Event(type, { bubbles: true }))
    wait(50)

    expect(session.state()).toBe('warning')
  })

  it.each([
    ['horizontal', 11, 10],
    ['vertical', 10, 11]
  ])('counts a %s move', (_, x, y) => {
    const session = started()
    movePointer(10, 10)
    wait(50)
    movePointer(x, y)
    wait(99)

    expect(session.state()).toBe('active')
  })

  it('ignores a move event without a move', () => {
    const session = started()
    movePointer(10, 10)
    wait(50)
    movePointer(10, 10)
    wait(50)

    expect(session.state()).toBe('warning')
  })

  it('sees events the app stops', () => {
    const session = started()
    const button = document.body.appendChild(document.createElement('button'))
    button.addEventListener('keydown', event => event.stopPropagation())
    wait(50)
    pressKey(button)
    button.remove()
    wait(99)

    expect(session.state()).toBe('active')
  })

  it('continues the session during the warning', () => {
    const session = started()
    wait(110)
    pressKey()

    expect(session.state()).toBe('active')
    expect(session.remaining()).toBeNull()

    wait(100)

    expect(session.state()).toBe('warning')
    expect(session.remaining()).toBe(20)
  })

  it('does not continue it with resumeOnActivity off', () => {
    const session = started({ resumeOnActivity: false })
    wait(50)
    pressKey()
    wait(99)

    expect(session.state()).toBe('active')

    wait(11)
    pressKey()
    session.reportActivity()

    expect(session.state()).toBe('warning')
    expect(session.remaining()).toBe(10)

    session.extend()

    expect(session.state()).toBe('active')
  })

  it('ends the session when the first event after sleep is too late', () => {
    const onEnd = jest.fn()
    const session = started({ onEnd })
    sleep(3600)
    pressKey()

    expect(session.state()).toBe('ended')
    expect(onEnd.mock.calls).toEqual([['idle']])
  })

  it('notices within half a minute that it slept too long', () => {
    const session = started()
    sleep(3600)
    wait(30)

    expect(session.state()).toBe('ended')
  })

  it('ends with the first mouse move after sleep', () => {
    const session = started()
    sleep(3600)
    movePointer(10, 10)

    expect(session.state()).toBe('ended')
  })

  it.each([
    ['visibilitychange', () => document],
    ['focus', () => window],
    ['pageshow', () => window]
  ])('checks the time again on %s', (type, target) => {
    const session = started()
    sleep(110)
    target().dispatchEvent(new Event(type))

    expect(session.state()).toBe('warning')
    expect(session.remaining()).toBe(10)

    sleep(10)
    target().dispatchEvent(new Event(type))

    expect(session.state()).toBe('ended')
  })

  it('writes at most once per throttle period', () => {
    started()
    wait(10)
    pressKey()
    const first = stored().lastActivity
    wait(0.4)
    pressKey()

    expect(stored().lastActivity).toBe(first)

    wait(0.1)
    pressKey()

    expect(stored().lastActivity).toBe(first + 500)
  })

  it('takes another throttle period', () => {
    started({ throttleMs: 5000 })
    wait(4.9)
    pressKey()

    expect(stored().lastActivity).toBe(NOW)

    wait(0.1)
    pressKey()

    expect(stored().lastActivity).toBe(NOW + 5000)
  })

  it('replaces the default events', () => {
    const session = started({ events: ['click'] })
    wait(50)
    pressKey()
    wait(49)
    document.body.click()
    wait(99)

    expect(session.state()).toBe('active')
  })

  it('runs down whatever the user does when there are no events', () => {
    const session = started({ events: [] })
    wait(50)
    pressKey()
    wait(50)

    expect(session.state()).toBe('warning')
  })

  it('ignores the events isActivity refuses', () => {
    const session = started({
      isActivity: event => event.target !== document.body
    })
    wait(50)
    pressKey()
    wait(50)

    expect(session.state()).toBe('warning')

    pressKey(document.documentElement)

    expect(session.state()).toBe('active')
  })
})

describe('activity sources', () => {
  it('connects with the session and cleans up at its end', () => {
    const cleanup = jest.fn()
    const source = jest.fn((report: () => void) => {
      inject(API)
      const id = setInterval(report, 30_000)

      return () => {
        clearInterval(id)
        cleanup()
      }
    })
    const session = setup({ sources: [source] })

    expect(source).not.toHaveBeenCalled()

    session.start()
    wait(1000)

    expect(session.state()).toBe('active')
    expect(source).toHaveBeenCalledTimes(1)
    expect(cleanup).not.toHaveBeenCalled()

    session.endSession()

    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(jest.getTimerCount()).toBe(0)
  })

  it('keeps the time running when a source throws', () => {
    const error = new Error('no access to the iframe')
    const session = started({
      sources: [
        () => {
          throw error
        }
      ]
    })
    wait(120)

    expect(handleError).toHaveBeenCalledWith(error)
    expect(session.state()).toBe('ended')
  })

  it('cleans up a source whose first report ends the session', () => {
    started()
    TestBed.resetTestingModule()
    sleep(3600)
    const cleanup = jest.fn()
    const source = jest.fn((report: () => void) => {
      report()

      return cleanup
    })
    const session = setup({ sources: [source, source] })
    session.resume()
    session.stop()

    expect(session.state()).toBe('ended')
    expect(cleanup).toHaveBeenCalledTimes(source.mock.calls.length)
  })

  it('ignores a report that a source makes while it disconnects', () => {
    const session = started({ sources: [report => () => report()] })
    wait(10)
    session.stop()

    expect(session.state()).toBe('stopped')
    expect(jest.getTimerCount()).toBe(0)
  })

  it('counts a report that comes while the session is resumed', () => {
    started()
    TestBed.resetTestingModule()
    sleep(90)
    const session = setup({
      sources: [
        report => {
          report()

          return () => undefined
        }
      ]
    })
    session.resume()
    wait(99)

    expect(session.state()).toBe('active')
  })

  it('ignores a report after the session has stopped', () => {
    let report: () => void = () => undefined
    const session = started({
      sources: [
        callback => {
          report = callback
          return () => undefined
        }
      ]
    })
    session.stop()
    const before = stored()
    wait(10)
    report()

    expect(session.state()).toBe('stopped')
    expect(stored()).toEqual(before)
  })
})

describe('other tabs', () => {
  it('stays active while another tab is active', () => {
    const session = started()
    wait(90)
    activityInOtherTab()
    wait(99)

    expect(session.state()).toBe('active')
  })

  it('closes the warning when another tab becomes active', () => {
    const session = started()
    wait(110)
    activityInOtherTab()

    expect(session.state()).toBe('active')
  })

  it('looks for activity in the storage before it ends', () => {
    const session = started()
    wait(119)
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...stored(), lastActivity: Date.now() })
    )
    wait(1)

    expect(session.state()).toBe('active')
  })

  it.each(['idle', 'maxSession', 'signedOut'] as const)(
    'ends with another tab that ended for %s',
    reason => {
      const onEnd = jest.fn()
      const session = started({ onEnd })
      writeInOtherTab({ startedAt: NOW, reason })
      wait(1000)

      expect(session.state()).toBe('ended')
      expect(session.endReason()).toBe(reason)
      expect(onEnd.mock.calls).toEqual([[reason]])
    }
  )

  it('ends although this tab wrote activity after the sign-out', () => {
    const session = started()
    wait(10)
    pressKey()
    writeInOtherTab({ startedAt: NOW, reason: 'signedOut' })

    expect(session.state()).toBe('ended')
    expect(storedEnd()).toEqual({ startedAt: NOW, reason: 'signedOut' })
  })

  it('tells the other tabs about a sign-out', () => {
    const onEnd = jest.fn()
    const session = started({ onEnd })
    session.endSession()
    session.endSession()

    expect(storedEnd()).toEqual({ startedAt: NOW, reason: 'signedOut' })
    expect(session.endReason()).toBe('signedOut')
    expect(onEnd.mock.calls).toEqual([['signedOut']])
  })

  it('signs out the other tabs from a tab that has stopped', () => {
    const session = started()
    session.stop()
    session.endSession()

    expect(storedEnd()).toEqual({ startedAt: NOW, reason: 'signedOut' })
  })

  it('keeps the reason another tab already ended with', () => {
    const session = started()
    localStorage.setItem(
      END_KEY,
      JSON.stringify({ startedAt: NOW, reason: 'idle' })
    )
    session.endSession()

    expect(session.endReason()).toBe('idle')
    expect(storedEnd().reason).toBe('idle')
  })

  it('signs out a new login from a tab that has ended', () => {
    const session = started()
    session.endSession()
    const login = {
      startedAt: NOW + 5,
      lastActivity: NOW + 5,
      lastKeepalive: NOW + 5
    }
    writeInOtherTab(login)
    session.endSession()

    expect(storedEnd()).toEqual({ startedAt: NOW + 5, reason: 'signedOut' })
  })

  it('signs out once when the logout code runs again from onEnd', () => {
    const logout = jest.fn(() => {
      session.stop()
      session.endSession()
    })
    const session = started({ onEnd: () => logout() })
    logout()

    expect(logout).toHaveBeenCalledTimes(2)
    expect(handleError).not.toHaveBeenCalled()
  })

  it('does not tell about an end this tab never watched', () => {
    started().endSession()
    TestBed.resetTestingModule()
    const onEnd = jest.fn()
    setup({ onEnd }).endSession()

    expect(onEnd).not.toHaveBeenCalled()
  })

  it('has nothing to sign out before the first session', () => {
    const onEnd = jest.fn()
    const session = setup({ onEnd })
    session.endSession()

    expect(session.state()).toBe('stopped')
    expect(stored()).toBeNull()
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('ignores a late sign-out of the session before the new login', () => {
    const session = started()
    wait(10)
    session.start()
    announceFromOtherTab(
      JSON.stringify({ startedAt: NOW, reason: 'signedOut' })
    )

    expect(session.state()).toBe('active')
  })

  it('keeps a new login after a reload when the old session ends late', () => {
    const session = started()
    wait(10)
    session.start()
    writeInOtherTab({ startedAt: NOW, reason: 'idle' })

    expect(session.state()).toBe('active')

    TestBed.resetTestingModule()
    const reloaded = setup()
    reloaded.resume()

    expect(reloaded.state()).toBe('active')
    expect(stored().startedAt).toBe(NOW + 10_000)
  })

  it('keeps a new login after a reload when an old tab saves activity late', () => {
    const session = started()
    const old = stored()
    wait(110)
    session.start()
    const login = stored()
    localStorage.setItem(KEY, JSON.stringify(old))
    TestBed.resetTestingModule()
    const reloaded = setup()
    reloaded.resume()

    expect(reloaded.state()).toBe('active')

    pressKey()
    wait(1)
    pressKey()

    expect(stored().startedAt).toBe(login.startedAt)
  })

  it('repairs the storage when two tabs log in at the same moment', () => {
    const session = started()
    session.start()
    const login = stored()
    const older = { startedAt: NOW, lastActivity: NOW, lastKeepalive: NOW }
    localStorage.setItem(START_KEY, JSON.stringify(older))
    writeInOtherTab(older)

    expect(stored().startedAt).toBe(login.startedAt)

    TestBed.resetTestingModule()
    const reloaded = setup()
    reloaded.resume()
    reloaded.endSession()

    expect(storedEnd().startedAt).toBe(login.startedAt)
  })

  it('does not write an end it has only heard of', () => {
    started()
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
    announceFromOtherTab(
      JSON.stringify({ startedAt: NOW, reason: 'signedOut' }),
      localStorage,
      END_KEY
    )

    expect(setItem).not.toHaveBeenCalled()
  })

  it('stays ended after a reload when another tab saves activity late', () => {
    const session = started()
    const running = stored()
    session.endSession()
    writeInOtherTab({ ...running, lastActivity: NOW + 5 })
    TestBed.resetTestingModule()
    const reloaded = setup()
    reloaded.resume()

    expect(reloaded.state()).toBe('ended')
    expect(reloaded.endReason()).toBe('signedOut')
  })

  it('tells a login apart from a sign-out in the same millisecond', () => {
    const session = started()
    session.endSession()
    const signedOut = storedEnd()
    session.start()
    writeInOtherTab(signedOut)

    expect(session.state()).toBe('active')
  })

  it('follows a new login in another tab', () => {
    const session = started()
    wait(110)
    writeInOtherTab({
      startedAt: Date.now(),
      lastActivity: Date.now(),
      lastKeepalive: Date.now()
    })

    expect(session.state()).toBe('active')
  })

  it('hears a sign-out although the storage is cleared right after it', () => {
    const session = started()
    localStorage.clear()
    announceFromOtherTab(
      JSON.stringify({ startedAt: NOW, reason: 'signedOut' }),
      localStorage,
      END_KEY
    )

    expect(session.endReason()).toBe('signedOut')
  })

  it('restores activity that another tab has overwritten', () => {
    started()
    wait(30)
    pressKey()
    writeInOtherTab({
      startedAt: NOW,
      lastActivity: NOW,
      lastKeepalive: NOW + 30_000
    })

    expect(stored()).toEqual({
      startedAt: NOW,
      lastActivity: NOW + 30_000,
      lastKeepalive: NOW + 30_000
    })
  })

  it('restores a keepalive time that another tab has overwritten', async () => {
    started({ keepalive: { every: 30, run: async () => undefined } })
    await waitAndSettle(31)
    writeInOtherTab({
      startedAt: NOW,
      lastActivity: NOW + 31_000,
      lastKeepalive: NOW
    })

    expect(stored()).toEqual({
      startedAt: NOW,
      lastActivity: NOW + 31_000,
      lastKeepalive: NOW + 30_000
    })
  })

  it('goes on when another tab clears the storage', () => {
    const session = started()
    localStorage.clear()
    announceFromOtherTab(null, localStorage, null)
    announceFromOtherTab(null)

    expect(session.state()).toBe('active')

    wait(50)
    pressKey()

    expect(stored()).toEqual({
      startedAt: NOW,
      lastActivity: NOW + 50_000,
      lastKeepalive: NOW
    })

    wait(120)

    expect(session.state()).toBe('ended')
  })

  it('continues the countdown after a reload although the storage was cleared', () => {
    started()
    wait(90)
    localStorage.clear()
    announceFromOtherTab(null, localStorage, null)
    TestBed.resetTestingModule()
    const reloaded = setup()
    reloaded.resume()
    wait(10)

    expect(reloaded.state()).toBe('warning')
  })

  it('never answers activity in another tab with a write', () => {
    started({ keepalive: { every: 10, run: async () => undefined } })
    sleep(50)
    const record = { ...stored(), lastActivity: Date.now() }
    localStorage.setItem(KEY, JSON.stringify(record))
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
    announceFromOtherTab(JSON.stringify(record))

    expect(setItem).not.toHaveBeenCalled()
  })

  it.each(['stopped', 'ended'] as const)(
    'does not come back from %s by itself',
    state => {
      const session = started()

      if (state === 'stopped') {
        session.stop()
      } else {
        session.endSession()
      }

      writeInOtherTab({
        startedAt: Date.now() + 1,
        lastActivity: Date.now(),
        lastKeepalive: Date.now()
      })

      expect(session.state()).toBe(state)
    }
  )

  it('ignores other keys and other storages', () => {
    const session = started()
    const ended = JSON.stringify({ startedAt: NOW, reason: 'signedOut' })
    announceFromOtherTab(ended, localStorage, 'ngx-session-timeout:times:other')
    announceFromOtherTab(ended, sessionStorage)

    expect(session.state()).toBe('active')
  })
})

describe('extend', () => {
  it('continues the session and calls keepalive', () => {
    const run = jest.fn(async () => undefined)
    const session = started({ keepalive: { every: 1000, run } })
    wait(110)
    session.extend()

    expect(session.state()).toBe('active')
    expect(run).toHaveBeenCalledTimes(1)

    wait(99)

    expect(session.state()).toBe('active')
  })

  it('does not revive a session that is over', () => {
    const run = jest.fn(async () => undefined)
    const session = started({ keepalive: { every: 1000, run } })
    sleep(120)
    session.extend()
    session.extend()

    expect(session.state()).toBe('ended')
    expect(run).not.toHaveBeenCalled()
  })

  it('calls keepalive once for a key press on the button', async () => {
    const run = jest.fn(async () => undefined)
    const session = started({ keepalive: { every: 1000, run } })
    wait(110)
    pressKey()
    await settle()
    session.extend()

    expect(session.state()).toBe('active')
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('may be called from keepalive itself', () => {
    const run = jest.fn(async () => session.extend())
    const session = started({ keepalive: { every: 30, run } })
    wait(30)

    expect(run).toHaveBeenCalledTimes(1)
    expect(session.state()).toBe('active')
  })

  it('does nothing before the start', () => {
    const session = setup()
    session.extend()
    session.reportActivity()

    expect(session.state()).toBe('stopped')
    expect(stored()).toBeNull()
  })
})

describe('maximum session length', () => {
  it('ends an active session after a warning nobody can extend', () => {
    const onEnd = jest.fn()
    const session = started({ maxSession: 200, onEnd })

    for (let second = 0; second < 180; second += 10) {
      expect(session.state()).toBe('active')
      wait(10)
      pressKey()
    }

    expect(session.state()).toBe('warning')
    expect(session.canExtend()).toBe(false)
    expect(session.remaining()).toBe(20)

    wait(5)
    pressKey()
    session.extend()

    expect(session.state()).toBe('warning')
    expect(session.remaining()).toBe(15)

    wait(15)

    expect(session.state()).toBe('ended')
    expect(onEnd.mock.calls).toEqual([['maxSession']])
  })

  it('does not call keepalive for every activity in that warning', () => {
    const run = jest.fn(async () => undefined)
    started({ idle: 300, maxSession: 200, keepalive: { every: 1000, run } })
    wait(185)
    pressKey()
    wait(1)
    pressKey()

    expect(run).not.toHaveBeenCalled()
  })

  it('counts from the login, also after a reload', () => {
    started({ maxSession: 200 })
    wait(90)
    TestBed.resetTestingModule()
    const session = setup({ maxSession: 200 })
    session.resume()
    pressKey()
    wait(90)

    expect(session.state()).toBe('warning')
    expect(session.canExtend()).toBe(false)
  })
})

describe('without a countdown', () => {
  it('only tells whether the user is idle', () => {
    const onEnd = jest.fn()
    const session = started({ warning: false, onEnd })
    wait(100)

    expect(session.state()).toBe('idle')
    expect(session.canExtend()).toBe(true)

    wait(100_000)

    expect(session.state()).toBe('idle')
    expect(session.remaining()).toBeNull()

    pressKey()

    expect(session.state()).toBe('active')

    wait(100)

    expect(session.state()).toBe('idle')
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('needs no timer while the user is idle', async () => {
    started({
      warning: false,
      keepalive: { every: 30, run: async () => undefined }
    })
    await waitAndSettle(200)

    expect(jest.getTimerCount()).toBe(0)
  })

  it('ends at once with a warning of zero', () => {
    const session = started({ warning: 0 })
    wait(100)

    expect(session.state()).toBe('ended')
  })
})

describe('tick', () => {
  it('counts the whole time with always', () => {
    const session = started({ tick: 'always' })

    expect(session.remaining()).toBe(120)

    wait(30)

    expect(session.remaining()).toBe(90)

    pressKey()

    expect(session.remaining()).toBe(120)
  })
})

describe('keepalive', () => {
  it('runs on its interval while the user is active, not in the warning', async () => {
    const run = jest.fn(async () => {
      inject(API)
    })
    started({ keepalive: { every: 30, run } })

    expect(run).not.toHaveBeenCalled()

    await waitAndSettle(30)

    expect(run).toHaveBeenCalledTimes(1)

    await waitAndSettle(69)

    expect(run).toHaveBeenCalledTimes(3)

    await waitAndSettle(1000)

    expect(run).toHaveBeenCalledTimes(3)
    expect(handleError).not.toHaveBeenCalled()
  })

  it('waits quietly during the warning when a call is overdue', async () => {
    const run = jest.fn(async () => undefined)
    started({ keepalive: { every: 10, run } })
    await waitAndSettle(100)
    const setTimer = jest.spyOn(globalThis, 'setTimeout')
    await waitAndSettle(5)

    expect(setTimer).toHaveBeenCalledTimes(5)
    expect(run).toHaveBeenCalledTimes(9)
  })

  it('does not run for activity while the user is active', () => {
    const run = jest.fn(async () => undefined)
    started({ keepalive: { every: 30, run } })

    for (let second = 0; second < 29; second++) {
      wait(1)
      pressKey()
    }

    expect(run).not.toHaveBeenCalled()
  })

  it('runs on time for a user who never pauses on a busy page', async () => {
    const run = jest.fn(async () => undefined)
    started({ keepalive: { every: 30, run } })

    for (let tick = 0; tick < 195; tick++) {
      // The page is busy, so the key arrives before the timer that was due.
      sleep(0.3)
      pressKey()
      await waitAndSettle(0.3)
    }

    expect(run).toHaveBeenCalledTimes(3)
  })

  it('runs an overdue call although the user does not pause', async () => {
    started()
    TestBed.resetTestingModule()
    sleep(50)
    const run = jest.fn(async () => undefined)
    const session = setup({ keepalive: { every: 30, run } })
    session.resume()

    for (let tick = 0; tick < 5; tick++) {
      pressKey()
      await waitAndSettle(0.6)
    }

    expect(run).toHaveBeenCalledTimes(1)
  })

  it('runs at most once a second', async () => {
    const run = jest.fn(async () => undefined)
    started({ keepalive: { every: 0.1, run } })
    await waitAndSettle(5)

    expect(run).toHaveBeenCalledTimes(5)
  })

  it('does not repeat a call from less than a second ago', async () => {
    const run = jest.fn(async () => undefined)
    const session = started({ keepalive: { every: 99.5, run } })
    await waitAndSettle(100.2)

    expect(session.state()).toBe('warning')

    pressKey()

    expect(session.state()).toBe('active')
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('runs at once when activity closes the warning', async () => {
    const run = jest.fn(async () => undefined)
    started({ keepalive: { every: 90, run } })
    await waitAndSettle(110)

    expect(run).toHaveBeenCalledTimes(1)

    pressKey()

    expect(run).toHaveBeenCalledTimes(2)
  })

  describe('with browser locks', () => {
    const request = jest.fn()

    beforeEach(() => {
      request.mockReset()
      Object.defineProperty(navigator, 'locks', {
        configurable: true,
        value: { request }
      })
    })

    afterEach(() => {
      Reflect.deleteProperty(navigator, 'locks')
    })

    it('runs with the lock and holds it until the other tabs know', async () => {
      const run = jest.fn(async () => undefined)
      let isReleased = false
      request.mockImplementation(async (_, __, callback) => {
        await callback({})
        isReleased = true
      })
      started({ keepalive: { every: 30, run } })
      await jest.advanceTimersByTimeAsync(30_900)

      expect(request).toHaveBeenCalledWith(
        KEY,
        { ifAvailable: true },
        expect.any(Function)
      )
      expect(run).toHaveBeenCalledTimes(1)
      expect(isReleased).toBe(false)

      await jest.advanceTimersByTimeAsync(100)

      expect(isReleased).toBe(true)
    })

    it('does not run while another tab has the lock', async () => {
      const run = jest.fn(async () => undefined)
      request.mockImplementation((_, __, callback) => callback(null))
      const session = started({ keepalive: { every: 30, run } })
      await jest.advanceTimersByTimeAsync(32_500)

      expect(run).not.toHaveBeenCalled()
      expect(request).toHaveBeenCalledTimes(3)
      expect(session.state()).toBe('active')
    })

    it('does not run when another tab was faster', async () => {
      const run = jest.fn(async () => undefined)
      request.mockImplementation((_, __, callback) => {
        localStorage.setItem(
          KEY,
          JSON.stringify({ ...stored(), lastKeepalive: Date.now() })
        )

        return callback({})
      })
      started({ keepalive: { every: 30, run } })
      await jest.advanceTimersByTimeAsync(31_000)

      expect(run).not.toHaveBeenCalled()
      expect(request).toHaveBeenCalledTimes(1)
    })

    it('works without the lock when the browser refuses it', async () => {
      const run = jest.fn(async () => undefined)
      request.mockRejectedValue(new Error('SecurityError'))
      started({ keepalive: { every: 30, run } })
      await jest.advanceTimersByTimeAsync(30_000)

      expect(run).toHaveBeenCalledTimes(1)

      await jest.advanceTimersByTimeAsync(30_000)

      expect(run).toHaveBeenCalledTimes(2)
      expect(request).toHaveBeenCalledTimes(1)
      expect(handleError).not.toHaveBeenCalled()
    })

    it('needs no lock when the browser blocks the storage', () => {
      jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
        throw new Error('SecurityError')
      })
      const run = jest.fn(async () => undefined)
      started({ keepalive: { every: 30, run } })
      wait(30)

      expect(run).toHaveBeenCalledTimes(1)
      expect(request).not.toHaveBeenCalled()
    })

    it('waits for a call in another tab instead of adding one', async () => {
      const run = jest.fn(async () => undefined)
      request.mockImplementation((_, __, callback) => callback(null))
      const session = started({ keepalive: { every: 30, run } })
      await jest.advanceTimersByTimeAsync(5000)
      session.extend()
      await settle()

      expect(request).toHaveBeenCalledTimes(1)
      expect(run).not.toHaveBeenCalled()
    })

    it('keeps the lock while a call takes longer than the interval', async () => {
      let isReleased = false
      request.mockImplementation(async (_, __, callback) => {
        await callback({})
        isReleased = true
      })
      const run = () => new Promise(resolve => setTimeout(resolve, 100_000))
      started({ idle: 1000, keepalive: { every: 30, run } })
      await jest.advanceTimersByTimeAsync(129_000)

      expect(isReleased).toBe(false)

      await jest.advanceTimersByTimeAsync(2000)

      expect(isReleased).toBe(true)
    })

    it('frees the lock when a call never settles', async () => {
      let isReleased = false
      request.mockImplementation(async (_, __, callback) => {
        await callback({})
        isReleased = true
      })
      started({
        idle: 1000,
        keepalive: { every: 30, run: () => new Promise(() => undefined) }
      })
      await jest.advanceTimersByTimeAsync(329_900)

      expect(isReleased).toBe(false)

      await jest.advanceTimersByTimeAsync(200)

      expect(isReleased).toBe(true)
    })

    it.each(['session', 'memory'] as const)(
      'needs no lock with %s storage',
      storage => {
        const run = jest.fn(async () => undefined)
        started({ storage, keepalive: { every: 30, run } })
        wait(30)

        expect(run).toHaveBeenCalledTimes(1)
        expect(request).not.toHaveBeenCalled()
      }
    )
  })

  it('waits for a slow call, also without browser locks', async () => {
    const run = jest.fn(
      () => new Promise(resolve => setTimeout(resolve, 70_000))
    )
    started({ idle: 1000, keepalive: { every: 30, run } })
    await jest.advanceTimersByTimeAsync(99_000)

    expect(run).toHaveBeenCalledTimes(1)

    await jest.advanceTimersByTimeAsync(3000)

    expect(run).toHaveBeenCalledTimes(2)
  })

  it('leaves it to the tab that was first', () => {
    const run = jest.fn(async () => undefined)
    started({ keepalive: { every: 30, run } })
    wait(20)
    writeInOtherTab({ ...stored(), lastKeepalive: Date.now() })
    wait(29)

    expect(run).not.toHaveBeenCalled()

    wait(1)

    expect(run).toHaveBeenCalledTimes(1)
  })

  it('goes on after a failure and reports it', async () => {
    const error = new Error('offline')
    const session = started({
      keepalive: { every: 30, run: () => Promise.reject(error) }
    })
    wait(30)
    await settle()

    expect(handleError.mock.calls).toEqual([[error]])
    expect(session.state()).toBe('active')

    wait(30)
    await settle()

    expect(handleError).toHaveBeenCalledTimes(2)
  })

  it('warns in development when nobody subscribes to the result', async () => {
    const request = { subscribe: jest.fn() }
    started({ keepalive: { every: 30, run: async () => request } })
    wait(30)
    await settle()

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Observable'))
  })

  it('does not run when another tab signs out in the same moment', () => {
    const run = jest.fn(async () => undefined)
    const values = new Map<string, string>()
    const storage: SessionStore = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value)

        if (JSON.parse(value).lastKeepalive > NOW) {
          values.set(
            END_KEY,
            JSON.stringify({ startedAt: NOW, reason: 'signedOut' })
          )
        }
      }
    }
    const session = started({ storage, keepalive: { every: 30, run } })
    wait(30)

    expect(session.state()).toBe('ended')
    expect(run).not.toHaveBeenCalled()
  })

  it('may end the session itself', async () => {
    const session = started({
      keepalive: {
        every: 30,
        run: async () => session.endSession()
      }
    })
    await waitAndSettle(30)

    expect(session.endReason()).toBe('signedOut')
    expect(jest.getTimerCount()).toBe(0)
  })
})

describe('onEnd', () => {
  it('runs in an injection context', () => {
    const onEnd = jest.fn(() => {
      inject(API)
    })
    started({ onEnd }).endSession()

    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(handleError).not.toHaveBeenCalled()
  })

  it('leaves the session ended when it throws', () => {
    const error = new Error('no route')
    const session = started({
      onEnd: () => {
        throw error
      }
    })
    wait(120)

    expect(session.state()).toBe('ended')
    expect(handleError.mock.calls).toEqual([[error]])
  })

  it('may call endSession and start', () => {
    const session = started({
      onEnd: () => {
        session.endSession()
        session.start()
      }
    })
    wait(120)

    expect(session.state()).toBe('active')
    expect(jest.getTimerCount()).toBe(1)
  })
})

describe('configure', () => {
  it('changes the times of the running session at once', () => {
    const session = started()
    wait(110)

    expect(session.state()).toBe('warning')

    session.configure({ idle: 200 })

    expect(session.state()).toBe('active')

    wait(90)

    expect(session.state()).toBe('warning')

    session.configure({ idle: 10 })

    expect(session.state()).toBe('ended')
  })

  it('applies to the next start when nothing runs', () => {
    const session = setup()
    session.configure({ idle: 10 })

    expect(session.state()).toBe('stopped')

    session.start()
    wait(10)

    expect(session.state()).toBe('warning')
  })

  it('leaves a setting alone when its new value is undefined', () => {
    const session = started({ maxSession: 300 })
    session.configure({ idle: 200, warning: undefined, maxSession: undefined })
    wait(200)

    expect(session.state()).toBe('warning')
    expect(session.remaining()).toBe(20)
    expect(session.canExtend()).toBe(true)

    session.extend()

    expect(session.canExtend()).toBe(false)
  })

  it('switches events and sources', () => {
    const cleanup = jest.fn()
    const session = started({ sources: [() => cleanup] })
    session.configure({ events: ['click'], sources: [] })

    expect(cleanup).toHaveBeenCalledTimes(1)

    wait(50)
    pressKey()
    wait(50)

    expect(session.state()).toBe('warning')
  })

  it('switches keepalive off and on', () => {
    const run = jest.fn(async () => undefined)
    const session = started({ idle: 1000, keepalive: { every: 30, run } })
    session.configure({ keepalive: false })
    wait(100)

    expect(run).not.toHaveBeenCalled()

    session.configure({ keepalive: { every: 30, run } })
    wait(1)

    expect(run).toHaveBeenCalledTimes(1)
  })

  it('keeps the old settings when the new ones are wrong', () => {
    const session = started()

    expect(() => session.configure({ idle: 0 })).toThrow('above 0')

    wait(100)

    expect(session.state()).toBe('warning')
  })
})

describe('storage', () => {
  it('keeps the session in this tab with session storage', () => {
    const session = started({ storage: 'session' })

    expect(stored()).toBeNull()
    expect(sessionStorage.getItem(KEY)).not.toBeNull()

    session.endSession()
    TestBed.resetTestingModule()
    const reloaded = setup({ storage: 'session' })
    reloaded.resume()

    expect(reloaded.state()).toBe('ended')
  })

  it('writes nothing with memory', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
    const session = started({ storage: 'memory' })
    wait(50)
    pressKey()
    wait(120)

    expect(session.state()).toBe('ended')

    session.resume()

    expect(session.state()).toBe('ended')
    expect(setItem).not.toHaveBeenCalled()
  })

  it('takes an own store', () => {
    const values = new Map<string, string>()
    const storage: SessionStore = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
    const session = started({ storage })
    wait(119)
    values.set(END_KEY, JSON.stringify({ startedAt: NOW, reason: 'signedOut' }))
    wait(1)

    expect(session.endReason()).toBe('signedOut')
    expect(stored()).toBeNull()
  })

  it('looks into an own store every 30 seconds, also while idle', () => {
    const values = new Map<string, string>()
    const storage: SessionStore = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
    const session = started({ storage, warning: false })
    wait(500)

    expect(session.state()).toBe('idle')

    values.set(END_KEY, JSON.stringify({ startedAt: NOW, reason: 'signedOut' }))
    wait(30)

    expect(session.state()).toBe('ended')
  })

  it('goes on in memory when a write fails, and says so once', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    const session = started()
    wait(50)
    pressKey()
    wait(99)

    expect(session.state()).toBe('active')

    wait(21)

    expect(session.state()).toBe('ended')
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('says once that it cannot read the storage', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    started()
    wait(120)

    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('still hears the other tabs after a failed write', () => {
    const session = started()
    jest.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('QuotaExceededError')
    })
    wait(50)
    pressKey()
    writeInOtherTab({ startedAt: NOW, reason: 'signedOut' })

    expect(session.endReason()).toBe('signedOut')
  })

  it('goes on in memory when the browser blocks the storage', () => {
    jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    const session = started()
    wait(120)

    expect(session.state()).toBe('ended')
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('a clock that changes', () => {
  it('does not keep the session alive when it is set back', () => {
    const session = started()
    wait(50)
    jest.setSystemTime(NOW - 3_600_000)
    wait(109)

    expect(session.state()).toBe('active')

    wait(1)

    expect(session.state()).toBe('warning')

    wait(20)

    expect(session.state()).toBe('ended')
  })

  it('counts activity after it is set back', () => {
    const session = started()
    jest.setSystemTime(NOW - 3_600_000)
    pressKey()

    expect(stored().lastActivity).toBe(NOW - 3_600_000)
    expect(session.state()).toBe('active')
  })
})

describe('several sessions', () => {
  it('run next to each other under their own names', () => {
    const logout = started()
    const autoSave = TestBed.runInInjectionContext(
      () => new SessionTimeout({ name: 'autosave', idle: 10, warning: false })
    )
    autoSave.start()
    wait(10)

    expect(autoSave.state()).toBe('idle')
    expect(logout.state()).toBe('active')

    wait(110)

    expect(logout.state()).toBe('ended')

    pressKey()

    expect(autoSave.state()).toBe('active')
    expect(warn).not.toHaveBeenCalled()
  })

  it('do not touch each other when a name looks like an internal key', () => {
    const create = (name: string) =>
      TestBed.runInInjectionContext(
        () => new SessionTimeout({ name, idle: 100 })
      )
    TestBed.configureTestingModule({})
    const other = create('account:end')
    other.start()
    wait(1)
    const account = create('account')
    account.start()
    account.endSession()
    window.dispatchEvent(new Event('focus'))

    expect(account.state()).toBe('ended')
    expect(other.state()).toBe('active')
  })

  it('warn in development when they share a name', () => {
    setup()
    TestBed.runInInjectionContext(
      () => new SessionTimeout({ idle: 10, warning: false })
    )

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Two sessions'))
  })
})

describe('settings', () => {
  it.each([
    { idle: 0 },
    { idle: -1 },
    { idle: NaN },
    { idle: undefined },
    { warning: -1 },
    { warning: NaN },
    { warning: Infinity },
    { maxSession: 0 },
    { throttleMs: 100_000 },
    { throttleMs: -1 },
    { keepalive: { every: 0, run: async () => undefined } }
  ])('refuses %p', config => {
    expect(() => setup(config)).toThrow('ngx-session-timeout')
  })

  it('warns in development about a warning under 20 seconds', () => {
    setup({ warning: 19 })

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('WCAG'))
  })

  it.each([20, 0, false, undefined] as const)(
    'accepts a warning of %s',
    warning => {
      setup({ warning })

      expect(warn).not.toHaveBeenCalled()
    }
  )
})

describe('on the server', () => {
  it('does nothing', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }]
    })
    const session = started({
      keepalive: { every: 1, run: async () => undefined }
    })
    session.resume()
    session.extend()
    session.reportActivity()
    session.configure({ idle: 5 })
    session.endSession()
    pressKey()

    expect(session.state()).toBe('stopped')
    expect(jest.getTimerCount()).toBe(0)
    expect(stored()).toBeNull()
  })
})

describe('in an app', () => {
  it('does not restart when an effect starts it', () => {
    const session = setup({
      onEnd: () => {
        session.state()
      }
    })
    const isSignedIn = signal(true)
    const run = jest.fn(() => {
      if (isSignedIn()) {
        session.start()
      } else {
        session.endSession()
      }
    })
    TestBed.runInInjectionContext(() => effect(run))
    TestBed.tick()
    wait(110)
    TestBed.tick()

    expect(run).toHaveBeenCalledTimes(1)
    expect(session.state()).toBe('warning')

    isSignedIn.set(false)
    TestBed.tick()
    TestBed.tick()

    expect(run).toHaveBeenCalledTimes(2)
    expect(session.endReason()).toBe('signedOut')

    session.start()
    TestBed.tick()

    expect(run).toHaveBeenCalledTimes(2)
    expect(session.state()).toBe('active')
  })

  it('does not extend again when an effect extends it', () => {
    const session = started({
      keepalive: { every: 1000, run: async () => undefined }
    })
    const extend = jest.fn(() => session.extend())
    TestBed.runInInjectionContext(() => effect(extend))
    TestBed.tick()
    wait(110)
    TestBed.tick()

    expect(extend).toHaveBeenCalledTimes(1)
    expect(session.state()).toBe('warning')
  })

  it('renders the countdown and leaves the page alone while active', async () => {
    let renders = 0

    @Component({
      template: `{{ session.state() }} {{ session.remaining() }}`
    })
    class HostComponent {
      readonly session = inject(SessionTimeout)

      constructor() {
        afterEveryRender(() => renders++)
      }
    }

    const session = started()
    const { nativeElement } = TestBed.createComponent(HostComponent)
    await settle()

    expect(nativeElement.textContent).toBe('active ')

    const rendersBefore = renders

    for (let second = 0; second < 10; second++) {
      await jest.advanceTimersByTimeAsync(1000)
      pressKey()
    }

    expect(stored().lastActivity).toBe(Date.now())
    expect(renders).toBe(rendersBefore)

    await jest.advanceTimersByTimeAsync(100_100)

    expect(nativeElement.textContent).toBe('warning 20')

    await jest.advanceTimersByTimeAsync(1000)

    expect(nativeElement.textContent).toBe('warning 19')

    session.extend()
    await jest.advanceTimersByTimeAsync(100)

    expect(nativeElement.textContent).toBe('active ')
  })
})
