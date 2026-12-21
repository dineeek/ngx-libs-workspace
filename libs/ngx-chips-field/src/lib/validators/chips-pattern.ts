import {
  PathKind,
  SchemaPath,
  SchemaPathRules,
  validate
} from '@angular/forms/signals'
import { ChipsErrorKind } from '../error-kinds'

/**
 * Fails when a chip does not match `pattern`. Anchor the pattern with `^` and
 * `$` to match whole chips. The message lists every chip that fails.
 */
export function chipsPattern<
  TValue extends readonly string[] | null | undefined,
  TPathKind extends PathKind = PathKind.Root
>(
  path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  pattern: RegExp
): void {
  validate(path, ({ value }) => {
    const invalid = (value() ?? []).filter(chip => {
      // A pattern with the g or y flag continues from its last match.
      pattern.lastIndex = 0
      return !pattern.test(chip)
    })

    return invalid.length
      ? {
          kind: ChipsErrorKind.Pattern,
          message: `Invalid items: ${invalid.join(', ')}`
        }
      : null
  })
}
