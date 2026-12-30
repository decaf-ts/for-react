# Baseline gates - R31 scanner

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: 552 changed/untracked entries - the uncommitted R13 `crud`, R14 `lists-and-tables` and R15
  `routes-page-shell` work plus concurrent component rows (barcode, math, code-editor, calendar, kanban, scrum, gantt,
  camera, and others) - preserved as-is, not committed and not altered by this planning run. R31 paths are clean/absent:
  `git status --short -- src/scanner workdocs/ai/specs/features/scanner tests/unit/scanner* tests/integration/scanner*`
  shows only `workdocs/ai/specs/features/scanner/` (this planning folder). The shared files this row will touch are
  already modified by concurrent rows and must be preserved: `package.json`, `src/tailwind.lib.css`,
  `src/assets/core.css`, `tests/integration/for-react-declaration-resolution.spec.ts` and
  `src/lib/i18n/data/{en,pt}.json` (all `M` in `git status`).
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent) in this
  checkout; mapping used the source tree and the for-angular reference checkout.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `74f36f562e7ed76230725ea867f045b682b91eb7` (read-only). The
  roadmap pin is `b618a724`; `git diff --stat b618a724..HEAD -- src/scanner` is empty and the scanner catalog keys are
  identical at `b618a724`, `74f36f56` and HEAD (`evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | **exit 2 - baseline red from concurrent R28 gantt work in progress**, not from R31: `src/gantt/components/gantt/DecafGantt.tsx(1184,62) TS2339`, `(1198,66) TS2339`, `(1230,12) TS2352`, `(1233,14) TS2352`, `src/gantt/components/gantt/gantt-task-detail.model.ts(82,19) TS2352`, `src/gantt/register-gantt.ts(26,59) TS2345`; 6 errors in 3 files |
| Lint (scoped, affected existing area) | `npx eslint src/lib/i18n tests/unit/i18n` | exit 0, `ESLint: No issues found` |
| Scoped Jest (affected existing area) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/i18n` | exit 0, `PASS (25) FAIL (0)` (25 tests passed in 3 suites) |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Full `npm run lint`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run build-storybook` and
`npm run build:demo` were not run by the planner: concurrent delegates are writing the shared tree and the build
commands write generated output (`lib/`, `storybook-static/`, `dist-demo/`, refreshed `src/assets/core.css`) outside the
allowed planning folder. The implementer runs every row gate (`plan.md` AC18, `checks.md` C18).

No existing scanner behavior exists at the base commit (no `src/scanner/`, no scanner specs, no scanner catalog keys, no
scanner demo page, no `@zxing` package installed or declared). Existing behavior the row touches and that was included
in the scoped baseline runs (all green):

- `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` (shared catalogs; currently no top-level `scanner`
  namespace; the concurrent camera row adds only `camera`) and `src/lib/i18n/Loader.ts:12-13` (imports both catalogs)
- `tests/unit/i18n/loader.spec.ts` and the other i18n specs (25 cases, green; the row does not change them)
- `tests/integration/for-react-declaration-resolution.spec.ts:34` (`ENTRY_DECLARATIONS`), `:53` (`CORE_IMPORTS`), `:58`
  (`CORE_SYMBOLS`) - shared declaration guard, green at baseline for its current entries, to gain scanner in the final
  shared commit
- `package.json` `exports` (currently no `./scanner`; `./calendar` at `:80` is the dual-format template; no `@zxing`
  peer or dependency)
- `src/tailwind.lib.css:18-31` (`@source` list currently lib, calendar, kanban, scrum, code-editor, storyboard)
- `src/assets/core.css` (generated; already modified by concurrent rows)
- reused library surface: `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:161` (`useTranslate`),
  `src/lib/utils/helpers.ts:1005` (`mergeTheme`), `:35` (`ThemeOverride`),
  `src/lib/engine/constants.ts:27` (`DARK_PALETTE_CLASS`), `src/lib/engine/RgxRenderingEngine.tsx:236`
  (`registerComponent`), `src/lib/engine/ComponentRegistry.ts:70` (`registerStrict`),
  `src/lib/shared/theme-testing.ts:65` (`expectThemeOverrideRendered`),
  `src/lib/components/icon/DecafIcon.tsx:95` (`DecafIcon`), `src/lib/components/modal/DecafModal.tsx:16,829`
  (`IonModal` from `@ionic/react` pattern), `src/lib/components/empty-state/DecafEmptyState.tsx:9` (`IonSpinner` from
  `@ionic/react`)

The type-check baseline is red because the concurrent R28 gantt delegate is mid-migration (six errors in
`src/gantt/**`). R31 touches no file on that path. This is reported to the owner as a flagged decision; the implementer
re-runs `npx tsc --noEmit -p tsconfig.json` once the concurrent work lands and must not repair the gantt files. No other
gate is red before the change.
