# Baseline gates - R16 lib-close

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: carries the approved R13 `crud`, R14 `lists-and-tables` and R15 `routes-page-shell` implementations
  and the concurrent integrated secondary-entry work (uncommitted) - preserved as-is, not committed and not altered
  by this planning run.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent; codegraph
  answered `not indexed` for this project). Mapping used the source and the for-angular reference tree.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `285fee53321e29ddbbb66ff312ebe9fd149a1342` (read-only; moved
  from roadmap pin `b618a724`; on the R16 reference paths only `src/lib/components/index.ts` changed by three lines -
  `evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Scoped Jest (R16 area) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/engine.spec.ts tests/unit/engine/core/registry.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/components/modal.spec.tsx tests/unit/components/offcanvas.spec.tsx tests/unit/components/pin-modal.spec.tsx tests/unit/components/crud-contract.spec.tsx tests/unit/components/surfaces-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx` | exit 0, `Test Suites: 11 passed, 11 total`, `Tests: 127 passed, 127 total`, 7.062 s |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Per-spec baseline counts used for the fixed counts in `checks.md`:

| Spec | Tests |
| --- | ---: |
| `tests/unit/surface.spec.ts` | 9 |
| `tests/unit/engine.spec.ts` | 7 |
| `tests/unit/engine/core/registry.spec.tsx` | 9 |
| `tests/unit/rendering.spec.tsx` | 5 |
| `tests/unit/engine/core/exports.spec.ts` | 6 |
| `tests/unit/components/modal.spec.tsx` | 27 |
| `tests/unit/components/offcanvas.spec.tsx` | 37 |
| `tests/unit/components/pin-modal.spec.tsx` | 7 |
| `tests/unit/components/crud-contract.spec.tsx` | 4 |
| `tests/unit/components/surfaces-contract.spec.tsx` | 8 |
| `tests/unit/components/layout-contract.spec.tsx` | 8 |
| `tests/unit/components/theme-contract.spec.tsx` | 8 |

- No gate is red before the change.
- Build-only gates (`build:prod`, `test:lib`, `build:demo`, `build-storybook`) were not re-run by this planning run
  because they write generated output outside the allowed R16 planning folder; the R15 completion report records
  them green on the same working tree before the concurrent entry work. The implementer and reviewer run them after
  the change (`checks.md` C15).
- Legacy files present at base: the seven `src/lib/engine/Rgx*Directive.ts` classes, `src/lib/engine/RgxEventHandler.ts`
  (`RgxEventEmitter`), `src/lib/engine/DynamicModule.ts`; R18 files still present as documented exceptions
  (`src/lib/components/dashboard/**` including `dashboard.component.css`, `src/lib/components/model-builder/RgxModelBuilder.tsx`,
  `src/lib/utils/structured-output.ts`).
- `register-defaults.ts` has 68 `RgxComponentRegistry.register` calls (lines 83-150) with a module-level `registered`
  flag at line 71; `RgxComponentRegistry.register` is at `src/lib/engine/ComponentRegistry.ts:51`; legacy callers are
  `modal.helpers.ts:34`, `pin-modal.ts:69`, `src/charts/register-charts.ts:29-33` and
  `demo/pages/dashboard-builder/demo-components.tsx:150-152`; legacy tests are `tests/unit/engine.spec.ts:2,11-24,29,38`,
  `tests/unit/engine/core/registry.spec.tsx:120`, `tests/unit/components/modal.spec.tsx:158-159`,
  `tests/unit/components/offcanvas.spec.tsx:160-164` and `tests/unit/components/crud-contract.spec.tsx:281`.
- Component barrel at base: 64 `theme.ts` files under `src/lib/components`, 39 already re-exported and 25 missing.
