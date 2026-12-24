# Ticket 5: Export

| | |
|---|---|
| Issue | [#5 Phase 5: Export](https://github.com/Ariel-Tr/document_builder/issues/5) |
| Branch | `feature/ticket-5-export` |
| Status | In progress |

## Goal

Export documents to PDF through the host.

## Scope

From the issue:

- [ ] Self-contained print HTML snapshot (inlined CSS, fonts and assets, always light mode, watermarks)
- [ ] `PdfRenderer` interface and export service
- [ ] Reference server `server/pdf-renderer`: Node with no npm packages, prints with headless Chrome
- [ ] Server `PageRasterizer` for PDF page import (verify Chrome can do it; fallback: Docker container
  with poppler `pdftoppm`)
- [ ] README section on using Gotenberg in production

Acceptance criteria:

- The PDF matches what the filler shows
- PDF page import works end to end in the demo

## Decisions that apply

[Export](../DESIGN.md#12-export), [Host integration](../DESIGN.md#5-host-integration)

Agreed at the start (2026-12-24), recorded in `DESIGN.md` sections 5 and 12:

1. Built as classes throughout: the plugin, the core and the server.
2. The filler shows **Download PDF** once a document is completed, when the host provides a
   `pdfRenderer`. Any document can be exported through `DocumentExportService`.
3. The reference server is TypeScript that Node 24 runs directly (type stripping), with no build
   step and no npm packages.
4. The server drives Chrome through the DevTools protocol over Node's built-in WebSocket instead of
   `--print-to-pdf`: it waits for fonts and images, uses each page's own size and prints no header
   or footer.
5. An image URL from data that can't be fetched stays in the print HTML as a URL, so the PDF server
   can try it.
6. PDF import uses poppler. Checked at the start in headless Chrome 159: Chrome renders PDF pages
   only inside its viewer, and finding a page's exact rectangle needs the viewer's private
   internals (`documentDimensions`, `viewport_`), whose reported sizes also include about 9 px of
   viewer padding. Poppler (`pdfinfo` and `pdftoppm`) runs from the PATH or in the Docker image the
   server ships.

## Key files

None yet.

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-24 | `6270a61` | Phase started: scope copied from the issue; start answers recorded in `DESIGN.md` sections 3, 5 and 12; ticket 4 marked done |
| 2026-12-24 | `39b5d4c` | Core print document: `PrintDocument` writes the print HTML (light mode, one named `@page` per page size from `PrintPageLayout`) and the snapshot; `DataUrl` and `HtmlText` |
| 2026-12-24 | `5b39029` | Font matching for print: `FontUsage` measures the families, weights, styles and characters used; `FontFaceMatcher` picks the faces a browser would, with `FontFaceSource` and `UnicodeRange` |
| 2026-12-24 | `fc09f34` | `PrintStyleCollector` keeps the plugin's CSS and reads the font faces; `ImageInliner` and `FontInliner` (on a cached `UrlInliner`) inline URLs as data URLs, keeping an image URL whose fetch is blocked |
| 2026-12-24 | `61ef739` | `doc-print-document` and `doc-print-page` draw the pages in `print` mode with watermarks; `PrintRendererService` draws them off-screen, with `PrintAssetUrlService` serving assets as data URLs; an unreadable asset stops the export |
| 2026-12-24 | `971db09` | `DocumentExportService` (`snapshot()`, `export()`, `download()`) with `loading` and `error`; `pdfRenderer` in the config; the export error texts |
| 2026-12-24 | `1ebc69f` | **Download PDF** in the filler toolbar once the document is completed, with an error banner; the `docDownload` icon |
| 2026-12-24 | `a6b9238` | Reference server, printing: Chrome found and launched with a temporary profile, driven over the DevTools protocol (`DevToolsConnection`, `ChromePrinter`); `ServerConfig` from environment variables |
| 2026-12-24 | `43991e4` | Reference server, PDF import: `PopplerPageRasterizer` with `pdfinfo` and `pdftoppm`, run locally or in the Docker image |
| 2026-12-24 | `3d06bbb` | Reference server, HTTP: `GET /health`, `POST /render`, `POST /rasterize` with CORS and limits; `npm run server`, `server:poppler` and `test:server`, and `npm test` runs the server tests |
| 2026-12-24 | `0bc7d78` | Demo: `HttpPdfRenderer` and `HttpPageRasterizer` call the reference server for PDF export and import |
| 2026-12-24 | `pending` | README: PDF export and import, running the reference server, and Gotenberg in production |

## Open questions

None yet.
