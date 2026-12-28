# Changelog

All notable changes to `ngx-phone-form-field` are documented here. This project
adheres to [Semantic Versioning](https://semver.org/). Starting with `1.0.0`,
entries are generated automatically by
[release-please](https://github.com/googleapis/release-please) from
[Conventional Commits](https://www.conventionalcommits.org/).

## [1.2.1](https://github.com/dineeek/ngx-libs-workspace/compare/ngx-phone-form-field@1.2.0...ngx-phone-form-field@1.2.1) (2026-12-28)


### Bug Fixes

* add library folder to repository field ([9c1e92e](https://github.com/dineeek/ngx-libs-workspace/commit/9c1e92e1228e583531a1970c6faa72064c49a154))
* **ngx-phone-form-field:** declare platform-browser peer dependency ([fd2f2d1](https://github.com/dineeek/ngx-libs-workspace/commit/fd2f2d158639c35875908d5e70949a00c184034e))
* **ngx-phone-form-field:** take styling properties from parent elements ([d32092b](https://github.com/dineeek/ngx-libs-workspace/commit/d32092bb339291eee099c1cbfa35550bbf67dfb2))

## [1.2.0](https://github.com/dineeek/ngx-libs-workspace/compare/ngx-phone-form-field@1.1.0...ngx-phone-form-field@1.2.0) (2026-12-17)


### Features

* support angular 22 in all libraries ([925a318](https://github.com/dineeek/ngx-libs-workspace/commit/925a318f1c16a185473b0c6577b37054f071d055))


### Bug Fixes

* sync the form field state on reset ([f189754](https://github.com/dineeek/ngx-libs-workspace/commit/f1897544317ce2d5669fcdbf059b24cdea167be6))

## [1.1.0](https://github.com/dineeek/ngx-libs-workspace/compare/ngx-phone-form-field@1.0.0...ngx-phone-form-field@1.1.0) (2026-04-25)

Quality-pass on top of the 1.0.0 release. See PR
[#47](https://github.com/dineeek/ngx-libs-workspace/pull/47) for the full diff.

### Bug fixes

- Country picker scroll now follows the actually-active option during keyboard
  navigation, instead of always targeting the first row in the list.
- External writes that `libphonenumber-js` cannot parse (e.g. `+1abc`) no longer
  blank the input — the national-number side strips the leading dial code as a
  fallback so the UI stays in sync with the model.

### Documentation

- New "Country codes & line types" section: `CountryCode` / `NumberType` are
  re-exported from `libphonenumber-js/max`, with a table mapping each type to
  the inputs and validators that consume it.
- `phoneCountryIn` JSDoc + README now disclose that unparseable input also fails
  as `disallowedCountry`, and how to compose with `phoneValid()` to route
  unparseable through `invalidPhone` instead.
- Replaced the inaccurate "always a valid E.164" emission claim with the
  accurate three-state contract: `null` / valid E.164 / partial
  `+<dialcode><digits>` during typing.
- Added `CHANGELOG.md` (this file) so the README's changelog link resolves.

## [1.0.0] - 2026-04-25

First release from the
[ngx-libs-workspace](https://github.com/dineeek/ngx-libs-workspace) monorepo. A
Signal-Forms-native phone form field built on `libphonenumber-js/max`.

### Added

- `PhoneFormFieldComponent` — composite international phone field with country
  picker + national-number input, exposed as a single E.164 string value.
- AsYouType formatting via `libphonenumber-js/max` (full metadata,
  line-type-aware).
- Country auto-detect from `navigator.language`, overridable per field with
  `initialCountry`.
- `[countries]` input to restrict the picker to a subset of ISO 3166-1 alpha-2
  codes; the same alphabet powers
  [`phoneCountryIn`](./README.md#phonecountryinpath-countries).
- Built-in search-by-name / dial-code popover with full keyboard navigation and
  SVG flags via `country-flag-icons`. No Angular Material, no CDK.
- Validator helpers: `phoneValid`, `phonePossible`, `phoneCountryIn`,
  `phoneTypeIn`.
- `CountryCode` and `NumberType` re-exported from the package entry so consumers
  don't need a direct `libphonenumber-js` dependency.
- Custom outlined field styling reskinnable via CSS custom properties
  (`--ngx-pff-*`) — no `::ng-deep`, no global CSS leaks.
- Standalone component, OnPush, signal-based inputs end-to-end,
  `sideEffects: false`.

### Notes

- `@angular/forms/signals` is `@experimental 21.0.0`. Consumers of
  `ngx-phone-form-field@1.x` adopt the same experimental surface.
- Peer dependencies: Angular `>=21.0.0 <22.0.0`.
