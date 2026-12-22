import { isDevMode } from '@angular/core'

export function warn(message: string): void {
  if (isDevMode()) {
    console.warn(`ngx-session-timeout: ${message}`)
  }
}
