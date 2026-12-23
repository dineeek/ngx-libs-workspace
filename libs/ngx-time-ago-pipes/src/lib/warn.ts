import { isDevMode } from '@angular/core'

const told = new Set<string>()

/** Warns once per message, a live text would repeat it with every update. */
export function warn(message: string): void {
  if (isDevMode() && !told.has(message)) {
    told.add(message)
    console.warn(`ngx-time-ago-pipes: ${message}`)
  }
}
