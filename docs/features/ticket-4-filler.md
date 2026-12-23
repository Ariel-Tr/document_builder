# Ticket 4: Filler

| | |
|---|---|
| Issue | [#4 Phase 4: Filler](https://github.com/Ariel-Tr/document_builder/issues/4) |
| Branch | `feature/ticket-4-filler` |
| Status | In review |

## Goal

Build `<doc-filler>`, where a template is filled with data at runtime.

## Scope

Copied from the issue. Items are ticked as they land. The two draft items were added during the
phase 2 review.

- [x] Render a pinned template version with host data and `{{tokens}}`
- [x] Inputs for editable fields, dates, filler-uploaded images
- [x] Our own signature pad (pointer events, stroke smoothing)
- [x] Device confirmation through `DeviceConfirmationProvider` (WebAuthn) with Off / Preferred /
  Required per element
- [x] Filler-movable elements constrained to their designer-set area
- [x] Mobile: bottom sheet per input, full-screen signature pad, pinch zoom
- [x] Required validation and Complete; completed `FilledDocument` is immutable
- [x] Resume drafts: `[documentId]` loads a draft through the host's `IDocumentStore`
  (`DocumentRepository` in the core); `[document]` takes a draft the host passes in directly
- [x] Save drafts automatically as the user works and with a **Save draft** button, when the host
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

- `projects/document-builder/src/lib/filler/components/filler/filler.component.ts`: `<doc-filler>`,
  its inputs and outputs, Complete and the next-required jump
- `projects/document-builder/src/lib/filler/services/filler-session.service.ts`: opening (draft or
  new document, version pinning), every change, autosave, save and complete
- `projects/document-builder/src/lib/filler/services/signing.service.ts`: the signing plan (Off,
  Preferred, Required), the PNG, device confirmation and recording the signature
- `projects/document-builder/src/lib/filler/components/filler-element/`: an element's view with its
  input, file chooser, signing button or sheet button, and the grip and handles of movable elements
- `projects/document-builder/src/lib/filler/components/filler-page/`: tab order, stacking, and the
  move and resize gestures
- `projects/document-builder/src/lib/filler/components/signature-dialog/` and `signature-pad/`: the
  signing pad (`SignatureDrawing` in `filler/model/`)
- `projects/document-builder/src/lib/filler/components/filler-input-sheet/`: inputs in a bottom
  sheet on phones
- `projects/document-builder/src/lib/testing/model/filler-test-bed.model.ts`: the filler's services
  with in-memory stores, for specs
- `projects/demo/src/app/modules/filler/filler-demo-page.component.ts`: the demo Filler page and its
  `?template=` and `?document=` params
- `projects/demo/src/app/model/browser-device-confirmation.model.ts`: the demo's WebAuthn device
  check, which registers this device on the first signature

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-23 | `4414716` | Phase started: scope copied from the issue; ticket 3 marked done with its last open questions answered |
| 2026-12-23 | `5930f32` | Start answers recorded in `DESIGN.md` sections 5, 9, 10 and 15 |
| 2026-12-23 | `3cc3ff1` | Page geometry, snapping, and the move and resize interactions moved to `src/lib/shared/` for the filler; `DESIGN.md` section 15 |
| 2026-12-23 | `597d2f9` | Shared parts for the filler: `doc-bottom-sheet` (the dialog and the sheet share a `ModalDirective` base), `PageZoom`, handle styles in `styles/handle.mixins.scss`, the `docMove` icon; `documentStore` and `deviceConfirmation` in the config |
| 2026-12-23 | `2982c7b` | `<doc-filler>`: filling on the page and in bottom sheets, the signing pad and dialog with device confirmation, movable elements, drafts with autosave, the required counter and Complete; uploads can be checked against a lower limit (filler images); `IPageSize` replaced by the core's `IPageDimensions`; `FillerTestBed` and canvas, `matchMedia` and signature stubs in `src/lib/testing/` |
| 2026-12-23 | `6f174e6` | Fixes from the browser check: `[documentId]` naming the open document doesn't reload it; a date the document refuses (a five-digit year) clears the field, and date inputs stop at 9999-12-31; the move grip shows its whole icon |
| 2026-12-23 | `e20562e` | Demo Filler page: `?template=` starts a document with the sample data, `?document=` opens a saved draft or document, and lists of templates and saved documents; an in-memory document store; a WebAuthn device check that registers this device on first use. The sample schema and template query param moved to the demo's `data/` folder |
| 2026-12-23 | docs commit | Key files, open questions for review; ticket 4 in review |

## Open questions

For review (2026-12-23). Each has a recommendation; "yes" keeps it as built.

1. **New `[data]` after work starts.** New data starts the document again only while nothing has
   been filled in or saved. After that the document keeps the data it started with, so a host
   refresh can't wipe someone's work. Keep?
2. **The host names the open document.** When `[documentId]` changes to the document already open
   (the demo does this after `(draftSaved)`), the filler keeps it open instead of loading it again,
   which would drop changes made since that save. Keep?
3. **What counts as a device check.** Only a record with the status `confirmed` accepts the
   signature; anything else from the provider is treated as a failed check. Keep?
4. **`(draftSaved)` and Complete.** The save that Complete makes emits `(completed)`, not
   `(draftSaved)`. Keep?
5. **Snapping while moving.** Movable elements snap to the page and to other elements' edges and
   centres, with guides, as in the designer; there is no grid. Keep?
6. **Signature image size.** The PNG is drawn at 12 px per mm, so a 70 × 25 mm signature is
   840 × 300 px. Keep?
7. **Upload limit text.** A limit that isn't a whole number of MB shows in KB ("Larger than
   500 KB"); `common.upload.tooLarge` now reads "Larger than {{size}}: {{files}}." Keep?
8. **Impossible dates.** Chrome's date input accepts a five-digit year. The filler clears a date the
   document refuses, and the date inputs stop at 9999-12-31. Keep?
9. **Demo device check after the passkey is gone.** If this device's demo passkey is deleted, every
   check fails: the browser reports a missing credential and a cancel the same way, so the demo
   can't tell them apart and never registers again. Recommendation: a **Forget this device**
   button on the demo page that clears the stored credential, so the next signature registers
   again.
10. **WCAG 2.2 AA.** Not audited yet, so the scope item stays open. Keyboard paths were checked in
    the browser (the required counter moves focus to the next field, an arrow key moves the grip
    1 mm); focus in the dialogs, contrast on the page and a screen reader pass were not.
    Recommendation: audit in this phase, after this review.

Checked in headless Chrome (2026-12-23): a template from the designer filled on desktop (text,
date, autosave into the URL, both signatures through a virtual platform authenticator, the
signature PNG transparent, the movable note dragged inside its area and nudged 1 mm by key,
Complete and the read-only state) and at phone size (inputs in the bottom sheet, the full-screen
pad with the turn-sideways hint, pinch zoom of the pages). The two-finger pinch reached the page in
some runs only; a bare page with the same `touch-action` behaves the same, so that comes from how
headless Chrome sends emulated touches. Pinch zoom still needs a check on a real phone.

Both this branch and PR #12 (theme toggle) change `projects/demo/src/app/app.component.html` and
`docs/features/README.md`; whichever merges second needs a small conflict fix.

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
