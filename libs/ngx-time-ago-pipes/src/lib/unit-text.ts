import { intl } from './intl'
import { TextStyle, TimeUnit } from './time-unit'

/** 5 minutes, 5 min or 5m */
export function toUnitText(
  count: number,
  unit: TimeUnit,
  style: TextStyle,
  locale: string
): string {
  return intl(Intl.NumberFormat, locale, {
    style: 'unit',
    unit: toSingular(unit),
    unitDisplay: style
  }).format(count)
}

/** 2 hours, 15 minutes */
export function joinTexts(
  texts: string[],
  style: TextStyle,
  locale: string
): string {
  // Safari has it only from macOS 11 on.
  if (!Intl.ListFormat) {
    return texts.join(style === 'narrow' ? ' ' : ', ')
  }

  return intl(Intl.ListFormat, locale, { type: 'unit', style }).format(texts)
}

/** Intl names its units in the singular. */
export function toSingular(
  unit: TimeUnit
): Intl.RelativeTimeFormatUnitSingular {
  return unit.slice(0, -1) as Intl.RelativeTimeFormatUnitSingular
}
