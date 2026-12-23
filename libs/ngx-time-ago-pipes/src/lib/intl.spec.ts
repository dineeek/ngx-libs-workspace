import { intl } from './intl'

let warn: jest.SpyInstance

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation()
})

describe('intl', () => {
  it('builds a formatter once for a language and its options', () => {
    const build = (locale: string, options = {}) =>
      intl(Intl.NumberFormat, locale, options)

    expect(build('en')).toBe(build('en'))
    expect(build('en')).not.toBe(build('de'))
    expect(build('en')).not.toBe(build('en', { minimumIntegerDigits: 2 }))
    expect(build('en')).not.toBe(intl(Intl.DateTimeFormat, 'en', {}))
  })

  it('builds a new one when the computer moves to another time zone', () => {
    const build = () => intl(Intl.DateTimeFormat, 'en', {})
    const before = build()
    jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300)

    expect(build()).not.toBe(before)
  })

  it('accepts the underscore of a LOCALE_ID', () => {
    const format = intl(Intl.NumberFormat, 'pt_BR', {})

    expect(format.resolvedOptions().locale).toBe('pt-BR')
    expect(warn).not.toHaveBeenCalled()
  })

  it('falls back to English with a warning', () => {
    const format = intl(Intl.NumberFormat, '!', {})

    expect(format.resolvedOptions().locale).toBe('en')
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('"!" is not a language')
    )
  })
})
