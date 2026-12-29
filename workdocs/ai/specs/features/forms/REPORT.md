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
