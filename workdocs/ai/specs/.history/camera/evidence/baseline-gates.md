# Baseline gates - R30 camera

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: 529 changed/untracked entries - the uncommitted R13 `crud`, R14 `lists-and-tables` and R15
  `routes-page-shell` work plus concurrent component rows (barcode, math, code-editor, calendar, kanban, scrum, gantt,
  and others) - preserved as-is, not committed and not altered by this planning run. R30 paths are clean/absent:
  `git status --short -- src/camera workdocs/ai/specs/features/camera tests/unit/camera-helpers.spec.ts
  tests/unit/components/camera.spec.tsx tests/unit/camera-theme-parity.spec.ts
  tests/integration/camera-packaging.spec.ts` shows only `workdocs/ai/specs/features/camera/` (this planning folder).
  The shared files this row will touch are already modified by concurrent rows and must be preserved:
  `package.json`, `src/tailwind.lib.css`, `src/assets/core.css`,
  `tests/integration/for-react-declaration-resolution.spec.ts` (all `M` in `git status`).
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent) in this
  checkout; mapping used the source tree and the for-angular reference checkout.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `9e0c2652bf089e262b806d5435fe25e9ba8ddbbd` (read-only). The
  roadmap pin is `b618a724`; `git diff --stat b618a724..HEAD -- src/camera` and `80bb2db4..HEAD -- src/camera` are
  empty; camera catalog keys are unchanged through HEAD (`evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | **exit 2 - baseline red from concurrent R28 gantt work in progress**, not from R30: `src/gantt/components/gantt/Gantt.tsx(50,3) TS2305` (`ganttLinkType`), `src/gantt/components/gantt/gantt-task-detail.model.ts(82,19) TS2352`, `src/gantt/public-api.ts(54,3) TS2305` (`GANTT_LINK_TYPES`), `src/gantt/public-api.ts(56,3) TS2305` (`ganttLinkType`); 4 errors in 3 files |
| Lint (scoped, affected existing area) | `npx eslint src/lib/i18n tests/unit/i18n` | exit 0, `ESLint: No issues found` |
| Scoped Jest (affected existing area) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/i18n` | exit 0, `PASS (25) FAIL (0)` (25 tests passed) |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Full `npm run lint`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run build-storybook` and
`npm run build:demo` were not run by the planner: concurrent delegates are writing the shared tree and the build
commands write generated output (`lib/`, `storybook-static/`, `dist-demo/`, refreshed `src/assets/core.css`) outside the
allowed planning folder. The implementer runs every row gate (`plan.md` AC18, `checks.md` C16-C18).

No existing camera behavior exists at the base commit (no `src/camera/`, no camera specs, no camera catalog keys, no
camera demo page). Existing behavior the row touches and that was included in the scoped baseline runs (all green):

- `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` (shared catalogs; currently no top-level `camera`
  namespace) and `src/lib/i18n/Loader.ts:12-13` (loads both catalogs)
- `tests/unit/i18n/loader.spec.ts` (25 cases, green; the row does not change it)
- `tests/integration/for-react-declaration-resolution.spec.ts:34` (`ENTRY_DECLARATIONS`), `:53` (`CORE_IMPORTS`), `:58`
  (`CORE_SYMBOLS`) - shared declaration guard, green at baseline for its current entries, to gain camera in the final
  shared commit
- `package.json` `exports` (currently no `./camera`, `./calendar` entry at line 80 as the dual-format template)
- `src/tailwind.lib.css:18-25` (`@source` list currently lib, calendar, kanban, scrum, code-editor, storyboard)
- `src/assets/core.css` (generated; already modified by concurrent rows)
- reused library surface: `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/utils/helpers.ts:1005` (`mergeTheme`), `:35` (`ThemeOverride`), `src/lib/engine/constants.ts:27`
  (`DARK_PALETTE_CLASS`), `src/lib/engine/RgxRenderingEngine.tsx:236`, `src/lib/engine/ComponentRegistry.ts:70`,
  `src/lib/shared/theme-testing.ts:65`, `src/lib/components/empty-state/DecafEmptyState.tsx:9` (`IonSpinner` from
  `@ionic/react`)

The type-check baseline is red because the concurrent R28 gantt delegate is mid-migration (`src/gantt/**` references
missing `ganttLinkType`/`GANTT_LINK_TYPES` symbols). R30 touches no file on that path. This is reported to the owner as a
flagged decision; the implementer re-runs `npx tsc --noEmit -p tsconfig.json` once the concurrent work lands and must not
repair the gantt files. No other gate is red before the change.
