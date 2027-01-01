# DecafSelect

Standalone select dropdown form element rendering the for-angular `ngx-decaf-select` contract as
a custom combobox panel (default) or an Ionic `IonSelect` branch (`native: false`).

## What it is

Single-selection dropdown bound to the R03 selector hook (`useRgxSelectorField`). The default
combobox shares its state, keyboard model, search and top-layer panel wiring with
`DecafMultiSelect` through `useRgxCombobox` (`select-combobox.ts`); above six options
(`SELECT_SEARCH_THRESHOLD`) the panel renders a search box that filters case-insensitively on the
rendered text. The Ionic branch renders `IonSelect`/`IonSelectOption` with the reference interface
resolution: more than ten options upgrade a `popover` request to `modal` (`resolveSelectInterface`),
at most one option forces `popover`.

## Consumer API

```tsx
<DecafSelect
  name="country"
  label="Country"                 // translated; with required mark while required
  options={[{ value: "br", text: "Brazil" }]}
  value={country}
  required
  placeholder="Pick one"          // translated; defaults to common.select
  native                          // true (default) combobox | false IonSelect
  controlled={false}              // true keeps the host value on selection
  interface="popover"             // Ionic overlay interface; default "popover"
  interfaceOptions={{}}           // cssClass dcf-select-popover injected under caller options
  cancelText="Cancel"
  okText="OK"
  selectedText={null}
  clearInput                      // forces the clear button while editable
  disableClear                    // never renders the clear button
  ariaDescribedBy="country-help"
  hint="Used for shipping"        // or helperText; translated
  formControl={control}           // or formGroup + path/name
  operation={operation}           // READ / DELETE or readonly -> read-only label
  ref={selectRef}                 // DecafSelectHandle: open, close, toggleDropdown
  onValueChange={setCountry}
  onChange={(detail) => save(detail.value)}
  onOpen={() => {}}
  onCancel={() => {}}
  onDismiss={() => {}}
  onBlur={(event) => blur(event)}
  onFocus={(event) => focus(event)}
  onListenEvent={forward}
/>
```

- The trigger is `role="combobox"` with `aria-haspopup="listbox"`, `aria-expanded`,
  `aria-controls` only while open, `aria-labelledby` `${id}-label` when labelled (else
  `aria-label` with the placeholder or translated `common.select`), `aria-required` only while
  required, `aria-disabled`, `aria-invalid`, `aria-describedby` and `aria-activedescendant` only
  while open and not searchable. No native `<select>` is rendered.
- `className` is applied to the root wrapper (`.dcf-select-component`), which is the flex item
  analog of the Angular `ngx-decaf-select` host class, in both the editable and read-only
  branches; the label and inner trigger keep receiving it as before (caller layout classes such
  as `min-w-0 flex-1` size the root).
- The panel is promoted through `useRgxOverlayPanel` (`align: "auto"`, `placement: "auto"`,
  `matchWidth: false`) while keeping the absolute dropdown classes as the no-Popover-API fallback.
- Keyboard: Enter/Space/ArrowDown open; ArrowUp/ArrowDown move with wrap; Home/End jump; Enter
  selects the active option once; Escape closes and refocuses the trigger; Tab closes without
  trapping focus; focusout closes only when focus leaves the wrapper. Disabled or readonly
  controls never open.
- Selection writes value/onValueChange and the bound control (direct or group control, marked
  dirty) unless `controlled`; `onChange` receives `{ value: originalValue, event }` and every
  output is forwarded through `onListenEvent` as `{ name, component: "DecafSelect", ...detail }`.
- Clear rule: `!disableClear && (clearInput || (!required && shownValue)) && shownValue &&
  !disabled && !readonly`. Clearing sets value to `undefined` and the bound control to `null`
  (marking it dirty).
- The read-only branch renders only the label and the matched option label (translated when
  `translatable && hasSelectedOption`) else the raw matched label or value or `"-"`.
- Required announcement uses `aria-required="true"`; the native `required` attribute is never
  emitted.

## Render-node handle

When the component is rendered by the engine, it calls `node.expose({ handleSelect })` on the
render node (`selectApiRef`/`useEffect` in `DecafSelect.tsx`). `handleSelect(value, event?)`
performs the same selection as clicking an option: it ignores disabled controls and disabled
options, writes the value/onValueChange/bound control (marking it dirty) unless `controlled`,
emits `changeEvent` through the field and `onListenEvent` with `{ name: "changeEvent", component:
"DecafSelect", value, event }`, and closes the combobox panel. The effect returns the disposer
provided by `node.expose`, so it cleans up on unmount and re-exposes when the `node` prop changes.

## Gotchas (do not regress)

1. The Ionic `modal` pseudo-interface waits for R14's `DecafList`; R11 binds Ionic 9's `modal`
   interface directly and renders every resolved option.
2. `parseSelectLabel` (Angular shadow-DOM label rewrite) is intentionally not ported.
3. The controlled branch emits the requested value while displaying the host value until the
   host changes it; it never writes the control.
4. Engine-driven `node.expose({ handleSelect })` is additive, but it overwrites any
   consumer-exposed `handleSelect` on the same render node; only one exposed `handleSelect`
   handler exists per node. Re-exposing replaces the previous one and the disposer runs on
   unmount or when `node` changes.

## Testing

Spec: `tests/unit/components/select.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/select.spec.tsx
```

## Theme override (`theme` prop)

`theme` accepts a partial of `ISelectTheme`, merged one level deep over `selectTheme` by
`mergeTheme`; setting `theme` to `undefined` restores the defaults.
