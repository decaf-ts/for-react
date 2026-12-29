# Baseline gates - R06 primitives

- Base commit: `d6053a362d217362765136c1fd831968c127cc1a` (`DECAF-895_newForReact`), working tree had only the
  pre-existing untracked `workdocs/ai/reports/for-react-r01-review2.md`, `workdocs/ai/sessions/` and the archived
  prompt files under `workdocs/ai/specs/.history/{forms,data-and-transactions,styling-foundation}/`.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy command at a time, 2026-12-29.
- Installed state at baseline: R05 installed (`@ionic/react` 9.1.2, `@ionic/react-router` 9.1.2, `react-router` and
  `react-router-dom` 7.18.6, `tailwindcss` 4.3.5, `storybook` 10.6.9, `sass` 1.97.3, `@tabler/icons-sprite`
  3.47.0); `react` and `react-dom` peers are `^19.0.0` in `package.json:255` and `:257`.

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 193 passed, 193 total`, `Tests: 2735 passed, 2735 total`, 76.398 s |
| Library build | `npm run build:prod` | exit 0 (built `lib/`, compiled CSS and copied the icons sprite) |
| Built-artifact gate | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The tree stayed unchanged after the build gate (the build wrote only git-ignored `lib/`).

Affected existing specs for R06 (included in the full run, all green):
- `tests/unit/surface.spec.ts`
- `tests/unit/engine/core/exports.spec.ts`
- `tests/unit/rendering.spec.tsx`
- `tests/unit/components-behavior.spec.tsx`
- `tests/unit/security-f2-html-sinks.spec.tsx`
- `tests/unit/security-f3-url-allowlist.spec.tsx`
- `tests/unit/barcode-sink-gate.spec.tsx`
- `tests/integration/fa1-empty-state-xss.spec.tsx`
- `tests/integration/fa2-svg-sanitizer.spec.tsx`
- `tests/unit/styling/*`

No gate was red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent) exist in this checkout.
