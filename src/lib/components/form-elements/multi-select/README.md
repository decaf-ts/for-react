# DecafMultiSelect

Standalone multi-select dropdown form element rendering the for-angular
`ngx-decaf-multi-select` contract with chips, removable selection and a multiselectable panel.

## What it is

Multi-value selector bound to the R03 selector hook (`useRgxSelectorField`) and sharing the
combobox state, keyboard model, search and top-layer panel wiring with `DecafSelect` through
`useRgxCombobox`. Selected values render as removable chips; selecting never closes the panel;
a search box appears above six options. The unused inherited select interface props (`interface`,
`interfaceOptions`, `cancelText`, `okText`, `selectedText`, `onCancel`) are intentionally omitted.

## Consumer API

```tsx
<DecafMultiSelect
  name="tags"
  label="Tags"                    // translated; with required mark while required
  options={[{ value: "a", text: "Alpha" }]}
  selected={["a"]}                // or array value; resynchronized on external changes
  required
  placeholder="Pick tags"         // translated; defaults to common.select
  hint="Pick at least one"        // or helperText; translated
  formControl={control}           // or formGroup + path/name
  operation={operation}           // READ / DELETE or readonly -> static chips or "-"
  ref={handleRef}                 // DecafSelectHandle: open, close, toggleDropdown
  onSelectedChange={setSelected}
  onValueChange={setValue}
  onSelectionChange={(next) => save(next)}
  onChange={() => {}}             // never emitted by multi-select
  onOpen={() => {}}
  onDismiss={() => {}}
  onListenEvent={forward}
/>
```

- The trigger is `role="combobox"` with `aria-expanded`, `aria-controls` `${id}-listbox`,
  `aria-labelledby` `${id}-label`, `aria-invalid` while error, `aria-required` only while required,
  `aria-describedby` from `resolveDescribedBy`, `aria-activedescendant` only while open and not
  searchable and `tabIndex -1` while disabled. Chips carry a focusable
  `role="button"` remove named `component.multi_select.remove_option` with `{ option }`, removing
  on click, Enter or Space and stopping propagation; the remove affordance is hidden while
  disabled or readonly.
- The chevron toggle button is named `component.multi_select.toggle_options` with
  `aria-expanded`; the panel opens on click, Enter or Space and closes on Escape (refocusing the
  trigger) or focusout outside the wrapper.
- Toggling an option or removing a chip updates `selectedOptions`, `selected`/`onSelectedChange`,
  `value`/`onValueChange` and the bound control (`setValue`, `markAsDirty`) and emits
  `onSelectionChange` with the full array, forwarded through `onListenEvent` as
  `{ name: "selectionChangeEvent", component: "DecafMultiSelect", value }`. The single-select
  `changeEvent` is never emitted.
- `selectedValuesText` maps selected values to translated (`translatable`) or raw option labels
  and omits unknown or empty entries.
- The read-only branch renders the label and static chips (or `"-"`) without any control; the
  standalone error renders only while `error && !inCrudField` and the hint uses the shared helper
  id.

## Testing

Spec: `tests/unit/components/multi-select.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/multi-select.spec.tsx
```

## Theme override (`theme` prop)

`theme` accepts a partial of `IMultiSelectTheme`, merged one level deep over the combined select
and multi-select theme by `mergeTheme`; setting `theme` to `undefined` restores the defaults.
