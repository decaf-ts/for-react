# Baseline gates - R13 crud

- Base commit: `4cc6fe0e154df721705036649e6473f568f9497e` (`DECAF-895: docs(specs): archive the renderer spec`,
  `DECAF-895_newForReact`), working tree had only the pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, `.agents/`, `.claude/` and the archived prompt files/screenshots under
  `workdocs/ai/specs/.history/` (152 entries).
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean (6.338 s) |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 272 passed, 272 total`, `Tests: 3624 passed, 3624 total`, 81.495 s |
| Library build | `npm run build:prod` | exit 0, built `lib/`, compiled CSS and copied the icons sprite |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The tree stayed unchanged after the build gate (the build wrote only git-ignored `lib/`; `src/assets/core.css` did not
change).

Affected existing specs for R13 (included in the full run, all green today; R13 rewrites or deletes the legacy ones):

- legacy component specs that prove the replaced code and leave with it: `tests/unit/components.spec.tsx`,
  `tests/unit/components-behavior.spec.tsx`, `tests/unit/crud-field-provider-sync.spec.tsx`,
  `tests/unit/form-validation-parity.spec.tsx`, `tests/unit/engine.spec.ts`, `tests/unit/validation.spec.ts`,
  `tests/unit/rendering.spec.tsx` (legacy sections), `tests/unit/visibility.spec.tsx` (legacy sections),
  `tests/unit/components/layout.spec.tsx` (legacy definitions sections), `tests/unit/components/modal.spec.tsx`
  (legacy renderer hop)
- guards updated in place: `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
  `tests/unit/engine/core/tree.spec.tsx` (legacy `engine.render` case)
- guards that must stay green: `tests/unit/engine/core/**`, `tests/unit/engine/contract/**` (the 11 existing files),
  `tests/unit/hooks/**`, `tests/unit/components/form-elements-*.spec.*`, `tests/unit/components/theme-contract.spec.tsx`,
  `tests/unit/components/theme-parity.spec.ts` and the row theme-parity specs
- POLICY S2 specs: `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`,
  `fa1-empty-state-xss`, `fa2-svg-sanitizer` (all included in the full run)

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/`
absent) exist in this checkout. The reference branch moved to `a78bb4da` with no R13 reference path changed
(`evidence/reference-delta.md`).
