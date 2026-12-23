import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core'
import { LiveClock } from './live-clock'
import { TIME_PIPES_CONFIG, TimePipesConfig } from './time-pipes.config'

/** Sets language, time zone, clock and defaults, for the whole app or for a route. */
export function provideTimePipes(
  config: TimePipesConfig
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: TIME_PIPES_CONFIG, useValue: config },
    LiveClock
  ])
}
