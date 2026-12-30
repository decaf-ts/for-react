# Baseline gates - R20 math

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: holds the approved R13-R15 implementations (70 modified tracked files, 248 untracked files) - preserved
  as-is and not altered by this planning run. R20 paths are clean (`evidence/reference-delta.md`).
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent; `codegraph
  explore` answered "no .codegraph/ index exists"). Mapping used the source and the for-angular reference tree.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (read-only; no
  R20 path changed from the roadmap pin `b618a724` - `evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Scoped lint (R20 area) | `npx eslint src/math tests/unit/math.spec.tsx tests/unit/math-ssr.spec.tsx tests/integration/math-packaging.spec.ts` | exit 0, `ESLint: No issues found` |
| Scoped Jest (R20 area) | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/math.spec.tsx tests/unit/math-ssr.spec.tsx tests/integration/math-packaging.spec.ts` | exit 0, `Test Suites: 3 passed, 3 total`, `Tests: 19 passed, 19 total`, 1.485 s |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Build-only gates (`npm run build:prod && npm run test:lib`, `npm run build-storybook`, `npm run build:demo`) were not
re-run by the planner because they write generated output (`lib/`, `storybook-static/`, `dist-demo/`, refreshed
`src/assets/core.css`) and this run may write only inside `workdocs/ai/specs/features/math/`. The R14 baseline
(`../lists-and-tables/evidence/baseline-gates.md`) records all of them green on this same working tree
(`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`, Storybook built, demo built in 21.74 s).

No gate is red before the change.

Existing behaviour the row touches (all included in the scoped run or working tree at base):

- legacy component and tests: `src/math/components/math-input/MathInput.tsx`, `src/math/public-api.ts`,
  `tests/unit/math.spec.tsx` (10 cases), `tests/unit/math-ssr.spec.tsx` (2 cases),
  `tests/integration/math-packaging.spec.ts` (7 cases)
- shared kit the component composes: `src/lib/components/form-elements/input-field/DecafInputField.tsx`,
  `src/lib/components/form-elements/label/DecafLabel.tsx`,
  `src/lib/components/form-elements/error-message/DecafFieldError.tsx`,
  `src/lib/components/form-elements/form-field-props.ts`, `src/lib/hooks/useRgxField.ts`,
  `src/lib/hooks/useRgxBase.ts`, `src/lib/shared/theme-testing.ts`, `src/lib/engine/ComponentRegistry.ts`
- shipped i18n keys already present in both catalogs (`component.math_input.field`,
  `component.math_input.keyboard_close`)
- installed optional peer `mathlive@0.111.4` under `node_modules/mathlive` (tested range `^0.111.1`), and required
  peers `react`, `react-dom`, `react-router`, `react-router-dom`, `@ionic/react`, `@ionic/react-router`.
- W3 shared files the row will touch only in its last commit: `package.json` (add `./math/styles.css`) and
  `scripts/bundle-styles.mjs` (bundle `src/math` CSS). Both are clean at base.
