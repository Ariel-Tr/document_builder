# Document Builder: design record

Every decision agreed in the design session on 2026-12-14. Feature context files in
[`docs/features/`](features/README.md) link to the sections here. When a decision changes, update
this file in the same commit and add a line to [Changes to this record](#changes-to-this-record).

## 1. Purpose

A generic document builder used as a plugin inside a host Angular app (the host is still to be
built). Templates are designed once with drag and drop, then filled with data at runtime, signed,
and exported to PDF. The core is object-oriented so new element types can be added without
changing the plugin.

## 2. Stack and environment

- Angular 22.3 (latest at the time), standalone, zoneless, signals.
- Node 24 LTS, pinned in `.nvmrc`. Run `nvm use` in this repo; the machine's nvm default stays on
  Node 22 for other projects.
- The Angular CLI runs from the workspace (`npx ng` or `npm run …`), never the global CLI 18.
- Unit tests: Vitest through `@angular/build:unit-test`. Every class (model, service, component
  with behaviour) has its own spec next to it, so a failing test points at one unit. Abstract base
  classes are tested through their subclasses, and error classes without behaviour need none.
  Shared test setup lives in `src/lib/testing/`, which the library build leaves out.
- File names use the 2016 Angular style (`*.component.ts`, `*.service.ts`), with class names that
  keep the type suffix (`AppComponent`, `ThemeService`).
- Formatting: Prettier and EditorConfig with **tabs** (shown 4 wide), single quotes,
  100 columns. Markdown keeps 2 spaces. Run `npx prettier --write` on changed files.
- The plugin backend (phase 6) runs on AWS: HTTP API, Lambda on Node 24, DynamoDB, S3 and Cognito.
  Locally it runs in Floci, a free AWS emulator in Docker on `localhost:4566`. Terraform creates
  the same resources in Floci and in AWS.

## 3. Repository structure and packaging

```
projects/
  document-builder/          the plugin, built as an npm package
    core/src/                `document-builder/core`: plain TypeScript, no Angular imports
    src/lib/<area>/<kind>/   Angular code, grouped by area (config, theme, i18n, …)
    src/lib/shared/          code used by several areas (directives, icons, components)
    styles/                  the plugin's SCSS: main stylesheet + mixins
  demo/                      stand-in host app
server/pdf-renderer/         reference PDF server (phase 5): TypeScript run by Node, no packages
server/plugin-api/           the plugin backend (phase 6): Lambda handlers in TypeScript
infra/                       Terraform for the plugin backend, for Floci and for AWS
docs/                        this record and the feature context files
```

- Entry points come from the library `package.json` `exports` field: `.` (Angular UI),
  `./core` (framework-free model) and `./http` (phase 6: the HTTP stores for the plugin backend,
  no Angular imports). `./styles/*` exposes the SCSS.
- The root `tsconfig.json` maps `document-builder` and `document-builder/core` to the library
  source, so the demo runs without building the library first.
- While the host app is being built it uses the plugin through a local path. Publishing is decided
  later.

## 4. Modes

- **Designer** (`<doc-designer>`): builds templates.
- **Filler** (`<doc-filler>`): renders a template with host data; the user fills inputs, signs and
  completes it.
- The designer has **Generate from data**, which auto-places one element per schema field as a
  starting point.

## 5. Host integration

- `provideDocumentBuilder({ templateStore, assetStore, documentStore, pdfRenderer, pageRasterizer,
  deviceConfirmation, elements, urlSync, theme, locale, translations, pageLimit, uploads })`.
  Phase 1 implements `theme`, `locale` and `translations`; phase 3 adds `templateStore`,
  `assetStore`, `pageRasterizer`, `elements`, `pageLimit` and `uploads`; phase 4 adds
  `documentStore` and `deviceConfirmation`; phase 5 adds `pdfRenderer`; ticket 13 adds `urlSync`
  with the template library; later phases add the rest.
- **Uploads**: `uploads: { maxSizeMb }` sets the largest file the plugin uploads (designer images,
  image watermarks, imported pages), 10 MB by default. An image the filler uploads may have a lower
  limit of its own (`maxSizeKb`), never a higher one. Every upload is checked first: its content
  must start with the signature of an accepted format, and its MIME type and extension, when it has
  them, must name the same format, so a renamed file is refused. Refused files are listed by name,
  grouped by reason (wrong format, too large). A limit is shown in MB, or in KB when it isn't a
  whole number of MB.
- A host adds an element type with `elements: [{ definition, view }]`: the core definition and the
  Angular component that draws it.
- Without a template store the designer and the filler show an error that explains the missing
  setup. Without an asset store, image upload, image watermarks and page import are switched off
  with a short note. In the filler, signatures and filler images then show a short note and can't
  be filled; when one of them is required, Complete stays off and the note says why.
- The designer marks unsaved changes in its toolbar and exposes a `hasUnsavedChanges` signal.
  Warning before leaving the page is the host's job.
- Components: `<doc-designer [schema] [templateId] (saved)>` and
  `<doc-filler [templateId] [data] [documentId] [document] (completed) (draftSaved)>`.
  `[documentId]` resumes a draft from the host's document store; `[document]` resumes a draft the
  host passes in directly. The filler also exposes a `hasUnsavedChanges` signal. When
  `[documentId]` names the document already open, as a host may after `(draftSaved)`, the filler
  keeps it open as it is. The save that Complete makes emits `(completed)`, not `(draftSaved)`.
- Services for loading, rendering and exporting without any UI.
- Services expose `loading` and `error` signals; components show their own themed loading
  indicator. No loader or other code is reused from other projects.
- The plugin never calls a backend. Every backend job goes through an interface the host
  implements. `document-builder/http` ships ready-made implementations of the store interfaces
  for the plugin backend (section 11); the host chooses to provide them, so the plugin's UI still
  only sees the interfaces.
- Component selector prefix: `doc-`. Directive selector prefix: `doc`.
- The host interfaces live in `document-builder/core` and carry the `I` prefix: `ITemplateStore`,
  `IAssetStore`, `IDocumentStore`, `IPdfRenderer`, `IPageRasterizer`, `IDeviceConfirmationProvider`.

## 6. Document model

- **Pages**: fixed pages scaled to fit the screen; element positions and sizes are stored as
  percentages of the page. Sizes: A4, Letter, or custom (from imported pages); portrait or
  landscape; multiple pages per document.
- **Page limit**: the host sets a default; a template can lower it. Imported pages count too.
- **Page import**: images (PNG, JPG) in v1. PDF import is switched on when the host provides a
  `PageRasterizer`. An imported page becomes a locked background. The designer shows a visible note
  that imported text becomes part of an image and can't be selected or searched in the PDF.
  An imported image becomes a custom page 210 mm wide (A4 width) with its height from the image's
  proportions; when the proportions are within 2% of A4 or Letter, the page uses that format. An
  imported image is never stretched: on an A4 or Letter page it is fitted inside at its own
  proportions (a margin of at most 2%), in the designer, the filler and the PDF. An imported PDF
  page takes the size the rasterizer reports.
- **Data schema**: the host passes a list of field definitions (path, label, type, optional
  example, and for currency fields an optional ISO 4217 `currency` code that Data field elements
  made from the field format in). Types: text, number, currency, date, boolean, image URL. A JSON Schema converter may
  come later.
- **Binding**: nested data addressed by dot path (`client.address.city`). An element binds to one
  path; text elements can also contain `{{path}}` tokens. Repeating arrays come later.
- **OOP core**: abstract `DocumentElement` base class; an `ElementRegistry` maps type names to
  classes. Each element type supplies its own properties, rendering, property-panel config and
  serialisation. Built-in and host-defined types register the same way.
- **Element views**: each element type has an Angular component that draws it, registered next to
  its core definition. The designer, the filler and the print HTML (phase 5) all draw elements with
  the same components, so they look the same everywhere.
- **Barcodes**: `BarcodeEncoder` base class with registered formats; our own `QrEncoder` and
  `Code128Encoder`, rendered as SVG.

Refined while building the core (phase 2) and confirmed in review on 2026-12-16:

- **Element state**: common state on every element (box, rotation, `color`, opacity, label,
  `required`, `fillerMovable`, `movableArea`, `tabOrder`) plus type-specific props described by a
  `PropertySchema`. The schema gives defaults, repairs invalid values and drives the properties
  panel. `color` is the foreground colour: text, ink, stroke, border or barcode modules. Fills and
  backgrounds are props. A descriptor's optional `visibleWhen` (a property key and the values that
  show it) hides properties that don't apply, such as the image upload when the image comes from
  data. An optional `shownValue` is set when a change shows the property while it still holds its
  default, in the same undo step: choosing a text border style gives a 0 width a width of 1 pt.
- **Z-order** is the order of a page's element list (first is at the back). There is no z-index
  field.
- **Barcodes** are one element type, `barcode`, whose `format` prop names a registered encoder
  (`qr`, `code128`).
- **Watermarks** are elements with placement `watermark`. They belong to the template, not a page,
  and carry their own page scope (all or chosen pages) and layer (above or below the content).
- **Undo/redo**: commands run through a `CommandHistory`. Commands with the same gesture ID merge
  until the history is sealed (pointer-up), so one drag is one undo step.
- **Loading**: stored JSON is migrated, then checked. Invalid values inside an element fall back to
  defaults; structural errors and unknown element types stop the load with a precise error.
- **Required** applies to fillable elements only. An editable bound field with a data value counts
  as filled.
- **Code 128** encodes printable ASCII (code sets B and C). **QR** encodes the whole text in one
  mode (numeric, alphanumeric or UTF-8 bytes) with error correction L, M (default), Q or H.
- **Image URLs from data** must be `http(s):`, `blob:` or `data:image/…` URLs; anything else shows
  no image.
- The core has no helper files; shared logic lives in class methods (often static).

## 7. Element types (v1)

Every element: position, size, rotation, z-order, colour, opacity, label, `required`,
`fillerMovable`.

| Type | Extra properties |
|---|---|
| Text | Font, size, weight, italic, underline, horizontal and vertical alignment, line height, background, padding, border, radius. Double-click to edit on the page. `{{tokens}}` allowed. Rich text later. |
| Bound field | Text properties plus placeholder for missing values, prefix and suffix, number or currency formatting. |
| Date | Bound to data or picked by the filler from a date picker; display format per element (default `dd/MM/yyyy`). |
| Image | Fit (contain, cover, stretch), border, radius, "uploaded by filler" flag, accepted types PNG/JPG/WebP with a size cap. |
| Shapes | Rectangle, ellipse, line: fill, stroke width, stroke colour, dashes; corner radius on rectangles. |
| QR / Code 128 | Content from a bound field or fixed text; SVG output. |
| Signature | Ink colour and thickness, signer role, optional signing-date stamp, device-confirmation setting. |
| Watermark | Text or image; colour, opacity, rotation, size; one centred or tiled; every page or chosen pages; visible in designer, filler and PDF. Conditional watermarks later. |

Defaults: text 11 pt sans; watermark 72 pt bold at 315° and 12% opacity; barcode QR at error
correction level M on white; filler image uploads up to 5 MB (capped by the host's upload limit);
signature device confirmation Preferred.
Default boxes are in each element's definition in `core/src/elements/data/`.

## 8. Designer

- **Layout**: a toolbar across the top (undo/redo, zoom, snap, show tab order, versions, save); a
  left panel with **Elements** and **Data fields** tabs; the pages stacked and scrolling in the
  middle; a right panel with the selected element's properties, or the page and template settings
  when nothing is selected. Below about 1000 px wide the side panels become slide-over drawers.
- **Adding elements**: click a palette item (keyboard too) to stack it on the current page like a
  block: at the left margin (15 mm), 3 mm below the lowest element, at its default size. When the
  page is full it continues on the next page, adding one at the end when the page limit allows
  (one undo step); with no room anywhere it takes its default spot. Or drag it onto a page. While dragging, the element itself follows the pointer
  at the page's zoom, placed where it will land; Escape cancels the drag. Data fields work the same way: a date field adds a Date
  element, an image URL field an Image from data, any other field a Data field element.
- The properties panel shows position and size (X, Y, width, height) in millimetres; they are
  stored as percentages.
- Our own pointer engine: `MoveInteraction`, `ResizeInteraction`, `RotateInteraction` (no
  drag-and-drop package). Elements render as HTML, not canvas, because the PDF is printed from HTML.
- Snap to grid (toggle), alignment guides to other elements' edges and centres, arrow-key nudge
  (Shift for larger steps), Shift-click multi-select and group move, bring forward / send back,
  duplicate, delete. Align/distribute and grouping later.
- **Defaults**: a 5 mm grid, snap off (turning it on shows the grid); alignment guides snap within
  4 screen pixels; arrows nudge 1 mm and Shift+arrows 5 mm; Alt+arrows resize by the same steps;
  Shift while rotating snaps to 15°.
- **Shortcuts** (Cmd on Mac): Delete or Backspace deletes, Ctrl+D duplicates, Ctrl+] and Ctrl+[
  bring forward and send back, Escape clears the selection, Ctrl+Z undoes, Ctrl+Shift+Z or Ctrl+Y
  redoes, Ctrl+S saves. Tab and Shift+Tab move between elements in page order.
- **Filler-movable areas**: when **Filler can move it** is on, a dashed area with its own handles
  appears around the element; by default it is the whole page. The element stays inside its area:
  moving or resizing it (pointer, keyboard, the properties panel, duplicate) stops at the area's
  edges, and the area can't move or shrink past the element. To go further, move or enlarge the
  area first. Turning **Filler can move it** back on grows an earlier area to hold the element.
- **Tab order**: a number in the properties panel, and a **Show tab order** toolbar button that
  shows the order on the page. It numbers fillable elements only; in the filler, filler-movable
  elements take their place in reading order after the numbered ones.
- Undo/redo: every action is a command object with `execute()` / `undo()`
  (Ctrl+Z / Ctrl+Shift+Z).
- Zoom: fit width, fit page, 50–200%.
- Field picker from the host schema.
- **Generate from data**: for each schema field not already on the template, place a label (Text)
  and a value element side by side, starting below the lowest element on the last page and adding
  pages as needed. When the page limit stops it, a note names the fields that didn't fit. The whole
  run is one undo step.
- Template versions list with restore (restore saves a new version).
- Keyboard-operable; full screen-reader support later.

## 9. Filler

- Everything is locked except elements marked filler-movable, which move and resize only inside a
  designer-set area.
- Bound values are read-only unless the designer marks them editable.
- **Desktop**: everything is filled on the page. An editable field is typed into in its own box
  and text style; a date uses the browser's own date input, up to 9999-12-31 (a date the document
  refuses, such as a five-digit year, clears the field); a filler image opens the file chooser; a
  signature opens the signing pad in a dialog.
- **Mobile** (below 640 px wide): tapping a fillable element opens a bottom sheet with its input;
  signatures use a full-screen pad that turns to landscape where the browser allows it and
  otherwise shows a "turn your phone sideways" hint; pinch zoom works on the pages only
  (50–200%), so the toolbar stays put.
- **Required**: the toolbar shows how many required fields are left, and clicking it moves to the
  next one; unfilled required elements have an accent outline. **Complete** is enabled once none
  are left.
- **Filler-movable elements** move and resize (no rotation) by pointer or keyboard: arrows move
  1 mm, Shift+arrows 5 mm, and Alt+arrows resize by the same steps. While moved, they snap to the
  page and to other elements' edges and centres, with guides; there is no grid. Clicking or tapping
  the grip without dragging, or Enter on it, opens a **Move** panel next to it (a non-modal
  popover, on desktop and phones): arrow buttons move 1 mm, − and + change the width and height by
  1 mm, Shift takes 5 mm steps, and every button is at least 24 px. So nothing needs a drag or the
  small resize handles.
- **Template version**: a new document is pinned to the template's latest version; a draft opens
  the version it is pinned to.
- **Drafts**: when the host provides a document store, the filler saves the draft automatically as
  the user works and also has a **Save draft** button. A draft resumes through `[documentId]` or
  `[document]`. The automatic save runs 1 second after the last change, and the first one runs on
  the first change, so opening a template never stores an empty draft. The toolbar shows Saving…,
  Saved, or Couldn't save with Retry; **Save draft** saves at once. A resumed draft keeps the data
  it was started with; `[data]` only feeds new documents. New `[data]` starts the document again
  only while nothing has been filled in or saved, so a host refresh can't wipe someone's work.
- **Complete** asks for confirmation first, because the document can't be changed afterwards. The
  completed document is saved to the document store when there is one, sent to the host through
  `(completed)`, and shown read-only with its completion date. A `[documentId]` that points to a
  completed document also opens read-only.
- Output is a `FilledDocument`: template ID and version, the data used, filler inputs, references to
  signatures and images, device-confirmation records. It is a draft until Complete, then immutable.
- Accessibility target: WCAG 2.2 AA. Tab order: elements the designer numbers first, then the
  fillable and filler-movable elements from the page's top left to its bottom right. Drawing a
  signature is an essential pointer gesture, so it has no keyboard alternative. After Complete,
  focus moves to the completion date.

## 10. Signatures

- Our own signature pad (pointer events with stroke smoothing) with **Clear**, **Undo** (last
  stroke), **Cancel** and **Sign**. A signature is stored as a PNG with a transparent background,
  in the element's ink colour and thickness, drawn at 12 px per mm, through the asset store. Signing again replaces the
  signature and drops its device confirmation.
- Optional device confirmation through a `DeviceConfirmationProvider` (WebAuthn). Per element:
  **Off**, **Preferred** (default: confirm if the device can, otherwise sign and record it as
  unconfirmed) or **Required** (blocked with a short message if the device has no fingerprint,
  face or PIN unlock).
- When the device can confirm but the signer cancels or the check fails, the signature isn't
  accepted: the pad stays open with a message, to try again or cancel (Preferred and Required
  alike). Without a provider, Preferred signs and records the signature as unconfirmed, and
  Required is blocked with a message that explains the missing setup. Only a record with the status
  `confirmed` accepts the signature; anything else from the provider counts as a failed check.
- Real proof needs the host's server to issue and verify the challenge. The demo provider runs in
  the browser only, as a gate: it registers the device the first time and then asks for its
  fingerprint, face or PIN. It lives in the demo, not the plugin. A cancel and a credential that
  no longer exists fail the same way, so the demo's Filler page has **Forget this device**, which
  clears the stored credential so the next signature registers again.
- Signatures are visual only. **Legally binding e-signatures** (audit trail, timestamps,
  certificates) are on the roadmap. This is noted in the README roadmap and on the signature class,
  not in the UI.

## 11. Storage and versions

- The host implements `ITemplateStore` and `IAssetStore`. The plugin stores asset references,
  never file bytes, in templates and documents.
- `IAssetStore.read()` returns a stored file so export can inline it into the print HTML.
- The store assigns version numbers. `TemplateRepository` saves, loads and restores through it;
  `MemoryTemplateStore` is an in-memory store for tests and prototypes.
- The host may implement `IDocumentStore` to keep filled documents, drafts included, so a filler can
  resume a draft. `DocumentRepository` saves, loads, lists and discards drafts through it; a stored
  completed document is never saved over or deleted. `MemoryDocumentStore` is the in-memory
  version. Completed documents also go to the host through the filler's `(completed)` output.
- Every save creates a new immutable template version. A filled document is pinned to the version it
  was filled from. Restoring an old version saves it as a new version.
- Every template carries `schemaVersion` (`DOCUMENT_SCHEMA_VERSION` in `core`); migration classes
  upgrade older templates as they load.
- The demo keeps its templates, documents and assets in the plugin backend (Floci locally)
  through the HTTP stores. The in-memory stores remain for tests.
- **Personal and public templates** (ticket 13, after phase 4): public templates are read-only and
  come from the plugin (starter templates) and from the host. `<doc-template-library>` lists
  Personal and Public templates in tabs, with search, and opens one in the designer or the filler.
  The first saved change to a public template stores a personal copy (new ID, same name, noting the
  public template and version it came from); filling one as it is needs no copy. How the host
  supplies its public templates is decided when the ticket starts.

### Plugin backend (phase 6)

- The plugin's templates, documents and assets live in the plugin's own AWS resources, apart from
  the host apps' data. The hosts are only the owner's own apps.
- **Sign-in**: one Cognito user pool signs users in for every host app. The HTTP API's JWT
  authorizer checks the access token before a handler runs; the plugin backend has no login code.
- **Membership**: the plugin's own DynamoDB table maps each Cognito user (`sub`) to a company and a
  role (writer, reviewer, admin). Handlers read it on every request, so a changed role or a
  removed user takes effect on the next request. The company comes only from this table, never
  from the request.
- **Company boundary**: every record and asset belongs to one company. Writers in a company share
  its template images as a company image library; another company's users never see them, even
  with the ID.
- **Document assets**: signatures and images uploaded while filling belong to their document. They
  stay out of the company image library and are readable only by those with access to that
  document.
- **Getters only**: reviewers, admins and other parties read records and assets only through the
  authenticated API (`GET /documents/{id}`, `GET /assets/{id}`), checked against the record's
  access. There are no public or signed URLs. `resolveUrl` in the HTTP asset store fetches the
  asset with the token and returns a `blob:` URL, which works only in that browser tab.
- **Uploads** go through the API, which checks the company, the role, the file's format and its
  size before storing it.
- **Storage**: one DynamoDB item per template version (not per element); S3 holds asset bytes under
  company-prefixed keys. The PDF renderer needs no storage access, because the print HTML is
  self-contained.
- **HTTP stores**: `document-builder/http` implements `ITemplateStore`, `IDocumentStore` and
  `IAssetStore` over the API. The host passes a function that returns the current access token;
  a store that gets a 401 asks for a fresh token once and retries.

## 12. Export

- The plugin produces one self-contained print HTML file (CSS, fonts and assets inlined; always light
  mode) and hands it to the host's `IPdfRenderer` (`pdfRenderer` in `provideDocumentBuilder`).
- **Print HTML**: the pages are drawn off-screen with the element views in `print` mode, so the PDF
  matches the filler. Each page is a named `@page` at its own size with no margins. Only the
  plugin's CSS goes in: rules under `.doc-root` (with any token overrides the host made there) and
  the styles of the components drawn. A host's element view therefore uses Angular's default
  (emulated) style encapsulation, or puts its rules under `.doc-root`: with `ViewEncapsulation.None`
  or `ShadowDom` and rules outside `.doc-root`, it prints unstyled. Fonts are inlined as data URLs, only the families, weights,
  styles and character subsets the document uses. Assets are read through `IAssetStore.read()`; an
  asset that can't be read stops the export with an error. An image URL from data is fetched and
  inlined; when the fetch is blocked (CORS or network) the URL stays, so the PDF server can try it.
  Images are inlined from `<img src>` only: a URL in a CSS `background-image` stays a URL, so
  element views show images with `<img>`.
- Page sizes in the PDF are Chrome's: an A4 `@page` prints as 209.89 × 297.01 mm, about 0.1 mm
  off, which is accepted.
- `DocumentExportService` builds the snapshot (`snapshot()`), renders it (`export()`) and saves the
  PDF in the browser (`download()`), with `loading` and `error` signals.
- The filler shows **Download PDF** in its toolbar once the document is completed, when the host
  provides a `pdfRenderer`.
- Reference server `server/pdf-renderer`: TypeScript that Node 24 runs directly (type stripping),
  with no build step and no npm packages at runtime. `npm test` type-checks it first (its own
  `tsconfig.json`, with `erasableSyntaxOnly` so it only uses syntax Node can strip). It drives installed Chrome in headless mode through the
  DevTools protocol over Node's built-in WebSocket, so it waits for fonts and images, uses each
  page's own size and prints no header or footer. `POST /render` turns print HTML into a PDF;
  `POST /rasterize` turns a PDF into page images with their sizes. The README covers Gotenberg
  (Docker) for production, as written from the Gotenberg 9 docs.
- **PDF import**: the reference server's `PageRasterizer` uses poppler (`pdfinfo` for page sizes,
  `pdftoppm` for the images), from the PATH or in the Docker image in `server/pdf-renderer`.
  Checked at the phase 5 start: Chrome renders PDF pages only inside its viewer, and cropping a page
  needs the viewer's private internals, which can change in any release.
- The demo calls the reference server through `HttpPdfRenderer` and `HttpPageRasterizer`, which
  implement the host interfaces.

## 13. Theme

- Light and dark modes. Every colour token uses `light-dark(<light>, <dark>)`, scoped to
  `.doc-root` so it can't clash with the host's variables. Hosts can override any token on
  `.doc-root`.
- `DocRootDirective` (`[docRoot]`) adds `.doc-root`, `data-doc-theme`, `dir` and `lang` to every
  plugin root element. `color-scheme` follows `data-doc-theme`: `system` follows the OS, `light`
  and `dark` force a mode.
- Mode: follows the OS by default; the host can force it with `theme: 'system' | 'light' | 'dark'`
  or `ThemeService.setMode()`. The plugin has no toggle; the demo does.
- The demo's toggle is one light/dark button in its header. It starts in the OS mode and follows it
  until clicked; a click forces the other mode, and its icon shows the mode a click switches to.
  The light theme grows out of the button in a circle and shrinks back into it for dark (View
  Transitions API). With reduced motion, or without browser support, the mode changes at once.
- The document page is always white (`--doc-page`), and the PDF always prints light.
- `light-dark()` only accepts colours, so spacing, radius and font tokens are single values.

| Token | Light | Dark |
|---|---|---|
| `--doc-bg` | `#f8f5ef` | `#222831` |
| `--doc-surface` | `#fff` | `#2c323b` |
| `--doc-surface-alt` | `#efe7d8` | `#393e46` |
| `--doc-border` | `#dfd0b8` | `#4b515b` |
| `--doc-text` | `#222831` | `#f8f5ef` |
| `--doc-text-soft` | `#393e46` | `#dfd0b8` |
| `--doc-text-muted` | `#6b6255` | `#b5aa98` |
| `--doc-accent` | `#948979` | `#948979` |
| `--doc-button-bg` | `#222831` | `#dfd0b8` |
| `--doc-button-text` | `#f8f5ef` | `#222831` |
| `--doc-page` | `#fff` | `#fff` |

Contrast notes: `--doc-accent` is 3.2:1 on the light background and only for icons, outlines and
large text. `--doc-border` is 1.4:1, so form controls use `--doc-accent` for their border.

- Fonts bundled as local files through `@fontsource`: Inter (sans), Source Serif 4 (serif),
  JetBrains Mono (mono). Nothing is fetched from a font CDN.

## 14. Internationalisation

- Our own runtime `TranslationService` (no i18n package, no per-language builds). The plugin ships
  English in `src/lib/i18n/translations/en.json` with flat keys (`common.loading`).
- Hosts add languages or override text with `provideDocumentBuilder({ locale, translations })`.
  Lookup order: full locale (`de-CH`), language (`de`), host English overrides, built-in English,
  then the key itself.
- `{{name}}` placeholders in translations; `docTranslate` pipe in templates.
- `setLocale()` switches language at runtime; invalid tags fall back to English.
- Dates, numbers and currency are formatted with `Intl` for the active locale.
- Right-to-left: `direction` is derived from the language and applied as `dir` on plugin roots.
  Styles use logical properties. RTL testing comes later.

## 15. Coding rules

From the global rules, applied here:

- No AI attribution anywhere.
- No `any`.
- No ternary operator (`? :`) in templates or code; use `@if`/`@else`, `@switch`, class bindings or
  `if`/`else`. `??` and `?.` are fine.
- Check `**/*.helper.ts` before writing a function; ask before adding a reusable function to a
  helper file.
- Styling: the plugin's main stylesheet classes and mixins first, component classes last; no
  `::ng-deep`, no `!important`; colours only through `var(--doc-*)`.
- Check `src/lib/shared/components/` for a generic component before building one; ask before
  building a new generic component.
- When a change alters a touched component's layout, add a plain-CSS resize transition inside
  `prefers-reduced-motion: no-preference`.

Project choices:

- **One declaration per file**, in kind folders inside each area folder:
  `interfaces/` (`IName`, `*.interface.ts`), `types/` (`*.type.ts`), `model/` (`*.model.ts`),
  `data/` (UPPER_SNAKE consts, `*.data.ts`), `enums/` (`*.enum.ts`). In the library the area folders
  are `src/lib/<area>/`, `src/lib/shared/` for shared code and `core/src/` for the core. In the demo
  they are `src/app/modules/<area>/`, and stand-ins shared by demo specs are in
  `src/app/testing/`.
- **No barrel files.** Internal code imports by direct file path. The only re-export files are the
  package entry points (`src/public-api.ts`, `core/src/public-api.ts`), which the package format
  requires.
- **Icons**: all icons live in `src/lib/shared/icons/custom-icons.ts` (one `const` per icon, named
  `doc` + PascalCase, registered in `customIcons`), rendered with `ng-icon`. SVGs follow the icon
  rules (20×20 `viewBox`, `currentColor`, shared attributes on the root, no metadata). Shapes are
  adapted from Lucide (ISC). This file is the one exception to one-declaration-per-file, because
  the icon rule keeps every icon in it.
- **URL query params**: plugin filters and search sync to the URL only when the host sets
  `urlSync: true`. The plugin has none yet: `urlSync` comes with the template library's search and
  tabs in ticket 13. The demo's Templates page always keeps its search, sort and documents filter
  in the URL, and its Designer page keeps the open template in `?template=<id>`.
- **Styles**: the plugin's main stylesheet is `styles/document-builder.scss`; mixins live in
  `styles/*.mixins.scss`, one concern per file, loaded with namespaced `@use`. Every global rule is
  scoped to `.doc-root` so host elements are never restyled. The demo's `src/styles.scss` includes
  the plugin stylesheet the way a host would.
- **No helper files**, in the core or the Angular code: shared logic lives in class methods, such
  as the page geometry, snapping, and move and resize interactions in `src/lib/shared/model/`,
  which the designer and the filler share. Rotation is designer-only and stays in
  `src/lib/designer/model/`.
- **Generic components** in `src/lib/shared/components/`: icon button, number field, colour field,
  toggle switch, dialog (native `<dialog>`), bottom sheet (native `<dialog>`, for phones), popover
  (the Popover API: non-modal, next to an anchor, on screen, closed by Escape or a press outside,
  focus back to the anchor) and loading indicator. `select`, `input` and `textarea` stay native and
  take the main stylesheet's styles.

## 16. Dependencies

Approved: `@ng-icons/core`, `@fontsource/inter`, `@fontsource/source-serif-4`,
`@fontsource/jetbrains-mono`, and `@types/node` as a dev dependency for type-checking the PDF
server only (its version follows the Node major in `.nvmrc`). Everything else is written in this repo, including the pointer
engine, signature pad, barcode encoders and PDF server. Angular's own scaffold packages (CLI, build,
Vitest, jsdom, TypeScript, Prettier) come with the workspace. Declined: `pdfjs-dist`, `bwip-js`,
`puppeteer`.

## 17. Process

- One GitHub issue per phase; branch per feature off `develop`:
  `feature/ticket-<n>-<slug>`, `styling/…`, `bugfix/…`, `hotfix/…`.
- Pull request into `develop` per phase. Work stops after each phase for review.
- Conventional Commits (`feat(core): …`), no AI attribution.
- Each feature has a context file `docs/features/ticket-<n>-<slug>.md` with a change log updated on
  every commit, and an entry in [`docs/features/README.md`](features/README.md).

| Phase | Issue | Branch |
|---|---|---|
| 1. Setup base | [#1](https://github.com/Ariel-Tr/document_builder/issues/1) | `feature/ticket-1-setup-base` |
| 2. Core model | [#2](https://github.com/Ariel-Tr/document_builder/issues/2) | `feature/ticket-2-core-model` |
| 3. Designer | [#3](https://github.com/Ariel-Tr/document_builder/issues/3) | `feature/ticket-3-designer` |
| 4. Filler | [#4](https://github.com/Ariel-Tr/document_builder/issues/4) | `feature/ticket-4-filler` |
| 5. Export | [#5](https://github.com/Ariel-Tr/document_builder/issues/5) | `feature/ticket-5-export` |
| 6. Demo and docs | [#6](https://github.com/Ariel-Tr/document_builder/issues/6) | `feature/ticket-6-demo-and-docs` |

## 18. Roadmap (not in v1)

- Legally binding e-signatures (audit trail, timestamps, certificates) and server-verified device
  confirmation
- Rich text
- Repeating rows and tables
- Conditional watermarks
- Align/distribute and grouping in the designer
- JSON Schema converter for the data schema
- Playwright end-to-end tests
- Right-to-left testing
- Full screen-reader support in the designer
- Publishing the npm package

## Changes to this record

| Date | Change |
|---|---|
| 2026-12-14 | Created from the design session. Phase 1 added the structure, file naming, icon-file exception and style-scoping choices in sections 2, 3 and 15. |
| 2026-12-16 | Phase 1 review: confirmed 2016 file naming, the icon-file exception, `public-api.ts` as the only re-export files and flat translation keys. Formatting switched to tabs (section 2). |
| 2026-12-16 | Phase 2: core model refinements recorded in sections 5, 6 and 11 (element state, z-order, single barcode type, template-level watermarks, gesture merging, loading rules, `I`-prefixed host interfaces, repository and memory store). Open for review. |
| 2026-12-16 | Phase 2 review: every refinement confirmed. Added the confirmed defaults (section 7), image URL rule (section 6) and `IAssetStore.read()` (section 11). No helper files in the core. |
| 2026-12-16 | Phase 2 review: drafts can be resumed. Added `IDocumentStore`, `documentStore` config and the filler's `[documentId]` and `[document]` inputs (sections 5 and 11). When drafts are saved is decided in phase 4. |
| 2026-12-16 | Drafts save automatically and through a **Save draft** button (section 9). |
| 2026-12-17 | Phase 3 start: element views, phase 3 config options, missing-store behaviour and `hasUnsavedChanges` (sections 5 and 6); `visibleWhen` and imported page sizes (section 6); designer layout, adding elements, defaults, shortcuts, movable areas, tab order and Generate from data (section 8); no helper files in the Angular code and the generic components (section 15). |
| 2026-12-21 | Phase 3 review: the palette drag shows the element where it will land (section 8); one spec per class and shared test setup in `src/lib/testing/` (section 2). |
| 2026-12-21 | Phase 3 review: host upload limit and file checks for every upload (sections 5 and 7). |
| 2026-12-21 | Phase 3 review: an element stays inside its movable area (section 8). |
| 2026-12-21 | Phase 3 review: `shownValue` on property descriptors; a text border style starts at 1 pt (section 6). |
| 2026-12-21 | Phase 3 review: imported page images keep their proportions (section 6). |
| 2026-12-21 | Phase 3 review: clicked palette items stack below the lowest element (section 8). |
| 2026-12-21 | Phase 3 review: optional `currency` on field definitions (section 6). |
| 2026-12-22 | Phase 3 review: the demo's Designer page keeps the open template in the URL; abstract base classes and error classes in the one-spec rule (sections 2 and 15). |
| 2026-12-22 | Demo theme toggle (#11): one light/dark button with a circle reveal (section 13); shared demo test stand-ins in `src/app/testing/` (section 15). |
| 2026-12-23 | Phase 4 start: filler config, outputs and missing-store behaviour (section 5); filling on desktop and phones, required fields, movable elements, version pinning, drafts and Complete (section 9); the signing pad and failed confirmations (section 10); the bottom sheet and shared pointer interactions (section 15). |
| 2026-12-23 | Personal and public templates planned for ticket 13 (section 11). |
| 2026-12-23 | Phase 4 review: upload limits in KB, the open document and `(draftSaved)` (section 5); refused dates, snapping while moving and new `[data]` (section 9); the signature image size, what counts as confirmed and the demo's Forget this device (section 10). |
| 2026-12-23 | Phase 4 WCAG 2.2 AA audit: the designer's tab order numbers fillable elements only (section 8); the Move panel, movable elements in tab order and focus after Complete (section 9); the popover generic component (section 15). |
| 2026-12-24 | Phase 5 start: `pdfRenderer` (section 5); the print HTML, the export service, Download PDF in the filler, the server in TypeScript over the DevTools protocol, and poppler for PDF import after the Chrome check (sections 3 and 12). |
| 2026-12-24 | Phase 5 review: `@types/node` approved as a dev dependency for type-checking the PDF server (sections 12 and 16). |
| 2026-12-24 | Phase 5 review answers: host element views print styled only with emulated encapsulation or rules under `.doc-root`; images inlined from `<img src>` only; Chrome's A4 size accepted; the Gotenberg section stays as written from its docs (section 12). |
| 2026-12-24 | Phase 6 start: `urlSync` moved to ticket 13 with the template library, and the demo's Templates page (sections 5 and 15). |
| 2026-12-30 | Phase 6 adds the plugin backend: AWS (HTTP API, Lambda, DynamoDB, S3, Cognito) run locally in Floci and created with Terraform; one Cognito pool for the owner's apps; membership in the plugin's own table; the company as the boundary; getters only, no public or signed URLs; HTTP stores in `document-builder/http`; the demo uses them in place of IndexedDB (sections 2, 3, 5 and 11). |
