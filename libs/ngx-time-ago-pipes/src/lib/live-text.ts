import { DestroyRef, inject, LOCALE_ID, signal } from '@angular/core'
import { LiveOptions, TimedText } from './format-options'
import { LiveClock } from './live-clock'
import { TIME_PIPES_CONFIG, TimePipesConfig } from './time-pipes.config'

type PipeName = Exclude<
  keyof TimePipesConfig,
  'locale' | 'timeZone' | 'now' | 'live'
>
type PipeOptions<Name extends PipeName> = NonNullable<TimePipesConfig[Name]>

/**
 * Keeps the text of one pipe and makes a new one when the value, the options, the language or the
 * time ask for it. Everything else is a comparison, so an impure pipe costs next to nothing.
 */
export class LiveText<Name extends PipeName> {
  private readonly clock = inject(LiveClock)
  private readonly config = inject(TIME_PIPES_CONFIG)
  private readonly defaultLocale = inject(LOCALE_ID)
  private readonly renewals = signal(0)
  private readonly renew = () => this.renewals.update(count => count + 1)

  private inputs: readonly unknown[] = []
  private text: string | null = null

  constructor(
    private readonly name: Name,
    private readonly merge = override<PipeOptions<Name>>
  ) {
    inject(DestroyRef).onDestroy(() => this.clock.cancel(this.renew))
  }

  get(
    values: readonly unknown[],
    options: PipeOptions<Name> | undefined,
    format: (options: PipeOptions<Name>, now: number) => TimedText | null
  ): string | null {
    const locale = read(this.config.locale) ?? this.defaultLocale
    const timeZone = read(this.config.timeZone)
    const inputs = [
      this.renewals(),
      this.clock.offset(),
      locale,
      timeZone,
      options,
      ...values
    ]

    if (inputs.every((input, i) => Object.is(input, this.inputs[i]))) {
      return this.text
    }

    // Neither `live` nor the time may reach Intl, every text would build its own formatter.
    const { live = this.config.live, ...settings }: LiveOptions = this.merge(
      withoutUndefined(this.config[this.name]),
      withoutUndefined(options)
    )
    const result = format(
      { locale, timeZone, ...settings } as PipeOptions<Name>,
      this.clock.now()
    )

    this.inputs = inputs
    this.text = result?.text ?? null
    this.clock.schedule(
      this.renew,
      result && live !== false ? result.changesAt : Infinity
    )
    return this.text
  }
}

function read<Value>(
  setting: Value | (() => Value) | undefined
): Value | undefined {
  return typeof setting === 'function' ? (setting as () => Value)() : setting
}

function override<Options>(
  defaults: Partial<Options>,
  options: Partial<Options>
): Partial<Options> {
  return { ...defaults, ...options }
}

/** An option that is `undefined` must not replace a default. */
function withoutUndefined<Options extends object>(
  options: Options | undefined
): Partial<Options> {
  return Object.fromEntries(
    Object.entries(options ?? {}).filter(([, value]) => value !== undefined)
  ) as Partial<Options>
}
