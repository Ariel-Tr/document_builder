# Document Builder

An Angular 22 plugin for designing document templates, filling them with data, signing and
exporting to PDF, plus a demo host app.

## Before you start

1. Read [`docs/DESIGN.md`](docs/DESIGN.md). It records every agreed decision. Don't change a decision
   without asking; when one changes, update `DESIGN.md` in the same commit.
2. Read the context file for the feature you're working on in [`docs/features/`](docs/features/README.md).
3. Work on that feature's branch. Stop at the end of each phase for review.

## Environment

- `nvm use` first: this repo needs Node 24 (`.nvmrc`). Don't change the machine's nvm default.
- Use the workspace CLI (`npx ng …` or the npm scripts), never the global Angular CLI (it's 18).
- `npm start` serves the demo, `npm test` runs every unit test once, `npm run build` builds the
  library then the demo.

## Git

- Branches off `develop`: `feature/ticket-<n>-<slug>`, `styling/ticket-<n>-<slug>`,
  `bugfix/ticket-<n>-<slug>`, `hotfix/ticket-<n>-<slug>`. `<n>` is the GitHub issue number.
- Conventional Commits (`feat(core): …`, `fix(designer): …`), with `Refs #<n>` in the body.
- No AI attribution anywhere: no co-author trailers, "generated with" lines or tool credits in
  commits, PRs, code or docs.
- With every commit, add a line to the feature file's change log (date, commit, change) and keep its
  key files, open questions and status current. Update the status in `docs/features/README.md`.
- Pull requests go into `develop`.

## Code rules

The full list is in [DESIGN.md §15](docs/DESIGN.md#15-coding-rules). The ones most often missed:

- `document-builder/core` must never import from `@angular/*`.
- One declaration per file in kind folders (`interfaces/`, `types/`, `model/`, `data/`, `enums/`)
  inside each area folder. No barrel files; only the `public-api.ts` entry points re-export.
- No `any`. No ternary operator; use `@if`/`@else`, class bindings or `if`/`else`.
- Check `**/*.helper.ts` before writing a function; ask before adding to a helper file.
- Styles: main stylesheet classes and `styles/*.mixins.scss` first, component classes last. Colours
  only through `var(--doc-*)`. Everything global is scoped to `.doc-root`. No `::ng-deep`, no
  `!important`.
- Icons: add to `src/lib/shared/icons/custom-icons.ts` (check for a similar one first), render with
  `ng-icon`.
- Check `src/lib/shared/components/` for a generic component first; ask before building a new one.
- New packages need approval. The approved list is in DESIGN.md §16.
- User-facing plugin text goes through `TranslationService` / `docTranslate` with keys in
  `en.json`.
