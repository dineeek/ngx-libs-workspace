# ngx-chips-field

A chips / tags input for Angular 22, from 22.3 on. Type text and press Enter or
comma, or paste a list. The value is a plain `string[]`. It works with Signal
Forms, Reactive Forms and `ngModel`, and needs neither Angular Material nor the
CDK.

![Adding a chip with Enter, pasting a list, a highlighted duplicate, and removing chips with Backspace](./screenshots/00-demo.gif)

<p align="start">
    <a href="https://www.npmjs.com/package/ngx-chips-field"><img alt="weekly downloads from npm" src="https://img.shields.io/npm/dw/ngx-chips-field.svg?style=flat-square"></a>
    <a href="https://www.npmjs.com/package/ngx-chips-field"><img alt="npm version" src="https://img.shields.io/npm/v/ngx-chips-field.svg?style=flat-square"></a>
    <a href="https://bundlephobia.com/package/ngx-chips-field"><img alt="minzipped size" src="https://img.shields.io/bundlephobia/minzip/ngx-chips-field?style=flat-square"></a>
</p>

[![CI](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml)
[![Coverage Status](https://coveralls.io/repos/github/dineeek/ngx-libs-workspace/badge.svg?branch=main)](https://coveralls.io/github/dineeek/ngx-libs-workspace?branch=main)
[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat-square)](https://github.com/prettier/prettier)

**[Live demo](https://dineeek.github.io/ngx-libs-workspace/ngx-chips-field)** ·
**[Changelog](./CHANGELOG.md)**

## Features

- One component for `[formField]`, `formControl` / `formControlName` and
  `ngModel`
- Paste a comma-separated or multi-line list to add many chips at once
- Duplicates are not added unless you allow them
- Every chip can be reached and removed with the keyboard
- Text composed with an input method editor (Japanese, Chinese, Korean) is not
  cut off by Enter or comma
- Four Signal Forms validators: `chipsMinCount`, `chipsMaxCount`, `chipsUnique`
  and `chipsPattern`
- Labels and screen reader messages can be translated
- Themed with CSS custom properties, right-to-left layouts included

## At a glance

|                                                              |                                                                |
| ------------------------------------------------------------ | -------------------------------------------------------------- |
| **Empty**<br/>![empty](./screenshots/01-empty.png)           | **Filled**<br/>![filled](./screenshots/02-filled.png)          |
| **Read-only**<br/>![readonly](./screenshots/03-readonly.png) | **Duplicate**<br/>![duplicate](./screenshots/05-duplicate.png) |

## Install

```shell
npm install ngx-chips-field
```

Peer dependencies: `@angular/common`, `@angular/core` and `@angular/forms`, all
`>=22.3.0 <23.0.0`.

## Usage

### Signal Forms

```typescript
import { Component, signal } from '@angular/core'
import { form, FormField } from '@angular/forms/signals'
import { ChipsFieldComponent, chipsMinCount } from 'ngx-chips-field'

@Component({
  selector: 'app-tags-demo',
  imports: [ChipsFieldComponent, FormField],
  template: `
    <ngx-chips-field
      [formField]="tagsForm"
      label="Tags"
      placeholder="Add a tag"
    />
  `
})
export class TagsDemoComponent {
  readonly tags = signal<string[]>(['angular'])
  readonly tagsForm = form(this.tags, p => {
    chipsMinCount(p, 1)
  })
}
```

### Reactive Forms

```typescript
import { Component } from '@angular/core'
import { FormControl, ReactiveFormsModule } from '@angular/forms'
import { ChipsFieldComponent } from 'ngx-chips-field'

@Component({
  selector: 'app-skills-demo',
  imports: [ChipsFieldComponent, ReactiveFormsModule],
  template: `<ngx-chips-field [formControl]="skills" label="Skills" />`
})
export class SkillsDemoComponent {
  readonly skills = new FormControl<string[]>([], { nonNullable: true })
}
```

### ngModel

```typescript
import { Component, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ChipsFieldComponent } from 'ngx-chips-field'

@Component({
  selector: 'app-tags-model-demo',
  imports: [ChipsFieldComponent, FormsModule],
  template: `<ngx-chips-field [(ngModel)]="tags" name="tags" label="Tags" />`
})
export class TagsModelDemoComponent {
  readonly tags = signal<string[]>(['angular'])
}
```

### Without a form

```html
<ngx-chips-field [(value)]="tags" label="Tags" />
```

## Adding and removing

| Action                                    | Result                                                |
| ----------------------------------------- | ----------------------------------------------------- |
| Enter or comma                            | Adds the text as a chip                               |
| Paste text with commas or line breaks     | Adds one chip per part                                |
| Backspace in an empty input               | Removes the last chip                                 |
| Left arrow at the start of the input      | Moves to the last chip                                |
| Left / right arrow on a chip              | Moves between the chips and the input                 |
| Delete, Backspace, Enter or Space on chip | Removes it and moves to the next chip or to the input |

- Text is trimmed and empty text is ignored.
- Leaving the field does not add the text that is still in the input.
- Enter in an empty input submits the surrounding form, like a native input.
- A duplicate stays in the input and its chip is highlighted. In a list with new
  chips the duplicates are left out. The comparison is case sensitive.
- The arrow keys are mirrored in a right-to-left layout.
- Resetting a Signal Form also discards text that was not added yet. Reactive
  Forms and `ngModel` leave it in the input.

## Inputs

Inputs marked **(form)** are set by the form directive. Bind them yourself only
when you use the component without a form.

| Input              | Type                                               | Default                                    | Description                                                                                                       |
| ------------------ | -------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `label`            | `string`                                           | `''`                                       | Visible label, linked to the input.                                                                               |
| `placeholder`      | `string`                                           | `''`                                       | Placeholder of the input. Without a `label` it is also the accessible name.                                       |
| `allowDuplicates`  | `boolean`                                          | `false`                                    | Add a chip even when the same text is already in the list.                                                        |
| `resettable`       | `boolean`                                          | `true`                                     | Show the button that removes all chips.                                                                           |
| `resetLabel`       | `string`                                           | `'Clear all'`                              | Accessible name of that button.                                                                                   |
| `removeLabel`      | `(chip: string) => string`                         | `` chip => `Remove ${chip}` ``             | Accessible name of the remove button of a chip.                                                                   |
| `addedMessage`     | `(chips: readonly string[]) => string`             | `` chips => `Added ${chips.join(', ')}` `` | Screen reader message after adding one or more chips.                                                             |
| `removedMessage`   | `(chip: string) => string`                         | `` chip => `Removed ${chip}` ``            | Screen reader message after removing a chip.                                                                      |
| `duplicateMessage` | `(chip: string) => string`                         | `` chip => `${chip} is already in …` ``    | Screen reader message for a duplicate.                                                                            |
| `value` (form)     | `string[]`                                         | `[]`                                       | The chips. Two-way with `[(value)]`.                                                                              |
| `disabled` (form)  | `boolean`                                          | `false`                                    | Disables the input and hides the buttons.                                                                         |
| `readonly` (form)  | `boolean`                                          | `false`                                    | Makes the input read-only and hides the buttons. Set by Signal Forms only. With the other forms bind it yourself. |
| `required` (form)  | `boolean`                                          | `false`                                    | Shows the required marker next to the label.                                                                      |
| `touched` (form)   | `boolean`                                          | `false`                                    | Two-way. Together with `errors` it turns on the invalid style.                                                    |
| `errors` (form)    | `readonly ValidationError.WithOptionalFieldTree[]` | `[]`                                       | The current errors. The component does not print them.                                                            |

| Output  | Type   | Description                              |
| ------- | ------ | ---------------------------------------- |
| `touch` | `void` | Emits when focus leaves the whole field. |

## Validators

The validators are for Signal Forms schemas. With Reactive Forms use Angular's
own `Validators`; `Validators.required` already rejects an empty array.

> `required(p)` from Signal Forms accepts an empty array. Use
> `chipsMinCount(p, 1)` for a field that must not be empty. It also shows the
> required marker.

| Validator                   | Fails when                                              | `kind`        | `ChipsErrorKind` |
| --------------------------- | ------------------------------------------------------- | ------------- | ---------------- |
| `chipsMinCount(path, min)`  | The list has fewer than `min` chips                     | `'minCount'`  | `MinCount`       |
| `chipsMaxCount(path, max)`  | The list has more than `max` chips                      | `'maxCount'`  | `MaxCount`       |
| `chipsUnique(path)`         | The same text appears twice, for example in loaded data | `'duplicate'` | `Duplicate`      |
| `chipsPattern(path, regex)` | A chip does not match `regex`                           | `'pattern'`   | `Pattern`        |

```typescript
import { chipsMaxCount, chipsMinCount, chipsPattern } from 'ngx-chips-field'

recipientsForm = form(this.recipients, p => {
  chipsMinCount(p, 1)
  chipsMaxCount(p, 5)
  chipsPattern(p, /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/)
})
```

![pattern error](./screenshots/04-error-pattern.png)

Each error has an English `message`. Print it as it is, or match on the `kind`
to show your own text:

```typescript
import { ChipsErrorKind } from 'ngx-chips-field'

readonly isMissing = computed(() =>
  this.recipientsForm()
    .errors()
    .some(error => error.kind === ChipsErrorKind.MinCount)
)
```

## Styling

Set these custom properties on the component or on any parent:

| Property                      | Default                    |
| ----------------------------- | -------------------------- |
| `--ngx-cf-font-family`        | `inherit`                  |
| `--ngx-cf-font-size`          | `0.95rem`                  |
| `--ngx-cf-label-font-size`    | `0.8rem`                   |
| `--ngx-cf-label-color`        | `rgba(0, 0, 0, 0.6)`       |
| `--ngx-cf-text-color`         | `rgba(0, 0, 0, 0.87)`      |
| `--ngx-cf-placeholder-color`  | `rgba(0, 0, 0, 0.4)`       |
| `--ngx-cf-border-color`       | `rgba(0, 0, 0, 0.23)`      |
| `--ngx-cf-border-hover-color` | `rgba(0, 0, 0, 0.52)`      |
| `--ngx-cf-focus-color`        | `#1976d2`                  |
| `--ngx-cf-error-color`        | `#b3261e`                  |
| `--ngx-cf-background`         | `transparent`              |
| `--ngx-cf-disabled-color`     | `rgba(0, 0, 0, 0.38)`      |
| `--ngx-cf-radius`             | `6px`                      |
| `--ngx-cf-padding-y`          | `10px`                     |
| `--ngx-cf-padding-x`          | `12px`                     |
| `--ngx-cf-gap`                | `6px`                      |
| `--ngx-cf-chip-background`    | `rgba(0, 0, 0, 0.08)`      |
| `--ngx-cf-chip-text-color`    | `var(--ngx-cf-text-color)` |
| `--ngx-cf-chip-radius`        | `999px`                    |

## License

MIT License — Copyright (c) 2026 Dino Klicek
