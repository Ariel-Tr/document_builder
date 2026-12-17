# Ticket 3: Designer

| | |
|---|---|
| Issue | [#3 Phase 3: Designer](https://github.com/Ariel-Tr/document_builder/issues/3) |
| Branch | `feature/ticket-3-designer` |
| Status | In review |

## Goal

Build `<doc-designer>`, where templates are designed.

## Scope

Copied from the issue. Items are ticked as they land.

- [x] Scaled page canvas with zoom (fit width, fit page, 50–200%) and multiple pages
- [x] Our own pointer engine: `MoveInteraction`, `ResizeInteraction`, `RotateInteraction`
- [x] Snap to grid (toggle), alignment guides, arrow-key nudge, Shift-click multi-select, z-order,
  duplicate, delete
- [x] Undo/redo wired to the command history (Ctrl+Z / Ctrl+Shift+Z)
- [x] Element palette and properties panel for every built-in element type
- [x] Watermarks: text or image, colour, opacity, rotation, size, centred or tiled, chosen pages
- [x] Field picker from the host schema and "Generate from data"
- [x] Filler-movable areas, required flags, tab order
- [x] Page import: images in v1, PDF when the host provides a `PageRasterizer`, with a visible note
  that imported text becomes an image
- [x] Saving through `TemplateStore`, version list and restore
- [x] Keyboard-operable designer

Acceptance criteria:

- A template with every element type can be designed, saved, reloaded and restored from an earlier
  version
- Undo/redo covers every designer action

## Decisions that apply

[Designer](../DESIGN.md#8-designer), [Document model](../DESIGN.md#6-document-model), [Element types](../DESIGN.md#7-element-types-v1)

## Key files

| File | What it is |
|---|---|
| `core/src/elements/model/tab-order.model.ts` | `TabOrder`: reading order and the filler's tab sequence |
| `core/src/elements/interfaces/property-condition.interface.ts` | `visibleWhen` conditions on property descriptors |
| `src/lib/config/interfaces/element-registration.interface.ts` | `IElementRegistration`: `{ definition, view }` for host element types |
| `src/lib/elements/directives/element-view.directive.ts` | `ElementViewDirective`: base class of every element view |
| `src/lib/elements/directives/element-box.directive.ts` | Places an element on its page from its box |
| `src/lib/elements/components/` | One view component per built-in element type |
| `src/lib/elements/services/element-catalog.service.ts` | Element registry, barcode encoders, serializer, views |
| `src/lib/assets/services/asset-url.service.ts` | Uploads and asset URLs through the host's asset store |
| `src/lib/shared/components/` | Icon button, number field, colour field, toggle, dialog, loading indicator |
| `src/lib/designer/components/designer/designer.component.ts` | `<doc-designer>`: services, shortcuts, panels, drawers |
| `src/lib/designer/components/designer-page/` | One page: element frames, watermarks, movable areas, guides, gestures |
| `src/lib/designer/components/designer-element/` | One element's frame, handles and on-page text editing |
| `src/lib/designer/components/element-properties/` | The selected element's properties, in sections |
| `src/lib/designer/components/property-field/` | One property row: picks the editor from the descriptor |
| `src/lib/designer/model/` | Geometry, snapping, pointer interactions, shortcuts, field layout |
| `src/lib/designer/services/template-editor.service.ts` | Open template, command history, save, versions, restore |
| `src/lib/designer/services/designer-actions.service.ts` | Every designer action, each one a command |
| `src/lib/designer/services/page-import.service.ts` | Image and PDF page import |
| `src/lib/designer/components/designer/designer.component.spec.ts` | Acceptance tests: design, save, reload, restore; undo for every action |
| `projects/demo/src/app/modules/designer/` | Demo Designer page with in-memory stores |

Library paths in this table are relative to `projects/document-builder/`.

## How to check it

```sh
nvm use
npm test          # 222 library tests, 4 demo tests
npm start         # demo on http://localhost:4200, then open Designer
```

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-17 | `b20090b` | Phase started: scope copied from the issue; ticket 2 marked done |
| 2026-12-17 | `67de628` | Answers to the 13 questions asked before building, recorded here and in `DESIGN.md` |
| 2026-12-17 | `8aa8d77` | Core: `visibleWhen` hides properties that don't apply; `BarcodeEncoder.drawing()` |
| 2026-12-17 | `db3e6d4` | Core: `TabOrder` (reading order and the filler's tab sequence) |
| 2026-12-17 | `814bfd5` | Designer icons, `secondary`, `ghost` and `icon` button styles, the six generic components |
| 2026-12-17 | `91f9552` | Element view components, `ElementCatalogService`, `AssetUrlService`, phase 3 config options |
| 2026-12-17 | `711ca24` | `<doc-designer>`, its services and model, English text, acceptance tests |
| 2026-12-17 | `0ec7ed5` | Demo Designer page with in-memory stores and a template picker |
| 2026-12-17 | `b406b20` | Imported pages keep their size; orientation hidden for custom sizes |
| 2026-12-17 | docs commit | Key files, scope ticked, open questions for review |

## Open questions

For review (2026-12-17). Each has a recommendation; "yes" keeps it as built.

1. **Tab order semantics.** The filler visits numbered elements first (lowest number first), then
   the rest in reading order (top to bottom, left to right). Only fillable elements are in the
   sequence. Keep?
2. **Designer uploads have no size cap.** `maxSizeKb` applies to the filler's uploads only. Keep?
3. **Barcode options tied to the built-in formats.** Error correction shows only for QR and
   **Show text** only for Code 128, so a host's own barcode format shows neither. Keep for v1?
4. **Movable area and element.** The designer doesn't keep the element inside its own movable area,
   so the two can be placed apart. Keep, or keep the element inside its area?
5. **Watermarks are picked from the settings panel**, not by clicking the page, so clicks reach the
   elements under them. Keep?
6. **Text border width starts at 0**, so choosing **Solid** shows no border until a width is set.
   Recommendation: when a border style is chosen and the width is 0, set it to 1 pt in the same
   undo step.
7. **Imported images of other proportions** become custom pages 210 mm wide, even wide ones (a
   2:1 image gives 210 × 105 mm). Recommendation: keep; A4 and Letter shapes in either orientation
   are already recognised.
8. **Click-added elements** land at their type's default spot, so several land on top of each other.
   Recommendation: offset each new one by 5 mm while its spot is taken.
9. **Number fields** are native `type="number"` inputs, so decimals follow the browser's language
   (for example `1,5`), not the plugin locale. Keep?
10. **Arrow-key nudges**: each press is its own undo step; holding the key is one. Keep?
11. **Currency fields** from **Generate from data** have no currency code, because the schema has
    none, so they show plain numbers until one is chosen. Recommendation: add an optional
    `currency` to `IFieldDefinition`.
12. **Public API**: the designer, `ElementViewDirective`, `ElementBoxDirective`,
    `ElementCatalogService`, `AssetUrlService` and `IElementRegistration` are exported. The generic
    components and built-in views stay internal. Keep?
13. **Demo template picker** doesn't sync to the URL. It picks the open template rather than
    filtering a list; the template list with search comes with the demo in ticket 6. Keep?

Not checked yet: PDF import. The demo has no `PageRasterizer` and `PageImportService` has no unit
test; image import was checked in the browser.

Answered before building (2026-12-17), all as recommended and recorded in `DESIGN.md`:

1. Each element type is drawn by its own Angular component, registered next to its core
   definition; hosts add types with `elements: [{ definition, view }]`; phase 5 prints with the
   same components.
2. Generic components: icon button, number field, colour field, toggle switch, dialog, loading
   indicator. Native `select`, `input` and `textarea`.
3. Layout: toolbar on top, Elements / Data fields panel on the left, pages in the middle,
   properties on the right; drawers below about 1000 px.
4. Elements and data fields are added by click (also keyboard) or by dragging onto a page.
5. `visibleWhen` on property descriptors hides properties that don't apply.
6. Position and size are shown in millimetres.
7. 5 mm grid, snap off; guides within 4 px; nudge 1 mm / 5 mm; Alt+arrows resize; the shortcut
   list in `DESIGN.md` §8; Shift snaps rotation to 15°.
8. Imported image pages are 210 mm wide, or A4/Letter when within 2%; PDF pages use the
   rasterizer's size.
9. Generate from data adds label and value pairs for fields not yet on the template, below the
   lowest element, adding pages up to the limit; one undo step.
10. Movable areas are edited on the page with their own handles; **Show tab order** shows the order.
11. Phase 3 config options; error without a template store; image features off without an asset
    store; `hasUnsavedChanges` signal.
12. No helper files in the Angular code either.
13. The demo gets a Designer page with in-memory stores.
