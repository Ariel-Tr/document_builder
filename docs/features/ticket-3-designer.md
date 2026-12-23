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
| `src/lib/assets/services/upload-policy.service.ts` | The host's upload size limit, file checks and refusal messages |
| `src/lib/assets/model/file-verifier.model.ts` | Checks a file's type, extension, content and size |
| `src/lib/config/interfaces/upload-config.interface.ts` | `uploads: { maxSizeMb }` in `provideDocumentBuilder()` |
| `src/lib/shared/components/` | Icon button, number field, colour field, toggle, dialog, loading indicator |
| `src/lib/designer/components/designer/designer.component.ts` | `<doc-designer>`: services, shortcuts, panels, drawers |
| `src/lib/designer/components/designer-page/` | One page: element frames, watermarks, movable areas, guides, gestures |
| `src/lib/designer/components/designer-element/` | One element's frame, handles and on-page text editing |
| `src/lib/designer/components/element-properties/` | The selected element's properties, in sections |
| `src/lib/designer/components/property-field/` | One property row: picks the editor from the descriptor |
| `src/lib/designer/components/designer-drag-preview/` | The element under the pointer while it is dragged from the palette |
| `src/lib/designer/services/palette-drag.service.ts` | Palette drags: document-wide listeners, drop, Escape and cancel |
| `src/lib/designer/model/element-spot.model.ts` | `ElementSpot`: where a dropped or clicked element goes |
| `src/lib/designer/model/` | Geometry, snapping, pointer interactions, shortcuts, field layout |
| `src/lib/designer/services/template-editor.service.ts` | Open template, command history, save, versions, restore |
| `src/lib/designer/services/designer-actions.service.ts` | Every designer action, each one a command |
| `src/lib/designer/services/page-import.service.ts` | Image and PDF page import |
| `src/lib/designer/components/designer/designer.component.spec.ts` | Acceptance tests: design, save, reload, restore; undo for every action |
| `src/lib/testing/` | Shared test setup: `DesignerTestBed`, `ElementViewHarness`, `BrowserStubs`, test files and stores |
| `projects/demo/src/app/modules/designer/` | Demo Designer page with in-memory stores; the open template is `?template=<id>` |

Library paths in this table are relative to `projects/document-builder/`.

## How to check it

```sh
nvm use
npm test          # 523 library tests in 112 spec files, 8 demo tests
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
| 2026-12-17 | `d82bfea` | Key files, scope ticked, open questions for review |
| 2026-12-21 | `efd596a` | Palette drags end wherever the pointer is released, show the element where it will land, and cancel with Escape |
| 2026-12-21 | `cfaa1bf` | Host upload limit (`uploads.maxSizeMb`, default 10 MB) and type, extension and content checks for every upload |
| 2026-12-21 | `ec7d7e9` | Elements stay inside their movable area; the area can't shrink past its element |
| 2026-12-21 | `0e7714a` | Choosing a text border style at width 0 sets the width to 1 pt in the same step |
| 2026-12-21 | `e1abf23` | Imported page images keep their own proportions |
| 2026-12-21 | `f348de7` | Click-added elements stack 3 mm below the lowest one at the 15 mm margin, continuing on the next page |
| 2026-12-21 | `cee076d` | Core: optional ISO 4217 `currency` on `IFieldDefinition` |
| 2026-12-21 | `a59de43` | Demo: the open template is kept in the URL |
| 2026-12-21 | `b1ff44f` | The designer's placement class is renamed `ElementSpot` |
| 2026-12-21 | `be8f6af` | Specs for every designer service and model |
| 2026-12-21 | `8904cc9` | Specs for every element view, `ElementCss`, `ElementCatalogService`, `ElementBoxDirective`, `AssetUrlService` |
| 2026-12-21 | `36960b2` | Specs for the library, toolbar, versions dialog and shared components |
| 2026-12-21 | `71c84bb` | Specs for the page, element, canvas, panels and drag preview |
| 2026-12-22 | `70aced8` | Core: one spec per template command |
| 2026-12-22 | `59f66dd` | Core: one spec per built-in element |
| 2026-12-22 | `2b1c61d` | Core: specs for the stores, ID and date helpers, QR parts and `provideDocumentBuilder` |
| 2026-12-22 | docs commit | Review answers, new open questions, key files |

## Open questions

For review (2026-12-22). Each has a recommendation; "yes" keeps it as built.

1. **Stacking when every page is full.** A clicked element goes below the lowest element, then on
   the next page, then on a new page. When the page limit stops a new page, it lands at its type's
   default spot on the active page, which can overlap. Keep?
2. **The drag fix wasn't checked in a browser.** The Chrome extension wasn't connected, so the cause
   ("label stuck to pointer") wasn't reproduced. The fix listens for the release anywhere in the
   document, cancels on a missed release, Escape or a window blur, and a regression test releases
   on another element. Please check a palette drag in the demo.
3. **Rotated elements in a bounded area.** Resizing or moving keeps the unrotated box inside the
   page or the movable area, so the corners of a rotated element can still reach past the edge.
   Keep?
4. **Files without a MIME type or extension.** A file is accepted when its content matches an
   allowed format and its MIME type and extension, when present, agree. Keep?
5. **Demo history.** Back and Forward change `?template=` and open that template without asking
   about unsaved changes. Recommendation: keep for now; the demo is finished in ticket 6.

Not checked yet: PDF import in the browser. The demo has no `PageRasterizer`; the
`PageImportService` spec covers PDF pages with a test rasterizer.

Answered at review (2026-12-21); the changes are recorded in `DESIGN.md`:

1. Tab order: keep.
2. Uploads: the host sets a size limit with `uploads: { maxSizeMb }` (default 10 MB); a filler
   image's `maxSizeKb` can only be lower. Every upload is checked by MIME type, extension and
   content, and refused files are listed by name, grouped by reason.
3. Barcode options: keep.
4. Movable areas: moving or resizing an element stops at its area's edges, and the area can't
   shrink past its element.
5. Watermarks from the settings panel: keep.
6. Text border: choosing a style at width 0 sets 1 pt in the same undo step.
7. Imported page images are never stretched; images close to A4 or Letter are fitted inside at
   their own proportions.
8. Click-added elements stack 3 mm below the lowest element at the 15 mm left margin, at their
   default size, continuing on the next page and adding one when the limit allows.
9. Number fields: keep.
10. Arrow-key undo steps: keep.
11. `IFieldDefinition` gets an optional ISO 4217 `currency`.
12. Public API: keep.
13. The demo keeps the open template in the URL.

Also at review: palette drags never released and didn't show the element. They now end wherever the
pointer is released and show the real element, at the zoom, where it will land. Every functional
unit has its own spec, so a later change points at the unit it broke.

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
