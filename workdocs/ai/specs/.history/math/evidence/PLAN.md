# Trace and dependency record - R20 math

## Code map (no Graphify / no CodeGraph index)

`graphify-out/` and `.codegraph/` are absent; `codegraph explore` answered "no .codegraph/ index exists". Mapping
used source reads and the for-angular reference tree. `First query: no index - use the paths below.`

- Current entry: `src/math/index.ts:1`, `src/math/public-api.ts:1` (`MathInput`, `MathInputComponent`,
  `RgxMathInput`), `src/math/components/math-input/MathInput.tsx:1` (legacy controlled wrapper, inline `FIELD_STYLE`,
  `MathfieldElementLike`, callbacks `onChange`/`onValueChange`), `src/math/README.md:1`.
- Current callers/tests: `demo/pages/MathPage.tsx:2,79`; `tests/unit/math.spec.tsx` (10 cases),
  `tests/unit/math-ssr.spec.tsx` (2 cases), `tests/integration/math-packaging.spec.ts` (7 cases, artifact paths
  `lib/cjs/math/components/math-input/MathInput.cjs`, expected exports `MathInput`, `MathInputComponent`,
  `RgxMathInput`).
- Kit reused: `src/lib/hooks/useRgxField.ts:130` (`useRgxField`, returns `value`/`setValue`/ids/`error`/
  `emitInput`/`emitChange`/`emitBlur`/`emitFocus`), `src/lib/hooks/useRgxBase.ts:74` (`useRgxBase`, returns
  `isDarkMode`, `translateKey`), `src/lib/services/RgxContext.tsx:117` (`useTranslate`, `useCurrentLang`),
  `src/lib/components/form-elements/input-field/DecafInputField.tsx:112` (render pattern), `label/DecafLabel.tsx:53`,
  `error-message/DecafFieldError.tsx`, `form-elements/form-field-props.ts:1` (`IFormFieldBaseProps`,
  `resolveDescribedBy`, `effectiveError`, `effectiveSuccess`), `input-field/theme.ts:53` (`inputFieldTheme`),
  `src/lib/utils/helpers.ts:1005` (`mergeTheme`), `src/lib/shared/theme-testing.ts:65`
  (`expectThemeOverrideRendered`), `src/lib/engine/RgxRenderingEngine.tsx:236` (`registerComponent`),
  `src/lib/engine/ComponentRegistry.ts:1` (`RgxComponentRegistry`).
- i18n already shipped: `src/lib/i18n/data/en.json:1455` and `pt.json:1455` (`component.math_input.field`,
  `component.math_input.keyboard_close`).
- Reference: for-angular `src/math/components/math-input/*` (component 460 lines, template 36, SCSS 130, spec 23
  cases, theme 61, virtual-keyboard 247, README 176, stories 85, stories spec 38),
  `src/assets/theme/utils/math-keyboard.scss`, `src/math/{public-api.ts,README.md,ng-package.json}` at `80bb2db4`.
- Styling/packaging: `src/tailwind.lib.css` scans `src/lib/**/*.{ts,tsx}` only; `scripts/bundle-styles.mjs` bundles
  entry styles (`gantt`, `diagrams`, `cron`, `calendar`, `kanban`, `scrum`, `storyboard`, `charts`, `agent`) but not
  `math`; `package.json` exports have `./math` but no `./math/styles.css`; `scripts/test-lib.mjs` validates every
  non-css export target.

## File ownership (component-only)

Owned by R20 (`src/math/**` and its specs + W2 caller edits):

- create: `src/math/components/math-input/{DecafMathInput.tsx,theme.ts,virtual-keyboard.ts,math-input.css,math-keyboard.css,README.md,DecafMathInput.stories.tsx}`, `src/math/register-math.ts`
- update: `src/math/public-api.ts`, `src/math/index.ts` (doc only), `src/math/README.md`
- delete: `src/math/components/math-input/MathInput.tsx`
- W2 caller update: `demo/pages/MathPage.tsx` (import and call only)
- specs: new `tests/unit/components/{math-input,math-contract}.spec.tsx`, `tests/unit/components/math-theme-parity.spec.ts`; update `tests/unit/math-ssr.spec.tsx`, `tests/integration/math-packaging.spec.ts`; delete `tests/unit/math.spec.tsx`
- W3 shared files (last commit on the branch tip): `package.json` (`./math/styles.css`), `scripts/bundle-styles.mjs` (bundle `src/math`)
- report/evidence in this spec folder only.

Untouched: everything under `src/lib/**`, all other `src/<entry>/**`, root `README.md`, `workdocs/5-HowToUse.md`,
`src/assets/**`, `src/tailwind*.css`, `inventory.md` (no reference path changed).

## Dependency and blocker check

- Roadmap row R20 lists "Depends on R16" (`lib-close`). R16 is pending and R13-R15 are uncommitted.
- Logical dependency test: R20 consumes only committed R02/R05/R10 files and the i18n catalogs; it does not import or
  delete any R16 target (legacy `Rgx*Directive` classes, `DynamicModule`, `register-defaults.ts`, root barrels), any
  R13-R15 file, or any `src/lib` component. Its target `src/math/**` is disjoint from the uncommitted R13-R15 work.
- Owner authorization in `prompts/for-react-r20-parallel-plan.md`: "explicitly authorizes up to three independent
  component rows concurrently, without waiting for R15/R16 when no logical dependency exists."
- Result: no genuine dependency blocker; R20 can run concurrently. The two W3 shared edits (`package.json`,
  `scripts/bundle-styles.mjs`) are clean at base and must land in the row's last commit on top of the branch tip (W3).
  If R17/R25/R19 land between slices and touch those files, the last commit reapplies them there.

## Baseline and reference

See `baseline-gates.md` (lint 0, tsc 0, math specs 3 suites / 19 tests, circular 0, check-program ok) and
`reference-delta.md` (reference `80bb2db4`, no R20 path changed from `b618a724`).
