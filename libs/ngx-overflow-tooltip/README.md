# ngx-overflow-tooltip

Show a tooltip only when the text is cut off. This directive for Angular 21 and
22 watches an element and gives you one signal, `isTruncated()`, for any
tooltip, a plain `title` or a "Read more" button.

![The badge changes from fits to truncated while the text grows, and back when the row gets wider](./screenshots/00-demo.gif)

<p align="start">
    <a href="https://www.npmjs.com/package/ngx-overflow-tooltip"><img alt="weekly downloads from npm" src="https://img.shields.io/npm/dw/ngx-overflow-tooltip.svg?style=flat-square"></a>
    <a href="https://www.npmjs.com/package/ngx-overflow-tooltip"><img alt="npm version" src="https://img.shields.io/npm/v/ngx-overflow-tooltip.svg?style=flat-square"></a>
    <a href="https://bundlephobia.com/package/ngx-overflow-tooltip"><img alt="minzipped size" src="https://img.shields.io/bundlephobia/minzip/ngx-overflow-tooltip?style=flat-square"></a>
</p>

[![CI](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml)
[![Coverage Status](https://coveralls.io/repos/github/dineeek/ngx-libs-workspace/badge.svg?branch=main)](https://coveralls.io/github/dineeek/ngx-libs-workspace?branch=main)
[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat-square)](https://github.com/prettier/prettier)

**[Live demo](https://dineeek.github.io/ngx-libs-workspace/ngx-overflow-tooltip)**
· **[Changelog](./CHANGELOG.md)**

## Why this exists

`MatTooltip` does not know whether the text of its element is cut off. In a list
it opens on every row, also on the short ones where the user can read everything
already.

[ngx-ellipsis-tooltip](https://www.npmjs.com/package/ngx-ellipsis-tooltip) had
its last release in December 2021, for Angular 11.
[ngx-ellipsis](https://www.npmjs.com/package/ngx-ellipsis) shortens the text
itself. This directive leaves the text alone and tells you when CSS cuts it off.

## Features

- Works for one line with an ellipsis and for text clamped to several lines.
- Notices new text and a new size of the element by itself. You call nothing.
- Watches outside the Angular zone and measures once per frame, however many
  changes arrive.
- Read the signal in the template or in code, or listen to `truncatedChange`.
- Has no tooltip and no styles of its own, so it fits Angular Material and
  everything else.
- Works with server rendering, with zone.js and without it.
- Needs only Angular.

## At a glance

|                                                             |                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| **Single-line rows**<br/>![rows](./screenshots/01-rows.png) | **Multi-line clamp**<br/>![multi](./screenshots/02-multi-line.png) |
| **Live content**<br/>![live](./screenshots/03-live.png)     |                                                                    |

## Install

```shell
npm install ngx-overflow-tooltip
```

Peer dependencies: `@angular/common`, `@angular/core` (both `>=21.0.0 <23.0.0`).

## Usage

The directive is headless — bring your own reveal affordance.

### With Angular Material `MatTooltip`

```typescript
import { Component } from '@angular/core'
import { MatTooltipModule } from '@angular/material/tooltip'
import { OverflowTooltipDirective } from 'ngx-overflow-tooltip'

@Component({
  selector: 'app-row',
  standalone: true,
  imports: [OverflowTooltipDirective, MatTooltipModule],
  template: `
    <span
      ngxOverflowTooltip
      #oft="ngxOverflowTooltip"
      class="single-line"
      [matTooltip]="fullText"
      [matTooltipDisabled]="!oft.isTruncated()"
    >
      {{ fullText }}
    </span>
  `,
  styles: [
    `
      .single-line {
        display: inline-block;
        max-width: 240px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    `
  ]
})
export class RowComponent {
  readonly fullText = 'Engineering · Platform · Observability · 2026 cohort'
}
```

The `MatTooltip` only fires when `oft.isTruncated()` is `true`. No tooltip on
rows whose text fits.

### With a plain `title` attribute (no third-party deps)

```html
<span
  ngxOverflowTooltip
  #oft="ngxOverflowTooltip"
  class="single-line"
  [title]="oft.isTruncated() ? fullText : ''"
>
  {{ fullText }}
</span>
```

### "Read more" toggle on multi-line content

```html
<p [ngxOverflowTooltip]="'multi'" #oft="ngxOverflowTooltip" class="clamp-3">
  {{ longDescription }}
</p>
@if (oft.isTruncated() || expanded()) {
<button type="button" (click)="expanded.set(!expanded())">
  {{ expanded() ? 'Show less' : 'Read more' }}
</button>
}
```

```css
.clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
```

### Reading the signal from a parent component

```typescript
@Component({
  imports: [OverflowTooltipDirective],
  template: `
    <span ngxOverflowTooltip (truncatedChange)="onTruncated($event)">
      {{ text }}
    </span>
  `
})
export class ParentComponent {
  onTruncated(value: boolean): void {
    // fires only when the flag flips
  }
}
```

Or grab the directive instance via `viewChild`:

```typescript
import { effect, viewChild } from '@angular/core'

readonly oft = viewChild.required(OverflowTooltipDirective)

constructor() {
  effect(() => {
    if (this.oft().isTruncated()) {
      // …
    }
  })
}
```

## API

### Inputs

| Input                | Type                            | Default  | Description                                                                                                                                                                |
| -------------------- | ------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ngxOverflowTooltip` | `'auto' \| 'single' \| 'multi'` | `'auto'` | The detection mode. Aliased onto the selector so you can pass it inline: `[ngxOverflowTooltip]="'single'"`. The bare attribute (`<span ngxOverflowTooltip>`) means `auto`. |

### Outputs

| Output            | Type      | Description                                                                               |
| ----------------- | --------- | ----------------------------------------------------------------------------------------- |
| `truncatedChange` | `boolean` | Emits **only when the truncation flag flips**, not on every observer fire. Stays in sync. |

### Public surface

| Member            | Type                          | Description                                                                                    |
| ----------------- | ----------------------------- | ---------------------------------------------------------------------------------------------- |
| `mode`            | `Signal<OverflowTooltipMode>` | The active mode signal — read-only from outside.                                               |
| `isTruncated`     | `Signal<boolean>`             | The truncation flag. Read from a template via the `exportAs` ref or from code via `viewChild`. |
| `truncatedChange` | `OutputEmitterRef<boolean>`   | Subscribable change output (see above).                                                        |

### `exportAs`

```html
<span ngxOverflowTooltip #oft="ngxOverflowTooltip"> {{ text }} </span>
```

`#oft` is a reference of type `OverflowTooltipDirective` that the rest of the
template can read.

## Detection modes

| Mode     | Compares                                                         | When to use                                                                         |
| -------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `auto`   | `scrollWidth > clientWidth` **or** `scrollHeight > clientHeight` | Default — covers single-line ellipsis and multi-line clamps in one binding.         |
| `single` | `scrollWidth > clientWidth`                                      | A single-line text node where vertical overflow would never happen anyway.          |
| `multi`  | `scrollHeight > clientHeight`                                    | A clamped paragraph (`-webkit-line-clamp`) where horizontal overflow is irrelevant. |

## How it measures

1. On `afterNextRender`, the directive attaches a `ResizeObserver` to the host
   element so layout changes (window resize, container reflow, font load)
   re-trigger a check.
2. It also attaches a `MutationObserver` with
   `{ childList, subtree, characterData }` so changes to the rendered text —
   including when the host's bound text expression changes — re-trigger a check
   too. The directive this lib was extracted from only reacted to resize, which
   missed the dynamic-content case.
3. Both observer callbacks fire **outside the Angular zone** — measurements
   don't tick the change-detector unless they have to. The callbacks coalesce
   into a single `requestAnimationFrame` so a burst of mutations runs one
   measurement.
4. The measurement compares `scrollWidth` vs `clientWidth` and / or
   `scrollHeight` vs `clientHeight` based on `mode()`. Only when the result
   actually flips does the signal `set` (and `truncatedChange` emit) — so
   downstream consumers don't get spammed by every observer fire. The initial
   measurement (right after `afterNextRender`) and the re-check that follows a
   `mode` input change run on the standard Angular schedule rather than
   out-of-zone, since they're driven by render lifecycle and signal effects.
5. On destroy, both observers disconnect and any pending rAF is cancelled.

## SSR / older browsers

The directive starts in `afterNextRender`, which Angular runs only in the
browser, so nothing is measured on the server and `isTruncated()` is `false`
there. In a browser without `ResizeObserver` it stays `false` too.

## License

MIT License — Copyright (c) 2026 Dino Klicek
