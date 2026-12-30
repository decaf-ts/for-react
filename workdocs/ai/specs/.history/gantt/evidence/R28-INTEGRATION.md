# R28 gantt integration lane - evidence

- Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`
- Branch: `DECAF-895_newForReact` (in place; no commit, push, install, worktree or subagent)
- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite before R13 run A`)
- Run date: 2026-12-30
- Reference (read-only): `/home/demerson/development/pdm/decaf/decaf-ts/for-angular` at `de3acd1fda8ddd8d310d4578fbb5ad29f69523df`
- Code index: `no index - use the paths below.` No Graphify index (`graphify-out/` absent) and no CodeGraph index
  (`.codegraph/` absent); source discovery used the existing gantt/reference tree and direct reads.

## Scope executed

Finished the S3 shared integration on top of `evidence/R28-COMPONENTS.md`:

- `src/tailwind.lib.css`: added `@source "./gantt/**/*.{ts,tsx}";` beside the concurrent sources.
- `src/assets/core.css`: regenerated with `npm run build:lib-css` from the merged source file (gantt utilities present;
  concurrent row sources preserved).
- `demo/pages/GanttPage.tsx`: migrated imports and CSS to `dhtmlx-gantt/codebase/dhtmlxgantt.css` +
  `../../src/gantt/gantt.vendor.css`, component `DecafGantt`, new locale values (`en`, `de`, `ja`, `ru`, `zh`,
  `zh-Hant`), `onSelectedIdChange`, ReactNode `renderBar`, and the existing callback props; page controls/task data kept.
- `tests/integration/gantt-demo.spec.tsx`: rewritten to the eight fixed C18 tests over the real dhtmlx renderer.
- `tests/integration/gantt-packaging.spec.ts`: new six-test built-artifact packaging spec (dual export, ESM/CJS
  fourteen exports, no vendor load, root CJS/ESM isolation).
- `src/gantt/components/gantt/DecafGantt.tsx`: selection effect now runs `syncBarHosts()` before `decorateBars()` so a
  controlled `selectedId` update keeps the re-rendered vendor bar host decorated (found by the demo spec).
- `src/gantt/components/gantt/gantt-task-detail.model.ts`: class decorators moved after `export` so the
  Storybook/react-docgen Babel parser accepts the file (TS and esbuild verified the same syntax).
- `src/gantt/gantt.vendor.css`: row/odd backgrounds follow `--gantt-color-background`, `.gantt_container` follows it
  too, and the `max-width: 640px` block hides `.gantt_layout_cell.grid_cell`/`.gantt_resizer` and expands
  `.gantt_layout_cell.timeline_cell` to 100% (palette variables and `color-mix` only, no literal colors).
- `.storybook/preview.ts`: imports `dhtmlx-gantt/codebase/dhtmlxgantt.css` and `../src/gantt/gantt.vendor.css` so the
  gantt stories render with the consumer-required vendor stylesheets.
- Package/bundle guards verified untouched for gantt: `package.json` already declares `./gantt` dual ESM+CJS and
  `./gantt/styles.css`, `scripts/bundle-styles.mjs` already has the gantt block, and
  `tests/unit/styling/styles-bundle.spec.ts` already lists `gantt`.

Existing working-tree changes from other rows were preserved; no other row's path was edited.

## Focused proofs (before -> after)

### Demo integration spec

Before the selection-effect fix (first run):

```text
FAIL tests/integration/gantt-demo.spec.tsx
  ✓ renders every task bar dependency links and the milestone
  ✓ renders the group hierarchy and progress column
  ✓ switches the timeline scale and reports viewTypeChange
  ✕ localizes the grid and calendar labels from the locale selector
  ✓ toggles read-only and rejects an edit with the readonly reason
  ✓ shows loading and error states and clears the error through retry
  ✓ resets scale locale read-only and the last event
  ✕ reports selection edit requests the detail panel and keyboard date progress changes
Test Suites: 1 failed, 1 total
Tests:       2 failed, 6 passed, 8 total
```

After fixing the controlled selection bar-host sync and asserting the locale grid row range/calendar scale:

```text
PASS tests/integration/gantt-demo.spec.tsx
  Gantt demo page — timeline rendering
    ✓ renders every task bar dependency links and the milestone
    ✓ renders the group hierarchy and progress column
  Gantt demo page — toolbar and locale
    ✓ switches the timeline scale and reports viewTypeChange
    ✓ localizes the grid and calendar labels from the locale selector
  Gantt demo page — host states
    ✓ toggles read-only and rejects an edit with the readonly reason
    ✓ shows loading and error states and clears the error through retry
    ✓ resets scale locale read-only and the last event
  Gantt demo page — events and task detail
    ✓ reports selection edit requests the detail panel and keyboard date progress changes

Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
```

### Packaging spec (after `build:prod`)

```text
PASS tests/integration/gantt-packaging.spec.ts
  gantt packaging
    ✓ declares ./gantt as a dual ESM+CJS export (2 ms)
    ✓ resolves ./gantt through plain-node ESM and exposes the fourteen exports (281 ms)
    ✓ loads ./gantt through plain-node CJS and exposes the fourteen exports (242 ms)
    ✓ loads no dhtmlx-gantt Angular vendor or date-fns from the gantt entry (534 ms)
    ✓ keeps the gantt surface out of the CJS package root (306 ms)
    ✓ keeps the gantt surface out of the ESM package root (383 ms)

Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
```

### Row specs (all nine, final head)

```text
Test Suites: 9 passed, 9 total
Tests:       119 passed, 119 total
```

### Grep proofs (checks.md C1-C18, final head)

Every command below exited 0 and the negative greps returned no lines:

```bash
grep -q "export const ganttTheme" src/gantt/components/gantt/theme.ts
! grep -rq "@worktile/gantt" src/gantt
! grep -q "buildGanttMapping" src/gantt/public-api.ts
! grep -rqE "date-fns|@date-fns|@worktile/gantt" src/gantt
! test -e src/gantt/components/gantt/Gantt.tsx
! test -e src/gantt/components/gantt/gantt.types.ts
! test -e src/gantt/components/gantt/gantt.css
! grep -rnE "\b(Gantt|GanttComponent|RgxGantt|GanttProps|GanttHandle|GANTT_LOCALES)\b" src/gantt/public-api.ts src/gantt/index.ts
grep -q "export const Verification" src/gantt/components/gantt/DecafGantt.stories.tsx
grep -q "GroupedRows" src/gantt/components/gantt/DecafGantt.stories.tsx
! grep -rq "forwardRef" src/gantt/components/gantt/DecafGantt.tsx
! grep -rq "Math.random" src/gantt/components/gantt/DecafGantt.tsx
grep -q 'import("dhtmlx-gantt")' src/gantt/components/gantt/DecafGantt.tsx
! grep -rqE "^import .*dhtmlx-gantt|dangerouslySetInnerHTML" src/gantt
! test -e tests/unit/gantt.spec.tsx
grep -q "DecafGantt" demo/pages/GanttPage.tsx
! grep -q "components/gantt/gantt.css" demo/pages/GanttPage.tsx
grep -q 'source "./gantt' src/tailwind.lib.css
grep -q "./gantt/styles.css" package.json
grep -q 'path.join(root, "src", "gantt")' scripts/bundle-styles.mjs
! grep -nE "#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(" src/gantt/gantt.vendor.css src/gantt/components/gantt/theme.ts
grep -q "dcf-palette-dark" src/gantt/gantt.vendor.css
grep -q '"gantt"' tests/unit/styling/styles-bundle.spec.ts
```

Result: `ALL_PROOFS_KEPT`.

### Scoped lint and typecheck

```text
SCOPED_LINT_EXIT:0
npx tsc --noEmit -p tsconfig.json --pretty false
EXIT:0
```

## Storybook build and visual check

Build failed first on the react-docgen Babel parser (`decoratorsBeforeExport: false`) for
`gantt-task-detail.model.ts`:

```text
[storybook:react-docgen-plugin]
./src/gantt/components/gantt/gantt-task-detail.model.ts: Decorators must be placed *after* the 'export' keyword.
```

After moving the class decorators after `export`:

```text
└  Storybook build completed successfully
EXIT:0
```

Visual check (temporary screenshots under `/tmp/r28-visual/`, not committed): opened
`entries-gantt--default`, `entries-gantt--grouped-rows` and `entries-gantt--dark-mode` at 1280 px and 375 px, in
both Storybook `colorScheme:light` and `colorScheme:dark` globals (12 captures, 0 console/page errors,
`bodyScrollWidth == viewportWidth` at both widths: 1280 and 375).

- First pass showed the gantt stories without dhtmlx/vendor CSS: the side grid overlapped and the timeline was
  unstyled. Adding the two vendor stylesheet imports to `.storybook/preview.ts` fixed it.
- Second pass showed dark mode rows and container still white (`gantt_row`, `gantt_task_row`, `gantt_container`
  kept vendor default background) and the 375 px layout kept the hidden grid cell width. Adding palette-variable row
  and container backgrounds plus the 640 px layout-cell rules fixed both: dark 1280/375 render dark surfaces and
  readable row text; 375 hides the side table, expands the timeline cell and has no horizontal overflow.
- 375 px week-scale tick captions are compressed because the vendor chart keeps its computed minimum width; no
  clipping outside the canvas and the toolbar wraps as expected.

## Gate results (final head)

- `npm run lint` - **exit 1, external**: 14 `no-unused-vars` errors in untracked concurrent files
  `src/terminal/components/terminal-{approval,emulator,question,surface}/Decaf*.tsx` (4) and
  `tests/unit/components/scanner.spec.tsx` (10). Scoped R28 lint exits 0 (`SCOPED_LINT_EXIT:0`).
- `npx tsc --noEmit -p tsconfig.json` - exit 0.
- `npm run test:all` - **exit 134, external at final head**: in-flight R31 `tests/unit/components/scanner.spec.tsx`
  fails 3 cases (`Confirm or Enter emits...`, `Cancel or the backdrop closes...`, `modals take the focus...`) and
  in-flight R32 `src/terminal/components/terminal-question/DecafTerminalQuestion.tsx` loops
  (`Maximum update depth exceeded`, then `JavaScript heap out of memory`). Earlier in this run, before those
  untracked R31/R32 files appeared, `npm run test:all` was green:
  `Test Suites: 7 skipped, 336 passed, 336 of 343 total` / `Tests: 91 skipped, 3717 passed, 3808 total` / `EXIT:0`.
- `npm run build:prod` - exit 0; `build-lib-css` wrote `src/assets/core.css`, `bundle-styles` wrote
  `lib/gantt/styles.css` from 1 stylesheet.
- `npm run test:lib` - exit 0:
  `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`.
- `npm run test:circular` - exit 0: `no circular dependency was found in your project`.
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0:
  `ok: 34 rows, 357 for-angular sources, 25 contracts`.
- `npm run build-storybook` - exit 0: `Storybook build completed successfully`.
- `npm run build:demo` - exit 0: `✓ built in 18.80s`.
- `run guards` - `Test Suites: 6 passed, 6 total` / `Tests: 33 passed, 33 total`.
- `run s2` - `Test Suites: 5 passed, 5 total` / `Tests: 45 passed, 45 total`.

## Flagged decisions

DECISION FLAGGED FOR REVIEW: edited `.storybook/preview.ts` (outside the prompt's Files to change) to import
`dhtmlx-gantt/codebase/dhtmlxgantt.css` and `../src/gantt/gantt.vendor.css` - without them the gantt stories had no
vendor layout styles and the visual check showed overlapping, unstyled markup; the alternative was a story-level
import of the dhtmlx stylesheet, which the C9 grep proof (`^import .*dhtmlx-gantt`) forbids under `src/gantt`.

DECISION FLAGGED FOR REVIEW: changed `src/gantt/components/gantt/DecafGantt.tsx` selection effect to call
`syncBarHosts()` before `decorateBars()` - controlled `selectedId` updates made dhtmlx replace the selected bar host
without `data-gantt-task-id`, so the demo's next keyboard action could not find the bar; the alternative was leaving
the component untouched and weakening the demo test, which would break the controlled selection/edit flow.

DECISION FLAGGED FOR REVIEW: moved the class decorators in `gantt-task-detail.model.ts` after `export` - required by
the Storybook react-docgen Babel parser; TypeScript and esbuild emit the same legacy-decorator output for both forms.

DECISION FLAGGED FOR REVIEW: added palette-variable row/container backgrounds and 640 px layout-cell rules to
`src/gantt/gantt.vendor.css` - the visual check showed white rows in dark mode and a squeezed timeline at 375 px;
the alternative was recording the visual defects without fixing.

DECISION FLAGGED FOR REVIEW: for C18 "localizes the grid and calendar labels from the locale selector", the demo
spec checks the localized side-grid range labels and the vendor calendar tick labels (grid column headers use the
catalog labels, not the vendor locale); the alternative was adding page-level column-label translations outside the
minimal W2 demo migration.

DECISION FLAGGED FOR REVIEW: root `README.md` was left untouched - its gantt subpath section already describes the
`./gantt` entry accurately and the plan assigns root docs to R33; the entry/component READMEs are current.

No public symbol documentation changed in this lane (no public surface or behavior JSDoc changes); the component,
theme, helper, handler/model and registration docs are recorded in `evidence/R28-COMPONENTS.md`.

## Concurrent work

R13-R15 preserved; R19-R27 preserved; R31 scanner (`src/scanner/**`, `tests/unit/components/scanner.spec.tsx`) and
R32 terminal (`src/terminal/**`) left untouched and reported as external gate failures above.

## Status

STATUS: DONE
