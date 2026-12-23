import { warn } from './warn'

/** Intl throws for an unknown time zone or option. A template must not break because of that. */
export function safely<Result>(format: () => Result | null): Result | null {
  try {
    return format()
  } catch (error) {
    warn(String(error))
    return null
  }
}
