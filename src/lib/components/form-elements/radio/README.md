# DecafRadio

Standalone radio button form element rendering the for-angular `ngx-decaf-radio` contract with
a single radio branch, an options radiogroup and three control modes.

## What it is

A radio control bound to the R3 selector field hook rendering either a single radio box (no
`options`) or an options group (`options` set), with a translated read-only branch and the
`default`/`checkbox`/`switcher` drawn control modes.

## Consumer API

```tsx
<DecafRadio
  name="plan"
  label="Plan"                        // group label or single radio label
  options={[
    { text: "Basic", value: "basic" },
    { text: "Pro", value: "pro", disabled: true },
  ]}
  value={plan}                        // model value
  onValueChange={(next) => setPlan(next)}
  allowEmptySelection                 // re-clicking the selected option clears the value
  inline                              // options-group layout: horizontal
  size="md"                           // "md" | "sm"
  mode="default"                      // "default" | "checkbox" | "switcher"
  color="blue"                        // "blue" | "gray"
  labelPlacement="end"                // start | end | floating | stacked | fixed
  alignment="center"                  // start | center | end
  justify="start"                     // start | end | space-between
  compareWith={comparator}            // custom option equality
  required disabled readonly error
  hint="Some hint"
  onChange={(detail) => save(detail.value)}
  onBlur={(event) => blur(event)}
  onFocus={(event) => focus(event)}
  onListenEvent={(event) => modalBridge(event)}
/>
```

## Behavior contracts

- With `options` the component renders `role="radiogroup"` labelled through `aria-labelledby`
  with `aria-required` while required; without `options` it renders the single radio branch bound
  to `checked`.
- Selecting an option writes the value and control, marks it dirty and emits the stringified
  value; `allowEmptySelection` clears the value to `undefined` and the control to `null` when the
  selected option is clicked again; disabled options or a disabled group ignore clicks.
- READ/DELETE/`readonly` renders the label plus the matched option label (translated when
  `translatable` and `hasSelectedOption`), else the raw label/value or `-`.
- `mode` changes only the drawn control: every mode keeps native `input type="radio"` elements
  with a shared `name` and single-choice behavior; unknown values fall back to `default`.
- A required CREATE group with an empty value auto-selects the first option once per bound form control; when the engine swaps in a new empty control the auto-select runs again so the value is never lost on the create page.
- The single branch re-emits the current `value` on change; the required mark renders there only.
- `radio.css` carries `.radio-dot`, the checked sibling rule and the reduced-motion block.

## Gotchas (do not regress)

1. `handleChange` emits the current `value` (never the DOM input value).
2. The native input is visually hidden (`radio-input`); the visible circle is the
   `.radio-control`/`.radio-dot` spans driven by theme slots.
3. The checked ring appears only on the checked state; unchecked uses `hover:ring-*`.
4. `radio.css` hooks apply to the default mode only; never add `radio-control` to the checkbox
   or switcher modes.

## Testing

Spec: `tests/unit/components/radio.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/radio.spec.tsx
```

Stories: `src/lib/components/form-elements/radio/DecafRadio.stories.tsx` (imports `./radio.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `IRadioTheme`, merged one level deep over `radioTheme` by
`mergeTheme`; setting `theme` to `undefined` restores the defaults.
