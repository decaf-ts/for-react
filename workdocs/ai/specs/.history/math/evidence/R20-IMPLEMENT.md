# R20 math implementation evidence

Date: 2026-12-30. Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
Branch: `DECAF-895_newForReact`. Base commit: `d42839210fd30e6b0f590e90489b445699e421cd`.

## Code index

`Code index: no index - .codegraph/ and graphify-out/ are absent; located symbols via the paths in plan.md (graphify-out/ not present, .codegraph/ not present).`

## Library exclusion assessment

The underlying required library is `mathlive@^0.111.1` (installed optional peer `0.111.4`). It is
a framework-agnostic web-component library (`<math-field>` custom element, export map with a
`node`/`mathlive-ssr.min.mjs` inert entry and a `default`/`require` browser entry); the
for-angular wrapper only composes it. It is not Angular-exclusive and has a non-Angular core.
No component is excluded.

## Implemented (exclusive scope only)

Created under `src/math/components/math-input/`:

- `DecafMathInput.tsx` - function component composing `useRgxField`, `useRgxBase`,
  `useTranslate`, `DecafLabel`, `DecafFieldError`, `resolveDescribedBy`, `effectiveError`,
  `mergeTheme` over `{ ...inputFieldTheme, ...mathInputTheme }`, the lazily loaded MathLive
  `<math-field>` lifecycle, native event mapping to `onValueChange`/`onInput`/`onChange`/
  `onBlur`/`onFocus`/`onListenEvent`/`node.emit`, attribute sync, dark palette class, virtual
  keyboard binding and React Router location close (`useInRouterContext` + child `useLocation`).
- `theme.ts` - type-only imports; `IMathInputTheme`, `IMathfieldElementLike`, `mathInputTheme`
  (deep-equals the for-angular reference at `80bb2db4`).
- `virtual-keyboard.ts` - ported helpers: `MATH_KEYBOARD_CLOSE_CLASS`,
  `MATH_KEYBOARD_CLOSE_LABEL_KEY`, `IMathVirtualKeyboard`, `getMathVirtualKeyboard`,
  `rememberMathFieldFocus`, `forgetMathKeyboardFocus`, `removeMathKeyboardCloseButton`,
  `hideMathVirtualKeyboard`, `syncMathKeyboardCloseButton`; SSR guards on every helper.
- `math-input.css` - flattened reference SCSS, `@import "mathlive/fonts.css"`,
  `--ML__static-fonts: true`, `--dcf-math-*` overridable properties, `::part(container)`,
  `::part(menu-toggle)`, `::part(virtual-keyboard-toggle)`, dark overrides, palette tokens only.
- `math-keyboard.css` - flattened `.ML__keyboard .MLK__toolbar` and
  `.dcf-math-keyboard-close` rules, palette tokens only (`--dcf-color-contrast-white` replaces
  the reference hex white).
- `README.md`, `DecafMathInput.stories.tsx` (Default, Empty, Disabled, Sizes, States,
  CallerClasses (`Caller classes`), DarkMode, ThemeOverride; imports both CSS files).

Created/updated entry files:

- `src/math/register-math.ts` - `registerMathComponents()` registers
  `ngx-decaf-math-input` as `DecafMathInput` with kind `field` via
  `RgxRenderingEngine.registerComponent` (idempotent, no import side effect).
- `src/math/public-api.ts` - exports only `DecafMathInput`, `type DecafMathInputProps`,
  `mathInputTheme`, `type IMathInputTheme`, `type IMathfieldElementLike`,
  `registerMathComponents`.
- `src/math/index.ts` - namespace doc updated.
- `src/math/README.md` - new props/callbacks, registration, virtual keyboard, stylesheet import
  and optional `mathlive` peer documentation.
- Deleted `src/math/components/math-input/MathInput.tsx`.

Tests (scope: associated math tests):

- Created `tests/unit/components/math-input.spec.tsx` (14 cases, names from `checks.md`).
- Created `tests/unit/components/math-contract.spec.tsx` (3 cases).
- Created `tests/unit/components/math-theme-parity.spec.ts` (1 case, git-show at `80bb2db4`).
- Updated `tests/unit/math-ssr.spec.tsx` (2 cases, `DecafMathInput`).
- Updated `tests/integration/math-packaging.spec.ts` (8 cases, new artifact
  `DecafMathInput.cjs`, expected runtime exports, stylesheet declaration/bundle check).
- Deleted `tests/unit/math.spec.tsx`.

## Documented symbols

Every new/changed public symbol carries JSDoc/TSDoc matching the repository convention:

- `DecafMathInput`, `DecafMathInputProps` (`DecafMathInput.tsx`)
- `syncMathFieldValue`, `MathKeyboardRouteClose` (internal helpers, documented)
- `IMathInputTheme`, `IMathfieldElementLike`, `mathInputTheme` (`theme.ts`)
- `MATH_KEYBOARD_CLOSE_CLASS`, `MATH_KEYBOARD_CLOSE_LABEL_KEY`, `IMathVirtualKeyboard`,
  `getMathVirtualKeyboard`, `rememberMathFieldFocus`, `forgetMathKeyboardFocus`,
  `removeMathKeyboardCloseButton`, `hideMathVirtualKeyboard`, `syncMathKeyboardCloseButton`
  (`virtual-keyboard.ts`)
- `registerMathComponents` (`register-math.ts`)
- `src/math/public-api.ts`, `src/math/index.ts` module docs
- `src/math/components/math-input/README.md`, `src/math/README.md`

## Reference map (frontend gate)

- Target: `src/math/components/math-input/DecafMathInput.tsx`
- Validated analog: `src/lib/components/form-elements/input-field/DecafInputField.tsx:112`
  (render pattern and class composition at `:241`, label/error/hint at `:315`)
- Kit primitives used:
  - `DecafLabel` - `src/lib/components/form-elements/label/DecafLabel.tsx:70`
  - `DecafFieldError` - `src/lib/components/form-elements/error-message/DecafFieldError.tsx:50`
  - `IFormFieldBaseProps`, `resolveDescribedBy`, `effectiveError` -
    `src/lib/components/form-elements/form-field-props.ts:38,232,301`
  - `useRgxField` - `src/lib/hooks/useRgxField.ts:145`
  - `useRgxBase` - `src/lib/hooks/useRgxBase.ts:74`
  - `useTranslate` - `src/lib/services/RgxContext.tsx:161`
  - `inputFieldTheme` - `src/lib/components/form-elements/input-field/theme.ts:66`
  - `mergeTheme` - `src/lib/utils/helpers.ts:1005`
  - `expectThemeOverrideRendered` - `src/lib/shared/theme-testing.ts:65`
  - `RgxRenderingEngine.registerComponent` - `src/lib/engine/RgxRenderingEngine.tsx:236`
  - `RgxFormControl`, `IRgxNode` - `src/lib/engine/form-controls.ts`,
    `src/lib/engine/interfaces.ts:480`
  - i18n keys `component.math_input.field` / `component.math_input.keyboard_close` -
    `src/lib/i18n/data/en.json:1455`, `src/lib/i18n/data/pt.json:1455`
- Tokens inherited: `--dcf-control-height`, `--dcf-font-size`, `--text-sm/base/lg/xl`,
  `--dcf-color-primary`, `--dcf-color-primary-shade`, `--dcf-color-gray-4/5`,
  `--dcf-color-contrast-white` (`src/assets/theme/overrides/ionic.css:56,70,75,76,142`).
- Repository skill loaded: `workdocs/ai/skills/decaf-react-component/SKILL.md:1`.
- Gotchas applied: type-only `theme.ts`, no `forwardRef`, structural MathLive type only,
  type-import-free theme, palette tokens without hex fallbacks, unique described-by order,
  virtual keyboard close button as `document.body` sibling.
- `context7-mcp` was not queried: the pinned for-angular reference source
  (`../for-angular/src/math/components/math-input/**`, `../for-angular/src/assets/theme/utils/math-keyboard.scss`)
  and the installed `mathlive@0.111.4` export map were the authoritative targets for this port.

## Focused test results (verbatim tails)

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/math-input.spec.tsx tests/unit/components/math-contract.spec.tsx tests/unit/components/math-theme-parity.spec.ts tests/unit/math-ssr.spec.tsx`

```
PASS tests/unit/components/math-input.spec.tsx
  DecafMathInput
    ✓ ships its folder theme parity stories registration and overrides every slot
    ✓ renders the label math-field attributes sizes focus classes and theme override
    ✓ follows the dark palette and ignores it when enableDarkMode is false
    ✓ emits LaTeX through value input change blur and focus callbacks and node
    ✓ syncs the controlled value with the forced initial command path and skips no-op writes
    ✓ translates the placeholder accessible name and hint across language changes
    ✓ loads mathlive lazily once per lifetime and stays inert when the import rejects
    ✓ renders the readonly and error states with described-by ids and standalone field error
    ✓ guards the virtual keyboard helpers against missing browser globals
    ✓ injects a translated keyboard-accessible close button and returns focus to the field
    ✓ closes the virtual keyboard on Escape and returns focus to the field
    ✓ closes the virtual keyboard and detaches listeners on unmount
    ✓ closes the global virtual keyboard when the router location changes
    ✓ keeps the math stylesheet parts custom properties and palette tokens

PASS tests/unit/components/math-contract.spec.tsx
  R20 math contract
    ✓ ships the component folder README story stylesheets and type-only theme
    ✓ exports DecafMathInput mathInputTheme and registerMathComponents and drops legacy aliases and callers
    ✓ renders under StrictMode and on the server without window and registers the field tag idempotently

PASS tests/unit/math-ssr.spec.tsx
  DecafMathInput — SSR
    ✓ renders an empty inert math-field host without evaluating mathlive
    ✓ does not throw or pin attributes during SSR (effects never run)

PASS tests/unit/components/math-theme-parity.spec.ts
  R20 math theme parity
    ✓ matches mathInputTheme to the for-angular reference at 80bb2db4

Test Suites: 4 passed, 4 total
Tests:       20 passed, 20 total
```

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/math-packaging.spec.ts`

```
FAIL tests/integration/math-packaging.spec.ts
  math packaging
    ✓ declares ./math as a dual ESM+CJS export
    ✕ declares and bundles the ./math/styles.css entry
    built artifacts
      ○ skipped lib/ is not built; run `npm run build:prod` before this probe
      ... (the 6 built-artifact probes skipped with the same reason)

Expected: "./lib/math/styles.css"
Received: undefined
```

This single failure is caused by the task's exclusive-scope boundary (see below): `package.json`
and `scripts/bundle-styles.mjs` were not edited. The 6 built-artifact probes also skip because
`lib/` was not rebuilt (full shared builds are forbidden by this task).

`npx eslint src/math tests/unit/components/math-input.spec.tsx tests/unit/components/math-contract.spec.tsx tests/unit/components/math-theme-parity.spec.ts tests/unit/math-ssr.spec.tsx tests/integration/math-packaging.spec.ts`

```
ESLint: No issues found
```

`npx tsc --noEmit -p tsconfig.json`

```
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10): error TS2305: Module '"../../../code-editor/public-api.js"' has no exported member 'CodeEditor'.
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(121,26): error TS7006: Parameter 'value' implicitly has an 'any' type.
```

Both errors are in `src/agent/**` (another parallel delegate's uncommitted R13-R15 work), not in
`src/math/**`; no error is reported in any file touched by R20.

## Scope-boundary deferrals (not edited by this delegate)

The task restricted writes to `src/math/`, associated math unit tests and this evidence file, and
forbade shared registries, root package/config, other components and reports, commits and full
builds. Remaining plan items owned by other files were therefore not applied:

1. `package.json` - add `"./math/styles.css": "./lib/math/styles.css"` beside `"./math"`.
2. `scripts/bundle-styles.mjs` - add:
   ```js
   bundle(
     path.join(root, "src", "math"),
     path.join(root, "lib", "math", "styles.css"),
     "@decaf-ts/for-react/math component styles"
   );
   ```
3. `demo/pages/MathPage.tsx` - replace `import { MathInput } from "../../src/math"` with
   `DecafMathInput`, replace the component usage and pass `onValueChange={setValue}` (the legacy
   string `onChange` prop no longer exists). Until this lands the demo build references a removed
   export.
4. `workdocs/ai/specs/features/math/REPORT.md` - completion report not written there (reports are
   outside this task's exclusive scope); this file records the implementation evidence instead.
5. Storybook visual check, `build:prod`, `test:lib`, `build-storybook`, `build:demo`, full
   `test:all`, `test:circular` and `check-program` were not run (full shared builds/gates outside
   the task scope). The Storybook visual check is therefore **not visually verified**; the owner
   must check the `DecafMathInput` stories in light/dark at 375 px and 1280 px after the W3/demo
   wiring lands.

DECISION FLAGGED FOR REVIEW: keep the `declares and bundles the ./math/styles.css entry` test in
`tests/integration/math-packaging.spec.ts` asserting the full contract even though it stays red
until the W3 shared edits land, vs weakening/skipping it — the plan fixes the test name and proof,
and the failure is caused only by the exclusive-scope boundary, not by a defect in the component.

DECISION FLAGGED FOR REVIEW: React Router route close uses `useInRouterContext()` + a child
`useLocation()` effect vs unmount-only hiding — matches the approved plan Fork B P2 and the
reference `NavigationStart` case.

## Tokens

- implementer: not available (the delegate harness exposes no input/output token counts)

STATUS: DONE
