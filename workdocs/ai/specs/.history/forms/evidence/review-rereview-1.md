# Re-review fix round 1 - R03 forms

Reviewer re-review, 2026-12-29. Branch `DECAF-895_newForReact`, in place, never pushed.
Scope: incremental diff `0cad615..48b417a` only (fix commit `b100ac1`, report commit
`48b417a`). New head: `48b417a`. `REVIEW.md` (first round) stays as written.

## Verdict

**APPROVED** - both refusing findings are resolved at `48b417a`, with probe proof and new tests.
No new refusing finding in the incremental diff.

## Incremental diff `0cad615..48b417a`

- `src/lib/engine/RgxFormService.ts` (`addControlFromProps`, +15/-1): when `form` is a leaf
  `RgxFormControl`, registers the leaf with the child props (unless hidden), sets
  `props.formControl = form`, updates the display mark and drops `props.formGroup`, returns the
  leaf. Doc updated.
- `src/lib/engine/form-controls.ts` (`childChanged`, `notifyParent`, `publish`, +7/-5): the
  `emitEvent` flag now propagates up the parent chain, so a `setValue(..., { emitEvent: false })`
  child does not notify parent subscribers; the group/array `refresh` notifies once.
- `src/lib/engine/interfaces.ts` (+2): `IRgxRenderRequest` doc records the leaf `parentForm`
  binding.
- `tests/unit/engine/contract/read-delete-no-form-group.spec.tsx` (+59): create/update leaf
  parentForm binding for flat and nested children.
- `tests/unit/engine/forms/form-controls.spec.ts` (+49): group, one-child group, array and nested
  propagation notification counts with and without `emitEvent: false`.
- `tests/unit/engine/forms/form-service.spec.ts` (+13): direct `addControlFromProps(leaf, props)`.
- `workdocs/ai/specs/features/forms/REPORT.md` (+71): fix round report.
- No sensitive data in the incremental diff.

## Finding resolution at `48b417a`

### R1 - `parentForm: RgxFormControl` on create/update

Resolved. Probes rerun against `lib/cjs` rebuilt by `npm run build:prod` at `48b417a`.

- Probe 1 (same command as `review-head-proofs.md` Probe 1):
  ```
  leaf-parent-flat: ok, root props.formGroup is parentForm=true, child props.formControl=[object Object], parent controls=n/a
  leaf-parent-nested: ok, root props.formGroup is parentForm=true, child props.formControl=[object Object], parent controls=n/a
  group-parent-nested: ok, root props.formGroup is parentForm=true, child props.formControl=[object Object], parent controls=user
  ```
  Identity check (`probe = child.props.formControl === leaf`):
  ```
  flat: formControl===leaf:true props.formGroup:undefined formControl.value:root
  nested: formControl===leaf:true props.formGroup:undefined formControl.value:root
  ```
  No throw; children carry `props.formControl` = supplied leaf; `props.formGroup` dropped for a
  leaf; `root props.formGroup` stays the supplied control (AC8). New tests
  `binds flat and nested children of a leaf parentForm control for create` / `... update` and
  `binds a direct child to a leaf control passed as parent form` pass.

### R2 - group/array `setValue` notifications and `emitEvent: false`

Resolved. Probe 2 rerun at `48b417a`:

```
group.setValue({a,b}) -> group subscriber calls: 1
group.setValue emitEvent:false -> group subscriber calls: 0
1-child group setValue -> group calls: 1
1-child emitEvent:false -> group calls: 0
```

One notification per mutation, zero with `emitEvent: false` (AC2, door 1). New test
`notifies group and array subscribers once per setValue and respects emitEvent false` passes
(group, one-child group, array, and nested group propagation with `emitEvent: false`).

## Verification at `48b417a`

- Affected specs: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand
  tests/unit/engine/forms/form-controls.spec.ts tests/unit/engine/forms/form-service.spec.ts
  tests/unit/engine/contract/read-delete-no-form-group.spec.tsx` -> `Test Suites: 3 passed,
  3 total`, `Tests: 40 passed, 40 total`.
- `npm run build:prod` -> exit 0; probes built from this output.
- `npx tsc --noEmit -p tsconfig.json` -> exit 0 (`TypeScript: No errors found`).
- `npm run lint` -> exit 0 (`eslint .` clean).

## Flagged decision (fix round 1)

**A leaf `RgxFormControl` parentForm binds rendered children by assigning the leaf to
`props.formControl` vs changing plan door 2 to disallow `RgxFormControl` in `parentForm`** -
**holds**. Door 2 lists `parentForm?: RgxFormParent | RgxFormControl` and requires each
controlled child to carry `props.formControl`; AC8 keeps `session.formGroup` equal to the
supplied control for every operation. A leaf has no child map, so binding the leaf itself is the
only shape that satisfies the door without a plan change; `props.formGroup` is dropped and a
hidden child leaves `props.formControl` unset. No action.

## Notes

- The same `RgxFormControl` leaf registered by several children keeps the last child's props in
  the control-props weak map; inherent to one leaf serving several children, not contradicted by
  the door, worth remembering in R10/R11.
- First-round notes and the reviewer's documentation commit `462f770` stand unchanged.

## Tokens

reviewer: not available (this harness exposed no token counts for the run)
