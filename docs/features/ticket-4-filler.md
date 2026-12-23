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

[Filler](../DESIGN.md#9-filler), [Signatures](../DESIGN.md#10-signatures)

## Key files

None yet.

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-23 | docs commit | Phase started: scope copied from the issue; ticket 3 marked done with its last open questions answered |

## Open questions

None yet. Answered during the phase 2 review (2026-12-16): drafts save both automatically and with a
**Save draft** button.
