# DecafCrudField (`ngx-decaf-crud-field`)

Model-driven CRUD field adapter. Dispatches rendering to the production form elements based on
the `type` prop: `pin`, `password`, `textarea`, `radio`, `select` (+ `multiple` -> multi-select),
`checkbox`, `file` (+ `multiple` -> file-upload), everything else -> input field. Owns the form
wiring: control resolution, value sync, dirty marking, options pipeline, field-options registry
join and error/helper display.

## Consumer API

Usually rendered by the engine, but direct use is supported:

```tsx
<DecafCrudField
  name="propName"           // control key
  path="child.propName"     // dot-notated control lookup path; overrides name
  type="select"             // text | pin | password | textarea | radio | select | checkbox | file
  formGroup={group}         // or node.session.formGroup / formControl
  options={options}         // CrudFormFieldOptions: array | resolver | model-class resolver
  optionsMapper={{ text: "name", value: "id" }}
  multiple={false}          // select -> multi-select, file -> file-upload
  switcher={false}          // checkbox -> toggle-switch appearance
  accept={["image/*"]}      // file fields
  valueType="base64"        // file fields: base64 | files
  maxFileSize={1}           // file fields, MB
  helperText="component.crud_field.help"
  onInput={...} onChange={...} onBlur={...} onFocus={...}
/>
```

- Control resolution follows `formGroup ?? parentForm ?? node.session.formGroup` with lookup
  `path || name`. Checkbox groups seed their selection from `checked` options when the value is
  not an array.
- Child events update the local value and the bound control (set + dirty when changed) and emit
  the matching `onInput`/`onChange`/`onBlur`/`onFocus` callback plus `node.emit`. A single-file
  child forwards its event without overwriting the control.
- `optionsSource` is the single source `registryEntry ?? options`. A resolver runs once per new
  function reference; stale or destroyed settlements are dropped and a rejected resolver, a model
  class without repository or a non-array result keeps the fallback. Pipeline order: model-class
  repository query, `optionsMapper` (function per row or key map through `dataMapper`; `{}`
  defaults to `{ value: pk, text: pk }` only for the repository source), translation when
  `translatable`, `stripHTML`, flag normalization, and the SELECT-only empty option.
- A string source renders no options and hides the closest `.dcf-grid-col` column.
- The wrapper renders `DecafFieldError` with `getErrors() || errorMessage` alongside the
  translated helper; both ids derive from the wrapper's instance-unique `inputId`, exposed through
  `RgxCrudFieldHostContext`.
- `visibility.hidden === true` hides the wrapper (`hidden` + `dcf-hidden`); authored boolean
  `hidden` is ignored.
- `theme` overrides the `field` and `helper` slots through `mergeTheme`.

## Stories

Default, Types, States, TextField, NumberField, PasswordField, TextareaField, RadioField,
SelectField, MultiSelectField, FileField, FileUploadField, Disabled, Validation error, Validation
message, Error prefix, Option sources, Options mapper, Theme override, Dark mode.

## Spec

`tests/unit/components/crud-field.spec.tsx`
