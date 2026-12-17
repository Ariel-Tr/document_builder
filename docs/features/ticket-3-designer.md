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
| 2026-12-17 | docs commit | Phase started: scope copied from the issue; ticket 2 marked done |

## Open questions

None yet.
