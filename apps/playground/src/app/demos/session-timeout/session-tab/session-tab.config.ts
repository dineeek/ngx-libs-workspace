import { ApplicationConfig, inject } from '@angular/core'
import { provideSessionTimeout } from 'ngx-session-timeout'
import { SIGNED_IN_KEY } from '../demo-storage'
import { KeepaliveCounter } from './keepalive-counter'

export const sessionTabConfig: ApplicationConfig = {
  providers: [
    provideSessionTimeout({
      name: 'demo',
      idle: 10,
      warning: 20,
      tick: 'always',
      keepalive: {
        every: 5,
        run: async () => inject(KeepaliveCounter).increase()
      },
      onEnd: () => localStorage.removeItem(SIGNED_IN_KEY)
    })
  ]
}
