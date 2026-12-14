# document_builder

A custom document builder with the end goal of being able to save and adapt it from the cloud.

It's an Angular plugin for designing document templates with drag and drop, filling them with data
at runtime, signing them and exporting them to PDF. The host app supplies storage and any backend
work through interfaces, so the plugin itself never calls a server.

## Status

Phase 1 (setup) is done: workspace, theme, fonts, icons and translation foundations. See
[`docs/features/`](docs/features/README.md) for the progress of every phase.

## Getting started

Requires Node 24 (pinned in `.nvmrc`).

```sh
nvm use
npm install
npm start          # demo app on http://localhost:4200
npm test           # unit tests for the library and the demo
npm run build      # builds the library, then the demo
```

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
