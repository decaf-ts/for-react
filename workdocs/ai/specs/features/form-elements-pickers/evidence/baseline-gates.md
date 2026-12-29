# Baseline gates - R11 form-elements-pickers

- Base commit: `8caaf023a83814b52d7956e48b61443644bdc3e4` (`DECAF-895: docs(specs): archive the form elements text
  spec`, `DECAF-895_newForReact`), working tree had only the pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, `.agents/`, `.claude/` and the archived prompt files/screenshots under
  `workdocs/ai/specs/.history/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean (5.7 s) |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output (5.0 s) |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 257 passed, 257 total`, `Tests: 3459 passed, 3459 total`, 80.114 s |
| Library build | `npm run build:prod` | exit 0, built `lib/`, compiled CSS and copied the icons sprite |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` (build + gate 20.767 s) |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` (1.0 s) |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The tree stayed unchanged after the build gate (the build wrote only git-ignored `lib/`).

Affected existing specs for R11 (included in the full run, all green):

- `tests/unit/surface.spec.ts` (lists the root component surface)
- `tests/unit/rendering.spec.tsx` (lists the registered `ngx-decaf-*` tags)
- `tests/unit/components/theme-contract.spec.tsx` (R06 pattern)
- `tests/unit/components/theme-parity.spec.ts` (R06-R09 parity)
- `tests/unit/components/form-elements-theme-parity.spec.ts` and `tests/unit/components/form-elements-contract.spec.tsx` (R10)
- `tests/unit/engine/core/exports.spec.ts` (root exports of hooks and theme)
- `tests/unit/styling/styles-bundle.spec.ts` (walks `src/lib/**/*.css` into `lib/styles.css`)
- POLICY S2 specs: `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`,
  `fa1-empty-state-xss`, `fa2-svg-sanitizer`.

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent) exist in this checkout. The reference branch moved to `720db8f6` with no R11 reference
path changed (`evidence/reference-delta.md`).
