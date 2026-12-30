# Baseline gates - R26 kanban

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: holds the uncommitted R13 `crud`, R14 `lists-and-tables` and R15 `routes-page-shell` planning/work and
  concurrent R19/R20/R21 delegate work. It is shared; this planning run wrote only inside
  `workdocs/ai/specs/features/kanban/` and altered nothing else.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent;
  `codegraph explore "KanbanBoard"` answered `no .codegraph/ index exists`). Mapping used the source tree and the
  for-angular reference checkout.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (read-only). The
  roadmap pin is `b618a724`; `git -C ../for-angular diff --stat b618a724..HEAD -- src/kanban/` printed no diff
  (`evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 2 at snapshot time, **not from kanban**: `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10): error TS2305: Module '"../../../code-editor/public-api.js"' has no exported member 'CodeEditor'` and `(121,26) TS7006`. The concurrent R21 code-editor implementer had already deleted `src/code-editor/components/code-editor/CodeEditor.tsx` and renamed the export in `src/code-editor/public-api.ts` while its W2 caller update in `src/agent` was still pending (mtimes 13:14 for the caller, 05:58 for the entry). Transient state of another delegate; no kanban file is named in the error. |
| Scoped lint (R26 area) | `npx eslint src/kanban tests/unit/kanban.spec.tsx tests/unit/kanban-dnd-rejections.spec.tsx tests/unit/kanban-utils.spec.ts tests/unit/kanban-css-parity.spec.ts tests/unit/kanban-subpath-isolation.spec.ts tests/integration/kanban-packaging.spec.ts tests/playwright/kanban-board.spec.ts tests/playwright/kanban-keyboard.spec.ts tests/playwright/kanban-a11y.spec.ts tests/playwright/kanban-helpers.ts demo/pages/KanbanPage.tsx src/scrum` | exit 0, `ESLint: No issues found` |
| Scoped Jest (kanban unit + integration) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/kanban.spec.tsx tests/unit/kanban-dnd-rejections.spec.tsx tests/unit/kanban-utils.spec.ts tests/unit/kanban-css-parity.spec.ts tests/unit/kanban-subpath-isolation.spec.ts tests/integration/kanban-packaging.spec.ts` | exit 0, `Test Suites: 6 passed, 6 total`, `Tests: 122 passed, 122 total`, 2.506 s |
| Scoped Jest (scrum consumers) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/scrum.spec.tsx tests/unit/scrum-subpath-isolation.spec.ts tests/unit/scrum-utils.spec.ts tests/integration/scrum-packaging.spec.ts` | exit 0, `Test Suites: 4 passed, 4 total`, `Tests: 61 passed, 61 total`, 2.093 s |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The full `npm run lint`, `npm run test:all`, `npm run test:circular` and the build-only gates (`npm run build:prod`,
`npm run test:lib`, `npm run build-storybook`, `npm run build:demo`) were not re-run by the planner: the working tree is
shared with concurrent delegates, and build commands write generated output outside the allowed planning folder. The
implementer runs every row gate (`plan.md` AC-LAST, `checks.md` last check).

Type-check note: the two errors above come from the in-flight R21 code-editor work on the shared tree, not from the
kanban area; the R26 implementer records a clean `npx tsc --noEmit -p tsconfig.json` once R21's caller update lands,
and reports it if the error is still present before touching the tree.

Existing behaviour the row touches (included in the scoped runs, all green):

- old entry and components: `src/kanban/KanbanBoard.tsx:87,990,1001` (`KanbanBoard`, `KanbanBoardComponent`,
  `RgxKanban`), `src/kanban/KanbanCard.tsx:45,107`, `src/kanban/KanbanColumn.tsx:51,83`,
  `src/kanban/kanban.types.ts` (`KanbanBoardProps:457`, contexts and events), `src/kanban/kanban.utils.ts:53-311`
  (`clamp`, `groupByStatus`, `applyFilter`, `applyPreview`, `resolveMoveIndices`, `kanbanColumnDroppableId`,
  `kanbanColumnIdFromDroppableId`, `kanbanCardDndId`), `src/kanban/public-api.ts:1-46`, `src/kanban/index.ts`,
  `src/kanban/kanban.css` (334 lines), `src/kanban/README.md`
- consumers the row updates under W2: `src/scrum/SprintBoard.tsx:3,205`, `src/scrum/Backlog.tsx:3,347`,
  `src/scrum/scrum.types.ts:1-8`, `demo/pages/KanbanPage.tsx:7,311`, `demo/main.tsx:13` (`kanban.css` import),
  `tests/unit/scrum.spec.tsx` (selectors `.dcf-kanban-column__title:282,304`, `.dcf-kanban__state--loading:472`,
  `.dcf-kanban__retry:496` and others), `tests/playwright/kanban-*.spec.ts` and `kanban-helpers.ts`
- existing kanban specs replaced or updated: `tests/unit/kanban.spec.tsx` (1148 lines, old board suite),
  `tests/unit/kanban-dnd-rejections.spec.tsx`, `tests/unit/kanban-utils.spec.ts`,
  `tests/unit/kanban-css-parity.spec.ts`, `tests/unit/kanban-subpath-isolation.spec.ts`,
  `tests/integration/kanban-packaging.spec.ts`
- reused library pieces (already shipped): `DecafCard` (`src/lib/components/card/DecafCard.tsx:142`), `DecafBadge`
  (`src/lib/components/badge/DecafBadge.tsx:98`), `DecafButton` (`src/lib/components/button/DecafButton.tsx:156`),
  `DecafIcon` (`src/lib/components/icon/DecafIcon.tsx:95`), `DecafEmptyState`
  (`src/lib/components/empty-state/DecafEmptyState.tsx:112`), `DecafSpinner`
  (`src/lib/components/spinner/DecafSpinner.tsx:71`), `useTranslate` (`src/lib/services/RgxContext.tsx:161`),
  `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`), `mergeTheme`/`ThemeOverride`
  (`src/lib/utils/helpers.ts:35,1005`), `ReactEngineKeys.DARK_PALETTE_CLASS`
  (`src/lib/engine/constants.ts:27`), `IRgxNode.emit` (`src/lib/engine/render-tree.ts:370`),
  `RgxRenderingEngine.registerComponent` (`src/lib/engine/RgxRenderingEngine.tsx:236`),
  `expectThemeOverrideRendered` (`src/lib/shared/theme-testing.ts:65`)
- shipped i18n catalogs already carry every `component.kanban.*` key in `src/lib/i18n/data/en.json:1497` and
  `src/lib/i18n/data/pt.json`, byte-equal in value to the for-angular catalog (`en` and `pt` compared key by key:
  both equal), so no catalog edit is needed
- dependencies: `@dnd-kit/core` `6.3.1` and `@dnd-kit/sortable` `10.0.0` are regular `dependencies` in `package.json`
  (lines 336-337) and installed in `node_modules/@dnd-kit`; no dependency change is required or allowed
- package surface today: `exports["./kanban"]` dual ESM+CJS (`package.json:90-100`),
  `exports["./kanban/styles.css"] -> ./lib/kanban/styles.css` (`package.json:150`),
  `scripts/bundle-styles.mjs:175-177` bundles `src/kanban/*.css`; `src/tailwind.lib.css:18` scans only
  `./lib/**/*.{ts,tsx}` (that is `src/lib`), so kanban theme utilities are not in the shipped `src/assets/core.css`
  today
