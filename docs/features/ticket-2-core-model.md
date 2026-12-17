# Ticket 2: Core model

| | |
|---|---|
| Issue | [#2 Phase 2: Core model](https://github.com/Ariel-Tr/document_builder/issues/2) |
| Branch | `feature/ticket-2-core-model` ([PR #9](https://github.com/Ariel-Tr/document_builder/pull/9), merged) |
| Status | Done |

## Goal

Build the framework-free core model in `document-builder/core`.

## Scope

- [x] Abstract `DocumentElement` base class (position, size, rotation, z-order, colour, opacity, label, required, filler-movable)
- [x] `ElementRegistry` used by built-in and host-defined element types
- [x] Element model classes: text, bound field, date, image, rectangle, ellipse, line, barcode (QR and Code 128), signature, watermark
- [x] Template model: pages (A4, Letter, custom; portrait/landscape), percentage positions, page limit
- [x] Template versions (immutable revisions) and `schemaVersion` with migration classes
- [x] Data schema field definitions (text, number, currency, date, boolean, image URL)
- [x] Binding resolver: dot paths and `{{tokens}}` in text
- [x] Command objects and undo/redo history
- [x] `BarcodeEncoder` base class with our own `QrEncoder` and `Code128Encoder`, rendered as SVG
- [x] Host interfaces: `ITemplateStore`, `IAssetStore`, `IDocumentStore`, `IPdfRenderer`, `IPageRasterizer`, `IDeviceConfirmationProvider`
- [x] `FilledDocument` model (draft / completed, pinned template version)

Acceptance: no Angular imports in `core`; unit tests cover the registry, binding, commands,
migrations and both barcode encoders, checked against published reference values and
decoder-verified outputs.

## Decisions that apply

[Host integration](../DESIGN.md#5-host-integration), [Document model](../DESIGN.md#6-document-model),
[Element types](../DESIGN.md#7-element-types-v1), [Storage and versions](../DESIGN.md#11-storage-and-versions)

## How the core fits together

Every path below is under `projects/document-builder/core/src/`. Each area folder has `interfaces/`,
`types/`, `model/` and `data/` folders.

| Area | What it holds |
|---|---|
| `shared/` | `Box` (percent of the page), `JsonReader`, ID generators, JSON types |
| `binding/` | `DataPath`, `BindingResolver` (`{{path}}` tokens), `ValueFormatter`, `DatePattern`, `DateValue` |
| `schema/` | `DataSchema` and `IFieldDefinition`: the host's fields, with example data |
| `elements/` | `DocumentElement`, `PropertySchema`, the 10 built-in element classes, their definitions, `ElementRegistry` |
| `template/` | `DocumentPage`, `DocumentTemplate`, `TemplateSerializer`, `TemplateRepository` |
| `migrations/` | `TemplateMigration`, `MigrationRunner`, `TEMPLATE_MIGRATIONS` (empty at schema version 1) |
| `commands/` | `Command`, `CommandHistory` and the element, page, watermark and template commands |
| `barcodes/` | `BarcodeEncoder`, `QrEncoder`, `Code128Encoder`, `BarcodeSvgRenderer`, `BarcodeEncoderRegistry` |
| `document/` | `FilledDocument`, `DocumentRepository` (resume drafts) and their errors |
| `host/` | The interfaces the host implements, `MemoryTemplateStore` and `MemoryDocumentStore` |

To add an element type: extend `DocumentElement` (or `TextualElement` / `ShapeElement`), describe
its props in a `PropertySchema`, wrap both in an `ElementDefinition` and `register()` it. The
element registry spec has a host-defined `stamp` type as a worked example.

## Key files

| File | What it is |
|---|---|
| `core/src/public-api.ts` | Core entry point |
| `core/src/elements/model/document-element.model.ts` | Base element: common state, props, undo-friendly updates |
| `core/src/elements/model/property-schema.model.ts` | Defaults and repair of element props |
| `core/src/elements/model/element-registry.model.ts` | Element types by name |
| `core/src/elements/data/*-element-definition.data.ts` | Built-in types and their defaults |
| `core/src/template/model/document-template.model.ts` | Pages, watermarks, page limit, unique IDs |
| `core/src/template/model/template-serializer.model.ts` | JSON in and out, through migrations |
| `core/src/template/model/template-repository.model.ts` | Save, load and restore versions |
| `core/src/commands/model/command-history.model.ts` | Undo, redo, gesture merging |
| `core/src/barcodes/model/qr-symbol.model.ts` | QR module placement, masks, format and version bits |
| `core/src/barcodes/model/code128-encoder.model.ts` | Code 128 with code sets B and C |
| `core/src/document/model/filled-document.model.ts` | Filler inputs, problems, completion |
| `core/src/document/model/document-repository.model.ts` | Save, load, list and discard drafts |
| `src/lib/i18n/translations/en.json` | Labels for element types, properties, commands, barcodes |
| `tools/barcode-check/` | Decoder check with Chrome's `BarcodeDetector` |

Library paths in this table are relative to `projects/document-builder/`.

## How to check it

```sh
nvm use
npm test                # 154 library tests, 4 demo tests
npm run build           # library, then demo
npm run check:barcodes  # after a build: decodes 81 barcodes with Chrome's BarcodeDetector
```

`check:barcodes` needs Chrome (set `CHROME_PATH` if it isn't in the default macOS location).
It covers every QR version from 1 to 40, all 8 masks, all 4 error correction levels, UTF-8 text,
every Code 128 value in code sets B and C, and the switches between them.

## Notes for later phases

- Select props (`fontWeight`, `fit`, `layout`, …) need translated option labels; phase 3 adds the
  keys with the properties panel.
- `CommandHistory.seal()` must be called on pointer-up, so a drag merges into one undo step.
- The filler calls `FilledDocument.problems()` to enable Complete, and `recordConfirmation()` after
  a signature when the device check ran.
- Phase 4 resumes drafts through `DocumentRepository` (`[documentId]`) or
  `FilledDocument.fromData()` (`[document]`).

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-16 | `5dd0175` | Shared value types (`Box`, `JsonReader`, ID generators) and data binding (`DataPath`, `BindingResolver`, `ValueFormatter`, `DatePattern`) |
| 2026-12-16 | `9098b36` | Element model: `DocumentElement`, `PropertySchema`, 10 built-in types, `ElementRegistry`; `DataSchema` |
| 2026-12-16 | `14f14a6` | Templates, pages, serializer, migrations, repository, host interfaces, `MemoryTemplateStore` |
| 2026-12-16 | `6377d72` | Commands and `CommandHistory` with gesture merging |
| 2026-12-16 | `1f6f14b` | `QrEncoder`, `Code128Encoder`, `BarcodeSvgRenderer`; `tools/barcode-check` and `npm run check:barcodes` |
| 2026-12-16 | `5d0cf9e` | `FilledDocument` |
| 2026-12-16 | `e2ba4f2` | Core public API; English labels and a test that every core label exists |
| 2026-12-16 | `76970c0` | This file, features index, phase 2 refinements in `DESIGN.md` |
| 2026-12-16 | `d68b9a7` | Review answers recorded here and in `DESIGN.md` |
| 2026-12-16 | `b0fb43c` | Review: `IDocumentStore`, `DocumentRepository` and `MemoryDocumentStore`, so drafts can be resumed |
| 2026-12-16 | `5eeffc1` | Document store recorded in `DESIGN.md`, here and in the ticket 4 file |
| 2026-12-16 | `4f5553c` | Draft saving (automatic and **Save draft**) recorded for phase 4 |
| 2026-12-16 | `baaa16a` | Draft items added to issue #4's checklist; ticket 4 file updated |
| 2026-12-17 | merge `02d0a0f` | PR #9 merged into `develop` |

## Open questions

None. Review answers (2026-12-16), all confirmed as built:

1. QR and Code 128 are one element type, `barcode`, with a `format` prop.
2. `color` is the foreground; fills and backgrounds are separate props.
3. Z-order is the order of a page's element list; no z-index field.
4. Watermarks belong to the template, with a page scope and an above/below layer (default above).
5. Unknown element types in a stored template stop the load with an error.
6. Code 128 takes printable ASCII only; QR uses one mode for the whole text, with no ECI header.
7. Drafts can be resumed: `IDocumentStore` and `DocumentRepository` added in this phase; the
   filler's `[documentId]` and `[document]` inputs come in phase 4.
8. No helper files in the core; shared logic stays in class methods.
9. Defaults as built (text 11 pt sans; watermark 72 pt bold, 315°, 12%; barcode QR level M on
   white; uploads up to 5 MB; signature confirmation Preferred).
10. Image URLs from data must be `http(s):`, `blob:` or `data:image/…`.
11. `IAssetStore.read()` stays, for inlining assets into the print HTML.
12. `MemoryTemplateStore` stays public.
