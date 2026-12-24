# Ticket 5: Export

| | |
|---|---|
| Issue | [#5 Phase 5: Export](https://github.com/Ariel-Tr/document_builder/issues/5) |
| Branch | `feature/ticket-5-export` |
| Status | In review |

## Goal

Export documents to PDF through the host.

## Scope

From the issue:

- [x] Self-contained print HTML snapshot (inlined CSS, fonts and assets, always light mode, watermarks)
- [x] `PdfRenderer` interface and export service
- [x] Reference server `server/pdf-renderer`: Node with no npm packages, prints with headless Chrome
- [x] Server `PageRasterizer` for PDF page import (verify Chrome can do it; fallback: Docker container
  with poppler `pdftoppm`)
- [x] README section on using Gotenberg in production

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

- `projects/document-builder/core/src/export/model/print-document.model.ts`: the print HTML file
  (light mode, page CSS, fonts, styles) and the snapshot handed to the host
- `projects/document-builder/core/src/export/model/print-page-layout.model.ts`: one named `@page`
  per page size, tied to the pages that use it
- `projects/document-builder/src/lib/export/services/document-export.service.ts`: `snapshot()`,
  `export()` and `download()`, with `loading` and `error`; loads the pinned template version
- `projects/document-builder/src/lib/export/services/print-renderer.service.ts`: draws the pages
  off-screen with `createComponent` and waits for the assets
- `projects/document-builder/src/lib/export/services/print-asset-url.service.ts`: stands in for
  `AssetUrlService` while printing, so assets become data URLs
- `projects/document-builder/src/lib/export/components/print-document/` and `print-page/`: the
  pages in `print` mode, with watermarks above and below the elements
- `projects/document-builder/src/lib/export/model/print-style-collector.model.ts`: picks the
  plugin's CSS and the `@font-face` rules out of the page's style sheets
- `projects/document-builder/src/lib/export/model/font-usage.model.ts` and
  `font-face-matcher.model.ts`: which families, weights, styles and character subsets the document
  uses, matched to font faces the way browsers do
- `projects/document-builder/src/lib/export/model/url-inliner.model.ts`, `image-inliner.model.ts`
  and `font-inliner.model.ts`: fetch and inline images and fonts
- `projects/document-builder/src/lib/filler/components/filler-toolbar/`: **Download PDF**
- `server/pdf-renderer/src/main.ts`: wires the server; `src/http/model/pdf-render-server.model.ts`
  has the routes
- `server/pdf-renderer/src/chrome/model/chrome-printer.model.ts`, `chrome-process.model.ts` and
  `dev-tools-connection.model.ts`: printing through the DevTools protocol
- `server/pdf-renderer/src/raster/model/poppler-page-rasterizer.model.ts` and
  `poppler-runner-factory.model.ts`: PDF import with poppler, local or in Docker
- `server/pdf-renderer/docker/poppler/Dockerfile`: the poppler image
- `projects/demo/src/app/model/http-pdf-renderer.model.ts` and `http-page-rasterizer.model.ts`:
  the demo's host implementations, calling the server
- `server/pdf-renderer/tsconfig.json`: the server's type check (`npm run check:server`)
- `README.md`: running the server, and Gotenberg in production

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
| 2026-12-24 | `f066bb1` | README: PDF export and import, running the reference server, and Gotenberg in production |
| 2026-12-24 | `54fe77b` | Key files, the browser check and open questions; ticket 5 in review |
| 2026-12-24 | `pending` | `@types/node` (approved) and `server/pdf-renderer/tsconfig.json` with `erasableSyntaxOnly`; `npm run check:server` runs before the server tests; a spec narrows error bodies it read unchecked |

## Checks

2026-12-24, in headless Chrome against `npm start` and `npm run server`:

- Designer: imported a two-page PDF (portrait and landscape) through **Import pages**. The server
  rasterized it with poppler in Docker and the pages arrived at their own sizes.
- Filler: filled the date, signed (the device check through Chrome's virtual authenticator),
  completed and clicked **Download PDF** with the demo in dark mode.
- The PDF has 3 pages at their own sizes (A4 portrait twice, A4 landscape), prints light, embeds
  Inter Regular and Bold as subsets, and matches the filler at 100% within a pixel, watermarks
  included.

## Open questions

1. The server isn't type-checked: Node only strips its types. Type-checking it needs `@types/node`
   as a dev dependency. Should it be added?
2. Only CSS under `.doc-root`, or carrying Angular's emulated encapsulation attributes, goes into
   the print HTML. A host's custom element view with `ViewEncapsulation.None` or `ShadowDom` prints
   unstyled unless its rules sit under `.doc-root`. Is that acceptable as a documented rule?
3. Images are inlined from `<img src>` only. A URL in a CSS `background-image` set inline by a view
   stays a URL. None of the built-in views do that today.
4. Chrome prints an A4 `@page` (210 × 297 mm) as 594.96 × 841.92 pt (209.89 × 297.01 mm), about
   0.1 mm off. Gotenberg uses Chromium too, so it should do the same. Fine as it is?
5. The Gotenberg section follows the Gotenberg 9 docs but wasn't run against a Gotenberg container.
