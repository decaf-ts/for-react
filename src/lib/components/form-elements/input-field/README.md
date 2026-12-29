# DecafInputField

Standalone text/number input form element rendering the for-angular `ngx-decaf-input`
contract as a native `<input>` bound to the R3 form hook.

## What it is

General-purpose input element supporting the HTML5 input types, validation-state styling
(error/disabled; success paints the default palette), form group or standalone binding through
`useRgxField`, translated label and hint, the shared `DecafFieldError`, the read-only branch and
the inline clear button of the browser date and time picker types (`date`, `time`,
`datetime-local`, `month`, `week`).

## Consumer API

```tsx
<DecafInputField
  name="email"
  type="email"                   // HTML5 type; default "text"
  formControl={control}          // or formGroup + path/name
  label="Email"                  // translated; required mark while required
  required
  placeholder="you@x.com"        // translated
  size="small"                   // "small" | "default" | "large"
  minlength={3}
  maxlength={80}
  min={0} max={10} step={1}
  pattern={pattern}
  spellcheck={false}
  autocomplete="off"
  inputmode="email"
  autofocus
  clearInput                     // forces the clear button on picker types only
  disableClear                   // never renders the clear button; wins over clearInput
  ariaDescribedBy="email-help"   // combined with the error and helper ids
  hint="Used for sign-in"        // or helperText; translated
  operation={operation}          // "read" / "delete" or readonly -> plain text view
  value={value}
  error={false}                  // explicit override; undefined uses the hook state
  success={undefined}
  onValueChange={(next) => setValue(next)}
  onInput={(detail) => preview(detail.value)}    // { value: raw string, event }
  onChange={(detail) => save(detail.value)}      // { value: raw string, event }
  onBlur={(event) => blur(event)}
  onFocus={(event) => focus(event)}
/>
```

- The native input text is the single writer: typing keeps partial numbers (`-`, `1e`, `1.`),
  `1.50`, `1e3` and leading zeros; an external `value` or control change writes the DOM value
  only while `matchesFieldValue` is false (numeric equivalence only for `type="number"`).
- `input`/`change` parse `type="number"` to `null` for `""` else `+raw`, keep the raw string
  for other types, write the value/control and emit `{ value: raw, event }`.
- `error`/`success` are optional boolean overrides; an explicit `false` clears a
  control-derived error.
- Classes: the size slot, base utilities, caller `className`, exactly one state entry
  (disabled, error, or the default palette that success also paints), plus the dark palette
  class (`dcf-palette-dark`) while in dark mode.
- Required announcement uses `aria-required="true"`; the native `required` attribute is never
  emitted.
- `disabled` or a disabled bound control (`control.disabled`) sets the native `disabled`
  attribute, applies the disabled state classes, hides the clear button and ignores
  input/change/clear events. A bound control stays caller-owned and is never mutated.
- Clear button rule: `!disableClear && clearableType (case-insensitive) &&
  (clearInput || (!required && !!value)) && !!value && !disabled && !readonly`. Clicking it
  clears the value, writes `null` and dirty to the resolved control and calls `onValueChange`.
- The error (`DecafFieldError`, rendered only while `error && !inCrudField`) and the translated
  hint are independent blocks; `aria-describedby` lists caller ids, then the error id (while
  `error && (inCrudField || formControl)`), then the helper id last.

## Gotchas (do not regress)

1. Never add a controlled `value` to the native input: partial numbers such as `-` or `1e`
   would be wiped while typing (for-angular BUG-25-12-2026-01).
2. Clearable types only: typed inputs never render the clear button, even with `clearInput`.
3. Placeholder palette stays `placeholder:text-gray-500 dark:placeholder:text-white/50` (4.5:1).
4. The placeholder is translated only when non-empty; `min`/`max`/`step` are forwarded to the
   native input.
5. The read-only branch masks `type="password"` values and shows `-` for empty values.

## Testing

Spec: `tests/unit/components/input-field.spec.tsx` — branch rendering, mapped attributes,
aria contract, described-by order and crud-field host, state/size classes with the dark class,
clear button sweep and clear, single-writer number/leading-zero text, external value/control
sync, events and the theme override helper.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/input-field.spec.tsx
```

Stories: `src/lib/components/form-elements/input-field/DecafInputField.stories.tsx` (imports
`../error-message/error-message.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `IInputFieldTheme`, merged one level deep over `inputFieldTheme`
by `mergeTheme`; setting `theme` to `undefined` restores the defaults.

```tsx
<DecafInputField theme={{ readonlyGroup: "custom-class" }} />
```
