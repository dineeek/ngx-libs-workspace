import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import {
  form,
  SchemaPath,
  SchemaPathRules,
  required
} from '@angular/forms/signals'
import { ChipsErrorKind } from '../error-kinds'
import { chipsMaxCount, chipsMinCount } from './chips-count'
import { chipsPattern } from './chips-pattern'
import { chipsUnique } from './chips-unique'

type ChipsPath = SchemaPath<string[], SchemaPathRules.Supported>

function makeField(initial: string[], schema: (path: ChipsPath) => void) {
  const value = signal(initial)
  const field = TestBed.runInInjectionContext(() =>
    form(value, path => schema(path))
  )
  return { value, field }
}

function errorsOf(initial: string[], schema: (path: ChipsPath) => void) {
  return makeField(initial, schema)
    .field()
    .errors()
    .map(({ kind, message }) => ({ kind, message }))
}

describe('chipsMinCount', () => {
  it('fails below the minimum', () => {
    expect(errorsOf(['a'], p => chipsMinCount(p, 2))).toEqual([
      { kind: ChipsErrorKind.MinCount, message: 'Minimum number of items: 2' }
    ])
  })

  it('fails for an empty list, which required() accepts', () => {
    expect(errorsOf([], p => required(p))).toEqual([])
    expect(errorsOf([], p => chipsMinCount(p, 1))).toHaveLength(1)
  })

  it('passes at the minimum and recovers after a change', () => {
    const { value, field } = makeField(['a'], p => chipsMinCount(p, 2))
    expect(field().valid()).toBe(false)

    value.set(['a', 'b'])
    expect(field().valid()).toBe(true)
  })

  it('marks the field as required only above zero', () => {
    expect(
      makeField([], p => chipsMinCount(p, 1))
        .field()
        .required()
    ).toBe(true)
    expect(
      makeField([], p => chipsMinCount(p, 0))
        .field()
        .required()
    ).toBe(false)
  })
})

describe('chipsMaxCount', () => {
  it('passes at the maximum and fails above it', () => {
    expect(errorsOf(['a', 'b'], p => chipsMaxCount(p, 2))).toEqual([])
    expect(errorsOf(['a', 'b', 'c'], p => chipsMaxCount(p, 2))).toEqual([
      { kind: ChipsErrorKind.MaxCount, message: 'Maximum number of items: 2' }
    ])
  })
})

describe('chipsUnique', () => {
  it('lists each repeated chip once', () => {
    expect(errorsOf(['a', 'b', 'a', 'a', 'b'], p => chipsUnique(p))).toEqual([
      { kind: ChipsErrorKind.Duplicate, message: 'Duplicate items: a, b' }
    ])
  })

  it('is case sensitive', () => {
    expect(errorsOf(['a', 'A'], p => chipsUnique(p))).toEqual([])
  })
})

describe('chipsPattern', () => {
  it('lists the chips that do not match', () => {
    expect(
      errorsOf(['abc', '1', 'x2'], p => chipsPattern(p, /^[a-z]+$/))
    ).toEqual([
      { kind: ChipsErrorKind.Pattern, message: 'Invalid items: 1, x2' }
    ])
  })

  it('passes for an empty list', () => {
    expect(errorsOf([], p => chipsPattern(p, /^[a-z]+$/))).toEqual([])
  })

  it('checks every chip from its start when the pattern is global', () => {
    expect(errorsOf(['aa', 'aa', 'aa'], p => chipsPattern(p, /a+/g))).toEqual(
      []
    )
  })
})

describe('a null list', () => {
  it('counts as empty in every validator', () => {
    const field = TestBed.runInInjectionContext(() =>
      form(signal<string[] | null>(null), path => {
        chipsMinCount(path, 1)
        chipsMaxCount(path, 0)
        chipsUnique(path)
        chipsPattern(path, /x/)
      })
    )

    expect(
      field()
        .errors()
        .map(error => error.kind)
    ).toEqual([ChipsErrorKind.MinCount])
  })
})
