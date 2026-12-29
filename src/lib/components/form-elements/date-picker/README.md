# DecafDatePicker

Standalone date picker form element rendering the for-angular `ngx-decaf-date-picker`
contract on Flatpickr.

## What it is

Date selection input bound to the R03 field hook (`useRgxField`) and Flatpickr, supporting the
`single` (default), `multiple`, `range` and `time` modes. Flatpickr is lazily imported inside a
React effect (`import("flatpickr")`), never at module load, so server rendering without
`window` stays safe. The visible Flatpickr alt input receives the translated placeholder, the
label association id, disabled/readOnly, `aria-required` only while required (never native
`required`), `aria-invalid`, `aria-describedby` from `resolveDescribedBy` and the control
classes (with the clear-button padding while the clear shows). Locale and display format follow
the app language: `m/d/Y` for English and `d/m/Y` with the lazily loaded Portuguese locale chunk
for `pt`/`pt-*`; changing the language re-applies both on the live instance.

## Consumer API

```tsx
import "flatpickr/dist/flatpickr.min.css"; // once per application

<DecafDatePicker
  name="dob"
  label="Date of birth"           // translated; with required mark while required
  mode="single"                   // "single" | "multiple" | "range" | "time"
  defaultDate="2024-06-15"        // initial date(s); falls back to value
  value={date}
  placeholder="Pick a date"       // translated
  required                        // aria-required only; never native required
  clearInput                      // forces the clear button while editable
  disableClear                    // never renders the clear button
  ariaDescribedBy="dob-help"
  hint="Today or earlier"         // or helperText; translated
  formControl={control}           // or formGroup + path/name
  operation={operation}           // READ / DELETE or readonly -> read-only text
  onValueChange={(next) => setDate(next)}
  onChange={(detail) => save(detail.value)}          // { value: ISO dateStr }
  onDateChange={(detail) => inspect(detail)}          // { selectedDates, dateStr, instance }
  onListenEvent={forward}
/>
```

- Typed dates: a valid typed date commits on Enter or blur as ISO `Y-m-d`; an invalid typed
  value keeps the prior value and control untouched and keeps the invalid text visible. A
  committed date writes value/onValueChange and the bound control (`setValue`, `markAsDirty`)
  and emits `onChange { value: dateStr }` and `onDateChange { selectedDates, dateStr, instance }`,
  forwarded through `onListenEvent` as `changeEvent`/`dateChangeEvent` with
  `component: "DecafDatePicker"`.
- The clear strip follows the reference rule: `!disableClear && (clearInput || (!required &&
  !!value)) && !!value && !disabled && !readonly`; it clears the hook value and control and
  calls `instance.clear()`.
- `date-picker.css` (imported by the component and bundled into `lib/styles.css`) stretches the
  injected `.flatpickr-wrapper` to 100%. `flatpickr/dist/flatpickr.min.css` is not bundled: the
  application imports it once; the date-picker story imports it for Storybook.
- The read-only branch renders the label and `value || "-"` with no input or Flatpickr.

## Gotchas (do not regress)

1. Never emit the native `required` attribute; announce it only with `aria-required`.
2. Flatpickr must stay lazily imported inside the effect; a top-level import breaks server
   rendering without `window`.
3. Consumers own the Flatpickr vendor stylesheet import; only the wrapper width rule lives in
   `date-picker.css`.

## Testing

Spec: `tests/unit/components/date-picker.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/date-picker.spec.tsx
```

## Theme override (`theme` prop)

`theme` accepts a partial of `IDatePickerTheme`, merged one level deep over `datePickerTheme`
by `mergeTheme`; setting `theme` to `undefined` restores the defaults.
