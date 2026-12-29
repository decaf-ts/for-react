# Forms

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)

Row R03 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `dade7939` (`DECAF-26_newForAngular`; moved from `b618a724`; none of the R03 reference paths changed).

## Problem

An application that renders a decorated model with the React engine path has a rendering tree and services,
but no form state, no validators and no field hooks. `renderRequest` returns a session with no form group, so
a `create` or `update` render has nowhere to hold values; `read` and `delete` cannot be told apart from a form
render in the result; `RgxFormService` only exposes the old id-keyed registry instance methods used by the
legacy path; `ValidatorFactory` returns raw value validators with no parent comparison, no `customTypes` path,
no `validationMessage` rules and no control value parsing; and the component rows that follow (R10, R11, R13)
have no `useRgxForm`, `useRgxField`, `useRgxSelectorField` or `useRgxParent` to build on. The two for-angular
contracts that define form participation (`form-display-elements` and `read-delete-no-form-group`) and the
form-control part of `node-change-dispatch` have no for-react spec yet.

The people who pay are component and application authors: a rendered model form would either lack a
snapshot-driven control store (POLICY E6/E7), drop or misreport display elements and read/delete operations,
or repeat value, validation and event wiring in every input component. The evidence is the for-angular
reference files at `dade7939` named in Sources, the R01 plan notes that leave form state to R03, and the
R01 engine tests that show no form group today.

When this ships, a `create` or `update` render owns a session form store whose controls mirror the for-angular
reactive-form contract, display elements and read/delete follow the two ported contracts, the validator
factory produces control-based validators with parent proxies, and input and form components can bind through
the four hooks with callback props plus `node.emit` (POLICY E8) while the legacy registry path keeps working
until R13.

## Shape

This reuses the R01 render tree and session (`RenderTree`, `RgxRenderSession`, `RgxNodeView`), the R01
component registry `kind` (`field`/`display`), the R02 helpers (`isFormOperation`, `asLength`, `dateFromString`,
`isDefinitionVisibilityHidden`, `cleanSpaces`, `isValidDate`), `RgxRenderingEngine.translate`, the
`RgxServicesProvider` translate and router services, and the for-angular reference contracts. The rules that
change an outcome run in `src/lib/engine` (control model, store helpers, validator factory, render tree/session
wiring) and `src/lib/hooks` (the four hooks), all reachable by Jest.

1. `IRgxRenderRequest` (exists) -> `RgxRenderingEngine.renderRequest` (exists) - resolves source, operation and
   an optional explicit `parentForm`, then delegates to `RenderTree.build`
2. `RenderTree.build` (exists) - creates the session-owned `RgxFormGroup` or `RgxFormArray` (door 1, door 2)
   for `create`/`update` only, attaches the root `props.formGroup`, and marks readonly children
3. `RgxFormService.addControlFromProps` (exists; door 2) - registers each child control with
   `ValidatorFactory.spawn` validators (door 3), page/`childOf` placement, hidden guards and the display mark,
   then hands `props.formControl` (and nested `props.formGroup`) to the node
4. field component node -> `useRgxField` / `useRgxSelectorField` (door 4) - reads the control snapshot with
   `useSyncExternalStore`, derives value, error, success, ids and classes, writes values, and emits
   `inputEvent`/`changeEvent`/`blurEvent`/`focusEvent` through callback props plus `node.emit`
5. form component node -> `useRgxForm` (door 4) + `useRgxParent` (door 4) - validates on submit, extracts
   data with `RgxFormService.getFormData`, and emits the submit payload (door 5) through `node.emit` and
   the `onSubmit` callback
6. out: `RgxNodeView` (exists) re-renders subscribers through `useSyncExternalStore`; the legacy
   `RgxFormService.get(id)` instance path and `RgxFormRenderingEngine.renderFieldDefinition` (exists) stay
   untouched until R13

```mermaid
flowchart TD
    A["IRgxRenderRequest (exists)"] -->|1| B["RgxRenderingEngine (exists)"]
    B -->|2| C["RenderTree (exists)"]
    C -->|2| D["RgxFormGroup / RgxFormArray (door 1)"]
    C -->|3| E["RgxFormService (exists, door 2)"]
    E -->|3| F["ValidatorFactory (exists, door 3)"]
    E -->|3| N["node props formControl / formGroup (door 2)"]
    G["field component (new)"] -->|4| H["useRgxField / useRgxSelectorField (door 4)"]
    H -->|4| D
    I["form component (new)"] -->|5| J["useRgxForm / useRgxParent (door 4)"]
    J -->|5| E
    J -->|5| K["node.emit submitEvent (door 5)"]
    L["RgxNodeView (exists)"] -->|6| G
    L -->|6| I
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "form state" was only the id-keyed `RgxFormService.get(id)` instance registry used by the legacy `renderFieldDefinition` path. A render now also owns a session `formGroup` control tree (E6); the legacy instance API and its static registry stay side by side until R13 (W5) |
| domain | "field vs display" was not represented on the new tree. A child node's registered `kind` (`field`/`display`, default `display`, R01 door 4) now decides whether its control is display-only (empty `null`/`undefined` omitted from `getFormData`) |
| domain | "validator" was a raw value predicate (`(value) => string \| undefined`). The new contract validator takes a control and returns an error map, with a parent proxy for comparisons; the value predicate stays as a legacy wrapper until R10/R11/R13 move the components |
| stored data | nothing to migrate - the form store lives in the session memory; no persisted entity is read or written |
| readers | `useRenderTree` and `RgxNodeView` consumers, the R03 hook and contract specs, and later rows R10, R11 and R13; the legacy `renderFieldDefinition` consumers (`RgxCrudForm`, `RgxCrudField`, `RgxLayout`, `RgxModelRenderer`) keep reading the legacy path unchanged |

Data: none - the form store is in-memory session state; no persisted entity is read or written.

## Surface

None - no HTTP route. The exported TypeScript surface is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Control model | `type RgxValidationErrors = Record<string, unknown>`; `type RgxValidatorFn = (control: RgxAbstractControl) => RgxValidationErrors \| null`; `interface IRgxFormSnapshot { value: unknown; errors: RgxValidationErrors \| null; valid: boolean; invalid: boolean; disabled: boolean; enabled: boolean; dirty: boolean; pristine: boolean; touched: boolean; untouched: boolean; status: "VALID" \| "INVALID" \| "DISABLED" }`; `abstract class RgxAbstractControl { readonly parent: RgxFormGroup \| RgxFormArray \| null; readonly root: RgxAbstractControl; readonly updateOn: FieldUpdateMode; get value(): unknown; get errors(): RgxValidationErrors \| null; get valid/invalid/disabled/enabled/dirty/pristine/touched/untouched(): boolean; get status(); getRawValue(): unknown; setValue(value: unknown, options?: { emitEvent?: boolean }): void; reset(value?: unknown): void; disable(): void; enable(): void; markAsDirty(); markAsPristine(); markAsTouched(); markAsUntouched(); setErrors(errors: RgxValidationErrors \| null): void; updateValueAndValidity(options?: { emitEvent?: boolean }): void; subscribe(listener: () => void): () => void; getSnapshot(): IRgxFormSnapshot }`; `class RgxFormControl extends RgxAbstractControl { constructor(value?: unknown, options?: { validators?: RgxValidatorFn \| RgxValidatorFn[] \| null; updateOn?: FieldUpdateMode; disabled?: boolean }) }`; `class RgxFormGroup extends RgxAbstractControl { constructor(controls?: Record<string, RgxAbstractControl>, options?: { validators?: RgxValidatorFn \| RgxValidatorFn[] \| null; updateOn?: FieldUpdateMode; disabled?: boolean }); controls: Record<string, RgxAbstractControl>; componentProps?: Partial<FieldProperties> & { model?: KeyValue }; addControl(name: string, control: RgxAbstractControl): void; removeControl(name: string): void; contains(name: string): boolean; get(path: string \| (string \| number)[]): RgxAbstractControl \| null }`; `class RgxFormArray extends RgxAbstractControl { constructor(controls?: RgxAbstractControl[], options?: { validators?: RgxValidatorFn \| RgxValidatorFn[] \| null; updateOn?: FieldUpdateMode; disabled?: boolean }); controls: RgxAbstractControl[]; get length(): number; componentProps?: Partial<FieldProperties> & { model?: KeyValue }; at(index: number): RgxAbstractControl \| undefined; push(control: RgxAbstractControl): void; insert(index: number, control: RgxAbstractControl): void; removeAt(index: number): void; get(path: string \| (string \| number)[]): RgxAbstractControl \| null }`; `type RgxFormParent = RgxFormGroup \| RgxFormArray` | Plain objects with ad-hoc accessors (P1): the reference contracts call `FormGroup`/`FormArray`/`FormControl` methods (`at`, `push`, `get`, `disable`, `enable`, `setValue`, `valid`, `errors`), hooks need cached snapshots for `useSyncExternalStore` (E7), and the node handle needs a stable control to disable a sibling; Angular Reactive Forms cannot be imported (no Angular dependency) |
| 2. Store ownership and engine props | `IRgxRenderSession.formGroup?: RgxFormParent`; `IRgxRenderResult.formGroup?: RgxFormParent`; `IRgxRenderRequest.parentForm?: RgxFormParent \| RgxFormControl`; the engine assigns `session.formGroup = request.parentForm` before build; the root build creates `new RgxFormArray()` when `asLength(props.pages) >= 1 \|\| props.multiple === true`, else `new RgxFormGroup()`, only when `session.formGroup === undefined && isFormOperation(operation)` and the root survives visibility; READ/DELETE create none unless `parentForm` is supplied; the root node carries `props.formGroup = session.formGroup`; each controlled child carries `props.formControl` and, only when nested (`multiple === true \|\| type === "Array" \|\| isModel === true`), `props.formGroup` pointing at its owning group (the page group when the owner is a `RgxFormArray`); registration is skipped when the parent node is readonly (READ/DELETE or `readonly: true`) or the child is legacy-readonly under UPDATE; `displayOnly = node.kind === "display"`. New statics on `RgxFormService`: `addControlFromProps(form: RgxFormParent \| RgxFormControl, props: IFormComponentProperties, parentProps?: Partial<IFormComponentProperties>, displayOnly?: boolean): RgxFormParent \| RgxFormControl`; `getFormData(formGroup: RgxFormGroup, model?: Model): Record<string, unknown>`; `validateFields(control: RgxAbstractControl, pk?: string, path?: string): boolean`; `reset(formGroup: RgxFormGroup \| RgxFormControl): void`; `addGroupToParent(parentForm: RgxFormParent, index?: number): RgxFormArray`; `enableAllGroupControls(formGroup: RgxFormArray \| RgxFormGroup): void`; `isUniqueOnGroup(formGroup: RgxFormGroup, operation?: OperationKeys, index?: number): boolean`; `register(control: RgxAbstractControl, props: FieldProperties): void`; `unregister(control: RgxAbstractControl): boolean`; `hasEmptyDisplay(formGroup: RgxFormGroup): boolean`; `markAsField(control: RgxAbstractControl): void`; `getPropsFromControl(control: RgxAbstractControl): FieldProperties`; the legacy instance API and `RgxFormService.get(id)`/`remove(id)`/`mountFormIdPath(renderId, path?)` stay unchanged until R13 | Keeping a registry keyed by form id (the legacy `RgxFormService.get(id)` pattern): POLICY E6 gives the store to the session and forbids a registry by id; keeping forms outside the tree breaks one-session ownership and StrictMode remounts. Recreating Angular's reactive forms wholesale (async validators, RxJS observables): no consumer needs them and E7 asks for subscribe/getSnapshot snapshots |
| 3. Validator factory | `class ValidatorFactory { static spawn(fieldProps: FieldProperties, key: string): RgxValidatorFn; static getFieldValue(control: RgxAbstractControl, fieldType: string, fieldProps: FieldProperties): unknown; static getFieldType(type?: string, customTypes?: string \| string[], options?: unknown[] \| UIFunctionLike, subType?: string): string; static getValidatorValue(key: string, type: string, fieldProps: FieldProperties): unknown; static isTypeBasedValidation(key: string, type: string, customTypes: string \| undefined): boolean; static getValidatorProxy(control: RgxAbstractControl \| RgxFormGroup, key: ComparisonValidationKey): PathProxy<unknown>; static createProxy(control: RgxAbstractControl \| RgxFormGroup): PathProxy<unknown>; static resolveValidatorKeyProps(key: string, type: string, fieldProps: FieldProperties, customTypes?: string): { validatorKey: string; props: KeyValue }; static getValidatorProps(validatorKey: string, type: string, isTypeBased: boolean, value: unknown): KeyValue; static supportedKeys(): string[]; static validatorsFromProps(fieldProps: Partial<FieldProperties>, keys: string[]): (value: unknown) => string \| undefined }`. `spawn` returns a validator named `${key}Validator` with error shape `{ [validatorKey]: props?.["message"] ? errs : true }`; an unknown key throws `Unsupported custom validation`; a throwing validator is logged via `getLogger(ValidatorFactory)` and yields `{ [validatorKey]: "<key> validator failed to validate: <e>" }`; the legacy `validatorsFromProps` returns the first error string and `supportedKeys` returns `Validation.keys()` until the components move | Replacing the value predicate in place: `RgxCrudField` and the legacy `RgxFormService` instance path call `validatorsFromProps(fieldProps, keys)` with a raw value until R13, and `validation.spec.ts` / `engine.spec.ts` pin that; dropping `supportedKeys` breaks `RgxCrudField`'s prop scan. Porting the Angular `ValidatorFn` types: no Angular dependency |
| 4. Hooks and theme | `useRgxField(options: IRgxFormFieldOptions): IRgxFormField`; `useRgxSelectorField(options: IRgxSelectorFieldOptions): IRgxSelectorField`; `useRgxParent(options?: IRgxParentOptions): IRgxParent`; `useRgxForm(options?: IRgxFormOptions): IRgxForm`. `IRgxFormFieldOptions` keys (defaults): `node?`, `formControl?`, `formGroup?`, `activeFormGroupIndex?` (0), `operation?` ("create"), `name?`, `path?`, `for?`, `uid?`, `type?` ("text"), `className?`, `disabled?` (false), `readonly?` (false), `required?`, `multiple?` (false), `arrayItem?`, `checked?` (false), `placeholder?`, `min?`, `max?`, `step?`, `format?`, `maxlength?`, `minlength?`, `pattern?`, `equals?`, `different?`, `lessThan?`, `lessThanOrEqual?`, `greaterThan?`, `greaterThanOrEqual?`, `hidden?` (false), `page?`, `validationMessage?`, `subType?`, `errorPrefix?` ("* "), `maxContentLength?` (-1), `spellcheck?` (false), `inputmode?` ("text"), `autocomplete?` ("off"), `autofocus?` (false), `clearInput?` (false), `disableClear?` (false), `startEmpty?` (true), `fill?` ("outline"), `labelPlacement?` ("stacked"), `alignment?` ("start"), `justify?` ("start"), `hint?`, `helperText?`, `customTypes?`, `updateOn?` ("change"), `onInput?(detail)`, `onChange?(detail)`, `onBlur?(event)`, `onFocus?(event)`. `IRgxFormField` keys: `control?: RgxFormControl`, `activeFormGroup?: RgxFormGroup`, `resolvedFormGroup?: RgxFormGroup \| null`, `value: unknown`, `getValue(): unknown`, `setValue(value: unknown): void`, `handleClearValue(event?): void`, `error: boolean`, `success: boolean`, `errorMessage?: string`, `getErrors(): string \| void`, `inputId: string`, `fieldDomId: string`, `errorDomId: string`, `helperDomId: string`, `elementClass: string`, `resolvedReadonly: boolean`, `activeFormGroupIndex: number`, `inCrudField: boolean`, `HTML5InputTypes: typeof HTML5InputTypes`, `emitInput(detail): void`, `emitChange(detail): void`, `emitBlur(event): void`, `emitFocus(event): void`. `IRgxSelectorFieldOptions` adds `optionMapper?` ({}), `options?` (`(SelectOption \| CheckboxOption)[]`), `compareWith?` (`string \| SelectCompareFn \| null`), with `type SelectOption = { text?: string; value?: unknown; disabled?: StringOrBoolean; [key: string]: unknown }`, `type CheckboxOption = SelectOption` and `type SelectCompareFn = (a: unknown, b: unknown) => boolean`; `IRgxSelectorField` adds `resolvedOptions`, `getSelectedOptionLabel(val?)`, `hasSelectedOption(val?)`, `handleSelect(optionValue)`, `compareValues(a, b)`, `isSelected(optionValue)`; `NO_SELECTION_KEY = "component.select.no_selection"`. `IRgxParentOptions` keys (defaults): `page?` (1), `pages?` (1), `parentForm?`, `children?` ([]), `cols?` (1), `rows?` (1), `cardBody?` ("default"), `cardType?` ("clear"), `breakpoint?` (UIMediaBreakPoints.MEDIUM), `match?` (false); `IRgxParent` keys: the same inputs plus `activePage`, `activeIndex` (1), `preloadCards` (`new Array(1)`), `getActivePage(page, firstClick?)`. `IRgxFormOptions` keys (defaults): `node?`, `formGroup?`, `model?`, `modelId?`, `operation?` ("create"), `multiple?` (false), `path?` (""), `updateOn?` ("change"), `deepMerge?` (false), `allowClear?` (false), `action?`, `rendererId?`, `buttons?`, `target?` ("_self"), `method?` ("event"), `handlers?`, `componentName?`, `isModalChild?`, `activeFormGroupIndex?` (0), `onSubmit?(event)`, `onCancel?()`; `IRgxForm` keys: `formGroup?`, `isFormOperation`, `activeFormGroup?`, `activeFormGroupIndex`, `getFormArrayIndex(index)`, `resolveOwnFormGroup(parentForm, childOf, multiple?)`, `submit(event?, eventName?, componentName?)`, `handleReset()`. Shared exports: `IFormFieldTheme` and `formFieldTheme = { base, disabled, error, success, default }` with the for-angular class strings (verbatim, including `DISABLED_FIELD_CLASSES`), `RgxCrudFieldHostContext` (React context carrying `{ inputId: () => string }`) and the `IRgxInputEventDetail = { value: unknown; event?: Event }` / `IRgxChangeEventDetail = { value: unknown; event?: Event }` details. Outputs are callback props `onInput`/`onChange`/`onBlur`/`onFocus` plus `node.emit("inputEvent" \| "changeEvent" \| "blurEvent" \| "focusEvent", detail)` as POLICY E8 requires | Keeping Angular's signal inputs/outputs inside the hooks (`input()`, `output()`): React components pass an options object and callback props. Keeping the Angular `@ionic/angular` event types: Ionic components arrive in R05/R10/R11; local detail shapes keep the `{ value, event }` contract. Injecting the crud-field host token: React context is the E13 equivalent |
| 5. Submit event payload | `ICrudFormEvent` keeps its inherited `name`/`component?`/`data?`/`handlers?` and gains optional `role?: CrudOperations`, `handler?: UIFunctionLike`, `modelId?: string \| number`; `useRgxForm.submit` builds `{ data, component, name: eventName \|\| action \|\| ComponentEventNames.Submit ("SubmitEvent"), role: operation \|\| "create", handler: handlers[name], handlers, ...(operation !== "create" ? { modelId } : {}) }` and delivers it to `node.emit("submitEvent", payload)` and `options.onSubmit?.(payload)` once; invalid submit returns `false` after logging a warning and calling `RgxFormService.enableAllGroupControls(formGroup)`; `handleReset` on a modal child emits `{ data: null, component, name: "cancel", role, handler, handlers }`; otherwise it resets an editable form when `allowClear` and `operation` is not read/delete, or calls `RgxRouterService.backToLastPage()` | Emitting a component-event object with the legacy `RgxFormDirective.emitSubmit` shape `{ name, component, data }`: the for-angular `ICrudFormEvent` includes `role`, `handler`, `handlers` and `modelId`, and R04's transaction handler consumes those fields (`ctx.instance` is the node, POLICY E14). Keeping the reset/back path inside the component: one hook owns form reset semantics |

- Nothing else in this change is hard to reverse

## Criteria

Test components are small fixtures inside the specs, as in for-angular and R01. The two contracts are
`tests/unit/engine/contract/form-display-elements.spec.tsx` and
`tests/unit/engine/contract/read-delete-no-form-group.spec.tsx`; the node-change-dispatch extension lives in the
existing `tests/unit/engine/contract/node-change-dispatch.spec.tsx`. All other specs live under
`tests/unit/engine/forms/` and `tests/unit/hooks/`.

### S1: form store model and session ownership (P1)

A render owns a reactive control tree for `create`/`update` only, and field components receive their controls.

**Acceptance Criteria**

1. The form model module SHALL export `RgxAbstractControl`, `RgxFormControl`, `RgxFormGroup`, `RgxFormArray`, `RgxValidatorFn`, `RgxValidationErrors`, `IRgxFormSnapshot` and `RgxFormParent` with every member in door 1.
2. WHEN `setValue` runs on an enabled control THEN value, dirty, errors and validity SHALL update, `getSnapshot()` SHALL return a new frozen snapshot once, and each subscriber SHALL be notified once; two `getSnapshot()` calls without a change SHALL return the same object.
3. WHEN a control is disabled THEN `status` SHALL be `DISABLED` and `disabled` SHALL be `true`; descendants of a disabled group or array SHALL report disabled, and `enable()` SHALL restore them.
4. WHEN `updateValueAndValidity()` runs on a `RgxFormControl` with validators THEN `errors` SHALL hold the first validator error map; WHEN `updateOn` is `blur` or `submit` THEN `setValue` SHALL NOT run validators until `updateValueAndValidity()` runs.
5. WHEN a `RgxFormGroup` or `RgxFormArray` is read THEN `value` SHALL be the object or array of child values, `get(path)` SHALL resolve dot paths and numeric indices, and `addControl`, `removeControl`, `contains`, `at`, `push`, `insert`, `removeAt` and `length` SHALL follow door 1.
6. WHEN enabled children change validity THEN a group or array SHALL report `valid` false when any enabled child is invalid, ignore disabled children, and `root` SHALL reach the top control.
7. WHEN `renderRequest` runs with operation `create` or `update` THEN `session.formGroup` SHALL be a `RgxFormGroup`, or a `RgxFormArray` when `asLength(props.pages) >= 1 || props.multiple === true`, `result.formGroup` SHALL be that same instance, and the root node `props.formGroup` SHALL be that instance.
8. IF the operation is `read` or `delete` THEN `session.formGroup` and `result.formGroup` SHALL be `undefined` and the children SHALL still be built; WHEN the request carries `parentForm` THEN `session.formGroup`, `result.formGroup` and the root node `props.formGroup` SHALL be that control for every operation.
9. WHEN `renderNode` builds a root on a session without `formGroup` THEN it SHALL create the form store only for `create`/`update`; a `read`/`delete` session SHALL keep `formGroup` `undefined`.
10. WHEN a field node is built under a form store THEN the engine SHALL register its control at its `path`/`childOf`/page position, put that control on `props.formControl`, and put `props.formGroup` (the owning group, or the page group in a page array) only on nested nodes (`multiple === true`, `type === "Array"` or `isModel === true`).
11. WHEN a display element (registered kind `display`, the default) has a name or path THEN its control SHALL exist and hold any seeded model value, its `null`/`undefined` value SHALL be omitted from `getFormData`, and its `""`, `false`, `0` values SHALL be kept; a field (kind `field`) SHALL keep its key blank or not.
12. WHEN a field and a display element share one path THEN the control SHALL be marked as a field in either registration order; `markAsField(control)` SHALL clear the display mark; `addControlFromProps(form, props)` without the flag SHALL create a field.
13. WHEN `reset` runs on a group THEN an enabled display control outside a collection SHALL keep its value, a disabled display control and any display control inside a collection row SHALL clear to `undefined`, fields SHALL clear to `""` for non-check types, and every control SHALL end pristine and untouched with errors cleared.
14. WHEN `getFormData` runs THEN it SHALL emit nested objects and arrays, drop untouched trailing collection rows, omit disabled simple controls, keep the disabled group/array arms, emit `undefined` for a blank `date`/`datetime-local` control instead of an Invalid Date, and call `enableAllGroupControls` afterwards.

### S2: form service helpers and seed rules (P1)

The store helpers match the reference placement, validation, hidden, array and seed rules.

**Acceptance Criteria**

15. WHEN `addControlFromProps` receives a child with `pages` on the parent THEN it SHALL place it in the page group at `page - 1`, throw `Property 'page' is required and greather than 0 on <name>` for a nested child without a page, and create intermediate groups with a `RgxFormArray` for the multiple `childOf` part.
16. WHEN `validateFields(control)` runs THEN it SHALL mark controls touched and dirty, run their validators, apply the `RgxFormArray` required/disabled rules, skip hidden controls without `includeHidden`, and return `true` for a disabled control.
17. WHEN `hasEmptyDisplay(formGroup)` runs THEN it SHALL return `true` only for an active, visible display control whose value is `null` or `undefined`.
18. WHEN `addGroupToParent(rows, index?)` runs THEN it SHALL push a clone of the control at `index` (last, or 0 for an empty array) with validators kept and values reset (marked display controls hold `undefined`); WHEN `isUniqueOnGroup` finds the same pk in another row THEN it SHALL return `false`.
19. WHEN a control has `visibility.hidden === true` without `includeHidden` THEN `addControlFromProps` SHALL skip it; with `includeHidden` on the field or parent it SHALL register it and keep `0`/`false` seed values.
20. WHEN a control is created from props THEN `required: false` and nullish validation keys SHALL add no validator, `false`/`0`/`""` seeds SHALL be kept, DATE/DATETIME_LOCAL seeds SHALL be normalized or become empty without throwing, a scalar checkbox value SHALL stay as seeded, and `updateOn` SHALL be stored.

### S3: validator factory (P1)

The control-based validator factory ports the reference resolution, proxy and message rules while the legacy value wrapper keeps working.

**Acceptance Criteria**

21. The factory SHALL export the statics in door 3; `spawn` SHALL throw `Unsupported custom validation` for a key not in `Validation.keys()`.
22. WHEN `spawn` receives `required`, `min`, `max`, `minlength`, `maxlength`, `pattern` or `step` THEN the validator SHALL accept the boundary value and include the value just beyond it; type-based `email`, `url` and `password` `type` keys SHALL use their pattern validators.
23. WHEN `getFieldType` receives `checkbox` or `Array` THEN it SHALL return `string`; a single checkbox holding a boolean SHALL be validated as boolean while the `'true'`/`'false'` string payload is validated as string.
24. WHEN `getFieldValue` receives `null`, `undefined`, a valid typed value or a blank string the parser rejects THEN it SHALL return `undefined`, the parsed value, or `undefined` for the blank rejected string.
25. WHEN `spawn` receives a string `validationMessage` THEN it SHALL attach `message` only for a `type` key with `subType`, or for a `type` key without `subType` and without `customTypes`; other keys and non-string messages SHALL keep their own error value.
26. WHEN the `type` key carries `customTypes` THEN the validator SHALL validate the raw control value (not a parsed string), pass `customTypes` to the validator, skip `null`/`undefined`, and never call engine `translate`.
27. WHEN a comparison validator (`equals`, `different`, `lessThan`, `lessThanOrEqual`, `greaterThan`, `greaterThanOrEqual`) runs THEN `getValidatorProxy` SHALL proxy the control's parent group so sibling values resolve through dotted paths; every other key SHALL get an empty proxy.
28. WHEN a validator throws THEN `spawn` SHALL log the error through `getLogger(ValidatorFactory)` and return `{ [validatorKey]: "<key> validator failed to validate: <e>" }`; the validator function SHALL be named `${key}Validator`, and a failure without a message SHALL map the validator key to `true`.
29. WHEN the legacy `supportedKeys()` or `validatorsFromProps(fieldProps, keys)` is called THEN it SHALL return `Validation.keys()` and a value predicate returning the first error string or `undefined`, so `validation.spec.ts` and `engine.spec.ts` pass unchanged.

### S4: field, selector and parent hooks (P1)

The field, selector and parent hooks expose the reference directive behaviour with React snapshots and E8 outputs.

**Acceptance Criteria**

30. The theme module SHALL export `IFormFieldTheme` and `formFieldTheme` with the reference class strings; `useRgxField` `elementClass` SHALL be `base`, the caller `className`, and the state class in precedence `disabled`, `error`, `success`, `default`.
31. WHEN `useRgxField` resolves ids THEN `inputId` SHALL be `for`, else `${name}-${uid}` when `name` is set, else `${uid}-control`; `fieldDomId` SHALL be the `RgxCrudFieldHostContext` host `inputId()` when present, else `inputId`; `errorDomId` and `helperDomId` SHALL be `${fieldDomId}-error` and `${fieldDomId}-helper`.
32. WHEN the field is an array item (`arrayItem ?? multiple`) of a `RgxFormArray` THEN `activeFormGroup` SHALL be the group at `activeFormGroupIndex` and `control` the control at `path || name` of that group; otherwise `resolvedFormGroup` SHALL be the `formControl.parent` or the supplied `formGroup` and `control` the supplied control or the group control.
33. WHEN `useRgxField` reads or writes values THEN `getValue()` SHALL return and keep `false`, `0` and `""` values, `setValue` SHALL write the control and update validity, `handleClearValue` SHALL set the control value to `null` and mark it dirty, and a control snapshot change SHALL re-render the consumer.
34. WHEN `useRgxField` computes error state THEN a control SHALL be invalid for display when `!valid && (touched || !pristine)` or `!valid && dirty && updateOn === "change"`; `error` and `success` SHALL follow the valid/invalid/pristine rule; `getErrors()` SHALL prefix `errorPrefix` (default `* `) and resolve the first error message through the translate service (`errors.<key>` unless the key contains `errors`, `|` args, object args, raw spaced message kept) and `validationMessage`.
35. WHEN the component calls `emitInput`, `emitChange`, `emitBlur` or `emitFocus` THEN the hook SHALL call the matching `onInput`/`onChange`/`onBlur`/`onFocus` option and call `node.emit("inputEvent" | "changeEvent" | "blurEvent" | "focusEvent", detail)` with the same payload; the hook SHALL expose `resolvedReadonly`, `activeFormGroupIndex`, `inCrudField`, `HTML5InputTypes` and the option defaults in door 4.
36. The selector hook SHALL export `NO_SELECTION_KEY = "component.select.no_selection"`; `handleSelect` SHALL ignore disabled fields and call `setValue`; `compareValues` SHALL use a function comparator, a string property comparator on two objects, or strict equality; `isSelected` SHALL cover scalar and array values; `getSelectedOptionLabel` SHALL resolve the matching option text or `String(val)` (empty for `null`/`""`); `hasSelectedOption` SHALL be true only for a labelled matching option.
37. WHEN `options` contains an empty-value blank-label option THEN `resolvedOptions` SHALL replace its `text` with the translated `component.select.no_selection` without mutating the input, leave options with labels and lists without an empty option untouched, and recompute when the active language changes.
38. WHEN `useRgxParent` runs THEN it SHALL expose the inputs with the door 4 defaults, `getActivePage(page, firstClick?)` SHALL return the child at `page` immediately, set `activePage` to a shallow copy after 25 ms and `activeIndex` to `page`, return the cached `activePage` on a repeated click for the same page, and clear the pending timer on unmount.

### S5: form hook, submit payload and contracts (P1)

The form hook validates and emits the CRUD event, and the ported contracts and legacy specs pass.

**Acceptance Criteria**

39. WHEN `useRgxForm` runs THEN `isFormOperation` SHALL be `false` for `read`/`delete`; `getFormArrayIndex(index)` SHALL return `undefined` when `multiple` is true and the store is not a `RgxFormArray`, return the enabled root group when it is a group, and return the array item at `index` (enabling it when disabled); `resolveOwnFormGroup(parentForm, childOf, multiple?)` SHALL return only an own array or group at `childOf`, never an ancestor; `activeFormGroup` SHALL be `getFormArrayIndex(activeFormGroupIndex)`.
40. WHEN `submit()` runs with an invalid form THEN it SHALL return `false`, call `RgxFormService.enableAllGroupControls` and notify no `onSubmit`; WHEN valid THEN it SHALL call `onSubmit` and `node.emit("submitEvent", payload)` once only when the extracted data has keys or `hasEmptyDisplay` is true.
41. WHEN `submit()` emits THEN the payload SHALL be `{ data, component, name: eventName || action || "SubmitEvent", role: operation || "create", handler: handlers[name], handlers }` plus `modelId` only when the operation is not `create`; the `ICrudFormEvent` interface SHALL carry the optional `role`, `handler` and `modelId` members.
42. WHEN `handleReset` runs THEN a modal child (`isModalChild`) SHALL emit the cancel payload `{ data: null, component, name: "cancel", role, handler, handlers }`; an editable form (`operation` not `read`/`delete`) with `allowClear` SHALL call `RgxFormService.reset(formGroup)`; otherwise it SHALL call `useRgxServices().router.backToLastPage()`.
43. The ported contract specs SHALL pass: every `form-display-elements` case (fields keep control, typed value and blank key; display elements emit no empty key and keep seeded values; nested and collection values; untouched rows; reset rules; wizard page positions; display-only submit; field-wins sharing; direct service call), every `read-delete-no-form-group` case (`read`/`delete` no group, `create`/`update` group and array, explicit `parentForm`, `renderNode`), and the extended `node-change-dispatch` case where the controlling field handler disables and enables the sibling `props.formControl` and the rendered input.
44. The existing specs `tests/unit/engine.spec.ts`, `tests/unit/validation.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/visibility.spec.tsx`, `tests/unit/form-validation-parity.spec.tsx`, `tests/unit/components-behavior.spec.tsx`, `tests/unit/crud-field-provider-sync.spec.tsx`, `tests/unit/surface.spec.ts`, `tests/unit/engine/core/**` (with the new root-export assertion) and the unchanged R01 contract specs SHALL pass, and the package root SHALL export `RgxAbstractControl`, `RgxFormControl`, `RgxFormGroup`, `RgxFormArray`, `useRgxForm`, `useRgxField`, `useRgxSelectorField`, `useRgxParent`, `formFieldTheme` and `RgxCrudFieldHostContext`.
45. The gates `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular` and `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` SHALL exit 0.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rewriting `RgxCrudForm`, `RgxCrudField`, `RgxLayout`, `RgxFieldset`, `RgxSteppedForm` or the legacy renderer to use the new store and hooks | R10, R11, R13 own the component rows; W5 keeps the legacy path until R13 |
| Removing the `RgxFormService.get(id)` static registry or the legacy `Rgx*Directive` classes | R13 removes the legacy path and R16 the directives |
| Ionic `IonInput`/`IonSelect` components and `@ionic/angular` event detail types | Ionic base arrives in R05 and the form elements in R10/R11 |
| Loading records, submit transactions and `NgxTransactionHandler` | R04 owns the transaction pipeline (POLICY E14) |
| async validators, RxJS `valueChanges` observables, full Angular Reactive Forms parity | no consumer needs them; E7 uses subscribe/getSnapshot snapshots |
| `useRgxSelectorField` modal/overlay selection and search behaviours | live in the concrete select/checkbox components of R10/R11 |
| `src/diagrams/**` and any legacy component CSS | out of the program (AD-010) and component rows |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Form model source | hand-written `RgxFormControl`/`RgxFormGroup`/`RgxFormArray` in `src/lib/engine/form-controls.ts` mirroring the Angular subset used by the reference contracts | for-react has no Angular dependency and no new dependency is allowed; E7 asks for cached snapshots | n |
| Field vs display classification | the R01 registered `kind` (`field`/`display`, default `display`) replaces Angular's reflection over a `formControl` input; a component registered without kind is a display element and `addControlFromProps` without the flag is a field | POLICY E3 declares the kind at registration; the reference "unregistered tag means field" cannot occur because R01 refuses unregistered tags at `renderRequest` (C18) | n |
| Control events | `subscribe`/`getSnapshot` stores replace Angular's `events` and RxJS `valueChanges`/`statusChanges` | POLICY E7 requires a cached immutable snapshot for `useSyncExternalStore` | n |
| Output callbacks | `inputEvent`/`changeEvent`/`blurEvent`/`focusEvent` become `onInput`/`onChange`/`onBlur`/`onFocus` options plus `node.emit("inputEvent" \| "changeEvent" \| "blurEvent" \| "focusEvent", detail)` | POLICY E8 maps Angular outputs to callback props plus `node.emit` | n |
| Crud-field host token | `RgxCrudFieldHostContext` React context replaces the `DCF_CRUD_FIELD_HOST` `InjectionToken` | E13 and the React hook pattern; R13 provides it | n |
| Reset navigation | `handleReset` calls `useRgxServices().router.backToLastPage()` instead of Angular `Location.back()` | R02 `RgxRouterService` is the React navigation service and has no Angular Location | n |
| Event detail types | local `IRgxInputEventDetail = { value: unknown; event?: Event }` and `IRgxChangeEventDetail = { value: unknown; event?: Event }` replace `@ionic/angular`'s types in the base hooks | Ionic element wrappers arrive in R05/R10/R11; the `{ value, event }` shape is what the hooks emit | n |
| Value parser | `getFieldValue` uses `parseValueByType` from the installed `@decaf-ts/ui-decorators` | for-react already imports it and the installed 1.8.2 is newer than the for-angular branch's copy; the reference blank-string catch is kept | n |
| Legacy validator wrapper | `ValidatorFactory.supportedKeys()` and `validatorsFromProps(fieldProps, keys)` stay as value-based wrappers over the same resolution rules until R10/R11/R13 | `RgxCrudField` and the legacy `RgxFormService` instance path call them; `validation.spec.ts` and `engine.spec.ts` pin them and the row removes nothing | n |
| `renderNode` contract adaptation | the ported contract constructs the session with `new RgxRenderSession(undefined, { operation })` and calls `RgxRenderingEngine.renderNode(definition, { session })` | R01 door 2 requires a session created by the engine; for-angular's `renderNode` creates one from `ctx.operation` | n |
| `useRgxForm` position | new hook in `src/lib/hooks/useRgxForm.ts`; legacy `RgxFormDirective` class stays until R16 | E9 maps abstract base directives to hooks; W5 keeps the legacy class | n |
| Theme values | `formFieldTheme` class strings copied verbatim from for-angular `directives/form-field/config.ts`, including `DISABLED_FIELD_CLASSES` | C2/C3 theme parity; for-react has no `src/lib/shared/constants.ts` | n |

**Open questions:** none - the row follows the approved program decisions and the for-angular contract.

## Skills

- Repository-local skills: none exist yet (`workdocs/ai/skills/` does not exist; R06 creates `decaf-react-component`).
- Implementer and reviewer: `spec-lean` (plan, checks, build, verification gates), `typescript` (control model, validator
  and hook types), `context7-mcp` (React 19 `useSyncExternalStore` and effects facts), for-angular
  `decaf-angular-renderer` (engine/decorator contract reference), for-angular `decaf-angular-testing` (what each ported
  spec must cover). Reviewer also: `code-reviewer`.
- Reference only: `vitest` (React testing patterns; Jest stays the runner). Not applicable: `frontend-design`,
  `accessibility-audit`, `playwright-cli`, `playwright-tests` and the Angular component/styling skills, because this
  row adds no screen or component; `security-check` applies only if a change touches HTML/SVG/URL sinks (none expected).

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - program rules, especially E2, E3, E4, E6, E7, E8, E9, E13, W2,
  W3, W5
- [STATE.md](../../STATE.md) - AD-004, AD-005, AD-015 and the owner approval of remaining rows
- for-angular `dade7939`: `src/lib/services/NgxFormService/NgxFormService.ts` and its spec,
  `src/lib/shared/ValidatorFactory.ts` and its spec, `src/lib/shared/tokens.ts`, `src/lib/directives/form/**`,
  `src/lib/directives/form-field/**`, `src/lib/directives/form-selector-field/**`,
  `src/lib/directives/parent-component/**`, `src/lib/engine/NgxRenderingEngine.ts` (form store creation and child
  registration), and the contracts `src/lib/engine/contract/form-display-elements-contract.spec.ts`,
  `read-delete-no-form-group-contract.spec.ts` and `node-change-dispatch-contract.spec.ts` - behaviour contract
- `workdocs/ai/specs/features/react-engine-core/` - R01 plan, checks and engine style
- `workdocs/ai/specs/.history/services-i18n-storage/` - R02 plan, checks and evidence style
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/project/instructions.md` - form group
  ownership, READ/DELETE no form group, display elements and hidden visibility decisions
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/decaf-angular-renderer/references/decorators-engine-contract.md`
  - decorators-to-engine contract rows for forms and visibility
