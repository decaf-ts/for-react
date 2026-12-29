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

## Implementer report - S4 to S6

### Scope

Code index: not used - no Graphify (`graphify-out/`) or CodeGraph (`.codegraph/`) index exists in
this checkout (`First query: no index - use the paths below` from the prompt code map).

Completed slices S4 (pin and pin modal), S5 (checkbox and radio) and S6 (contract, parity,
registration, exports, stylesheet refresh, gates and Storybook visual check) of R10
(`form-elements-text`) on branch `DECAF-895_newForReact`, on top of `9f92cdd`.

### Slice commits

| Slice | Commit | Summary |
| --- | --- | --- |
| S4 | `1bad033` | `pin` (`DecafPin`, theme, `pin-modal`), README, story, `pin.spec.tsx`, `pin-modal.spec.tsx`, contract/parity updates |
| S5 | `531c68e` | `checkbox` and `radio` (components, themes, `radio.css`, READMEs, stories, specs), `DecafLabel` id prop, contract/parity updates |
| S6 | `1db3785` | `components/index.ts`, `register-defaults.ts`, `surface.spec.ts`, `rendering.spec.tsx`, `DecafInputField` clear DOM write, `DecafRadio` label click clear, refreshed `src/assets/core.css`; this report is in the closing docs commit |

### What was built (S4 to S6)

- `pin/`: `DecafPin` with `DecafPinHandle` (`reset`, `focusOnField`) through the React 19 `ref`
  prop, numeric/alphanumeric input filtering, forward spread, paste, Backspace/Delete (including
  keyCode 229 handling), confirm stage, mismatch + `resetOnMismatch`, external `code`/`value`/
  control normalization with `code` winning, internal fallback control, masked read-only branch,
  per-box `sr-only` labels and `onListenEvent` forwarding of all six outputs; `pin-modal.ts`
  `presentModalPin` with tag registration, `presentModal`, `dcf-modal-pin` classes, globals
  `{ role: confirm, ...props, alert: false }`, default presented adapter and `awaitDismiss` code
  or cancel resolution.
- `checkbox/`: `DecafCheckbox` with box, switch (`role="switch"`), options group and read-only
  badge branches, value-derived checked state, indeterminate clearing, layout/color classes,
  CREATE auto-select, hint/error described-by joins and `onListenEvent`.
- `radio/`: `DecafRadio` with options radiogroup and single branch, selection, `allowEmptySelection`
  click clear, disabled guards, default/checkbox/switcher modes, CREATE auto-select, read-only
  matched label, `radio.css`, size/color/placement/alignment classes and `onListenEvent`.
- S6: nine component tags registered in `registerDefaultComponents`; components barrel exports the
  nine components, `presentModalPin`, `form-field-props` and all theme constants/interfaces;
  `public-apis.ts` keeps re-exporting the barrel and shared types; `surface.spec.ts` and
  `rendering.spec.tsx` list the nine names/tags and assert no legacy form-element aliases;
  `src/assets/core.css` refreshed by `npm run build:prod`.
- Data shape: none (in-memory R03 controls only).

### Proofs run (verbatim results)

Scoped S4 run (`NODE_ENV=test npx jest --watchman=false --verbose --runInBand
tests/unit/components/pin.spec.tsx tests/unit/components/pin-modal.spec.tsx`, Time: 2.537 s):

```
PASS tests/unit/components/pin-modal.spec.tsx
  presentModalPin
    ✓ registers the pin tag and presents ngx-decaf-pin with the modal pin classes and globals (203 ms)
    ✓ returns undefined without a document (202 ms)
    ✓ returns the presented adapter by default without awaiting dismissal (239 ms)
    ✓ resolves the confirmed code when awaitDismiss is true (201 ms)
    ✓ resolves undefined when awaitDismiss is true and the modal is cancelled (201 ms)
    ✓ confirms the modal with the code when codeCompleteEvent carries data (206 ms)
    ✓ ignores a data-less codeChangeEvent in the modal (205 ms)

PASS tests/unit/components/pin.spec.tsx
  DecafPin
    ✓ renders four boxes with sr-only digit labels and numeric attributes (5 ms)
    ✓ renders the box type length and masking attributes (13 ms)
    ✓ resolves a non-positive or non-finite length to four boxes (11 ms)
    ✓ masks filled boxes by default and renders digits plainly when isCodeHidden is false (4 ms)
    ✓ renders the icon title reason mismatch hint and shared field error with described-by ids (19 ms)
    ✓ overrides every theme slot through the theme prop (27 ms)
    ✓ accepts digits advances focus and emits partial and complete code events (6 ms)
    ✓ rejects characters outside onlyNumbers and accepts alphanumerics when false (5 ms)
    ✓ filters pasted text from the focused box and blurs after a paste (5 ms)
    ✓ clears the current box on Backspace and moves back unless isPrevFocusableAfterClearing is false (8 ms)
    ✓ clears in place on Delete without moving focus (4 ms)
    ✓ runs the confirm step and reports a mismatch inline without completing (10 ms)
    ✓ resets on mismatch only when resetOnMismatch is true (16 ms)
    ✓ completes after the corrected confirmation entry (11 ms)
    ✓ applies an external code prop and value or control changes normalized (8 ms)
    ✓ focuses the initial field and the last box on click when configured (5 ms)
    ✓ renders the readonly masked display with bullets or plain digits (1 ms)
    ✓ exposes the ref handle reset and focusOnField with the index bound check (10 ms)
    ✓ forwards output events through onListenEvent with the output names (12 ms)

Test Suites: 2 passed, 2 total
Tests:       26 passed, 26 total
```

Scoped S5 run (checkbox, radio, contract, parity, label; Time: 1.218 s):

```
PASS tests/unit/components/checkbox.spec.tsx
  DecafCheckbox
    ✓ renders the single box appearance with the label and check icon when checked (19 ms)
    ✓ renders the indeterminate minus icon and clears it on change (8 ms)
    ✓ applies justify alignment label placement and color classes (6 ms)
    ✓ renders label and option text as text never as markup (3 ms)
    ✓ renders the switch appearance with the hidden role switch input and track and knob classes (3 ms)
    ✓ toggles the switch and emits changeEvent with the string boolean value (3 ms)
    ✓ ignores clicks when disabled and paints the disabled switch (3 ms)
    ✓ announces required on the single inputs and never on the options group (6 ms)
    ✓ renders the options checkbox group and toggles array values (5 ms)
    ✓ disables single options and labels the group through aria-labelledby (3 ms)
    ✓ auto-selects the first option in a required create options group (3 ms)
    ✓ derives checked from a non-null value and leaves it untouched when the value is null (3 ms)
    ✓ renders the readonly badge with yes no or enabled disabled keys per appearance (4 ms)
    ✓ renders the hint per branch and the shared field error with described-by ids (6 ms)
    ✓ overrides every theme slot through the theme prop (30 ms)

PASS tests/unit/components/radio.spec.tsx
  DecafRadio
    ✓ falls an unknown mode value back to the default appearance (5 ms)
    ✓ renders the options radiogroup with a shared name and translated labels (4 ms)
    ✓ selects an option updates the value and emits a change event (5 ms)
    ✓ allows clearing the selection only when allowEmptySelection is true (3 ms)
    ✓ renders the default checkbox and switcher modes with their control classes (8 ms)
    ✓ ignores clicks on disabled options and the disabled group (3 ms)
    ✓ renders label and option text as text never as markup (1 ms)
    ✓ renders the single radio branch with checked and change semantics (4 ms)
    ✓ auto-selects the first option in a required create group (3 ms)
    ✓ renders the readonly branch with the matched translated option label (2 ms)
    ✓ renders the hint and the shared field error with described-by ids (2 ms)
    ✓ applies size color placement and alignment classes (4 ms)
    ✓ overrides every theme slot through the theme prop (38 ms)

PASS tests/unit/components/form-elements-contract.spec.tsx
  R10 form elements contract
    ✓ exports InputFieldSize from the shared types and the public api
    ✓ resolves described-by ids in caller error helper order without duplicates
    ✓ matches field values with string equality empty equivalence and number-only numeric equivalence
    ✓ applies explicit error and success overrides over control-derived state
    ✓ ships the ported stylesheets beside their components
    ✓ gives every R10 component its folder README story and spec
    ✓ keeps every R10 theme module free of runtime imports
    ✓ renders every R10 component under StrictMode and on the server without window
    ✓ never uses forwardRef or dangerouslySetInnerHTML in an R10 component
    ✓ renders a deep-frozen props object without mutation
    ✓ forwards output events through onListenEvent with the output event name
    ✓ renders label text from label or text as text never as markup
    ✓ uses only shipped catalog keys for visible strings

PASS tests/unit/components/form-elements-theme-parity.spec.ts
  R10 form elements theme parity
    ✓ matches every R10 theme constant to the for-angular reference
    ✓ matches INPUT_FIELD_CLEAR_BUTTON_TYPES and radioModes to the for-angular reference

PASS tests/unit/components/label.spec.tsx
  DecafLabel
    ✓ renders label text from label or text as text never as markup
    ✓ sets the htmlFor attribute when for is provided and omits it when empty
    ✓ renders the required asterisk with the theme requiredMark slot and aria-hidden when required
    ✓ applies className to the label element with the default classes
    ✓ renders children beside the display label span
    ✓ overrides every theme slot through the theme prop
    ✓ appends the dark palette class while the scheme is dark and enableDarkMode is true
```

Final affected re-run after the S6 visual-check fixes (radio, checkbox, input-field, contract; Time: 1.038 s):

```
Test Suites: 4 passed, 4 total
Tests:       53 passed, 53 total
```

S1-S3 proof re-runs (every `Run` command in `checks.md` was executed in this run):

```
Run contract:  Test Suites: 1 passed, 1 total  Tests: 13 passed, 13 total  Time: 0.616 s
Run parity:    Test Suites: 1 passed, 1 total  Tests: 2 passed, 2 total   Time: 0.653 s
Run label:     Test Suites: 1 passed, 1 total  Tests: 7 passed, 7 total   Time: 0.51 s
Run error:     Test Suites: 1 passed, 1 total  Tests: 5 passed, 5 total   Time: 0.516 s
Run input:     Test Suites: 1 passed, 1 total  Tests: 12 passed, 12 total Time: 0.603 s
Run password:  Test Suites: 1 passed, 1 total  Tests: 9 passed, 9 total   Time: 0.613 s
Run textarea:  Test Suites: 1 passed, 1 total  Tests: 8 passed, 8 total   Time: 0.583 s
Run range:     Test Suites: 1 passed, 1 total  Tests: 11 passed, 11 total Time: 0.565 s
Run pin:       Test Suites: 1 passed, 1 total  Tests: 19 passed, 19 total Time: 0.775 s
Run pinmodal:  Test Suites: 1 passed, 1 total  Tests: 7 passed, 7 total   Time: 2.201 s
Run checkbox:  Test Suites: 1 passed, 1 total  Tests: 15 passed, 15 total Time: 0.728 s
Run radio:     Test Suites: 1 passed, 1 total  Tests: 13 passed, 13 total Time: 0.671 s
```

Run surface (surface, rendering, theme-contract, theme-parity, exports, styles-bundle; Time: 1.663 s):

```
PASS tests/unit/surface.spec.ts
    ✓ exports the complete component surface
    ✓ exports engine, services, pipes, and utils
    ✓ does not export the removed Rgx icon and SVG directive
    ✓ exports the for-angular helper parity functions
PASS tests/unit/rendering.spec.tsx
    ✓ converts ui-decorators metadata into a field definition
    ✓ renders a model through the engine and the component registry
    ✓ renders a model instance through RgxModelRenderer
    ✓ registers every component selector exposed by for-angular
    ✓ keeps form state in the shared form service
PASS tests/unit/components/theme-contract.spec.tsx
    ✓ gives every primitive its folder README story spec and theme module
    ✓ keeps every theme module free of runtime imports
    ✓ renders every primitive under StrictMode and on the server without window
    ✓ never uses forwardRef in a component source
PASS tests/unit/styling/styles-bundle.spec.ts
    ✓ orders compiled core theme and legacy styles
PASS tests/unit/engine/core/exports.spec.ts
    ✓ exports the engine core from the package root
PASS tests/unit/components/theme-parity.spec.ts
    ✓ matches every component theme constant to the for-angular reference
Test Suites: 6 passed, 6 total
Tests:       31 passed, 31 total
```

Run s2 (5 POLICY S2 specs; Time: 2.601 s):

```
PASS tests/unit/security-f3-url-allowlist.spec.tsx
PASS tests/unit/security-f2-html-sinks.spec.tsx
    ✓ sanitizes string inlineContent inside the open modal
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
PASS tests/unit/barcode-sink-gate.spec.tsx
PASS tests/integration/fa1-empty-state-xss.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       44 passed, 44 total
```

Run full (`npm run test:all`, final, Time: 85.38 s):

```
Test Suites: 257 passed, 257 total
Tests:       3455 passed, 3455 total
Snapshots:   0 total
```

Run lib (`npm run build:prod && npm run test:lib`, final; build 19.8 s, test:lib 2.8 s):

```
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
```

Run circular (`npm run test:circular`, Time: 1.2 s):

```
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.
```

Run program (`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`):

```
ok: 34 rows, 357 for-angular sources, 25 contracts
```

Row gates (final, foreground, one at a time):

- `npm run lint` — `ESLint: No issues found` (6.9 s).
- `npx tsc --noEmit -p tsconfig.json` — `No errors found` (5.6 s).
- `npm run build-storybook` — `Storybook build completed successfully` (10.2 s).
- `lib/styles.css` checked: `dcf-range-input` (9 matches), `radio-dot` (3), `dcf-error-message` (2).

### Story visual check (BROWSER)

Opened the nine new stories in Storybook (static build served on 127.0.0.1:6006) in light and
dark at 1280 px and 375 px: `label`, `field-error`, `input-field`, `password-field`, `text-area`,
`pin`, `checkbox`, `radio`, `range`. Each story rendered its branches/galleries/states/theme
override (default story plus gallery/state stories inspected in DOM); dark mode applied
`dcf-palette-dark`, a dark screenshot is dark (verified on `after-checkbox--dark-1280.png`), and
light layouts fit 375 px (`after-pin--light-375.png` verified). Interaction checks performed in
the browser:

- `input-field` clear button: cleared the date input from `2026-12-29` to `""`.
- `password-field` toggle: input type switched `password` → `text`; aria-label switched
  `Show password` → `Hide password`.
- `pin` confirm story: typing `1234` switched the title to "Confirm your PIN" and cleared the
  boxes; typing `9999` showed "The PINs do not match. Try again." with the entry kept.
- `checkbox` switches and options groups toggled checked state on label click.
- `radio` mode story selection changed in all three groups; the options-group deselect story
  cleared on first click and selected again on the second click.
- `range` readout story: value 64 updated the readout to `64%` and `--dcf-range-fill` to `64%`.
- Keyboard walk: Tab reached the switch/radio/pin/range/input controls; Space toggled the switch;
  ArrowRight moved the radio selection and incremented the range (readout 40% → 41%); typing
  `12` in pin filled boxes 1–2 and moved focus to box 3; Backspace moved focus back.

BEFORE: none (new components). AFTER screenshots (not committed; in the flow folder's evidence
directory):

`workdocs/ai/specs/features/form-elements-text/evidence/after-{label,field-error,input-field,password-field,text-area,pin,checkbox,radio,range}--{light,dark}-{375,1280}.png`

### Deviations from the plan / analog

- `DecafLabel` gained an optional `id` prop so group labels (`checkbox`/`radio`) can be the
  `aria-labelledby` target on the rendered `<label>` element (the Angular host carries the id).
- `DecafRadio` option labels carry an `onClick` guard that clears the selection when
  `allowEmptySelection` is true and the clicked option is already selected (and prevents the
  browser from restoring the checked state); native `change` never fires for an already-selected
  radio in a real browser, while the jest click test still bubbles to the label handler.
- `DecafRadio` option/selection state compares `currentValue` through `field.compareValues`
  instead of `field.isSelected`, because `useRgxField` does not initialize its local value from
  the `value` prop (R3 hook contract kept untouched).
- `DecafInputField` clear button also clears `inputRef.current.value` directly so an uncontrolled
  or fixed-`value` field visually clears (AC13) while the control-bound single-writer path keeps
  draining through the value/control effect.
- `form-elements-contract.spec.tsx` extends the pattern list to all nine components (including
  `pin-modal.ts` and `radio.css`), renders all nine under StrictMode/SSR (pin with ref and a
  caller key), checks the new shipped catalog keys and adds the label-as-text contract proof.
- `form-elements-theme-parity.spec.ts` evaluates the reference disabled-class constants and the
  reference checkbox theme so the expanded inline React theme strings compare exactly.
- The pin-modal "returns undefined without a document" proof mocks `mountOverlay` to return
  `undefined` (jsdom installs `document` as non-configurable), matching the R09 modal-helpers
  server proof.
- Storybook dev server on port 6006 failed to boot its preview in this environment (Vite dep
  chunk error `Cannot read properties of undefined (reading 'env')`); the built
  `storybook-static` output was served on the same port for the visual check. The server was
  stopped by PID afterwards.

DECISION FLAGGED FOR REVIEW: `DecafLabel` optional `id` prop vs wrapping the label in an
id-carrying wrapper element — React needs a real element id for `aria-labelledby` on the
options groups; the label element itself is the analog host target.

DECISION FLAGGED FOR REVIEW: `DecafRadio` label `onClick` allow-empty-selection clearing vs
relying only on the native `change` event — browsers do not fire `change` when clicking the
already-selected radio, so the user-click clear in AC41 needs the click guard; `change` remains
the selection path for unselected options.

DECISION FLAGGED FOR REVIEW: `DecafInputField` `handleClear` writes `inputRef.current.value = ""`
vs keeping the DOM single-writer through the value/control effect only — with no bound control
and a fixed `value` prop the effect deps do not change, so the visible field stayed filled after
clear; AC13 requires the clear button to clear the field.

DECISION FLAGGED FOR REVIEW: `src/assets/core.css` was refreshed by `npm run build:prod` (new
utility classes from the R10 stories/components); the refreshed file is part of the S6 commit
(R07/R08/R09 precedent).

### Difficulties

- `useRgxField` does not read a `value` prop or initialize its local value from it; the R10
  components keep their own local value state for `value`-prop driven modes and use
  `compareValues` over it (R3 hooks untouched).
- Label clicks in real browsers needed the `onClick` guard for radio empty-selection clearing;
  the jest test alone passed on direct input clicks, and the browser check caught the label path.
- jsdom installs `document` as a non-configurable global, so the pin-modal server proof uses the
  existing `mountOverlay` mock pattern rather than deleting `document`.
- The Storybook dev server preview failed with a Vite dep-chunk `env` error in this environment;
  the built static Storybook served the same stories for the visual check.

### Frontend report (S4 to S6)

Reference Map:

- Target: `src/lib/components/form-elements/{pin,checkbox,radio}/` and the S6 registration/barrel
  surfaces on branch `DECAF-895_newForReact`.
- Analog (for-angular `8d9202f1`, read-only):
  `../for-angular/src/lib/components/form-elements/pin/pin.component.ts:46`,
  `pin.component.html:1`, `pin/theme.ts:135`, `pin/pin-modal.ts:45`;
  `checkbox/checkbox.component.ts:48`, `checkbox.component.html:1`, `checkbox/theme.ts:95`;
  `radio/radio.component.ts:45`, `radio.component.html:1`, `radio.component.scss:1`,
  `radio/theme.ts:125`; shared disabled constants `../for-angular/src/lib/shared/constants.ts:589,601`.
- React kit primitives used: `src/lib/components/form-elements/label/DecafLabel.tsx:68`,
  `src/lib/components/form-elements/error-message/DecafFieldError.tsx:1`,
  `src/lib/components/icon/DecafIcon.tsx:95`, `src/lib/utils/helpers.ts:1005` (`mergeTheme`),
  `src/lib/hooks/useRgxField.ts:145`, `src/lib/hooks/useRgxSelectorField.ts:85`,
  `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:161` (`useTranslate`),
  `src/lib/components/form-elements/form-field-props.ts:232` (`resolveDescribedBy`),
  `src/lib/shared/theme-testing.ts:65`, `src/lib/components/modal/modal.helpers.ts:134`
  (`presentModal`), `src/lib/components/modal/DecafModal.tsx:522,703` (`handleEvent`,
  `rendererGlobals`), `src/lib/components/modal/DecafModalConfirm.tsx:191`.
- Styles and tokens inherited: `pinTheme`, `checkboxTheme`, `radioTheme` copied byte for byte
  from the reference `theme.ts` (shared disabled classes and checkbox references expanded inline
  for type-only modules); `radio.css` ported flattened from `radio.component.scss`;
  `error-message.css`/`range.css` from S1-S3; dark palette `dcf-palette-dark`; shared
  `formFieldTheme` state classes.
- Repository rules applied: `decaf-react-component` skill (folder layout, type-only theme,
  React 19 function components + `ref` handle, `mergeTheme`, README/story/spec), POLICY
  C1-C12/I3/S1/S2, `AGENTS.md` commit format with no attribution line.
- Gaps: none blocking; Storybook dev preview failed in this environment, static Storybook used.

Quality checklist:

- Decoration: `verified` — native controls and ported theme slots only; no decorative additions.
- States and feedback: `verified` — box/switch/options/readonly, radio modes/empty selection/
  disabled, pin confirm/mismatch/readonly, error/hint/disabled states checked by specs and in the
  built Storybook galleries.
- Accessibility (WCAG 2.2 AA): `verified` — per-box `sr-only` labels, group `aria-labelledby`,
  `aria-required` on single inputs/radiogroup, `role="switch"`, `role="alert"` errors/mismatch,
  `aria-describedby` joins, translated icon-button labels; keyboard walk in built Storybook
  verified Tab, Space, ArrowRight, typing and Backspace paths. Contrast inherited from the
  reference theme tokens (not re-measured in the browser).
- Visual verification: `verified` in light and dark at 375 px and 1280 px via built Storybook
  static on 127.0.0.1:6006; screenshots in the evidence directory above, not committed.

Kit findings worth a ticket: none new in S4-S6; the R3 hook `value`-prop initialization gap noted
above is worked around inside the R10 components (same R3 observation recorded in S1-S3).

## Implementer fix round 1

Fix commit: `75e2b44` (`DECAF-895: fix(form-elements): disable native inputs when disabled and
complete layout sweeps`), on top of the review head `264f118`.

### Changes

- `DecafInputField`, `DecafPasswordField`, `DecafTextArea` and `DecafRange` compute the
  effective disabled state as `disabled || Boolean(field.control?.disabled)` and forward it to
  the native control (`disabled` attribute), the state classes, the clear-button/toggle rules
  and the fill (range).
- Their input/change/clear handlers return early while disabled, so a disabled prop or a
  disabled bound control cannot write the value, the control or emit events.
- Bound controls stay caller-owned and are never mutated (matching the reference: only the
  Angular internal fallback control was disabled there; React has no internal control, so the
  disabled state lands on the native control).
- Specs: `input-field.spec.tsx` (C9 proof now asserts native `disabled`; new test "disables the
  native input for the disabled prop and a disabled control"), `password-field.spec.tsx` (C14
  proof asserts native `disabled`; new test "disables the native input for the disabled prop
  and a disabled control"), `text-area.spec.tsx` (C16 proof asserts native `disabled`; new test
  "disables the native textarea for the disabled prop and a disabled control") and
  `range.spec.tsx` (C18 proof asserts native `disabled`; new test "disables the native input
  for a disabled bound control").
- Checkbox/radio sweeps extended: `checkbox.spec.tsx` now covers `labelPlacement="floating"`,
  `alignment` `center` and `start`, `justify` `start` and `space-between`; `radio.spec.tsx`
  now covers `alignment` `start` and `center`, `justify="start"` and
  `labelPlacement="floating"`.
- READMEs and component JSDoc updated for the disabled behavior.

### Disabled probe rerun at `75e2b44`

Throwaway Jest probe (deleted immediately, `git status --porcelain tests/` clean):

```
PROBE_DISABLED {"inputField":true,"passwordField":true,"textArea":true,"range":true,"pin":true,"checkbox":true,"radio":true,"inputFieldWithControl":true}
PROBE_CONTROL_DISABLED {"inputFieldDisabledControl":true,"passwordFieldDisabledControl":true,"textAreaDisabledControl":true,"rangeDisabledControl":true}
Tests:       1 passed, 1 total
```

### Affected gates at `75e2b44`

- `npx tsc --noEmit -p tsconfig.json` — `TypeScript: No errors found`.
- `npm run lint` — passed (no findings).
- Component specs (input-field, password-field, text-area, range, checkbox, radio):
  `Test Suites: 6 passed, 6 total` / `Tests: 72 passed, 72 total` (Time: 1.19 s).
- Contract, parity and legacy specs (`form-elements-contract`, `form-elements-theme-parity`,
  `surface`, `rendering`, `theme-contract`, `theme-parity`, `engine/core/exports`,
  `styling/styles-bundle`): `Test Suites: 8 passed, 8 total` / `Tests: 46 passed, 46 total`
  (Time: 3.715 s).

### Decisions

- Bound controls remain caller-owned (the component reads `control.disabled` but never calls
  `disable()` on a caller's control); only the native control carries the disabled state, which
  is the React equivalent of the Angular internal-fallback-control disable.

## Reviewer report
