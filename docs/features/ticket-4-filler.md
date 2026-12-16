# Ticket 4: Filler

| | |
|---|---|
| Issue | [#4 Phase 4: Filler](https://github.com/Ariel-Tr/document_builder/issues/4) |
| Branch | `feature/ticket-4-filler` |
| Status | Not started |

## Goal

Build `<doc-filler>`, where a template is filled with data at runtime.

## Scope

See the checklist on the issue. Copy it here when the phase starts and tick items as they land.

Added during the phase 2 review, not yet on the issue's checklist:

- Resume drafts: `[documentId]` loads a draft through the host's `IDocumentStore`
  (`DocumentRepository` in the core); `[document]` takes a draft the host passes in directly.
- Save drafts automatically as the user works, and with a **Save draft** button, when the host
  provides a document store.

## Decisions that apply

[Filler](../DESIGN.md#9-filler), [Signatures](../DESIGN.md#10-signatures)

## Key files

None yet.

## Change log

| Date | Commit | Change |
|---|---|---|

## Open questions

None yet. Answered during the phase 2 review (2026-12-16): drafts save both automatically and with a
**Save draft** button.
