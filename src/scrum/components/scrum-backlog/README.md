# DecafScrumBacklog (`ngx-decaf-scrum-backlog`)

The backlog view composed from `DecafKanbanBoard`. It renders unassigned tasks in the synthetic
`SCRUM_BACKLOG_COLUMN_ID` column and adds a controlled sprint-assignment control per card.
`registerScrumComponents()` registers it as `ngx-decaf-scrum-backlog`.

## Consumer API

`items` defaults to `[]`, `config` is required, `sprints` defaults to `[]` and `selectedId` to
`null`. Optional props keep the reference defaults: `readonly`, `disabled`, `loading` (`false`),
`error` (`null`), `filter` (`null`), `label`, `columnTitle`, `emptyMessage`, `loadingMessage`,
`errorMessage`, `retryLabel`, `assignmentLabel` and `assignmentPlaceholder` (`''`, blank values use
`component.scrum.backlog.*`; supplied values are translated like the for-angular `translate` pipe, so
a catalog key resolves and an opaque literal passes through unchanged), `showDragHandles` (`true`), `instanceId` (`''`), `className` (`''`),
`uid` (stable sanitized React `useId` fallback), `locale` (`''`), `refreshing` (`false`),
`enableDarkMode` (`true`), `theme`, `node` and `renderCard`.

Only tasks with a `null`, `undefined` or empty sprint id render, in one column whose id is
`SCRUM_BACKLOG_COLUMN_ID` and whose `status` accessor always returns it.

## Outputs, assignment and projection

`onBacklogReordered` receives `{ task, previousIndex, currentIndex }` and emits
`backlogReorderedEvent`; `onBacklogReorderRejected` receives the same plus `reason` and emits
`backlogReorderRejectedEvent`. Selection, edit request, selection clear and retry forward to
`onTaskSelected`, `onTaskEditRequested`, `onSelectionCleared`, `onRetryRequested` and emit
`taskSelectedEvent`, `taskEditRequestedEvent`, `selectionClearedEvent`, `retryRequestedEvent`.

The assignment control is a controlled `DecafSelect` named through
`component.scrum.backlog.assignment_name` with `{ label, taskTitle }`. It is disabled while
`!canAssign` (disabled, read-only, loading, error or empty `sprints`). Its change handler computes
the rejection ladder in order `disabled`, `readonly`, `loading`, `error`, `unchanged` (empty or
equal to the current sprint) and `unknown-sprint` (id absent from `sprints`); a refusal emits only
`onSprintAssignmentRejected` and `sprintAssignmentRejectedEvent`, otherwise
`onSprintAssignmentRequested` and `sprintAssignmentRequestedEvent` with `{ task, sprintId,
previousSprintId }`. Tasks are never mutated and the control keeps showing the task's current
sprint until the host changes `items`.

Each card renders inside `theme.card` with `data-scrum-backlog-task-id`, followed by the caller
`renderCard(context)` or `<span className={theme.title}>` and the `theme.assignment` /
`theme.control` wrapper around the assignment select.

## Accessibility

The select is named with the assignment label and task title, which stays literal text even when
the title contains markup characters. Its click, double-click, mouse, pointer, touch-start and
keyboard events stop before reaching the card. The `theme.control` slot is on a wrapper around the
select so it does not style the visible label; the select keeps its own library focus-visible
outline. The Kanban board provides region/list semantics, keyboard ordering and focus treatment.

## Theme override

`theme?: ThemeOverride<IScrumBacklogTheme>` merges one level deep over `scrumBacklogTheme` (`root`,
`card`, `title`, `assignment`, `control`); `undefined` restores the defaults. The root toggles
`dcf-palette-dark` through the media service only while `enableDarkMode` is not `false`.

## Do not regress

- Keep only `null`, `undefined` and empty sprint ids in the backlog.
- Translate every label/message input through `translate(value || default)`; a model route passes
  catalog keys (`scrumPage.backlogTasks`, `scrumPage.backlog`) that must not render verbatim.
- Keep assignment controlled; never mutate items or accept an unlisted sprint.
- Keep assignment disabled while unavailable or when the sprint list is empty.
- Preserve the task title in each control's accessible name and event isolation.
