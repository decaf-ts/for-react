# Baseline gates - R14 lists-and-tables

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: carries the approved R13 `crud` implementation (59 tracked files modified/deleted plus the untracked
  CRUD component folders/specs) - preserved as-is, not committed and not altered by this planning run.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent; codegraph
  answered `not indexed` for this project). Mapping used the source and the for-angular reference tree.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `60d5fd9b28cae147844c8784875d06f5e7b788fe` (read-only; the
  branch moved from the roadmap's `b618a724` with only `searchbar` changed on the R14 paths -
  `evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Scoped Jest (R14 area) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/hooks/useRgxList.spec.tsx tests/unit/engine/contract/engine-selection.spec.tsx tests/unit/components.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx` | exit 0, `Test Suites: 4 passed, 4 total`, `Tests: 75 passed, 75 total`, 3.627 s |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 283 passed, 283 total`, `Tests: 3648 passed, 3648 total`, 100.722 s |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Build-only gates (`npm run build:prod && npm run test:lib`, `npm run build-storybook`, `npm run build:demo`) were not
re-run by the planner because they write generated output (`lib/`, `storybook-static/`, `dist-demo/`, refreshed
`src/assets/core.css`) and this run may write only inside
`workdocs/ai/specs/features/lists-and-tables/`. The R13 completion report (`../crud/REPORT.md`) records all three green
on this same working tree: `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`,
`Storybook build completed successfully`, then `npm run build:demo` `✓ built in 21.74s`.

No gate is red before the change.

Existing behaviour the row touches (included in the full run, all green):

- legacy components and their specs: `src/lib/components/{list/RgxList,list-item/RgxListItem,table/RgxTable,pagination/RgxPagination,searchbar/RgxSearchbar,filter/RgxFilter}.tsx`, `tests/unit/components.spec.tsx` (6 legacy cases),
  `tests/integration/fa1-empty-state-xss.spec.tsx` (pins `RgxList`/`RgxTable` search interpolation - must be ported to
  the new components and stay green, POLICY S2)
- guards referencing legacy files/names: `tests/unit/surface.spec.ts:76-82`, `tests/unit/rendering.spec.tsx:99-138`,
  `tests/unit/components/theme-contract.spec.tsx:131` (`RgxListItem.tsx` caller), `tests/unit/components/layout-contract.spec.tsx:244`
  (`RgxTable.tsx` uses `DecafTooltip`)
- R04 list hook and engine statics that R14 reuses: `tests/unit/hooks/useRgxList.spec.tsx` (1121-line hook),
  `tests/unit/engine/contract/engine-selection.spec.tsx` (`toItemDefinition`, `LIST_CONTAINER_TAG`), `tests/unit/engine/core/engine-statics.spec.ts`
- R06-R13 kit the components compose: `tests/unit/components/{theme-contract.spec.tsx,theme-parity.spec.ts}`, the form
  element and CRUD specs, `tests/unit/hooks/**`, `tests/unit/engine/core/**` and `tests/unit/engine/contract/**`
- POLICY S2 specs: `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
  `fa2-svg-sanitizer` (all included in the full run)
