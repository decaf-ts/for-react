# Baseline gates - R05 styling-foundation

- Base commit: `5c5a704ac9ddc3ae2f2804eb5f4a14637ddff952` (`DECAF-895_newForReact`), working tree had only the
  pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`, `workdocs/ai/sessions/` and the archived
  prompt files under `workdocs/ai/specs/.history/{forms,data-and-transactions}/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.
- Installed state at baseline: `@ionic/react` 9.0.12, `react-router-dom` 7.18.6, no `@ionic/react-router`, no
  `react-router`, no `tailwindcss`, no Storybook, no `sass` and no `@tabler/icons-sprite`.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 185 passed, 185 total`, `Tests: 2707 passed, 2707 total`, 52.774 s |
| Library build | `npm run build:prod` | exit 0, wrote `lib/styles.css` and the entry stylesheets from legacy CSS |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Affected existing specs for R05 (included in the full run, all green):
- `tests/unit/surface.spec.ts`
- `tests/unit/engine/core/exports.spec.ts`
- `tests/unit/services.spec.ts`
- `tests/integration/*-packaging.spec.ts`

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/`
absent) exist in this checkout.
