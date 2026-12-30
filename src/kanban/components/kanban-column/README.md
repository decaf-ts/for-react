# DecafKanbanColumn

`DecafKanbanColumn<T>` renders one configured column: its heading, count badge, semantic card list
(a dnd-kit drop target while composed inside a board) and empty state. The board creates it for
every configured column; it is also exported for hosts that compose their own board layout.
`registerKanbanComponents()` registers it as `ngx-decaf-kanban-column`.

## Consumer API

Required props are `column`, `config`, `items` and `instanceId`. Optional props default to
`selectedId=null`, `grabbedId=null`, `readOnly=false`, `disabled=false`, `showDragHandles=true`,
`columnMoves=true`, `emptyMessage=""`, `helpId=null`, `className=""`, `locale=""`,
`refreshing=false` and `enableDarkMode=true`; the column also accepts `theme`, `node`, the render
props `renderCard`/`renderColumnHeader`/`renderEmpty` and the callbacks `onCardSelected`,
`onCardEditRequested`, `onCardKeydown`, `onCardDropped` and `onCardAction`.

Each callback is paired with `node.emit` using the reference output names `cardSelectedEvent`,
`cardEditRequestedEvent`, `cardKeydownEvent`, `cardDroppedEvent` and `cardActionEvent`. The column
does not update task data and never mutates `items`.

## Semantics and behavior

The `div role="group"` carries `data-column-id`, `data-column-title` and `aria-labelledby` pointing
at the heading; it wraps a `DecafCard size="blank" borders divider={false}` carrying the merged
`kanbanColumnTheme.root`, caller classes and the `overLimit`/`readOnly` state classes. The heading
renders `renderColumnHeader` or the column title. The `DecafBadge` count shows the visible count
(`count / limit` when limited) and its `sr-only` name comes from `component.kanban.column_count` or
`component.kanban.column_count_limited`; over-limit columns use the warning badge and the
`overLimit` outline. The list is a `<ul role="list">` holding one `<li role="listitem">` per card.

The dropzone id is `${instanceId}-${columnId}-drop` and the heading id is
`${instanceId}-${columnId}-heading`. While composed inside the board's dnd-kit context the list is
a droppable and adds the reference `cdk-drop-list-dragging` / `cdk-drop-list-receiving` marker
classes so the byte-equal reference theme variants apply; standalone and server rendering fall back
to a plain semantic list with the same id and classes. A drop targeting the column emits
`cardDroppedEvent` with `previousDropListId`, `dropListId`, `previousIndex`, `currentIndex` and
`task`; an unmapped or unknown target emits from the source column so the board can reject with
`unknown-column`.

## Render props

The header render prop receives `{ $implicit, column, count, wipLimit, readOnly }`. The empty
render prop receives `{ $implicit, column, count: 0, board: false }`. `renderCard` is forwarded to
each card.

## Theme override

`theme?: ThemeOverride<IKanbanColumnTheme>` merges one level deep over `kanbanColumnTheme`; passing
`undefined` restores the defaults. `dropzoneEmpty` keeps the empty list laid out and droppable;
`overLimit` and `readOnly` are separate from the base surface.

## Gotchas (do not regress)

- Keep the heading id connected to both the group and its list.
- Keep every card inside a listitem and every list inside the named group.
- Keep the displayed count and accessible count name in sync.
- Keep state color utilities separate from the base count slot.
- Keep the empty dropzone without `dcf-hidden` so an empty column accepts drops.
