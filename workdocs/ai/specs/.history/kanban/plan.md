# Kanban

**Approved**: 2026-12-30 - user: "Plan R26 kanban components against current for-angular reference, in a dedicated spec folder. Owner prioritizes three independent component rows concurrently, excludes builders and graph, defers page features. Other agents work in shared checkout; preserve unrelated files and avoid heavy global gates. Assess whether any required library is Angular-exclusive without a framework-neutral core; document such component exclusions rather than substituting. Specify exclusive file ownership, tests, integration boundaries and real dependencies. No implementation, commit, push, install, worktree, subagents or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R26 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `80bb2db4` (`DECAF-26_newForAngular`, read-only; no `src/kanban/`
path changed between the roadmap pin `b618a724` and this commit - `evidence/reference-delta.md`).

## Problem

An application that imports `@decaf-ts/for-react/kanban` gets an older port of the kanban entry, not the current
for-angular contract. `KanbanBoard`, `KanbanCard` and `KanbanColumn` keep the old names plus the `KanbanBoardComponent`
and `RgxKanban` aliases; default copy and move announcements are hardcoded English strings instead of the shipped
`component.kanban.*` catalog keys; the markup styles the board through a 334-line hand-written `kanban.css`
(`dcf-kanban-*` BEM classes) instead of the three reference Tailwind `theme.ts` maps; the column renders a `section`
with a `div` dropzone and the card owns `role="listitem"`, so the reference group/list/listitem ownership, translated
card names, `DecafBadge` count with its `sr-only` catalog name and `DecafButton` move buttons are missing; there is no
`columnMoves` control, no reference `data-column-id`/`data-column-title` hooks, no theme override, no `node` emit
bridge, no registration and no folder README/story layout; and the entry exports 14 runtime names that leak the
internal move helpers (`clamp`, `groupByStatus`, `applyFilter`, `applyPreview`, `resolveMoveIndices`, the dnd id
helpers) while the reference `public-api.ts` keeps them private. Consumers in `src/scrum` and the demo, the kanban
specs and the Playwright specs all pin the old names, classes and the `./kanban/styles.css` export.

The people who pay are every application that embeds a kanban board or composes the card and column directly, the
scrum row R27 that renders `KanbanBoard`, assistive-technology and keyboard users who lose the reference card names,
translated announcements and move-button semantics, and the R16/R33 close-out that would otherwise carry an old-style
entry with a hand-written stylesheet.

When this ships, `@decaf-ts/for-react/kanban` exports `DecafKanbanBoard`, `DecafKanbanCard` and `DecafKanbanColumn`
with the reference themes byte for byte, the reference props, render props `renderCard`/`renderColumnHeader`/
`renderEmpty`, the shared validation path for pointer drag (already-decided `@dnd-kit` mapping of the
Angular-exclusive `@angular/cdk/drag-drop`), move buttons and keyboard moves, translated defaults and announcements,
the reference ARIA/role semantics, an explicit idempotent `registerKanbanComponents()` for
`ngx-decaf-kanban-board`/`ngx-decaf-kanban-card`/`ngx-decaf-kanban-column`, and a trimmed public surface of 8 runtime
names plus types; the old files, aliases, helpers and `kanban.css` are gone and the kanban utilities ship through the
compiled `styles.css`.

## Shape

This reuses the R06/R07 controls `DecafCard`, `DecafBadge`, `DecafButton`, `DecafIcon`, `DecafEmptyState` and
`DecafSpinner`, the R02 `useTranslate`/`useRgxBase` hooks and catalogs, the R05 `mergeTheme`/`ThemeOverride` and
`expectThemeOverrideRendered`, the R01 `ReactEngineKeys.DARK_PALETTE_CLASS`, `IRgxNode.emit` and
`RgxRenderingEngine.registerComponent`, and the installed `@dnd-kit/core` `6.3.1` + `@dnd-kit/sortable` `10.0.0`
(POLICY P2 mapping of `@angular/cdk/drag-drop`, an Angular-exclusive package with no framework-neutral core; no
component is excluded). The rules that change an outcome (grouping, visibility filter, keyboard preview, visible-to-full
index translation, drop validation order and rejection reasons, move aria names) live in pure helpers in
`kanban-board.utils.ts` and run under Jest without a browser; the pointer drag and focus restoration need jsdom.

1. input: `<DecafKanbanBoard items config ... />` (door 3) receives the reference props, the optional render props and
   `node`; `groupByStatus` -> `applyFilter` -> `applyPreview` in `kanban-board.utils.ts` (door 2) produce the visible
   column views
2. `DecafKanbanBoard` (door 3) renders `<section>` with the merged `kanbanBoardTheme` slots, translated `aria-label`,
   `aria-busy` while loading, `DecafCard` + `DecafSpinner` loading branch, `DecafCard` + `DecafButton` error branch
   with `role="alert"`, the `sr-only` keyboard-help paragraph, the empty-board `DecafEmptyState`/`renderEmpty`, one
   `DecafKanbanColumn` per column and one polite `sr-only` live region
3. `DecafKanbanColumn` (door 4) wraps a `DecafCard` in a `div role="group"` carrying `data-column-id`,
   `data-column-title` and `aria-labelledby`, renders the heading with `renderColumnHeader` or the title, the
   `DecafBadge` count with its catalog `sr-only` name, and the `<ul role="list">` dropzone (`theme.dropzone` +
   `theme.dropzoneEmpty` while empty) with the dnd-kit droppable id `${instanceId}-${columnId}-drop` and one
   `<li role="listitem">` per `DecafKanbanCard`
4. `DecafKanbanCard` (door 4) renders the focusable `div role="group"` with `data-kanban-task-id`, translated
   `card_label` name, `aria-current`/`aria-disabled`, the optional decorative handle (`DecafIcon` grip-vertical with
   the translated `drag_handle` title) from `showHandle && !disabled && !readOnly`, the `renderCard` body or title,
   and the `DecafButton` move controls (`previous`/`next` when `columnMoves` else `up`/`down`) that emit
   `onCardAction` and never select or edit
5. pointer drag (dnd-kit `DndContext`/`DragOverlay`/`useSortable`/`useDroppable`) and keyboard/button moves converge
   on `handleCardDrop` (door 3): the column emits `cardDroppedEvent` with `previousDropListId`/`dropListId`/
   `previousIndex`/`currentIndex`/`task`; the board parses column ids from `${instanceId}-${columnId}-drop`, applies
   the rejection table (`unknown-column`, `disabled`/`readonly`, `wip-limit`, `invalid-index`, `unchanged`),
   translates indices with `resolveMoveIndices`, then emits `onTaskMoved`/`onTaskReordered` plus
   `node.emit('taskMovedEvent'|'taskReorderedEvent', payload)` and announces through the catalog keys
6. out: `src/kanban/public-api.ts` (door 2) exports the 8 runtime names and types; `register-kanban.ts` (door 2)
   registers the three `ngx-decaf-*` tags as `display` with no import side effect; `src/tailwind.lib.css` (door 1)
   sources `./kanban/**/*.{ts,tsx}` and `src/assets/core.css` carries the compiled utilities; `src/scrum`, the demo
   callers and the specs (door 5) use the new names and DOM hooks

```mermaid
flowchart TD
    A["DecafKanbanBoard (door 3)"] --> B["kanban-board.utils.ts: groupByStatus + applyFilter + applyPreview + resolveMoveIndices (door 2)"]
    A --> C["theme.ts kanbanBoardTheme + mergeTheme (door 1 / exists)"]
    A --> D["DecafCard + DecafSpinner + DecafButton + DecafEmptyState (exists)"]
    A --> E["useTranslate + component.kanban.* catalogs (exists)"]
    A --> F["DecafKanbanColumn (door 4)"]
    F --> G["theme.ts kanbanColumnTheme (door 1)"]
    F --> H["DecafBadge + DecafCard (exists)"]
    F --> I["DecafKanbanCard (door 4)"]
    I --> J["theme.ts kanbanCardTheme (door 1)"]
    I --> K["DecafButton + DecafIcon (exists)"]
    F -->|cardDroppedEvent| A
    I -->|cardAction / cardSelected / cardEditRequested / cardKeydown| F
    A --> L["@dnd-kit/core + @dnd-kit/sortable (exists, DndContext + DragOverlay)"]
    A --> M["node.emit + onX callbacks (exists / E4 E8)"]
    N["public-api.ts + register-kanban.ts (door 2)"] --> A
    O["src/tailwind.lib.css + src/assets/core.css (door 1)"] --> J
    P["src/scrum + demo callers + tests (door 5)"] --> A
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "kanban" was the old `KanbanBoard`/`KanbanCard`/`KanbanColumn` port with hardcoded English copy, BEM CSS and leaked helpers; now it is `DecafKanbanBoard`/`DecafKanbanCard`/`DecafKanbanColumn` on the reference contract (translated catalog copy and announcements, reference Tailwind themes, role/list semantics, move buttons, render props, 8-name surface) - readers: `src/scrum/SprintBoard.tsx`, `src/scrum/Backlog.tsx`, `src/scrum/scrum.types.ts`, `demo/pages/KanbanPage.tsx`, `tests/unit/scrum.spec.tsx`, the kanban specs and Playwright specs, `src/kanban/README.md` |
| styling source | `src/kanban/kanban.css` is deleted; `src/tailwind.lib.css` adds `@source "./kanban/**/*.{ts,tsx}";`, `src/assets/core.css` is regenerated, `package.json` drops `./kanban/styles.css`, `scripts/bundle-styles.mjs` drops the kanban block, `demo/main.tsx` drops the CSS import, `README.md` and `src/scrum/README.md` drop the stylesheet import line - readers: `scripts/build-lib-css.mjs`, `tests/integration/kanban-packaging.spec.ts` |
| components | new `src/kanban/components/kanban-board/`, `kanban-card/` and `kanban-column/` folders (component, theme, README, story each), `src/kanban/{types.ts,interfaces.ts,helpers.ts,register-kanban.ts}`, rewritten `public-api.ts`/`index.ts`; old `KanbanBoard.tsx`, `KanbanCard.tsx`, `KanbanColumn.tsx`, `kanban.types.ts`, `kanban.utils.ts`, `kanban.css` deleted |
| engine | no engine change; `RgxRenderingEngine.registerComponent` and `IRgxNode.emit` are reused; `node` replaces the Angular `handlers`/`events` registries (E4) |
| stored data | nothing persisted; the shipped `component.kanban.*` keys in `en.json` and `pt.json` are reused unchanged |

Data: none - the board renders caller-supplied `items`, `config` and state props and emits events; nothing is stored,
migrated or backfilled.

```mermaid
stateDiagram-v2
    [*] --> Loading : loading prop true
    [*] --> Error : error prop truthy
    Loading --> Board : loading false and error empty
    Error --> Board : retry accepted and error cleared
    Board --> Grabbing : Space on a focusable card
    Grabbing --> Grabbing : Arrow keys move the preview
    Grabbing --> Board : Enter commits (reorder or move emitted)
    Grabbing --> Board : Escape or Space cancels (cancelled rejected)
    Board --> Selected : Enter or click selects
    Selected --> Editing : second Enter or E or F2 or double click
    Selected --> Board : Escape or selectionCleared
    Board --> Reconciled : pointer drop through handleCardDrop
```

## Surface

None - the entry is a React module with exported components, themes, types, one helper and the registration function;
no HTTP route, command or network contract is added.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Styling: three reference theme files, old CSS deleted, shipped utilities | `src/kanban/components/kanban-board/theme.ts` exports `IKanbanBoardTheme` (`root`, `board`, `emptyBoard`, `loading`, `error`, `retry`, `spinner`, `help`, `live`) and `kanbanBoardTheme`; `src/kanban/components/kanban-card/theme.ts` exports `KanbanMoveAction = 'up' \| 'down' \| 'previous' \| 'next'`, `IKanbanCardTheme` (`root`, `defaultState`, `selected`, `grabbed`, `readOnly`, `disabled`, `body`, `title`, `handle`, `dragPreview`, `moveActions`, `moveIcons`) and `kanbanCardTheme`; `src/kanban/components/kanban-column/theme.ts` exports `IKanbanColumnTheme` (`root`, `header`, `title`, `count`, `dropzone`, `dropzoneEmpty`, `overLimit`, `readOnly`, `empty`) and `kanbanColumnTheme`; all three class maps are byte-equal to for-angular `80bb2db4` and import only types; `src/kanban/kanban.css` is deleted; `src/tailwind.lib.css` adds `@source "./kanban/**/*.{ts,tsx}";`; `src/assets/core.css` is regenerated; `package.json` removes `"./kanban/styles.css"`, `scripts/bundle-styles.mjs` removes the kanban block, `demo/main.tsx` removes the CSS import | Keeping `src/kanban/kanban.css` and `./kanban/styles.css` with theme constants repeating the old class names, or a new per-entry Tailwind build - C2/C4 require byte-equal reference themes and deletion of the old CSS, and the root `styles.css` carries the utilities once sourced (`evidence/PROPOSALS.md`, Fork B) |
| 2. Entry data shape, helpers, public surface and registration | `src/kanban/types.ts` exports `KanbanMoveRejectionReason`, `KanbanRetryHandler`, `KanbanFilter<T>`; `src/kanban/interfaces.ts` exports `KanbanColumnConfig`, `KanbanConfig<T>`, `TaskMoveEvent<T>`, `TaskReorderEvent<T>`, `KanbanSelectionEvent<T>`, `TaskMoveRejectedEvent<T>`, `KanbanCardTemplateContext<T>`, `KanbanColumnHeaderTemplateContext`, `KanbanEmptyTemplateContext`, `KanbanCardKeyboardEvent<T>`, `KanbanColumnDropEvent<T>`, `KanbanFieldMap<T>`; `src/kanban/helpers.ts` exports `kanbanConfigFromFields(fields, columns)`; `src/kanban/components/kanban-board/kanban-board.utils.ts` exports internally `KanbanPreview<T>`, `ResolvedMove`, `clamp`, `groupByStatus`, `applyFilter`, `applyPreview`, `resolveMoveIndices`, `kanbanColumnDroppableId(instanceId, columnId)` -> `${instanceId}-${columnId}-drop`, `kanbanColumnIdFromDroppableId`, `kanbanCardDndId`; `src/kanban/public-api.ts` exports exactly the 8 runtime names `DecafKanbanBoard`, `kanbanBoardTheme`, `DecafKanbanCard`, `kanbanCardTheme`, `DecafKanbanColumn`, `kanbanColumnTheme`, `kanbanConfigFromFields`, `registerKanbanComponents` plus types `IKanbanBoardTheme`, `IKanbanCardTheme`, `IKanbanColumnTheme`, the eleven interfaces above, `KanbanMoveAction`, `KanbanFilter`, `KanbanMoveRejectionReason`, `KanbanRetryHandler`, `DecafKanbanBoardProps`, `DecafKanbanCardProps`, `DecafKanbanColumnProps`, `KanbanCardRenderer<T>`, `KanbanColumnHeaderRenderer`, `KanbanEmptyRenderer`; `src/kanban/index.ts` re-exports `public-api.js` with no side effect; `src/kanban/register-kanban.ts` exports `registerKanbanComponents(): void` calling `RgxRenderingEngine.registerComponent` for `ngx-decaf-kanban-board`, `ngx-decaf-kanban-card` and `ngx-decaf-kanban-column` with `{ kind: 'display' }`; old `KanbanBoard`/`KanbanBoardComponent`/`RgxKanban`/`KanbanCard`/`KanbanColumn` names and the internal helpers are not exported | Keeping the 14-key surface and old names/aliases - the reference `public-api.ts` says "Internal move helpers stay private"; AD-015 and W6 forbid the old names and aliases (`evidence/PROPOSALS.md`, Fork C) |
| 3. Board component contract and input path | `src/kanban/components/kanban-board/{DecafKanbanBoard.tsx,README.md,DecafKanbanBoard.stories.tsx}`: `DecafKanbanBoardProps<T>` keeps the reference names/defaults/unions `items` (`[]`), `config` (required), `selectedId` (`null`), `readOnly` (`false`), `disabled` (`false`), `loading` (`false`), `error` (`null`), `filter` (`null`), `label` (`''`), `emptyMessage` (`''`), `loadingMessage` (`''`), `errorMessage` (`''`), `retryLabel` (`''`), `keyboardHelp` (`''`), `showDragHandles` (`true`), `instanceId` (`''`), `className` (`''`), `uid` (stable sanitized `useId` default, never `Math.random`), `locale` (`''`), `refreshing` (`false`), `enableDarkMode` (`true`), `theme?: ThemeOverride<IKanbanBoardTheme>`, `node?: IRgxNode`, render props `renderCard`, `renderColumnHeader`, `renderEmpty`, callbacks `onTaskMoved`, `onTaskReordered`, `onTaskSelected`, `onTaskEditRequested`, `onSelectionCleared`, `onTaskMoveRejected`, `onRetryRequested`; each output calls its callback and `node?.emit('<referenceOutputName>', payload)` with `taskMovedEvent`, `taskReorderedEvent`, `taskSelectedEvent`, `taskEditRequestedEvent`, `selectionClearedEvent`, `taskMoveRejectedEvent`, `retryRequestedEvent`; component is a React 19 function component with no `forwardRef`, merges the theme through `mergeTheme`, reads `useRgxBase`/`useTranslate`, applies `dcf-palette-dark` on the root while dark and `enableDarkMode` is not false, renders the reference `<section>`/`DecafCard`/`DecafSpinner`/`DecafButton`/`DecafEmptyState` markup and roles, wires dnd-kit `DndContext`/`DragOverlay`/`PointerSensor` distance 4/`closestCorners` and the reference keyboard state machine without `KeyboardSensor` | Keeping the old hardcoded English copy/defaults, adding dnd-kit `KeyboardSensor`, or accepting the Angular `handlers`/`events` model registries instead of `node` - C6/C7/E4/E8 and the reference contracts define the defaults and outputs (`evidence/PROPOSALS.md`, Fork A/C) |
| 4. Card and column contracts | `DecafKanbanCardProps<T>` (`task`, `config`, `column`, `index`, `count` required; `selected`/`grabbed`/`readOnly`/`disabled` `false`; `showHandle`/`columnMoves` `true`; `helpId` `null`; `className` `''`; `uid`; `locale` `''`; `refreshing` `false`; `enableDarkMode` `true`; `theme`; `node`; `renderCard`; callbacks `onCardSelected`, `onCardEditRequested`, `onCardKeydown`, `onCardAction`) emits through `node.emit` with `cardSelectedEvent`, `cardEditRequestedEvent`, `cardKeydownEvent`, `cardActionEvent`; card root is a focusable `div role="group"` with `theme.root + stateClass + className` (state precedence disabled > readOnly > grabbed > selected > defaultState), `data-kanban-task-id`, translated `card_label` `aria-label`, `aria-current` when selected, `aria-disabled` when disabled, `aria-describedby={helpId}`; handle span `theme.handle` `aria-hidden="true"` with `DecafIcon name="grip-vertical"` and translated `drag_handle` title only while `showHandle && !disabled && !readOnly`; body `theme.body` renders `renderCard(context)` or `span.theme.title`; move actions `role="presentation"` `theme.moveActions` with one `DecafButton fill="clear" shape="round"` per action (`previous`/`next` or `up`/`down`), translated `move_${action}` aria label, `DecafIcon` from `theme.moveIcons[action]`, `up` disabled at index 0 and `down` at `count - 1`, never `previous`/`next`, and no selection/edit emission from the controls; `DecafKanbanColumnProps<T>` (`column`, `config`, `items`, `instanceId` required; `selectedId`/`grabbedId` `null`; `readOnly`/`disabled` `false`; `showDragHandles`/`columnMoves` `true`; `emptyMessage` `''`; `helpId` `null`; `className` `''`; `uid`; `locale` `''`; `refreshing` `false`; `enableDarkMode` `true`; `theme`; `node`; render props; callbacks `onCardSelected`, `onCardEditRequested`, `onCardKeydown`, `onCardDropped`, `onCardAction`) renders a `div role="group"` with `data-column-id`, `data-column-title`, `aria-labelledby={headingId}` wrapping `DecafCard size="blank" borders divider={false}` with `theme.root` + over-limit/read-only state classes, the `header`/`title` heading with `renderColumnHeader` or the title, `DecafBadge size="small"` `color={overLimit ? 'warning' : 'light'}` with aria-hidden count and translated `column_count`/`column_count_limited` `sr-only` text, and `<ul role="list">` `theme.dropzone` (+ `theme.dropzoneEmpty` while empty) with dnd-kit droppable id `${instanceId}-${columnId}-drop`, marker classes `cdk-drop-list-receiving`/`cdk-drop-list-dragging` from dnd-kit state so the reference theme variants apply, one `<li role="listitem">` per card, and the empty `theme.empty` with `renderEmpty` or `DecafEmptyState`; the column emits `cardDroppedEvent` with `previousDropListId`, `dropListId`, `previousIndex`, `currentIndex`, `task` | Keeping the old `section`/`div` markup, card-owned `role="listitem"`, custom SVG glyph, editing the reference theme strings or dropping `DecafCard` - C2/C4/C5/C6/C8 and the reference READMEs define these contracts (`evidence/PROPOSALS.md`, Fork D) |
| 5. Caller migration, specs, READMEs and row gates | `src/scrum/SprintBoard.tsx`, `src/scrum/Backlog.tsx` and `demo/pages/KanbanPage.tsx` import and render `DecafKanbanBoard` in place of `KanbanBoard` (no other logic change); `demo/main.tsx` drops `../src/kanban/kanban.css`; `src/scrum/README.md` and root `README.md` drop the `@decaf-ts/for-react/kanban/styles.css` import line; `tests/unit/components/{kanban-board.spec.tsx,kanban-card.spec.tsx,kanban-column.spec.tsx,kanban-board-utils.spec.ts,kanban-contract.spec.tsx,kanban-theme-parity.spec.ts}` created; `tests/unit/kanban-dnd-rejections.spec.tsx`, `tests/unit/kanban-subpath-isolation.spec.ts`, `tests/integration/kanban-packaging.spec.ts`, `tests/unit/scrum.spec.tsx` and `tests/playwright/kanban-*` updated; `tests/unit/kanban.spec.tsx`, `tests/unit/kanban-utils.spec.ts`, `tests/unit/kanban-css-parity.spec.ts` deleted; entry and component READMEs document the new API, theme override, accessibility and gotchas | Leaving callers, tests and READMEs on removed names/classes/styles or rebuilding the demo page - W2 requires updating import/call when a symbol is removed, W5 keeps the branch green at every commit, and R33 owns the demo rebuild (`evidence/PROPOSALS.md`, Fork C/D) |

- Nothing else in this change is hard to reverse.

## Criteria

### S1: Entry data shape, helpers, themes and registration (P1)

The entry ships the reference data shapes, internal helpers, three theme maps and registration.

**Acceptance Criteria**

1. The `src/kanban/` entry SHALL contain `types.ts`, `interfaces.ts`, `helpers.ts`, `register-kanban.ts`, `public-api.ts`, `index.ts`, `README.md` and the three component folders `components/kanban-board/`, `components/kanban-card/`, `components/kanban-column/`, each with `Decaf<Name>.tsx`, `theme.ts`, `README.md` and `Decaf<Name>.stories.tsx`; the old `KanbanBoard.tsx`, `KanbanCard.tsx`, `KanbanColumn.tsx`, `kanban.types.ts`, `kanban.utils.ts` and `kanban.css` SHALL be deleted.
2. The `src/kanban/types.ts`, `interfaces.ts` and `helpers.ts` modules SHALL export the reference shapes: `KanbanMoveRejectionReason` with the seven reference members, `KanbanRetryHandler`, `KanbanFilter<T>`, `KanbanColumnConfig <T>`, `KanbanConfig<T>`, `TaskMoveEvent<T>`, `TaskReorderEvent<T>`, `KanbanSelectionEvent<T>`, `TaskMoveRejectedEvent<T>`, the three template contexts, `KanbanCardKeyboardEvent<T>`, `KanbanColumnDropEvent<T>`, `KanbanFieldMap<T>` and `kanbanConfigFromFields(fields, columns)` stringifying id/title/status and optional swimlane (nullish to `''`/`undefined`).
3. The `src/kanban/components/kanban-board/kanban-board.utils.ts` module SHALL export internally `KanbanPreview<T>`, `ResolvedMove`, `clamp`, `groupByStatus`, `applyFilter`, `applyPreview`, `resolveMoveIndices`, `kanbanColumnDroppableId`, `kanbanColumnIdFromDroppableId` and `kanbanCardDndId`; `kanbanColumnDroppableId(instanceId, columnId)` SHALL return `${instanceId}-${columnId}-drop` and `kanbanColumnIdFromDroppableId` SHALL return that column id for a matching id and `null` otherwise; none of these helpers SHALL be exported from `src/kanban/public-api.ts`.
4. The three `theme.ts` modules SHALL export `IKanbanBoardTheme`/`kanbanBoardTheme`, `KanbanMoveAction`/`IKanbanCardTheme`/`kanbanCardTheme` and `IKanbanColumnTheme`/`kanbanColumnTheme` as `as const satisfies` objects whose class strings are byte-equal to for-angular `80bb2db4` `src/kanban/components/{kanban-board,kanban-card,kanban-column}/theme.ts`, and SHALL contain only `import type` statements.
5. IF `src/kanban/kanban.css` is deleted THEN `src/tailwind.lib.css` SHALL include `@source "./kanban/**/*.{ts,tsx}";`, `src/assets/core.css` SHALL be regenerated with `npm run build:lib-css` and include the kanban theme utilities, `package.json` SHALL NOT declare `exports["./kanban/styles.css"]`, and `scripts/bundle-styles.mjs` SHALL NOT bundle a kanban stylesheet.
6. The `src/kanban/public-api.ts` module SHALL export exactly the 8 runtime names `DecafKanbanBoard`, `kanbanBoardTheme`, `DecafKanbanCard`, `kanbanCardTheme`, `DecafKanbanColumn`, `kanbanColumnTheme`, `kanbanConfigFromFields`, `registerKanbanComponents` plus the entry types, and SHALL NOT export `KanbanBoard`, `KanbanBoardComponent`, `RgxKanban`, `KanbanCard`, `KanbanColumn` or the internal helpers; `src/kanban/index.ts` SHALL re-export `public-api.js` with no registration side effect.
7. WHEN `registerKanbanComponents()` is called THEN `RgxRenderingEngine.components(...)` SHALL resolve `ngx-decaf-kanban-board`, `ngx-decaf-kanban-card` and `ngx-decaf-kanban-column` to `DecafKanbanBoard`, `DecafKanbanCard` and `DecafKanbanColumn` with kind `display`, repeated calls SHALL be no-ops, and importing the entry SHALL NOT register any tag.

### S2: `DecafKanbanBoard` component (P1)

The board ships the reference props, markup, translations, keyboard state machine and dnd-kit mapping.

**Acceptance Criteria**

8. The `DecafKanbanBoard` component SHALL be a React 19 function component with no `forwardRef` implementing `DecafKanbanBoardProps<T>` with the reference prop names and defaults listed in door 3, `theme?: ThemeOverride<IKanbanBoardTheme>` merged through `mergeTheme`, `node?: IRgxNode`, the three render props and the seven `on<Name>` callbacks, and SHALL render under `StrictMode` and on the server without `window` or `document`.
9. WHEN `DecafKanbanBoard` renders THEN the root SHALL be a `<section>` carrying the merged `root` slot, caller `className`, `dcf-palette-dark` while dark and `enableDarkMode` is not false, `aria-label` equal to `label || translate('component.kanban.label')` and `aria-busy="true"` while `loading`; WHILE `loading` is true the board SHALL render `DecafCard` (`size="blank"`, `borders`, `color="light"`) with the `loading` slot, `aria-busy="true"`, `DecafSpinner` (`className` `spinner`, label `loadingMessage || translate('component.kanban.loading')`) and the same text in an `aria-hidden` span instead of the columns.
10. IF `error` is truthy THEN the board SHALL render `DecafCard` (`size="blank"`, `borders`, `color="light"`) with the `error` slot and `role="alert"`, the text `error || errorMessage || translate('component.kanban.error')`, and a `DecafButton size="small"` with `theme.retry` and `label={retryLabel || translate('component.kanban.retry')}` that emits `onRetryRequested()` and `node.emit('retryRequestedEvent')`.
11. WHEN the board renders outside loading/error THEN it SHALL render the `sr-only` keyboard-help paragraph with id `${resolvedInstanceId}-keyboard-help` and text `keyboardHelp || translate('component.kanban.keyboard_help')`, one `DecafKanbanColumn` per configured column in order with `columnMoves={columns.length > 1}` and forwarded inputs/events, and one `<div aria-live="polite" aria-atomic="true">` live region with the `live` slot; WHEN no visible item and no column exist THEN it SHALL render the focusable `emptyBoard` group (`tabIndex=0`, `role="group"`, translated label) with `renderEmpty(boardEmptyContext)` or `DecafEmptyState` (`title={emptyMessage || translate('component.kanban.empty')}`, `translatable={false}`, `showIcon={false}`).
12. WHEN `handleCardDrop` receives a valid drop with full or filtered lists THEN the board SHALL reject with `unknown-column`, `disabled`, `readonly`, `wip-limit` (with `wipLimit`), `invalid-index` or `unchanged` in the reference order, emit `onTaskMoveRejected` and `node.emit('taskMoveRejectedEvent', event)` with the reason, emit no accepted move output, and announce `translate('component.kanban.announcement_' + reason.replace('-', '_'), params)`; otherwise it SHALL resolve indices with `resolveMoveIndices` and emit `onTaskReordered`/`onTaskMoved` plus the matching `node.emit`, and announce `announcement_moved` with the catalog parameters.
13. WHEN a focused card is not grabbed THEN `Enter` SHALL select the card (`onTaskSelected` and `node.emit('taskSelectedEvent')`) and a second `Enter` on the same card SHALL request edit, `E`/`F2` SHALL request edit, `Escape` SHALL emit `onSelectionCleared` and `node.emit('selectionClearedEvent')`, and arrow keys SHALL move focus between visible cards and columns without grabbing; WHILE grabbed THEN `Space` or `Escape` SHALL cancel the preview with reason `cancelled`, arrow keys SHALL move the preview within and across columns clamping at the edges and refusing a full destination with `wip-limit`, and `Enter` SHALL commit the preview through the same validation path.
14. WHEN a card is selected, edit-requested, dropped, moved, cancelled or the focus is restored THEN the board SHALL emit callbacks and `node.emit` with the reference output names, read the card selection/edit states through `disabled`/`readOnly`, and restore DOM focus to the moved or original card by `[data-kanban-task-id]` after the commit or cancel.
15. The board SHALL wire pointer drag through `@dnd-kit/core`/`@dnd-kit/sortable` (`DndContext`, `DragOverlay` rendering the preview with `kanbanCardTheme.dragPreview`, `PointerSensor` with distance 4, `closestCorners`) without dnd-kit's `KeyboardSensor`, SHALL route every pointer drop through `handleCardDrop` with the `${instanceId}-${columnId}-drop` ids, and SHALL NOT mutate the `items` input.

### S3: `DecafKanbanCard` and `DecafKanbanColumn` components (P1)

The card templates, move controls and column semantics ship the reference contracts.

**Acceptance Criteria**

16. `DecafKanbanCard` SHALL implement `DecafKanbanCardProps<T>` with the reference props/defaults in door 4, merge `theme` through `mergeTheme`, compute `moveActions` as `['previous', 'next']` while `columnMoves` is true and `['up', 'down']` otherwise, and be a function component with no `forwardRef` rendering under `StrictMode` and on the server without `window`.
17. WHEN `DecafKanbanCard` renders THEN its root SHALL be a `div role="group"` with `theme.root + ' ' + stateClass + ' ' + className` where `stateClass` is the first present of `disabled`, `readOnly`, `grabbed`, `selected`, `defaultState`, `data-kanban-task-id={config.id(task)}`, `tabIndex` `0` while not disabled and absent while disabled, translated `aria-label` from `component.kanban.card_label` with `taskTitle`, `columnTitle`, `position: index + 1`, `count` and the `component.kanban.selected` suffix, `aria-current="true"` while selected, `aria-disabled="true"` while disabled, and `aria-describedby={helpId || undefined}`; the label SHALL update when the language changes.
18. WHEN the card is not disabled THEN `click` SHALL emit `onCardSelected` and `node.emit('cardSelectedEvent')`; WHEN the card is not disabled and not read-only THEN `doubleClick` or `Enter` on the card itself SHALL request edit via `onCardEditRequested` and `node.emit('cardEditRequestedEvent')`, and `keydown` SHALL forward `onCardKeydown`/`node.emit('cardKeydownEvent')` only when `event.target === event.currentTarget`; WHILE `disabled` or `readOnly` the drag handle and move controls SHALL NOT render.
19. WHEN the handle renders THEN it SHALL carry `theme.handle`, `aria-hidden="true"`, the translated `component.kanban.drag_handle` title and `DecafIcon name="grip-vertical" size="small"`; WHEN the move controls render THEN they SHALL be a `role="presentation"` wrapper with `theme.moveActions` that stops click and double-click propagation, one `DecafButton fill="clear" shape="round"` per action with the translated `move_${action}` aria name, `DecafIcon` from `theme.moveIcons[action]` with `aria-hidden="true"`, `up` disabled at index `0` and `down` disabled at `count - 1` while `previous`/`next` are never disabled, each button emitting `onCardAction`/`node.emit('cardActionEvent')` and never a selection or edit.
20. `DecafKanbanColumn` SHALL implement `DecafKanbanColumnProps<T>` with the reference props/defaults in door 4, render a `div role="group"` with `data-column-id`, `data-column-title` and `aria-labelledby={headingId}` wrapping `DecafCard size="blank" borders divider={false}` with the merged `root`, caller `className` and `overLimit`/`readOnly` state classes, the heading with `renderColumnHeader(headerContext)` or the column title, a `DecafBadge size="small"` with `color={overLimit ? 'warning' : 'light'}` showing the aria-hidden count (with `/ limit` when set) plus the translated `component.kanban.column_count` or `column_count_limited` `sr-only` name, a `<ul role="list">` dropzone with `theme.dropzone`, `theme.dropzoneEmpty` while empty, `aria-labelledby={headingId}`, the `${instanceId}-${columnId}-drop` droppable id and the `cdk-drop-list-receiving`/`cdk-drop-list-dragging` marker classes while dnd-kit reports them, one `<li role="listitem">` per card, and the empty `theme.empty` with `renderEmpty(emptyContext)` or `DecafEmptyState`; it SHALL forward the card events and emit `onCardDropped`/`node.emit('cardDroppedEvent')` with the drop-list ids and indices.
21. The three components SHALL toggle `dcf-palette-dark` through the media service only while `enableDarkMode` is not false, SHALL render every theme slot and the theme override merged through `mergeTheme` with `undefined` restoring defaults, and the three story files SHALL provide their reference story sets plus `ThemeOverride`: board `Default`, `Empty`, `ReadOnly`, `Disabled`, `Loading`, `ErrorState`, `WipLimitReached`, `Filtered`, `CustomTemplates`, `CallerClasses`, `DarkMode`, `ThemeOverride`; card `Default`, `States`, `MoveActions`, `DarkMode`, `ThemeOverride`; column `Default`, `OverLimit`, `ReadOnly`, `Templates`, `DarkMode`, `ThemeOverride`.

### S4: Callers, specs, shared files and row gates (P1)

Callers, the style/export shared files, the specs and every row gate close the row.

**Acceptance Criteria**

22. The `src/scrum/SprintBoard.tsx`, `src/scrum/Backlog.tsx` and `demo/pages/KanbanPage.tsx` files SHALL import and render `DecafKanbanBoard` in place of `KanbanBoard` with no other logic change, `demo/main.tsx` SHALL NOT import `../src/kanban/kanban.css`, and `README.md` and `src/scrum/README.md` SHALL NOT reference `@decaf-ts/for-react/kanban/styles.css`.
23. The new specs `tests/unit/components/{kanban-board.spec.tsx,kanban-card.spec.tsx,kanban-column.spec.tsx,kanban-board-utils.spec.ts,kanban-contract.spec.tsx,kanban-theme-parity.spec.ts}` SHALL cover the reference component, helper, contract and theme-parity cases with the fixed test names and counts in `checks.md`; `tests/unit/kanban.spec.tsx`, `tests/unit/kanban-utils.spec.ts` and `tests/unit/kanban-css-parity.spec.ts` SHALL be deleted.
24. The updated `tests/unit/kanban-dnd-rejections.spec.tsx` (3 cases), `tests/unit/kanban-subpath-isolation.spec.ts` (6 cases, 8 exports, no `styles.css`), `tests/integration/kanban-packaging.spec.ts` (4 cases, 8 exports, `./kanban/styles.css` absent), `tests/unit/scrum.spec.tsx` selectors and `tests/playwright/kanban-*` selectors SHALL pass against the new DOM, and no `dcf-kanban-column__`, `dcf-kanban__state`, `dcf-kanban__retry` or `KanbanBoard`/`KanbanBoardComponent`/`RgxKanban` reference SHALL remain in `src/scrum`, `demo/pages/KanbanPage.tsx`, `tests/unit/scrum.spec.tsx` or `tests/playwright/kanban-*`.
25. WHEN the row is delivered THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL each exit 0, the Storybook visual check of the kanban stories in light and dark at 375 px and 1280 px SHALL be recorded in `REPORT.md` with no committed screenshots, and the R13-R15 and concurrent R19-R21 working-tree work SHALL be preserved.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rebuilding the demo layout, routes or pages | R33 owns the demo rebuild; R26 only migrates the `KanbanPage` import/component name and removes the deleted CSS import (W2) |
| Rewriting scrum (`Backlog`, `SprintBoard`, `SprintSelector`) or its docs beyond the W2 import/component-name update | R27 (`scrum`, depends on R26) owns the scrum rewrite; R26 only updates the removed kanban names and selectors |
| Builders (R18) and graph editor (AD-010) | Excluded by the owner authorization; `src/diagrams/**` stays untouched (W8) |
| Adding the kanban tags to `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts` or `tests/unit/rendering.spec.tsx` | The entry exports its own `registerKanbanComponents()` (E2); those are W3 shared files outside R26 |
| New dependency, dependency move, or vendor swap away from `@dnd-kit` | `@dnd-kit/core` and `@dnd-kit/sortable` are already installed regular dependencies and the POLICY P2 mapping; dependency edits are forbidden |
| New swimlane rendering or new card interactions beyond the reference | `config.swimlane` stays accepted at type level and never rendered (reference parity) |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md` or `inventory.md` | The task allows only this row's spec folder; no reference path changed on the R26 paths (`evidence/reference-delta.md`) |
| Editing the i18n catalogs | Every `component.kanban.*` key already exists in both locales with the for-angular values |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| R16 dependency | Plan and build R26 without waiting for R16 | All composed library pieces, catalogs, dnd-kit dependencies and the `./kanban` export map exist at the base commit; the owner authorizes waiting-free parallel component rows (`evidence/PLAN.md`) | n - flagged for review |
| Drag-and-drop library | Keep `@dnd-kit/core` + `@dnd-kit/sortable` for the Angular-exclusive `@angular/cdk/drag-drop`; no component excluded | POLICY P2 decided this mapping; already installed regular dependencies and used by the current kanban; every other reference dependency has a shipped for-react equivalent | y - POLICY P2 |
| Public surface | 8 runtime names plus types; internal move helpers unexported; no old aliases | Reference `public-api.ts` keeps helpers private; AD-015 and W6 | n - flagged for review |
| Styling and stylesheet export | Delete `kanban.css`; three byte-equal `theme.ts` maps; add `@source "./kanban/**/*.{ts,tsx}"` and regenerate `core.css`; remove `./kanban/styles.css` export and bundle block | C2/C4; the shipped `styles.css` carries utilities once sourced; shared files land in the final commit (`evidence/PROPOSALS.md`, Fork B) | n - flagged for review |
| Component names, props and output mapping | `DecafKanbanBoard`/`DecafKanbanCard`/`DecafKanbanColumn`; render props `renderCard`/`renderColumnHeader`/`renderEmpty`; reference props/defaults; `on<Name>` callbacks plus `node.emit` with reference output names; `node` replaces `handlers`/`events`; `uid` from stable sanitized `useId` | AD-015, C6, C9, E4, E8, E11 and the barcode/code-editor precedent | y - POLICY AD-015/C6/C9/E4/E8/E11 |
| CDK-only theme selectors and column root | Theme strings stay byte-equal; the column adds `cdk-drop-list-receiving`/`cdk-drop-list-dragging` marker classes from dnd-kit state and wraps `DecafCard` in a semantic `div role="group"` carrying the data/ARIA attributes | `DecafCard` has no attribute passthrough; C2 parity is preserved (`evidence/PROPOSALS.md`, Fork D) | n - flagged for review |
| Registration | Explicit idempotent `registerKanbanComponents()` registering the three `ngx-decaf-*` tags as `display` | POLICY E2/E3; each entry owns its register function; barcode/code-editor precedent | y - POLICY E2/E3 |
| Translations | Use the shipped `component.kanban.*` keys for every label, count name, card name, drag tooltip, move button, message default and announcement; blank props fall back to the catalog | C7; both locales equal the for-angular catalog key by key; no catalog edit | y - POLICY C7/R02 |
| Spec locations and runner | New component specs under `tests/unit/components/`, kept/updated probe specs under `tests/unit/` and `tests/integration/`; Jest plus RTL, `vitest` reference only | C1, AGENTS.md runner; lists/code-editor precedent | y - POLICY C1/AGENTS.md |
| W2 caller edits in R27/R33 files | Minimal import/component-name/selector edits in `src/scrum/*`, `demo/*`, `tests/unit/scrum.spec.tsx`, `tests/playwright/kanban-*` | W2 requires updating callers of a removed symbol; W5 keeps the branch green | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY rules, the task authorization and the assumptions above.

## Differences from the source

- `DecafKanbanBoard`, `DecafKanbanCard` and `DecafKanbanColumn` replace `DcfKanban*Component` per AD-015; Angular
  `model()` signals become controlled React props (the components never write them back), and outputs become the E8
  `on<Name>` callbacks plus `node.emit('<referenceOutputName>', payload)`; the optional `node?: IRgxNode` replaces the
  Angular `handlers`/`events` engine registries per E4.
- The three template directives become the render props `renderCard`, `renderColumnHeader` and `renderEmpty` per E11;
  the template context objects keep the reference shape including `$implicit`.
- `@angular/cdk/drag-drop` is Angular-exclusive with no framework-neutral core; the for-react mapping is the already
  installed `@dnd-kit/core` + `@dnd-kit/sortable` (POLICY P2). Pointer drag keeps dnd-kit; the CDK-only
  `.cdk-drag-placeholder`/`.cdk-drag-animating`/`.cdk-drag-preview` host rules have no dnd-kit equivalent and the
  `DragOverlay` card uses `kanbanCardTheme.dragPreview`; the reference dropzone arbitrary variants stay byte-equal and
  are activated by the `cdk-drop-list-receiving`/`cdk-drop-list-dragging` marker classes on the React dropzone.
- `uid` defaults to a stable sanitized React `useId` value instead of `dcf-kanban-${generateRandomValue()}` because
  POLICY C9 forbids `Math.random`.
- The column wraps `DecafCard` in a semantic `div role="group"` carrying `data-column-id`, `data-column-title` and
  `aria-labelledby` because `DecafCard` does not forward arbitrary data/ARIA attributes; the column still composes
  `DecafCard size="blank" borders divider={false}` for its surface.
- `src/kanban/kanban.css`, the `./kanban/styles.css` export and the `scripts/bundle-styles.mjs` kanban block are
  removed; the reference theme utilities ship through `src/assets/core.css` after adding the entry `@source`.
- The card story and column story files are new (the reference ships one story file for the board only) to follow
  AD-008/C1 one story per component; the board stories keep the reference set plus `ThemeOverride`.
- Single move-button labels use `component.kanban.move_${action}` and the card/drag names use the same catalog keys as
  the reference; the old for-react hardcoded English copy and default strings are removed.
- `demo/pages/KanbanPage.tsx`, `demo/main.tsx`, `src/scrum/*`, `src/scrum/README.md`, root `README.md`,
  `tests/unit/scrum.spec.tsx` and `tests/playwright/kanban-*` receive minimal W2 edits only; their full rewrites belong
  to R27 and R33.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-004, AD-008, AD-009, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R26 (`kanban`) deliverables and R27 dependency
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R26 target and reference paths
- for-angular `80bb2db4` (read-only): `src/kanban/**` (public-api, README, types, interfaces, helpers, directives, the
  three components, themes, SCSS, stories and specs), `src/lib/i18n/data/{en,pt}.json` `component.kanban.*`
- `workdocs/ai/specs/features/kanban/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, controls composition, accessibility, i18n, registration, README, story and spec rules). Every
skill that suits the row, collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for the three `DecafKanban*` components, folders, themes,
  READMEs, stories and specs.
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed configs, event payloads, template contexts, render props and component generics.
- `context7-mcp` - current React 19 (`useId`, effects, `StrictMode`, SSR), `@dnd-kit/core` `6.3.1` and
  `@dnd-kit/sortable` `10.0.0` (`DndContext`, `DragOverlay`, `useSortable`, `useDroppable`) facts before writing them.
- for-angular `decaf-angular-component` - secondary entry layout, theme, README and story rules (reference; Angular
  syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant, forced-colors and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the components and helpers.
- for-angular `decaf-angular-renderer` - engine node handler contract for the `node` handle and emitted outputs
  (reference).
- `frontend-design` - craft and critique pass; the reference analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for the board/column/card roles, names, keyboard paths, live region and
  focus restoration.
- `playwright-cli` and `playwright-tests` - Playwright selector updates and the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 7
- Justification: three React components plus three reference theme files, entry interfaces/types/helpers and
  registration; the existing dnd-kit board and keyboard state machine are adapted to the reference props, markup,
  translations, ARIA roles and validation path; the public surface is trimmed from 14 names to 8 with internal helpers
  moved; the 334-line stylesheet is deleted with a Tailwind `@source` and export/bundle/README/demo updates; the three
  test suites plus helper, contract, parity and dnd specs are written (replacing three legacy specs) and the packaging,
  subpath, scrum and Playwright specs are updated; no data migration and no dependency change.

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
