# Ticket 3: Designer

| | |
|---|---|
| Issue | [#3 Phase 3: Designer](https://github.com/Ariel-Tr/document_builder/issues/3) |
| Branch | `feature/ticket-3-designer` |
| Status | In progress |

## Goal

Build `<doc-designer>`, where templates are designed.

## Scope

Copied from the issue. Items are ticked as they land.

- [ ] Scaled page canvas with zoom (fit width, fit page, 50–200%) and multiple pages
- [ ] Our own pointer engine: `MoveInteraction`, `ResizeInteraction`, `RotateInteraction`
- [ ] Snap to grid (toggle), alignment guides, arrow-key nudge, Shift-click multi-select, z-order,
  duplicate, delete
- [ ] Undo/redo wired to the command history (Ctrl+Z / Ctrl+Shift+Z)
- [ ] Element palette and properties panel for every built-in element type
- [ ] Watermarks: text or image, colour, opacity, rotation, size, centred or tiled, chosen pages
- [ ] Field picker from the host schema and "Generate from data"
- [ ] Filler-movable areas, required flags, tab order
- [ ] Page import: images in v1, PDF when the host provides a `PageRasterizer`, with a visible note
  that imported text becomes an image
- [ ] Saving through `TemplateStore`, version list and restore
- [ ] Keyboard-operable designer

Acceptance criteria:

- A template with every element type can be designed, saved, reloaded and restored from an earlier
  version
- Undo/redo covers every designer action

## Decisions that apply

[Designer](../DESIGN.md#8-designer), [Document model](../DESIGN.md#6-document-model), [Element types](../DESIGN.md#7-element-types-v1)

## Key files

None yet.

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-17 | `b20090b` | Phase started: scope copied from the issue; ticket 2 marked done |
| 2026-12-17 | docs commit | Answers to the 13 questions asked before building, recorded here and in `DESIGN.md` |

## Open questions

None yet. Answered before building (2026-12-17), all as recommended and recorded in `DESIGN.md`:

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
