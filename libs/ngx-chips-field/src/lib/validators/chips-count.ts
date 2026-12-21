import {
  metadata,
  PathKind,
  REQUIRED,
  SchemaPath,
  SchemaPathRules,
  validate
} from '@angular/forms/signals'
import { ChipsErrorKind } from '../error-kinds'

/**
 * Fails when the list holds fewer than `min` chips, an empty list included.
 * A `min` above zero also marks the field as required. Use it instead of
 * `required(path)`, which accepts an empty array.
 */
export function chipsMinCount<
  TValue extends readonly string[] | null | undefined,
  TPathKind extends PathKind = PathKind.Root
>(
  path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  min: number
): void {
  metadata(path, REQUIRED, () => min > 0)
  validate(path, ({ value }) => {
    const count = value()?.length ?? 0

    return count < min
      ? {
          kind: ChipsErrorKind.MinCount,
          message: `Minimum number of items: ${min}`
        }
      : null
  })
}

/** Fails when the list holds more than `max` chips. */
export function chipsMaxCount<
  TValue extends readonly string[] | null | undefined,
  TPathKind extends PathKind = PathKind.Root
>(
  path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  max: number
): void {
  validate(path, ({ value }) => {
    const count = value()?.length ?? 0

    return count > max
      ? {
          kind: ChipsErrorKind.MaxCount,
          message: `Maximum number of items: ${max}`
        }
      : null
  })
}
