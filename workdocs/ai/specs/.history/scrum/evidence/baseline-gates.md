# Baseline gates - R27 scrum

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: shared and dirty. It holds the uncommitted R13 `crud`, R14 `lists-and-tables` and R15
  `routes-page-shell` planning/work, the in-flight R26 `kanban` rewrite (`src/kanban/**` deleted/added files,
  uncommitted), and concurrent R19/R20/R21 delegate work. This planning run wrote only inside
  `workdocs/ai/specs/features/scrum/` and altered nothing else.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one command at a time, no heavy
  global build/test gate.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent). Mapping used
  the source tree and the for-angular reference checkout.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `ea1b604e2948e670fa1f98e0e49c26b4a3ef6fe0` (read-only). The
  roadmap pin is `b618a724`; `git -C ../for-angular diff --stat b618a724..HEAD -- src/scrum/` and `... -- src/kanban/`
  printed no diff (`evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Scoped lint (R27 area) | `npx eslint src/scrum tests/unit/scrum.spec.tsx tests/unit/scrum-subpath-isolation.spec.ts tests/unit/scrum-utils.spec.ts tests/integration/scrum-packaging.spec.ts tests/playwright/scrum-board.spec.ts tests/playwright/scrum-a11y.spec.ts tests/playwright/scrum-helpers.ts demo/pages/ScrumPage.tsx` | exit 0, `ESLint: No issues found` |
| Scoped Jest (scrum unit + integration) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/scrum.spec.tsx tests/unit/scrum-subpath-isolation.spec.ts tests/unit/scrum-utils.spec.ts tests/integration/scrum-packaging.spec.ts` | exit 1: 4 suites, `Tests: 36 failed, 25 passed, 61 total` (2.544 s). `scrum.spec.tsx` fails 36 cases with `Element type is invalid: expected a string ... but got: undefined` because the in-flight R26 rewrite deleted `src/kanban/KanbanBoard.tsx` and trimmed `src/kanban/public-api.ts` while the old `src/scrum/Backlog.tsx` and `SprintBoard.tsx` still import `KanbanBoard`; R26's W2 caller update is not committed yet. `scrum-utils.spec.ts` (6), `scrum-subpath-isolation.spec.ts` (6) and `scrum-packaging.spec.ts` (4, against the stale `lib/` build) pass. |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 2, **not from scrum**: `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10) TS2305` and `(121,26) TS7006` (in-flight R21 code-editor caller update), and a block of `src/kanban/components/kanban-board/DecafKanbanBoard.stories.tsx(...) TS2322` errors from the in-flight R26 kanban story typing. No `src/scrum` file is named. |

The full `npm run lint`, `npm run test:all`, `npm run test:circular` and the build-only gates (`npm run build:prod`,
`npm run test:lib`, `npm run build-storybook`, `npm run build:demo`) were not re-run by the planner: the working tree
is shared with concurrent delegates, the task forbids heavy global gates, and build commands write generated output
outside the allowed planning folder. The implementer runs every row gate (`plan.md` AC23, `checks.md` C23) after the
R26 kanban implementation has landed.

Baseline interpretation for R27:

- The committed base `d428392` is green for scrum (R26's report recorded `Tests: 61 passed` for the same four suites).
- The red `scrum.spec.tsx` on the current shared tree is the expected consequence of the in-flight R26 deletion of
  `KanbanBoard`; it is not an R27 defect. It confirms the roadmap dependency R26 -> R27 and the owner instruction that
  the dependency be satisfied by the in-flight R26 implementation before the scrum implementation starts.
- The old `src/scrum` files, their tests and the demo page pin the old `KanbanBoard` import and must be replaced by
  R27 anyway; until R26's W2 caller update commits, the branch carries that transient breakage from R26's slice.

Existing behaviour the row touches (included in the scoped runs):

- old entry and components: `src/scrum/Backlog.tsx` (`BacklogProps:99`, `Backlog:156`, `BacklogComponent:389`),
  `src/scrum/SprintBoard.tsx` (`SprintBoardProps:80`, `SprintBoard:127`, `SprintBoardComponent:243`),
  `src/scrum/SprintSelector.tsx` (`SprintSelectorProps:35`, `SprintSelector:58`, `SprintSelectorComponent:145`),
  `src/scrum/scrum.types.ts:1-268` (`SCRUM_BACKLOG_COLUMN_ID:22`, interfaces, `scrumSprintIdOf:260`),
  `src/scrum/public-api.ts:1-30`, `src/scrum/index.ts:1-19`, `src/scrum/scrum.css` (115 lines), `src/scrum/README.md`
- callers the row updates under W2: `demo/pages/ScrumPage.tsx:1-25` (imports, `Backlog`, `SprintBoard`,
  `SprintSelector`, `readOnly`), `demo/main.tsx:13` (`scrum.css` import), `tests/playwright/scrum-helpers.ts:1-123`,
  `tests/playwright/scrum-board.spec.ts` (14 cases), `tests/playwright/scrum-a11y.spec.ts` (5 cases), `README.md:390-445`
- existing scrum specs replaced or updated: `tests/unit/scrum.spec.tsx` (44 cases, old components),
  `tests/unit/scrum-utils.spec.ts` (6 cases, kept), `tests/unit/scrum-subpath-isolation.spec.ts` (6 cases, 8-key
  surface), `tests/integration/scrum-packaging.spec.ts` (4 cases, 8 exports + `./scrum/styles.css`)
- reused library pieces (already shipped): `DecafSelect` (`src/lib/components/form-elements/select/DecafSelect.tsx:57`
  props, `:123` component; `controlled`, `options`, `name`, `for`, `label`, `placeholder`, `disabled`,
  `ariaDescribedBy`, `className`, `translatable`, `onChange`, `onValueChange`, `ref` handle `setValue`),
  `selectTheme` (`src/lib/components/form-elements/select/theme.ts:96`), `useTranslate`
  (`src/lib/services/RgxContext.tsx:161`), `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`),
  `mergeTheme`/`ThemeOverride` (`src/lib/utils/helpers.ts:35,1005`), `ReactEngineKeys.DARK_PALETTE_CLASS`
  (`src/lib/engine/constants.ts:27`), `IRgxNode.emit` (`src/lib/engine/render-tree.ts:370`),
  `RgxRenderingEngine.registerComponent` (`src/lib/engine/RgxRenderingEngine.tsx:236`),
  `expectThemeOverrideRendered` (`src/lib/shared/theme-testing.ts:65`)
- composed R26 contract (in-flight, read-only for R27): `src/kanban/public-api.ts` with the R26 approved 8 runtime
  names `DecafKanbanBoard`, `kanbanBoardTheme`, `DecafKanbanCard`, `kanbanCardTheme`, `DecafKanbanColumn`,
  `kanbanColumnTheme`, `kanbanConfigFromFields`, `registerKanbanComponents`; `DecafKanbanBoardProps<T>`
  (`src/kanban/components/kanban-board/DecafKanbanBoard.tsx:96`, `renderCard` at `:144`), `KanbanConfig<T>` /
  `KanbanSelectionEvent<T>` / `TaskMoveEvent<T>` / `TaskReorderEvent<T>` / `TaskMoveRejectedEvent<T>` /
  `KanbanCardRenderer<T>` (`src/kanban/interfaces.ts`), `KanbanMoveRejectionReason` (`src/kanban/types.ts`),
  the three kanban `theme.ts` files (byte-equal reference utilities)
- shipped i18n catalogs already carry every `component.scrum.*` key in `src/lib/i18n/data/en.json:733` and
  `src/lib/i18n/data/pt.json:733`, byte-equal in value to the for-angular catalog (key-by-key comparison), so no
  catalog edit is needed
- dependencies: no new dependency required; `@dnd-kit/core` `6.3.1` and `@dnd-kit/sortable` `10.0.0` stay regular
  dependencies loaded through `./kanban`; the reference select maps to the shipped R11 `DecafSelect`
- package surface today: `exports["./scrum"]` dual ESM+CJS (`package.json:101-111`),
  `exports["./scrum/styles.css"] -> ./lib/scrum/styles.css` (`package.json:151`),
  `scripts/bundle-styles.mjs:180-184` bundles `src/scrum/*.css`; `src/tailwind.lib.css` scans only
  `./lib/**/*.{ts,tsx}`
- stale-but-harmless: `tests/unit/styling/styles-bundle.spec.ts:21-22` still lists `kanban`/`scrum` in its fixture
  `ENTRIES` (only creates directories; no assertion depends on them) - left untouched by R27
