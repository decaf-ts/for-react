# Reference delta - R26 kanban

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (`80bb2db4 DECAF-26 fix(graph): address reviewer notes on port-field
  teardown and docs`), inspected 2026-12-30.
- The roadmap records `b618a724`. `git -C ../for-angular diff --stat b618a724..HEAD -- src/kanban/` printed no diff: the
  R26 reference paths are unchanged since the roadmap pin. No `inventory.md` entry changes for R26.
- The reference working tree is read-only for this run; the committed state at `80bb2db4` was inspected.

## Reference paths inspected at `80bb2db4`

- `src/kanban/public-api.ts` - runtime exports `DcfKanbanBoardComponent`, `kanbanBoardTheme`,
  `DcfKanbanCardComponent`, `kanbanCardTheme`, `DcfKanbanColumnComponent`, `kanbanColumnTheme`,
  `kanbanConfigFromFields` and the three template directives; types `IKanbanBoardTheme`, `IKanbanCardTheme`,
  `IKanbanColumnTheme`, the eleven event/context/config types and `KanbanFilter`, `KanbanMoveRejectionReason`,
  `KanbanRetryHandler`. Comment: "Internal move helpers stay private."
- `src/kanban/README.md` - entry docs: controlled board, inputs/outputs, templates, accessibility, helper, rejection
  reasons, white background none; resources no extra install.
- `src/kanban/types.ts` - `KanbanMoveRejectionReason` (`cancelled`, `disabled`, `invalid-index`, `readonly`,
  `unchanged`, `unknown-column`, `wip-limit`), `KanbanRetryHandler`, `KanbanFilter<T>`.
- `src/kanban/interfaces.ts` - `KanbanColumnConfig { id, title, wipLimit? }`, `KanbanConfig<T> { id, title, status,
  columns, swimlane? }`, `TaskMoveEvent<T>`, `TaskReorderEvent<T>`, `KanbanSelectionEvent<T>`,
  `TaskMoveRejectedEvent<T>`, `KanbanCardTemplateContext<T>`, `KanbanColumnHeaderTemplateContext`,
  `KanbanEmptyTemplateContext`, `KanbanCardKeyboardEvent<T>`, `KanbanColumnDropEvent<T>`, `KanbanFieldMap<T>`.
- `src/kanban/helpers.ts` - `kanbanConfigFromFields(fields, columns)` stringifies id/title/status and optional swimlane
  (`null`/`undefined` -> `''` or `undefined`).
- `src/kanban/directives/kanban-template.directives.ts` - `DcfKanbanCardDirective` (`[ngx-decaf-kanban-card]`),
  `DcfKanbanColumnHeaderDirective` (`[ngx-decaf-kanban-column-header]`), `DcfKanbanEmptyDirective`
  (`[ngx-decaf-kanban-empty]`); projected template markers; in React these become the render props `renderCard`,
  `renderColumnHeader`, `renderEmpty` (inventory target, POLICY E11).
- `src/kanban/components/kanban-board/kanban-board.component.ts:90` - `DcfKanbanBoardComponent<T>`: inputs/models
  `items` (`[]`), `config` (required), `selectedId` (`null`), `readOnly` (alias `readonly`, `false`), `disabled`
  (`false`), `loading` (`false`), `error` (`null`), `filter` (`null`), `label` (`''`), `emptyMessage` (`''`),
  `loadingMessage` (`''`), `errorMessage` (`''`), `retryLabel` (`''`), `keyboardHelp` (`''`), `showDragHandles`
  (`true`), `instanceId` (`''`), `className` (`''`), `uid` (`dcf-kanban-${generateRandomValue()}`), `locale` (`''`),
  `refreshing` (`false`), `enableDarkMode` (`true`), `handlers`, `events`; outputs `taskMovedEvent`,
  `taskReorderedEvent`, `taskSelectedEvent`, `taskEditRequestedEvent`, `selectionClearedEvent`,
  `taskMoveRejectedEvent`, `retryRequestedEvent`; state `keyboardSelectedId`, `preview`, `grabbedId`, `announcement`;
  methods `handleCardSelected`, `handleCardEditRequested`, `handleCardAction`, `handleCardDrop`, `handleCardKeydown`,
  `beginGrab`, `movePreview`, `commitPreview`, `commitMove`, `cancelPreview`, `reject`, `focusAdjacent`, `announce`,
  `translateAnnouncement`, `focusTaskNow`, `focusTaskAfterRender`; `columnIdFromDropListId` parses
  `${instanceId}-${columnId}-drop`; `dragDisabled = disabled || readOnly || isBusy`.
- `src/kanban/components/kanban-board/kanban-board.component.html` - `<section>` root with
  `aria-label="(label || 'component.kanban.label') | translate"` and `aria-busy` while loading; loading branch
  (`ngx-decaf-card borders size="blank" color="light"` -> div `theme.loading` `aria-busy="true"` -> `ngx-decaf-spinner`
  `theme.spinner` + label `loadingMessage || 'component.kanban.loading'` -> span `aria-hidden` with the same text);
  error branch (`ngx-decaf-card` -> div `theme.error` `role="alert"` -> text `error || errorMessage ||
  'component.kanban.error'` -> `ngx-decaf-button size="small" className=theme.retry` `label=retryLabel ||
  'component.kanban.retry'`, emits `retryRequestedEvent`); help `<p id=helpId className=theme.help>` with
  `keyboardHelp || 'component.kanban.keyboard_help'`; empty-board branch when no visible items and no columns (`div
  theme.emptyBoard tabindex=0 role="group" aria-label=label` -> `renderEmpty` with `boardEmptyContext` or
  `ngx-decaf-empty-state title=emptyMessage || 'component.kanban.empty' translatable=false showIcon=false`); board div
  `theme.board` + `dcf-hidden` while no columns; one `ngx-decaf-kanban-column` per column view with all inputs and
  forwarded events; live region `<div className=theme.live aria-live="polite" aria-atomic="true">{{announcement}}</div>`
  outside loading/error.
- `src/kanban/components/kanban-board/kanban-board.utils.ts` - `KanbanPreview<T>`, `ResolvedMove`, `clamp`,
  `groupByStatus`, `applyFilter`, `applyPreview`, `resolveMoveIndices` (visible-to-full index translation, same-column
  reorder anchors and cross-column insert anchors).
- `src/kanban/components/kanban-board/theme.ts:22,41` - `IKanbanBoardTheme` and `kanbanBoardTheme` (`root`, `board`,
  `emptyBoard`, `loading`, `error`, `retry`, `spinner`, `help`, `live`), Tailwind classes byte for byte.
- `src/kanban/components/kanban-board/kanban-board.component.scss` - only `:host { display: block; min-width: 0; }`
  plus commented rules (no active rule).
- `src/kanban/components/kanban-board/README.md` - controlled state, inputs table, outputs, rejection reasons,
  projected templates, keyboard/a11y, theme and verification, "Do not regress".
- `src/kanban/components/kanban-card/kanban-card.component.ts:57` - `DcfKanbanCardComponent<T>`: inputs `task`,
  `config`, `column`, `index`, `count` (all required), `selected`/`grabbed`/`readOnly`/`disabled` (`false`),
  `showHandle` (`true`), `columnMoves` (`true`), `template` (TemplateRef), `helpId` (`null`), `className` (`''`),
  `uid`, `locale` (`''`), `refreshing` (`false`), `enableDarkMode` (`true`); outputs `cardSelectedEvent`,
  `cardEditRequestedEvent`, `cardKeydownEvent`, `cardActionEvent`; `moveActions = columnMoves ? ['previous','next'] :
  ['up','down']`; `stateClass` precedence disabled > readOnly > grabbed > selected > defaultState; `ariaLabel` uses
  `component.kanban.card_label` with `taskTitle`, `columnTitle`, `position`, `count`, `selected` (the
  `component.kanban.selected` suffix), recomputed on language change; `handleClick` selects unless disabled;
  `handleDoubleClick` requests edit unless disabled or readOnly; `isMoveDisabled` blocks `up` at index 0 and `down` at
  `count - 1`, never `previous`/`next`; `handleKeydown` forwards only when `event.target === event.currentTarget`.
- `src/kanban/components/kanban-card/kanban-card.component.html` - root div `theme.root + stateClass + className`,
  `data-kanban-task-id`, `tabindex` null while disabled, `role="group"`, translated `aria-label`, `aria-current`
  `"true"` while selected, `aria-disabled` `"true"` while disabled, `aria-describedby=helpId`; drag handle span
  `theme.handle` with `aria-hidden="true"`, translated `component.kanban.drag_handle` title and `ngx-decaf-icon
  name="grip-vertical" size="small"`, rendered only while `showHandle && !disabled && !readOnly`; body div
  `theme.body` with card template context or `span.theme.title`; move actions div `role="presentation"`
  `theme.moveActions` while editable: one `ngx-decaf-button fill="clear" shape="round"` per action with translated
  `component.kanban.move_${action}` aria-label, disabled per `isMoveDisabled`, `ngx-decaf-icon
  [name]="theme.moveIcons[action]" size="small" aria-hidden="true"`; wrapper stops click/double-click propagation.
- `src/kanban/components/kanban-card/theme.ts:8,28,50` - `KanbanMoveAction`, `IKanbanCardTheme` (`root`, `defaultState`,
  `selected`, `grabbed`, `readOnly`, `disabled`, `body`, `title`, `handle`, `dragPreview`, `moveActions`, `moveIcons`),
  `kanbanCardTheme` byte for byte.
- `src/kanban/components/kanban-card/kanban-card.component.scss` - `:host` block rules plus
  `.cdk-drag-placeholder` / `.cdk-drag-preview` / `.cdk-drag-animating` rules (CDK-only host classes).
- `src/kanban/components/kanban-card/README.md` - inputs/outputs, accessible interaction, theme/verification, "Do not
  regress".
- `src/kanban/components/kanban-column/kanban-column.component.ts:69` - `DcfKanbanColumnComponent<T>`: inputs
  `column`, `config`, `items`, `instanceId` (required), `selectedId` (`null`), `grabbedId` (`null`), `readOnly`,
  `disabled` (`false`), `showDragHandles` (`true`), `columnMoves` (`true`), `emptyMessage` (`''`), `helpId` (`null`),
  `cardTemplate`/`headerTemplate`/`emptyTemplate`, `className`, `uid`, `locale`, `refreshing`, `enableDarkMode`;
  outputs `cardSelectedEvent`, `cardEditRequestedEvent`, `cardKeydownEvent`, `cardDroppedEvent`, `cardActionEvent`;
  `headingId = ${instanceId}-${column.id}-heading`, `dropListId = ${instanceId}-${column.id}-drop`, `overLimit =
  wipLimit !== undefined && items.length > wipLimit`, header/empty template contexts, forwarded handlers.
- `src/kanban/components/kanban-column/kanban-column.component.html` - `ngx-decaf-card size="blank" borders
  divider=false` root with `role="group"`, `data-column-id`, `data-column-title`, `aria-labelledby=headingId`,
  `className = elementClass + overLimit + readOnly`; header `theme.header` with `<h2 id=headingId theme.title>`
  (header template or column title) and `ngx-decaf-badge size="small" [color]="overLimit ? 'warning' : 'light'"
  className=theme.count` showing aria-hidden `{count}` / `{count}/{limit}` plus `sr-only` translated
  `component.kanban.column_count` or `component.kanban.column_count_limited`; `<ul id=dropListId
  role="list" aria-labelledby=headingId>` `theme.dropzone` (+ `theme.dropzoneEmpty` while empty), CDK drop list with
  `.cdk-drop-list-dragging` / `.cdk-drop-list-receiving` rules in `theme.dropzone`, one `<li role="listitem">` per
  card wrapping `ngx-decaf-kanban-card` with all card inputs; empty state div `theme.empty` with empty template or
  `ngx-decaf-empty-state` (same as board empty).
- `src/kanban/components/kanban-column/theme.ts:22,41` - `IKanbanColumnTheme` (`root`, `header`, `title`, `count`,
  `dropzone`, `dropzoneEmpty`, `overLimit`, `readOnly`, `empty`), `kanbanColumnTheme` byte for byte;
  `kanban-column.component.scss` is empty (0 lines).
- `src/kanban/components/kanban-column/README.md` - inputs/outputs, semantics (`data-column-id`/`data-column-title`
  test hooks), projected templates, theme/a11y, "Do not regress".
- `src/kanban/components/kanban-board/kanban.stories.ts` - stories `Default`, `Empty`, `ReadOnly`, `Disabled`,
  `Loading`, `ErrorState`, `WipLimitReached`, `Filtered`, `CustomTemplates`, `CallerClasses`, `DarkMode`.
- Reference specs: `kanban-board.component.spec.ts` (66 cases: props/outputs, theme/className, id prefixes, readOnly
  alias, dark palette, grouping/unknown status/no mutation/templates/theme slots, moves, full-list indices with
  filter, rejection table, keyboard state machine and announcements, focus restore, move buttons, i18n defaults and
  overrides, aria roles/labels/ids/live region), `kanban-card.component.spec.ts` (15 cases),
  `kanban-column.component.spec.ts` (12 cases), `kanban-board.utils.spec.ts` (4 cases).

## for-react current state (base `d428392`)

- Entry `src/kanban/index.ts` -> `src/kanban/public-api.ts` -> old components and `kanban.types.ts`/`kanban.utils.ts`.
- `KanbanBoard` (`src/kanban/KanbanBoard.tsx:87`, aliases `KanbanBoardComponent:990`, `RgxKanban:1001`) already
  implements the controlled board, dnd-kit pointer drag (`DndContext`, `DragOverlay`, `useSortable`, `useDroppable`,
  `PointerSensor` distance 4, `closestCorners`) and the reference keyboard state machine, but: names and aliases are
  the old for-react set; default copy is hardcoded English (`Kanban board`, `No tasks`, ...) instead of the
  `component.kanban.*` catalog; announcements are hardcoded English sentences; the markup/classes are the old
  `dcf-kanban-*` BEM/stylesheet set with no reference theme slots, no `DecafCard`/`DecafBadge`/`DecafButton`/
  `DecafIcon`/`DecafEmptyState`/`DecafSpinner` composition, no `theme` override, no `readOnly` alias parity note and no
  registration; public API exports 14 runtime names including internal helpers.
- `KanbanCard` (`src/kanban/KanbanCard.tsx:107`) and `KanbanColumn` (`src/kanban/KanbanColumn.tsx:83`) use the old
  props/classes/roles (`role="listitem"` on the card root, `section` column, `div` dropzone instead of the reference
  `group` + `list`/`listitem` ownership), hardcoded English aria labels, custom SVG drag glyph instead of
  `ngx-decaf-icon`-equivalent `DecafIcon`, no `columnMoves`, no move-button parity with `DecafButton`, no theme files.
- `src/kanban/kanban.css` holds 334 lines of hand-written CSS and is imported by `demo/main.tsx:13`, bundled to
  `lib/kanban/styles.css` and exported as `./kanban/styles.css`; `tests/unit/kanban-css-parity.spec.ts` parses it.
- Tests: `tests/unit/kanban.spec.tsx` (old board), `kanban-dnd-rejections.spec.tsx`, `kanban-utils.spec.ts`,
  `kanban-css-parity.spec.ts`, `kanban-subpath-isolation.spec.ts` (14-key surface), `tests/integration/
  kanban-packaging.spec.ts` (14 exports + `./kanban/styles.css`), three Playwright specs and a helper.
- Callers: `src/scrum/SprintBoard.tsx` and `src/scrum/Backlog.tsx` render `KanbanBoard`; `demo/pages/KanbanPage.tsx`
  renders `KanbanBoard`; `tests/unit/scrum.spec.tsx` selects old kanban classes.
- The reference folder layout (`src/kanban/types.ts`, `interfaces.ts`, `helpers.ts`, `components/kanban-board/`,
  `components/kanban-card/`, `components/kanban-column/`, `register-kanban.ts`) does not exist; the inventory targets
  `DecafKanbanBoard`, `DecafKanbanCard`, `DecafKanbanColumn` and render props `renderCard`, `renderColumnHeader`,
  `renderEmpty`.
