import {
  isEnded,
  latestRecord,
  parseRecord,
  SessionRecord
} from './session-record'
import { SessionSettings, SessionStore } from './session-timeout.config'
import { warn } from './warn'

/** Other tabs see a write some time after it, so a quick task must not free the lock at once. */
const MIN_LOCK_MS = 1000
/** After this time browsers give up on a request, so a task that never settles must not block the others. */
const MAX_TASK_MS = 5 * 60_000

const usedKeys = new Set<string>()

/**
 * Tabs write at the same time, and the last write wins. The login, the running times and the end
 * have separate entries, so a late write of an old session hides neither a new login nor an end.
 */
export class RecordStorage {
  private readonly startKey: string
  private readonly timesKey: string
  private readonly endKey: string
  private readonly store: SessionStore | null
  /** Only the storages of the browser tell other tabs about a change. */
  readonly isSilent: boolean
  private locks?: LockManager
  private isTaskRunning = false
  private hasFailed = false

  constructor(window: Window, { name, storage }: SessionSettings) {
    this.startKey = `ngx-session-timeout:start:${name}`
    this.timesKey = `ngx-session-timeout:times:${name}`
    this.endKey = `ngx-session-timeout:end:${name}`
    this.isSilent = typeof storage === 'object'
    this.store = openStore(window, storage)

    if (!this.store) {
      return
    }

    if (storage !== 'session') {
      this.locks = window.navigator.locks
    }

    if (usedKeys.has(this.timesKey)) {
      warn(`Two sessions are named '${name}', so they share their times.`)
    }

    usedKeys.add(this.timesKey)
  }

  read(): SessionRecord | null {
    const start = this.readEntry(this.startKey)
    const running = this.readEntry(this.timesKey)
    const isOverwritten =
      !!start && !!running && start.startedAt > running.startedAt

    return latestRecord(
      isOverwritten ? start : running,
      this.readEntry(this.endKey)
    )
  }

  writeStart(record: SessionRecord): void {
    this.writeEntry(this.startKey, record)
    this.writeEntry(this.timesKey, record)
  }

  write(record: SessionRecord): void {
    this.writeEntry(isEnded(record) ? this.endKey : this.timesKey, record)
  }

  /** A tab may clear the storage right after it signs out, then only the event still holds the end. */
  readChange(event: StorageEvent): SessionRecord | null {
    const isOwn = event.key === this.timesKey || event.key === this.endKey

    return isOwn && event.storageArea === this.store
      ? parseRecord(event.newValue)
      : null
  }

  /** Skips the task while it runs here or in another tab. */
  async runInOneTab(task: () => Promise<void>): Promise<void> {
    if (this.isTaskRunning) {
      return
    }

    this.isTaskRunning = true

    try {
      if (this.locks) {
        await this.runWithLock(this.locks, task)
      } else {
        await settleWithin(task(), MAX_TASK_MS)
      }
    } finally {
      this.isTaskRunning = false
    }
  }

  release(): void {
    if (this.store) {
      usedKeys.delete(this.timesKey)
    }
  }

  private async runWithLock(
    locks: LockManager,
    task: () => Promise<void>
  ): Promise<void> {
    let isRefused = true

    try {
      await locks.request(this.timesKey, { ifAvailable: true }, async lock => {
        isRefused = false

        if (lock) {
          await Promise.all([
            settleWithin(task(), MAX_TASK_MS),
            new Promise(resolve => setTimeout(resolve, MIN_LOCK_MS))
          ])
        }
      })
    } catch (error) {
      if (!isRefused) {
        throw error
      }

      this.locks = undefined
      warn(
        'The browser refused a lock, so two tabs may call keepalive at once.'
      )
      await settleWithin(task(), MAX_TASK_MS)
    }
  }

  private readEntry(key: string): SessionRecord | null {
    try {
      return parseRecord(this.store?.getItem(key) ?? null)
    } catch {
      this.warnOnce()
      return null
    }
  }

  private writeEntry(key: string, record: SessionRecord): void {
    try {
      this.store?.setItem(key, JSON.stringify(record))
    } catch {
      this.warnOnce()
    }
  }

  private warnOnce(): void {
    if (!this.hasFailed) {
      this.hasFailed = true
      warn('The storage does not work, so other tabs may miss changes.')
    }
  }
}

async function settleWithin(task: Promise<void>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<void>(resolve => {
    timer = setTimeout(resolve, ms)
  })

  try {
    await Promise.race([task, timeout])
  } finally {
    clearTimeout(timer)
  }
}

function openStore(
  window: Window,
  storage: SessionSettings['storage']
): SessionStore | null {
  if (typeof storage === 'object') {
    return storage
  }

  if (storage === 'memory') {
    return null
  }

  try {
    return storage === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    warn('The browser blocks the storage, so this tab works on its own.')
    return null
  }
}
