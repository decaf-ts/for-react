# DecafRange

Native range slider form element rendering the for-angular `ngx-decaf-range` contract as a
native `<input type="range">` bound to the R3 selector field hook.

## What it is

A native-first slider for numeric form values with `min`, `max` and `step` bounds, an inline
label (with the shared required mark) or the translated fallback `aria-label`, the
`--dcf-range-fill` gradient painting the filled track, an optional live value readout with a
suffix, the shared error/hint contract and the `range.css` stylesheet.

## Consumer API

```tsx
<DecafRange
  name="volume"
  label="Volume"                    // inline label; falls back to component.range.aria_label
  min={0} max={100} step={5}        // defaults 0 / 100 / 1
  value={35}                        // default 0; onValueChange receives the next number
  size="default"                    // "small" | "default" | "large"
  showValue                         // renders the live readout
  valueSuffix="×"                   // rendered verbatim, never translated
  disabled
  required
  hint="Choose a volume"
  onValueChange={(next) => setVolume(next)}
  onInput={(detail) => preview(detail.value)}
  onChange={(detail) => save(detail.value)}
  onBlur={(event) => blur(event)}
  onFocus={(event) => focus(event)}
/>
```

- `effectiveValue` reads the bound control value when a control is attached, otherwise the
  numeric value (numeric strings parsed), and falls back to the midpoint `min + span / 2` for
  an absent or non-numeric value without writing it. The fill and `aria-valuenow` therefore
  match the thumb the browser draws before the first interaction.
- `--dcf-range-fill` is `0%` while disabled or when the span is not positive, else the
  clamped `(effectiveValue - min) / span * 100` percentage.
- A bound control drives the displayed value and is never written during render; moving the
  slider sets the numeric value, calls `onValueChange`, writes and marks the bound control
  dirty and emits `{ value: String(target.value), event }` on input and change.
- Element classes: `dcf-range-input`, `w-full appearance-none rounded-full`, the size slot,
  the disabled or enabled track classes, the focus slot, caller `className` and the dark
  palette class.
- `disabled` or a disabled bound control (`control.disabled`) sets the native `disabled`
  attribute, applies the disabled track classes, drops the fill to `0%` and ignores
  input/change events; the bound control stays caller-owned and is never mutated.
- `range.css` carries `.dcf-range-input`, the webkit/moz thumb rules, the disabled thumb rules
  and the `.dcf-range-input.dcf-palette-dark` variant.

## Gotchas (do not regress)

1. Never write the resolved effective value into the model or control from render: an
   untouched range must keep submitting no value.
2. Never compute the painted fill from a raw value that can be `undefined`; use the midpoint.
3. Keep the native range input focusable; never add `aria-hidden` to it.
4. Keep the dark thumb border and gradient under `.dcf-palette-dark`.

## Testing

Spec: `tests/unit/components/range.spec.tsx` — fallback aria label, label association and
required mark, size/focus/disabled slots, bounds reflection, theme override, fill percent,
midpoint for absent/non-numeric values, bound control tracking without writes, numeric events,
readout with suffix and error/hint described-by ids.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/range.spec.tsx
```

Stories: `src/lib/components/form-elements/range/DecafRange.stories.tsx` (imports
`./range.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `IRangeTheme`, merged one level deep over `rangeTheme` by
`mergeTheme`; setting `theme` to `undefined` restores the defaults.

```tsx
<DecafRange theme={{ disabled: "custom-class" }} />
```
