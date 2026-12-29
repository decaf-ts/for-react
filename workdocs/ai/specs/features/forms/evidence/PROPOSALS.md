# Fix proposals - R03 forms

Three lenses, written before choosing one. No code here.

## P1 - minimal and local

- **Where it changes:** port `NgxFormService` helpers and `ValidatorFactory` into the existing `src/lib/engine/`
  modules, keeping Angular's `FormGroup`/`FormArray`/`FormControl` calls replaced by plain-object
  control records (`{ value, valid, errors, disable }`) held on the session, and expose four thin hooks that
  wrap those records with a `useState` re-render. The render tree registers controls where it renders each child.
- **Blast radius:** smallest per file; `render-tree.ts`, `RgxRenderingEngine.tsx`, `RgxFormService.ts`,
  `ValidatorFactory.ts` and four new hook files.
- **Pros:** fewest lines and no new class hierarchy; the contract cases that never disable/enable a control
  still pass.
- **Cons:** conflicts with E7 (`useSyncExternalStore` needs a cached immutable snapshot per store), the
  reference contract's `FormGroup`/`FormArray`/`FormControl` calls (`at`, `push`, `get`, `disable`,
  `enable`, `setValue`, `addControl`, `valid`, `errors`) have no home, so every hook and every contract
  port would invent its own control accessors; the node-change-dispatch part (sibling control disable)
  has nothing stable to hand to a node; and later rows R10/R11/R13 would rebuild the control model.
- **Risk:** medium-high drift and a second pass over the same files in R10-R13.

## P2 - at the boundary

- **Where it changes:** two boundaries the roadmap already names:
  - `src/lib/engine/form-controls.ts` is the control-model boundary: `RgxAbstractControl`,
    `RgxFormControl`, `RgxFormGroup`, `RgxFormArray`, each a `subscribe`/`getSnapshot` store with a cached
    immutable snapshot (E7), mirroring the Angular Reactive Forms subset the reference contracts and hooks
    use (`get`, `at`, `push`, `addControl`, `setValue`, `disable`, `enable`, `valid`, `errors`, `reset`).
  - `RgxFormService` gains the static store helpers of `NgxFormService` (one place for `addControlFromProps`,
    `getFormData`, `validateFields`, `reset`, `addGroupToParent`, `isUniqueOnGroup`, `hasEmptyDisplay`,
    `markAsField`, `register`/`unregister`) and `RenderTree`/`RgxRenderingEngine` own the store on the
    session only for CREATE/UPDATE; the legacy `RgxFormService.get(id)` instance API stays untouched
    beside it until R13 (W5).
  - `ValidatorFactory` is the validator boundary: one control-based `spawn` with the parent proxy,
    `getFieldValue`, `getFieldType`, `resolveValidatorKeyProps`, `validationMessage` rules, while the
    legacy value-based `validatorsFromProps`/`supportedKeys` stay as wrappers until R13.
  - The four hooks are the component boundary (E9/E10/E8): `useRgxParent`, `useRgxField`,
    `useRgxSelectorField`, `useRgxForm` read the control snapshot with `useSyncExternalStore`, turn
    `inputEvent`/`changeEvent`/`blurEvent`/`focusEvent` into `onInput`/`onChange`/`onBlur`/`onFocus`
    callbacks plus `node.emit`, and emit the `submitEvent` payload.
  - `form-field-config.ts` and `form-context.ts` hold the shared theme (`IFormFieldTheme`/`formFieldTheme`)
    and the crud-field host context (E13 replacement of the Angular token).
- **Blast radius:** five new modules plus `RgxFormService.ts`, `ValidatorFactory.ts`, `render-tree.ts`,
  `RgxRenderingEngine.tsx`, `interfaces.ts`, two barrels, the two new contract specs and the extended
  node-change-dispatch contract.
- **Pros:** one control model and one store per session, matching the reference contracts, POLICY E6/E7/E8/E9,
  and the shapes the later rows consume; testable in Jest without React for the store and validators.
- **Cons:** touches R01 session/tree files and a few existing type interfaces; more lines than P1.
- **Risk:** low; the boundaries are the ones the roadmap and POLICY name.

## P3 - structural

- **Where it changes:** a generic reactive form engine (`RgxFormEngine`) with pluggable control kinds,
  validator registry, async validators and an observable adapter, plus a DI container for the hooks and a
  schema-driven builder that can construct controls from model metadata without the engine.
- **Blast radius:** new abstraction layer across `src/lib/engine/forms/**` used by every later row.
- **Pros:** removes some repeated control boilerplate and leaves room for async validators later.
- **Cons:** no consumer needs async validators or a second schema builder; it introduces a pattern outside
  E6/E7/E13 that R10-R15 would have to learn; duplicates what `RgxRenderingEngine` already owns.
- **Risk:** medium; over-engineering and a second form pipeline beside the one the contracts describe.

## Rubric

Right boundary, blast radius, testability, smallest diff. P2 wins: it puts the control model, the store and
the hooks at the boundaries the roadmap and POLICY already name, keeps the reference's control API so the two
contracts port case by case, and stays testable in Jest (store and validators in plain TS, hooks with
Testing Library). P1 loses because it has no control model for the contracts, E7 snapshot or node-handle
sibling control. P3 loses because no consumer exists for its abstractions.
