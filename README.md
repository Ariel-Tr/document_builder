# document_builder

A custom document builder with the end goal of being able to save and adapt it from the cloud.

It's an Angular plugin for designing document templates with drag and drop, filling them with data
at runtime, signing them and exporting them to PDF. The host app supplies storage and any backend
work through interfaces, so the plugin itself never calls a server.

## Status

Phases 1 to 4 (setup, core, designer, filler) are done; phase 5 (export) is in review. See
[`docs/features/`](docs/features/README.md) for the progress of every phase.

## Getting started

Requires Node 24 (pinned in `.nvmrc`).

```sh
nvm use
npm install
npm start          # demo app on http://localhost:4200
npm test           # unit tests for the library, the demo and the PDF server (type-checked first)
npm run build      # builds the library, then the demo
```

## PDF export and PDF import

The plugin never makes a PDF itself. It draws the document off-screen and builds one
self-contained print HTML file (CSS, fonts and images inlined, light mode, one CSS `@page` per page
size), then hands it to the host's `IPdfRenderer`. PDF page import in the designer goes the other
way: the host's `IPageRasterizer` turns a PDF into page images.

```ts
provideDocumentBuilder({
	// ...stores
	pdfRenderer: { render: (snapshot) => myServer.print(snapshot.html) }, // returns a PDF Blob
	pageRasterizer: { rasterize: (pdf, { maxPages, dpi }) => myServer.pages(pdf, maxPages, dpi) },
});
```

With a `pdfRenderer`, the filler shows **Download PDF** once a document is completed. Hosts can
also export from their own UI with `DocumentExportService` (`snapshot()`, `export()`, `download()`).

### The reference server

`server/pdf-renderer` is a small server for development and for the demo. It's TypeScript that
Node 24 runs directly, with no npm packages and no build step.

- `POST /render` takes `{ "html": "...", "title": "..." }` and answers with the PDF. It drives the
  installed Chrome in headless mode through the DevTools protocol, with JavaScript off.
- `POST /rasterize?dpi=150&maxPages=20` takes a PDF and answers with
  `{ "pages": [{ "widthMm", "heightMm", "png" }] }`, the PNGs in base64. It uses poppler
  (`pdfinfo` and `pdftoppm`), from the PATH or from a Docker image.
- `GET /health` says which of the two can work on this machine.

```sh
npm run server            # http://127.0.0.1:4300, used by the demo
npm run server:poppler    # once, when poppler isn't installed: builds its Docker image
```

| Variable | Default | What it sets |
|---|---|---|
| `HOST`, `PORT` | `127.0.0.1`, `4300` | Where the server listens |
| `ALLOWED_ORIGINS` | `http://localhost:4200` | Browser origins allowed to call it, separated by commas |
| `CHROME_PATH` | found in the usual places | The Chrome or Chromium to print with |
| `CHROME_NO_SANDBOX` | `false` | `true` in containers that run as root |
| `POPPLER_IMAGE` | `document-builder-poppler` | Docker image for PDF import when poppler isn't installed |
| `MAX_BODY_MB`, `TIMEOUT_SECONDS` | `50`, `60` | Request size and time limits |

The server prints whatever HTML it's sent and Chrome may fetch the image URLs in it, so keep it on
localhost or behind your own authentication. It isn't meant for production.

### Gotenberg in production

[Gotenberg](https://gotenberg.dev) runs Chromium in a Docker container behind an HTTP API, which
makes it a good production renderer. These notes follow Gotenberg 9.

```sh
docker run --rm -p 3000:3000 gotenberg/gotenberg:9 gotenberg \
  --chromium-disable-javascript=true \
  --chromium-deny-private-ips=true
```

Pin a full version (for example `gotenberg/gotenberg:9.0.0`) in production. The print HTML needs no
JavaScript, and denying private IPs stops a URL in the data from reaching your internal network.
Keep Gotenberg off the public internet and call it from your backend, not from the browser.

Send the snapshot's HTML as `index.html` to `POST /forms/chromium/convert/html`, with the page size
from CSS, backgrounds on and no margins:

```ts
const form = new FormData();
form.append('files', new Blob([snapshot.html], { type: 'text/html' }), 'index.html');
form.append('preferCssPageSize', 'true');
form.append('printBackground', 'true');
form.append('marginTop', '0');
form.append('marginBottom', '0');
form.append('marginLeft', '0');
form.append('marginRight', '0');

const response = await fetch(`${gotenbergUrl}/forms/chromium/convert/html`, {
	method: 'POST',
	body: form,
});
const pdf = await response.blob();
```

`preferCssPageSize` matters: without it every page comes out at Gotenberg's default paper size
(Letter) instead of the template's sizes.

For PDF import, `POST /forms/pdf/render` with the PDF in `files`, `dpi` and `pages` (for example
`1-20`) answers with a PNG, or a ZIP of PNGs when there are several pages. A page's size in
millimetres is its pixel size ÷ `dpi` × 25.4. You can also keep the reference server's
`/rasterize` behind your backend, or run poppler there directly.

## Layout

| Path | What it is |
|---|---|
| `projects/document-builder` | The plugin (npm package `document-builder`) |
| `projects/document-builder/core` | `document-builder/core`: framework-free model |
| `projects/document-builder/styles` | The plugin stylesheet and mixins |
| `projects/demo` | A stand-in host app |
| `docs/DESIGN.md` | Every design decision |
| `docs/features/` | One context file per feature |

## Roadmap

See [DESIGN.md §18](docs/DESIGN.md#18-roadmap-not-in-v1). Signatures are visual only for now;
legally binding e-signatures (audit trail, timestamps, certificates) are planned for later.
