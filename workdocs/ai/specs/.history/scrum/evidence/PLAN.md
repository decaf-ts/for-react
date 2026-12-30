# Planner trace - R27 scrum

## Classification and route

- Route: **spec** (`plan.md` + `checks.md`). R27 is a roadmap feature row touching more than 10 files: three component
  folders (component, theme, README, story each), entry interfaces/types/helpers/constants and registration, entry
  barrels, three new component specs, a theme-parity spec, a contract spec, the rewritten subpath/packaging specs, the
  rewritten scrum unit suite, Playwright selector updates, caller updates and W3 shared files. No completed spec exists
  for R27; no data migration.
- Playbook: **feature** (new/changed behaviour built from a named data shape, proven on the real surface).
- Scope from the owner authorization: three independent component rows run concurrently; builders (R18) and graph
  (AD-010) excluded; page features deferred (R33 owns the demo rebuild; only the W2 import/component-name/`readonly`
  prop/selector/style-import migration is in scope). No implementation, commit, push, install, worktree, subagent or
  secret in this run; only `workdocs/ai/specs/features/scrum/` was written.

## Dependency check (roadmap says R27 depends on R26, which is in flight)

- The roadmap lists R27 after R26 (`kanban`); the owner asks that the dependency "be satisfied by the in-flight R26
  implementation before scrum implementation" and that R27 "avoid touching concurrent kanban files".
- R26's approved contract (`workdocs/ai/specs/features/kanban/plan.md`) defines the surface R27 consumes:
  `DecafKanbanBoard` and `DecafKanbanBoardProps<T>` (`items`, `config`, `selectedId`, `readOnly`, `disabled`,
  `loading`, `error`, `filter`, `label`, message props, `showDragHandles`, `instanceId`, `className`, `uid`, `locale`,
  `refreshing`, `enableDarkMode`, `theme`, `node`, `renderCard`, `onTaskMoved`, `onTaskReordered`, `onTaskSelected`,
  `onTaskEditRequested`, `onSelectionCleared`, `onTaskMoveRejected`, `onRetryRequested`), the types `KanbanConfig<T>`,
  `KanbanSelectionEvent<T>`, `TaskMoveEvent<T>`, `TaskReorderEvent<T>`, `TaskMoveRejectedEvent<T>`,
  `KanbanCardRenderer<T>`, `KanbanMoveRejectionReason` and the 8-name public surface.
- Current shared tree: `src/kanban/public-api.ts` already exposes that contract in the uncommitted R26 worktree, but
  R26's W2 caller update to `src/scrum` has not landed, so old `src/scrum/Backlog.tsx`/`SprintBoard.tsx` import the
  deleted `KanbanBoard` and `tests/unit/scrum.spec.tsx` fails 36 of 61 cases (`evidence/baseline-gates.md`).
- R27 lane boundaries:
  - R27 owns `src/scrum/**`, the scrum specs (`tests/unit/scrum*`, `tests/unit/components/*scrum*`,
    `tests/integration/scrum-packaging.spec.ts`, `tests/playwright/scrum-*`), its README sections and the scrum
    stylesheet/export edits.
  - R27 never edits `src/kanban/**`, the kanban specs, `tests/playwright/kanban-*` or `demo/pages/KanbanPage.tsx`.
  - R26's plan applies only a minimal W2 update to `src/scrum/SprintBoard.tsx`, `src/scrum/Backlog.tsx` and
    `tests/unit/scrum.spec.tsx`; R27 replaces those files entirely, so R27's implementation starts after R26's kanban
    commits land on the branch, eliminating the overlap.
  - Shared W3 files (`src/tailwind.lib.css`, `src/assets/core.css`, `package.json`, `scripts/bundle-styles.mjs`,
    `README.md`) are edited by both rows only in their final shared commit on top of the branch tip; R27's shared
    commit follows R26's and re-applies its small diff (one `@source` line, one regenerated CSS, one export removal,
    one bundle block removal, the Scrum section), never reverting R26's lines.
- Flagged for review: planning R27 against the approved R26 contract and starting the R27 build only after R26's
  kanban implementation lands vs starting R27 immediately on the old `KanbanBoard` - the old name no longer exists on
  the shared tree and the owner asked for the in-flight R26 implementation to satisfy the dependency first.

## Angular-exclusive library assessment

The reference scrum components import: `@angular/core` (`Component`, `input`, `model`, `output`, `computed`, `effect`,
`signal`, `untracked`, `ElementRef`, `inject`, `contentChild`, `DestroyRef`, `ChangeDetectionStrategy`),
`@angular/core/rxjs-interop` (`takeUntilDestroyed`), `@angular/common`, `rxjs` (`of`, `Subject`), `@ngx-translate/core`
(`TranslateService`), `@decaf-ts/for-angular` (`AngularEngineKeys`, `DcfCardComponent`, `DcfSelectComponent`,
`DcfTranslatePipe`, `Dynamic`, `generateRandomValue`, `NgxMediaService`, `IDecafComponent`),
`@decaf-ts/for-angular/kanban` (`DcfKanbanBoardComponent`, `DcfKanbanCardDirective`, kanban event/config types),
`@decaf-ts/ui-decorators` (`UIFunctionLike`).

| Reference dependency | Angular-exclusive? | for-react equivalent | Excluded? |
| --- | --- | --- | --- |
| `@angular/core`, `@angular/common`, `@angular/core/rxjs-interop`, `rxjs` | yes - framework runtime | React 19 function components, hooks, `useId`, `useTranslate`, `useRgxBase` (POLICY E4-E13, C9) | no |
| `@ngx-translate/core` `TranslateService`/`onLangChange` | yes - Angular i18n service | `useTranslate()` / `RgxTranslateService` subscription via `useSyncExternalStore` (R02), catalogs copied whole | no |
| `@decaf-ts/for-angular` pieces (`NgxMediaService`, `DcfTranslatePipe`, `generateRandomValue`, `AngularEngineKeys`, `IDecafComponent`) | yes - Angular library | `useRgxBase` (media + translate), `useTranslate`, React `useId`, `ReactEngineKeys.DARK_PALETTE_CLASS`, `mergeTheme` (R02/R05/R01, shipped) | no |
| `DcfSelectComponent` (`ngx-decaf-select`) | yes - Angular component; the reference template uses `ngx-decaf-select` in the selector and backlog | `DecafSelect` (R11, `src/lib/components/form-elements/select/DecafSelect.tsx`), controlled combobox, shipped | no |
| `DcfKanbanBoardComponent`, `DcfKanbanCardDirective` (`@decaf-ts/for-angular/kanban`) | yes - Angular component/directive | `DecafKanbanBoard` + `renderCard` render prop from the R26 `/kanban` entry (POLICY E11, P2; the reference kanban's `@angular/cdk/drag-drop` is already mapped to `@dnd-kit` by POLICY P2) | no |
| `@decaf-ts/ui-decorators` `UIFunctionLike` | no - framework-neutral types package (already a for-react dependency) | only engine handler types; replaced by `IRgxNode` (`node`) per E4 | no |

No required library lacks a framework-neutral or already-decided equivalent: **no component is excluded**. No
dependency is added, upgraded or removed. The only framework-specific vendor in the composed chain is the kanban
`@angular/cdk/drag-drop` -> `@dnd-kit` mapping, already decided by POLICY P2 and already owned by R26.

## Trace: what exists today

See `evidence/reference-delta.md` "for-react current state". Short form: the entry has three old controlled components
(`Backlog`, `SprintBoard`, `SprintSelector` + `*Component` aliases) that render raw native `<select>` elements, use
hardcoded English defaults, style through a 115-line `scrum.css`, import the removed `KanbanBoard` (broken on the
shared tree while R26 is in flight), export an 8-key surface with no themes or registration, and are consumed by the
demo page and three Jest specs plus two Playwright specs.

## Data shape named first

- Sprint descriptor: `ScrumSprint { id: string; title: string; description?: string }`.
- Task accessors: `ScrumConfig<T> extends KanbanConfig<T> { sprint: (item: T) => string | null | undefined }`;
  normalization `scrumSprintIdOf(config, item)` maps only `null`/`undefined`/`''` to `null`, otherwise
  `String(value)`; backlog = `null`, sprint board = `sprintId`.
- Events: `SprintSelectionEvent { sprintId: string | null }`; `BacklogReorderEvent<T> { task, previousIndex,
  currentIndex }`; `BacklogReorderRejectedEvent<T>` (+ `reason: KanbanMoveRejectionReason`);
  `SprintAssignmentRequestedEvent<T> { task, sprintId, previousSprintId }`;
  `SprintAssignmentRejectedEvent<T>` (+ `reason: ScrumAssignmentRejectionReason`);
  `SprintBoardMoveEvent<T>` / `SprintBoardReorderEvent<T>` / `SprintBoardSelectionEvent<T>` /
  `SprintBoardMoveRejectedEvent<T>` extend the kanban payloads with `sprintId`.
- Assignment rejection ladder (ordered): `disabled`, `readonly`, `loading`, `error`, `unchanged` (empty or equals the
  task's current sprint), `unknown-sprint` (requested id not in `sprints`).
- Backlog single-column config: `{ id, title, status: () => SCRUM_BACKLOG_COLUMN_ID, columns: [{ id:
  SCRUM_BACKLOG_COLUMN_ID, title: columnTitle || translate('component.scrum.backlog.column_title') }] }`;
  `canAssign = !disabled && !readonly && !loading && !error && sprints.length > 0`.
- Component contracts: `DecafSprintSelector` (controlled `DecafSelect` + polite status), `DecafScrumSprintBoard`
  (composes `DecafKanbanBoard` scoped to `sprintId`, stamps `sprintId` on five task events), `DecafScrumBacklog`
  (composes `DecafKanbanBoard` single column, wraps cards through `renderCard` with the assignment `DecafSelect`),
  plus `registerScrumComponents()` and the 9-name public surface.
