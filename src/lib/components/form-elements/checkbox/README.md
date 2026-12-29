# DecafCheckbox

Standalone checkbox form element rendering the for-angular `ngx-decaf-checkbox` contract with
two appearances (classic box and toggle switch), an options group and a translated read-only
badge.

## What it is

A checkbox control bound to the R3 selector field hook with `checked` / `indeterminate` state,
a switch appearance (`switcher`), an options-group mode (array value), value-derived checked
state and a read-only badge branch.

## Consumer API

```tsx
<DecafCheckbox
  name="terms"
  label="Accept Terms"                // translated
  checked={accepted}                  // controlled checked state
  onCheckedChange={(next) => setAccepted(next)}
  indeterminate={partial}
  onIndeterminateChange={(next) => setPartial(next)}
  switcher                            // toggle-switch appearance instead of the box
  color="gray"                        // "blue" | "gray"
  inline                              // options-group layout: horizontal
  labelPlacement="end"                // start | end | floating | stacked | fixed
  alignment="center"                  // start | center | end
  justify="start"                     // start | end | space-between
  options={options}                   // group mode: one checkbox per option, array value
  value={accepted}                    // model value; boolean or array
  required disabled readonly error
  hint="Some hint"
  onInput={(detail) => preview(detail.value)}
  onChange={(detail) => save(detail.value)}
  onBlur={(event) => blur(event)}
  onFocus={(event) => focus(event)}
  onListenEvent={(event) => modalBridge(event)}
/>
```

## Behavior contracts

- `checked` derives from a non-null `value` (`String(value) !== "false"`); a null/undefined value
  leaves the `checked` prop untouched.
- Every toggle path updates the checked state, value and control (marking it dirty), clears
  `indeterminate` and emits `{ value: "true" | "false", event }` on change. Group mode emits the
  full selection array `{ value: (string | number)[] }`.
- Disabled ignores input and paints the disabled label and track classes.
- The switch branch renders a hidden `<input type="checkbox" role="switch">` with the track and
  knob classes, and `aria-required` on the single inputs (never on the options group).
- The options branch renders `role="group"` labelled through `aria-labelledby`, per-option boxes
  with translated labels (raw when `translatable` is false) and per-option disabled state; a
  required CREATE options group with an empty value auto-selects the first option once.
- Read-only (READ/DELETE or `readonly`) renders the translated label plus the badge with
  `common.enabled`/`common.disabled` for switches and `common.yes`/`common.no` for boxes.
- The hint uses the branch margin (`hint.switcher`, `hint.options`, `hint.single`); the standalone
  error renders only while `error && !inCrudField`; `aria-describedby` follows
  `resolveDescribedBy`.

## Gotchas (do not regress)

1. The checked-from-value derivation keeps UPDATE/READ saved values reflected.
2. The switch label must stay associated with its hidden input even when no `name`/`for` is set.
3. Change details carry the `'true'`/`'false'` strings, never booleans, for single toggles.

## Testing

Spec: `tests/unit/components/checkbox.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/checkbox.spec.tsx
```

Stories: `src/lib/components/form-elements/checkbox/DecafCheckbox.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of `ICheckboxTheme`, merged one level deep over `checkboxTheme` by
`mergeTheme`; setting `theme` to `undefined` restores the defaults.
