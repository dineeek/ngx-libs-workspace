import {
  PathKind,
  SchemaPath,
  SchemaPathRules,
  validate
} from '@angular/forms/signals'
import { ChipsErrorKind } from '../error-kinds'

/**
 * Fails when the same text appears more than once. The comparison is case
 * sensitive. The message lists every repeated chip.
 */
export function chipsUnique<
  TValue extends readonly string[] | null | undefined,
  TPathKind extends PathKind = PathKind.Root
>(path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>): void {
  validate(path, ({ value }) => {
    const chips: readonly string[] = value() ?? []
    const repeated = new Set(
      chips.filter((chip, index) => chips.indexOf(chip) !== index)
    )

    return repeated.size
      ? {
          kind: ChipsErrorKind.Duplicate,
          message: `Duplicate items: ${[...repeated].join(', ')}`
        }
      : null
  })
}
