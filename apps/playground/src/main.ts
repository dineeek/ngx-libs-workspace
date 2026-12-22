import { enableProdMode, provideZoneChangeDetection } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic'

import { environment } from './environments/environment'

if (environment.production) {
  enableProdMode()
}

async function bootstrapPlayground(): Promise<unknown> {
  const { AppModule } = await import('./app/app.module')

  return platformBrowserDynamic().bootstrapModule(AppModule, {
    applicationProviders: [provideZoneChangeDetection()]
  })
}

async function bootstrapSessionTab(): Promise<unknown> {
  const [{ SessionTabComponent }, { sessionTabConfig }] = await Promise.all([
    import('./app/demos/session-timeout/session-tab/session-tab.component'),
    import('./app/demos/session-timeout/session-tab/session-tab.config')
  ])

  return bootstrapApplication(SessionTabComponent, sessionTabConfig)
}

const isSessionTab = new URLSearchParams(location.search).has('session-tab')
const bootstrap = isSessionTab ? bootstrapSessionTab : bootstrapPlayground

bootstrap().catch(err => console.error(err))
