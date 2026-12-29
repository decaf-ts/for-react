# Baseline gates - R04 data-and-transactions

- Base commit: `af9f5125c2a59b34b9785ae1feea6fe60eb90cee` (`DECAF-895_newForReact`), working tree had only the pre-existing
  untracked `workdocs/ai/reports/for-react-r01-review2.md`, `workdocs/ai/sessions/` and the two archived forms prompt
  files.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 177 passed, 177 total`, `Tests: 2569 passed, 2569 total`, 58.416 s |
| Library build | `npm run build:prod` | exit 0 |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Affected existing specs for R04 (included in the full run, all green; the first two are updated by this row):
- `tests/unit/surface.spec.ts`
- `tests/unit/services.spec.ts`
- `tests/unit/engine.spec.ts`
- `tests/unit/validation.spec.ts`
- `tests/unit/rendering.spec.tsx`
- `tests/unit/visibility.spec.tsx`
- `tests/unit/form-validation-parity.spec.tsx`
- `tests/unit/components-behavior.spec.tsx`
- `tests/unit/crud-field-provider-sync.spec.tsx`
- `tests/unit/engine/core/**`
- `tests/unit/engine/contract/**`

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/`
absent) exist in this checkout.
