# REPORT - R20 math

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for every shape fork (`evidence/PROPOSALS.md`).

- Fork A chose P2: `DecafMathInput` composes the existing R03/R10 form-field boundary (`useRgxField`, `useRgxBase`,
  `DecafLabel`, `DecafFieldError`, `resolveDescribedBy`, `mergeTheme` over `inputFieldTheme` + `mathInputTheme`) and
  owns only the MathLive `<math-field>` lifecycle. P1 (rewrite legacy in place with minimal props) lost on C6/C1
  contract and accessibility gaps; P3 (generic custom-element field hook in `src/lib`) lost on ownership and
  speculative abstraction.
- Fork B chose P2: `useInRouterContext()` plus a child `useLocation()` effect closes the virtual keyboard on route
  change; outside a router the child is not rendered. P1 (unmount/visibility only) lost the reference route-close
  case on Ionic cached pages; P3 (global `history.pushState` patch) lost on global side effects.
- Fork C chose P2: plain flattened `math-input.css`/`math-keyboard.css` under the component folder, bundled by
  `scripts/bundle-styles.mjs` into `lib/math/styles.css` and exported `./math/styles.css`. P1 (inline/Tailwind only)
  lost the `::part`/custom-property/body-level rules; P3 (moving rules into `src/tailwind.lib.css`) lost ownership
  and entry isolation.
- Fork D chose P2: `math-input.css` starts with `@import "mathlive/fonts.css"` and sets
  `:root { --ML__static-fonts: true; }`; consumers import one entry stylesheet. P1 (consumer imports
  `mathlive/fonts.css` separately) lost parity with the reference; P3 (vendoring fonts) lost package weight and
  licensing overhead.

DECISION FLAGGED FOR REVIEW: R20 runs concurrently without waiting for R16 even though the roadmap row lists "Depends
on R16" — P2 confirmed no logical dependency: R20 owns only `src/math/**`, its specs, the W2 caller
`demo/pages/MathPage.tsx` and the two clean W3 shared files (`package.json`, `scripts/bundle-styles.mjs` in its last
commit); it consumes only committed R02/R05/R10 files and never imports or deletes an R16 target. The owner
explicitly authorized independent component rows concurrently. No genuine dependency blocker; the only requirement is
the W3 last-commit rule on top of the branch tip.

DECISION FLAGGED FOR REVIEW: virtual keyboard route close uses React Router `useInRouterContext()` +
`useLocation()` effect vs an unmount/`popstate` listener — React Router has no `NavigationStart` event and `popstate`
misses `pushState` navigation; `react-router-dom` is already a required peer and the context guard keeps standalone
renders safe.

DECISION FLAGGED FOR REVIEW: styling ships as two plain CSS files bundled to `./math/styles.css` vs Tailwind
arbitrary variants/inline styles — `::part(container)`, overridable `--dcf-math-*` properties, the body-level
`.dcf-math-keyboard-close` and `@import "mathlive/fonts.css"` cannot be expressed by the utilities; this follows the
existing `kanban`/`cron`/`calendar` entry-stylesheet pattern and edits `package.json`/`scripts/bundle-styles.mjs`
only in the last commit (W3).

DECISION FLAGGED FOR REVIEW: `math-input.css` imports `mathlive/fonts.css` itself and consumers import only
`@decaf-ts/for-react/math/styles.css` vs requiring a second `mathlive/fonts.css` import — matches the reference note
that the component loads its fonts while `mathlive` stays the optional peer installed by math consumers; bundler
based React hosts resolve the bare package import.

DECISION FLAGGED FOR REVIEW: E8 callback mapping replaces the legacy `onChange(value: string)` with `value` +
`onValueChange`, `onInput({value,event})`, `onChange({value,event})`, `onBlur`, `onFocus`, `onListenEvent` and
`node.emit` vs keeping the legacy string callback as an alias — POLICY E8/C6 define the mapping, AD-005/AD-015/W6
forbid aliases, and `demo/pages/MathPage.tsx` is updated in place.

DECISION FLAGGED FOR REVIEW: `inventory.md` is not edited by this planning run vs the roadmap sentence that the
planner updates the inventory — the task allows writing only the dedicated R20 spec folder; the R20 reference delta
from `b618a724` to `80bb2db4` has no path change (`evidence/reference-delta.md`), so the inventory content stays true.

## Throughput

- **Blocking first steps:** S1 (`DecafMathInput` component, theme, label/error/hint composition and the new
  `math-input.spec.tsx`) must land first because `virtual-keyboard.ts`, the CSS parts and the entry exports are tested
  through the component; S1a theme/contract/parity can land with S1. S2 (virtual keyboard) follows S1.
- **Independent workstreams:** S1 and S2 are serial (one component); S3's CSS/Stylesheet and public API/registration
  can be prepared in parallel by one implementer once the test names are fixed, but the task requires a single thread.
  The only disjoint external work is the reference read-only comparison in `evidence/reference-delta.md`.
- **Shared mutable state:** W3 shared files `package.json` and `scripts/bundle-styles.mjs` are edited only in the last
  commit of the row (S3) on top of the branch tip; `src/math/**` files have one writer. No `src/lib/**` or other entry
  file is shared.
- **Smallest safe decomposition:** one implementer, three slices matching `checks.md` (S1 component, S2 virtual
  keyboard, S3 styles/exports/migration/gates); test counts are fixed (math-input 14, math-contract 3,
  math-theme-parity 1, math-ssr 2, math-packaging 8).

## Complexity

- Score: 6
- Justification: one rewritten React component with an imperative MathLive custom-element lifecycle (lazy import,
  forced initial command sync, attribute/placeholder/language/dark sync, event mapping), a ported virtual-keyboard
  helper with body-level close button, Escape and router location close, two small CSS sheets and an entry stylesheet
  bundle export, one field registration, entry exports/barrel updates, caller and legacy-test migration, plus
  contract, parity, SSR and packaging specs; no data migration and no new dependency.

## Regression test

required: the new `tests/unit/components/math-input.spec.tsx` guards controlled value/command sync, event callbacks,
attribute/language/dark sync, readonly/error branches and virtual-keyboard close-button/Escape/focus/teardown
behaviour; `tests/unit/components/math-contract.spec.tsx` guards the entry surface, removed aliases, StrictMode/SSR
rendering and idempotent `ngx-decaf-math-input` field registration; `math-theme-parity.spec.ts` guards
`mathInputTheme` parity; the updated `tests/unit/math-ssr.spec.tsx` and `tests/integration/math-packaging.spec.ts`
guard the SSR inert host, lazy `mathlive` require and `./math` export contract; `npm run build:prod && npm run
test:lib`, `npm run build-storybook` and `npm run build:demo` guard the emitted package surface, the entry stylesheet,
the stories and the migrated demo. `checks.md` C15-C17 include those guards.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the approved R13-R15 work preserved
uncommitted in the working tree; details in `evidence/baseline-gates.md`.

- `npm run lint` - exit 0
- `npx tsc --noEmit -p tsconfig.json` - exit 0
- Scoped lint (`npx eslint src/math tests/unit/math.spec.tsx tests/unit/math-ssr.spec.tsx
  tests/integration/math-packaging.spec.ts`) - exit 0, `ESLint: No issues found`
- Scoped Jest (R20 area: `tests/unit/math.spec.tsx`, `tests/unit/math-ssr.spec.tsx`,
  `tests/integration/math-packaging.spec.ts`) - `Test Suites: 3 passed, 3 total`, `Tests: 19 passed, 19 total`,
  1.485 s
- `npm run test:circular` - exit 0, `no circular dependency was found in your project.`
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0, `ok: 34 rows, 357
  for-angular sources, 25 contracts`
- Build-only gates (`build:prod && test:lib`, `build-storybook`, `build:demo`) were not re-run by the planner because
  they write generated output outside the allowed R20 spec folder; the R14 baseline records all of them green on this
  same working tree.

No gate is red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/`
absent; `codegraph explore` answered no index) exist in this checkout. Reference for-angular moved to `80bb2db4`;
`git diff b618a724..80bb2db4 -- src/math src/assets/theme/utils/math-keyboard.scss` is empty
(`evidence/reference-delta.md`).

## Spec validation

- `python3 scripts/validate_plan.py workdocs/ai/specs/features/math/plan.md --root .` - exit 0, 0 errors, 0 warnings.
- `python3 scripts/validate_checks.py workdocs/ai/specs/features/math/checks.md --root .` - exit 0, 0 errors, 3
  warnings (the three lone command proofs `npm run lint`, `npx tsc --noEmit -p tsconfig.json`,
  `npm run build:prod && npm run test:lib` on C17, same shape as the approved row checks).

## Tokens

- planner: not available
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook, `feature.md`), per the roadmap row R20 and the owner's planning
request. Written only under `workdocs/ai/specs/features/math/`:

- `plan.md` - 17 EARS criteria in 3 slices, 5 one-way doors, Shape with path/drawing/`Data: none`, Surface `None`,
  Assumptions (R16 dependency and technical decisions flagged), Differences from the source, Sources, Skills,
  Complexity 6, required regression test.
- `checks.md` - 17 checks in 3 slices, 12 coverage sets, 9 swept dimensions, all proof groups and fixed test names.
- `IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md` - dispatch prompts with task, boundaries, playbook steps as written,
  files to change, skills by path and Code map.
- `evidence/reference-delta.md`, `evidence/baseline-gates.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.

No implementation, commit, push, install, worktree or delegation was performed. Preserved all existing working-tree
files; no file outside this spec folder was written.

## Implementer completion (R19-R21 shared integration)

R20's shared integration (W3 shared files, demo caller and stylesheet delivery deferred by the component-only run):

- `package.json`: added `"./math/styles.css": "./lib/math/styles.css"` beside the `"./math"` export.
- `scripts/bundle-styles.mjs`: added `bundle(path.join(root, "src", "math"), path.join(root, "lib", "math", "styles.css"),
  "@decaf-ts/for-react/math component styles")`; after the build it logs
  `[bundle-styles] wrote lib/math/styles.css from 2 stylesheets`.
- `demo/pages/MathPage.tsx`: imports `DecafMathInput` from `../../src/math` and passes `value`, `placeholder`,
  `disabled` and `onValueChange={setValue}` (legacy `onChange` prop removed).
- `tests/unit/styling/styles-bundle.spec.ts`: the bundle fixture entry list gained `math` (the script now bundles
  `src/math`; the fixture no longer exits 1 without the directory).
- `src/tailwind.lib.css` / `src/assets/core.css`: no math change (math styling ships through `lib/math/styles.css`).

Proofs (verbatim):

- `NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/math-packaging.spec.ts`:
  `✓ declares ./math as a dual ESM+CJS export`, `✓ declares and bundles the ./math/styles.css entry`, plus the six
  built-artifact probes (`✓ keeps the mathlive require inside the component body, never at top level`,
  `✓ resolves ./math through plain-node ESM and exposes the new exports`,
  `✓ loads ./math through plain-node CJS without evaluating mathlive`,
  `✓ resolves mathlive to the import-only SSR entry for the node condition`,
  `✓ resolves mathlive from CJS via the default/require condition`,
  `✓ server-renders the inert math-field host without evaluating mathlive`) - 8/8 passed after `npm run build:prod`.
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/math-input.spec.tsx
  tests/unit/components/math-contract.spec.tsx tests/unit/components/math-theme-parity.spec.ts
  tests/unit/math-ssr.spec.tsx` plus the barcode and code-editor row specs:
  `Test Suites: 11 passed, 11 total` / `Tests: 104 passed, 104 total`.
- Guard run (`surface.spec.ts`, `rendering.spec.tsx`, `theme-contract.spec.tsx`, `layout-contract.spec.tsx`,
  `for-react-declaration-resolution.spec.ts` plus the five POLICY S2 specs): `Test Suites: 10 passed, 10 total` /
  `Tests: 81 passed, 81 total`.
- `npm run lint` - exit 0; `npx tsc --noEmit -p tsconfig.json` - exit 0; `npm run build:prod` - exit 0;
  `npm run test:lib` - `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`; `npm run test:circular` - exit 0
  (`no circular dependency was found in your project.`);
  `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`); `npm run build-storybook` - exit 0
  (`Storybook build completed successfully`).
- `npm run test:all` - 4 failing suites, all in the concurrent scrum rewrite in flight in the shared tree (listed in
  `../barcode/evidence/R19-R21-INTEGRATION.md`); no math suite fails.
- `npm run build:demo` - exit 1 on the concurrent scrum rewrite (`Could not resolve "../src/scrum/scrum.css" from
  "demo/main.tsx"`); the math demo page compiles.

Storybook visual check: opened the built Storybook (`storybook-static` served locally) for
`libraries-math-math-input--default` and `libraries-math-math-input--dark-mode` at 375 px and 1280 px. The
`<math-field>` resolves (`customElements.get("math-field")` defined), holds the story value, renders the formula with
the toggle buttons centered inside the control height and no horizontal page overflow at either width; the dark story
shows the dark palette classes and the dark error variant. No screenshots committed.

R13-R15 preserved: concurrent R13-R15 and R24-R26 working-tree changes were not reverted, amended or edited.
Replaced Angular-only reference cases are listed in the component implementer evidence
(`evidence/R20-IMPLEMENT.md`).

Flagged decisions: see `../barcode/evidence/R19-R21-INTEGRATION.md`. Token report: implementer - not available
(harness exposes no input/output token report for this run). Documented symbols: none new (shared integration only;
`MathPage` has no JSDoc).

STATUS: DONE
