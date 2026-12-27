<div align="center">

# ngx-libs-workspace

**Small Angular libraries for things many apps need: form fields, a session
timeout, live time texts, and a directive that knows when text is cut off. No
Angular Material, no CDK.**

[![ci](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml/badge.svg)](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/ci.yml)
[![deploy playground](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/deploy-playground.yml/badge.svg)](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/deploy-playground.yml)
[![CodeQL](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/codeql.yml/badge.svg)](https://github.com/dineeek/ngx-libs-workspace/actions/workflows/codeql.yml)
[![Coverage Status](https://coveralls.io/repos/github/dineeek/ngx-libs-workspace/badge.svg?branch=main)](https://coveralls.io/github/dineeek/ngx-libs-workspace?branch=main)

[**Live playground** ↗](https://dineeek.github.io/ngx-libs-workspace) ·
[Releases](https://github.com/dineeek/ngx-libs-workspace/releases) ·
[Issues](https://github.com/dineeek/ngx-libs-workspace/issues)

</div>

---

## The libraries

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="./libs/ngx-session-timeout"><img src="./libs/ngx-session-timeout/screenshots/01-warning.png" width="100%" alt="ngx-session-timeout" /></a>
      <br /><b><a href="./libs/ngx-session-timeout">ngx-session-timeout</a></b>
      <a href="https://www.npmjs.com/package/ngx-session-timeout"><img src="https://img.shields.io/npm/v/ngx-session-timeout.svg?style=flat-square&label=npm" alt="npm version" /></a>
      <br />Warns with a countdown and signs out in all tabs at once. Keeps the server session alive while somebody works.
      <br /><sub>Angular 21 and 22 · <a href="https://dineeek.github.io/ngx-libs-workspace/ngx-session-timeout">Live demo</a> · <a href="./libs/ngx-session-timeout#readme">Documentation</a></sub>
    </td>
    <td width="50%" valign="top">
      <a href="./libs/ngx-time-ago-pipes"><img src="./libs/ngx-time-ago-pipes/screenshots/01-feed.png" width="100%" alt="ngx-time-ago-pipes" /></a>
      <br /><b><a href="./libs/ngx-time-ago-pipes">ngx-time-ago-pipes</a></b>
      <a href="https://www.npmjs.com/package/ngx-time-ago-pipes"><img src="https://img.shields.io/npm/v/ngx-time-ago-pipes.svg?style=flat-square&label=npm" alt="npm version" /></a>
      <br />"5 minutes ago" and countdowns that update themselves, plus durations and date ranges, in every language of the browser.
      <br /><sub>Angular 16 and later · <a href="https://dineeek.github.io/ngx-libs-workspace/ngx-time-ago-pipes">Live demo</a> · <a href="./libs/ngx-time-ago-pipes#readme">Documentation</a></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./libs/ngx-phone-form-field"><img src="./libs/ngx-phone-form-field/screenshots/02-filled.png" width="100%" alt="ngx-phone-form-field" /></a>
      <br /><b><a href="./libs/ngx-phone-form-field">ngx-phone-form-field</a></b>
      <a href="https://www.npmjs.com/package/ngx-phone-form-field"><img src="https://img.shields.io/npm/v/ngx-phone-form-field.svg?style=flat-square&label=npm" alt="npm version" /></a>
      <br />Country picker with flags, formatting while typing, and one E.164 string as the value.
      <br /><sub>Angular 21 and 22 · <a href="https://dineeek.github.io/ngx-libs-workspace/ngx-phone-form-field">Live demo</a> · <a href="./libs/ngx-phone-form-field#readme">Documentation</a></sub>
    </td>
    <td width="50%" valign="top">
      <a href="./libs/ngx-chips-field"><img src="./libs/ngx-chips-field/screenshots/02-filled.png" width="100%" alt="ngx-chips-field" /></a>
      <br /><b><a href="./libs/ngx-chips-field">ngx-chips-field</a></b>
      <a href="https://www.npmjs.com/package/ngx-chips-field"><img src="https://img.shields.io/npm/v/ngx-chips-field.svg?style=flat-square&label=npm" alt="npm version" /></a>
      <br />Tags input. Enter, comma or a pasted list adds chips. For Signal Forms, Reactive Forms and <code>ngModel</code>.
      <br /><sub>Angular 22, from 22.3 on · <a href="https://dineeek.github.io/ngx-libs-workspace/ngx-chips-field">Live demo</a> · <a href="./libs/ngx-chips-field#readme">Documentation</a></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./libs/ngx-pass-code"><img src="./libs/ngx-pass-code/screenshots/02-text-filled.png" width="100%" alt="ngx-pass-code" /></a>
      <br /><b><a href="./libs/ngx-pass-code">ngx-pass-code</a></b>
      <a href="https://www.npmjs.com/package/ngx-pass-code"><img src="https://img.shields.io/npm/v/ngx-pass-code.svg?style=flat-square&label=npm" alt="npm version" /></a>
      <br />One-time code and PIN input. One box per character, a pasted code fills all boxes.
      <br /><sub>Angular 21 and 22 · <a href="https://dineeek.github.io/ngx-libs-workspace/ngx-pass-code">Live demo</a> · <a href="./libs/ngx-pass-code#readme">Documentation</a></sub>
    </td>
    <td width="50%" valign="top">
      <a href="./libs/ngx-numeric-range-form-field"><img src="./libs/ngx-numeric-range-form-field/screenshots/02-filled.png" width="100%" alt="ngx-numeric-range-form-field" /></a>
      <br /><b><a href="./libs/ngx-numeric-range-form-field">ngx-numeric-range-form-field</a></b>
      <a href="https://www.npmjs.com/package/ngx-numeric-range-form-field"><img src="https://img.shields.io/npm/v/ngx-numeric-range-form-field.svg?style=flat-square&label=npm" alt="npm version" /></a>
      <br />Minimum and maximum as one form field, with validators for order, limits and width.
      <br /><sub>Angular 21 and 22 · <a href="https://dineeek.github.io/ngx-libs-workspace/ngx-numeric-range-form-field">Live demo</a> · <a href="./libs/ngx-numeric-range-form-field#readme">Documentation</a></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./libs/ngx-time-range-form-field"><img src="./libs/ngx-time-range-form-field/screenshots/02-filled.png" width="100%" alt="ngx-time-range-form-field" /></a>
      <br /><b><a href="./libs/ngx-time-range-form-field">ngx-time-range-form-field</a></b>
      <a href="https://www.npmjs.com/package/ngx-time-range-form-field"><img src="https://img.shields.io/npm/v/ngx-time-range-form-field.svg?style=flat-square&label=npm" alt="npm version" /></a>
      <br />Start and end time as one form field. Plain <code>HH:mm</code> text, no date library.
      <br /><sub>Angular 21 and 22 · <a href="https://dineeek.github.io/ngx-libs-workspace/ngx-time-range-form-field">Live demo</a> · <a href="./libs/ngx-time-range-form-field#readme">Documentation</a></sub>
    </td>
    <td width="50%" valign="top">
      <a href="./libs/ngx-overflow-tooltip"><img src="./libs/ngx-overflow-tooltip/screenshots/02-multi-line.png" width="100%" alt="ngx-overflow-tooltip" /></a>
      <br /><b><a href="./libs/ngx-overflow-tooltip">ngx-overflow-tooltip</a></b>
      <a href="https://www.npmjs.com/package/ngx-overflow-tooltip"><img src="https://img.shields.io/npm/v/ngx-overflow-tooltip.svg?style=flat-square&label=npm" alt="npm version" /></a>
      <br />A signal that says when text is cut off, for any tooltip or a "Read more" button.
      <br /><sub>Angular 21 and 22 · <a href="https://dineeek.github.io/ngx-libs-workspace/ngx-overflow-tooltip">Live demo</a> · <a href="./libs/ngx-overflow-tooltip#readme">Documentation</a></sub>
    </td>
  </tr>
</table>

---

## What they have in common

- You import only what you use. There is no module to register, and nothing
  depends on Angular Material or the CDK.
- The form fields connect to Signal Forms with `[formField]`. Your `form()`
  schema decides what is disabled or invalid, and in all fields except
  `ngx-pass-code` also what is required or read-only.
- Colors, sizes and fonts of the form fields are CSS custom properties. Set them
  on any parent, no `::ng-deep` needed.
- All libraries work with `OnPush` components and without zone.js.
- Unused code stays out of your bundle. Versions published from GitHub Actions
  have npm provenance.

> On Angular 21, `@angular/forms/signals` is still marked `@experimental`. It is
> public API from Angular 22.

---

## Workspace layout

```
ngx-libs-workspace/
├─ apps/
│  ├─ playground/          # demo app deployed to GitHub Pages
│  └─ playground-e2e/      # Playwright end-to-end tests
└─ libs/
   ├─ ngx-pass-code/                    # publishable
   ├─ ngx-numeric-range-form-field/     # publishable
   ├─ ngx-phone-form-field/             # publishable
   ├─ ngx-time-range-form-field/        # publishable
   ├─ ngx-overflow-tooltip/             # publishable
   ├─ ngx-chips-field/                  # publishable
   ├─ ngx-session-timeout/              # publishable
   └─ ngx-time-ago-pipes/               # publishable
```

---

## Quick start

```shell
corepack enable
pnpm install --frozen-lockfile
pnpm nx serve playground   # → http://localhost:4200
```

The playground live-reloads on source changes and consumes all the libraries
directly from `libs/` — no rebuild needed.

> Requires Node.js `>=22.12` (see [`.nvmrc`](.nvmrc)) and pnpm `>=10` (pinned in
> `package.json`).

---

## Daily commands

All commands run from the repo root via pnpm. Every command is Nx-cached —
re-runs return instantly when nothing changed.

<details>
<summary><b>Lint</b></summary>

```shell
pnpm nx lint ngx-pass-code
pnpm nx lint ngx-numeric-range-form-field
pnpm nx lint ngx-phone-form-field
pnpm nx lint ngx-time-range-form-field
pnpm nx lint ngx-overflow-tooltip
pnpm nx lint ngx-chips-field
pnpm nx lint ngx-session-timeout
pnpm nx lint ngx-time-ago-pipes
pnpm nx run-many -t lint            # everything
pnpm nx affected -t lint            # only what changed vs. main
```

</details>

<details>
<summary><b>Test</b></summary>

```shell
pnpm nx test ngx-pass-code
pnpm nx test ngx-numeric-range-form-field
pnpm nx test ngx-phone-form-field
pnpm nx test ngx-time-range-form-field
pnpm nx test ngx-overflow-tooltip
pnpm nx test ngx-chips-field
pnpm nx test ngx-session-timeout
pnpm nx test ngx-time-ago-pipes
pnpm nx run-many -t test            # everything
pnpm nx affected -t test            # only what changed vs. main
```

Coverage for the publishable libraries:

```shell
pnpm ngx-pass-code:test:ci
pnpm ngx-numeric-range-form-field:test:ci
pnpm ngx-phone-form-field:test:ci
pnpm ngx-time-range-form-field:test:ci
pnpm ngx-overflow-tooltip:test:ci
pnpm ngx-chips-field:test:ci
pnpm ngx-session-timeout:test:ci
pnpm ngx-time-ago-pipes:test:ci
```

</details>

<details>
<summary><b>End-to-end</b></summary>

```shell
pnpm exec playwright install chromium   # once per Playwright version
pnpm nx e2e playground-e2e              # starts the playground on port 4300
```

</details>

<details>
<summary><b>Build</b></summary>

```shell
pnpm nx build ngx-pass-code                   # → dist/libs/ngx-pass-code
pnpm nx build ngx-numeric-range-form-field    # → dist/libs/ngx-numeric-range-form-field
pnpm nx build ngx-phone-form-field            # → dist/libs/ngx-phone-form-field
pnpm nx build ngx-time-range-form-field       # → dist/libs/ngx-time-range-form-field
pnpm nx build ngx-overflow-tooltip            # → dist/libs/ngx-overflow-tooltip
pnpm nx build ngx-chips-field                 # → dist/libs/ngx-chips-field
pnpm nx build ngx-session-timeout             # → dist/libs/ngx-session-timeout
pnpm nx build ngx-time-ago-pipes              # → dist/libs/ngx-time-ago-pipes
pnpm nx build playground                      # → dist/apps/playground
pnpm nx run-many -t build                     # everything
```

</details>

<details>
<summary><b>Library publish dry-run</b></summary>

```shell
pnpm ngx-pass-code:publish:dry-run
pnpm ngx-numeric-range-form-field:publish:dry-run
pnpm ngx-phone-form-field:publish:dry-run
pnpm ngx-time-range-form-field:publish:dry-run
pnpm ngx-overflow-tooltip:publish:dry-run
pnpm ngx-chips-field:publish:dry-run
pnpm ngx-session-timeout:publish:dry-run
pnpm ngx-time-ago-pipes:publish:dry-run
```

</details>

<details>
<summary><b>Workspace graph</b></summary>

```shell
pnpm nx graph
```

</details>

---

## Releasing libraries

Publishing is fully automated for every library in this workspace:

1. Commit to `main` using
   [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`,
   `fix:`, `feat!:`, …). Affected files determine which library gets a release
   PR.
2. [`release-please`](./.github/workflows/release-please.yml) opens/updates a
   release PR per library, bumping `libs/<lib>/package.json` and `CHANGELOG.md`.
3. Merging the release PR creates a GitHub Release + tag of the form
   `<lib-name>@x.y.z` (e.g. `ngx-pass-code@2.0.1`,
   `ngx-phone-form-field@1.0.0`).
4. The tag triggers the matching publish workflow:
   - [`publish-ngx-pass-code.yml`](./.github/workflows/publish-ngx-pass-code.yml)
   - [`publish-ngx-numeric-range-form-field.yml`](./.github/workflows/publish-ngx-numeric-range-form-field.yml)
   - [`publish-ngx-phone-form-field.yml`](./.github/workflows/publish-ngx-phone-form-field.yml)
   - [`publish-ngx-time-range-form-field.yml`](./.github/workflows/publish-ngx-time-range-form-field.yml)
   - [`publish-ngx-overflow-tooltip.yml`](./.github/workflows/publish-ngx-overflow-tooltip.yml)
   - [`publish-ngx-chips-field.yml`](./.github/workflows/publish-ngx-chips-field.yml)
   - [`publish-ngx-session-timeout.yml`](./.github/workflows/publish-ngx-session-timeout.yml)
   - [`publish-ngx-time-ago-pipes.yml`](./.github/workflows/publish-ngx-time-ago-pipes.yml)

   Each runs `nx build <lib> --configuration=production` and
   `npm publish --provenance --access public` through npm
   [trusted publishing](https://docs.npmjs.com/trusted-publishers).

After every publish, open the page of the library on npmjs.com and check that
the README, its pictures and the changelog link work.

The first version of a new library is published by hand, without provenance:

1. Set `repository.directory` to `libs/<lib>` in `libs/<lib>/package.json`.
   Without it, pictures and links with a relative path are broken on npm. Build
   the library with `pnpm nx build <lib>` and run
   `npm publish ./dist/libs/<lib> --access public`. npm shows the version
   `0.0.0-stage` for a few minutes before yours is live.
2. Create the GitHub Release `<lib>@1.0.0` on the last commit that changed
   `libs/<lib>`. `release-please` lists only the changes after that commit. If
   the publish workflow starts here, it fails, because the version is already on
   npm.
3. Close the release PR that `release-please` opened before that. It repeats the
   changes of 1.0.0.
4. Before you merge the next release PR, sign in with `npm login` and allow the
   workflow to publish. This permission expires when no publish succeeds within
   2 days. In that case, delete it in the package settings on npmjs.com and run
   the command again.

   ```shell
   npx -y npm@11.21.3 trust github <lib> --repo dineeek/ngx-libs-workspace --file publish-<lib>.yml --allow-publish
   ```

Consumer-facing docs live in each lib's README — see the table at the top.

---

## Contributing

1. Create a feature branch off `main`.
2. Commit with Conventional Commit messages — a `commit-msg` husky hook runs
   [commitlint](https://commitlint.js.org) to enforce this.
3. Pre-commit runs Prettier on staged files and `nx affected -t lint` on the
   affected projects.
4. Open a PR; CI (`ci.yml`) runs `lint`, `test`, `build` and `e2e` in parallel
   via `nx affected` and publishes coverage to Coveralls.

---

## License

MIT © Dino Klicek · See [LICENCE](./LICENCE).
