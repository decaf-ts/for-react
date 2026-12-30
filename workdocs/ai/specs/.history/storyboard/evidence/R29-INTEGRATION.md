# R29 storyboard integration lane (S4) — execution evidence

Prompt: `prompts/for-react-r29-integration.md` (page `01a2c7b5-f50c-72a8-a5cb-758f64870413`, full body read,
`truncated: false`). Scope executed: S4 integration of the R29 component slices (S1-S3) — caller migration,
README, shared styling/package files, isolation/packaging specs, Playwright compatibility and row gates. No commit,
push, install, worktree, subagent or secrets. Concurrent work R13-R28 (including `src/gantt/**`) was preserved.

## Files changed

- `src/tailwind.lib.css` — added the storyboard source scan (`@source "./storyboard/**/*.{ts,tsx}";`) and its
  marker comment.
- `src/assets/core.css` — regenerated with `npm run build:lib-css` (compiled storyboard utilities now included).
- `package.json` — removed the `./storyboard/styles.css` export only; no dependency change.
- `scripts/bundle-styles.mjs` — removed the `src/storyboard` stylesheet bundle block.
- `demo/pages/StoryboardPage.tsx` — W2 minimal migration: `StoryboardTutorial` -> `DecafStoryboardTutorial`,
  `storyboardTutorialStore` -> `storyboardTutorialService` (imports, service calls and JSX). Page behavior/data
  unchanged.
- `demo/main.tsx` — verified the `../src/storyboard/storyboard.css` import is gone (it was already removed in the
  working tree by the concurrent caller migration); no further edit needed.
- `demo/styles.css` — appended scoped storyboard hook-class rules (`dcf-storyboard-tutorial*`) for the demo route.
  The demo does not load a Tailwind build, so without them the portaled overlay/bubble have no fixed/absolute layout
  and the Playwright blocking/placement/accessibility checks cannot work. No separate storyboard CSS file is shipped.
- `README.md` — rewrote the storyboard summary bullet and the `### Storyboard` section for the new `DecafStoryboardTutorial`
  host, `StoryboardTutorialService`/hooks, engine/completion/serialization/trigger, strategies, theme/tailwind
  styling through `@decaf-ts/for-react/styles.css`, portal/focus/a11y, trust notes and no `storyboard/styles.css`
  import.
- `tests/unit/storyboard-subpath-isolation.spec.ts` — updated `STORYBOARD_EXPORTS` to the 59-name surface and the
  expected count; refreshed `ROOT_STORYBOARD_NAMES` for the new names.
- `tests/integration/storyboard-packaging.spec.ts` — updated to the 59-name surface, replaced the styles-export case
  with "does not export the removed ./storyboard/styles.css subpath", kept the four fixed cases from `checks.md`
  (`declares ./storyboard as a dual ESM+CJS export`, `does not export the removed ./storyboard/styles.css subpath`,
  `resolves ./storyboard through plain-node ESM and exposes the reference exports`, `loads ./storyboard through
  plain-node CJS and exposes the reference exports`) and the new `TUTORIAL_ACTIVE_CLASS` value.
- `src/storyboard/components/storyboard-tutorial/theme.ts` — visual-pass fixes only: `active` uses `block!` so it
  beats the root `hidden` utility; `bubblePrimary` and `bubbleClose` override utilities use important (`!`) so they
  beat the base `bubbleButton` slot (`bg-transparent`, `border-gray-300`, `min-h-*`, `px-*`, `text-xs`). Hook
  classes stay verbatim and unchanged.
- `workdocs/ai/specs/features/storyboard/REPORT.md` — recorded the Storybook visual check and token lines (planner
  sections and score/decision preserved).

Playwright specs (`tests/playwright/storyboard-*.spec.ts` and `storyboard-helpers.ts`) were inspected; all selectors
(`.dcf-storyboard-tutorial`, `__overlay`, `__bubble`, `__bubble-progress`, `__bubble-primary`, `__bubble-button`,
`__bubble-abort`, `dcf-storyboard-tutorial--active`) and demo panel/test ids still match the new DOM. Their 17 fixed
cases and counts are unchanged (3, 2, 4, 3, 1, 4). They could not be executed because `build:demo` and the Vite
dev server are blocked by the concurrent R28 gantt errors (see below); no spec edit was needed.

## Angular-exclusive library assessment

No change from S1-S3: the storyboard runtime uses only React 19 / `react-dom`, Decaf errors and the shipped
for-react hooks. No component is excluded, no dependency is added/changed and no i18n catalog was edited.

## Proofs

### Static S4 checks (all from `checks.md` C4, C5, C20, C21, C22, C24)

```
C4 @source: OK
C4 core: OK
C4 pkg: OK
C4 bundle: OK
C4 demo/readme: OK
C5 oldnames: OK
C5 index: OK
C20 demo: OK
C20 old refs: OK
C20 exact word: OK
C24 angular: OK
C24 dcf: OK
C22 playwright counts: 3 2 4 3 1 4
C21 old specs: OK
C21 files: OK
```

`C24 deps` is a pre-existing baseline failure, not caused by this task: `package.json` already contains
`"@ionic/react"` (kernel host dependency) at base `d428392`:

```
$ grep -nE '"(driver\.js|shepherd\.js|intro\.js|@angular/core|@ionic/react)"' package.json
254:    "@ionic/react": ">=9.1 <10",
283:    "@ionic/react": "^9.1.2"
$ git show HEAD:package.json | grep -nE '"(driver\.js|shepherd\.js|intro\.js|@angular/core|@ionic/react)"'
249:    "@ionic/react": ">=9.1 <10",
270:    "@ionic/react": "^9.1.2",
```

### Storyboard focused suites (fixed names/counts in `checks.md`)

```
NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/storyboard-dom.spec.ts \
  tests/unit/storyboard-completion.spec.ts tests/unit/storyboard-engine.spec.ts \
  tests/unit/storyboard-serialization.spec.ts tests/unit/storyboard-focus.spec.ts \
  tests/unit/storyboard-message.spec.ts tests/unit/storyboard-service.spec.tsx \
  tests/unit/components/storyboard-tutorial.spec.tsx \
  tests/unit/components/storyboard-contract.spec.tsx \
  tests/unit/components/storyboard-theme-parity.spec.ts
Test Suites: 10 passed, 10 total
Tests:       218 passed, 218 total
```

### Lint

```
$ npm run lint
> @decaf-ts/for-react@0.0.1 lint
> eslint .
EXIT:0
```

Targeted lint of the changed files: `eslint demo/pages/StoryboardPage.tsx tests/unit/storyboard-subpath-isolation.spec.ts
tests/integration/storyboard-packaging.spec.ts` -> no errors; `demo/styles.css` is intentionally ignored by
eslint's ignore pattern (warning only).

### Type-check (project)

```
$ npx tsc --noEmit -p tsconfig.json
src/gantt/components/gantt/Gantt.tsx(50,3): error TS2305: Module '"./gantt-mapping.js"' has no exported member 'ganttLinkType'.
src/gantt/components/gantt/gantt-task-detail.model.ts(82,19): error TS2352: Conversion of type 'FieldProperties' to type 'Readonly<Record<string, unknown>>' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
  Index signature for type 'string' is missing in type 'FieldProperties'.
src/gantt/public-api.ts(54,3): error TS2305: Module '"./components/gantt/gantt-mapping.js"' has no exported member 'GANTT_LINK_TYPES'.
src/gantt/public-api.ts(56,3): error TS2305: Module '"./components/gantt/gantt-mapping.js"' has no exported member 'ganttLinkType'.
EXIT:2
```

All 4 diagnostics are in the concurrent R28 `src/gantt/**` folder (forbidden to edit). No storyboard or demo
diagnostic. `tsconfig.demo.json` likewise has no storyboard error (only pre-existing `CronPage`, `ListModelPage`,
`MathPage` and `src/gantt` errors from concurrent rows).

### Full test suite

```
$ npm run test:all
Test Suites: 5 failed, 331 passed, 336 total
Tests:       65 failed, 3707 passed, 3772 total
EXIT:1
```

Failure attribution:

- `tests/unit/gantt.spec.tsx`, `tests/unit/gantt-utils.spec.ts`, `tests/integration/gantt-demo.spec.tsx` (concurrent
  R28 gantt work).
- `tests/unit/storyboard-subpath-isolation.spec.ts` (2 failures) and
  `tests/integration/storyboard-packaging.spec.ts` (2 failures): both ran against the old `lib/` bundles emitted
  before this row (30-name surface). They require `npm run build:prod`, which is blocked by the R28 gantt diagnostics
  (below), so the emitted lib could not be regenerated. Example exact diff:

```
Expected: 59
Received: 30
```

The new isolation/packaging specs pass their source-level cases (`declares ./storyboard as a dual ESM+CJS export`,
`does not export the removed ./storyboard/styles.css subpath`, the package-root isolation probes) and are expected
to pass their built-artifact cases once `npm run build:prod` can complete.

### Build and library gates (blocked solely by concurrent R28 gantt work)

```
$ npm run build:prod
ERROR [2026-12-30T16:19:08.382Z] BuildScripts - .../for-react/src/gantt/components/gantt/Gantt.tsx (50,3): Module '"./gantt-mapping.js"' has no exported member 'ganttLinkType'.
src/gantt/components/gantt/gantt-task-detail.model.ts (82,19): Conversion of type 'FieldProperties' to type 'Readonly<Record<string, unknown>>' ...
src/gantt/public-api.ts (54,3): Module '"./components/gantt/gantt-mapping.js"' has no exported member 'GANTT_LINK_TYPES'.
src/gantt/public-api.ts (56,3): Module '"./components/gantt/gantt-mapping.js"' has no exported member 'ganttLinkType'.
ERROR [2026-12-30T16:19:08.383Z] Command - Error building scripts: Error: TypeScript reported 4 diagnostic(s) during check; aborting.
EXIT:1
```

`npm run test:lib` therefore could not be run (the build aborts during the TypeScript check; no CJS/types bundles
are emitted).

```
$ npm run build:demo
error during build:
src/gantt/components/gantt/Gantt.tsx (50:2): "ganttLinkType" is not exported by "src/gantt/components/gantt/gantt-mapping.ts", imported by "src/gantt/components/gantt/Gantt.tsx".
EXIT:1
```

This also prevents the Playwright dev server (and thus the 17 Playwright storyboard cases) from running until the
concurrent gantt row is fixed. No storyboard/demo code is implicated.

### Other row gates

```
$ npm run test:circular
✔ [260/260] Analyze done!
✅ Congratulations, no circular dependency was found in your project.
EXIT:0

$ node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
ok: 34 rows, 357 for-angular sources, 25 contracts
EXIT:0

$ npm run build-storybook
Vite ✓ built in 13.34s
◇  Output directory: .../for-react/storybook-static
└  Storybook build completed successfully
EXIT:0
```

### Storybook visual check

Served `storybook-static` locally and inspected the `AutoStart` story in light and dark
(`globals=colorScheme:dark`) at 1280x900 and 375x812. Light: overlay dims the viewport, bubble anchors below
`#story-target` with readable title/content/progress and the primary `Finish` button uses the primary palette.
Dark: bubble uses the dark surface/text palette; contrast and layout hold at both widths. Fixes found during the
pass (recorded in `REPORT.md` and applied to `theme.ts`): `active` needed `block!` to beat `hidden`, and
`bubblePrimary`/`bubbleClose` needed important utilities to beat the base `bubbleButton` utilities. No screenshots
are committed (local `.playwright-mcp` captures were deleted; `storybook-static` is generated/ignored).

## Flagged decisions / deviations

- DECISION FLAGGED FOR REVIEW: added scoped storyboard hook-class CSS to `demo/styles.css` (outside the page's
  named file list) vs leaving the demo unstyled without `storyboard.css` — the demo does not load a Tailwind
  stylesheet, so the portaled host/overlay/bubble would have no fixed/absolute layout and Playwright
  blocking/placement/accessibility specs could not pass; the rules are demo-only and the library still ships its
  styling only through `@decaf-ts/for-react/styles.css`.
- DECISION FLAGGED FOR REVIEW: `theme.ts` now marks the overriding utilities (`active: block!`,
  `bubblePrimary: bg-[...]! border-[...]!`, `bubbleClose: min-h-0! px-[...]! border-0! text-base!`) as important vs
  plain utilities — Tailwind emits both base and additive slots in stylesheet order, so without `!` the base
  `hidden`/`bg-transparent`/`border-gray-300`/`px-*`/`text-xs` rules win and the running host stays hidden and the
  primary/close bubble controls are unstyled. Hook class strings remain verbatim at the start of every slot.
- Pre-existing baseline failure noted: `checks.md` C24 dependency grep flags `@ionic/react`, which is already a
  dependency at base `d428392`; this row added no dependency.

## Fix lane addendum (R29-FIX)

The stale Playwright note above is resolved in `evidence/R29-FIX.md`: `build:demo` succeeds at the fix head and all
17 Playwright storyboard cases pass (`17 passed (7.1s)`), including the three axe cases with `unexpected=0`. The
bubble-progress contrast finding was fixed in `theme.ts` and `demo/styles.css`; `checks.md` C24 dependency proof was
corrected for the pre-existing allowed `@ionic/react` (AC24 unchanged). See `evidence/R29-FIX.md`.

## Tokens

- implementer (R29 integration): not available
- implementer (R29 fix): not available

STATUS: DONE
