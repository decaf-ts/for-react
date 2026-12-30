# Scrum

**Approved**: 2026-12-30 - user: "Plan R27 scrum components with current for-angular reference in dedicated R27 spec folder. Owner authorizes three independent component rows concurrently; graph/builders excluded; page features deferred. Current shared tree has uncommitted rows; preserve all work, do not run heavy global gates. Explicitly inspect existing R26 kanban migrations: scrum consumes kanban, and dependency should be satisfied by the in-flight R26 implementation before scrum implementation; plan lane boundaries and avoid touching concurrent kanban files. Assess dependencies including Angular-exclusive ones; exclude only when there is no framework-neutral core and policy has no established mapping. No implementation, commit, push, install, worktree, subagents or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R27 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `ea1b604e` (`DECAF-26_newForAngular`, read-only; no `src/scrum/`
or `src/kanban/` path changed between the roadmap pin `b618a724` and this commit - `evidence/reference-delta.md`).

## Problem

An application that imports `@decaf-ts/for-react/scrum` gets an older port of the scrum entry, not the current
for-angular contract. `Backlog`, `SprintBoard` and `SprintSelector` keep the old names plus the `*Component` aliases;
every label, placeholder, status and message is a hardcoded English default or a plain string resolved by the host
page instead of the shipped `component.scrum.*` catalog keys; the sprint selector and the backlog assignment control
render raw native `<select>` elements instead of the R11 `DecafSelect` combobox; the backlog cannot project a custom
card template/body through the composed board's `renderCard` render prop and its assignment select carries its own
`dcf-scrum-backlog__*` hand-written CSS classes from a 115-line `scrum.css`; the sprint board and backlog wrappers do
not expose the reference Tailwind `theme.ts` maps, the theme override, the `node` emit bridge, `uid`/`locale`/
`refreshing`/`enableDarkMode` parity, the translated accessible labels, the keyboard-help/status ARIA wiring or the
folder README/story layout; the entry exports the Angular `*Component` aliases and no registration function while the
reference `public-api.ts` exports the themes, constant, helper and typed events; and the entry's `Backlog.tsx`/
`SprintBoard.tsx` still import the removed `KanbanBoard` name, so the in-flight R26 kanban migration already breaks
the scrum unit suite on the shared tree. Consumers in the demo page, the scrum specs and the Playwright specs pin the
old names, classes and the `./scrum/styles.css` export.

The people who pay are every application that embeds a sprint board, backlog or sprint picker, the R33 close-out that
would otherwise carry an old-style entry with hand-written CSS and English-only copy, and assistive-technology users
who lose the reference select names, status regions and translated labels.

When this ships, `@decaf-ts/for-react/scrum` exports `DecafSprintSelector`, `DecafScrumSprintBoard` and
`DecafScrumBacklog` with the three reference themes byte for byte, the reference props, defaults, unions and
controlled prop contract, a `renderCard` render prop forwarded to the composed `DecafKanbanBoard`, the reference
sprint-assignment rejection ladder, translated defaults and status text from the shipped `component.scrum.*` catalog
keys, the reference `DecafSelect` composition with its ARIA wiring, an explicit idempotent `registerScrumComponents()`
for the three `ngx-decaf-scrum-*`/`ngx-decaf-sprint-selector` tags, and a trimmed 9-name public surface; the old
files, aliases and `scrum.css` are gone and the scrum utilities ship through the compiled `styles.css`.

## Shape

This reuses the R26 `DecafKanbanBoard` (already planned and in flight; its 8-name public surface is the approved R26
contract, not the removed `KanbanBoard`), the R11 `DecafSelect` combobox, the R02 `useTranslate`/`useRgxBase` hooks
and catalogs, the R05 `mergeTheme`/`ThemeOverride` and `expectThemeOverrideRendered`, the R01
`ReactEngineKeys.DARK_PALETTE_CLASS`, `IRgxNode.emit` and `RgxRenderingEngine.registerComponent`, and the existing
`component.scrum.*` catalog keys in `en.json` and `pt.json` (verified equal to for-angular key by key; no catalog
edit). The rules that change an outcome (sprint-id normalization, backlog scoping, sprint-board scoping, the
assignment rejection ladder and card-event isolation) live in the pure helper/interfaces and component event handlers
and run under Jest/RTL without a browser; only pointer drag and focus stay delegated to the composed kanban board.

1. input: the consumers pass the reference props, the optional `renderCard` render prop and `node` to
   `DecafSprintSelector` (door 3), `DecafScrumSprintBoard` (door 4) and `DecafScrumBacklog` (door 5)
2. `DecafSprintSelector` (door 3) renders `<div>` with the merged `sprintSelectorTheme` slots (`root`, `control`,
   `status`), `aria-busy` while loading, `dcf-palette-dark` while dark, a `DecafSelect` in controlled mode with the
   `${instanceId || uid}-select` id/name, translated label/placeholder, `options` from `sprints`, `ariaDescribedBy`
   pointing at a polite `role="status"` span (`${idPrefix}-status`) while loading or with no sprints, and emits
   `onSprintSelected` plus `node.emit('sprintSelectedEvent', { sprintId })` with `null` for the placeholder
3. `DecafScrumBacklog` (door 5) filters `items` through `scrumSprintIdOf` to the backlog population, builds a
   single-column `KanbanConfig` with `SCRUM_BACKLOG_COLUMN_ID` and the translated `columnTitle`, renders
   `DecafKanbanBoard` and wraps each card through `renderCard` with `theme.card`, `data-scrum-backlog-task-id`, the
   caller `renderCard(context)` or `theme.title` fallback and a `theme.assignment`/`theme.control` `DecafSelect`
   showing the task's current sprint; its change handler runs the assignment rejection ladder
   (`disabled`, `readonly`, `loading`, `error`, `unchanged`, `unknown-sprint`) and emits
   `onSprintAssignmentRequested`/`onSprintAssignmentRejected` plus the matching `node.emit`; the wrapper stops click,
   double-click, mouse, pointer, touch and keyboard events before they reach the card
4. `DecafScrumSprintBoard` (door 4) filters `items` through `scrumSprintIdOf` to `sprintId` and renders
   `DecafKanbanBoard` with the same `config`, forwarded state props and a `renderCard` that uses the caller render prop
   or `theme.title`; every kanban task callback is re-emitted as `onTaskMoved`/`onTaskReordered`/`onTaskSelected`/
   `onTaskEditRequested`/`onTaskMoveRejected` plus `node.emit` with the event payload and the active `sprintId`;
   `onSelectionCleared`/`onRetryRequested` pass through unchanged
5. out: `src/scrum/public-api.ts` (door 2) exports the 9 runtime names and the entry types; `register-scrum.ts`
   (door 2) registers `ngx-decaf-sprint-selector`, `ngx-decaf-scrum-sprint-board` and `ngx-decaf-scrum-backlog` as
   `display` with no import side effect; `src/tailwind.lib.css` (door 1) sources `./scrum/**/*.{ts,tsx}` and
   `src/assets/core.css` carries the compiled utilities; `demo/pages/ScrumPage.tsx`, `demo/main.tsx`, the scrum README
   and root README (door 6) use the new names and drop the deleted stylesheet import

```mermaid
flowchart TD
    A["DecafSprintSelector (door 3)"] --> B["sprintSelectorTheme + mergeTheme (door 1 / exists)"]
    A --> C["DecafSelect (exists, R11) + useTranslate (exists)"]
    A --> D["node.emit + onSprintSelected (exists / E4 E8)"]
    E["DecafScrumBacklog (door 5)"] --> F["scrumSprintIdOf + SCRUM_BACKLOG_COLUMN_ID (door 2)"]
    E --> G["DecafKanbanBoard (exists, R26 contract) + renderCard (exists / E11)"]
    E --> C
    E --> B2["scrumBacklogTheme (door 1)"]
    H["DecafScrumSprintBoard (door 4)"] --> F
    H --> G
    H --> B3["scrumSprintBoardTheme (door 1)"]
    I["public-api.ts + register-scrum.ts (door 2)"] --> A
    I --> E
    I --> H
    J["src/tailwind.lib.css + src/assets/core.css (door 1)"] --> B
    J --> B2
    J --> B3
    K["demo ScrumPage + READMEs + tests (door 6)"] --> A
    K --> E
    K --> H
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "scrum" was the old `Backlog`/`SprintBoard`/`SprintSelector` port with hardcoded English copy, raw native selects, BEM CSS and `*Component` aliases; now it is `DecafScrumBacklog`/`DecafScrumSprintBoard`/`DecafSprintSelector` on the reference contract (translated `component.scrum.*` copy, reference Tailwind themes, `DecafSelect` combobox, `DecafKanbanBoard` composition with `renderCard`, controlled props, 9-name surface) - readers: `demo/pages/ScrumPage.tsx`, `src/scrum/README.md`, root `README.md` Scrum section, `tests/unit/components/*scrum*`, `tests/unit/scrum-*.spec*`, `tests/integration/scrum-packaging.spec.ts`, `tests/playwright/scrum-*` |
| styling source | `src/scrum/scrum.css` is deleted; `src/tailwind.lib.css` adds `@source "./scrum/**/*.{ts,tsx}";`, `src/assets/core.css` is regenerated, `package.json` drops `./scrum/styles.css`, `scripts/bundle-styles.mjs` drops the scrum block, `demo/main.tsx` drops the CSS import, root `README.md` and `src/scrum/README.md` drop the stylesheet import line - readers: `scripts/build-lib-css.mjs`, `tests/integration/scrum-packaging.spec.ts` |
| components | new `src/scrum/components/{sprint-selector,scrum-sprint-board,scrum-backlog}/` folders (component, theme, README, story each), `src/scrum/{types.ts,interfaces.ts,helpers.ts,constants.ts,register-scrum.ts}`, rewritten `public-api.ts`/`index.ts`; old `Backlog.tsx`, `SprintBoard.tsx`, `SprintSelector.tsx`, `scrum.types.ts`, `scrum.css` deleted |
| engine | no engine change; the R26 `DecafKanbanBoard`, `RgxRenderingEngine.registerComponent` and `IRgxNode.emit` are reused; `node` replaces the Angular `handlers`/`events` registries (E4) |
| stored data | nothing persisted; the shipped `component.scrum.*` keys in `en.json` and `pt.json` are reused unchanged |

Data: none - the components render caller-supplied tasks, sprints and state props and emit events; nothing is stored,
migrated or backfilled.

```mermaid
stateDiagram-v2
    [*] --> Resting : selector renders selectedSprintId or null
    Resting --> Requested : sprint chosen (onSprintSelected emitted, value restored)
    Requested --> Resting : host updates selectedSprintId or ignores the request
    Resting --> Loading : loading prop true (select disabled, status text)
    Loading --> Resting : loading prop false
    Resting --> Empty : sprints prop empty (select disabled, empty status text)
    Empty --> Resting : sprints supplied
    Resting --> BacklogIdle : backlog renders one column of unassigned tasks
    BacklogIdle --> AssignRequested : valid sprint chosen (onSprintAssignmentRequested emitted)
    BacklogIdle --> AssignRejected : disabled, readonly, loading, error, unchanged or unknown-sprint
    AssignRequested --> BacklogIdle : host updates items or ignores the request (select stays on current sprint)
    AssignRejected --> BacklogIdle : select stays on current sprint
```

## Surface

None - the entry is a React module with exported components, themes, one constant, one helper, one registration
function and the entry types; no HTTP route, command or network contract is added.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Styling: three reference theme files, old CSS deleted, shipped utilities | `src/scrum/components/sprint-selector/theme.ts` exports `ISprintSelectorTheme` (`root`, `status`, `control`) and `sprintSelectorTheme`; `src/scrum/components/scrum-sprint-board/theme.ts` exports `IScrumSprintBoardTheme` (`root`, `title`) and `scrumSprintBoardTheme`; `src/scrum/components/scrum-backlog/theme.ts` exports `IScrumBacklogTheme` (`root`, `card`, `title`, `assignment`, `control`) and `scrumBacklogTheme`; all three class maps are byte-equal to for-angular `ea1b604e` and import only types; `src/scrum/scrum.css` is deleted; `src/tailwind.lib.css` adds `@source "./scrum/**/*.{ts,tsx}";`; `src/assets/core.css` is regenerated; `package.json` removes `"./scrum/styles.css"`, `scripts/bundle-styles.mjs` removes the scrum block, `demo/main.tsx` removes the CSS import | Keeping `src/scrum/scrum.css` and `./scrum/styles.css` with theme constants repeating the old class names, or a new per-entry Tailwind build - C2/C4 require byte-equal reference themes and deletion of the old CSS, and the root `styles.css` carries the utilities once sourced (`evidence/PROPOSALS.md`, Fork B) |
| 2. Entry data shape, helpers, public surface and registration | `src/scrum/types.ts` exports `ScrumAssignmentRejectionReason = 'disabled' \| 'error' \| 'loading' \| 'readonly' \| 'unchanged' \| 'unknown-sprint'`; `src/scrum/constants.ts` exports `SCRUM_BACKLOG_COLUMN_ID = 'backlog'`; `src/scrum/helpers.ts` exports `scrumSprintIdOf<T>(config, item): string \| null`; `src/scrum/interfaces.ts` exports `ScrumSprint`, `ScrumConfig<T> extends KanbanConfig<T>`, `SprintSelectionEvent`, `BacklogReorderEvent<T>`, `BacklogReorderRejectedEvent<T>`, `SprintAssignmentRequestedEvent<T>`, `SprintAssignmentRejectedEvent<T>`, `SprintBoardMoveEvent<T>`, `SprintBoardReorderEvent<T>`, `SprintBoardSelectionEvent<T>`, `SprintBoardMoveRejectedEvent<T>`; `src/scrum/public-api.ts` exports exactly the 9 runtime names `DecafSprintSelector`, `sprintSelectorTheme`, `DecafScrumSprintBoard`, `scrumSprintBoardTheme`, `DecafScrumBacklog`, `scrumBacklogTheme`, `SCRUM_BACKLOG_COLUMN_ID`, `scrumSprintIdOf`, `registerScrumComponents` plus the entry types (`ISprintSelectorTheme`, `IScrumSprintBoardTheme`, `IScrumBacklogTheme`, the eleven interfaces above, `ScrumAssignmentRejectionReason`, `DecafSprintSelectorProps`, `DecafScrumSprintBoardProps`, `DecafScrumBacklogProps`); `src/scrum/index.ts` re-exports `public-api.js` with no side effect; `src/scrum/register-scrum.ts` exports `registerScrumComponents(): void` calling `RgxRenderingEngine.registerComponent` for `ngx-decaf-sprint-selector`, `ngx-decaf-scrum-sprint-board` and `ngx-decaf-scrum-backlog` with `{ kind: 'display' }`; the old `Backlog`/`BacklogComponent`/`SprintBoard`/`SprintBoardComponent`/`SprintSelector`/`SprintSelectorComponent` names are not exported | Keeping the 8-key surface with the old names/aliases - the reference `public-api.ts` exports the three themes plus constant and helper; AD-015 and W6 forbid the old names and aliases (`evidence/PROPOSALS.md`, Fork C) |
| 3. `DecafSprintSelector` contract and select composition | `src/scrum/components/sprint-selector/{DecafSprintSelector.tsx,README.md,DecafSprintSelector.stories.tsx}`: `DecafSprintSelectorProps` keeps the reference names/defaults/unions `sprints` (`[]`), `selectedSprintId` (`null`), `label` (`''`), `placeholder` (`''`), `disabled` (`false`), `loading` (`false`), `instanceId` (`''`), `className` (`''`), `uid` (stable sanitized `useId` default, never `Math.random`), `locale` (`''`), `refreshing` (`false`), `enableDarkMode` (`true`), `theme?: ThemeOverride<ISprintSelectorTheme>`, `node?: IRgxNode`, `onSprintSelected?: (event: SprintSelectionEvent) => void`; the callback also emits `node?.emit('sprintSelectedEvent', { sprintId })`; the component is a React 19 function component with no `forwardRef`, merges the theme through `mergeTheme`, reads `useTranslate`, applies `dcf-palette-dark` on the root while dark and `enableDarkMode` is not false, renders the `theme.root`/`theme.control`/`theme.status` slots with a controlled `DecafSelect` (`name`/`for` `${idPrefix}-select`, translated `label` from prop or `component.scrum.selector.label`, translated `placeholder` from prop or `component.scrum.selector.placeholder`, `options` from `sprints` as `{ value, text }`, `controlled`, `disabled` when `disabled \|\| loading`, `ariaDescribedBy` `${idPrefix}-status` only while the status renders), the polite `role="status"` span with `component.scrum.selector.loading` while loading else `component.scrum.selector.empty` when `sprints` is empty, `aria-busy="true"` while loading, and emits `{ sprintId }` with the raw non-empty string or `null` for the placeholder while the select keeps showing the host `selectedSprintId` | Keeping the raw native `<select>`, the hardcoded English defaults/status text, or reading the translation through props only - C5/C6/C7/C8 and the reference `select`/status contract define the control and copy (`evidence/PROPOSALS.md`, Fork A) |
| 4. `DecafScrumSprintBoard` contract | `src/scrum/components/scrum-sprint-board/{DecafScrumSprintBoard.tsx,README.md,DecafScrumSprintBoard.stories.tsx}`: `DecafScrumSprintBoardProps<T>` keeps the reference names/defaults/unions `items` (`[]`), `config` (required), `sprintId` (required string), `selectedId` (`null`), `readonly` (`false`), `disabled` (`false`), `loading` (`false`), `error` (`null`), `filter` (`null`), `label` (`''`), `emptyMessage` (`''`), `loadingMessage` (`''`), `errorMessage` (`''`), `retryLabel` (`''`), `showDragHandles` (`true`), `instanceId` (`''`), `className` (`''`), `uid` (stable sanitized `useId` default), `locale` (`''`), `refreshing` (`false`), `enableDarkMode` (`true`), `theme?: ThemeOverride<IScrumSprintBoardTheme>`, `node?: IRgxNode`, `renderCard?: KanbanCardRenderer<T>` and callbacks `onTaskMoved`, `onTaskReordered`, `onTaskSelected`, `onTaskEditRequested`, `onSelectionCleared`, `onTaskMoveRejected`, `onRetryRequested`; the component is a React 19 function component with no `forwardRef`, renders a root `div` with `theme.root + className` and `data-sprint-id={sprintId}` plus `dcf-palette-dark` while dark, renders `DecafKanbanBoard` with `items` filtered to `scrumSprintIdOf(config, item) === sprintId`, the same `config`, the forwarded state props (`selectedId`, `readOnly={readonly}`, `disabled`, `loading`, `error`, `filter`, resolved `label`/messages/`retryLabel` from the `component.scrum.sprint_board.*` keys, `showDragHandles`, `instanceId`), a `renderCard` that returns the caller render prop or `<span className={theme.title}>{config.title(task)}</span>`, and forwards `onSelectionCleared`/`onRetryRequested`; each task callback emits the kanban payload plus `sprintId` through the callback and `node.emit` with the reference output names (`taskMovedEvent`, `taskReorderedEvent`, `taskSelectedEvent`, `taskEditRequestedEvent`, `taskMoveRejectedEvent`) | Keeping the old `SprintBoard` host wrapper/classes, the English defaults, or emitting un-scoped kanban payloads - C6/C7/C8/E4/E8 and the reference `scrum-sprint-board` README/spec define the contract (`evidence/PROPOSALS.md`, Fork A/C) |
| 5. `DecafScrumBacklog` contract and assignment ladder | `src/scrum/components/scrum-backlog/{DecafScrumBacklog.tsx,README.md,DecafScrumBacklog.stories.tsx}`: `DecafScrumBacklogProps<T>` keeps the reference names/defaults/unions `items` (`[]`), `config` (required), `sprints` (`[]`), `selectedId` (`null`), `readonly` (`false`), `disabled` (`false`), `loading` (`false`), `error` (`null`), `filter` (`null`), `label` (`''`), `columnTitle` (`''`), `emptyMessage` (`''`), `loadingMessage` (`''`), `errorMessage` (`''`), `retryLabel` (`''`), `assignmentLabel` (`''`), `assignmentPlaceholder` (`''`), `showDragHandles` (`true`), `instanceId` (`''`), `className` (`''`), `uid` (stable sanitized `useId` default), `locale` (`''`), `refreshing` (`false`), `enableDarkMode` (`true`), `theme?: ThemeOverride<IScrumBacklogTheme>`, `node?: IRgxNode`, `renderCard?: KanbanCardRenderer<T>` and the eight callbacks `onBacklogReordered`, `onBacklogReorderRejected`, `onSprintAssignmentRequested`, `onSprintAssignmentRejected`, `onTaskSelected`, `onTaskEditRequested`, `onSelectionCleared`, `onRetryRequested`; the component renders a root `div` with `theme.root + className` and `dcf-palette-dark` while dark, filters `items` to `scrumSprintIdOf(config, item) === null`, builds a one-column `KanbanConfig` `{ id, title, status: () => SCRUM_BACKLOG_COLUMN_ID, columns: [{ id: SCRUM_BACKLOG_COLUMN_ID, title: columnTitle \|\| translate('component.scrum.backlog.column_title') }] }`, renders `DecafKanbanBoard` and wraps each card through `renderCard` with `theme.card` + `data-scrum-backlog-task-id={String(config.id(task))}`, the caller `renderCard(context)` or `<span className={theme.title}>{config.title(task)}</span>`, then `theme.assignment`/`theme.control` holding a controlled `DecafSelect` showing the task's current sprint, named through `component.scrum.backlog.assignment_name` with params `{ label: translated assignmentLabel (prop or `component.scrum.backlog.assignment_label`), taskTitle: config.title(task) }`, placeholder from prop or `component.scrum.backlog.assignment_placeholder`, options from `sprints`, `disabled` when `!canAssign \|\| sprints.length === 0` with `canAssign = !disabled && !readonly && !loading && !error && sprints.length > 0`; its change handler restores the displayed value to the task's current sprint and applies the rejection ladder in order `disabled`, `readonly`, `loading`, `error`, `unchanged` (empty or equals the current sprint), `unknown-sprint` (id absent from `sprints`), emitting only `onSprintAssignmentRejected({ task, sprintId, previousSprintId, reason })` + `node.emit('sprintAssignmentRejectedEvent', event)` on rejection or `onSprintAssignmentRequested({ task, sprintId, previousSprintId })` + `node.emit('sprintAssignmentRequestedEvent', event)` otherwise; the wrapper stops click, double-click, mouse, pointer, touch and keyboard propagation before the card; `onBacklogReordered`/`onBacklogReorderRejected` map the kanban reorder/rejection payloads and emit `backlogReorderedEvent`/`backlogReorderRejectedEvent`; selection/edit/clear/retry callbacks and `taskSelectedEvent`/`taskEditRequestedEvent`/`selectionClearedEvent`/`retryRequestedEvent` pass through unchanged; `items` is never mutated | Keeping the old backlog host wrapper, the native `<select>`, the English defaults, the readOnly/readonly alias pair, or assigning the accepted sprint directly - C5/C6/C7/E4/E8 and the reference `scrum-backlog` README/spec define the controlled contract (`evidence/PROPOSALS.md`, Fork A/C) |
| 6. Caller migration, specs, READMEs and shared files | `demo/pages/ScrumPage.tsx` imports and renders `DecafSprintSelector`, `DecafScrumBacklog` and `DecafScrumSprintBoard` with the `readonly` prop and no other logic change; `demo/main.tsx` drops `../src/scrum/scrum.css`; `src/scrum/README.md` and the root `README.md` Scrum section use the new names and drop the `@decaf-ts/for-react/scrum/styles.css` import line; `tests/unit/components/{sprint-selector.spec.tsx,scrum-sprint-board.spec.tsx,scrum-backlog.spec.tsx,scrum-contract.spec.tsx,scrum-theme-parity.spec.ts}` created; `tests/unit/scrum.spec.tsx` deleted; `tests/unit/scrum-utils.spec.ts` kept; `tests/unit/scrum-subpath-isolation.spec.ts` (6 cases, 9-name surface, no old names, no `styles.css`), `tests/integration/scrum-packaging.spec.ts` (4 cases, 9 exports, no `./scrum/styles.css`) and `tests/playwright/scrum-{board,a11y}.spec.ts` + `scrum-helpers.ts` updated to the new DOM hooks; in the final shared commit on top of the branch tip: `src/tailwind.lib.css`, regenerated `src/assets/core.css`, `package.json` (remove `./scrum/styles.css`; no dependency change), `scripts/bundle-styles.mjs` (remove the scrum block) | Leaving callers, tests and READMEs on removed names/classes/styles or rebuilding the demo page - W2 requires updating import/call when a symbol is removed, W5 keeps the branch green at every commit, and R33 owns the demo rebuild (`evidence/PROPOSALS.md`, Fork C/B) |

- Nothing else in this change is hard to reverse.

## Criteria

### S1: Entry data shape, helpers, themes and registration (P1)

The entry ships the reference data shapes, helpers, three theme maps, registration and trimmed surface.

**Acceptance Criteria**

1. The `src/scrum/` entry SHALL contain `types.ts`, `interfaces.ts`, `helpers.ts`, `constants.ts`, `register-scrum.ts`, `public-api.ts`, `index.ts`, `README.md` and the three component folders `components/sprint-selector/`, `components/scrum-sprint-board/`, `components/scrum-backlog/`, each with `Decaf<Name>.tsx`, `theme.ts`, `README.md` and `Decaf<Name>.stories.tsx`; the old `Backlog.tsx`, `SprintBoard.tsx`, `SprintSelector.tsx`, `scrum.types.ts` and `scrum.css` SHALL be deleted.
2. The `src/scrum/types.ts`, `constants.ts`, `helpers.ts` and `interfaces.ts` modules SHALL export the reference shapes: `ScrumAssignmentRejectionReason` with the six reference members, `SCRUM_BACKLOG_COLUMN_ID` equal to `'backlog'`, `scrumSprintIdOf(config, item)` returning `null` for `null`/`undefined`/empty string and `String(value)` otherwise without trimming, `ScrumSprint { id, title, description? }`, `ScrumConfig<T> extends KanbanConfig<T> { sprint }`, `SprintSelectionEvent`, `BacklogReorderEvent<T>`, `BacklogReorderRejectedEvent<T>`, `SprintAssignmentRequestedEvent<T>`, `SprintAssignmentRejectedEvent<T>`, `SprintBoardMoveEvent<T>`, `SprintBoardReorderEvent<T>`, `SprintBoardSelectionEvent<T>` and `SprintBoardMoveRejectedEvent<T>`.
3. The three `theme.ts` modules SHALL export `ISprintSelectorTheme`/`sprintSelectorTheme`, `IScrumSprintBoardTheme`/`scrumSprintBoardTheme` and `IScrumBacklogTheme`/`scrumBacklogTheme` as `as const satisfies` objects whose class strings are byte-equal to for-angular `ea1b604e` `src/scrum/components/{sprint-selector,scrum-sprint-board,scrum-backlog}/theme.ts`, and SHALL contain only `import type` statements.
4. IF `src/scrum/scrum.css` is deleted THEN `src/tailwind.lib.css` SHALL include `@source "./scrum/**/*.{ts,tsx}";`, `src/assets/core.css` SHALL be regenerated with `npm run build:lib-css` and include the scrum theme utilities, `package.json` SHALL NOT declare `exports["./scrum/styles.css"]`, and `scripts/bundle-styles.mjs` SHALL NOT bundle a scrum stylesheet.
5. The `src/scrum/public-api.ts` module SHALL export exactly the 9 runtime names `DecafSprintSelector`, `sprintSelectorTheme`, `DecafScrumSprintBoard`, `scrumSprintBoardTheme`, `DecafScrumBacklog`, `scrumBacklogTheme`, `SCRUM_BACKLOG_COLUMN_ID`, `scrumSprintIdOf` and `registerScrumComponents` plus the entry types, and SHALL NOT export `Backlog`, `BacklogComponent`, `SprintBoard`, `SprintBoardComponent`, `SprintSelector` or `SprintSelectorComponent`; `src/scrum/index.ts` SHALL re-export `public-api.js` with no registration side effect.
6. WHEN `registerScrumComponents()` is called THEN `RgxRenderingEngine.components(...)` SHALL resolve `ngx-decaf-sprint-selector` to `DecafSprintSelector`, `ngx-decaf-scrum-sprint-board` to `DecafScrumSprintBoard` and `ngx-decaf-scrum-backlog` to `DecafScrumBacklog` with kind `display`, repeated calls SHALL be no-ops, and importing the entry SHALL NOT register any tag.

### S2: `DecafSprintSelector` component (P1)

The sprint selector ships the reference props, `DecafSelect` composition, translations, status region and output bridge.

**Acceptance Criteria**

7. The `DecafSprintSelector` component SHALL be a React 19 function component with no `forwardRef` implementing `DecafSprintSelectorProps` with the reference prop names and defaults listed in door 3, `theme?: ThemeOverride<ISprintSelectorTheme>` merged through `mergeTheme`, `node?: IRgxNode` and `onSprintSelected`, and SHALL render under `StrictMode` and on the server without `window` or `document`.
8. WHEN `DecafSprintSelector` renders THEN the root SHALL be a `div` carrying the merged `root` slot, caller `className`, `dcf-palette-dark` while dark and `enableDarkMode` is not false and `aria-busy="true"` while `loading`; the `control` slot SHALL wrap a `DecafSelect` with `name`/`for` equal to `${idPrefix}-select` (`instanceId` when non-empty else `uid`), translated `label` equal to `label || translate('component.scrum.selector.label')`, translated `placeholder` equal to `placeholder || translate('component.scrum.selector.placeholder')`, `options` mapped from `sprints` to `{ value: sprint.id, text: sprint.title }`, `controlled`, `disabled` while `disabled || loading`, and `ariaDescribedBy` equal to `${idPrefix}-status` only while the status renders; WHILE `loading` or `sprints` is empty the component SHALL render a `span` with the `status` slot and id `${idPrefix}-status`, `role="status"` and `aria-live="polite"` whose text is `translate('component.scrum.selector.loading')` while loading else `translate('component.scrum.selector.empty')`, and SHALL render no status span otherwise.
9. WHEN a sprint option is chosen THEN `DecafSprintSelector` SHALL emit `onSprintSelected({ sprintId })` and `node.emit('sprintSelectedEvent', { sprintId })` where `sprintId` is the non-empty string value or `null` for the placeholder/empty value, and the control SHALL keep displaying the host `selectedSprintId` until the host changes it; template ids SHALL use `instanceId` when set and `uid` otherwise.
10. The component SHALL render every `sprintSelectorTheme` slot, apply the `control` slot only to the wrapper around the select and not to its label, follow the dark palette through the media service only while `enableDarkMode` is not false and list `Default`, `Loading`, `Empty`, `Disabled`, `DarkMode` and `ThemeOverride` in `DecafSprintSelector.stories.tsx`.

### S3: `DecafScrumSprintBoard` and `DecafScrumBacklog` components (P1)

The sprint board and backlog compose `DecafKanbanBoard` on the reference contracts.

**Acceptance Criteria**

11. The `DecafScrumSprintBoard` component SHALL be a React 19 function component with no `forwardRef` implementing `DecafScrumSprintBoardProps<T>` with the reference prop names and defaults listed in door 4, `theme?: ThemeOverride<IScrumSprintBoardTheme>` merged through `mergeTheme`, `node?: IRgxNode`, `renderCard` and the seven callbacks, and SHALL render under `StrictMode` and on the server without `window`.
12. WHEN `DecafScrumSprintBoard` renders THEN the root SHALL be a `div` carrying `theme.root + className`, `data-sprint-id={sprintId}` and `dcf-palette-dark` while dark and `enableDarkMode` is not false; it SHALL render `DecafKanbanBoard` with `items` filtered to `scrumSprintIdOf(config, item) === sprintId`, the same `config`, `selectedId`, `readOnly={readonly}`, `disabled`, `loading`, `error`, `filter`, `label` equal to `label || translate('component.scrum.sprint_board.label')`, `emptyMessage`/`loadingMessage`/`errorMessage`/`retryLabel` equal to the prop or their `component.scrum.sprint_board.*` keys, `showDragHandles`, `instanceId`, and a `renderCard` returning the caller render prop or `<span className={theme.title}>{config.title(task)}</span>`.
13. WHEN a composed kanban callback fires for an accepted move, accepted reorder, selection, edit request or rejected move THEN `DecafScrumSprintBoard` SHALL emit `onTaskMoved`/`onTaskReordered`/`onTaskSelected`/`onTaskEditRequested`/`onTaskMoveRejected` and `node.emit` the matching reference output name (`taskMovedEvent`, `taskReorderedEvent`, `taskSelectedEvent`, `taskEditRequestedEvent`, `taskMoveRejectedEvent`) with the kanban payload plus `sprintId`; `onSelectionCleared`/`onRetryRequested` SHALL be forwarded unchanged and `node.emit` `selectionClearedEvent`/`retryRequestedEvent` without a sprint, and `filter` SHALL be forwarded as the exact function supplied.
14. The `DecafScrumBacklog` component SHALL be a React 19 function component with no `forwardRef` implementing `DecafScrumBacklogProps<T>` with the reference prop names and defaults listed in door 5, `theme?: ThemeOverride<IScrumBacklogTheme>` merged through `mergeTheme`, `node?: IRgxNode`, `renderCard` and the eight callbacks, and SHALL render under `StrictMode` and on the server without `window`.
15. WHEN `DecafScrumBacklog` renders THEN the root SHALL be a `div` carrying `theme.root + className` and `dcf-palette-dark` while dark and `enableDarkMode` is not false; it SHALL render `DecafKanbanBoard` with `items` filtered to `scrumSprintIdOf(config, item) === null`, a one-column `KanbanConfig` whose column id is `SCRUM_BACKLOG_COLUMN_ID` and whose title is `columnTitle || translate('component.scrum.backlog.column_title')` with `status` always returning `SCRUM_BACKLOG_COLUMN_ID`, `selectedId`, `readOnly={readonly}`, `disabled`, `loading`, `error`, `filter`, `label` equal to `label || translate('component.scrum.backlog.label')`, the message/retry defaults from the `component.scrum.backlog.*` keys and `showDragHandles`; each card SHALL be rendered through the board `renderCard` as `theme.card` with `data-scrum-backlog-task-id={String(config.id(task))}` containing the caller `renderCard(context)` or `<span className={theme.title}>{config.title(task)}</span>` followed by a `theme.assignment`/`theme.control` controlled `DecafSelect` whose accessible name is `translate('component.scrum.backlog.assignment_name', { label: assignmentLabel || translate('component.scrum.backlog.assignment_label'), taskTitle: config.title(task) })`, placeholder `assignmentPlaceholder || translate('component.scrum.backlog.assignment_placeholder')`, options from `sprints`, displayed value the task's current sprint or `''`, and `disabled` while `!canAssign` or `sprints` is empty where `canAssign = !disabled && !readonly && !loading && !error && sprints.length > 0`.
16. WHEN the backlog assignment control changes THEN `DecafScrumBacklog` SHALL restore the displayed value to the task's current sprint and compute the rejection reason in the order `disabled`, `readonly`, `loading`, `error`, `unchanged` (empty or equal to the current sprint) and `unknown-sprint` (id absent from `sprints`); IF a reason exists THEN it SHALL emit only `onSprintAssignmentRejected({ task, sprintId, previousSprintId, reason })` and `node.emit('sprintAssignmentRejectedEvent', event)`; ELSE it SHALL emit `onSprintAssignmentRequested({ task, sprintId, previousSprintId })` and `node.emit('sprintAssignmentRequestedEvent', event)`; `items` SHALL NOT be mutated and the control SHALL keep showing the task's current sprint after the request until the host changes `items`.
17. WHEN the user clicks, double-clicks, presses the mouse, pointer or touch or sends a keyboard event on the backlog assignment control THEN the event SHALL stop before the card so no selection, edit, reorder or drag is triggered, and card keyboard shortcuts dispatched on the control SHALL NOT reach the card; the task title SHALL remain literal text in the control's accessible name even when it contains markup characters.
18. WHEN the composed board emits an accepted reorder or a rejected move THEN `DecafScrumBacklog` SHALL emit `onBacklogReordered({ task, previousIndex, currentIndex })` or `onBacklogReorderRejected({ task, previousIndex, currentIndex, reason })` and `node.emit` `backlogReorderedEvent`/`backlogReorderRejectedEvent`; selection, edit request, selection cleared and retry SHALL be forwarded as callbacks and `node.emit` `taskSelectedEvent`/`taskEditRequestedEvent`/`selectionClearedEvent`/`retryRequestedEvent`, and the composed card SHALL call the caller `renderCard` with its context or fall back to the title span.
19. All three components and the three theme files SHALL be rendered by stories covering `Default`, `DarkMode` and `ThemeOverride` plus the component states listed in AC10 and the `DecafScrumSprintBoard` stories `Default`, `Empty`, `Loading`, `ErrorState`, `ReadOnly`, `CallerClasses`, `DarkMode`, `ThemeOverride` and the `DecafScrumBacklog` stories `Default`, `Empty`, `Loading`, `ErrorState`, `ReadOnly`, `Disabled`, `CallerClasses`, `DarkMode`, `ThemeOverride`; each component SHALL merge a theme override into every slot with `undefined` restoring the defaults, render every theme slot and toggle `dcf-palette-dark` through the media service only while `enableDarkMode` is not false.

### S4: Callers, specs, shared files and row gates (P1)

Callers, the style/export shared files, the specs and every row gate close the row.

**Acceptance Criteria**

20. The `demo/pages/ScrumPage.tsx` SHALL import and render `DecafSprintSelector`, `DecafScrumBacklog` and `DecafScrumSprintBoard` with the `readonly` prop and no other logic change, `demo/main.tsx` SHALL NOT import `../src/scrum/scrum.css`, `src/scrum/README.md` and the root `README.md` Scrum section SHALL document the new names and props and SHALL NOT reference `@decaf-ts/for-react/scrum/styles.css`.
21. The new specs `tests/unit/components/{sprint-selector.spec.tsx,scrum-sprint-board.spec.tsx,scrum-backlog.spec.tsx,scrum-contract.spec.tsx,scrum-theme-parity.spec.ts}` SHALL cover the reference component, contract and theme-parity cases with the fixed test names and counts in `checks.md`; `tests/unit/scrum.spec.tsx` SHALL be deleted; `tests/unit/scrum-utils.spec.ts` SHALL stay green with its 6 cases; the updated `tests/unit/scrum-subpath-isolation.spec.ts` (6 cases, 9-name surface, no old names, no `styles.css`), `tests/integration/scrum-packaging.spec.ts` (4 cases, 9 exports, `./scrum/styles.css` absent) and `tests/playwright/scrum-board.spec.ts` (14 cases), `tests/playwright/scrum-a11y.spec.ts` (5 cases) and `tests/playwright/scrum-helpers.ts` SHALL target the new DOM hooks and `DecafSelect` combobox.
22. The files `src/scrum`, `demo/pages/ScrumPage.tsx`, `demo/main.tsx`, `tests/unit/scrum*`, `tests/unit/components/*scrum*`, `tests/integration/scrum-packaging.spec.ts` and `tests/playwright/scrum-*` SHALL NOT contain any `Backlog`, `SprintBoard`, `SprintSelector`, `BacklogComponent`, `SprintBoardComponent`, `SprintSelectorComponent`, `dcf-scrum-backlog__`, `dcf-scrum-sprint-board__`, `dcf-scrum-backlog-host`, `dcf-sprint-selector-host` or `scrum.css` reference.
23. WHEN the row is delivered THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL each exit 0, the Storybook visual check of the scrum stories in light and dark at 375 px and 1280 px SHALL be recorded in `REPORT.md` with no committed screenshots, and the R13-R15, R19-R21, R26 kanban and other concurrent working-tree work SHALL be preserved.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rebuilding the demo layout, routes or pages | R33 owns the demo rebuild; R27 only migrates the `ScrumPage` imports, component names, `readonly` prop and removes the deleted CSS import (W2) |
| Editing `src/kanban/**`, the kanban specs or `demo/pages/KanbanPage.tsx` | R26 (`kanban`) owns those files and is in flight; R27 consumes the R26 public surface (`DecafKanbanBoard`, `KanbanConfig`, event types, themes, `renderCard`) without touching it |
| Starting the R27 build before the in-flight R26 kanban implementation lands | The roadmap lists R27 depends on R26; the current shared tree already breaks the old `src/scrum` because `KanbanBoard` was removed but the R26 W2 caller update is still pending (`evidence/baseline-gates.md`). Planning only in this run; the implementer starts once R26's kanban commits are on the branch |
| Builders (R18) and graph editor (AD-010) | Excluded by the owner authorization; `src/diagrams/**` stays untouched (W8) |
| Adding the scrum tags to `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts` or `tests/unit/rendering.spec.tsx` | The entry exports its own `registerScrumComponents()` (E2); those are W3 shared files outside R27 |
| New dependency, dependency move, or vendor swap | No new runtime dependency exists (the reference select maps to the shipped `DecafSelect`, the kanban vendor stays `@dnd-kit` from `./kanban`); dependency edits are forbidden |
| Editing the i18n catalogs | Every `component.scrum.*` key already exists in both locales with the for-angular values (verified key by key) |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md`, `inventory.md` or the kanban spec folder | The task allows only this row's spec folder; no reference path changed on the R27 paths (`evidence/reference-delta.md`) |
| Editing `tests/unit/styling/styles-bundle.spec.ts` | Its fixture `ENTRIES` list still names `kanban`/`scrum` but only creates directories; no assertion depends on them and the script block removal is handled in the final shared commit |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| R26 dependency | Plan R27 against the R26 approved contract (`DecafKanbanBoard`, `KanbanConfig`, `KanbanSelectionEvent`, `KanbanCardRenderer`, `renderCard`); the implementer starts only after R26's kanban slices land on the branch | Roadmap dependency R26 -> R27; the shared tree already breaks old `src/scrum` while R26 is in flight; the owner explicitly asks that the dependency be satisfied by the in-flight R26 implementation before scrum implementation (`evidence/baseline-gates.md`, `evidence/PLAN.md`) | n - flagged for review |
| Angular-exclusive dependencies | No component excluded and no vendor added | Every reference import maps to a shipped for-react equivalent or POLICY mapping: `@angular/*` to React 19, `@ngx-translate/core` to `useTranslate`, `@decaf-ts/for-angular` pieces to shipped controls/hooks, `ngx-decaf-select` to the R11 `DecafSelect`, `ngx-decaf-kanban-*` to the R26 `DecafKanbanBoard` (with `@angular/cdk/drag-drop` already mapped to `@dnd-kit` by POLICY P2); `@decaf-ts/ui-decorators` is framework-neutral (`evidence/PLAN.md`) | y - POLICY P2/E4-E13/C5/C12 |
| Public surface | 9 runtime names plus types; old names/aliases unexported; explicit idempotent `registerScrumComponents()` | Reference `public-api.ts` exports the three components, three themes, constant, helper and types; POLICY E2/E3 adds the entry register function; AD-015 and W6 forbid the old names and aliases | n - flagged for review |
| Styling and stylesheet export | Delete `scrum.css`; three byte-equal `theme.ts` maps; add `@source "./scrum/**/*.{ts,tsx}"` and regenerate `core.css`; remove `./scrum/styles.css` export and bundle block | C2/C4; the shipped `styles.css` carries the utilities once sourced; shared W3 files land in the final commit on top of the branch tip (R26 edits the same shared files in its final commit - R27 applies its small diff after R26 commits) | n - flagged for review |
| Component names, props and output mapping | `DecafSprintSelector`/`DecafScrumSprintBoard`/`DecafScrumBacklog`; reference props/defaults; `readonly` input name (no `readOnly` alias); render prop `renderCard`; `on<Name>` callbacks plus `node.emit` with reference output names; `node` replaces `handlers`/`events`; `uid` from stable sanitized `useId` | AD-015, C6, C9, E4, E8, E11 and the barcode/code-editor/kanban precedent; `DecafSelect` already names its read-only prop `readonly` | n - flagged for review |
| Select composition | Use the R11 `DecafSelect` in controlled mode for the sprint selector and the backlog assignment control, with the same `name`/`for`/label/placeholder/options/disabled/`ariaDescribedBy` wiring and translated status span as the reference | C5/C12: the reference uses `ngx-decaf-select` in both places; for-react ships `DecafSelect` (R11) and POLICY C12 keeps Ionic usage identical to the reference (`DecafSelect` owns its internal branch) | y - POLICY C5/C12 and the reference templates |
| Translations | Use the shipped `component.scrum.*` keys for every label, placeholder, status, message and assignment control name; blank props fall back to the catalog | C7; both locales equal the for-angular catalog key by key; no catalog edit | y - POLICY C7/R02 |
| Spec locations and runner | New component specs under `tests/unit/components/`, kept/updated probe specs under `tests/unit/` and `tests/integration/`; Jest plus RTL, `vitest` reference only | C1, AGENTS.md runner, kanban precedent | y - POLICY C1/AGENTS.md |
| W2 caller edits in R33-owned demo and R27-owned docs | Minimal import/component-name/`readonly`-prop/selector/style-import edits in `demo/pages/ScrumPage.tsx`, `demo/main.tsx`, `tests/playwright/scrum-*`, `src/scrum/README.md` and the root `README.md` Scrum section | W2 requires updating callers of a removed symbol; W5 keeps the branch green; R33 owns the demo rebuild | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY rules, the R26 approved contract, the task authorization and the assumptions above.

## Differences from the source

- `DecafSprintSelector`, `DecafScrumSprintBoard` and `DecafScrumBacklog` replace `DcfSprintSelectorComponent`,
  `DcfScrumSprintBoardComponent` and `DcfScrumBacklogComponent` per AD-015; Angular `model()` signals become controlled
  React props (the components never write them back), and outputs become the E8 `on<Name>` callbacks plus
  `node.emit('<referenceOutputName>', payload)`; the optional `node?: IRgxNode` replaces the Angular
  `handlers`/`events` engine registries per E4.
- The `<ng-template ngx-decaf-kanban-card>` content projection of the backlog and sprint board becomes the `renderCard`
  render prop forwarded to the composed `DecafKanbanBoard` per E11; the backlog wrapper keeps the assignment control
  below the projected content as the reference does.
- `readonly` keeps the reference input name (no `readOnly` alias); the old for-react `readOnly`/`readonly` pair is
  collapsed to `readonly` per C6.
- `uid` defaults to a stable sanitized React `useId` value instead of `dcf-*-${generateRandomValue()}` because POLICY
  C9 forbids `Math.random`.
- `@ngx-translate/core` `onLangChange` and the injected `TranslateService` become the `useTranslate` hook (`R02`) and
  `NgxMediaService`/`AngularEngineKeys` become `useRgxBase` + `ReactEngineKeys.DARK_PALETTE_CLASS` (E7/E12).
- `ngx-decaf-select` becomes the R11 `DecafSelect` (controlled mode) and `ngx-decaf-kanban-board` becomes the R26
  `DecafKanbanBoard`; no Angular-exclusive vendor exists in the scrum reference, so no component is excluded.
- `src/scrum/scrum.css`, the `./scrum/styles.css` export and the `scripts/bundle-styles.mjs` scrum block are removed;
  the reference theme utilities ship through `src/assets/core.css` after adding the entry `@source`.
- The three story files are per component (the reference ships one `scrum.stories.ts` for all three) to follow AD-008
  and C1 one story per component; the reference story names are covered across the three component sets.
- `demo/pages/ScrumPage.tsx`, `demo/main.tsx`, `tests/playwright/scrum-*`, `src/scrum/README.md` and the root
  `README.md` Scrum section receive minimal W2 edits only; their full rewrites belong to R33.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-004, AD-008, AD-009, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R27 (`scrum`) deliverables, dependency R26 and R33 ownership
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R27 target and reference paths
- [kanban plan](../kanban/plan.md) - the approved R26 contract for `DecafKanbanBoard`, its themes, types and public surface
- for-angular `ea1b604e` (read-only): `src/scrum/**` (public-api, README, types, interfaces, helpers, constants, the
  three components, themes, READMEs, stories and specs), `src/kanban/**` reference surface, `src/lib/i18n/data/{en,pt}.json`
  `component.scrum.*`
- `workdocs/ai/specs/features/scrum/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, controls composition, accessibility, i18n, registration, README, story and spec rules). Every
skill that suits the row, collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for the three `DecafScrum*`/`DecafSprintSelector` components,
  folders, themes, READMEs, stories and specs.
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed configs, event payloads, scoped generic props and component generics.
- `context7-mcp` - current React 19 (`useId`, effects, `StrictMode`, SSR), `@dnd-kit` and `DecafSelect`/Ionic facts
  before writing them.
- for-angular `decaf-angular-component` - secondary entry layout, theme, README and story rules (reference; Angular
  syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant, forced-colors and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the components and helpers.
- for-angular `decaf-angular-renderer` - engine node handler contract for the `node` handle and emitted outputs
  (reference).
- `frontend-design` - craft and critique pass; the reference analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for select names, status regions, event isolation and focus paths.
- `playwright-cli` and `playwright-tests` - Playwright selector updates and the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 7
- Justification: three React components plus the entry interfaces/types/helpers/constants and registration; the sprint
  selector and backlog assignment control move from native `<select>` to the controlled `DecafSelect` combobox with
  the reference ARIA/status wiring; the sprint board and backlog compose the R26 `DecafKanbanBoard` with render-prop
  card wrapping, sprint scoping, event stamping, the assignment rejection ladder and event isolation; the public
  surface changes from 8 to 9 runtime names with the old aliases removed; the 115-line stylesheet is deleted with a
  Tailwind `@source` and export/bundle/README/demo updates; three component specs, contract, parity and helper specs
  replace the 44-case legacy suite and the subpath, packaging and Playwright specs are updated; no data migration and
  no dependency change.

## Regression test

required: the existing `tests/unit/scrum-utils.spec.ts`, `tests/unit/scrum-subpath-isolation.spec.ts`,
`tests/integration/scrum-packaging.spec.ts` and Playwright `tests/playwright/scrum-*.spec.ts` guard the
`scrumSprintIdOf` normalization, the `./scrum` package surface, subpath isolation and the scrum consumer screens; the
new `tests/unit/components/sprint-selector.spec.tsx`, `scrum-sprint-board.spec.tsx`, `scrum-backlog.spec.tsx`,
`scrum-contract.spec.tsx` and `scrum-theme-parity.spec.ts` guard the three component contracts, the controlled
selection/assignment behaviour and rejection ladder, the translated defaults and ARIA semantics, the reference theme
parity, the registration and the entry surface; `npm run build:prod && npm run test:lib` and `npm run build-storybook`
guard the emitted package surface and the stories. `checks.md` C21 is the added check whose proofs include those guard
specs and gates.
