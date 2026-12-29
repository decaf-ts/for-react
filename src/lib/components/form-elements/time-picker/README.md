# DecafTimePicker

Standalone time picker form element rendering the for-angular `ngx-decaf-time-picker` contract
on Flatpickr in time-only mode.

## What it is

Time selection input bound to the R03 field hook (`useRgxField`) and Flatpickr (`enableTime:
true`, `noCalendar: true`, `dateFormat: "H:i"`, `time_24hr: false`, `minuteIncrement: 1`).
Flatpickr is lazily imported inside a React effect (`import("flatpickr")`), never at module
load, so server rendering without `window` stays safe. Selections emit `H:i` values (24-hour
format even though the picker UI shows 12-hour AM/PM). `defaultTime` is read only at
initialization; external changes are ignored after mount.

## Consumer API

```tsx
import "flatpickr/dist/flatpickr.min.css"; // once per application

<DecafTimePicker
  name="start"
  label="Start time"             // translated; with required mark while required
  defaultTime="09:00"            // initial time read once; falls back to value
  value={time}
  placeholder="Pick a time"      // translated
  required                       // aria-required only; never native required
  clearInput                     // forces the clear button while editable
  disableClear                   // never renders the clear button
  ariaDescribedBy="start-help"
  hint="24-hour time"            // or helperText; translated
  formControl={control}          // or formGroup + path/name
  operation={operation}          // READ / DELETE or readonly -> read-only text
  onValueChange={(next) => setTime(next)}
  onChange={(detail) => save(detail.value)}   // { value: H:i }
  onTimeChange={(time) => inspect(time)}      // H:i string
  onListenEvent={forward}
/>
```

- A selection writes the `H:i` string to value/onValueChange and the bound control (`setValue`,
  `markAsDirty`) and emits `onChange { value: dateStr }` and `onTimeChange(dateStr)`, both
  forwarded through `onListenEvent` as `changeEvent`/`timeChangeEvent` with
  `component: "DecafTimePicker"`.
- The clear strip follows the reference rule (`!disableClear`, `clearInput` or `(!required &&
  !!value)`, a value, enabled, not readonly); it clears the hook value and control and calls
  `instance.clear()`.
- The visible input carries the mapped attributes (placeholder, disabled, readOnly,
  `aria-required` only while required, `aria-invalid`, `aria-describedby`), the `control` and
  `controlClearable` classes, the clock `DecafIcon`, the standalone error and the translated
  hint; the read-only branch renders the label and `value || "-"`.
- The Flatpickr stylesheet (`flatpickr/dist/flatpickr.min.css`) is not bundled; consumers
  import it once (the date-picker story imports it for Storybook).

## Gotchas (do not regress)

1. Never emit the native `required` attribute; announce it only with `aria-required`.
2. Flatpickr must stay lazily imported inside the effect.
3. The emitted value is always 24-hour `HH:mm`, regardless of the `time_24hr: false` picker UI.

## Testing

Spec: `tests/unit/components/time-picker.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/time-picker.spec.tsx
```

## Theme override (`theme` prop)

`theme` accepts a partial of `ITimePickerTheme`, merged one level deep over `timePickerTheme`
by `mergeTheme`; setting `theme` to `undefined` restores the defaults.
