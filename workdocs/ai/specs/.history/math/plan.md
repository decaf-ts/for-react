# Math

**Approved**: 2026-12-30 - user: "Owner prioritizes components and explicitly authorizes up to three independent component rows concurrently, without waiting for R15/R16 when no logical dependency exists. Plan R20 math in `workdocs/ai/specs/features/` per roadmap and project policy" (program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R20 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules:
[POLICY.md](../for-react-new-pattern-program/POLICY.md). Checks: [checks.md](checks.md). Reference: for-angular
`80bb2db4` (`DECAF-26_newForAngular`; moved from `b618a724`; no R20 reference path changed -
`evidence/reference-delta.md`).

## Problem

The `./math` entry of `@decaf-ts/for-react` ships only the legacy `MathInput` wrapper
(`src/math/components/math-input/MathInput.tsx`): it exposes `MathInput`, `MathInputComponent` and `RgxMathInput`
aliases (forbidden by AD-005/AD-015 and W6), has no `theme.ts`, no README, no story, no component spec, no
`ngx-decaf-math-input` registration and no virtual-keyboard handling. Its inline `FIELD_STYLE` is the only styling: the
field ignores the library palette, the `--dcf-control-height` size scale, the dark palette and the `math-field`
shadow-part typography of for-angular `DcfMathInputComponent`. An application using a math field cannot render it in
light/dark with the library tokens, cannot resolve `ngx-decaf-math-input` from a model-driven form, and a user of the
MathLive virtual keyboard has no translated close button, no Escape dismissal and no focus return; the keyboard can
remain open after leaving a page because nothing hides the global panel. The three existing math tests
(`tests/unit/math.spec.tsx`, `tests/unit/math-ssr.spec.tsx`, `tests/integration/math-packaging.spec.ts`) pin the legacy
names and inline style, so the current surface cannot move without them.

The people who pay are every application or form using a LaTeX field, keyboard and assistive-technology users of the
MathLive virtual keyboard, and the rows that follow (R33 demo/docs and any form row that resolves the tag).

When this ships, `@decaf-ts/for-react/math` exports one `DecafMathInput` component with the for-angular inputs, theme,
label/error/hint composition, controlled LaTeX value and callbacks, lazy MathLive loading, exact virtual-keyboard
handling and entry stylesheet; `registerMathComponents()` registers `ngx-decaf-math-input` as a field; and the legacy
aliases and inline style are gone.

## Shape

This reuses the R10 `IFormFieldBaseProps` vocabulary and the `form-field-props` helpers (`resolveDescribedBy`,
`effectiveError`, `effectiveSuccess`), the R03 `useRgxField` hook (value model, control binding, error/success state,
ids, events), the R02 `useRgxBase`/`useTranslate` hooks (locale, dark palette, catalogs), `DecafLabel` and
`DecafFieldError` (R10), `inputFieldTheme` and `mergeTheme` (R01/R02), the R01 `RgxRenderingEngine.registerComponent`
and the shipped `component.math_input.field`/`component.math_input.keyboard_close` catalog keys; it duplicates none of
them. The rules that change an outcome (controlled sync and no-op guard, initial forced command sync, placeholder
translation, attribute sync, keyboard focus memory, close-button injection/position, Escape capture, teardown and
route close) run in the component and `virtual-keyboard.ts`, reachable by Jest without a browser except the
`document`/`window` mocks the reference spec already uses.

The path:

1. a host renders `DecafMathInput` (door 1) with `IFormFieldBaseProps` (exists) plus its theme override and size
   prop (door 2); `useRgxField` (exists) resolves the bound control, value, error/success state, ids and event
   emitters;
   `useRgxBase` (exists) resolves locale, translation and the media dark snapshot; `DecafLabel` (exists) and
   `DecafFieldError` (exists) render the chrome
2. `DecafMathInput` (door 1) renders `<math-field>` with `id`, `data-size`, the math size slot and
   `mathInputTheme.field`, the input-field focus/base classes, `aria-label` fallback, `aria-invalid`,
   `aria-describedby` and the translated hint, then starts the lazy `import("mathlive")` effect (door 2)
3. after the import settles (or rejects), the sync helpers (door 2) push the value with the initial forced command
   path and skip later no-op writes, pin `placeholder` (translated when `translatable`), `readOnly`
   (`disabled || readonly`) and `mathVirtualKeyboardPolicy="manual"`; `input`/`change`/`blur`/`focus` events emit
   `onValueChange` plus `onInput`/`onChange`/`onBlur`/`onFocus` and `node.emit`
4. `virtual-keyboard.ts` (door 3) reads `window.mathVirtualKeyboard`, binds its three events and the window Escape
   capture listener, remembers the focused `<math-field>`, injects/updates the body-level close button and positions
   it from `boundingRect`
5. the component effects re-sync placeholder, attributes and close-button label on language change, close the keyboard
   on unmount and on a React Router location change, and return focus to the math field on close-button click or
   Escape
6. `math-input.css` and `math-keyboard.css` (door 4) style the `math-field` shadow parts/custom properties and the
   body-level close button; `scripts/bundle-styles.mjs` (exists, W3) concatenates them into `lib/math/styles.css`,
   exported as `./math/styles.css` (door 4)
7. `register-math.ts` (door 5) exports `registerMathComponents()`, which registers `ngx-decaf-math-input` as
   `DecafMathInput` with kind `field`; `src/math/public-api.ts` exports the component, props, theme and registration
8. out: the browser renders the `<math-field>` and the optional body close button; edits call the host callbacks and
   `node.emit`; nothing persists

```mermaid
flowchart TD
    A["Host props + IFormFieldBaseProps (exists)"] -->|1| B["DecafMathInput (door 1)"]
    C["useRgxField / useRgxBase / useTranslate (exists)"] -->|1| B
    B -->|1| D["DecafLabel + DecafFieldError (exists)"]
    B -->|2| E["<math-field> host + lazy import('mathlive') (door 2)"]
    E -->|3| F["syncValue + syncAttributes (door 2)"]
    B -->|3| G["onValueChange / onInput / onChange / onBlur / onFocus + node.emit (exists)"]
    B -->|4| H["virtual-keyboard.ts (door 3)"]
    H -->|4| I["window.mathVirtualKeyboard + body close button (exists)"]
    B -->|5| J["language / unmount / React Router location effects (exists)"]
    J -->|5| H
    B -->|6| K["math-input.css + math-keyboard.css (door 4)"]
    K -->|6| L["lib/math/styles.css + ./math/styles.css export (door 4)"]
    B -->|7| M["register-math.ts registerMathComponents (door 5)"]
    M -->|7| N["RgxRenderingEngine.registerComponent (exists)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | the legacy controlled `MathInput` with inline `FIELD_STYLE` and the `MathInputComponent`/`RgxMathInput` aliases become one `DecafMathInput` component with the for-angular inputs, `theme`, `size` default `large`, form-field callbacks and a `ngx-decaf-math-input` field registration |
| component contract | `src/math/components/math-input/MathInput.tsx` is deleted; `DecafMathInput.tsx`, `theme.ts`, `virtual-keyboard.ts`, `math-input.css`, `math-keyboard.css`, `README.md` and `DecafMathInput.stories.tsx` replace it |
| entry surface | `src/math/public-api.ts` exports `DecafMathInput`, `DecafMathInputProps`, `mathInputTheme`, `IMathInputTheme`, `IMathfieldElementLike` and `registerMathComponents`; the old alias names leave (W6) |
| callers and readers | `demo/pages/MathPage.tsx` imports `DecafMathInput`, passes `onValueChange` instead of the legacy string `onChange`; `tests/unit/math.spec.tsx` is replaced by `tests/unit/components/math-input.spec.tsx`; `tests/unit/math-ssr.spec.tsx` and `tests/integration/math-packaging.spec.ts` move to the new names; `src/math/README.md` documents the new API |
| shared files (W3, last commit) | `scripts/bundle-styles.mjs` adds the math stylesheet bundle; `package.json` adds `./math/styles.css`; nothing under `src/lib/` changes |
| dependency boundary | no new dependency: `mathlive` stays the optional peer loaded lazily; `react-router-dom` is already a required peer (R05) and is read through its context hooks inside the router effect |
| stored data | nothing - the component holds only the controlled LaTeX value and transient body-level close-button DOM painted while the MathLive keyboard is visible |

Data: none - the component renders a controlled LaTeX value, emits callbacks/`node.emit` and creates a transient
`document.body` close button while the singleton keyboard is visible; no persisted entity, schema, storage key or
repository record changes.

## Surface

None - no HTTP route. The exported TypeScript surface of `@decaf-ts/for-react/math` (component, props, theme,
registration and stylesheet export) is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Component folder, names, tag, aliases and stories | `src/math/components/math-input/{DecafMathInput.tsx,theme.ts,virtual-keyboard.ts,math-input.css,math-keyboard.css,README.md,DecafMathInput.stories.tsx}`, specs at `tests/unit/components/math-input.spec.tsx`, `math-contract.spec.tsx`, `math-theme-parity.spec.ts`; tag `ngx-decaf-math-input`; story set Default, Empty, Disabled, Sizes, States, CallerClasses (name `Caller classes`), DarkMode, ThemeOverride; `MathInput.tsx` deleted and `MathInput`, `MathInputComponent`, `RgxMathInput` removed | Keeping the legacy `MathInput`/`RgxMathInput` aliases or the inline `FIELD_STYLE`: violates AD-005/AD-015, W6 (no alias for a renamed component) and C2/C4; the tag collides and the component has no theme/README/story |
| 2. Props, controlled value, callbacks and theme | `DecafMathInputProps extends IFormFieldBaseProps` plus `theme?: ThemeOverride<IInputFieldTheme & IMathInputTheme>` and `size?: InputFieldSize` (default `"large"`); `value` is the controlled LaTeX model (`unknown`, string in normal use), writes report `onValueChange(value)`, `onInput({value,event})`, `onChange({value,event})`, `onBlur(event)`, `onFocus(event)` and `node.emit`; `resolvedTheme` merges `{...inputFieldTheme, ...mathInputTheme}` with the override; `theme.ts` exports `IMathInputTheme`, `mathInputTheme` (`field: 'block'`, size floors `min-h-[calc(var(--dcf-control-height)-0.25rem)]`, `min-h-[calc(var(--dcf-control-height)+0.25rem)]`, `min-h-[calc(var(--dcf-control-height)+0.75rem)]`) and `IMathfieldElementLike` with only `import type` lines | Legacy signature `onChange(value: string)` only, no form-field props, or `forwardRef`/class inheritance from `DecafInputField`: violates E7/C6/E8/C9 and the reference inputs; React function components cannot inherit and `DecafInputField` renders a native `<input>` |
| 3. Lazy MathLive load and sync contract | Dynamic `import("mathlive")` starts in a mount effect once per component lifetime, is released on unmount and swallows failures (field stays inert); initial sync forces `executeCommand('selectAll')` then `['insert', next]` or `deleteAll`, then `field.value = next`, falling back to `field.value` when `executeCommand` is absent; later value writes skip when equal; attributes pin `placeholder` (translated when `translatable`), `readOnly = disabled \|\| readonly`, `mathVirtualKeyboardPolicy = 'manual'`; SSR emits only `<math-field>` and evaluates no MathLive code | Importing MathLive at module load or assigning `.value` alone for the initial value: breaks the optional-peer/SSR boundary the current packaging tests pin and leaves the rendered formula blank in MathLive 0.111 (reference spec "renders the initial value even when MathLive already holds the same value") |
| 4. Virtual keyboard helper, focus and styling delivery | `virtual-keyboard.ts` exports `MATH_KEYBOARD_CLOSE_CLASS = 'dcf-math-keyboard-close'`, `MATH_KEYBOARD_CLOSE_LABEL_KEY = 'component.math_input.keyboard_close'`, `IMathVirtualKeyboard`, `getMathVirtualKeyboard`, `rememberMathFieldFocus`, `forgetMathKeyboardFocus`, `removeMathKeyboardCloseButton`, `hideMathVirtualKeyboard`, `syncMathKeyboardCloseButton`; the close button is a body sibling of `.ML__keyboard`, positioned by `--_dcf-math-keyboard-close-top/right`, with `type="button"`, translated `aria-label`/`title`, `aria-keyshortcuts="Escape"` and focus return; `math-input.css`/`math-keyboard.css` are flattened from the reference SCSS using palette variables only, bundled into `lib/math/styles.css` and exported as `./math/styles.css`; route close uses `useInRouterContext` plus a `useLocation` effect in a child | Putting the close button inside `.ML__keyboard` (MathLive refocuses the field when focus enters the panel), an inline-only style with no `::part`/custom-property overrides (the formula typography, padding and toggle centering cannot be expressed there), or an Angular-style `NavigationStart` subscription (no Angular router in React) |
| 5. Registration and entry exports | `src/math/register-math.ts` exports `registerMathComponents()`, idempotently calling `RgxRenderingEngine.registerComponent('ngx-decaf-math-input', DecafMathInput, { kind: 'field' })`; `public-api.ts` exports exactly `DecafMathInput`, `type DecafMathInputProps`, `mathInputTheme`, `type IMathInputTheme`, `type IMathfieldElementLike`, `registerMathComponents`; no registration side effect on import | `@Dynamic()`-style import side effect or adding the tag to `registerDefaultComponents()`: E2 requires explicit per-entry registration, and `registerDefaults` is R16's shared file outside R20 ownership |

## Criteria

Every component is a function component with no `forwardRef`, renders under `StrictMode` and on the server without
`window`. Test names in `checks.md` are the names the specs must use.

### S1: `DecafMathInput` component (P1)

**Acceptance Criteria**

1. The `src/math/components/math-input/` folder SHALL contain `DecafMathInput.tsx`, `theme.ts`,
   `virtual-keyboard.ts`, `math-input.css`, `math-keyboard.css`, `README.md` and `DecafMathInput.stories.tsx`;
   `theme.ts` SHALL export `IMathInputTheme`, `mathInputTheme` and `IMathfieldElementLike` with only `import type`
   lines, and `mathInputTheme` SHALL deep-equal the for-angular reference at `80bb2db4`; the stories SHALL expose
   Default, Empty, Disabled, Sizes, States, CallerClasses (`Caller classes`), DarkMode and ThemeOverride;
   `registerMathComponents()` SHALL register `ngx-decaf-math-input` as `DecafMathInput` with kind `field` and be
   idempotent; `MathInput.tsx` and the `MathInput`/`MathInputComponent`/`RgxMathInput` names SHALL be removed from
   `src/math`, `public-api.ts` and callers.
2. The component SHALL accept `DecafMathInputProps`, which extends `IFormFieldBaseProps` and adds `theme?: ThemeOverride<IInputFieldTheme & IMathInputTheme>`
   and `size?: InputFieldSize` defaulting to `"large"`; the resolved theme SHALL merge `{...inputFieldTheme,
   ...mathInputTheme}` with the one-level override; the component SHALL render the optional `DecafLabel`
   (`for={inputId}`, `required`), the group wrapper, one `<math-field>` with `id`, `data-size={size}`, the size slot
   plus `mathInputTheme.field` plus the base input utilities and focus tokens (`focus:outline-hidden`, `focus:ring-3`,
   `focus:ring-primary-500/20`, `focus:border-primary-500`, `dark:focus:border-primary-300`) plus `className`, the
   translated `aria-label` `component.math_input.field` when no `label` is set, `aria-invalid="true"` while error,
   `aria-describedby` from `resolveDescribedBy`, and the translated hint with the helper id while `hint || helperText`;
   every `mathInputTheme` leaf SHALL change in the DOM through `expectThemeOverrideRendered` and no unknown engine
   prop SHALL reach a DOM attribute.
3. WHEN the `<math-field>` emits `input` THEN the component SHALL read `event.target.value` (empty string for a
   non-string or null target), call `setValue`, `onValueChange(value)`, `onInput({ value, event })`,
   `node.emit("inputEvent", detail)` and `onListenEvent`; WHEN it emits `change` THEN it SHALL call `setValue`,
   `onValueChange`, `onChange({ value, event })` and `node.emit("changeEvent", detail)`; WHEN it emits `blur` or
   `focus` THEN it SHALL call the matching `onBlur`/`onFocus` and `node.emit("blurEvent"|"focusEvent", event)`; no
   callback SHALL throw when omitted.
4. WHEN `value` arrives from props or the bound control THEN the component SHALL write it only when it differs from
   the field's current value; on the first sync after MathLive settles it SHALL force the rendered value through
   `executeCommand('selectAll')` followed by `executeCommand(['insert', next])` when non-empty or
   `executeCommand('deleteAll')` when empty, then assign `field.value = next`, and when `executeCommand` is absent it
   SHALL assign `field.value = next`; a non-string value SHALL normalize to `""`; a repeated equal value SHALL
   perform zero writes.
5. WHEN MathLive settles or placeholder, disabled, readonly, translatable or language changes THEN the component SHALL update field attributes: `field.placeholder` SHALL be the `translate(placeholder)` value when `translatable` is true
   and an unknown literal otherwise, `field.readOnly` SHALL equal `disabled || readonly`, and
   `field.mathVirtualKeyboardPolicy` SHALL equal `"manual"`; the accessible name and hint SHALL re-resolve in the new
   language without remounting.
6. WHEN the media service switches the color scheme THEN the `<math-field>` class list SHALL contain
   `dcf-palette-dark` in dark and omit it in light, and when `enableDarkMode` is `false` the dark class SHALL stay
   absent in both schemes.
7. The component SHALL run `import("mathlive")` at most once per component lifetime, start it in a mount effect,
   release it on unmount and swallow a rejection so the field stays inert with no throw; server rendering SHALL emit
   the `<math-field>` host without `window`/`document` and without evaluating MathLive.
8. WHEN the field renders with `operation="read"`, `operation="delete"` or `readonly` THEN `field.readOnly` SHALL be
   `true` and the component SHALL keep the `<math-field>` editable-control markup; WHILE the field is invalid outside
   a `crud-field` host it SHALL render `DecafFieldError` with the error text and error id, and while inside a
   `crud-field` host it SHALL not duplicate that element; every rendered id SHALL be instance-unique and linked by
   `aria-describedby` in caller, error, helper order.

### S2: virtual keyboard (P1)

**Acceptance Criteria**

9. The `virtual-keyboard.ts` module SHALL export `MATH_KEYBOARD_CLOSE_CLASS`, `MATH_KEYBOARD_CLOSE_LABEL_KEY`,
   `IMathVirtualKeyboard`, `getMathVirtualKeyboard`, `rememberMathFieldFocus`, `forgetMathKeyboardFocus`,
   `removeMathKeyboardCloseButton`, `hideMathVirtualKeyboard` and `syncMathKeyboardCloseButton`; every helper SHALL be
   a no-op (`undefined`/`null`/return) when `window` or `document` is absent, and `getMathVirtualKeyboard()` SHALL
   return `undefined` when the singleton lacks `hide`, `addEventListener` or `removeEventListener`.
10. WHEN MathLive settles and `window.mathVirtualKeyboard` exists THEN the component SHALL subscribe
    `before-virtual-keyboard-toggle`, `virtual-keyboard-toggle` and `geometrychange` on it once and add a capture
    `keydown` listener on `window`; WHEN it unmounts THEN it SHALL hide the visible keyboard, remove the close
    button, detach all three keyboard listeners (listener count `0`) and the window listener.
11. WHEN the keyboard opens and `.ML__keyboard` exists THEN `syncMathKeyboardCloseButton(label)` SHALL inject one
    `document.body` sibling `<button type="button" class="dcf-math-keyboard-close">` with `aria-label` and `title`
    equal to the translated `component.math_input.keyboard_close` text, `aria-keyshortcuts="Escape"` and non-empty
    text content, reuse the existing button on repeat calls, and set `--_dcf-math-keyboard-close-top` and
    `--_dcf-math-keyboard-close-right` from the keyboard `boundingRect` and viewport width; WHEN the language
    changes THEN the existing button label and title SHALL update to the new translation; clicking the button SHALL
    hide the keyboard and return focus to the remembered `<math-field>`.
12. WHEN Escape is pressed with the keyboard visible THEN the capture listener SHALL prevent default, stop
    propagation, hide the keyboard, remove the close button and return focus to the remembered `<math-field>`; with
    the keyboard hidden or for any other key it SHALL change nothing; `forgetMathKeyboardFocus()` SHALL clear the
    remembered target on hide so a later close does not focus a stale field.
13. WHEN the React Router location changes while the keyboard is visible THEN the component SHALL hide the
    keyboard and remove the close button without unmounting; outside a router context the component SHALL render
    without reading a location or throwing.

### S3: styles, entry surface, migration and gates (P1)

**Acceptance Criteria**

14. The `math-input.css` sheet SHALL read every `--dcf-math-*` property with its token-derived default
    (`--dcf-math-font-size-small`/`default`/`large`, `--dcf-math-padding-block`/`inline`,
    `--dcf-math-toggle-size`/`gap`), make the host a column flex container that centers MathLive's wrapper, keep
    `::part(container)` relative with `min-height: 0` and right padding reserving `2 * toggle + 2 * gap`, position
    `::part(menu-toggle)` and `::part(virtual-keyboard-toggle)` absolutely at `top: 50%` with `translateY(-50%)` and
    their right offsets, set `--ML__static-fonts: true`, import `mathlive/fonts.css`, carry dark palette overrides,
    add no second focus outline/box-shadow and use no hex/`rgb(`/`hsl(` color literal; `math-keyboard.css` SHALL
    style `.ML__keyboard .MLK__toolbar` right padding and `.dcf-math-keyboard-close` as fixed, at least 32px, primary
    palette with visible `:focus-visible` outline; `scripts/bundle-styles.mjs` SHALL write `lib/math/styles.css` and
    `package.json` SHALL export `./math/styles.css`.
15. The math entry SHALL export from `src/math/public-api.ts` the names `DecafMathInput`, `type DecafMathInputProps`, `mathInputTheme`,
    `type IMathInputTheme`, `type IMathfieldElementLike` and `registerMathComponents`, and SHALL expose neither the
    removed aliases nor any MathLive type; `src/math/README.md` SHALL document the new props, callbacks,
    registration, virtual-keyboard behavior, stylesheet import and the optional `mathlive` peer.
16. The demo SHALL import and render `DecafMathInput` with `onValueChange` in `demo/pages/MathPage.tsx`; `tests/unit/math.spec.tsx`
    SHALL be removed after its cases move to `tests/unit/components/math-input.spec.tsx`; `tests/unit/math-ssr.spec.tsx`
    and `tests/integration/math-packaging.spec.ts` SHALL assert the new export names and `DecafMathInput.cjs` artifact;
    `tests/unit/components/math-theme-parity.spec.ts` SHALL deep-equal `mathInputTheme` to the for-angular reference
    at `80bb2db4`; no `MathInputComponent` or `RgxMathInput` reference SHALL remain in `src/` or `tests/`.
17. WHEN the row is delivered THEN the row SHALL pass every gate: `npm run lint`, `npx tsc --noEmit -p tsconfig.json`,
    `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`,
    `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`, `npm run build-storybook` and
    `npm run build:demo` SHALL each exit 0; the five POLICY S2 specs SHALL stay green; the Storybook visual check
    SHALL open the `DecafMathInput` stories in light and dark at 375 px and 1280 px and its result SHALL be recorded
    in `REPORT.md` with no committed screenshots.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rebuilding the demo on the new shell, routes and pages | R33 owns the demo rebuild; R20 changes only the `demo/pages/MathPage.tsx` import and call (W2) to keep the build green |
| Updating the root `README.md` and `workdocs/5-HowToUse.md` prose | R33 owns the program docs; R20 updates `src/math/README.md` only and leaves the root docs to R33 (`workdocs/*.md` is W3 shared) |
| Any `src/lib/**` file, including `register-defaults.ts`, `public-apis.ts`, the barrels and the legacy `Rgx*Directive` classes | Other rows (R13-R16) own them; the math entry exports its own registration (E2) and composes R02/R10 files unchanged |
| Angular-only cases of the reference spec (TestBed creation, `IDecafComponent` Angular signals, Angular `TranslateService`/`onLangChange` subscription) | React has no Angular TestBed/signals; the equivalent React props/hooks, `StrictMode`/SSR and language-change re-render are proven instead and the substitution is listed in `REPORT.md` |
| Adding or upgrading dependencies or changing the optional peer set | `mathlive@^0.111.1` is already the optional peer and `react-router-dom >=7.15 <8` is already a required peer (R05); none changes |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` | The planning task allows only this row's spec folder; no for-angular source path changed on the R20 paths (`evidence/reference-delta.md`) |
| `src/diagrams/**`, `src/agent/**` and the other `src/<entry>/` folders | Out of the program (AD-010, W8) or other rows |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Roadmap dependency on R16 | R20 starts now concurrently with R13-R15/R16 | The row owns only `src/math/**` plus its specs and the W2 demo caller; it consumes only committed R02/R05/R10 files (`useRgxField`, `useRgxBase`, `DecafLabel`, `DecafFieldError`, `inputFieldTheme`, `mergeTheme`, `RgxRenderingEngine.registerComponent`) and no R16-removed symbol; the owner authorized independent component rows concurrently (`evidence/PLAN.md`) | y - owner authorization |
| Virtual keyboard route close | `useInRouterContext()` plus a child `useLocation()` effect closes the keyboard on location change | React Router exposes no `NavigationStart` event; `popstate` misses `pushState` navigation. `react-router-dom` is already a required peer (R05) and the context guard keeps the component safe outside a router | n - flagged for review |
| Styling delivery | Flattened `math-input.css`/`math-keyboard.css` ported from the reference SCSS, bundled as `lib/math/styles.css` and exported `./math/styles.css` | `::part()` rules, `--dcf-math-*` overrides, body-level `.dcf-math-keyboard-close` and `mathlive/fonts.css` are outside Tailwind utilities; `kanban`/`cron`/`calendar` entries already ship `styles.css` through `bundle-styles.mjs` | n - flagged for review |
| MathLive font stylesheet | `math-input.css` starts with `@import "mathlive/fonts.css"` and sets `:root { --ML__static-fonts: true; }`; consumers import `@decaf-ts/for-react/math/styles.css` | Matches the reference note that the component loads fonts itself while `mathlive` stays an optional peer installed only by math consumers; the entry stylesheet is the documented import (E13/P2 pattern) | n - flagged for review |
| Callback mapping and legacy signature | E8 mapping: `value` + `onValueChange`, `onInput({value,event})`, `onChange({value,event})`, `onBlur`, `onFocus`, `onListenEvent`; legacy `onChange(value: string)` removed and `demo/pages/MathPage.tsx` updated | POLICY E8/C6 define the output mapping; version 0.0.1 has no dependent package and W6 forbids aliases | y - POLICY E8/W6 |
| Theme composition | `theme?: ThemeOverride<IInputFieldTheme & IMathInputTheme>`, resolved as `mergeTheme({ ...inputFieldTheme, ...mathInputTheme }, theme)` | Matches the reference `resolvedTheme` merge and the R10 input-field slots the math template uses | y - reference component |
| Virtual keyboard module visibility | `virtual-keyboard.ts` stays internal (not re-exported from `public-api.ts`); specs import the source module | The reference `public-api.ts` exports only the component and theme; no consumer needs the helper types | y - reference public API |
| Reference commit | Reference for this row is `80bb2db4`; `git diff b618a724..80bb2db4 -- src/math src/assets/theme/utils/math-keyboard.scss` is empty | Branch moved 88 commits; no R20 reference path changed (`evidence/reference-delta.md`) | y - evidence |
| Test runner and spec location | Jest + React Testing Library; `tests/unit/components/math-input.spec.tsx`, `math-contract.spec.tsx`, `math-theme-parity.spec.ts`, updated `math-ssr.spec.tsx` and `math-packaging.spec.ts`; `vitest` is reference only | AGENTS.md collects only `tests/`; the program keeps Jest | y - POLICY/AGENTS.md |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules, the task authorization and the assumptions above.

## Differences from the source

- `DecafMathInput` is a React function component composing `useRgxField`, `useRgxBase`, `DecafLabel` and
  `DecafFieldError` instead of extending `DcfInputFieldComponent` by class inheritance; the inherited inputs,
  defaults and events map to props and callbacks (E4/E7/E8).
- The reference template renders the `<math-field>` for read-only values and lets `crud-field` draw the error; the
  React component sets `field.readOnly` for `disabled || readonly` and renders `DecafFieldError` only when standalone
  (mirroring `DecafInputField` accessibility ids).
- Route navigation close uses React Router context (`useInRouterContext` + `useLocation`) instead of the Angular
  `NavigationStart` subscription; language re-sync uses the `useRgxBase`/`useTranslate` snapshot instead of
  `TranslateService.onLangChange`.
- Styling ships as plain CSS files (`math-input.css`, `math-keyboard.css`) bundled to `./math/styles.css`; the
  keyboard close button CSS reads palette CSS variables without the reference SCSS hex fallbacks.
- Registration is the explicit exported `registerMathComponents()` (E2) with no `@Dynamic()` side effect; no MathLive
  type reaches the public API (`IMathfieldElementLike` stays structural).
- Tests are Jest/RTL; the Angular-only reference cases are replaced by React equivalents and recorded in `REPORT.md`.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, S1-S2, P1-P3, W1-W8, row gates
- [STATE.md](../../STATE.md) - AD-001, AD-002, AD-004, AD-005, AD-006, AD-008, AD-009, AD-013, AD-014, AD-015
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R20 (`math`) and the owner's parallel-row
  authorization in `prompts/for-react-r20-parallel-plan.md`
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R20 target `src/math/`, reference `src/math/`
- for-angular `80bb2db4` (read-only): `src/math/{public-api.ts,README.md,ng-package.json}`, `src/math/components/math-input/{math-input.component.ts,math-input.component.html,math-input.component.scss,math-input.component.spec.ts,math-input.stories.ts,math-input.stories.spec.ts,theme.ts,virtual-keyboard.ts,README.md}`, `src/assets/theme/utils/math-keyboard.scss`, `src/lib/i18n/data/{en,pt}.json` (`component.math_input`)
- for-react today: `src/math/**`, `tests/unit/math.spec.tsx`, `tests/unit/math-ssr.spec.tsx`, `tests/integration/math-packaging.spec.ts`, `demo/pages/MathPage.tsx`, `src/lib/components/form-elements/{input-field,label,error-message}/**`, `src/lib/hooks/{useRgxField,useRgxBase}.ts`, `src/lib/components/form-elements/form-field-props.ts`, `src/lib/shared/theme-testing.ts`, `src/lib/engine/ComponentRegistry.ts`, `src/lib/utils/helpers.ts`
- `workdocs/ai/specs/features/math/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PROPOSALS.md`, `PLAN.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every skill that suits this
row, from the global catalog and the for-angular reference skills:

- `decaf-react-component` - folder layout, theme, props/callbacks, README, story and spec pattern for `DecafMathInput`.
- `spec-lean` - plan, checks, proofs and slice discipline.
- `typescript` - typed props, theme interfaces, virtual-keyboard structural interfaces and barrels.
- `context7-mcp` - current React 19 (`useEffect`, `useId`, refs, `StrictMode`, SSR), React Router 7 context hooks and
  MathLive 0.111 (`<math-field>`, custom properties, parts, virtual keyboard events) facts before writing them.
- for-angular `decaf-angular-component` - component folder layout, `theme.ts`, README and naming rules (reference).
- for-angular `decaf-angular-styling` - tokens, dark variant, `--dcf-control-height` sizing, custom properties (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the component and helper.
- `frontend-design` - craft pass; the analog and kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for the math field, label association, error/hint ids, keyboard close
  button, Escape dismissal and focus return.
- `security-check` - review of body-level DOM injection, attributes and textContent sinks (S1/S2).
- `playwright-cli` and `playwright-tests` - Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 6
- Justification: one rewritten React component with an imperative MathLive custom-element lifecycle (lazy import,
  forced initial command sync, attribute/placeholder/language/dark sync, event mapping), a ported virtual-keyboard
  helper with body-level close button, Escape and route close, two small CSS sheets and an entry stylesheet bundle
  export, one field registration, entry exports/barrel updates, caller and legacy-test migration, plus contract,
  parity, SSR and packaging specs; no data migration and no new dependency.

## Regression test

required: the new `tests/unit/components/math-input.spec.tsx` guards the controlled value/command sync, event
callbacks, attribute/language/dark sync, error/readonly branches and virtual-keyboard close-button/Escape/focus/teardown
behaviour; `tests/unit/components/math-contract.spec.tsx` guards the entry surface, removed aliases, folder files,
`StrictMode`/SSR rendering and idempotent `ngx-decaf-math-input` field registration; `math-theme-parity.spec.ts` guards
`mathInputTheme` parity; the updated `tests/unit/math-ssr.spec.tsx` and `tests/integration/math-packaging.spec.ts`
guard the SSR inert host, lazy `mathlive` require and `./math` export contract; `npm run build:prod && npm run
test:lib`, `npm run build-storybook` and `npm run build:demo` guard the emitted package surface, the entry stylesheet,
the stories and the migrated demo. `checks.md` C15-C17 are the checks whose proofs include those guards.
