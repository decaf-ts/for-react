# Reviewer probe: `disabled` never reaches the native control

Head under review: `6216546291df67582096aac909c43d9b0f90ec53`.

Two throwaway Jest probes were added under `tests/unit/components/__reviewer_probe.spec.tsx`,
run at this head with `NODE_ENV=test npx jest --watchman=false --runInBand
tests/unit/components/__reviewer_probe.spec.tsx`, and deleted immediately after the run
(`git status --porcelain tests/` empty afterwards).

## Probe 1 - `disabled` prop per component

Source (abridged, full file was rendered with `RgxServicesProvider` wrapping each component):

```tsx
<DecafInputField name="a" disabled />
<DecafPasswordField name="b" disabled />
<DecafTextArea name="c" disabled />
<DecafRange name="d" disabled />
<DecafPin name="e" disabled />
<DecafCheckbox name="f" label="F" disabled />
<DecafRadio name="g" label="G" options={[{ value: "x", text: "X" }]} disabled />
<DecafInputField name="h" formControl={new RgxFormControl("")} disabled />
```

Output printed:

```
PROBE_DISABLED {"inputField":false,"passwordField":false,"textArea":true,"range":true,"pin":true,"checkbox":true,"radio":true,"inputFieldWithControl":false}
PASS tests/unit/components/__reviewer_probe.spec.tsx
Tests:       1 passed, 1 total
```

Only `DecafInputField` and `DecafPasswordField` leave the native element enabled (`false` is the
`HTMLInputElement.disabled` value). The other five R10 components forward `disabled`.

## Probe 2 - disabled bound control

```tsx
const c1 = new RgxFormControl("x"); c1.disable();
<DecafInputField name="a" formControl={c1} />
// same for DecafPasswordField and DecafTextArea
```

Output printed:

```
PROBE_CONTROL_DISABLED {"inputFieldDisabledControl":false,"passwordFieldDisabledControl":false,"textAreaDisabledControl":false}
PASS tests/unit/components/__reviewer_probe.spec.tsx
Tests:       1 passed, 1 total
```

A bound control in the disabled state is not reflected on the native element either (the R03
hook snapshot carries `disabled`, and the Angular `[formControl]` directive propagates it).

## Reference behaviour

`../for-angular/src/lib/components/form-elements/input-field/input-field.component.spec.ts:155`
(`the no-form branch applies disabled through the internal fallback control, never the native
attribute`): sets `disabled` to `true` and asserts `input.disabled === true` (line 161), then
`false` at line 164. `DcfPasswordFieldComponent` extends `DcfInputFieldComponent`
(`password-field.component.ts:52`) and inherits the same internal control, so the password field
disables the native input the same way. React has no `[formControl]` directive, so the Angular
mechanism does not carry over unless the native `disabled` attribute (or the disabled snapshot)
is forwarded.
