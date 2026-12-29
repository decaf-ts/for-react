# Baseline gates - R10 form-elements-text

- Base commit: `80dcbe743134afb9738a7dc55fd5213ea2625d6f` (`docs(specs): archive the overlays spec`,
  `DECAF-895_newForReact`), working tree had only the pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, `.agents/`, `.claude/` and the archived prompt files/screenshots under
  `workdocs/ai/specs/.history/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 245 passed, 245 total`, `Tests: 3334 passed, 3334 total`, 76.906 s |
| Library build | `npm run build:prod` | exit 0, built `lib/`, compiled CSS and copied the icons sprite |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` (build + gate 19.130 s) |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The tree stayed unchanged after the build gate (the build wrote only git-ignored `lib/`).

Affected existing specs for R10 (included in the full run, all green):
- `tests/unit/surface.spec.ts` (lists the root component surface)
- `tests/unit/rendering.spec.tsx` (lists the registered `ngx-decaf-*` tags)
- `tests/unit/components/theme-contract.spec.tsx` (R06 pattern; no R10 list yet)
- `tests/unit/components/theme-parity.spec.ts` (R06/R07/R08 parity)
- `tests/unit/engine/core/exports.spec.ts` (root exports of the hooks and theme)
- `tests/unit/styling/styles-bundle.spec.ts` (walks `src/lib/**/*.css` into `lib/styles.css`)

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent) exist in this checkout.
