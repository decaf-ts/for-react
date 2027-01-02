# DecafCrudForm (`ngx-decaf-crud-form`)

Dynamic CRUD form container. Binds a reactive `RgxFormGroup` (or the session group), renders
nested children through `DecafLayout`, validates and dispatches submissions to the configured
handlers, and exposes a `DecafCrudFormHandle` ref plus a field-options store published in
`node.session.globals.fieldOptionsRegistry`.

## Consumer API

```tsx
<DecafCrudForm
  ref={formRef}
  formGroup={group}          // or parentForm / node.session.formGroup
  operation="create"         // create | update | read | delete
  action="login"             // overrides submit label + event name
  handlers={handlers}        // event-name -> function or handler class
  fieldOptions={registry}    // field name -> InputOption[] or resolver; synced to the store
  buttons={{ submit: { label }, clear: { text }, delete: { text, icon } }}
  showCancelButton
  helperText="component.crud_form.helper"
  gap="medium"               // default | small | medium | large | none
  flexMode={false}
  card="blank"               // CardSize of the wrapping card
  fullscreen={false}         // wraps the card in a fullscreen container
  target="_self"
  isModalChild={false}
  onSubmit={(event) => save(event.data)}
  onSubmitInvalid={() => announce()}
/>
```

- CREATE/UPDATE render a real `<form data-testid="crud-form" class="dcf-form-grid <operation>"
  id="container-<uid>" novalidate>` with `DecafLayout` over the node children, the translated
  helper and the buttons row (clear, secondary, submit).
- READ/DELETE render `<section data-testid="crud-form" class="dcf-form-grid read|delete"
  id="<uid>">` with the layout, helper, clear button and the delete button only for
  `operation === "delete"` with a `modelId`.
- The root `div.dcf-crud-form-component` always carries `className` and wraps one `DecafCard`
  (sized by `card`, default `blank`), inside `DecafContainer fullscreen` when `fullscreen`.
- Submit label order: `action` literal, `login` handler key, `buttons.submit.label` (with the
  `${locale}.` prefix stripped), `operation.toLowerCase()`, `submit`, translated under `locale`
  (default `component.crud_form`).
- Clear renders when `showCancelButton || buttons.clear` or both are undefined, label
  `buttons.clear.text || "common.back"`. Defaults: submit `primary`/`solid`/expand
  `action ? "block" : "default"`; clear `default`/`clear`/`default`; delete `danger`/`solid`/
  `default` with `common.delete` and icon `trash`; secondary `primary`/`solid`/`default`.
  Configured icons render before the label unless `iconSlot === "end"`.
- Submit resolves the event name through the base form hook (`resolveSubmitEventName`): explicit
  name, `action`, `login` when declared, a sole declared handler key only when it is not a known
  non-submit event (`ComponentEventNames` and `TransactionHooks` values from
  `@decaf-ts/ui-decorators` except `Submit`), else `ComponentEventNames.SUBMIT`. Invalid
  submissions return `false` and emit `onSubmitInvalid` plus
  `node.emit("submitInvalidEvent", payload)`. A registry-disabled submit is a hard gate. The
  disabled registry resets after submit completes and on operation change. Delete emits one
  submit event with role `delete`; secondary emits one named `buttons.secondary.event ||
  "secondary"`.
- `gap` resolves through `resolveFormLayoutGap` (`input ?? modelProps.gap ?? medium`) and
  `FORM_LAYOUT_GRID_GAPS`; the own layout row gap comes from `layoutRowGap[gap]`. `flexMode`
  follows `input ?? modelProps.flexMode ?? false`.
- `fieldOptions` seeds and replaces the field-options store entries whenever the prop changes;
  omitted entries keep the store snapshot unchanged. The store stays published in
  `node.session.globals.fieldOptionsRegistry` and is also writable through the ref.
- `DecafCrudFormHandle`: `setDisabled`, `resetDisabled`, `getDisabled`, `setFieldOption`,
  `resetFieldOptions`.

## Stories

Default, create, update, helperText, read, del, buttonConfig, secondaryAction, fieldOptions,
States, Gaps, CardSizes, FlexMode, Fullscreen, DarkMode, ThemeOverride.

## Spec

`tests/unit/components/crud-form.spec.tsx`
