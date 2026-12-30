# Reference delta - R27 scrum

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `ea1b604e2948e670fa1f98e0e49c26b4a3ef6fe0` (`ea1b604e DECAF-26 fix(graph): open the inspector dock when a node is
  double-clicked`), inspected 2026-12-30.
- The roadmap records `b618a724`. `git -C ../for-angular diff --stat b618a724..HEAD -- src/scrum/` and
  `git -C ../for-angular diff --stat b618a724..HEAD -- src/kanban/` both printed no diff: the R27 reference paths
  (and the kanban contract they compose) are unchanged since the roadmap pin. No `inventory.md` entry changes for R27.
- The reference working tree is read-only for this run; the committed state at `ea1b604e` was inspected.

## Reference paths inspected at `ea1b604e`

- `src/scrum/public-api.ts` - runtime exports `DcfSprintSelectorComponent`, `sprintSelectorTheme`,
  `DcfScrumSprintBoardComponent`, `scrumSprintBoardTheme`, `DcfScrumBacklogComponent`, `scrumBacklogTheme`,
  `SCRUM_BACKLOG_COLUMN_ID`, `scrumSprintIdOf`; types `BacklogReorderEvent`, `BacklogReorderRejectedEvent`,
  `ScrumConfig`, `ScrumSprint`, `SprintAssignmentRejectedEvent`, `SprintAssignmentRequestedEvent`,
  `SprintBoardMoveEvent`, `SprintBoardMoveRejectedEvent`, `SprintBoardReorderEvent`, `SprintBoardSelectionEvent`,
  `SprintSelectionEvent`, `ScrumAssignmentRejectionReason`.
- `src/scrum/types.ts` - `ScrumAssignmentRejectionReason = 'disabled' | 'error' | 'loading' | 'readonly' | 'unchanged' |
  'unknown-sprint'`.
- `src/scrum/constants.ts` - `SCRUM_BACKLOG_COLUMN_ID = 'backlog'`.
- `src/scrum/helpers.ts` - `scrumSprintIdOf(config, item)`: `null`, `undefined` and `''` -> `null`, otherwise
  `String(value)` (no trim).
- `src/scrum/interfaces.ts` - `ScrumSprint { id, title, description? }`, `ScrumConfig<T> extends KanbanConfig<T> { sprint }`,
  `SprintSelectionEvent { sprintId: string | null }`, `BacklogReorderEvent<T> { task, previousIndex, currentIndex }`,
  `BacklogReorderRejectedEvent<T>` (plus `reason`), `SprintAssignmentRequestedEvent<T> { task, sprintId,
  previousSprintId }`, `SprintAssignmentRejectedEvent<T>` (plus `reason`), `SprintBoardMoveEvent<T>`,
  `SprintBoardReorderEvent<T>`, `SprintBoardSelectionEvent<T>`, `SprintBoardMoveRejectedEvent<T>` (each extends the
  matching `/kanban` event with `sprintId`).
- `src/scrum/README.md` - controlled state (host owns tasks, sprints, selection, assignment and lifecycle),
  translation (`component.scrum.*` keys, blank inputs use translated defaults), accessibility (visible labels, loading
  and empty status, assignment name includes label and task title, pointer/keyboard isolation at the select boundary,
  `data-sprint-id` on sprint-board root), "Do not regress".
- `src/scrum/components/sprint-selector/sprint-selector.component.ts` - `DcfSprintSelectorComponent` selector
  `ngx-decaf-sprint-selector`: inputs/models `sprints` (`[]`), `selectedSprintId` (`null`), `label` (`''`),
  `placeholder` (`''`), `disabled` (`false`), `loading` (`false`), `instanceId` (`''`), `className` (`''`),
  `uid` (`dcf-sprint-selector-${generateRandomValue()}`), `locale` (`''`), `refreshing` (`false`),
  `enableDarkMode` (`true`), `handlers`, `events`; output `sprintSelectedEvent`; `idPrefix = instanceId || uid`,
  `selectName = ${idPrefix}-select`, `statusId = ${idPrefix}-status`, `isDisabled = disabled || loading`,
  `statusVisible = loading || sprints.length === 0`, `statusKey = loading ? 'component.scrum.selector.loading' :
  'component.scrum.selector.empty'`, `resolvedLabel = label || 'component.scrum.selector.label'`,
  `resolvedPlaceholder = placeholder || 'component.scrum.selector.placeholder'`,
  `options = sprints.map(({id, title}) => ({ value: id, text: title }))`; `handleSelection` normalizes the value
  (`typeof value === 'string' && value.length ? value : null`), restores `selectValue` from `selectedSprintId` and
  emits `{ sprintId }`.
- `src/scrum/components/sprint-selector/sprint-selector.component.html` - root `elementClass` + `aria-busy` while
  loading; `theme.control` wrapper around `ngx-decaf-select` (`name`/`for` `selectName`, `label`, `placeholder`,
  `options`, `[(value)]`, `controlled`, `ariaDescribedBy` statusId only while status visible, `disabled`,
  `className=''`, `(changeEvent)="handleSelection($event.value)"`); `@if (statusVisible())` status `span` with
  `theme.status`, `id=statusId`, `role="status"`, `aria-live="polite"`, text `{{ statusKey() | translate }}`.
- `src/scrum/components/sprint-selector/theme.ts` - `ISprintSelectorTheme` (`root`, `status`, `control`),
  `sprintSelectorTheme = { root: 'dcf-sprint-selector flex min-w-0 flex-wrap items-center gap-2', status:
  'dcf-sprint-selector__status text-sm text-gray-700 dark:text-gray-300', control: 'dcf-sprint-selector__control
  min-w-48' }`.
- `src/scrum/components/sprint-selector/README.md` - inputs/outputs table, controlled select, a11y (status id unique
  and referenced only while present, wrapper carries the control slot so `className` does not style the label),
  "Do not regress" (keep `ngx-decaf-select`, controlled restore, unique status ids, visible focus).
- `src/scrum/components/scrum-sprint-board/scrum-sprint-board.component.ts` - `DcfScrumSprintBoardComponent` selector
  `ngx-decaf-scrum-sprint-board`: inputs/models `items` (`[]`), `config` (required), `sprintId` (required model),
  `selectedId` (`null`), `readonly` (`false`), `disabled` (`false`), `loading` (`false`), `error` (`null`),
  `filter` (`null`), `label` (`''`), `emptyMessage`/`loadingMessage`/`errorMessage`/`retryLabel` (`''`),
  `showDragHandles` (`true`), `instanceId` (`''`), `className` (`''`), `uid`
  (`dcf-scrum-sprint-board-${generateRandomValue()}`), `locale` (`''`), `refreshing` (`false`),
  `enableDarkMode` (`true`), `handlers`, `events`; outputs `taskMovedEvent`, `taskReorderedEvent`,
  `taskSelectedEvent`, `taskEditRequestedEvent`, `selectionClearedEvent`, `taskMoveRejectedEvent`,
  `retryRequestedEvent`; `scopedItems = items.filter(scrumSprintIdOf(config, item) === sprintId)`;
  `handleMoved`/`handleReordered`/`handleSelected`/`handleEditRequested`/`handleRejected` emit `{ ...event, sprintId }`;
  defaults from `component.scrum.sprint_board.{label,empty,loading,error,retry}`.
- `src/scrum/components/scrum-sprint-board/scrum-sprint-board.component.html` - root `[class]=elementClass`
  `[attr.data-sprint-id]="sprintId()"`; `ngx-decaf-kanban-board` with `items=scopedItems`, `config`, `selectedId`,
  `readonly`, `disabled`, `loading`, `error`, `filter`, translated label/messages, `showDragHandles`, `instanceId`,
  all seven events forwarded; projected card template context `{ $implicit: task, task, column, index, selected,
  readOnly }` with fallback `span.theme.title`.
- `src/scrum/components/scrum-sprint-board/theme.ts` - `IScrumSprintBoardTheme` (`root`, `title`),
  `scrumSprintBoardTheme = { root: 'dcf-scrum-sprint-board min-w-0', title: 'dcf-scrum-sprint-board__title
  break-words font-semibold leading-snug text-gray-900 dark:text-white' }`.
- `src/scrum/components/scrum-sprint-board/README.md` - inputs, output sprintId stamping, root `data-sprint-id`,
  accessibility, "Do not regress".
- `src/scrum/components/scrum-backlog/scrum-backlog.component.ts` - `DcfScrumBacklogComponent` selector
  `ngx-decaf-scrum-backlog`: inputs/models `items` (`[]`), `config` (required), `sprints` (`[]`), `selectedId` (`null`),
  `readonly` (`false`), `disabled` (`false`), `loading` (`false`), `error` (`null`), `filter` (`null`), `label` (`''`),
  `columnTitle` (`''`), `emptyMessage`/`loadingMessage`/`errorMessage`/`retryLabel` (`''`), `assignmentLabel` (`''`),
  `assignmentPlaceholder` (`''`), `showDragHandles` (`true`), `instanceId` (`''`), `className` (`''`), `uid`
  (`dcf-scrum-backlog-${generateRandomValue()}`), `locale` (`''`), `refreshing` (`false`), `enableDarkMode` (`true`),
  `handlers`, `events`; outputs `backlogReorderedEvent`, `backlogReorderRejectedEvent`,
  `sprintAssignmentRequestedEvent`, `sprintAssignmentRejectedEvent`, `taskSelectedEvent`, `taskEditRequestedEvent`,
  `selectionClearedEvent`, `retryRequestedEvent`; `backlogItems = items.filter(scrumSprintIdOf(config, item) === null)`;
  `boardConfig = { id, title, status: () => SCRUM_BACKLOG_COLUMN_ID, columns: [{ id: SCRUM_BACKLOG_COLUMN_ID,
  title: columnTitle || 'component.scrum.backlog.column_title' }] }`;
  `canAssign = !disabled && !readonly && !loading && !error && sprints.length > 0`;
  `handleAssignment(task, value, select)` restores `select.setValue(previousSprintId ?? '')`, computes the reason in
  order `disabled`, `readonly`, `loading`, `error`, `unchanged` (`!requested || requested === previousSprintId`),
  `unknown-sprint` (not in `sprints`), then emits `sprintAssignmentRejectedEvent` or
  `sprintAssignmentRequestedEvent` with `{ task, sprintId: requested, previousSprintId }`; `handleReordered` emits
  `backlogReorderedEvent { task, previousIndex, currentIndex }`; `handleRejected` emits `backlogReorderRejectedEvent`
  with `reason`.
- `src/scrum/components/scrum-backlog/scrum-backlog.component.html` - root `elementClass`; `ngx-decaf-kanban-board`
  with `items=backlogItems`, `config=boardConfig`, all state props, translated label/messages; projected card template
  renders `theme.card` div with `data-scrum-backlog-task-id=taskIdOf(task)`, the host template context or
  `span.theme.title`, then `theme.assignment` > `theme.control` > `ngx-decaf-select` (`name`/`for`
  `${idPrefix}-assignment-${taskId}`, `label` from `component.scrum.backlog.assignment_name` with
  `{ label: resolvedAssignmentLabel | translate, taskTitle: titleOf(task) }`, `placeholder`,
  `options=assignmentOptions`, `[value]="sprintIdOf(task) ?? ''"`, `controlled`, `disabled=!canAssign`,
  `translatable=false`, `className=''`, stop-propagation on click/dblclick/mousedown/pointerdown/keydown/touchstart,
  `(valueChange)="restoreAssignmentValue"`, `(changeEvent)="handleAssignment"`).
- `src/scrum/components/scrum-backlog/theme.ts` - `IScrumBacklogTheme` (`root`, `card`, `title`, `assignment`,
  `control`), `scrumBacklogTheme = { root: 'dcf-scrum-backlog min-w-0', card: 'dcf-scrum-backlog__card flex min-w-0
  flex-col gap-2', title: 'dcf-scrum-backlog__title break-words font-semibold leading-snug text-gray-900
  dark:text-white', assignment: 'dcf-scrum-backlog__assignment min-w-0', control: 'dcf-scrum-backlog__control w-full' }`.
- `src/scrum/components/scrum-backlog/README.md` - inputs, assignment rejection reasons, projection/assignment order,
  accessibility (assignment name includes label and task title literal under markup, event isolation, wrapper control
  slot so the select's focus ring stays its own), "Do not regress".
- `src/scrum/components/scrum-backlog/scrum.stories.ts` - stories `Overview`, `Default`, `Backlog`, `SprintBoard`,
  `SprintSelector`, `Empty`, `ReadOnly`, `Loading`, `ErrorState`, `CallerClasses`, `DarkMode` (library-level story
  covering the three components in one template).
- Reference specs: `sprint-selector.component.spec.ts` (17 cases: signals/outputs, id prefixes, emit id/null,
  controlled value, disabled/loading, status region and described-by, i18n defaults/overrides, `ngx-decaf-select`
  options, dark palette and `enableDarkMode` false, every theme slot, control slot not on label, four accessibility
  cases), `scrum-backlog.component.spec.ts` (24 cases: signals/outputs, className, scoping, template projection,
  reorder mapping, selection/clear/retry forwarding, six assignment cases, one-select-per-card, i18n, dark palette,
  theme slots, four accessibility isolation cases, plus the `scrumSprintIdOf` helper case), `scrum-sprint-board.component.spec.ts`
  (12 cases: signals/outputs, sprint scoping, input forwarding, exact filter identity, template projection, sprintId
  stamping on five events, clear/retry forwarding, i18n, dark palette, theme slots, className, accessibility root).
- for-angular i18n `component.scrum.*`: `selector.{label,placeholder,loading,empty}`,
  `sprint_board.{label,empty,loading,error,retry}`,
  `backlog.{label,column_title,empty,loading,error,retry,assignment_label,assignment_placeholder,assignment_name}` -
  values for `en` and `pt` compared key by key against the shipped for-react catalogs (`src/lib/i18n/data/{en,pt}.json`
  `component.scrum`): identical.

## Reference kanban contract consumed by scrum (R26, in flight)

- `../for-angular/src/scrum/interfaces.ts` imports `KanbanConfig`, `KanbanMoveRejectionReason`, `KanbanSelectionEvent`,
  `TaskMoveEvent`, `TaskMoveRejectedEvent`, `TaskReorderEvent` from `@decaf-ts/for-angular/kanban`.
- The in-flight R26 worktree `src/kanban/public-api.ts` now exports the approved R26 surface: `DecafKanbanBoard`,
  `DecafKanbanCard`, `DecafKanbanColumn`, their three theme constants, `kanbanConfigFromFields`,
  `registerKanbanComponents`, plus the types `KanbanConfig<T> { id, title, status, columns, swimlane? }`,
  `KanbanSelectionEvent<T> { task, column }`, `TaskMoveEvent<T> { task, fromColumn, toColumn, previousIndex,
  currentIndex }`, `TaskReorderEvent<T> { task, column, previousIndex, currentIndex }`, `TaskMoveRejectedEvent<T>`,
  `KanbanCardRenderer<T>`, `KanbanCardTemplateContext<T>`, etc. `DecafKanbanBoardProps<T>` carries the reference
  `items`, `config`, `selectedId`, `readOnly`, `disabled`, `loading`, `error`, `filter`, `label`, message props,
  `showDragHandles`, `instanceId`, `className`, `uid`, `locale`, `refreshing`, `enableDarkMode`, `theme`, `node`,
  `renderCard`, `renderColumnHeader`, `renderEmpty` and seven `on<Name>` callbacks.
- R27 consumes only that public surface; it never edits `src/kanban/**`.

## for-react current state (base `d428392` + in-flight R26 working tree)

- Entry `src/scrum/index.ts` -> `src/scrum/public-api.ts` exports `Backlog`, `BacklogComponent`, `SprintBoard`,
  `SprintBoardComponent`, `SprintSelector`, `SprintSelectorComponent`, `SCRUM_BACKLOG_COLUMN_ID`, `scrumSprintIdOf`
  and the types from `scrum.types.ts` (`Backlog.tsx`, `SprintBoard.tsx`, `SprintSelector.tsx`, `scrum.css` 115 lines).
- `Backlog`/`SprintBoard` import `KanbanBoard` from `../kanban/public-api.js`; the in-flight R26 worktree deleted
  `src/kanban/KanbanBoard.tsx` and trimmed the public API, so the current `tests/unit/scrum.spec.tsx` fails 36 cases
  with `Element type is invalid ... but got: undefined` until R26's W2 caller update or R27's rewrite lands.
- `SprintSelector` and the backlog assignment control render raw native `<select>` elements with plain string
  props/defaults (`Backlog`, `Select a sprint`, `No backlog tasks`, ...), a `readOnly`/`readonly` alias pair, no
  `DecafSelect`, no `theme.ts`, no `node`/`uid`/`locale`/`refreshing`/`enableDarkMode` parity, no `component.scrum.*`
  keys and no registration.
- `src/scrum/scrum.css` holds 115 lines of hand-written `dcf-scrum-*`/`dcf-sprint-selector*` CSS, imported by
  `demo/main.tsx:13` (`import "../src/scrum/scrum.css";`), bundled to `lib/scrum/styles.css`
  (`scripts/bundle-styles.mjs:180-184`) and exported as `./scrum/styles.css` (`package.json:151`); `src/tailwind.lib.css`
  scans only `./lib/**/*.{ts,tsx}` so scrum utilities are absent from `src/assets/core.css` until an `@source` entry is
  added.
- Tests: `tests/unit/scrum.spec.tsx` (44 cases, old names/classes), `tests/unit/scrum-utils.spec.ts` (6 cases),
  `tests/unit/scrum-subpath-isolation.spec.ts` (6 cases, 8-key surface), `tests/integration/scrum-packaging.spec.ts`
  (4 cases, 8 exports + `./scrum/styles.css` present), `tests/playwright/scrum-board.spec.ts` (14 cases),
  `tests/playwright/scrum-a11y.spec.ts` (5 cases), `tests/playwright/scrum-helpers.ts`.
- Callers: `demo/pages/ScrumPage.tsx` imports `Backlog`, `SprintBoard`, `SprintSelector` and passes `readOnly`;
  `README.md` Scrum section documents the old names and the `/scrum/styles.css` import line.
- The reference folder layout (`src/scrum/types.ts`, `interfaces.ts`, `helpers.ts`, `constants.ts`,
  `components/sprint-selector/`, `components/scrum-sprint-board/`, `components/scrum-backlog/`, `register-scrum.ts`)
  does not exist; the inventory targets `DecafSprintSelector`, `DecafScrumSprintBoard`, `DecafScrumBacklog` and the
  `renderCard` render prop.
