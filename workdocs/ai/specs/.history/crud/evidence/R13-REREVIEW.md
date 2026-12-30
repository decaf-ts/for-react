# R13 independent re-review

**Reviewer:** delegate re-review (read-only on code)
**Checkout:** `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, branch `DECAF-895_newForReact`, in place
**Base commit:** `d42839210fd30e6b0f590e90489b445699e421cd` (same as `R13-REVIEW-FIXES.md`)
**Inputs read:** `evidence/R13-REVIEW-FIXES.md`, `evidence/R13-REVIEW-CLAUDEP.md`, `plan.md`, `checks.md`,
`REPORT.md`, the working tree (tracked and untracked) of every file listed under "Changed files" in
`R13-REVIEW-FIXES.md`, plus the `/home/demerson/development/pdm/decaf/decaf-ts/for-react/../for-angular`
reference files cited by the fixes (`fieldset.component.html`, `fieldset.component.ts`, `layout.component.html`).

## Spec drift check

```
git diff d428392 --stat -- workdocs/ai/specs/features/crud/plan.md workdocs/ai/specs/features/crud/checks.md
```

No output (exit 0): `plan.md` and `checks.md` are identical to the committed Approved version (last touched by
`e12ad2c`). No criterion, check, proof, scope or `Approved` line was changed or added.

## Code index

`Code index: not used: .codegraph/ and graphify-out/ are absent in this checkout` — blast radius checked by
reading the changed files and their direct callers/consumers in this tree and the for-angular reference.

## Verification of the fixes

### 1. `DecafSection` forwards `isModalChild` — verified

- `src/lib/components/section/DecafSection.tsx:111` destructures `isModalChild = false`; `:162` passes
  `isModalChild={isModalChild}` to `DecafLayout`; the former `void isModalChild` discard is gone.
- AC14 (`plan.md:220-226`) lists `isModalChild` among the `DecafLayout` props; the forwarding now satisfies the
  literal. `DecafSectionProps.isModalChild` JSDoc (`:67`) and the component summary (`:82`) say it is forwarded.
- `src/lib/components/layout/DecafLayout.tsx:80` declares `isModalChild?: boolean` and documents it as accepted for
  the base-directive contract. The reference `ngx-decaf-layout` does not consume the flag in its template either;
  the input comes from `DcfBaseDirective` (`for-angular/src/lib/directives/base/base.directive.ts:250`), so
  accepting it without DOM change matches parity. No DOM diff: layout spec + section spec green.
- Regression test `tests/unit/components/section.spec.tsx:213-226` spies on the real `DecafLayout` export and
  asserts a call receives `isModalChild === true`. The spy intercepts the CJS module property that
  `DecafSection` calls; if the prop were dropped the received value would be `undefined` and the assertion would
  fail. Proof added is meaningful, not tautological.

### 2. `DecafCrudWizard` `onListen` JSDoc — verified

- `src/lib/components/crud-wizard/DecafCrudWizard.tsx:186` now reads
  `Receives listen events; accepted for the component contract.`, matching
  `src/lib/components/add-properties/DecafAddProperties.tsx:59`.
- The wizard never emits `listenEvent` (`grep -n "listenEvent" src/lib/components/crud-wizard/DecafCrudWizard.tsx`
  has no hit; it emits only `pageEvent` at `:345`), so the old wording was stale and the correction is accurate.
  No runtime change.

### 3. `DecafCrudField` voids `uid`/`for`/caller `ariaDescribedBy` — verified as no-change

- `src/lib/components/crud-field/DecafCrudField.tsx:189-201` spreads `...(props as unknown as IRgxFormFieldOptions)`
  into `useRgxField` before overriding `formGroup`/`formControl`, so `uid`, `for` and `path` from `props` do reach
  the hook; the destructured locals are only shielded from lint.
- `ariaDescribedBy` is set at `:482` (`helperText ? field.helperDomId : undefined`) and passed at `:498`, exactly
  Door 4's literal (`plan.md:121`: "`ariaDescribedBy` (helper id while `helperText`)") and the reference
  `crud-field.component.html` binding. No spec obligation is unmet.

### 4. `DecafFieldset` injects `parentForm` into active-page child definitions — verified

- `src/lib/components/fieldset/DecafFieldset.tsx:469` injects `parentForm: state.group ?? parentForm` into every
  visible active-page child definition, alongside `activeFormGroupIndex` (`:470`) and `arrayItem` (`:471`), matching
  Door 3 (`plan.md:120`) which lists `parentForm` among the injected child props.
- Reference parity: the Angular fieldset binds `[parentForm]="formGroup || parentForm()"` on the layout
  (`for-angular/.../fieldset.component.html:72`) and the layout template forwards `[parentForm]="parentForm()"` to
  every child cell (`for-angular/.../layout.component.html:54,65`). The React layout has no such child propagation,
  so injecting the layout's resolved `state.group ?? parentForm` value into the active child definitions restores
  the same effective binding without changing the layout definition (`:935` unchanged).
- `DecafFieldset.tsx:605` resolves `state.group` from `parentForm ?? node.session.formGroup`; in single mode
  (`max === 1` or `multiple={false}`) active children previously received no `formGroup` (only injected when
  `state.multiple && isFormOperation`) and no `parentForm`, so the fix also supplies the resolved fieldset group to
  single-mode children as the fix note claims.
- `src/lib/components/fieldset/README.md:56` lists `parentForm` in the active-page child list.
- Regression tests: `tests/unit/components/fieldset.spec.tsx:322` asserts the single-mode probe receives
  `parentForm === singleGroup`; `:603` asserts the multiple-mode active probe receives `parentForm === formArray`
  while `formGroup === formArray.at(0)` (`:604`). The probe only sees what the rendered child definition carries
  (the React layout does not propagate `parentForm` itself), so both assertions fail if the `:469` injection is
  removed.
- No child-declared prop is clobbered that was not already overwritten for the other injected keys: the object
  literal applies the injected keys after `...childProps` exactly like `activeFormGroupIndex`/`arrayItem`, and
  `props.multiple` remains untouched (`tests/unit/components/fieldset.spec.tsx:606`).

### 9. `DemoForm` `onCancel` — verified as no-change

- `demo/components/DemoForm.tsx:59` voids `onCancel`; the caller `demo/pages/LoginPage.tsx:48` passes it.
- Base commit `d428392:src/lib/components/crud-form/RgxCrudForm.tsx:123` rendered the clear button only when
  `mergedOptions.buttons.clear` was configured, and `DemoForm` at `d428392` never passed `options`; therefore
  `onCancel` was already never invoked before R13. Door 5 (`plan.md:122`) has no `onCancel` output on
  `DecafCrudForm`. No approved criterion is unmet and no user-visible behavior regressed.

## Reviewer steps - focused checks at the head

Focused component specs:

```
NODE_ENV=test npx jest --watchman=false --runInBand \
  tests/unit/components/section.spec.tsx tests/unit/components/fieldset.spec.tsx \
  tests/unit/components/layout.spec.tsx tests/unit/components/crud-field.spec.tsx \
  tests/unit/components/crud-wizard.spec.tsx
```

```
Test Suites: 5 passed, 5 total
Tests:       53 passed, 53 total
```

Matches the count reported in `R13-REVIEW-FIXES.md`.

Full CRUD contract suite (the 13 specs of the prior review):

```
Test Suites: 13 passed, 13 total
Tests:       60 passed, 60 total
```

Layout contract and surface guards:

```
Test Suites: 2 passed, 2 total
Tests:       15 passed, 15 total
```

Gates:

| Gate | Command | Result |
| --- | --- | --- |
| Typecheck | `npx tsc --noEmit -p tsconfig.json` | exit 0 (`TypeScript: No errors found`) |
| Lint | `npm run lint` | exit 0 (no output) |
| Circular | `npm run test:circular` | exit 0: `no circular dependency was found in your project.` |
| Program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0: `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The implementer's full-suite run (`283 passed / 3648 tests`), build, `test:lib` and Storybook/demo builds reported
in `R13-REVIEW-FIXES.md` were not rerun in this re-review; focused specs covering every changed component and both
gates that exercise the shared layout/fieldset paths are green.

## Sensitive data scan

`R13-REVIEW-FIXES.md`, `R13-REVIEW-CLAUDEP.md`, `REPORT.md` and the changed source/README/test files were scanned
for credential/key/token/connection-string/private-key patterns without printing values: no finding. No
`workdocs/ai/project/secret-allowlist.md` exists in this checkout. No sensitive data in the fixes diff.

## Findings

None refusing.

Notes (non-refusing):

- `tests/unit/components/section.spec.tsx:221` casts the captured `DecafLayout` props as `DecafSectionProps`
  (`isModalChild` exists on both types so the assertion is sound); typing the cast as `DecafLayoutProps` would be
  cleaner. Cosmetic test-only nit.

## Documented symbols touched by this review

None - no code or documentation was modified by this re-review; only this evidence file was created.

## Tokens

- reviewer: not available

APPROVED
STATUS: DONE
