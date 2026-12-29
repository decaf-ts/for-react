# Baseline gates - R07 surfaces

- Base commit: `96f1ca3b7c012d833036daf6d7c3f6941dd94979` (`DECAF-895_newForReact`), working tree had only the
  pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`, `workdocs/ai/sessions/` and the archived
  prompt files under `workdocs/ai/specs/.history/{data-and-transactions,forms,primitives,styling-foundation}/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 205 passed, 205 total`, `Tests: 2883 passed, 2883 total`, 58.613 s |
| Library build | `npm run build:prod` | exit 0 (built `lib/`, compiled CSS and copied the icons sprite) |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The tree stayed unchanged after the build gate (the build wrote only git-ignored `lib/`).

Affected existing specs for R07 (included in the full run, all green):
- `tests/unit/surface.spec.ts`
- `tests/unit/rendering.spec.tsx`
- `tests/unit/components.spec.tsx`
- `tests/unit/components-behavior.spec.tsx`
- `tests/unit/components/theme-contract.spec.tsx`
- `tests/unit/security-f2-html-sinks.spec.tsx`
- `tests/unit/security-f3-url-allowlist.spec.tsx`
- `tests/unit/barcode-sink-gate.spec.tsx`
- `tests/integration/fa1-empty-state-xss.spec.tsx`
- `tests/integration/fa2-svg-sanitizer.spec.tsx`
- `tests/unit/engine/contract/*`

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent) exist in this checkout.
