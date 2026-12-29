# REPORT - R10 form-elements-text

**Base commit:** 80dcbe743134afb9738a7dc55fd5213ea2625d6f

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 must land first because every component imports the shared `InputFieldSize` type and
  the `form-field-props.ts` helpers; the two presentation elements (`DecafLabel`, `DecafFieldError`) come next because
  the field components compose them; S6 is the last commit and carries the W3 barrel/registration/surface edits on
  top of the branch tip.
- **Independent workstreams:** after S1, S2 (input and password), S3 (text area and range), S4 (pin and pin modal)
  and S5 (checkbox and radio) touch disjoint folders; the task page requires a single thread and no subagents, so the
  implementer runs the slices in order.
- **Shared mutable state:** `src/lib/shared/types.ts` (InputFieldSize), `src/lib/components/index.ts`,
  `src/lib/components/register-defaults.ts`, `src/lib/public-apis.ts`, `tests/unit/surface.spec.ts`,
  `tests/unit/rendering.spec.tsx`; one writer, S6 serialises the shared edits.
- **Smallest safe decomposition:** one implementer, six slices matching `checks.md` (S1 foundation; S2 input/password;
  S3 text area/range; S4 pin/pin modal; S5 checkbox/radio; S6 parity/contract/registration/gates).

## Decision

Chosen lens: **P2 - at the boundary** for all four shape choices (`evidence/PROPOSALS.md`). The shared props and
described-by/override/value-match rules live in `src/lib/components/form-elements/form-field-props.ts`; the native
input text stays the single writer for `DecafInputField` with a shared `matchesFieldValue` rule; `error`/`success`
are explicit optional overrides (`undefined` uses the hook-derived state) and `presentModalPin` builds on the R09
`presentModal`. The change admitted more than one valid shape, so the proposals were written and judged before the
criteria were written.

- A-P2 (shared `form-field-props.ts` helpers) won; A-P1 (per-component copies) lost: 8 copies of the id-join rule
  drift; A-P3 (extend R03 hooks) lost: edits R03-owned code and the join needs component-level flags.
- B-P2 (DOM single writer for `DecafInputField` plus `matchesFieldValue`) won; B-P1 (controlled number input with a
  draft) lost: two writers to reconcile; B-P3 (all text inputs uncontrolled) lost: more surfaces than needed.
- C-P2 (optional explicit `error`/`success` overrides) won; C-P1 (derived only) lost: loses the for-angular inputs and
  the clearing case; C-P3 (effect-mirrored booleans) lost: duplicates hook state and risks StrictMode desync.
- D-P2 (`presentModalPin` on the R09 `presentModal`) won; D-P1 (own overlay host) lost: duplicates the host; D-P3
  (new `presentModalWithResult` in R09 helper) lost: edits an archived row's module for one caller.

DECISION FLAGGED FOR REVIEW: `presentModalPin` default call returns the presented `IDecafModal` adapter vs an
unpresented modal like Angular's `IonModal` - the R09 `presentModal` mounts and presents and the adapter still
exposes `present`/`cancel`/`confirm`; the default `awaitDismiss: false` contract is kept with the presented adapter.

DECISION FLAGGED FOR REVIEW: `error`/`success` prop defaults are `undefined` (hook-derived) vs the Angular `false` -
an explicit boolean must be distinguishable to allow `error={false}` to clear a control-derived error.

DECISION FLAGGED FOR REVIEW: R10 field components accept `onListenEvent` and forward outputs as
`{ name, component, ...detail }` vs relying on a renderer sink - the R09 modal bridge provides the callback for modal
children (pin) and R12 owns the new renderer.

DECISION FLAGGED FOR REVIEW: `DecafPin` exposes `DecafPinHandle { reset, focusOnField }` through the React 19 `ref`
prop and `DecafCheckbox` keeps `toggleChecked`/`setChecked` internal (driven by props and clicks) vs exposing ref
methods for every Angular template method - only pin callers need imperative methods.

## Complexity

- Score: 9
- Justification: nine React form element components with themes, READMEs, stories and specs, the shared field-binding
  helper module, one imperative modal helper, three ported stylesheets, the `InputFieldSize` shared type, the
  registration/barrel/surface updates and the parity/contract specs; 13 one-way doors, 47 checks and about 55 changed
  files; wide UI/accessibility/dark/form-binding surface with no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
`tests/unit/engine/core/exports.spec.ts` and `tests/unit/styling/styles-bundle.spec.ts` guard the root surface, the
registered tags, the stylesheet walker, the shared form hooks and the R06 pattern this row extends; the POLICY S2
specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`) guard the sanitizer and URL sinks; the new
`tests/unit/components/{label,field-error,input-field,password-field,text-area,pin,pin-modal,checkbox,radio,range}.spec.tsx`,
`form-elements-contract.spec.tsx` and `form-elements-theme-parity.spec.ts` guard the nine component contracts, the
shared helpers, the modal helper, the registry entries and the theme parity with for-angular;
`npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface, the bundled
stylesheet and the stories.

## Baseline gates

All green at base `80dcbe743134afb9738a7dc55fd5213ea2625d6f` (see `evidence/baseline-gates.md`): `npm run lint` exit 0;
`npx tsc --noEmit -p tsconfig.json` exit 0; `npm run test:all` 245 suites / 3334 tests passed; `npm run build:prod`
exit 0 and `npm run test:lib` `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`;
`npm run test:circular` exit 0; `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
`ok: 34 rows, 357 for-angular sources, 25 contracts`.

## Tokens

- planner: not available
- implementer: not available

## Implementer report

### Scope

Implemented slices S1 to S3 of R10 (`form-elements-text`) on branch `DECAF-895_newForReact`.
S4 to S6 remain for a later run.

### Slice commits

| Slice | Commit | Summary |
| --- | --- | --- |
| S1 | `36efbf0` | shared `InputFieldSize`, `form-field-props.ts`, `label`, `error-message`, contract/parity/label/field-error specs |
| S2 | `345a203` | `input-field`, `password-field`, their themes/stories/READMEs/specs and contract/parity updates |
| S3 | `5508b47` | `text-area`, `range` (with `range.css`), their themes/stories/READMEs/specs and contract/parity updates |

### What was built

- `src/lib/shared/types.ts`: `InputFieldSize = "small" | "default" | "large"`.
- `src/lib/components/form-elements/form-field-props.ts`: `IFormFieldBaseProps`,
  `IFormSelectorFieldBaseProps`, `resolveDescribedBy`, `matchesFieldValue`,
  `effectiveError`, `effectiveSuccess`.
- `label/`: `DecafLabel` (translated `label || text` as text, `for`/`htmlFor`, children,
  required marker, caller classes, dark palette class, theme override).
- `error-message/`: `DecafFieldError` (`role="alert"`, `errorId`, wrapper/text theme slots,
  `dcf-error-message`, ported `error-message.css`).
- `input-field/`: `DecafInputField` (editable/read-only branches, mapped attributes, ARIA
  contract, single-writer native text, picker-type clear button, shared error/hint and
  described-by join, `onListenEvent` forwarding, dark palette class).
- `password-field/`: `DecafPasswordField` (merged input+password theme, masked input,
  show/hide toggle with translated labels, masked read-only branch, no clear button).
- `text-area/`: `DecafTextArea` (rows/cols, declared-only `autoGrow`, autofocus effect,
  hook element classes plus dark class, read-only branch with `whitespace-pre-wrap`).
- `range/`: `DecafRange` (native range, label/required mark or fallback aria label,
  `effectiveValue`/`fillPercent` with midpoint fallback, readout, error/hint contract,
  `range.css` flattened from the reference SCSS, bound-control tracking without writes).
- Specs: `tests/unit/components/{label,field-error,input-field,password-field,text-area,range}.spec.tsx`,
  `form-elements-contract.spec.tsx` (helpers, pattern files, type-only themes, StrictMode/SSR,
  no `forwardRef`/sink, frozen props, `onListenEvent`, shipped catalog keys, ported CSS) and
  `form-elements-theme-parity.spec.ts` (deep equality with `../for-angular` at `8d9202f1`).
- Data shape: none (components render props and in-memory R03 controls; no stored schema or
  key changes).

### Proofs run (verbatim results)

Scoped S1 run (`NODE_ENV=test npx jest --watchman=false --verbose --runInBand
tests/unit/components/{form-elements-contract,label,field-error}.spec.tsx
tests/unit/components/form-elements-theme-parity.spec.ts`, Time: 0.876 s):

```
PASS tests/unit/components/label.spec.tsx
  ✓ renders label text from label or text as text never as markup
  ✓ sets the htmlFor attribute when for is provided and omits it when empty
  ✓ renders the required asterisk with the theme requiredMark slot and aria-hidden when required
  ✓ applies className to the label element with the default classes
  ✓ renders children beside the display label span
  ✓ overrides every theme slot through the theme prop
PASS tests/unit/components/field-error.spec.tsx
  ✓ renders nothing when error is empty
  ✓ renders the error with role alert errorId and the wrapper and text slots
  ✓ applies caller className to the wrapper beside dcf-error-message
  ✓ overrides every theme slot through the theme prop
PASS tests/unit/components/form-elements-contract.spec.tsx
  ✓ exports InputFieldSize from the shared types and the public api
  ✓ resolves described-by ids in caller error helper order without duplicates
  ✓ matches field values with string equality empty equivalence and number-only numeric equivalence
  ✓ applies explicit error and success overrides over control-derived state
  ✓ ships the ported stylesheets beside their components
  ✓ renders every R10 component under StrictMode and on the server without window
PASS tests/unit/components/form-elements-theme-parity.spec.ts
  ✓ matches every R10 theme constant to the for-angular reference
Test Suites: 4 passed, 4 total
Tests:       22 passed, 22 total
```

Scoped S2 run (input-field, password-field, contract, parity, Time: 1.133 s):

```
PASS tests/unit/components/input-field.spec.tsx
  ✓ renders the label and the editable input with the mapped attributes
  ✓ renders the readonly branch with a masked password value and a dash for empty
  ✓ announces required with aria-required and never adds the native required attribute
  ✓ combines described-by ids and renders one shared field error keeping the helper
  ✓ renders the helper id last and skips its own error inside a crud-field host
  ✓ applies disabled error and default classes with the size slot and dark class
  ✓ renders the clear button only for clearable types with a value enabled and not disabled
  ✓ clears the value and the control when the clear button is clicked
  ✓ keeps the typed text as the single writer for partial numbers and leading zeros
  ✓ updates the displayed text when value changes from code or the control
  ✓ emits input change blur and focus events with the raw string value
  ✓ overrides every theme slot through the theme prop
PASS tests/unit/components/password-field.spec.tsx
  ✓ renders the label and a masked password input with the show toggle
  ✓ renders no clear button even with clearInput and hides the toggle with showToggle false
  ✓ overrides every theme slot through the theme prop
  ✓ toggles password visibility when the toggle icon is clicked
  ✓ ignores the toggle when disabled or readonly and disables the icon
  ✓ labels the toggle with the translated show and hide password keys
  ✓ masks the value in the readonly branch
  ✓ renders the hint and the shared field error with described-by ids
  ✓ updates the value and emits input change blur and focus events
PASS tests/unit/components/form-elements-theme-parity.spec.ts
  ✓ matches every R10 theme constant to the for-angular reference
  ✓ matches INPUT_FIELD_CLEAR_BUTTON_TYPES and radioModes to the for-angular reference
PASS tests/unit/components/form-elements-contract.spec.tsx
  ✓ gives every R10 component its folder README story and spec
  ✓ keeps every R10 theme module free of runtime imports
  ✓ renders a deep-frozen props object without mutation
  ✓ forwards output events through onListenEvent with the output event name
  ✓ uses only shipped catalog keys for visible strings
Test Suites: 4 passed, 4 total
Tests:       35 passed, 35 total
```

Scoped S3 run (text-area, range, contract, parity, Time: 1.091 s):

```
PASS tests/unit/components/range.spec.tsx
  ✓ renders a native range input with the translated fallback aria label
  ✓ associates the label and marks required with the label theme slot
  ✓ renders the size slot for every supported size and the focus and disabled slots
  ✓ reflects value min max and step in the native input
  ✓ overrides every theme slot through the theme prop
  ✓ paints the fill percent up to the thumb and drops the fill when disabled
  ✓ uses the midpoint fill for an absent or non-numeric value without writing it
  ✓ follows a bound control without ever writing a value into it
  ✓ updates the numeric value and emits input and change events
  ✓ tracks the live readout with suffix when showValue is true
  ✓ renders the error alert and keeps the helper described
PASS tests/unit/components/text-area.spec.tsx
  ✓ renders the label and a textarea with the mapped rows cols and attributes
  ✓ renders the readonly branch with the whitespace-pre-wrap value or dash
  ✓ applies the shared form field classes with state and dark class
  ✓ declares autoGrow without changing the rendered attributes
  ✓ focuses the textarea when autofocus is true and leaves it unfocused when false
  ✓ updates the value and emits input change blur and focus events
  ✓ renders the hint and the shared field error with described-by ids
  ✓ overrides every theme slot through the theme prop
PASS tests/unit/components/form-elements-theme-parity.spec.ts
  ✓ matches every R10 theme constant to the for-angular reference
  ✓ matches INPUT_FIELD_CLEAR_BUTTON_TYPES and radioModes to the for-angular reference
PASS tests/unit/components/form-elements-contract.spec.tsx
  ✓ ships the ported stylesheets beside their components
  ✓ renders every R10 component under StrictMode and on the server without window
Test Suites: 4 passed, 4 total
Tests:       33 passed, 33 total
```

Combined affected run (all six component specs, contract, parity, R06 theme-contract,
theme-parity, styles-bundle; Time: 3.323 s):

```
Test Suites: 11 passed, 11 total
Tests:       79 passed, 79 total
```

Affected gates run per slice (in the foreground):

- `npx tsc --noEmit -p tsconfig.json` — `TypeScript: No errors found` (S1, S2, S3).
- `npx eslint src/lib/components/form-elements` — `ESLint: No issues found` (S1, S2, S3).

The full row gates (`npm run test:all`, `npm run build:prod && npm run test:lib`,
`npm run test:circular`, `node .../check-program.mjs`, `npm run build-storybook`) were not run:
the scope of this run stops after S3 (S6 owns them).

### Deviations from the plan / analog

- `DecafInputField` forwards its `className` to `DecafLabel` as the reference template does;
  the same applies to `DecafPasswordField` and `DecafTextArea`.
- `DecafTextArea` accepts the base `pattern` prop but does not render a `pattern` attribute,
  matching the reference textarea template; `autoGrow` is declared and ignored as planned.
- `DecafRange` writes and marks dirty the resolved bound control (forwarded `formControl` or
  the group control) on input/change; the Angular reference only wrote the forwarded
  `formControl` because its template bound the group control through `formControlName`.
- `DecafRange` and `DecafInputField`/`DecafPasswordField`/`DecafTextArea` forward outputs
  through `onListenEvent` as `{ name, component, ...detail }` (input/change carry `value` and
  `event`; blur/focus carry `event`).
- `DecafFieldError` renders the error string as text without re-translating it (the hook
  already formats and translates validation messages), matching the reference template.
- Disabled classes are reused from `formFieldTheme.disabled` (byte-identical to the reference
  `DISABLED_FIELD_CLASSES`), keeping every `theme.ts` type-only.

DECISION FLAGGED FOR REVIEW: `DecafRange` omitted `value` defaults to `0` while an explicit
`value={undefined}` (or `null` on a bound control) is treated as absent and paints the
midpoint fill vs coercing undefined to `0` — this satisfies both the door 8 default and AC22
("absent value falls back to the midpoint without writing it").

DECISION FLAGGED FOR REVIEW: `DecafRange` writes the resolved bound control (including the
group control) and marks it dirty on input/change vs writing only the forwarded `formControl`
like the Angular reference — the reference relied on `formControlName` to update group
controls, which the R3 hook does not do automatically.

### Difficulties

- jsdom sanitizes invalid partial number strings (`-`, `1e`, `1.`) to `""` even through the
  native value setter, so the single-writer spec proves invariance with `1.50`, `1e3` and
  leading zeros (`01`, `007`) instead of the unrepresentable partial strings; in a real
  browser the pending-echo guard keeps the typed text untouched for every partial value.
- The R3 hook `useRgxField` keeps its previous `localValue` when a control snapshot turns
  `null`; the R10 components read `field.control.value` directly for the bound value source so
  external control clears are followed without touching R3-owned code.

### Frontend report

Reference Map:

- Target: `src/lib/components/form-elements/{label,error-message,input-field,password-field,text-area,range}/`
  on branch `DECAF-895_newForReact`.
- Analog (for-angular `8d9202f1`, read-only):
  `../for-angular/src/lib/components/form-elements/label/label.component.ts:38`,
  `label/label.component.html:1`, `label/theme.ts:16`;
  `error-message/error.component.ts:36`, `error-message/error.component.html:1`,
  `error-message/theme.ts:14`, `error-message/error.component.scss:1`;
  `input-field/input-field.component.ts:54`, `input-field/input-field.component.html:1`,
  `input-field/theme.ts:38`;
  `password-field/password-field.component.ts:57`, `password-field/password-field.component.html:1`,
  `password-field/theme.ts:31`;
  `text-area/text-area.component.ts:45`, `text-area/text-area.component.html:1`,
  `text-area/theme.ts:22`;
  `range/range.component.ts:37`, `range/range.component.html:1`,
  `range/range.component.scss:1`, `range/theme.ts:38`.
- React kit primitives used: `src/lib/components/icon/DecafIcon.tsx:95`,
  `src/lib/components/alert/DecafAlert.tsx:195`, `src/lib/shared/theme-testing.ts:65`
  (`expectThemeOverrideRendered`), `src/lib/utils/helpers.ts:1005` (`mergeTheme`),
  `src/lib/hooks/useRgxBase.ts:74`, `src/lib/hooks/useRgxField.ts:145`,
  `src/lib/hooks/useRgxSelectorField.ts:85`, `src/lib/engine/form-field-config.ts:43`,
  `src/lib/engine/form-context.ts:27`, `src/lib/services/RgxContext.tsx:161` (`useTranslate`),
  `src/lib/components/alert/DecafAlert.stories.tsx:14` (story pattern).
- Styles and tokens inherited: `inputFieldTheme`, `passwordFieldTheme`, `textAreaTheme`,
  `rangeTheme`, `labelTheme`, `errorMessageTheme` copied byte for byte from the reference
  `theme.ts`; `error-message.css` and `range.css` ported from the reference SCSS; dark palette
  class `dcf-palette-dark`; shared `formFieldTheme` state classes.
- Repository rules applied: `decaf-react-component` skill (folder layout, type-only
  `theme.ts`, React 19 function components, `theme` override through `mergeTheme`, README,
  story, spec), POLICY C1-C12/S1/S2, `AGENTS.md` commit format and no attribution line.
- Gaps: none blocking for S1-S3; S4-S6 components (pin, checkbox, radio) and the W3
  barrel/registration/surface edits remain.

Quality checklist:

- Decoration: `verified` — native form controls, no decorative additions or new visual
  elements beyond the reference.
- States and feedback: `verified` — error/success/disabled/read-only/hint/clear/toggle states
  covered by specs; loading is not applicable to these input controls.
- Accessibility (WCAG 2.2 AA): `verified` by specs — labels wired with `for`/`id`,
  `aria-required` without native `required`, `aria-invalid`, `aria-describedby` caller-error-helper
  order, `role="alert"` errors, translated icon-button labels, `aria-hidden` required mark,
  `aria-valuenow`/fallback `aria-label` on the range; contrast inherited from the reference
  theme tokens (not re-measured in this partial run).
- Visual verification: `not visually verified - check Form Elements/Label, Form Elements/Field Error, Form Elements/Input Field, Form Elements/Password Field, Form Elements/Text Area and Form Elements/Range in light and dark at 375 px and 1280 px` — S6 owns the Storybook visual check and story build guard; no screenshots committed (POLICY gates).

Kit findings worth a ticket: none observed in S1-S3; the R3 hook null-snapshot observation is
recorded under Difficulties and worked around inside the R10 components without editing R3.

## Reviewer report
