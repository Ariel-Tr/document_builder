# Ticket 13: Personal and public templates

| | |
|---|---|
| Issue | [#13 Personal and public templates](https://github.com/Ariel-Tr/document_builder/issues/13) |
| Branch | `feature/ticket-13-template-library` |
| Status | Not started |

## Goal

Give users ready-made templates to start from. A template library shows **Personal** and
**Public** templates. A user can fill a public template as it is; changing one saves it as their
own personal template, and the public one never changes. Starts after phase 4.

## Scope

See the checklist on the issue. Copy it here when the work starts and tick items as they land.

## Decisions that apply

[Storage and versions](../DESIGN.md#11-storage-and-versions)

Agreed when the issue was opened (2026-12-23):

- Public templates come from both the plugin (starter templates it ships) and the host (its own
  public templates).
- The lists are a plugin component, `<doc-template-library>`, with Personal and Public tabs,
  search, and actions to open a template in the designer or fill it.
- `urlSync` (moved here from phase 6 on 2026-12-24): the library's search and tabs sync to the URL
  query params when the host sets `urlSync: true`. Until this ticket the plugin has nothing to
  sync.
- A public template becomes personal on its first saved change: a copy with a new ID and the same
  name, recording the public template and version it came from. Filling it as it is needs no copy.

## Key files

None yet.

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-23 | `5793575` | Issue opened; this file, the features index and `DESIGN.md` section 11 |

## Open questions

For when the work starts:

1. How the host supplies its public templates: a read-only source in the config, or a flag on the
   template store's list.
2. Which starter templates the plugin ships, and how documents pinned to a starter template stay
   loadable after a plugin update changes it.
3. Whether users can delete personal templates, or publish one as public.
