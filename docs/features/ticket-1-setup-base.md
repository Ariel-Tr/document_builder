# Ticket 1: Setup base

| | |
|---|---|
| Issue | [#1 Phase 1: Setup base](https://github.com/Ariel-Tr/document_builder/issues/1) |
| Branches | `feature/ticket-1-setup-base` ([PR #7](https://github.com/Ariel-Tr/document_builder/pull/7), merged), `styling/ticket-1-tab-indentation` ([PR #8](https://github.com/Ariel-Tr/document_builder/pull/8), merged) |
| Status | Done |

## Goal

Create the Angular 22 workspace and the foundations every later phase builds on.

## Scope

- [x] Node 24 LTS pinned in `.nvmrc`
- [x] Angular 22 workspace: `projects/document-builder` (library, prefix `doc`) and `projects/demo`
- [x] `document-builder/core` entry point with no Angular imports
- [x] Theme: `--doc-*` tokens with `light-dark()`, light/dark/system, mixins in `styles/`
- [x] Fonts bundled locally (Inter, Source Serif 4, JetBrains Mono)
- [x] Icons: `custom-icons.ts` with `@ng-icons/core`
- [x] Translation foundation: `TranslationService`, English JSON, host languages and overrides, `Intl`, text direction
- [x] `provideDocumentBuilder()` with `theme`, `locale`, `translations`
- [x] Demo shell with theme switcher and foundations preview page
- [x] Vitest for library and demo
- [x] `docs/DESIGN.md`, `docs/features/`, repo `CLAUDE.md`

## Decisions that apply

- [Stack and environment](../DESIGN.md#2-stack-and-environment)
- [Repository structure and packaging](../DESIGN.md#3-repository-structure-and-packaging)
- [Theme](../DESIGN.md#13-theme)
- [Internationalisation](../DESIGN.md#14-internationalisation)
- [Coding rules](../DESIGN.md#15-coding-rules)
- [Dependencies](../DESIGN.md#16-dependencies)

## Key files

| File | What it is |
|---|---|
| `projects/document-builder/package.json` | Package exports: `.`, `./core`, `./styles/*` |
| `projects/document-builder/core/src/public-api.ts` | Core entry point (no Angular) |
| `projects/document-builder/core/src/data/document-schema-version.data.ts` | `DOCUMENT_SCHEMA_VERSION` |
| `projects/document-builder/src/public-api.ts` | Plugin entry point |
| `src/lib/config/provide-document-builder.ts` | `provideDocumentBuilder()` |
| `src/lib/config/interfaces/document-builder-config.interface.ts` | `IDocumentBuilderConfig` |
| `src/lib/theme/services/theme.service.ts` | `ThemeService` (`mode`, `setMode`) |
| `src/lib/i18n/services/translation.service.ts` | `TranslationService` (`translate`, `setLocale`, `format*`, `direction`) |
| `src/lib/i18n/translations/en.json` | Built-in English text |
| `src/lib/i18n/pipes/translate.pipe.ts` | `docTranslate` pipe |
| `src/lib/shared/directives/doc-root.directive.ts` | `DocRootDirective`: `.doc-root`, theme, `dir`, `lang` |
| `src/lib/shared/icons/custom-icons.ts` | Icon registry |
| `projects/document-builder/styles/document-builder.scss` | Main stylesheet (scoped to `.doc-root`) |
| `projects/document-builder/styles/*.mixins.scss` | Theme, typography, control, focus, layout mixins |
| `projects/document-builder/styles/fonts.scss` | Bundled font faces |
| `projects/demo/src/app/app.component.ts` | Demo shell and theme switcher |
| `projects/demo/src/app/modules/foundations/` | Foundations preview page |

Library paths in this table are relative to `projects/document-builder/`.

## How to check it

```sh
nvm use
npm install
npm test          # 19 library tests, 4 demo tests
npm run build     # library, then demo
npm start         # demo on http://localhost:4200
```

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-14 | `6d675bb` | Angular 22 workspace on Node 24: library, demo, Vitest, `.nvmrc` |
| 2026-12-14 | `e7d1d77` | `document-builder/core` entry point with `DOCUMENT_SCHEMA_VERSION` |
| 2026-12-14 | `72faa77` | Config, theme, translations, icons, main stylesheet, mixins, fonts |
| 2026-12-14 | `5c42197` | Demo shell with theme switcher and foundations preview |
| 2026-12-14 | `5b83e19` | `docs/DESIGN.md`, feature context files, repo `CLAUDE.md`, READMEs |
| 2026-12-16 | merge `4d5bdf3` | PR #7 merged into `develop` |
| 2026-12-16 | `4423ddf` | Review: formatting switched to tabs (4 wide); `.prettierignore`; every source file reformatted |
| 2026-12-16 | docs commit | Review answers recorded here and in `DESIGN.md`; references to other projects removed |
| 2026-12-16 | merge `fa34290` | PR #8 merged into `develop` |

## Open questions

None. Review answers (2026-12-16):

1. File naming: 2016 Angular style (`app.component.ts`, `AppComponent`). Confirmed.
2. Formatting: tabs, not 2 spaces. Changed in `4423ddf`.
3. `custom-icons.ts` keeps every icon in one file, an exception to one-declaration-per-file. Confirmed.
4. The `public-api.ts` entry points are the only re-export files. Confirmed.
5. Flat translation keys (`common.loading`). Confirmed.
