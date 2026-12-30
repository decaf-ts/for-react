# DecafKanbanCard

`DecafKanbanCard<T>` renders one host task with a translated accessible name, state styling and
selection, edit and movement outputs. It is normally rendered inside the board's column list and is
also exported for hosts that compose their own board layout. `registerKanbanComponents()` registers
it as `ngx-decaf-kanban-card`.

## Consumer API

Required props are `task`, `config`, `column`, `index` and `count`. Optional props default to
`selected=false`, `grabbed=false`, `readOnly=false`, `disabled=false`, `showHandle=true`,
`columnMoves=true`, `helpId=null`, `className=""`, `locale=""`, `refreshing=false`,
`enableDarkMode=true`, plus `renderCard`, `theme`, `node` and `uid`. `columnMoves` selects the move
buttons: `previous`/`next` when `true` (multi-column boards) or `up`/`down` when `false`
(single-column boards).

Callbacks are `onCardSelected`, `onCardEditRequested`, `onCardKeydown` and `onCardAction`. Each is
paired with `node.emit` using the reference output names `cardSelectedEvent`,
`cardEditRequestedEvent`, `cardKeydownEvent` and `cardActionEvent`. The card never mutates the task
or updates its position.

## Accessible interaction

The focusable root is a `div role="group"` named from `component.kanban.card_label` with the task
title, column title, visible position, count and selected suffix, rebuilt on language change.
`aria-current="true"` marks selection and `aria-disabled="true"` marks disabled cards, which also
leave the tab order. `aria-describedby` references the board's keyboard instructions. No
`aria-grabbed` state is rendered; the board announces keyboard pickup and movement in its live
region.

The decorative drag glyph (`DecafIcon name="grip-vertical"`) is hidden from assistive technology
and carries the translated `component.kanban.drag_handle` tooltip. Clicking the card selects it;
double-clicking requests edit unless disabled or read-only. Separate translated `DecafButton`
controls (`fill="clear"`, `shape="round"`) request `previous`/`next` or `up`/`down` movement, named
by `component.kanban.move_${action}`; `up` is disabled at the first card and `down` at the last,
while `previous`/`next` are never disabled. The controls sit at the card's top right, appear on
hover or keyboard focus and stay visible on devices without hover. They stop click and double-click
propagation, so they never select or edit.

Disabled cards leave the tab order; read-only cards remain selectable and show no move controls.
Neither mode renders the drag handle or move buttons.

## Theme override

`theme?: ThemeOverride<IKanbanCardTheme>` merges one level deep over `kanbanCardTheme`; passing
`undefined` restores the defaults. `defaultState`, `selected`, `grabbed`, `readOnly` and `disabled`
are mutually exclusive and each carries exactly one border, background and text colour utility set.
The precedence is disabled > read-only > grabbed > selected > default. The drag preview uses
`kanbanCardTheme.dragPreview`.

## Gotchas (do not regress)

- Keep only one border, background and text color utility active for a state.
- Keep the drag glyph decorative and hidden from assistive technology.
- Keep one named button per available move direction and route every action through the board.
- Do not expose a drag handle or move controls when movement is unavailable.
- Render no `aria-grabbed`; announce movement through the board live region.
