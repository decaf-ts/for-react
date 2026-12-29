# Baseline gates - R12 renderer

- Base commit: `4d823cebedc6d2e678403775993a0521cfd7c6ea` (`DECAF-895: docs(specs): archive the form elements pickers
  spec`, `DECAF-895_newForReact`), working tree had only the pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, `.agents/`, `.claude/` and the archived prompt files/screenshots under
  `workdocs/ai/specs/.history/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Scoped Jest tests | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core tests/unit/engine/contract tests/unit/hooks/useRgxModel.spec.tsx tests/unit/hooks/useRgxRepository.spec.tsx tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx` | exit 0, `Test Suites: 23 passed, 23 total`, `Tests: 262 passed, 262 total`, 4.579 s |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 267 passed, 267 total`, `Tests: 3580 passed, 3580 total`, 81.157 s |
| Library build | `npm run build:prod` | exit 0, built `lib/`, compiled CSS and copied the icons sprite |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The tree stayed unchanged after the build gate (the build wrote only git-ignored `lib/`).

Affected existing specs for R12 (included in the full run, all green):

- `tests/unit/engine/core/**` and `tests/unit/engine/contract/**` (R01 engine core and the 11 contract specs already ported)
- `tests/unit/hooks/useRgxModel.spec.tsx`, `useRgxRepository.spec.tsx` (R04 hooks the renderer composes)
- `tests/unit/surface.spec.ts` (lists the root component surface)
- `tests/unit/rendering.spec.tsx` (lists the registered `ngx-decaf-*` tags)
- `tests/unit/engine/core/exports.spec.ts` (root exports of hooks and engine)
- `tests/unit/components/theme-contract.spec.tsx` and `theme-parity.spec.ts` (R06 component pattern/parity guards)
- POLICY S2 specs: `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`,
  `fa1-empty-state-xss`, `fa2-svg-sanitizer` (all included in the full run)

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent) exist in this checkout. The reference branch moved to `14b1b470` with no R12 reference
path changed (`evidence/reference-delta.md`).
