# REVIEW - R03 forms

Reviewer run, 2026-12-29. Branch `DECAF-895_newForReact`, in place, never pushed.
Base: `e9747b2a7f3300e5bad767d488888587c0f98f54`. Head under review: `a6cb60c` (nine commits),
plus the reviewer's docs-only commit `462f770` (three comment lines; no code semantics changed).
Read: `plan.md`, `checks.md`, `REPORT.md` (planner and both implementer sections), `evidence/`
(`PLAN.md`, `PROPOSALS.md`, `baseline-gates.md`, `reference-delta.md`), the whole diff
`e9747b2..a6cb60c`, the for-angular reference at `dade7939` (service, validator factory, the four
directives, theme config, tokens, the two contracts and the node-change contract), all new and
changed specs, and all `checks.md` proof groups and gates rerun at head.

## Verdict

**CHANGES REQUESTED** - two refusing findings with run proof at head (below). Everything else is
green: all 12 proof groups and all seven gates pass at head; the eight legacy compatibility specs
are unchanged and green; the regression-test requirement is satisfied; no sensitive data; three
documentation lines corrected by the reviewer in `462f770`.

## Refusing findings

### R1 - a `RgxFormControl` supplied as `parentForm` breaks create/update renders

- **Files:** `src/lib/engine/interfaces.ts:421` (`parentForm?: RgxFormParent | RgxFormControl`),
  `src/lib/engine/render-tree.ts:642-657` (registers every child when `session.formGroup` is
  defined), `src/lib/engine/RgxFormService.ts:189-207` (`resolveParentGroup` assumes a container
  and calls `currentGroup.addControl(...)`), `RgxFormService.ts:422-455` (`addFormControl` leaves
  the control unattached when the "parent" is a `RgxFormControl`).
- **Defect:** plan door 2 declares `parentForm` accepts `RgxFormParent | RgxFormControl` for every
  operation, and "each controlled child carries `props.formControl`". With a `RgxFormControl`
  parentForm on `create`/`update`, a flat child gets `props.formControl = null` and is never
  attached; a nested child path throws `TypeError: currentGroup.addControl is not a function`.
  Read/delete do not hit it because the child is readonly and registration is skipped.
- **Proof at head** (full command in `evidence/review-head-proofs.md`, Probe 1):
  - Command: `node -e '...'` (probe 1) rendering a create request with
    `parentForm = new RgxFormControl("root")`.
  - Printed:
    `leaf-parent-flat: ok, root props.formGroup is parentForm=true, child props.formControl=null, parent controls=n/a`
    `leaf-parent-nested: THREW currentGroup.addControl is not a function`
    `group-parent-nested: ok, root props.formGroup is parentForm=true, child props.formControl=[object Object], parent controls=user`
  - Required: a `RgxFormGroup` parentForm attaches the child (`group-parent-nested`); a declared
    `RgxFormControl` parentForm must either attach the child as door 2/AC8 describe or the shape
    must reject a leaf control explicitly (planner decision if the shape itself should change).
- **Severity:** Major (declared public input crashes or silently drops children).

### R2 - group and array `setValue` notifies subscribers N+1 times and ignores `emitEvent: false`

- **Files:** `src/lib/engine/form-controls.ts:600-611` (`RgxFormGroup.setValue`),
  `form-controls.ts:767-778` (`RgxFormArray.setValue`), `form-controls.ts:360-363`
  (`childChanged` always publishes with `emitEvent` true) and `form-controls.ts:372-378`
  (`publish`).
- **Defect:** `setValue` on a group/array calls `child.setValue(..., { emitEvent: false })` for
  each child, but the child still notifies its parent through `childChanged()`, which publishes
  and notifies the parent's subscribers. One `group.setValue` therefore notifies the group's
  subscriber once per changed child plus once in the final `refresh` (2 calls for a one-child
  group, 3 for two children), and `setValue(..., { emitEvent: false })` still notifies it
  (1-2 calls) even though door 1 documents "Pass `emitEvent: false` to skip notifications".
  Violates AC2 ("each subscriber SHALL be notified once" per mutation) and the
  `updateValueAndValidity({ emitEvent: false })` option on descendants.
- **Proof at head** (full command in `evidence/review-head-proofs.md`, Probe 2):
  - Command: `node -e '...'` (probe 2) calling `group.setValue` and `g1.setValue` with and
    without `{ emitEvent: false }`.
  - Printed:
    `group.setValue({a,b}) -> group subscriber calls: 3`
    `group.setValue emitEvent:false -> group subscriber calls: 2`
    `1-child group setValue -> group calls: 2`
    `1-child emitEvent:false -> group calls: 1`
  - Required: one notification per mutation; zero notifications with `emitEvent: false`
    (AC2, door 1 `setValue(value, options?: { emitEvent?: boolean })`).
- **Severity:** Major (public option ignored, subscriber contract broken).

## Notes (non-refusing)

1. **Code-reviewer scripts.** `pr_analyzer.py`: complexity 9/10. One `critical` heuristic,
   `hardcoded_secrets` in `tests/unit/engine/forms/validator-factory.spec.ts` (matches the
   `password` test fixture of the comparison-validator case at line 283, a test value, not a
   credential); `csharp_blocking_async` hits on `useRgxField.spec.tsx` / `useRgxForm.spec.tsx`
   are the C#-only heuristic. No allowlist file exists; no false-positive entry covers it, so the
   owner may add one. `code_quality_checker.py`: engine average 93.2 grade A (RgxFormService.ts
   34/F from file-length/grouping heuristics only), hooks average 92.8 grade A.
   `review_report_generator.py` prints `Block` from the false-positive critical hit only.
2. **`addGroupToParent` explicit index `0`.** Implementation uses `index ?? ...`; the reference
   uses `index || ...` and would fall back to the last row for `0`. Plan AC18 says "a clone of the
   control at `index` (last, or 0 for an empty array)", which supports explicit `0`; holds, but
   R10/R11 callers must not assume the reference's `0` behaviour.
3. **C36 proof is thin.** "spawns a validator for every key registered in Validation keys" only
   asserts `spawn()` does not throw at construction; a key whose validator throws at validation
   time still passes. Main validators are covered by C28-C35.
4. **C51 payload `name`.** The test covers the default `"SubmitEvent"` only; the `action` /
   `eventName` override branch in `useRgxForm.submitEventEmit` is untested.
5. **`useRgxField` local value on external `null`/`undefined`.** The sync effect skips
   `snapshot.value === null | undefined`, so an external `control.reset()` (null) or
   `setValue(null)` leaves the hook's `value` stale; `handleClearValue` is the only path that
   clears the local value. AC33 only requires `getValue`/`setValue`/`handleClearValue`, and the
   reference Angular component also syncs its value model explicitly; watch in R10/R11.
6. **`validateFields` on a single-page `RgxFormArray`.** A single-group page array with no
   `componentProps.required` disables its only page group (reference behaviour, ported as is);
   validation then returns true because the disabled group is skipped. Reference parity; recorded
   so R10 does not rely on it.
7. **C25 assertion changed in S3.** The S1/S2 test asserted zero validators for `required: false`;
   S3 changed it to assert no `requiredValidator` after switching to the reference wiring where
   `type` registers a validator. Consistent with the C25 claim wording and the reference; noted.
8. **`checks.md` C59 full proof line** reads `Tests: passed,` (truncated). The head run of
   `npm run test:all` gives 177 suites / 2565 tests passed.

## Flagged decisions (verdict on each)

Planner:
1. **Hand-written `RgxFormControl`/`RgxFormGroup`/`RgxFormArray` in `form-controls.ts` vs plain
   records** - **holds**. No Angular dependency and no new dependency allowed; POLICY E7 needs a
   cached frozen snapshot for `useSyncExternalStore`; the reference contracts and the sibling
   control disable use the control API; P1/P2/P3 comparison recorded in `evidence/PROPOSALS.md`.
2. **Registered `kind` classifies display vs runtime `formControl` input reflection** - **holds**.
   POLICY E3 declares the kind at registration; React function components expose no input
   metadata; R01 refuses unregistered tags, so the reference's "unregistered tag means field"
   case becomes the direct `addControlFromProps` default (field), as C15 proves.

Implementer:
3. **S1/S2 legacy `ValidatorFactory.spawn` adapter vs the S3 control-based factory** - **holds**
   as a staging decision; S3 replaced the adapter with the control-based factory and the legacy
   specs stay unchanged and green. No action.
4. **`RgxFormService.reset` clears collection/disabled display controls to `undefined` vs the
   reference's `''`** - **holds**. Plan AC13 explicitly requires `undefined`; C16 and the
   contract reset cases prove it. Divergence from reference is deliberate and documented.
5. **`ValidatorFactory.spawn` dual-mode (control -> error map, raw value -> legacy string)** -
   **holds**. C57 requires the eight legacy specs to pass unchanged and `validation.spec.ts` /
   `engine.spec.ts` call `spawn(props, key)(value)` with raw values; the control path matches door
   3. Smallest compatibility adapter.
6. **A throwing validator returns `{ [validatorKey]: "<key> validator failed to validate: <e>" }`
   without requiring a `message` option vs the reference's `true` fallback** - **holds**. Plan
   door 3 and C35 state the failure message explicitly. Diverges from reference on purpose.

## Refusal gates checked

- **Spec proofs:** every `Run ...` group and lone proof in `checks.md` passed at head
  (`evidence/review-head-proofs.md`); every proof test name matches the printed test name.
- **Gates:** `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all` (177 suites,
  2565 tests), `npm run build:prod`, `npm run test:lib` (13 esm, 12 cjs, 50 targets),
  `npm run test:circular`, `check-program.mjs` all exit 0.
- **Regression test (`required`):** the eight legacy compatibility specs
  (`engine.spec.ts`, `validation.spec.ts`, `rendering.spec.tsx`, `visibility.spec.tsx`,
  `form-validation-parity.spec.tsx`, `components-behavior.spec.tsx`,
  `crud-field-provider-sync.spec.tsx`, `surface.spec.ts`) exist, have no diff versus base, and
  pass at head (8 suites, 74 tests); the R01 engine core and contract specs pass (19 suites,
  192 tests) and guard the render tree and legacy registry the row extends.
- **Ported contracts:** every `form-display-elements` case, every `read-delete-no-form-group`
  case and the extended `node-change-dispatch` case are ported and pass; the one reference case
  with no React counterpart ("unregistered tag means field") is replaced per the flagged decision
  2 and C15.
- **Sensitive data:** none in the diff or the flow folder (`evidence/review-head-proofs.md`).
- **Documentation (reviewer fixes, one commit `462f770`, comments only):**
  - `DOC FIXED: src/lib/engine/RgxRenderingEngine.tsx:421` - `renderRequest` `@return` said
    "The session and its root node"; the result now also carries `formGroup`. Doc updated.
  - `DOC FIXED: src/lib/engine/RgxFormService.ts:739` - `validateFields` `@param pk` claimed the
    primary key drives uniqueness validation; `pk` is unused in this port. Doc updated.
  - `DOC FIXED: src/lib/engine/ValidatorFactory.ts:127` - `spawn` summary omitted the legacy raw
    value path (error string / `undefined`). Doc updated.

## Commands run (summary; outputs in `evidence/review-head-proofs.md`)

- `npm run lint` -> exit 0.
- `npx tsc --noEmit -p tsconfig.json` -> exit 0 (`TypeScript: No errors found`).
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand <group>` for all 12 proof groups
  -> all PASS (form-model 7, form-service 17, validator-factory 12, contract-display 33,
  contract-read-delete 12, contract-node-change 4, hook-parent 4, hook-field 9, hook-selector 5,
  hook-form 6, engine-core 192, legacy 74).
- `npm run build:prod` -> exit 0; `npm run test:lib` -> exit 0.
- `npm run test:circular` -> exit 0; `check-program.mjs` -> exit 0 (`ok: 34 rows, 357 for-angular
  sources, 25 contracts`).
- `npm run test:all` -> exit 0 (177 suites, 2565 tests).
- `git diff --stat e9747b2..HEAD -- <8 legacy specs>` -> empty.
- Probes 1 and 2 (node against `lib/cjs`) -> outputs above; of which R1 and R2 refuse.
- `pr_analyzer.py` / `code_quality_checker.py` / `review_report_generator.py` -> scores and
  false-positive critical hit above.
- After the docs commit: `npx tsc --noEmit -p tsconfig.json` exit 0, `npm run lint` exit 0.

## Tokens

reviewer: not available (this harness exposed no token counts for the run)
