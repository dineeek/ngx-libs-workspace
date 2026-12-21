/** Error `kind` values emitted by the validators of this library. */
export const ChipsErrorKind = {
  MinCount: 'minCount',
  MaxCount: 'maxCount',
  Duplicate: 'duplicate',
  Pattern: 'pattern'
} as const

export type ChipsErrorKind =
  (typeof ChipsErrorKind)[keyof typeof ChipsErrorKind]
