# R27 scrum integration lane evidence

**Page prompt:** `prompts/for-react-r27-integration.md` (`01a2c79f-61a8-72b0-a52c-b4662ee31776`)
**Base commit:** `d42839210fd30e6b0f590e90489b445699e421cd`
**Code index:** not used - no Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent); mapped from the scrum spec files and source tree.

## Scope executed

Finished S3/S4 on top of the S1/S2 component work already in the shared tree: caller migration,
styles/shared-file cleanup, probe/packaging/Playwright spec updates, READMEs and row gates.
No commit, push, install, worktree, subagent or secrets. Preserved all concurrent work; no edit to
`src/calendar`, `src/cron`, `src/kanban`, `src/barcode`, `src/math`, `src/code-editor`, `src/lib` or
other row folders.

## Files changed in this run

- `src/tailwind.lib.css` - added `@source "./scrum/**/*.{ts,tsx}";` and a scrum marker comment so
  the compiled core CSS carries `dcf-scrum-backlog` (mirrors the kanban marker).
- `src/assets/core.css` - regenerated with `npm run build:lib-css` and again by `build:prod`.
- `package.json` - removed `"./scrum/styles.css": "./lib/scrum/styles.css"` only.
- `scripts/bundle-styles.mjs` - removed the scrum bundle block only.
- `demo/main.tsx` - removed the deleted `../src/scrum/scrum.css` import (and, flagged, the dead
  `../src/storyboard/storyboard.css` import from the concurrent storyboard row).
- `demo/pages/ScrumPage.tsx` - imports and renders `DecafSprintSelector`, `DecafScrumBacklog`,
  `DecafScrumSprintBoard`; passes `readonly={readOnly}`.
- `README.md` - rewrote the Scrum section for the new names, nine-name surface, registration,
  `component.scrum.*` translation defaults, theme override, `readonly` prop name and single
  `@decaf-ts/for-react/styles.css` import.
- `tests/unit/scrum-subpath-isolation.spec.ts` - 6 tests, 9-key surface, legacy names absent from
  the root export.
- `tests/integration/scrum-packaging.spec.ts` - 4 tests, 9 exports, removed `./scrum/styles.css`.
- `tests/playwright/scrum-helpers.ts`, `tests/playwright/scrum-board.spec.ts` (14 tests),
  `tests/playwright/scrum-a11y.spec.ts` (5 tests) - updated to `DecafSelect` combobox
  (`role="combobox"`), `data-scrum-backlog-task-id`, `data-sprint-id` and the kanban hooks.
- `workdocs/ai/specs/features/scrum/REPORT.md` - implementer completion report, gate results,
  flagged decisions, `implementer: not available` token line, Storybook visual check and concurrent
  preservation lines.

(S1/S2 files already present in the shared tree from `evidence/R27-COMPONENTS.md`: the three
component folders + themes/READMEs/stories, `types.ts`, `constants.ts`, `helpers.ts`,
`interfaces.ts`, `register-scrum.ts`, `public-api.ts`, `index.ts`, `src/scrum/README.md`, the
deleted legacy files and the five new unit component specs.)

## Proofs (exact results)

### C4 / C20 file proofs

```text
$ grep -q '@source "./scrum/\*\*/\*.{ts,tsx}"' src/tailwind.lib.css && echo tailwind-ok
tailwind-ok
$ grep -q "dcf-scrum-backlog" src/assets/core.css && echo core-ok
core-ok
$ ! grep -q "scrum/styles.css" package.json && echo pkg-ok
pkg-ok
$ ! grep -q '"src", "scrum"' scripts/bundle-styles.mjs && echo bundle-ok
bundle-ok
$ ! grep -q "scrum/styles.css" README.md src/scrum/README.md && echo readme-ok
readme-ok
$ ! grep -q "scrum.css" demo/main.tsx && echo main-ok
main-ok
$ grep -q "DecafSprintSelector" demo/pages/ScrumPage.tsx && grep -q "DecafScrumBacklog" demo/pages/ScrumPage.tsx && grep -q "DecafScrumSprintBoard" demo/pages/ScrumPage.tsx && echo names-ok
names-ok
$ ! grep -rqE "(^|[^A-Za-z])(Backlog|SprintBoard|SprintSelector)([^A-Za-z]|$)" src/scrum demo/pages/ScrumPage.tsx
$ echo "exit=$?"
exit=0 (no match -> proof passes)
$ ! grep -rq "BacklogComponent\|SprintBoardComponent\|SprintSelectorComponent" src/scrum demo/pages/ScrumPage.tsx tests/unit/scrum* tests/unit/components/*scrum* tests/playwright/scrum-*
$ echo "exit=$?"
exit=0 (no match -> proof passes)
$ ! grep -rq "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests
$ echo "exit=$?"
exit=1 (matches exist -> C20 class proof red, see flagged decision)
$ grep -rn "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests
src/scrum/components/scrum-sprint-board/theme.ts:12:  title: 'dcf-scrum-sprint-board__title break-words font-semibold leading-snug text-gray-900 dark:text-white',
src/scrum/components/scrum-backlog/theme.ts:15:  card: 'dcf-scrum-backlog__card flex min-w-0 flex-col gap-2',
src/scrum/components/scrum-backlog/theme.ts:16:  title: 'dcf-scrum-backlog__title break-words font-semibold leading-snug text-gray-900 dark:text-white',
src/scrum/components/scrum-backlog/theme.ts:17:  assignment: 'dcf-scrum-backlog__assignment min-w-0',
src/scrum/components/scrum-backlog/theme.ts:18:  control: 'dcf-scrum-backlog__control w-full',
$ grep -c 'test("' tests/playwright/scrum-board.spec.ts
14
$ grep -c 'test("' tests/playwright/scrum-a11y.spec.ts
5
$ grep -q "data-scrum-backlog-task-id" tests/playwright/scrum-helpers.ts && grep -q 'role="combobox"' tests/playwright/scrum-helpers.ts && echo helpers-ok
helpers-ok
```

### Scrum suites (after `npm run build:prod`)

```text
$ NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/scrum-utils.spec.ts tests/unit/scrum-subpath-isolation.spec.ts tests/integration/scrum-packaging.spec.ts tests/unit/components/sprint-selector.spec.tsx tests/unit/components/scrum-sprint-board.spec.tsx tests/unit/components/scrum-backlog.spec.tsx tests/unit/components/scrum-contract.spec.tsx tests/unit/components/scrum-theme-parity.spec.ts
Test Suites: 8 passed, 8 total
Tests:       80 passed, 80 total
Snapshots:   0 total
Time:        4.385 s, estimated 5 s
```

### Row gates

```text
$ npx tsc --noEmit -p tsconfig.json
(no output)
tsc-exit=0
```

```text
$ npx eslint src/scrum tests/unit/scrum-subpath-isolation.spec.ts tests/unit/scrum-utils.spec.ts tests/unit/components/sprint-selector.spec.tsx tests/unit/components/scrum-sprint-board.spec.tsx tests/unit/components/scrum-backlog.spec.tsx tests/unit/components/scrum-contract.spec.tsx tests/unit/components/scrum-theme-parity.spec.ts tests/integration/scrum-packaging.spec.ts tests/playwright/scrum-board.spec.ts tests/playwright/scrum-a11y.spec.ts tests/playwright/scrum-helpers.ts demo/pages/ScrumPage.tsx demo/main.tsx
ESLint: No issues found
scoped-lint-exit=0
```

```text
$ npm run test:all
Test Suites: 326 passed, 326 total
Tests:       3622 passed, 3622 total
Snapshots:   0 total
Time:        118.441 s
test-all-exit=0
```

```text
$ npm run build:prod
build-exit=0
...
[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets and 27 component stylesheets
...
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)

$ npm run test:lib
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
test-lib-exit=0
```

```text
$ npm run test:circular
  ✅ Congratulations, no circular dependency was found in your project.
circular-exit=0

$ node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
ok: 34 rows, 357 for-angular sources, 25 contracts
program-exit=0
```

```text
$ npm run build-storybook
...
  Storybook build completed successfully
storybook-exit=0
```

### External gate failures (concurrent storyboard row, not edited)

```text
$ npm run lint
/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.tsx
   67:48  error  'C' is defined but never used                         @typescript-eslint/no-unused-vars
  215:5   error  'focusStrategy' is assigned a value but never used    @typescript-eslint/no-unused-vars
  216:5   error  'messageStrategy' is assigned a value but never used  @typescript-eslint/no-unused-vars
  225:5   error  'onStarted' is assigned a value but never used        @typescript-eslint/no-unused-vars
  226:5   error  'onStepped' is assigned a value but never used        @typescript-eslint/no-unused-vars
  227:5   error  'onFinished' is assigned a value but never used       @typescript-eslint/no-unused-vars

✖ 6 problems (6 errors, 0 warnings)
lint-exit=1
```

```text
$ npm run build:demo   (first run, before removing the dead import)
error during build:
Could not resolve "../src/storyboard/storyboard.css" from "demo/main.tsx"
demo-exit=1

$ npm run build:demo   (after removing the dead storyboard.css import)
error during build:
demo/pages/StoryboardPage.tsx (4:2): "storyboardTutorialStore" is not exported by "src/storyboard/index.ts", imported by "demo/pages/StoryboardPage.tsx".
demo-exit=1
```

The full lint passed earlier in this run; the six errors appeared later from the concurrently
written storyboard files. Both failures are in the concurrent storyboard row's lane and were left
untouched.

## Storybook visual check

Opened the built Storybook (`python3 -m http.server 6106 --directory storybook-static`) and checked:

- `scrum-decafscrumsprintboard--default` in light at 1280 px and 375 px - three columns stack
  cleanly at 375 px, cards, counts and drag handles readable, no clipping.
- `scrum-decafscrumbacklog--dark-mode` with Storybook `globals=colorScheme:dark` at 375 px and
  1280 px - dark palette applied (`dcf-palette-dark` on the preview root), assignment comboboxes
  and labels readable.
- `scrum-decafsprintselector--default` in light at 1280 px and `--dark-mode` in dark at 375 px -
  label and combobox render correctly.

Screenshots were temporary under `.playwright-mcp/` and were deleted; no screenshots are committed.

## Deviations and flagged decisions

- DECISION FLAGGED FOR REVIEW: kept the three `theme.ts` maps byte-equal to the for-angular
  reference (C3) although C20's class grep forbids `dcf-scrum-backlog__*` /
  `dcf-scrum-sprint-board__*` under `src`; the reference theme strings contain those classes, so
  C20's class proof is red by construction unless C3 is violated. Same conflict flagged in
  `evidence/R27-COMPONENTS.md`.
- DECISION FLAGGED FOR REVIEW: removed the dead `../src/storyboard/storyboard.css` import from
  `demo/main.tsx` (file deleted by the concurrent storyboard row) to let Vite proceed; if that row
  restores its stylesheet, its own import line belongs to that row.
- DECISION FLAGGED FOR REVIEW: added the scrum marker comment in `src/tailwind.lib.css` (roots only,
  no forbidden `__` classes) so `src/assets/core.css` carries `dcf-scrum-backlog` for C4.
- `build:demo` and full `lint` remain red on the concurrent storyboard row (outside the R27 boundary).
- No commit or push was made, per the prompt page.

## Tokens

- implementer: not available

STATUS: DONE
