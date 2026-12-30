# `@decaf-ts/for-react/kanban`

`DecafKanbanBoard` renders a controlled board from host-owned task data. It emits typed selection,
edit, move, reorder, rejection and retry events. It does not mutate tasks or persist changes.
`DecafKanbanCard` and `DecafKanbanColumn` are exported for hosts that compose their own board layout.

## Use

```tsx
import {
  DecafKanbanBoard,
  kanbanConfigFromFields,
  registerKanbanComponents,
} from "@decaf-ts/for-react/kanban";
import type { KanbanConfig, TaskMoveEvent } from "@decaf-ts/for-react/kanban";

interface Task {
  id: string;
  title: string;
  status: string;
}

const config: KanbanConfig<Task> = kanbanConfigFromFields<Task>(
  { id: "id", title: "title", status: "status" },
  [
    { id: "todo", title: "To do" },
    { id: "done", title: "Done", wipLimit: 3 },
  ]
);

export function Board({ tasks }: { tasks: readonly Task[] }) {
  const applyMove = (event: TaskMoveEvent<Task>) => {
    // apply `event.previousIndex`/`event.currentIndex` to host state
  };
  return (
    <DecafKanbanBoard<Task>
      items={tasks}
      config={config}
      onTaskMoved={applyMove}
      renderCard={({ task }) => <strong>{task.title}</strong>}
    />
  );
}
```

The host owns task data, column ordering, filtering, selection and persistence. On accepted moves,
apply the emitted event to host state. Rejected moves carry a reason and leave host state unchanged.
`registerKanbanComponents()` registers `ngx-decaf-kanban-board`, `ngx-decaf-kanban-card` and
`ngx-decaf-kanban-column` as `display` components; it is idempotent and importing this entry never
registers any tag.

## Inputs and outputs

The board accepts `items`, required `config`, `selectedId`, `readOnly`, `disabled`, `loading`,
`error`, `filter`, `label`, `emptyMessage`, `loadingMessage`, `errorMessage`, `retryLabel`,
`keyboardHelp`, `showDragHandles`, `instanceId`, `className`, `uid`, `locale`, `refreshing`,
`enableDarkMode`, `theme`, `node` and the render props `renderCard`, `renderColumnHeader` and
`renderEmpty`. Blank copy inputs use the translated `component.kanban.*` catalog values.

Callbacks are `onTaskMoved`, `onTaskReordered`, `onTaskSelected`, `onTaskEditRequested`,
`onSelectionCleared`, `onTaskMoveRejected` and `onRetryRequested`. Each callback is paired with
`node.emit` using the reference output names: `taskMovedEvent`, `taskReorderedEvent`,
`taskSelectedEvent`, `taskEditRequestedEvent`, `selectionClearedEvent`, `taskMoveRejectedEvent`
and `retryRequestedEvent`. Internal move algorithms (`groupByStatus`, `applyFilter`,
`applyPreview`, `resolveMoveIndices`, the drop-list id helpers) stay private and are not exported.

## Public surface

Runtime exports (8): `DecafKanbanBoard`, `kanbanBoardTheme`, `DecafKanbanCard`, `kanbanCardTheme`,
`DecafKanbanColumn`, `kanbanColumnTheme`, `kanbanConfigFromFields`, `registerKanbanComponents`.
The old `KanbanBoard`, `KanbanBoardComponent`, `RgxKanban`, `KanbanCard` and `KanbanColumn` names
and the `./kanban/styles.css` subpath are gone; kanban utilities ship through the shared
`styles.css`.

## Templates

`renderCard` receives the task, column, visible index, selected and read-only state;
`renderColumnHeader` receives the column, visible count, WIP limit and read-only state;
`renderEmpty` renders either a column's empty state or the board empty state, identified by its
`board` value. Every context also exposes `$implicit` like the for-angular template contexts.

## Theme override

Each component accepts a `theme` prop merged one level deep over its exported theme map through
`mergeTheme`; passing `undefined` restores the defaults. The board theme owns `root`, `board`,
`emptyBoard`, `loading`, `error`, `retry`, `spinner`, `help` and `live`.

## Accessibility

The board is a labelled region. Each column is a labelled group containing a semantic list and list
items; cards are `role="group"` elements named from `component.kanban.card_label` with the task,
column, position, count and selected state. Cards have keyboard help descriptions through
`aria-describedby` and no `aria-grabbed`. Keyboard users can focus and select cards, request edit,
and move a grabbed card with Space, arrow keys, Enter and Escape. Pointer movement uses drag and
drop and the per-card move buttons. Disabled cards leave the tab order; read-only cards remain
selectable. A single polite live region announces move state from the catalog. Focus indicators,
reduced-motion behavior, forced-colors styles and narrow-screen reflow come from the theme slots.

## Do not regress

- Resolve move indices against the unfiltered lists even when a filter hides cards.
- Never mutate the host task collection or accept a move past a WIP limit.
- Keep focus on the moved card after commit and on the original card after cancel.
- Keep the eight-name runtime surface and no import side effect.
- Keep one polite live region, valid list/listitem ownership and no `aria-grabbed`.
