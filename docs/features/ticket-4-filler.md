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
- [x] WCAG 2.2 AA for the filler (audited in headless Chrome; see the notes below for what was
  checked and what still needs a person)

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
- `projects/document-builder/src/lib/filler/components/filler-adjust-panel/`: the **Move** panel
  that the grip opens, with buttons that move and resize a movable element
  (`FillerSessionService.nudge` does the step)
- `projects/document-builder/src/lib/shared/components/popover/`: `doc-popover`, the generic
  non-modal panel on the Popover API that the Move panel uses
- `projects/document-builder/src/lib/testing/model/filler-test-bed.model.ts`: the filler's services
  with in-memory stores, for specs
- `projects/demo/src/app/modules/filler/filler-demo-page.component.ts`: the demo Filler page and its
  `?template=` and `?document=` params
- `projects/demo/src/app/model/browser-device-confirmation.model.ts`: the demo's WebAuthn device
  check, which registers this device on the first signature

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-23 | `9cf5774` | Phase started: scope copied from the issue; ticket 3 marked done with its last open questions answered |
| 2026-12-23 | `935af12` | Start answers recorded in `DESIGN.md` sections 5, 9, 10 and 15 |
| 2026-12-23 | `e0a6bc1` | Page geometry, snapping, and the move and resize interactions moved to `src/lib/shared/` for the filler; `DESIGN.md` section 15 |
| 2026-12-23 | `9528fb3` | Shared parts for the filler: `doc-bottom-sheet` (the dialog and the sheet share a `ModalDirective` base), `PageZoom`, handle styles in `styles/handle.mixins.scss`, the `docMove` icon; `documentStore` and `deviceConfirmation` in the config |
| 2026-12-23 | `d88a833` | `<doc-filler>`: filling on the page and in bottom sheets, the signing pad and dialog with device confirmation, movable elements, drafts with autosave, the required counter and Complete; uploads can be checked against a lower limit (filler images); `IPageSize` replaced by the core's `IPageDimensions`; `FillerTestBed` and canvas, `matchMedia` and signature stubs in `src/lib/testing/` |
| 2026-12-23 | `5bcf9c6` | Fixes from the browser check: `[documentId]` naming the open document doesn't reload it; a date the document refuses (a five-digit year) clears the field, and date inputs stop at 9999-12-31; the move grip shows its whole icon |
| 2026-12-23 | `cde3fd6` | Demo Filler page: `?template=` starts a document with the sample data, `?document=` opens a saved draft or document, and lists of templates and saved documents; an in-memory document store; a WebAuthn device check that registers this device on first use. The sample schema and template query param moved to the demo's `data/` folder |
| 2026-12-23 | `3ef1e95` | Key files, open questions for review; ticket 4 in review |
| 2026-12-23 | `8bcb9d0` | Review answers recorded here and in `DESIGN.md` sections 5, 9 and 10; the demo's **Forget this device** button clears the stored credential, so the next signature registers again |
| 2026-12-23 | `1436fc5` | WCAG 2.2 AA audit and fixes: the grip opens a **Move** panel (new generic `doc-popover`) with 24 px buttons for moving and resizing; movable elements join the tab order in reading order; signature and image buttons say when they're signed or chosen, and the signed image is named; phone sheet buttons are described by the value; a refused date says why; focus moves to the completion date after Complete; the toolbar wraps at 320 px; the date placeholder meets 4.5:1 |
| 2026-12-23 | docs commit | Rebased onto `develop` after #12: the demo header keeps the Filler link and gets the theme toggle; commit hashes above updated |

## Open questions

From the WCAG 2.2 AA audit, for review:

1. **Text alternatives for image elements.** Images placed in the designer and images the filler
   uploads have `alt=""`, so a screen reader skips them. A logo is fine that way; an image that
   carries meaning isn't (1.1.1). Recommendation: an optional **Description** on image elements in
   the designer, empty meaning decorative, in a follow-up ticket.
2. **Where the Move panel opens.** It opens under the grip, as agreed, so on desktop it covers part
   of the element being moved (on phones it opens above when there's no room below).
   Recommendation: open it below the element itself, with focus still going back to the grip.
3. **Checks only a person can do.** The audit used headless Chrome's accessibility tree, not a
   screen reader, and an emulated phone. Recommendation: one pass with VoiceOver on a phone (fill,
   sign, the Move panel, Complete), which also covers pinch zoom on a real phone.

WCAG 2.2 AA audit (2026-12-23), in headless Chrome with its accessibility tree and in unit tests:

- **Names, roles and states (4.1.2, 2.5.3):** every control has a name that contains its visible
  text. Signature and image buttons say when they're signed or chosen, the signed image is named
  "Signed", phone sheet buttons are described by the element's value, and the grip says it opens a
  dialog and whether it's open.
- **Keyboard and focus order (2.1.1, 2.4.3):** the toolbar, then numbered elements, then fillable
  and movable elements in reading order. Dialogs, the bottom sheet and the Move panel move focus in
  and give it back to what opened them (the Move panel after Escape, its close button or Done, even
  when the focused button goes as it closes). After Complete, focus moves to the completion date.
- **Dragging and target size (2.5.7, 2.5.8):** the Move panel moves and resizes without a drag; its
  ten buttons and the grip are at least 24 px.
- **Contrast (1.4.3, 1.4.11):** no text or control below the minimum in light or dark mode. The date
  placeholder went from 3.52:1 to above 4.5:1. The disabled Complete button (2.74:1 in dark mode) is
  exempt.
- **Reflow (1.4.10):** at 320 px the toolbar wraps, nothing scrolls sideways and the Move panel
  stays on screen.
- **Error identification (3.3.1):** a refused date clears the field and an alert says why, until a
  date is set.

Answered at review (2026-12-23), all as recommended; the changes are recorded in `DESIGN.md`:

1. New `[data]` after work starts: keep (it starts the document again only while untouched).
2. The host names the open document: keep it open as it is.
3. Only a `confirmed` record accepts a signature: keep.
4. Complete's save emits `(completed)`, not `(draftSaved)`: keep.
5. Snapping while moving, no grid: keep.
6. Signature image at 12 px per mm: keep.
7. Upload limits in KB when not a whole number of MB: keep.
8. A refused date clears the field: keep.
9. Demo device check after the passkey is gone: the demo's Filler page gets **Forget this device**.
10. WCAG 2.2 AA: audit in this phase, after the review.

Checked in headless Chrome (2026-12-23): a template from the designer filled on desktop (text,
date, autosave into the URL, both signatures through a virtual platform authenticator, the
signature PNG transparent, the movable note dragged inside its area and nudged 1 mm by key,
Complete and the read-only state) and at phone size (inputs in the bottom sheet, the full-screen
pad with the turn-sideways hint, pinch zoom of the pages). The two-finger pinch failed in some
runs because every run reused one tab, which kept emulation and input state from the runs before:
with a fresh tab per run, a bare page, the previous commit and this branch all pinch in 4 of 4
runs. Pinch zoom still needs a check on a real phone.

Rebased onto `develop` after PR #12 (theme toggle) merged: the demo header has the Filler link and
the theme toggle, and `DESIGN.md` and the features index keep both branches' rows.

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
