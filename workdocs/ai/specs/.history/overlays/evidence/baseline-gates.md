# Baseline gates - R09 overlays

- Base commit: `3a55b83ef259ed70d3c3e86b8ae6a06933fd79ec` (`docs(specs): archive the layout and positioning spec`,
  `DECAF-895_newForReact`), working tree had only the pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/` and the archived prompt files/screenshots under `workdocs/ai/specs/.history/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 234 passed, 234 total`, `Tests: 3189 passed, 3189 total`, 65.152 s |
| Library build | `npm run build:prod` | exit 0, built `lib/`, compiled CSS and copied the icons sprite |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` (build + gate 19.888 s) |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The tree stayed unchanged after the build gate (the build wrote only git-ignored `lib/`).

Affected existing specs for R09 (included in the full run, all green):
- `tests/unit/surface.spec.ts` (lists `RgxModal`, `RgxModalConfirm`)
- `tests/unit/components.spec.tsx` (legacy `RgxModal` portal test)
- `tests/unit/security-f2-html-sinks.spec.tsx` (legacy `RgxModal` inlineContent test)
- `tests/unit/utils.spec.tsx` (legacy `.dcf-spinner-overlay` and `.dcf-toast` assertions)
- `tests/unit/rendering.spec.tsx` (tag list; `ngx-decaf-modal` / `ngx-decaf-modal-confirm` registered today to `RgxModal`)
- `tests/unit/components/theme-contract.spec.tsx`
- `tests/unit/engine/core/exports.spec.ts`
- `tests/unit/styling/styles-bundle.spec.ts` (walks `src/lib/**/*.css`)

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent) exist in this checkout.
