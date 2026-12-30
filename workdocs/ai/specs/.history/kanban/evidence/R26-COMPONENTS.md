# R26 kanban components - implementer evidence

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd (working tree preserved; no commit made).

Scope executed per the authorized prompt: **S1 and S2** component/entry files under `src/kanban/**`, the dedicated
kanban unit specs (new component specs, rewritten dnd spec, updated isolation spec, deleted legacy unit specs) and this
evidence file. Shared integration (W3 shared CSS/export/bundle files, cross-row callers, demos, integration tests,
`REPORT.md`, `checks.md`) is **deferred** as the prompt instructs.

Code index: not used: the checkout has no `.codegraph/` index (the spec `## Code map` records the same) and no
`graphify-out/`; targets were located from the spec paths and the for-angular reference at `80bb2db4`.

## What was built

- **Entry data shape and surface (`src/kanban/`)**: `types.ts` (`KanbanMoveRejectionReason`, `KanbanRetryHandler`,
  `KanbanFilter`), `interfaces.ts` (twelve reference interfaces plus the three renderer types `KanbanCardRenderer`,
  `KanbanColumnHeaderRenderer`, `KanbanEmptyRenderer`), `helpers.ts` (`kanbanConfigFromFields`), `register-kanban.ts`
  (`registerKanbanComponents()` registering `ngx-decaf-kanban-board`, `ngx-decaf-kanban-card`,
  `ngx-decaf-kanban-column` as `display`, idempotent, no import side effect), `public-api.ts` (exactly the 8 runtime
  names plus types, no old aliases, no internal helpers), `index.ts` (pure re-export, no side effect), rewritten
  `README.md`. Legacy `KanbanBoard.tsx`, `KanbanCard.tsx`, `KanbanColumn.tsx`, `kanban.types.ts`, `kanban.utils.ts`
  and `kanban.css` deleted.
- **Themes**: `components/kanban-board/theme.ts`, `components/kanban-card/theme.ts`,
  `components/kanban-column/theme.ts` copied byte for byte from for-angular `80bb2db4` (zero runtime imports),
  proven by the parity spec.
- **Helpers**: `components/kanban-board/kanban-board.utils.ts` holds the reference `KanbanPreview`, `ResolvedMove`,
  `clamp`, `groupByStatus`, `applyFilter`, `applyPreview`, `resolveMoveIndices` plus the internal id helpers
  `kanbanColumnDroppableId` (`${instanceId}-${columnId}-drop`), `kanbanColumnIdFromDroppableId` and `kanbanCardDndId`;
  none leaves the public surface.
- **Components**: React 19 function components, no `forwardRef`, stable sanitized `useId` `uid` fallback,
  `useRgxBase`/`useTranslate`/`mergeTheme`, `dcf-palette-dark` on each root while dark and `enableDarkMode` is not
  `false`, `DecafCard`/`DecafBadge`/`DecafButton`/`DecafIcon`/`DecafEmptyState`/`DecafSpinner` composition, translated
  `component.kanban.*` defaults/aria names/announcements (no catalog edit), render props
  `renderCard`/`renderColumnHeader`/`renderEmpty`, `on<Name>` callbacks plus `node?.emit('<referenceOutputName>')`,
  reference keyboard state machine, dnd-kit pointer drag (`DndContext`, `DragOverlay` with
  `kanbanCardTheme.dragPreview`, `PointerSensor` distance 4, `closestCorners`, no `KeyboardSensor`), `role="group"`
  column wrapper around `DecafCard` carrying `data-column-id`/`data-column-title`/`aria-labelledby`,
  `cdk-drop-list-receiving`/`cdk-drop-list-dragging` marker classes on the dropzone, one polite `sr-only` live
  region, no `aria-grabbed`. Each component folder ships `Decaf<Name>.tsx`, `theme.ts`, `README.md`,
  `Decaf<Name>.stories.tsx`.
- **Dedicated unit specs**: `tests/unit/components/kanban-board.spec.tsx` (26), `kanban-card.spec.tsx` (12),
  `kanban-column.spec.tsx` (10), `kanban-board-utils.spec.ts` (10), `kanban-contract.spec.tsx` (6),
  `kanban-theme-parity.spec.ts` (1), rewritten `tests/unit/kanban-dnd-rejections.spec.tsx` (3), updated
  `tests/unit/kanban-subpath-isolation.spec.ts` (6 names kept, 8-key surface); deleted `tests/unit/kanban.spec.tsx`,
  `tests/unit/kanban-utils.spec.ts`, `tests/unit/kanban-css-parity.spec.ts`.

### Data shape

`DecafKanbanBoard<T>` consumes `items: readonly T[]` + required `KanbanConfig<T>` (`id`, `title`, `status`, ordered
`columns` with optional `wipLimit`, optional `swimlane`) and controlled state props; it emits `TaskMoveEvent<T>`
(`task`, `fromColumn`, `toColumn`, `previousIndex`, `currentIndex`), `TaskReorderEvent<T>` (`task`, `column`,
`previousIndex`, `currentIndex`), `KanbanSelectionEvent<T>`, `TaskMoveRejectedEvent<T>` (with `reason` and optional
`wipLimit`) and void retry/selection-clear outputs. Nothing is persisted; `items` is never mutated.

## Flagged decisions

- DECISION FLAGGED FOR REVIEW: pointer drops are resolved by a per-column internal dnd-kit monitor
  (`ColumnDropMonitor` using `useDndMonitor`) that emits the column's `cardDroppedEvent`; the board's `DndContext`
  keeps `onDragStart`, `onDragEnd` (over-null cancel only) and `onDragCancel` for the overlay and cancel path — vs
  resolving over ids entirely in the board's `DndContext.onDragEnd`. Reason: it routes every pointer drop through the
  column `cardDroppedEvent` and the board `handleCardDrop` validation order as the plan's Fork A/D require, and lets a
  standalone column emit drops; the source column also emits when the target id is unmapped/unknown so the board can
  reject with `unknown-column`.
- DECISION FLAGGED FOR REVIEW: two internal files not listed in `## Files to change` were added —
  `src/kanban/components/kanban-board/kanban-dnd-context.ts` (boolean context that gates dnd-kit hooks) and
  `src/kanban/components/kanban-card/kanban-card-drag-context.ts` (handle wiring from the sortable item to the card).
  Reason: `useDroppable`/`useSortable`/`useDndMonitor` throw outside a `DndContext`, and the card and column must
  still render standalone and on the server (criteria 8, 16, 20; contract SSR/StrictMode test).
- DECISION FLAGGED FOR REVIEW: cross-row callers (`src/scrum/SprintBoard.tsx`, `src/scrum/Backlog.tsx`,
  `demo/pages/KanbanPage.tsx`, `demo/main.tsx`), shared W3 files (`src/tailwind.lib.css`, `src/assets/core.css`,
  `package.json`, `scripts/bundle-styles.mjs`, root `README.md`), `tests/integration/kanban-packaging.spec.ts` and the
  Playwright specs were not edited — the authorized prompt forbids them (shared integration deferred to the row's
  final integration step), while `IMPLEMENTER-PROMPT.md` S3 lists them. Consequence: `npx tsc --noEmit` still reports
  `src/scrum/Backlog.tsx(3,3)` and `src/scrum/SprintBoard.tsx(3,3)` missing `KanbanBoard`, and the scrum/packaging
  suites still reference the removed names until that integration lands.
- DECISION FLAGGED FOR REVIEW: `errorMessage` is shadowed by the truthy `error` prop because criterion 10 fixes the
  precedence `error || errorMessage || translate('component.kanban.error')`; copied as written and the test proves
  the `error` text plus `retryLabel` override — vs making `errorMessage` reachable when `error` is non-empty. Reason:
  reference parity.
- DECISION FLAGGED FOR REVIEW: `uid` is accepted on the card and column props for API parity but renders no id (the
  reference card/column templates never use it); the board uses `instanceId || uid || sanitized useId` for all
  template ids — vs emitting `data-uid`. Reason: byte-level reference markup.
- DECISION FLAGGED FOR REVIEW: `tests/unit/kanban-subpath-isolation.spec.ts` was updated to the 8-key surface but not
  executed: it probes the emitted `lib/` bundles, which are stale (old 14-name build) until `npm run build:prod`,
  and the prompt forbids heavy global gates. It stays green once the deferred build runs.

## Proofs (focused, run from the work repo)

Command:

```bash
NODE_ENV=test npx jest --watchman=false --runInBand \
  tests/unit/components/kanban-board.spec.tsx tests/unit/components/kanban-card.spec.tsx \
  tests/unit/components/kanban-column.spec.tsx tests/unit/components/kanban-board-utils.spec.ts \
  tests/unit/components/kanban-contract.spec.tsx tests/unit/components/kanban-theme-parity.spec.ts \
  tests/unit/kanban-dnd-rejections.spec.tsx
```

Result (verbatim tail):

```text
Test Suites: 7 passed, 7 total
Tests:       68 passed, 68 total
Snapshots:   0 total
Time:        2.362 s
```

Counts match the fixed names: board 26, card 12, column 10, utils 10, contract 6, parity 1, dnd 3.

Lint (scoped to `src/kanban` and all kanban unit specs): `ESLint: No issues found`.

Type-check (`npx tsc --noEmit -p tsconfig.json`): zero `src/kanban` errors. Remaining non-kanban errors:
`src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` (pre-existing R21 concurrent work, baseline) and
`src/scrum/Backlog.tsx:3` / `src/scrum/SprintBoard.tsx:3` (`KanbanBoard` removed; deferred caller integration above).

Not run (deferred by the prompt): `npm run lint` (full), `npm run test:all`, `npm run build:prod && npm run test:lib`,
`npm run test:circular`, the program gate, `npm run build-storybook`, isolation/packaging/scrum/Playwright suites and
the Storybook visual check.

## Documented symbols

- `src/kanban/types.ts`: `KanbanMoveRejectionReason`, `KanbanRetryHandler`, `KanbanFilter`.
- `src/kanban/interfaces.ts`: `KanbanColumnConfig`, `KanbanConfig`, `TaskMoveEvent`, `TaskReorderEvent`,
  `KanbanSelectionEvent`, `TaskMoveRejectedEvent`, `KanbanCardTemplateContext`,
  `KanbanColumnHeaderTemplateContext`, `KanbanEmptyTemplateContext`, `KanbanCardKeyboardEvent`,
  `KanbanColumnDropEvent`, `KanbanFieldMap`, `KanbanCardRenderer`, `KanbanColumnHeaderRenderer`,
  `KanbanEmptyRenderer`.
- `src/kanban/helpers.ts`: `kanbanConfigFromFields` (and internal `fieldToString`).
- `src/kanban/register-kanban.ts`: `registerKanbanComponents`.
- `src/kanban/components/kanban-board/theme.ts`: `IKanbanBoardTheme`, `kanbanBoardTheme`;
  `kanban-card/theme.ts`: `KanbanMoveAction`, `IKanbanCardTheme`, `kanbanCardTheme`;
  `kanban-column/theme.ts`: `IKanbanColumnTheme`, `kanbanColumnTheme`.
- `src/kanban/components/kanban-board/kanban-board.utils.ts`: `KanbanPreview`, `ResolvedMove`, `clamp`,
  `groupByStatus`, `applyFilter`, `applyPreview`, `resolveMoveIndices`, `kanbanColumnDroppableId`,
  `kanbanColumnIdFromDroppableId`, `kanbanCardDndId`.
- `src/kanban/components/kanban-board/kanban-dnd-context.ts`: `KanbanDndActiveContext`, `useKanbanDndActive`.
- `src/kanban/components/kanban-card/kanban-card-drag-context.ts`: `KanbanCardDragHandle`,
  `KanbanCardDragContext`, `useKanbanCardDrag`.
- `src/kanban/components/kanban-board/DecafKanbanBoard.tsx`: `DecafKanbanBoardProps`, `DecafKanbanBoard`.
- `src/kanban/components/kanban-card/DecafKanbanCard.tsx`: `KanbanCardActionEvent`, `DecafKanbanCardProps`,
  `DecafKanbanCard`.
- `src/kanban/components/kanban-column/DecafKanbanColumn.tsx`: `DecafKanbanColumnProps`, `DecafKanbanColumn` (and
  internal `PlainDropzone`, `DroppableDropzone`, `SortableItem`, `ColumnDropMonitor`).
- Specs: helpers and fixtures documented with module-level JSDoc.

## Tokens

- implementer: not available (the harness exposes no token report for this run)

STATUS: DONE
