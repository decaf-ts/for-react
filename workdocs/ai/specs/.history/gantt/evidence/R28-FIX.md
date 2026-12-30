# R28 gantt review-fix lane - evidence

- Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`
- Branch: `DECAF-895_newForReact` (head `d42839210fd30e6b0f590e90489b445699e421cd`, in place; no commit, push, install, worktree, subagent or secrets)
- Run date: 2026-12-30
- Addressed review: `workdocs/ai/specs/features/gantt/evidence/R28-REVIEW.md` (CHANGES REQUESTED: F1, F2, N2)
- Code index: not used - no `.codegraph/` index (CodeGraph reports the project not indexed) and no `graphify-out/`; callers of the changed symbols were checked by direct reads and grep over `src/gantt`, `src/lib`, `.storybook` and `tests`.

## Scope executed

- F1 (Major): restored focus to the newly rendered bar after controlled selection in
  `src/gantt/components/gantt/DecafGantt.tsx`.
  - `findBar`/`focusBar` share the bar lookup; `focusedBarTaskId` captures a bar focused before a vendor
    render, `restoreBarFocus` restores focus only when it was lost (`body`, missing or detached) and only for a
    task still in the mapping.
  - Keyboard selection records the pending bar id in `selectFromKeyboard`; pointer selection records it in
    `handleCanvasMouseDown` (`onMouseDownCapture` on the canvas, bar/line target only). The selection effect
    captures/clears the pending id and restores focus after `applyVendorSelection`, `syncBarHosts` and
    `decorateBars`. `syncVendor` also preserves a focused bar across controlled reparses (keyboard date/progress
    changes). Initial render/SSR never focuses: the pending id is only set by user interaction.
  - Stale comment at `selectFromKeyboard` updated to describe the vendor node replacement and focus restore.
- F1 tests (`tests/unit/components/gantt.spec.tsx`): added `ControlledSelectionHost` (updates `selectedId` and
  re-renders so the vendor selection effect runs); rewrote the Enter/Space, read-only and keyboard-equivalent
  tests to drive the controlled host and assert a new bar node is focused; added
  `restores focus to the reselected bar after controlled click selection` (mouseDown + click, focus on new bar,
  `e` opens the dialog). Updated `checks.md` component count (67) and added the new C12 proof line.
- F2 (Major): `src/gantt/components/gantt/DecafGantt.stories.tsx` now imports and calls
  `registerDefaultComponents()` at module scope (same per-story pattern as `DecafFieldset.stories.tsx`), without
  touching `.storybook/preview.ts`. Added a stories-source assertion to the existing folder/stories test.
- N2 (Minor): removed the leading space from the `dhtmlx-gantt` CSS import in `src/gantt/README.md:16`. Narrowed
  the C9 proof grep to `*.ts`/`*.tsx` (`--include`) so documentation import examples stay allowed while source
  static vendor imports and `dangerouslySetInnerHTML` remain forbidden; the criterion text is unchanged.

Changed files (this lane):

- `src/gantt/components/gantt/DecafGantt.tsx`
- `src/gantt/components/gantt/DecafGantt.stories.tsx`
- `src/gantt/README.md`
- `tests/unit/components/gantt.spec.tsx`
- `workdocs/ai/specs/features/gantt/checks.md`
- `workdocs/ai/specs/features/gantt/evidence/R28-FIX.md`

## Proofs

### F1 component spec (before -> after)

Before the focus restore, the first run of the new click test hit the jsdom vendor drag geometry error; switching
to a non-bubbling `mousedown` dispatch reaches React capture without the vendor drag listener:

```text
FAIL tests/unit/components/gantt.spec.tsx
  ● DecafGantt › restores focus to the reselected bar after controlled click selection
    TypeError: Cannot read properties of null (reading 'getBoundingClientRect')
```

After the fix:

```text
PASS tests/unit/components/gantt.spec.tsx
  ✓ Enter and Space on a bar emit taskSelected and the selectedId change callback
  ✓ restores focus to the reselected bar after controlled click selection
  ✓ read-only still selects opens the detail and returns focus and names no edit shortcut on a locked bar
  ✓ offers a keyboard equivalent for selecting editing moving resizing and progress
Test Suites: 1 passed, 1 total
Tests:       67 passed, 67 total
```

The Enter/Space test asserts the old bar node is disconnected, a new bar node is connected, and
`document.activeElement` is the new bar before pressing `e` to open the detail dialog. The click test does the same
after a controlled pointer click.

### Gantt suites

```text
NODE_ENV=test npx jest --watchman=false --runInBand \
  tests/unit/gantt-utils.spec.ts tests/unit/gantt-mapping.spec.ts tests/unit/gantt-locale.spec.ts \
  tests/unit/gantt-task-detail.spec.ts tests/unit/gantt-ssr.spec.tsx \
  tests/unit/components/gantt.spec.tsx tests/unit/components/gantt-theme-parity.spec.ts \
  tests/integration/gantt-demo.spec.tsx
Test Suites: 8 passed, 8 total
Tests:       114 passed, 114 total
```

```text
NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/gantt-packaging.spec.ts
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
```

### Gate outputs

```text
npm run lint
> @decaf-ts/for-react@0.0.1 lint
> eslint .
(exit 0)

npx tsc --noEmit -p tsconfig.json
(exit 0)
```

```text
npm run test:all
Test Suites: 354 passed, 354 total
Tests:       3921 passed, 3921 total
Snapshots:   0 total
Time:        159.853 s
```

```text
npm run build:prod && npm run test:lib
... Scripts built successfully.
PASS  ./gantt esm import
PASS  ./gantt cjs require
...
test:lib OK — 16 esm, 15 cjs and 62 declared targets verified
```

```text
npm run build-storybook
Output directory: /home/demerson/development/pdm/decaf/decaf-ts/for-react/storybook-static
Storybook build completed successfully
```

```text
npm run test:circular
Congratulations, no circular dependency was found in your project.

node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
ok: 34 rows, 357 for-angular sources, 25 contracts
```

`checks.md` grep proofs: all 24 shell proofs exit 0 (including the narrowed C9 proof).

### Live Storybook visual verification

Served `storybook-static` on `127.0.0.1:6106` and checked with the Playwright MCP browser; server stopped after the
check.

F1 (`entries-gantt--default`):

- focus `.gantt_task_content[data-gantt-task-id="a"]`, press `Enter`: old bar node `isConnected=false`, new bar
  node `aria-pressed=true`, `document.activeElement` is the new bar (`data-gantt-task-id="a"`), status
  `Alpha selected`; pressing `e` opens the dialog with focus inside it and status `Editing Alpha`.
- reload and pointer-click the same bar: old bar node `isConnected=false`, `document.activeElement` is the new
  bar, `aria-pressed=true`, status `Alpha selected`; pressing `e` opens the dialog with focus inside it.

F2 (`entries-gantt--task-detail`, `--task-detail-milestone`, `--task-detail-read-only`, `--task-detail-rejected`):

- `--task-detail`: dialog title `Alpha`, filled `.dcf-gantt-detail-fields` with 7 inputs and labels `Start date`,
  `End date`, `Progress (%)`.
- `--task-detail-milestone`: dialog title `Milestone`, filled `.dcf-gantt-detail-fields` with 4 inputs and labels
  `Start date`, `Progress (%)` (no `End date`).
- `--task-detail-read-only`: filled fields showing `Start date 2024-03-01`, `End date 2024-03-03`,
  `Progress (%) 40`; 0 inputs and 0 buttons inside the fields (READ text).
- `--task-detail-rejected`: dialog title `Beta`, filled fields with 7 inputs and labels `Start date`, `End date`,
  `Progress (%)`.

### Sensitive data

- Scanned the edited files and this evidence file: no credentials, tokens, keys, connection strings, PII or
  client data.

## Tokens

- implementer: not available (harness exposes no token report for this run)

STATUS: DONE
