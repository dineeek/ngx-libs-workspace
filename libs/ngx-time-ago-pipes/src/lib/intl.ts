import { warn } from './warn'

const formats = new Map<string, unknown>()

/** Building a formatter is slow, so each combination of language and options is built once. */
export function intl<Format, Options>(
  Constructor: new (locale: string, options: Options) => Format,
  locale: string,
  options: Options
): Format {
  // A formatter keeps the time zone in which it was built, a laptop can move to another one.
  const zone = new Date().getTimezoneOffset()
  const key = JSON.stringify([Constructor.name, locale, options, zone])
  let format = formats.get(key) as Format | undefined

  if (!format) {
    format = new Constructor(toLanguageTag(locale), options)
    formats.set(key, format)
  }

  return format
}

// Angular accepts 'en_US' as LOCALE_ID, Intl throws for it.
function toLanguageTag(locale: string): string {
  try {
    return Intl.getCanonicalLocales(locale.replace(/_/g, '-'))[0]
  } catch {
    warn(`"${locale}" is not a language, the texts are in English.`)
    return 'en'
  }
}
