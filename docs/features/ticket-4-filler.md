# Ticket 4: Filler

| | |
|---|---|
| Issue | [#4 Phase 4: Filler](https://github.com/Ariel-Tr/document_builder/issues/4) |
| Branch | `feature/ticket-4-filler` |
| Status | In progress |

## Goal

Build `<doc-filler>`, where a template is filled with data at runtime.

## Scope

Copied from the issue. Items are ticked as they land. The two draft items were added during the
phase 2 review.

- [ ] Render a pinned template version with host data and `{{tokens}}`
- [ ] Inputs for editable fields, dates, filler-uploaded images
- [ ] Our own signature pad (pointer events, stroke smoothing)
- [ ] Device confirmation through `DeviceConfirmationProvider` (WebAuthn) with Off / Preferred /
  Required per element
- [ ] Filler-movable elements constrained to their designer-set area
- [ ] Mobile: bottom sheet per input, full-screen signature pad, pinch zoom
- [ ] Required validation and Complete; completed `FilledDocument` is immutable
- [ ] Resume drafts: `[documentId]` loads a draft through the host's `IDocumentStore`
  (`DocumentRepository` in the core); `[document]` takes a draft the host passes in directly
- [ ] Save drafts automatically as the user works and with a **Save draft** button, when the host
  provides a document store
- [ ] WCAG 2.2 AA for the filler

Acceptance criteria:

- A template can be filled, signed (with and without device confirmation) and completed on desktop
  and mobile widths
- Completed documents cannot be changed

## Decisions that apply

[Host integration](../DESIGN.md#5-host-integration), [Filler](../DESIGN.md#9-filler),
[Signatures](../DESIGN.md#10-signatures), [Coding rules](../DESIGN.md#15-coding-rules)

## Key files

None yet.

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-23 | `4414716` | Phase started: scope copied from the issue; ticket 3 marked done with its last open questions answered |
| 2026-12-23 | `5930f32` | Start answers recorded in `DESIGN.md` sections 5, 9, 10 and 15 |
| 2026-12-23 | `3cc3ff1` | Page geometry, snapping, and the move and resize interactions moved to `src/lib/shared/` for the filler; `DESIGN.md` section 15 |
| 2026-12-23 | feat commit | Shared parts for the filler: `doc-bottom-sheet` (the dialog and the sheet share a `ModalDirective` base), `PageZoom`, handle styles in `styles/handle.mixins.scss`, the `docMove` icon; `documentStore` and `deviceConfirmation` in the config |

## Open questions

None yet.

Answered at the start (2026-12-23), every recommendation taken; recorded in `DESIGN.md`:

1. Desktop: everything is filled on the page; a signature opens the pad in a dialog.
2. Phones (below 640 px): a bottom sheet per input, a full-screen signing pad (landscape where the
   browser allows), pinch zoom on the pages only.
3. The bottom sheet is a new generic component, `doc-bottom-sheet`.
4. Dates use the browser's own date input.
5. The signing pad has Clear, Undo, Cancel and Sign; a signature is a transparent PNG in the asset
   store.
6. Without an asset store, signatures and filler images show a note and can't be filled.
7. A cancelled or failed device check doesn't accept the signature; without a provider, Preferred
   records it as unconfirmed and Required is blocked.
8. The demo's device confirmation provider is browser-only and lives in the demo.
9. Drafts save 1 second after the last change, first on the first change, with a status in the
   toolbar.
10. A resumed draft keeps its own data.
11. Complete asks first, saves, emits `(completed)` and shows the document read-only.
12. A required-fields counter jumps to the next one; unfilled required elements are outlined.
13. Movable elements move and resize by pointer or keyboard; the move and resize code moves to
    `src/lib/shared/model/`.
14. The host gets `(completed)`, `(draftSaved)` and `hasUnsavedChanges`.
15. The demo gets a minimal Filler page with `?template=` and `?document=`.

Answered during the phase 2 review (2026-12-16): drafts save both automatically and with a
**Save draft** button.
