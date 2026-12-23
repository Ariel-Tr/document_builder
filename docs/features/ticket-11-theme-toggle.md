# Ticket 11: Theme toggle

| | |
|---|---|
| Issue | [#11 Demo: animated light/dark theme toggle](https://github.com/Ariel-Tr/document_builder/issues/11) |
| Branch | `styling/ticket-11-theme-toggle` |
| Status | In review |

## Goal

Replace the demo header's theme dropdown with one animated light/dark button, modelled on
[this shot](https://dribbble.com/shots/23756585-Light-Dark-mode-button-animation).

## Scope

- [x] One button in the demo header instead of the System/Light/Dark dropdown
- [x] Starts from the OS mode (the `system` default) and follows OS changes until clicked
- [x] A click forces the other mode (`light` or `dark`)
- [x] The icon shows the mode a click switches to: a sun in dark mode, a moon in light mode; the sun turns into the moon and back
- [x] The light theme spreads out from the button in a circle when switching to light, and shrinks back into it when switching to dark
- [x] Pressing the button fills it with a circle, as in the shot
- [x] Instant switch with reduced motion or in browsers without view transitions
- [x] Accessible name says what a click does ("Switch to light mode")
- [x] Unit tests for each behaviour

## Decisions that apply

- [Theme](../DESIGN.md#13-theme)
- [Coding rules](../DESIGN.md#15-coding-rules)

## What the reference shows

Read frame by frame from the shot's video (4.4 seconds, looping):

- A rounded square button with a thin border, the same colour as the page behind it.
- In dark mode it shows a sun; in light mode, a moon.
- Pressing it fills it with a circle.
- On the switch, the sun turns and shrinks away while the moon turns in. A circle of the light page
  grows out of the button, half see-through at first, and covers the screen in about 0.3 seconds,
  speeding up as it grows.
- Switching back plays the same thing in reverse: the light page shrinks back into the button.

## How it works

- `ThemeToggleComponent` reads `ThemeService.mode()`. While the mode is `system` it shows the OS
  mode, read from `prefers-color-scheme` and kept up to date. A click calls `setMode()` with the
  other mode, so the OS no longer changes it.
- `ThemeReveal` runs the switch inside `document.startViewTransition()`. The update renders at once
  (`ApplicationRef.tick()`), so the new page is captured in the new mode. It then animates a
  `clip-path` circle on one page snapshot: the new one growing for light, the old one shrinking for
  dark. The animation holds its last frame until the transition ends, then is cancelled; without
  the hold, the light page flashed for a frame after shrinking to dark, and without the cancel, the
  held frame landed on the next switch's snapshot.
- `src/styles.scss` turns off the default cross-fade while `data-theme-reveal` is on the page root,
  puts the old snapshot on top when shrinking, and keeps the button (its own
  `view-transition-name`) on top of both, live, so its icon turns during the reveal.
- Colours come from the `--doc-*` tokens: the button uses the header surface, `--doc-border` for
  its frame (the icon, not the frame, marks the control) and `--doc-surface-alt` for the press
  circle.

## Key files

| File | What it is |
|---|---|
| `src/app/modules/theme/theme-toggle.component.ts` | The header button: OS mode, click, label |
| `src/app/modules/theme/model/theme-reveal.model.ts` | `ThemeReveal`: the view transition and circle animation |
| `src/app/modules/theme/data/theme-reveal-steps.data.ts` | Grow for light, shrink for dark |
| `src/app/modules/theme/interfaces/theme-reveal-step.interface.ts` | `IThemeRevealStep` |
| `src/app/modules/theme/types/color-mode.type.ts` | `ColorMode`: `light` or `dark` |
| `src/styles.scss` | View transition styles for the reveal |
| `src/app/testing/model/media-query-stub.model.ts` | `matchMedia` stand-in for jsdom |
| `src/app/testing/model/view-transition-stub.model.ts` | `startViewTransition` stand-in for jsdom |
| `src/app/testing/model/animation-stub.model.ts` | `Animation` stand-in for jsdom |

Paths in this table are relative to `projects/demo/`.

## How to check it

```sh
nvm use
npm test          # demo: 5 spec files, 23 tests
npm run build
npm start         # click the button at the top right of the header
```

Checked in headless Chrome with animations slowed down: the circle grows from the button to light
and shrinks back into it to dark, the icon turns during the reveal, reduced motion switches at
once, and the console stays clean.

Checked again frame by frame after the flash fix: over 10 light and dark round trips, a point far
from the button goes dark once and stays dark (it flashed light in 5 of 5 runs before), the switch
to light shows no blank canvas, and no animations are left behind.

## Change log

| Date | Commit | Change |
|---|---|---|
| 2026-12-22 | `96716fb` | Theme dropdown replaced by the animated light/dark toggle; `DESIGN.md` sections 13 and 15 |
| 2026-12-22 | docs commit | This file and the features index |
| 2026-12-22 | `e08ed56` | Fix: the light page no longer flashes after the switch to dark; `AnimationStub` for the specs |
| 2026-12-22 | docs commit | This file: the flash fix |
| 2026-12-23 | docs commit | Rebased onto `develop` after #10: the toggle sits right of the page links; commit hashes above updated |

## Open questions

1. The forced mode isn't remembered: a reload goes back to the OS mode, as the dropdown did.
   Should the demo keep the choice in `localStorage`?
2. Timing: the reveal takes 0.4 seconds and the icon turn 0.4 seconds, a little slower than the
   shot's 0.3 seconds, because the circle has further to go on a wide screen. Keep, or match the
   shot?

Answered (2026-12-23):

1. Merge order: rebase this branch onto `develop` after #10. Done; the header keeps #10's page
   links with the toggle on the right.
