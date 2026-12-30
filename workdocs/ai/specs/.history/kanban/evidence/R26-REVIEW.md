# R26 kanban - independent review

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd (all R26 work is uncommitted; commits are deferred by the
orchestrator to the closing phase and were treated as external).

**Verdict:** CHANGES REQUESTED

**Code index:** not used: `codegraph_explore("DecafKanbanBoard handleCardDrop")` answered that the checkout has no
`.codegraph/` index and no `graphify-out/`; targets and callers were located by path and grep (the spec `## Code map`
records the same).

## Scope reviewed

R26 paths only: `src/kanban/**` (new + deleted), the new/modified kanban specs, `tests/unit/kanban-*`,
`tests/integration/kanban-packaging.spec.ts`, `tests/playwright/kanban-*`, `demo/pages/KanbanPage.tsx`, `demo/main.tsx`,
`src/tailwind.lib.css`, `src/assets/core.css`, `package.json`, `scripts/bundle-styles.mjs`, `README.md`, and the
spec folder (`plan.md`, `checks.md`, `REPORT.md`, `evidence/R26-{COMPONENTS,INTEGRATION}.md`). Concurrent rows
(`src/scrum/**`, `src/terminal`, `src/scanner`, `src/camera`, `src/gantt`, `src/code-editor`, `src/math`, `src/barcode`,
`src/lib/**`, other `tests/**`) were excluded from fault attribution.

## Findings

### 1. Major - one pointer drag cancelled by releasing outside a droppable emits two rejection outputs

`src/kanban/components/kanban-board/DecafKanbanBoard.tsx:865-881` (`onDragEnd` prop) and
`src/kanban/components/kanban-column/DecafKanbanColumn.tsx:277-338` (`ColumnDropMonitor.handleDragEnd`) both handle the
same dnd-kit `onDragEnd` dispatch. dnd-kit calls the `DndContext` `onDragEnd` prop first and then every
`useDndMonitor` listener (`node_modules/@dnd-kit/core/dist/core.esm.js:3160-3166`) with the same event.

When the pointer is released outside any droppable, `event.over` is undefined:

- `DecafKanbanBoard.onDragEnd` sees `!event.over` and calls `reject(..., "cancelled")`
  (`DecafKanbanBoard.tsx:868-880`).
- `ColumnDropMonitor.handleDragEnd` computes `overId = ""`, `targetColumnId = null`, `configured = false` for the
  source column and emits `onDrop({ previousDropListId, dropListId: "", ... })`
  (`DecafKanbanColumn.tsx:324-337`), which `handleCardDrop` rejects with `unknown-column`.

Result: one gesture produces two `onTaskMoveRejected`/`taskMoveRejectedEvent` outputs and the live region ends on
`"Cannot move <task>: column is unavailable"`. The for-angular reference (CDK) emits nothing for a drop outside a list;
at most one rejection per gesture is correct.

Reproduction at the head (the probe is `evidence/review-head-over-null.spec.tsx`; it mocks `@dnd-kit/core` only to
capture the `DndContext` props and the `useDndMonitor` listeners and then replays dnd-kit's real dispatch order):

```bash
NODE_ENV=test npx jest --watchman=false --runInBand \
  --testRegex '/workdocs/.*/review-head-over-null\.spec\.tsx$' \
  workdocs/ai/specs/features/kanban/evidence/review-head-over-null.spec.tsx
```

Output (verbatim):

```text
console.log
  PROBE_REJECTED_CALLS 2 [[{"task":{"id":"a","title":"A task","status":"todo"},"fromColumn":"todo","toColumn":"todo","previousIndex":0,"currentIndex":-1,"reason":"cancelled"}],[{"task":{"id":"a","title":"A task","status":"todo"},"fromColumn":"todo","toColumn":"","previousIndex":0,"currentIndex":-1,"reason":"unknown-column"}]]
PASS workdocs/ai/specs/features/kanban/evidence/review-head-over-null.spec.tsx
```

Expected: one rejection (or none if the reference cancel is followed); not two.

Why the existing tests miss it: `tests/unit/kanban-dnd-rejections.spec.tsx` mocks `useDndMonitor` and invokes only the
monitor listeners, never the `DndContext.onDragEnd` prop, so the combined real dispatch is never exercised.

Suggested fix (smallest): in `ColumnDropMonitor.handleDragEnd`, return early when `!event.over` so the board's
`onDragEnd` owns the over-null cancel; keep the source-column `unknown-column` emission only for a truthy, unmapped
`over`. Add a case to `tests/unit/kanban-dnd-rejections.spec.tsx` that replays prop + monitor for `over: null`.

### 2. Minor (note) - `README.md:483` still names the removed `<KanbanBoard>`

`README.md:483` (`/kanban` demo table row) still says `` `<KanbanBoard>` ``; the component was renamed to
`DecafKanbanBoard` and the demo page renders it. Stale doc line left by the rename; not corrected here because the
review prompt is read-only.

### 3. Minor (note) - scope overruns outside `## Files to change` (all flagged by the implementer)

- `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx`, `demo/pages/CodeEditorPage.tsx`: R21
  `CodeEditor` -> `DecafCodeEditor` rename. `IMPLEMENTER-PROMPT.md` said not to fix R21 errors, but without it
  `tsc` and `build:prod` were red. Minimal and flagged; confirm with the R21 owner.
- `tests/playwright/scrum-board.spec.ts`, `tests/playwright/scrum-a11y.spec.ts`,
  `tests/integration/for-react-declaration-resolution.spec.ts`: guard updates; the scrum specs are also R27's files,
  so blame here is shared with the concurrent row.
- `src/kanban/components/kanban-board/kanban-dnd-context.ts` and
  `src/kanban/components/kanban-card/kanban-card-drag-context.ts`: two new internal files not in the list; needed so
  standalone/SSR renders do not call dnd-kit hooks without a `DndContext` (contract test proves SSR/StrictMode).

### 4. Minor (note) - `checks.md` C22 old-name proof is defective as written

`! grep -q "KanbanBoard" src/scrum/SprintBoard.tsx src/scrum/Backlog.tsx demo/pages/KanbanPage.tsx` cannot pass
alongside `grep -q "DecafKanbanBoard"` in the same files because `DecafKanbanBoard` contains the substring. It now
returns 0 only because R27 deleted/replaced `SprintBoard.tsx` and `Backlog.tsx`; the intended check is
`! grep -qw "KanbanBoard" ...` (passes). Planner artifact, flagged by the implementer.

### 5. Minor (note) - no spec asserts the dnd-kit sensor wiring of AC15

`PointerSensor` distance 4 and the absence of `KeyboardSensor` are asserted only by the README token check in
`kanban-contract.spec.tsx`; no test inspects the `DndContext` props/sensors. Code read confirms `useSensor(PointerSensor,
{ activationConstraint: { distance: 4 } })` and no `KeyboardSensor`.

### 6. Minor (note) - structural score

`code_quality_checker.py src/kanban --json`: average 94.2 (A), 30 code smells / 2 solid violations; the flagged
`DecafKanbanBoard.tsx` length (1076 lines) and function length/complexity are structural heuristics only and refuse
nothing without proof.

## Sensitive data

None: scanned the R26 diff, the spec folder (`REPORT.md`, all `evidence/*.md`, `plan.md`, `checks.md`,
`IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md`, `prompt-frontend.md`) and the new kanban source/tests for credentials,
tokens, keys, connection strings, hosts/PII; no match and no allowlist entry needed.

## Criteria and landing doors checked (code read + reruns)

- Door 1: three `theme.ts` files have identical class strings to for-angular `80bb2db4` (parity spec; manual diff shows
  only `@memberOf`/description word differences), no runtime imports; `kanban.css` deleted; `src/tailwind.lib.css`
  has `@source "./kanban/**/*.{ts,tsx}";`; `src/assets/core.css` carries the compiled kanban utilities (checked
  `max-[640px]`, `[-webkit-overflow-scrolling:touch]`, `outline-primary-600`, `dcf-flex-middle` etc. — marker class
  names themselves appear only in the preserved `/*! ... */` comment, flagged); `package.json` has no
  `./kanban/styles.css`; `scripts/bundle-styles.mjs` has no kanban block; `demo/main.tsx` has no `kanban.css` import.
- Door 2: `types.ts`, `interfaces.ts`, `helpers.ts`, `register-kanban.ts`, `public-api.ts` (8 runtime exports + types;
  also exports the type-only `KanbanCardActionEvent` used by `onCardAction`), `index.ts` pure re-export, internal
  helpers in `kanban-board.utils.ts`; `registerKanbanComponents` idempotent display registration, no import side effect.
- Door 3: `DecafKanbanBoard` props/defaults/unions match door 3; theme merge, `node.emit` names, `<section>`/roles/
  loading/error/retry/empty/live region/keyboard state machine, dnd-kit `DndContext`/`DragOverlay`/`PointerSensor`
  distance 4/`closestCorners`, no `KeyboardSensor`; pointer drops route through `handleCardDrop`. `items` never mutated.
- Door 4: `DecafKanbanColumn` group/data hooks/`DecafCard`/`DecafBadge` `sr-only` count/`${instanceId}-${columnId}-drop`
  ids/`cdk-drop-list-*` marker classes/list ownership; `DecafKanbanCard` root role/label/state precedence/handle/
  `DecafIcon` grip-vertical/move `DecafButton`s/`columnMoves`; `renderCard`/`renderColumnHeader`/`renderEmpty` contexts.
- Door 5: `demo/pages/KanbanPage.tsx` import+render rename only; `src/scrum` views render `DecafKanbanBoard` (R27
  rewrite concurrent); `demo/main.tsx` CSS import removed; `README.md` and `src/scrum/README.md` no
  `kanban/styles.css`; old kanban specs deleted; new/updated specs present; `dcf-kanban-column__`/`dcf-kanban__state`/
  `dcf-kanban__retry`/`KanbanBoardComponent`/`RgxKanban` absent.
- Angular-exclusive assessment: no component excluded; no vendor added; `@dnd-kit/core` `6.3.1` and
  `@dnd-kit/sortable` `10.0.0` unchanged in `package.json`; isolation spec proves `@dnd-kit` loads only from `./kanban`.
- Security: no `dangerouslySetInnerHTML`/`innerHTML` in `src/kanban`; every user-visible string resolves through
  `useTranslate`/catalog or caller props; the five POLICY S2 specs (`security-f2-html-sinks`,
  `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`) PASS in the full run.
- `## Regression test`: required tests exist and pass (board 26, card 12, column 10, utils 10, contract 6, parity 1,
  dnd 3, isolation 6, packaging 4, scrum suites, lib build/Storybook gates). `REPORT.md` records `## Tokens`
  (`implementer: not available`), the Storybook visual check and `R13-R15 and R19-R21 preserved`.

## Proofs rerun at the head

| Command | Result |
| --- | --- |
| `npm run lint` | exit 0, 8.4 s, `ESLint: No issues found` |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, 6.4 s |
| `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/kanban-board.spec.tsx` | 26/26 passed |
| `... kanban-card.spec.tsx kanban-column.spec.tsx kanban-board-utils.spec.ts` | 12 + 10 + 10 passed |
| `... kanban-contract.spec.tsx kanban-theme-parity.spec.ts tests/unit/kanban-dnd-rejections.spec.tsx` | 6 + 1 + 3 passed |
| `npm run build:prod` | exit 0, 26.4 s |
| `npm run test:lib` | exit 0, `test:lib OK - 15 esm, 14 cjs and 58 declared targets verified` |
| `... kanban-subpath-isolation.spec.ts kanban-packaging.spec.ts for-react-declaration-resolution.spec.ts` | 6 + 4 + 6 passed |
| `npm run test:all` | first run exit 1 (4 concurrent subpath packaging specs, lib tree mutating under a concurrent build); second run exit 0: 354 suites / 3923 tests passed (external, R26 suites all green) |
| `npm run test:circular` | exit 0, `no circular dependency was found` |
| `node .../check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| `npm run build-storybook` | exit 0, 17.4 s, `Storybook build completed successfully` |
| literal C1/C4/C20/C22 checks | all pass (C22 old-name literal passes vacuously after R27 removed the files; word-boundary check passes) |
| live scenario | `evidence/review-head-live.md` |
| `code_quality_checker.py src/kanban --json` | average 94.2 (A) |

Code index: not used - no `.codegraph/` index and no `graphify-out/`.

Tokens: reviewer: not available (harness exposes no token report for this run).

STATUS: DONE
