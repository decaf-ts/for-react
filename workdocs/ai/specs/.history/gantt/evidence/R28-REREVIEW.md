# R28 gantt re-review evidence

- Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`
- Branch: `DECAF-895_newForReact` (head `d42839210fd30e6b0f590e90489b445699e421cd`; all R28 files remain uncommitted in the working tree)
- Review date: 2026-12-30
- Re-reviewed: `workdocs/ai/specs/features/gantt/evidence/R28-FIX.md` against `R28-REVIEW.md` (CHANGES REQUESTED: F1, F2, N2)
- Code index: not used - no `.codegraph/` index (no `.codegraph/` in the checkout) and no `graphify-out/`; callers and wiring checked by direct reads and grep over `src/gantt`, `src/lib/components/register-defaults.ts`, `.storybook` and `tests`.

## Findings verification

### F1 - fixed

- `src/gantt/components/gantt/DecafGantt.tsx`:
  - `findBar` (`:950-957`) and `focusBar` (`:959-964`) share the bar lookup; `focusedBarTaskId` (`:966-974`) reads the focused bar's `data-gantt-task-id` inside the canvas host; `restoreBarFocus` (`:976-986`) focuses only when the task is still mapped and focus was lost (`body`, missing or detached).
  - `selectFromKeyboard` (`:1043-1052`) sets `pendingSelectionFocusRef` and has the updated comment describing the vendor node replacement; `handleCanvasMouseDown` (`:1054-1065`, wired as `onMouseDownCapture` at `:2163`) records the pointer-selected bar id.
  - Selection effect (`:1976-1997`) consumes the pending id, calls `applyVendorSelection`, `syncBarHosts`, `decorateBars`, then `restoreBarFocus(pendingFocus === selectedId ? pendingFocus : focusedBefore)`.
  - `syncVendor` (`:1715-1739`) captures/restores a focused bar across controlled reparses.
  - Initial render/SSR never focuses: pending id is only set by keyboard/mouse interaction.
- Spec `tests/unit/components/gantt.spec.tsx`:
  - `ControlledSelectionHost` (`:341-360`) wires `selectedId`/`onSelectedIdChange` through React state.
  - Enter/Space test (`:790-818`) asserts the new bar node replaces the old (`firstBar.isConnected === false`), `document.activeElement` is the new bar, `aria-pressed=true`, and `e` opens `.dcf-gantt-detail-fields`.
  - New click test (`:820-839`) drives `mousedown` + `click`, asserts new bar focused and `e` opens the detail.
  - Read-only test (`:1745-1777`) drives the controlled host and returns focus to the bar.
- Proof: component suite `67 passed`; 8 gantt suites `114 passed` (12+12+3+9+67+2+1+8).
- Live at built Storybook (`npm run build-storybook`, served on `127.0.0.1:6116`, stopped after check), story `entries-gantt--default`:
  - focus `.gantt_task_content[data-gantt-task-id="a"]`, `Enter`: old bar `isConnected=false`, new bar node `aria-pressed="true"`, `document.activeElement` is the new bar (`data-gantt-task-id="a"`); pressing `e` opens the dialog with focus inside it and 7 detail inputs.

### F2 - fixed

- `src/gantt/components/gantt/DecafGantt.stories.tsx:15,18` imports and calls `registerDefaultComponents()` at module scope (matching `DecafFieldset.stories.tsx`); `register-defaults.ts:94,103,113` registers `ngx-decaf-crud-form`, `ngx-decaf-input`, `ngx-decaf-date-picker`, which the detail model `@uimodel('ngx-decaf-crud-form')` (`gantt-task-detail.model.ts:27`) needs.
- `.storybook/preview.ts` diff unchanged from R28 (`dhtmlxgantt.css` + `gantt.vendor.css` imports only; no registration added there).
- Story-source assertion in `tests/unit/components/gantt.spec.tsx:414` (`expect(stories).toContain("registerDefaultComponents()")`) passes.
- Live at built Storybook:
  - `entries-gantt--task-detail`: dialog title `Alpha`, `.dcf-gantt-detail-fields` present, 7 inputs, labels `Start date`, `End date`, `Progress (%)`.
  - `entries-gantt--task-detail-milestone`: 4 inputs, labels `Start date`, `Progress (%)` (no `End date`).
  - `entries-gantt--task-detail-read-only`: 0 inputs, 0 buttons, text `Start date 2024-03-01 End date 2024-03-03 Progress (%) 40`.

### N2 - fixed

- `src/gantt/README.md:16` starts with `import "dhtmlx-gantt/codebase/dhtmlxgantt.css";` (no leading space; first bytes are `# \`@decaf-t`).
- `workdocs/ai/specs/features/gantt/checks.md:115` proof narrowed to `--include="*.ts" --include="*.tsx"`; the C9 criterion text (`:105`) is unchanged.
- C9 proofs rerun: `grep -q 'import("dhtmlx-gantt")' src/gantt/components/gantt/DecafGantt.tsx` exit 0; `! grep -rqE --include="*.ts" --include="*.tsx" "^import .*dhtmlx-gantt|dangerouslySetInnerHTML" src/gantt` exit 0.

## Gates (rerun sequentially at head)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 (`eslint .`) |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 (`No errors found`) |
| 8 gantt suites (`utils`, `mapping`, `locale`, `detail`, `ssr`, `component`, `parity`, `demo`) | 8 suites / 114 tests passed |
| `gantt-packaging.spec.ts` | first run: 3 failed in the plain-node CJS probes (missing module under `lib/cjs/lib/i18n/Loader.cjs`, concurrent lane rewriting generated `lib`); rerun: 1 suite / 6 tests passed. External, not an R28 defect |
| `npm run test:all` | exit 0: 354 suites / 3929 tests passed (counts grew with concurrent lanes vs R28-FIX's 3921) |
| `npm run build:prod && npm run test:lib` | exit 0; `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` |
| `npm run test:circular` | exit 0, no circular dependency |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| `npm run build-storybook` | exit 0 |

## Scope and regression

- R28 lane touched only its listed files (`DecafGantt.tsx`, `DecafGantt.stories.tsx`, `src/gantt/README.md`, `tests/unit/components/gantt.spec.tsx`, `checks.md`, `R28-FIX.md`) plus this evidence file. No source edit, commit, push, install or worktree by the reviewer.
- No regression: full suite, built-artifact and circular gates green; live Storybook checks pass.
- `checks.md` component count (`67`) matches the rerun; C12 includes the new click focus proof line.

## Sensitive data

- Scanned the R28 changed files, the changed docs and `workdocs/ai/specs/features/gantt/**`: no credentials, tokens, keys, connection strings, PII or client data.

## Notes

- N1 (from R28-REVIEW, demo Tailwind utilities) remains owned by R33; out of R28 scope.
- `.playwright-mcp/` holds browser tool console logs from live checks; untracked and not part of the delivery.

## Tokens

- reviewer: not available (harness exposes no token report for this run)

## Verdict

APPROVED - F1, F2 and N2 are fixed with code, spec and live proofs; all required gates pass at the head.

STATUS: DONE
