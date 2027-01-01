# DecafScrumSprintBoard (`ngx-decaf-scrum-sprint-board`)

Sprint-scoped view composed from `DecafKanbanBoard`. The composed board owns its card semantics,
keyboard navigation, filtering and drag/drop behavior. `registerScrumComponents()` registers it as
`ngx-decaf-scrum-sprint-board`.

## Consumer API

`items` defaults to `[]` and `config` and `sprintId` are required. Optional props keep the
reference defaults: `selectedId` (`null`), `readonly` (`false`), `disabled` (`false`), `loading`
(`false`), `error` (`null`), `filter` (`null`), `label`, `emptyMessage`, `loadingMessage`,
`errorMessage` and `retryLabel` (`''`, blank values use `component.scrum.sprint_board.*`;
supplied values are translated like the for-angular `translate` pipe, so a catalog key resolves and
an opaque literal passes through unchanged),
`showDragHandles` (`true`), `instanceId` (`''`), `className` (`''`), `uid` (stable sanitized React
`useId` fallback), `locale` (`''`), `refreshing` (`false`), `enableDarkMode` (`true`), `theme`,
`node` and `renderCard`.

The board only receives tasks whose normalized sprint id matches `sprintId`. The root exposes
`data-sprint-id` and joins the theme root with `className`.

## Outputs and projection

`onTaskMoved`, `onTaskReordered`, `onTaskSelected`, `onTaskEditRequested` and `onTaskMoveRejected`
receive the Kanban payload plus the current `sprintId` and emit `taskMovedEvent`,
`taskReorderedEvent`, `taskSelectedEvent`, `taskEditRequestedEvent` and `taskMoveRejectedEvent`
through `node.emit`. `onSelectionCleared` and `onRetryRequested` pass through unchanged and emit
`selectionClearedEvent` and `retryRequestedEvent` without a sprint. The exact `filter` function is
forwarded to the board.

The `renderCard` render prop receives `{ $implicit, task, column, index, selected, readOnly }`; when
omitted the card shows `<span className={theme.title}>{config.title(task)}</span>`.

## Accessibility

The composed Kanban board supplies the named region, list semantics, keyboard path, focus
indicator and move alternatives. This wrapper preserves its translated accessible label and the
`data-sprint-id` root attribute. The root toggles `dcf-palette-dark` through the media service only
while `enableDarkMode` is not `false`.

## Theme override

`theme?: ThemeOverride<IScrumSprintBoardTheme>` merges one level deep over `scrumSprintBoardTheme`
(`root`, `title`); `undefined` restores the defaults.

## Do not regress

- Keep item scoping in `scrumSprintIdOf`; do not duplicate the Kanban engine.
- Translate every label/message input through `translate(value || default)`; a model route passes
  catalog keys (`scrumPage.sprintBoardTasks`) that must not render verbatim.
- Add `sprintId` to all task events and leave clear/retry events unchanged.
- Keep the card projection context and required `config`/`sprintId` inputs.
- Keep `className` joined with the root theme.
