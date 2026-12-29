# DecafMultiInput

Standalone repeatable text input form element rendering the for-angular
`ngx-decaf-multi-input` contract with add, remove and drag/keyboard reorder affordances.

## What it is

Repeatable single-value input list bound to the R03 field hook (`useRgxField`). Each editing row
is one input of the bound `type` inside an `IonReorderGroup`/`IonReorder` list. The value
contract stays flat: `value` carries the clean payload (blank rows filtered, numbers parsed when
`type === "number"`), while the internal editing rows keep the trailing row being typed. The
component never participates in FormArray coordination.

## Consumer API

```tsx
<DecafMultiInput
  name="tags"                       // default "MultiInputComponent"
  label="Tags"                      // translated; with required mark while required
  locale="component.multi_input"    // default namespace of the row actions
  type="text"                       // "text" (default) | "number" | ...
  value={["alpha"]}                 // clean payload array, scalar or empty
  maxItems={5}                      // hides add at the cap and shows the counter message
  ordenable                         // default true; false hides the drag handles
  required                          // aria-required on the first row only
  placeholder="Tag"                 // translated
  maxlength={80}
  pattern={pattern}
  autocomplete="off"
  inputmode="text"
  spellcheck={false}
  hint="Up to five tags"            // or helperText; translated
  formControl={control}             // or formGroup + path/name
  operation={operation}             // READ / DELETE or readonly -> one line per value
  onValueChange={(next) => save(next)}
  onInput={(detail) => preview(detail.value)}   // { value: raw row, event }
  onChange={(detail) => save(detail.value)}     // { value: payload } on add/remove/reorder/blur
  onBlur={(event) => blur(event)}
  onListenEvent={forward}
/>
```

- Typing patches the editing row, writes the clean payload into value/onValueChange and the
  bound control, and emits `onInput { value: rawRow, event }`; blur emits `onChange { value:
  payload }` and `onBlur`; add, remove and reorder emit `onChange { value: payload }`.
- Enter on a row input is prevented from submitting a form.
- External value writes rebuild the editing rows only when the clean projections differ, so a
  user-typed trailing empty row survives the commit round-trip. Arrays map entry-wise to
  strings, scalars become one row and empty becomes one empty row.
- Rows are read-only lines (`operation` READ/DELETE or `readonly`) or `"-"` when empty. The
  component never participates in FormArray machinery.
- `maxItems` hides the add button at the cap and renders the counter message
  (`component.multi_input.max_items` pending palette below the cap, `max_items_reached` reached
  palette at the cap with `{ "0": maxItems }`); `maxItems={1}` renders one row without an add
  button. The add button shows `add_first` while the value is empty and `add` otherwise with the
  `ti-code-plus` icon.
- Each row carries a borderless input (`id` on row 0, unique `aria-label` from the translated
  label plus 1-based position or `row_label`), a remove `DecafIcon` button (`ti-trash`, only
  while more than one row and not disabled) and an `IonReorder` handle with a
  `switch-vertical` `DecafIcon` button (ArrowUp/ArrowDown keyboard reorder moving focus to the
  landed handle). Drag reorder completes through `detail.complete(false)`.
- `multi-input.css` hides `ion-reorder::part(icon)` so only the projected sprite icon shows.

## Testing

Spec: `tests/unit/components/multi-input.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/multi-input.spec.tsx
```

## Theme override (`theme` prop)

`theme` accepts a partial of `IMultiInputTheme`, merged one level deep over `multiInputTheme`
by `mergeTheme`; setting `theme` to `undefined` restores the defaults.
