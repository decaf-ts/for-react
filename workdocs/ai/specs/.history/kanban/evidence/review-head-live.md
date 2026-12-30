# R26 reviewer live-scenario notes (head, uncommitted tree)

Built `storybook-static` with `npm run build-storybook` (exit 0, 17.4 s) and served it on
`http://127.0.0.1:6017` with `python3 -m http.server` (stopped by PID 2356510 after the checks).
No screenshots were saved; observations are from the accessibility snapshot and DOM probes.

## Default board (`kanban-board--default`)

- `region "Kanban board"` with the translated keyboard-help paragraph and one `status` live region.
- Four `group`s in order: To do, In progress, Review, Done; each with `data-column-id`/`data-column-title`,
  heading `<h2 id="kanban-story-<col>-heading">`, badge count (`2`, `2 / 2`, `2`, `1`) with the
  `sr-only` catalog names (`To do: 2 tasks`, `In progress: 2 tasks, WIP limit 2`, ...).
- Lists are `list` with `aria-labelledby`; each card is `listitem > group` named
  `"Write project brief, To do, position 1 of 2"`; two move `button`s per card with the translated
  `move_previous`/`move_next` names; no `aria-grabbed`.
- Keyboard: focus card 1, `Space` -> live `"Write project brief picked up in To do"` and
  `dcf-kanban-card--grabbed`; `ArrowDown` -> window order `["2","1"]`, live
  `"Write project brief at position 2 in To do"`; `Enter` -> host applied reorder, live
  `"Write project brief moved to To do, position 2"`, focus restored to card 1.
- `Space` then `ArrowRight` into the full In progress column -> live
  `"Cannot move Write project brief: In progress has reached its limit of 2"`, no preview move.
- `Escape` -> live `"Move cancelled for Write project brief"`, grabbed class gone, focus on card 1.

## Other stories

- `kanban-board--loading`: section `aria-busy="true"`, text `Loading tasksLoading tasks`, 0 columns,
  0 live regions.
- `kanban-board--error-state`: `role="alert"` with `The service is unavailable.Retry`, retry button
  text `Retry`, no live region.
- `kanban-board--disabled`: 7 cards, 0 with `tabindex="0"`, `aria-disabled="true"`, 0 handles, 0 move
  button wrappers.
- Dark palette: with `globals=colorScheme:dark` Storybook puts `dcf-palette-dark` on
  `document.documentElement`; the board root itself does not carry the class in Storybook because the
  media service is not initialised there (unit tests prove the component-level class toggle through
  `RgxMediaService`). Existing Storybook preview behaviour, not an R26 regression.
- Width: 375 px -> `.dcf-kanban-board` `flex-direction: column`, no horizontal overflow; 1280 px ->
  `flex-direction: row`.

## Node / CodeGraph

`codegraph_explore("DecafKanbanBoard handleCardDrop")` -> no `.codegraph/` index exists; callers were
located by grep (demo `KanbanPage.tsx`, the R27 scrum views, the specs).
