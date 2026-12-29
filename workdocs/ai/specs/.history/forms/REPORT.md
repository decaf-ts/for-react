# REPORT - R03 forms

**Base commit:** e9747b2a7f3300e5bad767d488888587c0f98f54

## Playbook

feature

## Throughput

- **Blocking first steps:** the control model (`src/lib/engine/form-controls.ts`) and the store/session wiring
  (`RenderTree`/`RgxRenderingEngine` + the `RgxFormService` statics) land first because the display-element and
  read/delete contracts and every hook read them; `ValidatorFactory` follows (control creation validates through it);
  then the field/selector/parent hooks, the form hook, and the contract ports with compatibility and gates.
- **Independent workstreams:** the store and validator files, the hook files and the contract specs touch mostly
  disjoint files, but the task page requires a single thread and no subagents, so the implementer runs them in
  order. Inside this session they are not parallelised.
- **Shared mutable state:** `render-tree.ts`, `RgxRenderingEngine.tsx`, `interfaces.ts`, the barrels
  (`src/lib/engine/index.ts`, `src/lib/hooks/index.ts`), the extended `node-change-dispatch.spec.tsx` and
  `engine/core/exports.spec.ts` are shared across slices and edited in sequence; no concurrent writer.
- **Smallest safe decomposition:** one implementer, five slices matching `checks.md` (S1 control model and
  session ownership, S2 form service helpers and seeds, S3 validator factory, S4 field/selector/parent hooks,
  S5 form hook, contracts, compatibility and gates); each slice has its own spec files and commits.

## Decision

Chosen lens: **P2 - at the boundary** (`evidence/PROPOSALS.md`). P1 (minimal/local plain-object control records)
loses because the reference contracts call the Angular control API (`at`, `push`, `get`, `disable`, `enable`,
`setValue`, `valid`, `errors`), E7 needs a cached snapshot per store for `useSyncExternalStore`, and the node
handle needs a stable control for the sibling-disable contract. P3 (structural generic form engine with async
validators and a DI container) loses because no consumer exists for those abstractions and it adds a pattern
outside POLICY E6/E7/E13. The change admits more than one valid shape, so the proposals were written before
judging.

DECISION FLAGGED FOR REVIEW: hand-written `RgxFormControl`/`RgxFormGroup`/`RgxFormArray` classes in
`src/lib/engine/form-controls.ts` vs plain control records on the session — for-react has no Angular dependency
(no `@angular/forms`) and no new dependency may be added; the class subset mirrors the reference contracts and
gives E7 snapshots and the node-handle sibling control.

DECISION FLAGGED FOR REVIEW: the registered `kind` (`field`/`display`, default `display`, R01 door 4) classifies a
display element vs reflecting a `formControl` input at runtime — React function components expose no input
metadata, and POLICY E3 declares the kind at registration; the reference's "unregistered tag means field" case is
adapted to a direct `addControlFromProps` default (field) because R01 refuses unregistered tags at `renderRequest`.

## Complexity

- Score: 9
- Justification: 59 checks in 5 slices and 5 one-way doors across a new reactive form model, session ownership
  and store helpers, a control-based validator factory and four hooks, touching shared engine files, a display
  and visibility contract and legacy compatibility specs, with broad regression risk.

## Regression test

required: the eight legacy compatibility specs (`tests/unit/engine.spec.ts`, `tests/unit/validation.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/visibility.spec.tsx`, `tests/unit/form-validation-parity.spec.tsx`,
`tests/unit/components-behavior.spec.tsx`, `tests/unit/crud-field-provider-sync.spec.tsx`,
`tests/unit/surface.spec.ts`) and the R01 engine core and contract specs guard the legacy static form registry,
the `ValidatorFactory` value wrapper and the R01 render tree behaviour this row extends; checks C57 and C58 keep
them green, and the new specs in S1-S5 guard the new and changed contracts.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `e9747b2`: `npm run lint` exit 0, `npx tsc --noEmit -p
tsconfig.json` exit 0, `npm run test:all` exit 0 (168 suites, 2459 tests, 52.33 s), `npm run build:prod` exit 0,
`npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`), `npm run test:circular`
exit 0, `check-program.mjs` exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`). No gate was red before the
change.

## Tokens

planner: not available
implementer: not available

## Implementation report (S1 and S2)

**Scope delivered:** slices S1 and S2 only; S3 to S5 remain for a later run.

**Code index:** not used: no CodeGraph index exists in this checkout (the prompt's Code map says no index).

### What was built

- **S1 - form store model and session ownership (`9f2c313`):**
  - `src/lib/engine/form-controls.ts`: `RgxAbstractControl`, `RgxFormControl`, `RgxFormGroup`,
    `RgxFormArray`, `RgxValidationErrors`, `RgxValidatorFn`, `IRgxFormSnapshot`, `RgxFormParent`;
    cached frozen snapshots, subscriber notifications, disabled trees, update modes, dot/index path
    lookup, structural operations and validity aggregation.
  - `RenderTree`/`RgxRenderSession`/`RgxRenderingEngine`: session-owned `formGroup` created for
    `create`/`update` only (group, or array for `pages`/`multiple`), explicit `parentForm` honored for
    every operation, root `props.formGroup`, child registration at path/childOf/page with
    `props.formControl` and nested `props.formGroup`, display kind passed through, readonly/legacy
    readonly skip rules.
  - `RgxFormService` static store core: `addControlFromProps`, `getFormData`, `reset`, `register`,
    `unregister`, `markAsField`, `getPropsFromControl`, `addGroupToParent`, `enableAllGroupControls`,
    display-only tracking and display/field precedence; legacy instance registry untouched.
  - Contracts ported to React: `read-delete-no-form-group.spec.tsx`, `form-display-elements.spec.tsx`,
    and `form-controls.spec.ts`.
- **S2 - form service helpers and seed rules (`f3e3820`):**
  - `RgxFormService` completed: `validateFields` (touched/dirty, hidden skip, array required/disable
    rules), `hasEmptyDisplay`, `isUniqueOnGroup`, hidden/`includeHidden` guards, validator wiring from
    props (`required: false`/nullish ignored), DATE/DATETIME_LOCAL seed normalization and `updateOn`.
  - `form-service.spec.ts` covering C12-C26 proof names.

**Data shape:** in-memory only. A session owns `formGroup: RgxFormGroup | RgxFormArray`; controls form
a parent/root tree and snapshot (`value`, `errors`, validity/disabled/dirty/touched flags, `status`).
No persisted entity is read or written.

**Files changed:**

- `src/lib/engine/form-controls.ts` (new)
- `src/lib/engine/RgxFormService.ts`
- `src/lib/engine/render-tree.ts`
- `src/lib/engine/RgxRenderingEngine.tsx`
- `src/lib/engine/interfaces.ts`
- `src/lib/engine/index.ts`
- `tests/unit/engine/forms/form-controls.spec.ts` (new)
- `tests/unit/engine/forms/form-service.spec.ts` (new)
- `tests/unit/engine/contract/form-display-elements.spec.tsx` (new)
- `tests/unit/engine/contract/read-delete-no-form-group.spec.tsx` (new)
- `workdocs/ai/specs/features/forms/REPORT.md` (this report)

No file outside the prompt's `## Files to change` list was modified.

### Commit shas

- S1: `9f2c313` - `DECAF-895: feat(engine): add form control store and session wiring`
- S2: `f3e3820` - `DECAF-895: feat(engine): add form service helpers and seed rules`

### Proofs and gates (final head, after S2)

- `npm run lint` -> exit 0 (eslint output clean).
- `npx tsc --noEmit -p tsconfig.json` -> exit 0.
- Combined S1/S2 specs + engine-core/contract + legacy compatibility specs:
  `NODE_ENV=test npx jest --watchman=false --runInBand ...`
  -> `Test Suites: 29 passed, 29 total` / `Tests: 288 passed, 288 total`.
  This includes all C1-C26 proofs (form-controls, form-service, form-display-elements,
  read-delete-no-form-group), `tests/unit/engine/core`, all existing `tests/unit/engine/contract`
  specs, and the eight legacy specs (`engine.spec.ts`, `validation.spec.ts`, `rendering.spec.tsx`,
  `visibility.spec.tsx`, `form-validation-parity.spec.tsx`, `components-behavior.spec.tsx`,
  `crud-field-provider-sync.spec.tsx`, `surface.spec.ts`).
- Slice-local runs: S1 specs 51 passed; S2 `form-service.spec.ts` 17 passed.

S3 to S5 proofs and the final full gates (`build:prod`, `test:lib`, `test:circular`, `check-program`,
`test:all`) were not run in this partial run; they belong to the remaining slices.

### Deviations / implementation notes

- S1's `fromProps` and S2's validator wiring adapt the legacy value-based `ValidatorFactory.spawn`
  (filtering `type`/`design:type`) until S3 replaces the factory with the control-based validator
  contract; S3 must switch `RgxFormService` to the new factory and re-check C25.
- `RgxAbstractControl` also exposes `get(path)` returning `null` so `validateFields` and form-data
  extraction can navigate groups/arrays through one base member; subclasses override it.
- `addGroupToParent` honors an explicit index `0` (uses `??`) per the plan's "clone at index"
  wording; the reference's `||` would fall back to the last row for `0`.
- Reset clears a display control inside a collection or disabled to `undefined` per plan AC13; the
  reference's `''` for non-null collection displays was not copied.
- The display-only submit case (`still emits submit for a form that has only display elements`) is
  S5 scope and is not in the S1 contract spec yet.

### Flagged decisions

- DECISION FLAGGED FOR REVIEW: validator wiring in S1/S2 uses the legacy `ValidatorFactory.spawn`
  value predicate wrapped into a control validator vs implementing the S3 control-based factory now
  — `ValidatorFactory` belongs to S3 (door 3) and the legacy wrapper must stay green; S3 will replace
  this adapter when it lands.
- DECISION FLAGGED FOR REVIEW: `RgxFormService.reset` clears collection/disabled display controls to
  `undefined` vs the for-angular reference's `''` — plan AC13 explicitly requires `undefined`; the
  tests for collection-row dropping and display reset follow the plan.

### Documented symbols

`form-controls.ts`: `RgxValidationErrors`, `RgxValidatorFn`, `IRgxFormSnapshot`, `RgxFormParent`,
`RgxAbstractControl` (and its public members), `RgxFormControl`, `RgxFormGroup`, `RgxFormArray`.
`RgxFormService.ts`: new static API (`markAsField`, `hasEmptyDisplay`, `addGroupToParent`,
`isUniqueOnGroup`, `enableAllGroupControls`, `addControlFromProps`, `getFormData`, `validateFields`,
`register`, `unregister`, `getPropsFromControl`, `reset`) plus updated class summary.
`interfaces.ts`: `IFormComponentProperties`, `IRgxRenderRequest`, `IRgxRenderSession`,
`IRgxRenderResult`; `render-tree.ts`/`RgxRenderingEngine.tsx` touched methods kept their existing docs.

## Implementation report (S3 to S5)

**Scope delivered:** slices S3, S4 and S5. All row proofs and gates are green at final head.

**Code index:** not used: no CodeGraph index exists in this checkout (the prompt's Code map says no index;
`codegraph_explore` answered no index).

### What was built

- **S3 - validator factory (`c4298f8`):**
  - `src/lib/engine/ValidatorFactory.ts`: control-based `spawn(fieldProps, key): RgxValidatorFn` returning
    named `${key}Validator` functions and error maps, with `getFieldValue`, `getFieldType`,
    `getValidatorValue`, `isTypeBasedValidation`, `getValidatorProxy`, `createProxy`,
    `resolveValidatorKeyProps` and `getValidatorProps` ported from for-angular; comparison validators proxy the
    control parent group; customTypes validates raw values and skips translation; a throwing validator is logged
    through `getLogger(ValidatorFactory)` and returns its failure message; `supportedKeys()` and
    `validatorsFromProps(fieldProps, keys)` stay as legacy value wrappers.
  - `src/lib/engine/types.ts`: added `ComparisonValidationKey`.
  - `src/lib/engine/RgxFormService.ts`: `fromProps` validator wiring now uses the control-based factory
    (reference rule: every supported key present and not `false`/null, including `type`).
  - `tests/unit/engine/forms/validator-factory.spec.ts` (new): C27-C37 proofs.
- **S4 - field, selector and parent hooks (`2c3190a`):**
  - `src/lib/engine/form-field-config.ts`: `IFormFieldTheme`, `formFieldTheme` (verbatim for-angular classes,
    including `DISABLED_FIELD_CLASSES`), `IRgxInputEventDetail`, `IRgxChangeEventDetail`.
  - `src/lib/engine/form-context.ts`: `RgxCrudFieldHost`, `RgxCrudFieldHostContext`.
  - `src/lib/hooks/useRgxField.ts`: snapshot-driven field hook with control/group/array-item resolution,
    local value sync, error/success derivation, translated error formatting with prefix/args/validationMessage,
    accessible ids (including the host context), theme class composition and callback plus `node.emit` events.
  - `src/lib/hooks/useRgxSelectorField.ts`: `NO_SELECTION_KEY`, option types, comparisons, selection, labels
    and language-reactive `resolvedOptions`.
  - `src/lib/hooks/useRgxParent.ts`: parent inputs with defaults, 25 ms active-page copy, cached repeated page
    and unmount timer cleanup.
  - `tests/unit/hooks/useRgxField.spec.tsx`, `useRgxSelectorField.spec.tsx`, `useRgxParent.spec.tsx` (new):
    C38-C48 proofs.
- **S5 - form hook, payload and contracts (`5562258`):**
  - `src/lib/hooks/useRgxForm.ts`: form hook (`isFormOperation`, `getFormArrayIndex`, `resolveOwnFormGroup`,
    `activeFormGroup`, `submit` with validation/extraction/payload and `node.emit("submitEvent", payload)` plus
    `onSubmit`, `handleReset` for modal cancel, allowClear reset and router back).
  - `src/lib/engine/interfaces.ts`: `ICrudFormEvent` gained optional `role`, `handler` and `modelId`.
  - `src/lib/hooks/index.ts`: exports the four hooks.
  - `tests/unit/hooks/useRgxForm.spec.tsx` (new): C49-C52 proofs.
  - `tests/unit/engine/contract/form-display-elements.spec.tsx`: added the display-only submit case (C50/C53).
  - `tests/unit/engine/contract/node-change-dispatch.spec.tsx`: extended the handler to disable/enable sibling
    `props.formControl` and the rendered input in both directions (C55).
  - `tests/unit/engine/core/exports.spec.ts`: added the package-root form exports assertion (C56).

**Data shape:** in-memory only; no persisted entity is read or written. Hooks subscribe to the session-owned
control snapshots through `useSyncExternalStore`.

**Files changed (S3 to S5):**

- `src/lib/engine/ValidatorFactory.ts`
- `src/lib/engine/types.ts`
- `src/lib/engine/RgxFormService.ts`
- `src/lib/engine/interfaces.ts`
- `src/lib/engine/form-field-config.ts` (new)
- `src/lib/engine/form-context.ts` (new)
- `src/lib/engine/index.ts`
- `src/lib/hooks/useRgxField.ts` (new)
- `src/lib/hooks/useRgxSelectorField.ts` (new)
- `src/lib/hooks/useRgxParent.ts` (new)
- `src/lib/hooks/useRgxForm.ts` (new)
- `src/lib/hooks/index.ts`
- `tests/unit/engine/forms/validator-factory.spec.ts` (new)
- `tests/unit/engine/forms/form-service.spec.ts`
- `tests/unit/hooks/useRgxField.spec.tsx` (new)
- `tests/unit/hooks/useRgxSelectorField.spec.tsx` (new)
- `tests/unit/hooks/useRgxParent.spec.tsx` (new)
- `tests/unit/hooks/useRgxForm.spec.tsx` (new)
- `tests/unit/engine/contract/form-display-elements.spec.tsx`
- `tests/unit/engine/contract/node-change-dispatch.spec.tsx`
- `tests/unit/engine/core/exports.spec.ts`
- `workdocs/ai/specs/features/forms/REPORT.md` (this report)

No file outside the prompt's `## Files to change` list was modified.

### Commit shas

- S3: `c4298f8` - `DECAF-895: feat(engine): port the control-based validator factory`
- S4: `2c3190a` - `DECAF-895: feat(hooks): add field, selector and parent form hooks`
- S5: `5562258` - `DECAF-895: feat(hooks): add form hook and finish the forms contracts`

### Proofs and gates (final head, after S5)

All `checks.md` runs executed one at a time from the work folder:

- Run form-model (`tests/unit/engine/forms/form-controls.spec.ts`): `Test Suites: 1 passed, 1 total` /
  `Tests: 7 passed, 7 total` (C1-C7).
- Run form-service (`tests/unit/engine/forms/form-service.spec.ts`): `Test Suites: 1 passed, 1 total` /
  `Tests: 17 passed, 17 total` (C12-C26).
- Run validator-factory (`tests/unit/engine/forms/validator-factory.spec.ts`): `Test Suites: 1 passed, 1 total` /
  `Tests: 12 passed, 12 total` (C27-C37). The throwing-validator test logs the expected
  `pattern validator failed to validate` warning to the logger.
- Run contract-display (`tests/unit/engine/contract/form-display-elements.spec.tsx`):
  `Test Suites: 1 passed, 1 total` / `Tests: 33 passed, 33 total` (C8-C17, C50, C53).
- Run contract-read-delete (`tests/unit/engine/contract/read-delete-no-form-group.spec.tsx`):
  `Test Suites: 1 passed, 1 total` of 2 combined with node-change; 12 cases passed (C8-C11, C54).
- Run contract-node-change (`tests/unit/engine/contract/node-change-dispatch.spec.tsx`): 4 cases passed,
  including the controlling-field sibling disable/enable case (C55, C58).
- Run hook-parent (`tests/unit/hooks/useRgxParent.spec.tsx`): 4 cases passed (C47-C48).
- Run hook-field (`tests/unit/hooks/useRgxField.spec.tsx`): `Test Suites: 1 passed, 1 total` /
  `Tests: 9 passed, 9 total` (C38-C44).
- Run hook-selector (`tests/unit/hooks/useRgxSelectorField.spec.tsx`): 5 cases passed (C45-C46).
- Run hook-form (`tests/unit/hooks/useRgxForm.spec.tsx`): 6 cases passed (C49-C52).
- Run engine-core (`tests/unit/engine/core tests/unit/engine/contract`):
  `Test Suites: 19 passed, 19 total` / `Tests: 192 passed, 192 total` (C56, C58).
- Run legacy (the eight compatibility specs): `Test Suites: 8 passed, 8 total` /
  `Tests: 74 passed, 74 total` (C57: engine, validation, rendering, visibility, form-validation-parity,
  components-behavior, crud-field-provider-sync and surface all PASS).
- `npm run lint`: exit 0.
- `npx tsc --noEmit -p tsconfig.json`: exit 0.
- `npm run build:prod`: exit 0.
- `npm run test:lib`: exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`).
- Run circular (`npm run test:circular`): exit 0 (`no circular dependency was found in your project`).
- Run program (`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`): exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`).
- Run full (`npm run test:all`): exit 0 (`Test Suites: 177 passed, 177 total` /
  `Tests: 2565 passed, 2565 total`, `Time: 54.814 s`) (C59).

### Deviations / implementation notes

- `ValidatorFactory.spawn` stays callable with a raw legacy value: `validation.spec.ts` and `engine.spec.ts`
  call `spawn(props, key)(value)` directly and must pass unchanged (C57). Control inputs take the door 3
  control-validator path returning error maps; non-control inputs take the legacy value path returning the
  error string or `undefined`. `validatorsFromProps` and `supportedKeys` use the same path.
- A throwing validator returns `{ [validatorKey]: "<key> validator failed to validate: <e>" }` as plan door 3
  and C35 state; the for-angular reference maps it to `true` unless a message option is set. The plan decision
  was followed.
- S3 switched `RgxFormService.validatorsFromProps` to the reference wiring (no `type`/`design:type` filter), so
  the `type` property now registers the TYPE validator on form controls. The C25 test
  `keeps explicit required false and falsy seeds from props` was updated to assert that `required: false` and
  `required: null` add no `requiredValidator` (blank values stay valid) instead of asserting zero validators;
  the test name and all seed assertions are unchanged (AC20).
- for-react's inherited `RenderingEngine.translate` does not carry the for-angular engine's `month`/`week`/
  `time`/`file` view-to-model overrides; `ValidatorFactory.getValidatorProps` reuses the installed base
  translate. Plan checks only require email/url/password, checkbox/Array and number/text type resolution; a
  month/week/file type translation parity gap remains for the engine row that owns `translate`.
- `useRgxForm` defaults `component` to `componentName || node?.tag || "RgxForm"`, calls `onCancel` after the
  modal cancel emission, and calls `useRgxServices().router.backToLastPage()` for non-editable reset.

### Flagged decisions

- DECISION FLAGGED FOR REVIEW: `ValidatorFactory.spawn` is dual-mode (control input -> door 3 error-map
  validator; raw value input -> legacy `string | undefined`) vs making it control-only and updating
  `validation.spec.ts`/`engine.spec.ts` — those two legacy specs are required to pass unchanged (C57) and call
  `spawn` with raw values; the dual path is the smallest compatibility adapter and the control path is the
  door 3 contract.
- DECISION FLAGGED FOR REVIEW: the throwing-validator error map carries the failure message without requiring a
  `message` option (plan door 3/C35) vs the for-angular reference returning `true` unless `message` is set —
  followed the approved plan text.

### Documented symbols

`ValidatorFactory.ts`: class `ValidatorFactory` and its statics (`spawn`, `getFieldValue`, `getFieldType`,
`getValidatorValue`, `isTypeBasedValidation`, `getValidatorProxy`, `createProxy`, `resolveValidatorKeyProps`,
`getValidatorProps`, `supportedKeys`, `validatorsFromProps`). `types.ts`: `ComparisonValidationKey`.
`RgxFormService.ts`: updated `validatorsFromProps` doc. `interfaces.ts`: updated `ICrudFormEvent` members.
`form-field-config.ts`: `IFormFieldTheme`, `formFieldTheme`, `IRgxInputEventDetail`, `IRgxChangeEventDetail`.
`form-context.ts`: `RgxCrudFieldHost`, `RgxCrudFieldHostContext`. `useRgxField.ts`: `IRgxFormFieldOptions`,
`IRgxFormField`, `useRgxField`. `useRgxSelectorField.ts`: `NO_SELECTION_KEY`, `SelectOption`,
`CheckboxOption`, `SelectCompareFn`, `IRgxSelectorFieldOptions`, `IRgxSelectorField`, `useRgxSelectorField`.
`useRgxParent.ts`: `IRgxParentOptions`, `IRgxParent`, `useRgxParent`. `useRgxForm.ts`: `IRgxFormOptions`,
`IRgxForm`, `useRgxForm`.

### Tokens

The harness exposed no token figures for this run; the `implementer:` line above stays `not available`.

## Fix round 1

**Fix commit:** `b100ac1` - `DECAF-895: fix(engine): bind leaf parent forms and coalesce form notifications`

### Findings fixed

- **R1 - a `RgxFormControl` supplied as `parentForm` breaks create/update renders.**
  - `src/lib/engine/RgxFormService.ts`: `addControlFromProps` now handles a leaf
    `RgxFormControl` form: it registers the leaf with the child props (unless hidden), sets
    `props.formControl = form`, applies the display mark, and drops `props.formGroup`. Flat and
    nested children no longer leave `props.formControl = null` or throw
    `currentGroup.addControl is not a function`. `interfaces.ts` request doc now states the leaf
    binding.
  - `tests/unit/engine/contract/read-delete-no-form-group.spec.tsx`: added
    `binds flat and nested children of a leaf parentForm control for create/update` (fails before:
    `props.formControl` null and nested TypeError; passes after).
  - `tests/unit/engine/forms/form-service.spec.ts`: added `binds a direct child to a leaf control
    passed as parent form`.
- **R2 - group/array `setValue` notifies subscribers N+1 times and ignores `emitEvent: false`.**
  - `src/lib/engine/form-controls.ts`: `childChanged(emitEvent = true)` and
    `notifyParent(emitEvent = true)` now carry the event flag, and `publish` forwards it when
    propagating. `setValue` children run with `{ emitEvent: false }` and propagate snapshots
    upward without notifying listeners; the group/array's final `refresh` notifies once (or zero
    with `{ emitEvent: false }`).
  - `tests/unit/engine/forms/form-controls.spec.ts`: added `notifies group and array subscribers
    once per setValue and respects emitEvent false` (fails before: 3/2/2/1 calls; passes after:
    1/0/1/0 and nested propagation once/zero).

### Probes at new head (against `lib/cjs` rebuilt by `npm run build:prod`)

- Probe 1 (leaf parentForm, create):
  ```
  leaf-parent-flat: ok, root props.formGroup is parentForm=true, child props.formControl=[object Object], parent controls=n/a
  leaf-parent-nested: ok, root props.formGroup is parentForm=true, child props.formControl=[object Object], parent controls=n/a
  group-parent-nested: ok, root props.formGroup is parentForm=true, child props.formControl=[object Object], parent controls=user
  ```
- Probe 2 (group subscriber notifications):
  ```
  group.setValue({a,b}) -> group subscriber calls: 1
  group.setValue emitEvent:false -> group subscriber calls: 0
  1-child group setValue -> group calls: 1
  1-child emitEvent:false -> group calls: 0
  ```

### Affected gates at fix head

- `npm run lint`: exit 0.
- `npx tsc --noEmit -p tsconfig.json`: exit 0.
- Forms specs (`tests/unit/engine/forms/*.spec.ts` and the three forms contract specs):
  `PASS (89) FAIL (0)`.
- Hooks specs (`tests/unit/hooks/useRgxField|SelectorField|Parent|Form.spec.tsx`):
  `PASS (24) FAIL (0)`.
- Engine-core + contract + the eight legacy specs: `PASS (268) FAIL (0)`.
- `npm run build:prod`: exit 0.
- `npm run test:lib`: exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`).

### Flagged decision (fix round 1)

- DECISION FLAGGED FOR REVIEW: a leaf `RgxFormControl` supplied as `parentForm` binds rendered
  children by assigning that leaf to each child's `props.formControl` (no child map exists on a
  leaf, and AC8 keeps `session.formGroup` equal to the supplied control) vs changing plan door 2
  to disallow `RgxFormControl` in `parentForm` — the door wording already allows the leaf and
  requires children to carry `props.formControl`, so the implementation keeps the planned public
  shape and renders flat and nested children without crashing.

### Documented symbols (fix round 1)

`RgxFormService.ts`: updated `addControlFromProps` doc for the leaf-control binding.
`interfaces.ts`: updated `IRgxRenderRequest` doc. `form-controls.ts`: updated `childChanged`,
`notifyParent` and `publish` docs.
