# DecafKanbanBoard

`DecafKanbanBoard<T>` renders configured columns and host-owned tasks as a controlled board. It
groups by `config.status`, preserves configured column order and emits interaction events without
changing the supplied task collection. It is published from `@decaf-ts/for-react/kanban` and
registered as `ngx-decaf-kanban-board` by `registerKanbanComponents()`.

## Usage

```tsx
import { DecafKanbanBoard } from "@decaf-ts/for-react/kanban";
import type { KanbanConfig } from "@decaf-ts/for-react/kanban";

const config: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  columns: [{ id: "todo", title: "To do" }, { id: "done", title: "Done" }],
};

<DecafKanbanBoard
  items={tasks}
  config={config}
  selectedId={selectedId}
  onTaskMoved={applyMove}
  onTaskSelected={(event) => setSelectedId(event.task.id)}
/>;
```

## Controlled state

The host owns tasks, selection, filters and accepted changes. `onTaskMoved`/`taskMovedEvent` and
`onTaskReordered`/`taskReorderedEvent` report requested indices in the full, unfiltered lists. Apply
the event to host state when it is accepted; the board never mutates `items`. Unknown task statuses
are omitted from the rendered columns.

## Consumer API

| Prop | Default | Contract |
| --- | --- | --- |
| `items` | `[]` | Read-only task collection. |
| `config` | Required | Task accessors and ordered columns. |
| `selectedId` | `null` | Host-controlled selected task id. |
| `readOnly` | `false` | Keeps selection, suppresses editing and moving. |
| `disabled` | `false` | Suppresses all card interaction. |
| `loading` | `false` | Shows the translated loading status with `DecafSpinner` in a bordered `DecafCard`. |
| `error` | `null` | Shows a `role="alert"` with a retry `DecafButton` when set. |
| `filter` | `null` | Hides tasks while retaining full-list move indices. |
| `label` | Translated | Accessible name of the board region. |
| `emptyMessage` | Translated | Empty board and column message. |
| `loadingMessage` | Translated | Loading status text. |
| `errorMessage` | Translated | Error text override. |
| `retryLabel` | Translated | Retry button name. |
| `keyboardHelp` | Translated | Keyboard instructions; visually hidden (`sr-only`), still the `aria-describedby` target. |
| `showDragHandles` | `true` | Controls the decorative pointer drag handle. |
| `instanceId` | `""` | Prefix for ids; otherwise `uid` (stable sanitized `useId`) is used. |
| `className` | `""` | Appended to the merged board root classes. |
| `theme` | Defaults | One-level override of `kanbanBoardTheme` merged through `mergeTheme`. |
| `node` | `undefined` | Engine node receiving the reference output names through `node.emit`. |

The seven callbacks and their `node.emit` output names are: `onTaskMoved`/`taskMovedEvent`,
`onTaskReordered`/`taskReorderedEvent`, `onTaskSelected`/`taskSelectedEvent`,
`onTaskEditRequested`/`taskEditRequestedEvent`, `onSelectionCleared`/`selectionClearedEvent`,
`onTaskMoveRejected`/`taskMoveRejectedEvent` and `onRetryRequested`/`retryRequestedEvent`.
Rejection reasons are `cancelled`, `disabled`, `invalid-index`, `readonly`, `unchanged`,
`unknown-column` and `wip-limit`; a WIP rejection includes the configured limit and rejections
emit no accepted move output.

## Render props

`renderCard` receives `{ $implicit, task, column, index, selected, readOnly }`.
`renderColumnHeader` receives `{ $implicit, column, count, wipLimit, readOnly }`.
`renderEmpty` receives `{ $implicit, column, count, board }` for column empties and the board empty
state.

## Keyboard, pointer drag and accessibility

The labelled `<section>` is a named region with `aria-busy` while loading. Each column is a group
named by its heading, and cards sit inside list/listitem elements. The keyboard instructions are
visually hidden (`sr-only`) but stay in the DOM as the `aria-describedby` target of every focusable
card. Enter selects a card; a second Enter requests edit. `E` or `F2` requests edit, Escape clears
selection, and arrows move focus between cards and columns. Space starts a move; arrows preview a
position or column; Enter commits; Escape cancels and restores focus. Read-only and disabled modes
suppress drag handles and move buttons; disabled cards are not focusable.

Pointer drag is wired through `@dnd-kit/core` + `@dnd-kit/sortable` (`DndContext`, `DragOverlay`
rendering the preview with `kanbanCardTheme.dragPreview`, `PointerSensor` with distance 4 and
`closestCorners`) without dnd-kit's `KeyboardSensor`. Every pointer drop routes through the
column's `cardDroppedEvent` and the board's `handleCardDrop` validation order. One persistent polite
live region announces move outcomes from the `component.kanban.*` catalog.

## Theme override

`theme?: ThemeOverride<IKanbanBoardTheme>` merges one level deep over `kanbanBoardTheme`; passing
`undefined` restores the defaults. `theme.loading` provides layout classes only; the loading card
uses `borders`, `size="blank"` and `color="light"`. The retry button sizes from
`--dcf-control-height` and keeps `theme.retry`.

## Gotchas (do not regress)

- Resolve move indices against unfiltered lists even when a filter hides cards.
- Never mutate `items` or accept a move past a WIP limit.
- Keep focus on the moved card after commit and on the original card after cancel.
- Keep translated defaults distinct from English literals; every default reads `component.kanban.*`.
- Preserve one polite announcement region, valid list/listitem ownership and no `aria-grabbed`.
- Keep theme base and state color utilities mutually exclusive per card state.
