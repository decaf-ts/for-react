# Planner trace - R26 kanban

## Classification and route

- Route: **spec** (`plan.md` + `checks.md`). R26 is a roadmap feature row touching more than 10 files: three component
  folders (component, theme, README, story each), entry interfaces/types/helpers, entry barrels and registration, the
  board utils, three new component specs, a theme-parity spec, a contract spec, four rewritten kanban specs, one
  integration spec, caller updates and W3 shared files. No completed spec exists for R26; no data migration.
- Playbook: **feature** (new/changed behaviour built from a named data shape, proven on the real surface).
- Scope from the owner authorization: three independent component rows run concurrently; builders (R18) and graph
  (AD-010) excluded; page features deferred (R33 owns the demo rebuild; only the W2 import/call migration of the
  existing demo page and its style import is in scope). No implementation, commit, push, install, worktree, subagent
  or secret in this run; only `workdocs/ai/specs/features/kanban/` was written.

## Dependency check (roadmap says R26 depends on R16)

- The roadmap lists R26 after R16 (`lib-close`). The owner authorizes component rows to run concurrently "without
  waiting for R15/R16 when no logical dependency exists".
- R26 has no logical dependency on R16: it touches only `src/kanban/**`, its specs, the scrum/demo callers the W2 rule
  names, and the W3 shared style/export files in its final commit.
  - every composed library piece already exists at the base commit: `DecafCard`, `DecafBadge`, `DecafButton`,
    `DecafIcon`, `DecafEmptyState`, `DecafSpinner` (R06/R07), `useTranslate`/`useRgxBase` (R02), `mergeTheme` (R05),
    `ReactEngineKeys.DARK_PALETTE_CLASS` (R01), `RgxRenderingEngine.registerComponent` (R01) and
    `expectThemeOverrideRendered` (R05)
  - both i18n catalogs already carry every `component.kanban.*` key with values equal to the for-angular catalog
    (verified key by key for `en` and `pt`)
  - `@dnd-kit/core` `6.3.1` and `@dnd-kit/sortable` `10.0.0` are installed regular dependencies; `exports["./kanban"]`
    already maps the dual ESM+CJS entry; `scripts/bundle-styles.mjs` already lists kanban
  - R26 touches no R16-owned file (`src/lib/**` barrels, `register-defaults.ts`, `public-apis.ts`, `surface.spec.ts`,
    `rendering.spec.tsx`, legacy `Rgx*Directive` classes, `DynamicModule`)
- Flagged for review: planning/building R26 without waiting for R16 vs waiting for R16 - no logical dependency exists.

## Angular-exclusive library assessment

The reference kanban components import: `@angular/core`, `@angular/common` (`CommonModule`,
`isPlatformBrowser`), `@angular/cdk/drag-drop` (`CdkDropListGroup`, `CdkDropList`, `CdkDrag`, `CdkDragHandle`,
`CdkDragDrop`), `@ngx-translate/core`, `@decaf-ts/for-angular` (engine keys, translate pipe, `DcfButtonComponent`,
`DcfCardComponent`, `DcfEmptyStateComponent`, `DcfSpinnerComponent`, `Dynamic`, `generateRandomValue`,
`NgxMediaService`, `IDecafComponent`), `@decaf-ts/ui-decorators` (`UIFunctionLike`).

| Reference dependency | Angular-exclusive? | for-react equivalent | Excluded? |
| --- | --- | --- | --- |
| `@angular/cdk/drag-drop` | yes - Angular directive/CDK package with no framework-neutral core release | `@dnd-kit/core` `6.3.1` + `@dnd-kit/sortable` `10.0.0`, already the POLICY P2 mapping for `@angular/cdk/drag-drop`, already installed and already the current kanban implementation | no |
| `@angular/core`, `@angular/common` | yes - framework runtime | React 19 function components + `useSortable`/`useDroppable`/`DndContext` | no |
| `@ngx-translate/core` | yes - Angular i18n service | `useTranslate()` + `RgxTranslateService` (R02), catalogs copied whole | no |
| `@decaf-ts/for-angular` pieces | yes - Angular library | `DecafCard`, `DecafBadge`, `DecafButton`, `DecafIcon`, `DecafEmptyState`, `DecafSpinner`, `useRgxBase`, `ReactEngineKeys`, `RgxRenderingEngine` (already shipped) | no |
| `@decaf-ts/ui-decorators` `UIFunctionLike` | no - framework-neutral types package (already a for-react dependency) | kept for `handlers`/`events` parity if accepted; otherwise unused | no |

No required library lacks a framework-neutral or already-decided equivalent: **no component is excluded**. The only
substitution is `@dnd-kit` for `@angular/cdk/drag-drop`, which POLICY P2 already decided for this repository and which
the current kanban already uses. No dependency is added, upgraded or removed.

## Trace: what exists today

See `evidence/reference-delta.md` "for-react current state". Short form: the entry already has a working controlled
board with dnd-kit drag, the keyboard state machine and the helper functions, under the old names (`KanbanBoard`,
`KanbanCard`, `KanbanColumn` + aliases), old BEM markup and a 334-line `kanban.css`, hardcoded English copy and
announcements, no reference theme files/stories/folder READMEs, no registration, a 14-key public surface that leaks
internal helpers, and consumers (`src/scrum`, `demo`, tests) bound to those names and classes.

## Data shape named first

- Board configuration: `KanbanConfig<T> { id, title, status, columns: readonly KanbanColumnConfig[], swimlane? }`,
  `KanbanColumnConfig { id, title, wipLimit? }`, `KanbanFilter<T>`, `KanbanRetryHandler`.
- Events: `TaskMoveEvent<T> { task, fromColumn, toColumn, previousIndex, currentIndex }`,
  `TaskReorderEvent<T> { task, column, previousIndex, currentIndex }`,
  `KanbanSelectionEvent<T> { task, column }`,
  `TaskMoveRejectedEvent<T> { task, fromColumn, toColumn, previousIndex, currentIndex, reason, wipLimit? }`,
  with `KanbanMoveRejectionReason = 'cancelled' | 'disabled' | 'invalid-index' | 'readonly' | 'unchanged' |
  'unknown-column' | 'wip-limit'`.
- Template contexts: `KanbanCardTemplateContext<T> { $implicit, task, column, index, selected, readOnly }`,
  `KanbanColumnHeaderTemplateContext { $implicit, column, count, wipLimit?, readOnly }`,
  `KanbanEmptyTemplateContext { $implicit, column, count, board }`; internal `KanbanCardKeyboardEvent<T>` and
  `KanbanColumnDropEvent<T>`.
- Move state machine: `groupByStatus` -> `applyFilter` -> `applyPreview` (keyboard preview) -> visible columns;
  drop-list ids `${instanceId}-${columnId}-drop` parsed back to column ids; `resolveMoveIndices` maps visible indices
  to full unfiltered column indices; rejection reasons are checked in the reference order
  (`unknown-column`, `disabled`/`readonly`, WIP limit, `invalid-index`, `unchanged`) before commit emits
  `taskReorderedEvent` (same column) or `taskMovedEvent` (cross column).
- Announcement/aria strings come from the shipped `component.kanban.*` catalog keys with parameters
  `taskTitle`, `columnTitle`, `position`, `count`, `limit`, `selected`.

## Ownership

Component-only files owned by R26:

| Path | Action |
| --- | --- |
| `src/kanban/types.ts` | create: `KanbanMoveRejectionReason`, `KanbanRetryHandler`, `KanbanFilter` (reference shape) |
| `src/kanban/interfaces.ts` | create: the eleven reference interfaces/types + prop and renderer types |
| `src/kanban/helpers.ts` | create: `kanbanConfigFromFields` |
| `src/kanban/components/kanban-board/DecafKanbanBoard.tsx` | create: board function component, keyboard state machine, dnd-kit DndContext, translations, node emits |
| `src/kanban/components/kanban-board/kanban-board.utils.ts` | create: reference move helpers (internal, not exported by the entry) |
| `src/kanban/components/kanban-board/theme.ts` | create: `IKanbanBoardTheme`, `kanbanBoardTheme` (byte-equal reference) |
| `src/kanban/components/kanban-board/README.md` | create: component README adapted from reference |
| `src/kanban/components/kanban-board/DecafKanbanBoard.stories.tsx` | create: CSF3 stories |
| `src/kanban/components/kanban-card/DecafKanbanCard.tsx` | create: card function component |
| `src/kanban/components/kanban-card/theme.ts` | create: `KanbanMoveAction`, `IKanbanCardTheme`, `kanbanCardTheme` |
| `src/kanban/components/kanban-card/README.md` | create |
| `src/kanban/components/kanban-card/DecafKanbanCard.stories.tsx` | create |
| `src/kanban/components/kanban-column/DecafKanbanColumn.tsx` | create: column function component |
| `src/kanban/components/kanban-column/theme.ts` | create: `IKanbanColumnTheme`, `kanbanColumnTheme` |
| `src/kanban/components/kanban-column/README.md` | create |
| `src/kanban/components/kanban-column/DecafKanbanColumn.stories.tsx` | create |
| `src/kanban/register-kanban.ts` | create: idempotent `registerKanbanComponents()` registering the three `ngx-decaf-*` tags as `display` |
| `src/kanban/public-api.ts` | update: 8 runtime exports + types, no old aliases, no internal helpers |
| `src/kanban/index.ts` | update: namespace doc + `export * from "./public-api.js"` (no side effect) |
| `src/kanban/README.md` | update: entry guide, React usage, API, a11y, no `styles.css` |
| `src/kanban/KanbanBoard.tsx`, `KanbanCard.tsx`, `KanbanColumn.tsx`, `kanban.types.ts`, `kanban.utils.ts`, `kanban.css` | delete |
| `tests/unit/components/kanban-board.spec.tsx` | create |
| `tests/unit/components/kanban-card.spec.tsx` | create |
| `tests/unit/components/kanban-column.spec.tsx` | create |
| `tests/unit/components/kanban-board-utils.spec.ts` | create |
| `tests/unit/components/kanban-contract.spec.tsx` | create |
| `tests/unit/components/kanban-theme-parity.spec.ts` | create |
| `tests/unit/kanban-dnd-rejections.spec.tsx` | update: dnd-kit drop-end rejection mapping against the new board |
| `tests/unit/kanban-subpath-isolation.spec.ts` | update: 8-key surface, new names, old names absent, no `styles.css` |
| `tests/unit/kanban.spec.tsx`, `tests/unit/kanban-utils.spec.ts`, `tests/unit/kanban-css-parity.spec.ts` | delete (replaced by the component specs) |
| `tests/integration/kanban-packaging.spec.ts` | update: 8 exports, `./kanban/styles.css` export removed, no stylesheet assertions |
| `tests/unit/scrum.spec.tsx` | update: selectors follow the new kanban DOM (W2, R27-owned test) |
| `tests/playwright/kanban-{board,keyboard,a11y}.spec.ts`, `tests/playwright/kanban-helpers.ts` | update: selectors follow the new kanban DOM (W2) |

Caller updates required by W2 (minimal import/call only):

| Path | Action |
| --- | --- |
| `src/scrum/SprintBoard.tsx` | import/render `DecafKanbanBoard` in place of `KanbanBoard` |
| `src/scrum/Backlog.tsx` | import/render `DecafKanbanBoard` in place of `KanbanBoard` |
| `demo/pages/KanbanPage.tsx` | import/render `DecafKanbanBoard` in place of `KanbanBoard` |
| `demo/main.tsx` | remove the deleted `../src/kanban/kanban.css` import |
| `src/scrum/README.md` | remove the `@decaf-ts/for-react/kanban/styles.css` import line (removed export) |

Shared files in the final commit only (W3; flagged in `REPORT.md`):

| Path | Action |
| --- | --- |
| `src/tailwind.lib.css` | add `@source "./kanban/**/*.{ts,tsx}";` so the shipped `styles.css` carries the kanban theme utilities |
| `src/assets/core.css` | regenerate through `npm run build:lib-css` |
| `package.json` | remove the `"./kanban/styles.css": "./lib/kanban/styles.css"` export (no dependency change) |
| `scripts/bundle-styles.mjs` | remove the kanban bundle block (`src/kanban` -> `lib/kanban/styles.css`) |
| `README.md` | remove the two `@decaf-ts/for-react/kanban/styles.css` import lines (W3 docs) |

No dependency edit, no i18n catalog edit, no `register-defaults.ts`/`surface.spec.ts` edit.

## Slices

- **S1 - entry data shape, helpers, themes and registration (C1-C6):** `types.ts`, `interfaces.ts`, `helpers.ts`,
  the three `theme.ts` files, `register-kanban.ts`, `public-api.ts`, `index.ts`, the three READMEs and stories, the
  parity spec and the helper spec.
- **S2 - components (C7-C14):** `DecafKanbanCard`, `DecafKanbanColumn`, `DecafKanbanBoard` (keyboard state machine,
  dnd-kit mapping, i18n/aria, theme override, dark palette, node emits) and their three component specs plus the
  dnd-rejection spec and the contract spec.
- **S3 - callers, shared style/export files, replacement of the legacy specs and row gates (C15-C18):** scrum and demo
  callers, scrum test selectors, Playwright selectors, delete the old kanban specs and CSS, update subpath-isolation
  and packaging specs, the final W3 shared commit (`src/tailwind.lib.css`, `src/assets/core.css`, `package.json`,
  `scripts/bundle-styles.mjs`, `README.md`), every row gate and the Storybook visual check record.

## Baseline and reference

- Baseline gates recorded in `evidence/baseline-gates.md`: scoped eslint exit 0, kanban Jest 6 suites / 122 tests
  passed, scrum Jest 4 suites / 61 tests passed, program gate exit 0; `npx tsc` is red only from the concurrent R21
  code-editor caller still pending (no kanban file named).
- Reference: for-angular `80bb2db4`; `src/kanban/` unchanged from `b618a724` (`evidence/reference-delta.md`).
- Base commit `d42839210fd30e6b0f590e90489b445699e421cd`; R13-R15 and concurrent R19-R21 work preserved.

## Theme parity note

`kanbanBoardTheme`, `kanbanCardTheme` and `kanbanColumnTheme` values are copied byte for byte from for-angular
`src/kanban/components/{kanban-board,kanban-card,kanban-column}/theme.ts` at `80bb2db4`; the parity spec reads the
reference through `git -C ../for-angular show 80bb2db4:<path>` (transpiled like `tests/unit/components/
lists-theme-parity.spec.ts`) and deep-equals all three constants.
