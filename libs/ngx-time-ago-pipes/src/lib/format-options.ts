/** Every pipe and every format function takes these. */
export interface FormatOptions {
  /** Language of the text, such as `'de'` or `'pt-BR'`. */
  locale?: string
}

export interface LiveOptions extends FormatOptions {
  /** `false` keeps the first text instead of updating it. */
  live?: boolean
}

/** For the format functions. A pipe takes the time from `provideTimePipes`. */
export interface AtTime {
  /** The current time in milliseconds. */
  now?: number
}

/** A text and the moment when it is out of date. */
export interface TimedText {
  text: string
  changesAt: number
}

/** For a text that only changes with its value. */
export function untimed(text: string | null): TimedText | null {
  return text === null ? null : { text, changesAt: Infinity }
}

export function browserLocale(): string {
  return new Intl.DateTimeFormat().resolvedOptions().locale
}
