# `@decaf-ts/for-react/scrum`

Scrum task views compose the published [`/kanban`](../kanban/README.md) board. The sprint selector and
backlog assignment controls use `DecafSelect`; the sprint board and backlog delegate task movement,
selection, filtering and card rendering to `@decaf-ts/for-react/kanban`.

## Components

- `DecafSprintSelector` (`ngx-decaf-sprint-selector`) emits host-controlled sprint choices.
- `DecafScrumBacklog` (`ngx-decaf-scrum-backlog`) displays tasks without a sprint in one column
  (`SCRUM_BACKLOG_COLUMN_ID`) and adds a controlled sprint-assignment control per card.
- `DecafScrumSprintBoard` (`ngx-decaf-scrum-sprint-board`) displays tasks assigned to one sprint.

Import the components, themes, `SCRUM_BACKLOG_COLUMN_ID`, `scrumSprintIdOf` and
`registerScrumComponents` from `@decaf-ts/for-react/scrum`. The entry exports exactly nine runtime
names plus the entry types; the old component names and their `*Component` aliases are not exported. Call `registerScrumComponents()` explicitly during boot to register the
three `ngx-decaf-*` tags as `display`; importing the entry never registers a tag or mutates host
state.

Both board components accept a `renderCard` render prop forwarded to the composed `DecafKanbanBoard`
with task, column, index, selected and read-only context. The backlog keeps the sprint assignment
control below the rendered card content.

## Controlled state

The host owns task and sprint data, selected task, accepted reorder or move operations, assignment
changes and sprint lifecycle policy. Components emit requests and never mutate supplied tasks. A
sprint selector restores its displayed value after a request; the host updates `selectedSprintId`
to commit. The backlog assignment control restores the task's current sprint after each request.
Refused assignments emit one `sprintAssignmentRejectedEvent` with the reason: `disabled`,
`readonly`, `loading`, `error`, `unchanged` or `unknown-sprint`.

## Accessibility

Selector and assignment inputs render `DecafSelect` with visible labels. Loading and
empty-selector messages use translated status text referenced by the control through
`aria-describedby` only while the status renders. The backlog assignment accessible label includes
the translated label and the task title, and pointer and keyboard events stop at the select
boundary before reaching the Kanban card. Board regions are named by the Kanban component; sprint
boards also expose `data-sprint-id` on their root element.

## Translation

Default labels and status messages use `component.scrum.*` catalog keys in English and Portuguese.
Passing a prop overrides its default. Sprint names and task titles remain host-provided display
text.

## Theme override and styling

Each component exports its theme map (`sprintSelectorTheme`, `scrumSprintBoardTheme`,
`scrumBacklogTheme`) copied from the for-angular reference. Every component accepts
`theme?: ThemeOverride<...>` merged one level deep over its base map; `undefined` restores the
defaults. Utilities ship through `@decaf-ts/for-react/styles.css`.

## Do not regress

- Keep selection and assignment controlled; never mutate the task collection.
- Keep sprint scoping and backlog normalization in `scrumSprintIdOf`.
- Keep Kanban indices, filtering and drag/keyboard behavior delegated to `/kanban`.
- Preserve the translated assignment label with the task title and event isolation.
- Keep assignment disabled when there are no sprints or the board cannot accept changes.

Component contracts and executable examples live in the three component READMEs and their adjacent
stories.
