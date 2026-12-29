# Baseline gates - R08 layout-and-positioning

- Base commit: `5ef2f108f882b31026f5240ade72dfd73c632f81` (`DECAF-895_newForReact`), working tree had only the
  pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`, `workdocs/ai/sessions/` and the archived
  prompt files under `workdocs/ai/specs/.history/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean (4.62 s) |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0 (4.19 s) |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 220 passed, 220 total`, `Tests: 3028 passed, 3028 total`, 61.566 s |
| Library build | `npm run build:prod` | exit 0, built `lib/`, compiled CSS and copied the icons sprite |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` (build + gate 17.35 s) |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` (0.78 s) |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The tree stayed unchanged after the build gate (the build wrote only git-ignored `lib/`).

Affected existing specs for R08 (included in the full run, all green):
- `tests/unit/surface.spec.ts` (lists `RgxLayout` and `RgxTooltip`)
- `tests/unit/components-behavior.spec.tsx` (legacy `RgxLayout` and `RgxTooltip` blocks)
- `tests/unit/rendering.spec.tsx` (tag list; `ngx-decaf-layout` registered today to `RgxLayout`)
- `tests/unit/components.spec.tsx`
- `tests/unit/components/theme-contract.spec.tsx`
- `tests/unit/engine/core/exports.spec.ts`
- `tests/unit/engine/contract/*`
- `tests/unit/styling/styles-bundle.spec.ts` (walks `src/lib/**/*.css`)

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent) exist in this checkout.
