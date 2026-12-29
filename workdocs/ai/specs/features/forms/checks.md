# Forms checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run form-model: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/forms/form-controls.spec.ts`
Run form-service: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/forms/form-service.spec.ts`
Run validator-factory: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/forms/validator-factory.spec.ts`
Run contract-display: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/form-display-elements.spec.tsx`
Run contract-read-delete: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/read-delete-no-form-group.spec.tsx`
Run contract-node-change: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/node-change-dispatch.spec.tsx`
Run hook-parent: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxParent.spec.tsx`
Run hook-field: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxField.spec.tsx`
Run hook-selector: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxSelectorField.spec.tsx`
Run hook-form: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxForm.spec.tsx`
Run engine-core: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core tests/unit/engine/contract`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine.spec.ts tests/unit/validation.spec.ts tests/unit/rendering.spec.tsx tests/unit/visibility.spec.tsx tests/unit/form-validation-parity.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/crud-field-provider-sync.spec.tsx tests/unit/surface.spec.ts`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/forms/plan.md`

59 checks in 5 slices · 5 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/engine/forms/form-controls.spec.ts`, `tests/unit/engine/forms/form-service.spec.ts`,
`tests/unit/engine/forms/validator-factory.spec.ts`, `tests/unit/engine/contract/form-display-elements.spec.tsx`,
`tests/unit/engine/contract/read-delete-no-form-group.spec.tsx`, the extended
`tests/unit/engine/contract/node-change-dispatch.spec.tsx`, and `tests/unit/hooks/useRgxParent.spec.tsx`,
`useRgxField.spec.tsx`, `useRgxSelectorField.spec.tsx`, `useRgxForm.spec.tsx`. Test names in the proofs below are the
names the specs use; the implementer keeps them as written.

## Checks

### S1 - form store model and session ownership

**C1** - The form model module exports `RgxAbstractControl`, `RgxFormControl`, `RgxFormGroup`, `RgxFormArray`, `RgxValidatorFn`, `RgxValidationErrors`, `IRgxFormSnapshot` and `RgxFormParent` with the door 1 members (AC 1)
Proof: run form-model | ✓ exports the form model classes and snapshot contract

**C2** - A control keeps one cached frozen snapshot until a change, then notifies each subscriber once per mutation (AC 2)
Proof: run form-model | ✓ updates value dirty state snapshot and notifies subscribers once

**C3** - A disabled control reports status DISABLED, disabled descendants inherit it, and enable restores them (AC 3)
Proof: run form-model | ✓ marks disabled controls and descendants with the disabled status

**C4** - updateValueAndValidity runs validators and updateOn blur or submit defers validation until it runs (AC 4)
Proof: run form-model | ✓ runs validators on updateValueAndValidity and respects updateOn

**C5** - Group and array values, dot paths and structural operations follow door 1 (AC 5)
Proof: run form-model | ✓ resolves group and array values dot paths and structural operations

**C6** - Group validity aggregates enabled children, ignores disabled children and root reaches the top (AC 6)
Proof: run form-model | ✓ aggregates validity from enabled children and reaches the root

**C7** - A reset control returns to its empty value with pristine and untouched state and cleared errors (AC 13)
Proof: run form-model | ✓ resets a control to empty value and pristine untouched state

**C8** - renderRequest creates a RgxFormGroup for create and update, and a RgxFormArray when pages or multiple is set (AC 7)
Proof: run contract-read-delete | ✓ keeps create FormGroup behavior
Proof: run contract-read-delete | ✓ keeps update FormGroup behavior
Proof: run contract-read-delete | ✓ keeps create FormArray behavior for multiple/pages
Proof: run contract-read-delete | ✓ keeps update FormArray behavior for multiple/pages

**C9** - read and delete renderRequest leave session.formGroup and result.formGroup undefined and still build the children (AC 8)
Proof: run contract-read-delete | ✓ keeps read render without a created form group
Proof: run contract-read-delete | ✓ keeps delete render without a created form group
Proof: run contract-display | ✓ creates no form group on read
Proof: run contract-display | ✓ creates no form group on delete

**C10** - An explicit parentForm is the session, result and root props formGroup for read and delete (AC 8)
Proof: run contract-read-delete | ✓ respects an explicit parentForm for read
Proof: run contract-read-delete | ✓ respects an explicit parentForm for delete

**C11** - renderNode creates a form group only for create and update sessions (AC 9)
Proof: run contract-read-delete | ✓ does not create a group in renderNode for read
Proof: run contract-read-delete | ✓ does not create a group in renderNode for delete
Proof: run contract-read-delete | ✓ creates a group in renderNode for create
Proof: run contract-read-delete | ✓ creates a group in renderNode for update

**C12** - A field node registers its control at its path or childOf, carries props.formControl, and nested nodes carry the owning props.formGroup (AC 10)
Proof: run contract-display | ✓ keeps nested and collection values, and adds no empty key for a new row
Proof: run hook-field | ✓ resolves the active form group and control for array items
Proof: run form-service | ✓ creates nested groups and a form array for multiple children

**C13** - Display elements keep a control and its seeded value but omit empty null and undefined keys (AC 11)
Proof: run contract-display | ✓ emits no empty key for the heading display element
Proof: run contract-display | ✓ emits no empty key for the badge display element
Proof: run contract-display | ✓ emits no empty key for the flag display element
Proof: run contract-display | ✓ emits no empty key for the button display element
Proof: run contract-display | ✓ emits no empty key for the submitButton display element
Proof: run contract-display | ✓ emits no empty key for the card display element
Proof: run contract-display | ✓ emits no empty key for the section display element
Proof: run contract-display | ✓ keeps a model value shown by a display element on update
Proof: run form-service | ✓ seeds display control values and omits empty keys for display elements

**C14** - Fields keep their key, control and typed or blank value, including through a plain property (AC 11)
Proof: run contract-display | ✓ keeps the text field: control, typed value and blank key
Proof: run contract-display | ✓ keeps the amount field: control, typed value and blank key
Proof: run contract-display | ✓ keeps the day field: control, typed value and blank key
Proof: run contract-display | ✓ keeps the agree field: control, typed value and blank key
Proof: run contract-display | ✓ keeps the choice field: control, typed value and blank key
Proof: run contract-display | ✓ keeps the option field: control, typed value and blank key
Proof: run contract-display | ✓ keeps the file field: control, typed value and blank key
Proof: run contract-display | ✓ keeps the tags field: control, typed value and blank key
Proof: run contract-display | ✓ keeps the upload field: control, typed value and blank key
Proof: run contract-display | ✓ never drops a typed or cleared value of a field bound through a plain property

**C15** - A field sharing one path wins in either order, markAsField clears the display mark, and a direct addControlFromProps call is a field (AC 12)
Proof: run contract-display | ✓ lets the field win when both share one control (field first)
Proof: run contract-display | ✓ lets the field win when both share one control (display first)
Proof: run contract-display | ✓ treats a direct addControlFromProps call as a field and a default registration as display
Proof: run form-service | ✓ reports hasEmptyDisplay and markAsField and field precedence
Proof: run form-service | ✓ registers and unregisters control props

**C16** - reset keeps an enabled display value outside collections, clears disabled and collection displays and clears fields (AC 13)
Proof: run form-service | ✓ resets fields clears disabled and collection display values and keeps display outside collections
Proof: run contract-display | ✓ keeps the stored value of a display element and clears every field, also a plain property one
Proof: run contract-display | ✓ keeps the display value of a nested model
Proof: run contract-display | ✓ still drops cleared collection rows (disabled: false)
Proof: run contract-display | ✓ still drops cleared collection rows (disabled: true)

**C17** - getFormData emits nested objects and arrays, drops untouched rows, keeps disabled arms and maps blank dates to undefined (AC 14)
Proof: run form-service | ✓ extracts nested and collection form data and drops untouched rows
Proof: run form-service | ✓ emits arrays or index objects for disabled arrays and omits empty groups
Proof: run form-service | ✓ coerces number date checkbox and string values in form data
Proof: run form-service | ✓ omits disabled simple controls and keeps disabled group and array arms
Proof: run contract-display | ✓ never emits an untouched trailing row (added)
Proof: run contract-display | ✓ never emits an untouched trailing row (added and reset)
Proof: run contract-display | ✓ still leaves a cleared disabled nested model out of the form data
Proof: run contract-display | ✓ keeps wizard page positions when a page has only display elements

### S2 - form service helpers and seed rules

**C18** - addControlFromProps places page controls at page-1 and throws for a nested child without a page (AC 15)
Proof: run form-service | ✓ places page controls in the page group and rejects a missing page

**C19** - addControlFromProps creates intermediate nested groups and a FormArray for the multiple childOf part (AC 15)
Proof: run form-service | ✓ creates nested groups and a form array for multiple children

**C20** - validateFields marks touched and dirty, validates, applies the FormArray required rules and skips hidden controls (AC 16)
Proof: run form-service | ✓ validates fields marks touched and applies form array required rules

**C21** - hasEmptyDisplay is true only for an active visible display control with a null or undefined value (AC 17)
Proof: run form-service | ✓ reports hasEmptyDisplay and markAsField and field precedence

**C22** - addGroupToParent clones the indexed control with validators kept and values reset (AC 18)
Proof: run form-service | ✓ omits an untouched trailing row and clones controls in addGroupToParent

**C23** - isUniqueOnGroup rejects a duplicated primary key across array rows (AC 18)
Proof: run form-service | ✓ rejects a duplicated primary key in a form array group

**C24** - Hidden controls are skipped without includeHidden, and kept with 0 and false seeds when includeHidden is set (AC 19)
Proof: run form-service | ✓ omits hidden controls unless includeHidden and keeps zero and false seeds

**C25** - Required false and falsy seeds are kept and a control from props carries its validators (AC 20)
Proof: run form-service | ✓ registers a field control from props with validators and seeded value
Proof: run form-service | ✓ keeps explicit required false and falsy seeds from props

**C26** - Date and datetime-local seeds normalize or become empty without throwing (AC 20)
Proof: run form-service | ✓ normalizes date and datetime-local seeds without throwing

### S3 - validator factory

**C27** - spawn throws Unsupported custom validation for an unknown key (AC 21)
Proof: run validator-factory | ✓ rejects an unknown validation key

**C28** - Required, min, max, minlength, maxlength, pattern and step validators accept the boundary and reject one step beyond (AC 22)
Proof: run validator-factory | ✓ maps required min max minlength maxlength pattern and step metadata

**C29** - Email, url and password type keys resolve to their pattern validators (AC 22)
Proof: run validator-factory | ✓ maps pattern-backed field types email url password to their validators

**C30** - getFieldType maps checkbox and Array to string and a boolean checkbox stays boolean (AC 23)
Proof: run validator-factory | ✓ resolves checkbox and array field types to string and boolean checkbox values

**C31** - getFieldValue returns undefined for null, undefined and a blank string the parser rejects, and the parsed value otherwise (AC 24)
Proof: run validator-factory | ✓ parses values by type and reports blank unparseable values absent

**C32** - A string validationMessage applies only to a subType type validator or the own type validator (AC 25)
Proof: run validator-factory | ✓ applies validationMessage only to the own type or subtype validator

**C33** - The customTypes type path validates the raw value, passes customTypes, skips null and undefined and never translates (AC 26)
Proof: run validator-factory | ✓ resolves the TypeValidator and customTypes path without translation

**C34** - Comparison validators proxy the parent group and other keys get an empty proxy (AC 27)
Proof: run validator-factory | ✓ resolves comparison validators through the parent group proxy

**C35** - A throwing validator is logged and yields its failure message, and spawn names the function and maps errors to the key or true (AC 28)
Proof: run validator-factory | ✓ catches a throwing validator and returns its failure message
Proof: run validator-factory | ✓ exposes validator name and error map for message and boolean results

**C36** - spawn supports every key registered in Validation.keys() (AC 21)
Proof: run validator-factory | ✓ spawns a validator for every key registered in Validation keys

**C37** - The legacy supportedKeys and validatorsFromProps value predicate stay working (AC 29)
Proof: run validator-factory | ✓ keeps the legacy value validator for validatorsFromProps and supportedKeys

### S4 - field, selector and parent hooks

**C38** - formFieldTheme is exported with the reference classes and elementClass composes base, className and the state class in precedence disabled, error, success, default (AC 30)
Proof: run hook-field | ✓ composes the element class from the theme base and state classes

**C39** - inputId, fieldDomId, errorDomId and helperDomId follow the for, name and uid, host and suffix rules (AC 31)
Proof: run hook-field | ✓ resolves input error and helper ids from for name and uid and the crud field host

**C40** - Array item fields resolve the active group and its control at path or name; other fields use the control parent or supplied group (AC 32)
Proof: run hook-field | ✓ resolves the active form group and control for array items

**C41** - getValue, setValue and handleClearValue keep false, 0 and empty string, write and validate the control, clear to null and mark dirty, and re-render on snapshot change (AC 33)
Proof: run hook-field | ✓ keeps a local value and syncs control value with getValue and setValue
Proof: run hook-field | ✓ clears the value sets null and marks dirty

**C42** - Error and success derive from control validity, touched, dirty and updateOn, and getErrors formats the first error with prefix, translation, args and validationMessage (AC 34)
Proof: run hook-field | ✓ computes error and success from control state and updateOn
Proof: run hook-field | ✓ formats error messages with prefix translation args and validationMessage

**C43** - emitInput, emitChange, emitBlur and emitFocus call the matching callback option and node.emit with the same payload (AC 35)
Proof: run hook-field | ✓ emits input change blur and focus through callbacks and node emit

**C44** - The field hook exposes readonly flags, defaults, inCrudField and HTML5InputTypes (AC 35)
Proof: run hook-field | ✓ exposes readonly HTML5InputTypes and activeFormGroupIndex

**C45** - compareValues, handleSelect, isSelected, getSelectedOptionLabel and hasSelectedOption follow the selector rules (AC 36)
Proof: run hook-selector | ✓ compares values strictly by function and by object property
Proof: run hook-selector | ✓ selects an option unless the field is disabled
Proof: run hook-selector | ✓ reports selected state and selected option labels

**C46** - resolvedOptions labels a blank empty option with the translated NO_SELECTION_KEY without mutating input and recomputes on language change (AC 37)
Proof: run hook-selector | ✓ labels a blank empty option with the translated no selection key and never mutates input
Proof: run hook-selector | ✓ recomputes resolved options when the language changes

**C47** - useRgxParent exposes the door 4 inputs with their defaults (AC 38)
Proof: run hook-parent | ✓ applies the parent directive input defaults

**C48** - getActivePage returns the child immediately, copies activePage after 25 ms, updates activeIndex, keeps the cached page on repeat and clears the timer on unmount (AC 38)
Proof: run hook-parent | ✓ resolves the active page after the timer and keeps the active page on a repeated click
Proof: run hook-parent | ✓ returns the requested page content immediately and updates activeIndex
Proof: run hook-parent | ✓ clears the page timer on unmount

### S5 - form hook, submit payload and contracts

**C49** - isFormOperation, getFormArrayIndex, resolveOwnFormGroup and activeFormGroup follow the form directive rules (AC 39)
Proof: run hook-form | ✓ reports form operation and resolves the active form group index
Proof: run hook-form | ✓ resolves only the own form group at childOf and rejects missing or wrong shape paths

**C50** - An invalid submit returns false, enables all group controls and notifies nobody; a valid submit reaches onSubmit and node.emit once, including a display-only form (AC 40)
Proof: run hook-form | ✓ validates on submit and blocks invalid forms returning false
Proof: run contract-display | ✓ still emits submit for a form that has only display elements

**C51** - The submit payload has data, component, name, role, handler and handlers, plus modelId only when the operation is not create (AC 41)
Proof: run hook-form | ✓ emits the submit event once with data role handler and modelId when not create

**C52** - handleReset cancels a modal child, resets an editable allowClear form and navigates back otherwise (AC 42)
Proof: run hook-form | ✓ resets an editable form and emits cancel for a modal child
Proof: run hook-form | ✓ navigates back when reset is not allowed on the form

**C53** - The ported form-display-elements contract passes every case (AC 43)
Proof: run contract-display | ✓ keeps a model value shown by a display element on update
Proof: run contract-display | ✓ keeps nested and collection values, and adds no empty key for a new row
Proof: run contract-display | ✓ keeps the stored value of a display element and clears every field, also a plain property one
Proof: run contract-display | ✓ keeps wizard page positions when a page has only display elements
Proof: run contract-display | ✓ lets the field win when both share one control (field first)
Proof: run contract-display | ✓ lets the field win when both share one control (display first)

**C54** - The ported read-delete-no-form-group contract passes every case (AC 43)
Proof: run contract-read-delete | ✓ keeps read render without a created form group
Proof: run contract-read-delete | ✓ keeps create FormGroup behavior
Proof: run contract-read-delete | ✓ creates a group in renderNode for create
Proof: run contract-read-delete | ✓ does not create a group in renderNode for read
Proof: run contract-read-delete | ✓ respects an explicit parentForm for read

**C55** - The controlling field handler disables and enables the sibling props.formControl and the rendered input in both directions (AC 43)
Proof: run contract-node-change | ✓ fires the node ChangeEvent callback bound to the field and toggles both siblings in both directions

**C56** - The package root exports the form model, the four hooks, formFieldTheme and RgxCrudFieldHostContext (AC 44)
Proof: run engine-core | ✓ exports the form store hooks and theme from the package root

**C57** - The eight legacy compatibility specs pass unchanged (AC 44)
Proof: run legacy | PASS tests/unit/engine.spec.ts
Proof: run legacy | PASS tests/unit/validation.spec.ts
Proof: run legacy | PASS tests/unit/rendering.spec.tsx
Proof: run legacy | PASS tests/unit/visibility.spec.tsx
Proof: run legacy | PASS tests/unit/form-validation-parity.spec.tsx
Proof: run legacy | PASS tests/unit/components-behavior.spec.tsx
Proof: run legacy | PASS tests/unit/crud-field-provider-sync.spec.tsx
Proof: run legacy | PASS tests/unit/surface.spec.ts

**C58** - The R01 engine core and contract specs pass with the extended node-change-dispatch case (AC 44)
Proof: run engine-core | ✓ builds a tree from a component source
Proof: run engine-core | ✓ omits a denied node with its descendants
Proof: run engine-core | ✓ keeps the for-angular container and fallback tags
Proof: run contract-node-change | ✓ bubbles an unhandled change to the session sink unchanged
Proof: run contract-node-change | ✓ never node-dispatches submit outputs

**C59** - The gates lint, tsc, test:all, build:prod with test:lib, test:circular and check-program exit 0 (AC 45)
Proof: run circular | no circular dependency was found in your project
Proof: run program | ok: 34 rows, 357 for-angular sources, 25 contracts
Proof: run full | Tests: passed,

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| door 1, control model exports and members (16) | `RgxAbstractControl` C1 · `RgxFormControl` C1 · `RgxFormGroup` C1 · `RgxFormArray` C1 · `RgxValidatorFn` C1 · `RgxValidationErrors` C1 · `IRgxFormSnapshot` C1 · `RgxFormParent` C1 · `value` C2 · `errors` C4 · `valid` C6 · `disabled` C3 · `dirty` C2 · `touched` C20 · `subscribe` C2 · `getSnapshot` C2 | - |
| door 2, RgxFormService statics (12) | `addControlFromProps` C18 · `getFormData` C17 · `validateFields` C20 · `reset` C16 · `addGroupToParent` C22 · `enableAllGroupControls` C17 · `isUniqueOnGroup` C23 · `register` C15 · `unregister` C15 · `hasEmptyDisplay` C21 · `markAsField` C15 · `getPropsFromControl` C15 | - |
| door 3, ValidatorFactory statics (12) | `spawn` C27 · `getFieldValue` C31 · `getFieldType` C30 · `getValidatorValue` C28 · `isTypeBasedValidation` C29 · `getValidatorProxy` C34 · `createProxy` C34 · `resolveValidatorKeyProps` C33 · `getValidatorProps` C28 · `supportedKeys` C37 · `validatorsFromProps` C37 · spawn name and error map C35 | - |
| door 4, useRgxField members (24) | `control` C40 · `activeFormGroup` C40 · `resolvedFormGroup` C40 · `value` C41 · `getValue` C41 · `setValue` C41 · `handleClearValue` C41 · `error` C42 · `success` C42 · `errorMessage` C42 · `getErrors` C42 · `inputId` C39 · `fieldDomId` C39 · `errorDomId` C39 · `helperDomId` C39 · `elementClass` C38 · `resolvedReadonly` C44 · `activeFormGroupIndex` C44 · `inCrudField` C44 · `HTML5InputTypes` C44 · `emitInput` C43 · `emitChange` C43 · `emitBlur` C43 · `emitFocus` C43 | - |
| door 4, useRgxSelectorField members (7) | `resolvedOptions` C46 · `getSelectedOptionLabel` C45 · `hasSelectedOption` C45 · `handleSelect` C45 · `compareValues` C45 · `isSelected` C45 · `NO_SELECTION_KEY` C45 | - |
| door 4, useRgxParent members (7) | `page/pages/cols/rows/cardBody/cardType/breakpoint/match` C47 · `activePage` C48 · `activeIndex` C48 · `preloadCards` C47 · `getActivePage` C48 · `timer cleanup` C48 · `children/parentForm` C47 | - |
| door 4, useRgxForm members (8) | `formGroup` C49 · `isFormOperation` C49 · `activeFormGroup` C49 · `activeFormGroupIndex` C49 · `getFormArrayIndex` C49 · `resolveOwnFormGroup` C49 · `submit` C50 · `handleReset` C52 | - |
| door 5, submit payload members (7) | `data` C51 · `component` C51 · `name` C51 · `role` C51 · `handler` C51 · `handlers` C51 · `modelId` C51 | - |
| form-display-elements contract cases (21) | field text C14 · field amount C14 · field day C14 · field agree C14 · field choice C14 · field option C14 · field file C14 · field tags C14 · field upload C14 · display elements C13 · display update value C13 · plain property field C14 · nested and collection row C53 · untouched trailing row C17 · reset display value C53 · nested display reset C16 · cleared disabled nested model C17 · cleared collection rows C16 · wizard page positions C53 · display-only submit C50 · shared control field wins C53 | - |
| read-delete-no-form-group contract cases (12) | read no group C54 · delete no group C54 · create FormGroup C54 · update FormGroup C8 · create FormArray C8 · update FormArray C8 · parentForm read C54 · parentForm delete C10 · renderNode read C54 · renderNode delete C11 · renderNode create C54 · renderNode update C11 | - |
| node-change-dispatch form control (3) | sibling control disabled C55 · sibling input disabled C55 · sibling re-enabled C55 | - |
| hooks exported from package root (10) | `RgxAbstractControl` C56 · `RgxFormControl` C56 · `RgxFormGroup` C56 · `RgxFormArray` C56 · `useRgxForm` C56 · `useRgxField` C56 · `useRgxSelectorField` C56 · `useRgxParent` C56 · `formFieldTheme` C56 · `RgxCrudFieldHostContext` C56 | - |
| legacy compatibility specs (8) | engine.spec.ts C57 · validation.spec.ts C57 · rendering.spec.tsx C57 · visibility.spec.tsx C57 · form-validation-parity.spec.tsx C57 · components-behavior.spec.tsx C57 · crud-field-provider-sync.spec.tsx C57 · surface.spec.ts C57 | - |
| gates (7) | lint C59 · tsc C59 · test:all C59 · build:prod C59 · test:lib C59 · test:circular C59 · check-program C59 | - |

## Swept

- validation: C25, C26, C32, C33, C42
- failure modes: C35, C50
- idempotency: C2, C51
- authorization: n/a - this row adds no route, role or access policy; route access arrives in R15
- concurrency: C2, C48
- data lifecycle: C13, C16, C20
- dependency failure: C35
- state transitions: C3, C4, C41
- observability: C35

## Handoff

- **Settled mid-build:** none; the build has not started
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
