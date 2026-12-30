# Ticket 6: Demo and docs

| | |
|---|---|
| Issue | [#6 Phase 6: Demo and docs](https://github.com/Ariel-Tr/document_builder/issues/6) |
| Branch | `feature/ticket-6-demo-and-docs` |
| Status | In progress |

## Goal

Finish the demo host app and the documentation, and build the plugin backend the demo stores its
data in.

## Scope

From the issue:

- [ ] ~~Browser-storage implementations of `TemplateStore` and `AssetStore`~~: replaced by the
  plugin backend and its HTTP stores (added 2026-12-30)
- [ ] Demo template list with filters and search synced to URL query params
- [x] Demo device-confirmation provider (browser-only gate): built in phase 4
  (`BrowserDeviceConfirmation`)
- ~~`urlSync` option in the plugin~~: moved to ticket 13
- [ ] README: setup, host integration guide, extension guide (custom element types and barcode
  formats), roadmap (legally binding e-signatures, device-confirmation proof, rich text, repeating
  rows, conditional watermarks, align/distribute, JSON Schema converter, Playwright tests, RTL
  testing, designer screen-reader support, npm publishing)

Added on 2026-12-30, the plugin backend:

- [ ] Floci in Docker for local runs, and Terraform that creates the same resources in Floci and AWS
- [ ] Cognito user pool, HTTP API with a JWT authorizer, DynamoDB tables (templates, documents,
  assets, membership) and an S3 bucket
- [ ] Lambda handlers in `server/plugin-api/` for templates, documents and assets, enforcing the
  company boundary, roles, document access and upload checks
- [ ] `document-builder/http`: HTTP implementations of `ITemplateStore`, `IDocumentStore` and
  `IAssetStore` with token refresh on 401
- [ ] The demo signs in through Cognito and uses the HTTP stores

Acceptance criteria:

- A new developer can integrate the plugin from the README alone
- The demo exercises every host interface
- The backend runs locally with one command set from the README, and a writer in one company can't
  read or use another company's templates, documents or images

## Decisions that apply

[Host integration](../DESIGN.md#5-host-integration), [Storage and versions](../DESIGN.md#11-storage-and-versions),
[Coding rules](../DESIGN.md#15-coding-rules), [Roadmap](../DESIGN.md#18-roadmap-not-in-v1)

Agreed at the start (2026-12-24), recorded in `DESIGN.md` sections 5, 11 and 15:

1. ~~The demo keeps templates, documents and assets in IndexedDB, assets as Blobs~~: replaced on
   2026-12-30 by the plugin backend (decision 5).
2. `urlSync` moves to ticket 13: the plugin has no search, filters or tabs to sync until the
   template library brings them.
3. The demo's Templates page: search by name, sort by name or last updated, and a documents filter
   (any, with drafts, with completed), all kept in the URL. Each row opens the template in the
   Designer, starts a new document in the Filler, and shows its document counts.
4. All developer documentation is in `README.md`: setup, the host integration guide, the extension
   guide, the PDF server and the roadmap.

Agreed on 2026-12-30, recorded in `DESIGN.md` sections 2, 3, 5 and 11:

5. Phase 6 builds the plugin backend: AWS HTTP API, Lambda (Node 24), DynamoDB, S3 and Cognito,
   kept apart from the host apps' data. It runs locally in Floci, and Terraform creates it in both
   Floci and AWS. The demo uses it in place of IndexedDB.
6. The hosts are only the owner's own apps. One Cognito user pool signs users in for all of them,
   and the HTTP API's JWT authorizer checks the token.
7. Each user's company and role (writer, reviewer, admin) live in the plugin's own membership
   table, read on every request.
8. The company is the boundary. Its writers share template images as a company library; signatures
   and filler images belong to their document and stay out of it. Everyone else reads only through
   authenticated getters: no public or signed URLs, and images reach the page as `blob:` URLs.
9. The HTTP stores live in a new library entry point, `document-builder/http`, so every host app
   reuses them.

## Key files

None yet.

## Change log

| Date | Commit | Change |
|---|---|---|

## Open questions

1. Packages to approve before building: the AWS SDK v3 clients for DynamoDB and S3, Terraform (a
   CLI, not an npm package), and the Floci Docker image.
2. Large files: a Lambda behind the HTTP API takes and returns at most 6 MB, and binary bodies are
   base64 encoded, so about 4.5 MB of file. The plugin's upload limit is 10 MB by default.
3. How other parties (a second signer, an outside reviewer) are granted access to one document.
4. How companies and memberships are created: an admin API, a seed script, or both.
5. Lambda can't run `.ts` files directly, so the handlers need a build step to JavaScript.
