# REPORT - R26 kanban

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all four shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: keep `@dnd-kit/core` `6.3.1` + `@dnd-kit/sortable` `10.0.0` (the POLICY P2 mapping of the
  Angular-exclusive `@angular/cdk/drag-drop`; already installed regular dependencies, no dependency change) and make the
  column's `cardDroppedEvent` with the reference `${instanceId}-${columnId}-drop` ids the single drop boundary the
  board validates (`handleCardDrop` -> rejection table -> `resolveMoveIndices` -> commit). Keyboard stays the board's
  own state machine, not dnd-kit `KeyboardSensor`. P1 (keep the old mixed drag shape) lost because the validation path
  never exists as a boundary; P3 (a shared drag adapter under `src/lib/`) lost on ownership and speculative reuse.
- Fork B chose P2: copy the three reference `theme.ts` maps byte for byte, delete `src/kanban/kanban.css`, add
  `@source "./kanban/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and regenerate `src/assets/core.css`, remove the
  `./kanban/styles.css` export and the `scripts/bundle-styles.mjs` kanban block, and update the demo/README import
  lines. P1 (keep the hand-written CSS) lost on C2/C4; P3 (a per-entry Tailwind build) lost as new machinery for
  utilities the root stylesheet already ships once sourced.
- Fork C chose P2: `DecafKanbanBoard`/`DecafKanbanCard`/`DecafKanbanColumn`, render props `renderCard`/
  `renderColumnHeader`/`renderEmpty`, reference props/defaults as controlled React props, `on<Name>` callbacks plus
  `node.emit('<referenceOutputName>')`, `node` replacing `handlers`/`events`, stable sanitized `useId` `uid`, explicit
  idempotent `registerKanbanComponents()` registering the three tags as `display`, and an 8-name public surface with
  no old aliases or internal helper exports. P1 (keep the old names and 14-key surface) lost on AD-015/W6 and the
  reference private-helper rule; P3 (a shared slot/drag abstraction under `src/lib/hooks`) lost on ownership.
- Fork D chose P2: theme strings stay byte-equal; the column puts `cdk-drop-list-receiving`/`cdk-drop-list-dragging`
  marker classes on the dropzone from dnd-kit state so the reference arbitrary variants apply, renders the
  `DragOverlay` preview with `kanbanCardTheme.dragPreview`, and wraps `DecafCard` in a semantic `div role="group"`
  carrying `data-column-id`, `data-column-title` and `aria-labelledby` because `DecafCard` has no attribute
  passthrough. P1 (edit the theme selectors) lost on C2 parity; P3 (add passthrough to `DecafCard`) lost on R07
  ownership.

Angular-exclusive library assessment: `@angular/cdk/drag-drop` is Angular-exclusive with no framework-neutral core;
POLICY P2 already maps it to `@dnd-kit`, so no component is excluded and no vendor is added. `@angular/core`/
`@angular/common` map to React, `@ngx-translate/core` to `useTranslate`, `@decaf-ts/for-angular` pieces to shipped
for-react controls; `@decaf-ts/ui-decorators` is framework-neutral.

DECISION FLAGGED FOR REVIEW: R26 planned and built in parallel with R16 (roadmap lists R26 depends on R16) vs waiting
for R16 - every composed library piece, both catalogs with the `component.kanban.*` keys, `@dnd-kit` dependencies and
the `./kanban` export map already exist at the base commit, and the owner explicitly authorizes waiting-free parallel
component rows.

DECISION FLAGGED FOR REVIEW: no component exclusion - `@angular/cdk/drag-drop` is Angular-exclusive with no
framework-neutral core and POLICY P2 already maps it to `@dnd-kit/core` + `@dnd-kit/sortable` (already regular
dependencies and used by the current kanban) vs substituting another vendor or excluding kanban - the program policy
decided this vendor relation.

DECISION FLAGGED FOR REVIEW: public surface trimmed to 8 runtime names plus types (internal move helpers live in
`src/kanban/components/kanban-board/kanban-board.utils.ts` and leave the public API) vs keeping the old 14-key surface
- the reference `public-api.ts` keeps internal move helpers private, and the old names violate AD-015 and W6.

DECISION FLAGGED FOR REVIEW: delete `src/kanban/kanban.css`, remove the `./kanban/styles.css` export and the
`scripts/bundle-styles.mjs` kanban block, add `@source "./kanban/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and
regenerate `src/assets/core.css` (W3 shared, R05 scope) vs keeping the hand-written stylesheet and export - C2/C4
require byte-equal reference themes and deletion of the old CSS; the shipped `styles.css` carries the utilities once
sourced.

DECISION FLAGGED FOR REVIEW: reference CDK-only theme selectors stay byte-equal; the column adds
`cdk-drop-list-receiving`/`cdk-drop-list-dragging` marker classes from dnd-kit state and wraps `DecafCard` in a
semantic `div role="group"` carrying `role`/data/`aria-labelledby` (DecafCard has no attribute passthrough) vs editing
the theme strings or replacing DecafCard with a plain div - preserves C2 parity and C5 composition.

DECISION FLAGGED FOR REVIEW: W2 caller edits in R27/R33-owned files (`src/scrum/SprintBoard.tsx`,
`src/scrum/Backlog.tsx`, `src/scrum/README.md`, `demo/pages/KanbanPage.tsx`, `demo/main.tsx`, `tests/unit/scrum.spec.tsx`,
`tests/playwright/kanban-*`) are minimal import/component-name/selector/style-import updates vs leaving them on the
removed names/classes - W2 requires updating callers when a symbol is removed and W5 keeps the branch green.

## Throughput

- **Blocking first steps:** S1 (entry data shape, `kanban-board.utils.ts`, the three theme files, registration and
  public surface) lands first because the components, stories and specs import the types, helpers and theme constants;
  S2 (the three components, their specs, the dnd spec and the contract spec) consumes S1; S3 (callers, style source,
  shared export/bundle files, probe specs, READMEs and gates) closes the row.
- **Independent workstreams:** after S1 the three component folders are disjoint (board, card, column) and could run
  with parallel writers; the task keeps one implementer and one commit per slice. Caller updates and the W3 shared
  edits are isolated in S3.
- **Shared mutable state:** W3 shared files (`src/tailwind.lib.css`, `src/assets/core.css`, `package.json`,
  `scripts/bundle-styles.mjs`, `README.md`) are edited only in the final commit of the row, on top of the branch tip;
  the concurrent R13-R15 and R19-R21 work is not touched.
- **Smallest safe decomposition:** one implementer, three slices matching `checks.md` (S1 setup, S2 components, S3
  callers/shared/gates), one commit per slice, fixed test names and counts (board 26, card 12, column 10, utils 10,
  contract 6, parity 1, dnd 3, isolation 6, packaging 4).

## Complexity

- Score: 7
- Justification: three React components plus three byte-equal reference theme files, entry interfaces/types/helpers and
  registration; the existing dnd-kit board and keyboard state machine are adapted to the reference props, markup,
  translations, ARIA roles and validation path; the public surface is trimmed from 14 names to 8 with internal helpers
  moved; the 334-line stylesheet is deleted with a Tailwind `@source` and export/bundle/README/demo updates; the three
  component specs, helper, contract, parity and dnd specs replace three legacy specs and the packaging, subpath, scrum
  and Playwright specs are updated; no data migration and no dependency change.

## Regression test

required: the existing `tests/unit/kanban-subpath-isolation.spec.ts`, `tests/integration/kanban-packaging.spec.ts`,
`tests/unit/kanban-dnd-rejections.spec.tsx` and the scrum suites (`tests/unit/scrum.spec.tsx`,
`tests/unit/scrum-subpath-isolation.spec.ts`, `tests/integration/scrum-packaging.spec.ts`) guard the `./kanban`
package surface, subpath isolation and the scrum consumer; the new `tests/unit/components/kanban-board.spec.tsx`,
`kanban-card.spec.tsx`, `kanban-column.spec.tsx`, `kanban-board-utils.spec.ts`, `kanban-contract.spec.tsx` and
`kanban-theme-parity.spec.ts` guard the board/card/column contracts, the translation and ARIA semantics, the move
validation and keyboard state machine, the reference theme parity, the registration and the entry surface;
`npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface and the
stories. `checks.md` C23 is the added check whose proofs include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the shared working tree preserved; details
in `evidence/baseline-gates.md`.

- Scoped ESLint (`src/kanban`, the kanban unit/integration/Playwright specs, `demo/pages/KanbanPage.tsx`, `src/scrum`) -
  exit 0, `ESLint: No issues found`
- Scoped Jest (kanban 6 suites) - 6 suites / 122 tests passed (2.506 s)
- Scoped Jest (scrum 4 suites) - 4 suites / 61 tests passed (2.093 s)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357
  for-angular sources, 25 contracts`)
- `npx tsc --noEmit -p tsconfig.json` - exit 2 at snapshot time, not from kanban: two errors in
  `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` from the concurrent R21 code-editor delegate
  (entry already renamed to `DecafCodeEditor`, caller update still pending); no kanban file named. The implementer
  records the clean run once that concurrent change lands.
- Full `npm run lint`, `npm run test:all`, `npm run test:circular` and the build-only gates were not re-run by the
  planner (shared tree with concurrent delegates; build commands write generated output outside the planning folder) -
  the implementer runs every row gate.

## Live scenario

Pass predicate: on the demo kanban page (or the Storybook board stories), the board renders the configured columns in
order with the translated board/column/card names and keyboard help, grouped cards with `role="group"` names from
`component.kanban.card_label` inside `list`/`listitem` ownership, and one polite live region; `Space`/arrow keys/`Enter`/
`Escape`/`E`/`F2`, the move buttons and pointer drops emit `onTaskMoved`/`onTaskReordered` with full-list indices
(against the unfiltered lists while a filter hides cards) or reject with the reference reason and announce through the
catalog keys; loading shows the spinner status, error shows the `role="alert"` with a working retry, empty board and
empty column show the translated empty state, read-only keeps selection and hides edit/drag, disabled leaves no
focusable card, over-limit marks the column, and the palette toggles `dcf-palette-dark` through the media service. On
the spec route this is covered by `checks.md` C8-C13, C16-C18 and C23.

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/kanban/`:

- `plan.md` - 25 EARS criteria in 4 slices, 5 one-way doors, Shape with path/drawing/Changes underneath/Data: none/state
  diagram, Surface `None`, Assumptions (5 flagged decisions, 5 confirmed), Differences from the source, Sources, Skills,
  Complexity (7) and Regression test (`required`). `validate_plan.py`: exit 0 (0 errors, 0 warnings).
- `checks.md` - 23 checks in 4 slices, fixed test names and counts (board 26, card 12, column 10, utils 10, contract 6,
  parity 1, dnd 3, isolation 6, packaging 4), Coverage join (15 sets including the 25 acceptance criteria), Swept (9
  dimensions), Handoff. `validate_checks.py`: exit 0 (0 errors, 17 warnings - lone command proofs for the grep/test
  commands, same class as prior rows).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md` and `REVIEWER-PROMPT.md` - feature playbook steps copied as written, the fixed test names,
  the `## Files to change` list (53 paths incl. deletions) and the `## Code map` with
  `First query: no index - use the paths below.` (no Graphify/CodeGraph index).
- `prompt-frontend.md` - target, analog, kit primitives and tokens, stories, quality floor and verification filled from
  files opened in this run.
- Angular-exclusive library assessment: `@angular/cdk/drag-drop` is Angular-exclusive with no framework-neutral core;
  POLICY P2 already maps it to `@dnd-kit/core` + `@dnd-kit/sortable` (installed regular dependencies). No component
  excluded, no vendor substituted, no dependency change.
- Dependency check: R26 has no logical dependency on R16 (flagged); R13-R15 and concurrent R19-R21 working-tree work
  stays untouched.
- Reference: for-angular `80bb2db4`; `src/kanban/` unchanged from the roadmap pin `b618a724`; inventory not edited
  (flagged, no reference change).
- No code change, no commit, no push, no dependency install, no worktree, no other agent; only this spec folder was
  created. Documented symbols: none (planning artifacts only; the implementer will document the entry types/helpers,
  the three theme modules, `DecafKanbanBoard`, `DecafKanbanCard`, `DecafKanbanColumn` and `registerKanbanComponents`).

STATUS: DONE

## Implementer completion (R26 integration lane)

S3 integration completed on top of `evidence/R26-COMPONENTS.md`; detailed proofs, flagged decisions and the
concurrent-work state are in `evidence/R26-INTEGRATION.md`. No commit, push, install or dependency change was made.

- W2 callers migrated: `src/scrum/SprintBoard.tsx`, `src/scrum/Backlog.tsx`, `demo/pages/KanbanPage.tsx` render
  `DecafKanbanBoard`; `demo/main.tsx`, `src/scrum/README.md` and root `README.md` drop the removed kanban
  stylesheet import.
- Shared files: `src/tailwind.lib.css` sources `./kanban/**/*.{ts,tsx}` alongside the concurrent calendar source;
  `src/assets/core.css` regenerated; `package.json` drops `./kanban/styles.css`; `scripts/bundle-styles.mjs` drops
  the kanban bundle block.
- Specs and guards updated to the reference DOM/8-name surface: `tests/unit/scrum.spec.tsx`,
  `tests/unit/kanban-subpath-isolation.spec.ts`, `tests/integration/kanban-packaging.spec.ts`,
  `tests/playwright/kanban-*`, `tests/playwright/scrum-{board,a11y}.spec.ts`,
  `tests/integration/for-react-declaration-resolution.spec.ts`.
- Flagged outside-list caller fixes: `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` and
  `demo/pages/CodeEditorPage.tsx` rename the removed `CodeEditor` to `DecafCodeEditor` (R21 stale callers that blocked
  `tsc` and `build:prod`).
- Storybook visual check: board, card and column stories opened in light and dark at 375 px and 1280 px; columns
  stack at 375 px, stay in a row at 1280 px, dark palette applies and there is no horizontal overflow; no screenshots
  committed.
- R13-R15 and R19-R21 preserved: concurrent work was not reverted, amended, reset or stashed; shared calendar
  integration remains intact.
- Gates: `npm run lint` exit 0; `npx tsc --noEmit -p tsconfig.json` exit 0; `npm run build:prod` exit 0;
  `npm run test:lib` exit 0; `npm run test:circular` exit 0; program gate `ok: 34 rows`; `npm run build-storybook`
  exit 0. `npm run test:all` exits 1 only because of five concurrent non-R26 suites (code-editor, code-editor-demo,
  barcode-demo, math-packaging, chat-artifact-panels); all kanban and scrum suites pass.
- Documented symbols: JSDoc references updated in `SprintBoard`, `Backlog` and `KanbanPage`; no new public symbol.
- Tokens: implementer: not available (the harness exposes no token report for this run).

STATUS: DONE
