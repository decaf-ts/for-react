# Re-review 1 - R10 form-elements-text

- Previous review head: `264f118` (evidence `REVIEW.md`, `review-head-*.md`)
- Fix commit: `75e2b44`; report commit: `c14cd5f` (new head)
- Scope checked: incremental diff `264f118..c14cd5f` only (15 files, +305/-12) plus the
  previously reviewed surfaces that the diff touches.

## Verdict

**APPROVED** - the refusing finding is resolved with proof at `c14cd5f`; the extended sweeps
are present and pass; no new refusing finding.

## Refusing finding status

### Finding 1 (Blocker) - `disabled` never reaches the native control - RESOLVED

Changes at `75e2b44`:
- `DecafInputField.tsx`, `DecafPasswordField.tsx`, `DecafTextArea.tsx`, `DecafRange.tsx` compute
  `isDisabled = disabled || Boolean(field.control?.disabled)` and forward it to the native
  control's `disabled` attribute, the state classes, the clear-button rule / toggle icon and
  the range fill; their input/change/clear handlers return early while disabled.
- Bound controls are never mutated.
- JSDoc and the four READMEs document the new behaviour.

Probe re-run at `c14cd5f` (same probes as `evidence/review-head-probe-disabled.md`, throwaway
specs created, run with `NODE_ENV=test npx jest --watchman=false --runInBand
tests/unit/components/__reviewer_probe.spec.tsx tests/unit/components/__reviewer_probe2.spec.tsx`,
deleted afterwards):

```
PROBE_DISABLED {"inputField":true,"passwordField":true,"textArea":true,"range":true,"pin":true,"checkbox":true,"radio":true,"inputFieldWithControl":true}
PROBE_CONTROL_DISABLED {"inputFieldDisabledControl":true,"passwordFieldDisabledControl":true,"textAreaDisabledControl":true,"rangeDisabledControl":true,"pinDisabledControl":false,"checkboxDisabledControl":false,"radioDisabledControl":false}
PASS tests/unit/components/__reviewer_probe2.spec.tsx
PASS tests/unit/components/__reviewer_probe.spec.tsx
Tests:       2 passed, 2 total
```

Every case named in the finding is now `true`: the `disabled` prop on all seven components with a
native control, the `disabled` prop with a bound control on input-field, and a disabled bound
control on input-field, password-field, text-area and range.

Reactive check at `c14cd5f` (third throwaway probe, deleted): rendering an enabled control then
`control.disable()` inside `act` flips the native input `disabled` from `false` to `true`
(`PROBE_REACTIVE_DISABLE {"before":false,"after":true}`).

New spec proofs at this head: `input-field.spec.tsx` ("disables the native input for the
disabled prop and a disabled control"), `password-field.spec.tsx` (same name, plus native
`disabled` in the disabled-toggle test), `text-area.spec.tsx` (same name), `range.spec.tsx`
("disables the native input for a disabled bound control"); C9/C14/C16/C18 proofs now assert
`input.disabled`. Each new test also fires `input` and asserts that neither `onInput` nor
`onValueChange` fires and the control value is unchanged.

## Extended sweeps (first-round note 1)

- `checkbox.spec.tsx` now exercises `labelPlacement="floating"`, `alignment` `center` and
  `start`, `justify` `start` and `space-between` in "applies justify alignment label placement
  and color classes" (the `floating` assertion reads `${checkboxTheme.optionText} ml-2`).
- `radio.spec.tsx` now exercises `justify="start"` with `alignment` `start` and `center`, and
  `labelPlacement="floating"` in its layout test.
- Note (non-refusing): the new radio assertions use literal class strings
  (`"flex justify-start items-start"`, etc.) rather than reading `radioTheme.justify` /
  `radioTheme.alignment`; the slots are byte-identical to the reference today. They still fail
  if the branches break, so the proof is sound.

## Commands at `c14cd5f`

- Affected specs (`checkbox`, `radio`, `input-field`, `password-field`, `range`, `text-area`,
  `form-elements-contract`, `form-elements-theme-parity`): exit 0, 8 suites, 87 tests passed.
- `npm run lint`: exit 0. `npx tsc --noEmit -p tsconfig.json`: exit 0 (no output).
- `npm run test:all`: exit 0, `Test Suites: 257 passed, 257 total`, `Tests: 3459 passed, 3459 total`.
- `git status --porcelain`: no tracked modifications after the probe runs.

## Notes

1. `pin`, `checkbox` and `radio` still ignore a bound control's `disabled` state
   (`pinDisabledControl`/`checkboxDisabledControl`/`radioDisabledControl` are `false`). This
   matches the for-angular templates: `pin.component.html` and `radio.component.html` bind no
   `formControl`/`formControlName` on their inputs, and `checkbox.component.html` binds
   `[formControlName]` only in the single-box and switch form-group branches (not standalone
   `formControl`). Not a refusal; a parity-aligned follow-up if the team wants control-disabled
   propagation there too.
2. Sensitive data: the incremental diff adds no credential, token, key, connection string, host,
   PII or client data.
3. Documentation stays current: JSDoc and the four READMEs were updated in the fix commit; no
   reviewer doc fix needed (`DOC FIXED: none`).

## Tokens

- reviewer: not available
