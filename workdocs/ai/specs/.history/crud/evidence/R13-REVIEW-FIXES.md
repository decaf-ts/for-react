# R13 review fixes

**Checkout:** `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, branch `DECAF-895_newForReact`, in place
**Base commit:** `d42839210fd30e6b0f590e90489b445699e421cd`
**Inputs read:** `workdocs/ai/specs/features/crud/evidence/R13-REVIEW-CLAUDEP.md`, `plan.md`, `checks.md` and the R13 uncommitted changes.
**Scope:** reviewer notes 1-4 and 9; no spec, test count or approved acceptance criterion was changed.

## Note investigations and fixes

### 1. `DecafSection` drops `isModalChild` — fixed (literal AC14 / Door 6 forwarding)

- AC14 (and Door 6) requires the inner `DecafLayout` to receive `isModalChild` from `DecafSection`.
- `src/lib/components/section/DecafSection.tsx:68` documents `isModalChild` and now forwards it at `:162`
  (`isModalChild={isModalChild}`); the `void isModalChild;` discard is removed.
- `src/lib/components/layout/DecafLayout.tsx:80` accepts the optional `isModalChild` prop for the
  base-directive parity (the for-angular layout inherits the same input from `DcfBaseDirective`); the
  prop is accepted without changing layout DOM behavior.
- Documentation corrected: `DecafSection` prop JSDoc says it is forwarded to the inner layout; the
  component summary and `section/README.md` and `layout/README.md` list the flag.
- Regression proof added in `tests/unit/components/section.spec.tsx` (existing test
  "forwards layout props and emits the flex slot only in flex mode"): it spies on the actual
  `DecafLayout` export and asserts a call receives `isModalChild === true`.

### 2. `DecafCrudWizard` `onListen` JSDoc — stale documentation corrected

- `src/lib/components/crud-wizard/DecafCrudWizard.tsx:186` said "Receives appear/listen events emitted by the
  wizard"; the wizard never emits `listenEvent` (the reference wizard exposes only `pageEvent`).
- JSDoc now says: `Receives listen events; accepted for the component contract.` (matches the
  `DecafAddProperties` `onListen` wording at `DecafAddProperties.tsx:59`).
- No runtime behavior changed.

### 3. `DecafCrudField` voids `uid`, `for`, caller `ariaDescribedBy` — investigated, no change required

- `src/lib/components/crud-field/DecafCrudField.tsx:189-198` passes `props` by spread into `useRgxField`
  before overriding `formGroup`/`formControl`, so `uid`, `for` and `path` from `props` still reach the hook
  (the destructured locals are only shielded from lint with `void`).
- `for` is proven effective by C6's test: `for: "email-field"` produces `email-field-error` and
  `email-field-helper` ids and the `aria-describedby` list.
- Caller `ariaDescribedBy` is replaced by the helper id while `helperText` renders (`describedBy` at
  `DecafCrudField.tsx:482,498`), matching Door 4 ("`ariaDescribedBy` (helper id while `helperText`)")
  and the reference `crud-field.component.html` (`[ariaDescribedBy]="helperText() ? helperDomId() : undefined"`).
- No unmet spec obligation or user-visible regression; no code or doc change.

### 4. `DecafFieldset` missing `parentForm` on active child definitions — fixed (Door 3)

- Door 3 requires the active-page layout/child definitions to carry `parentForm` in addition to
  `activeFormGroupIndex`, `arrayItem`, `formGroup`, `formControl` and `value`.
- `src/lib/components/fieldset/DecafFieldset.tsx:469` now injects `parentForm: state.group ?? parentForm` into
  every active-page child definition, matching the reference layout binding `[parentForm]="formGroup || parentForm()"`.
  This also supplies the resolved fieldset group to single-mode active children where `formGroup` is not
  injected.
- `src/lib/components/fieldset/README.md` behavior bullet updated to list `parentForm`.
- Regression proofs added to existing fieldset tests: the single-mode test asserts the active probe receives
  `parentForm === singleGroup`; the multiple-mode active-page test asserts `parentForm === formArray`.

### 9. `DemoForm` accepts `onCancel` without calling it — investigated, not an R13 regression or spec obligation

- Real caller `demo/pages/LoginPage.tsx:48` passes `onCancel={() => setMessage(null)}`; `DemoForm`
  accepts and intentionally discards it (`demo/components/DemoForm.tsx:59`).
- Before R13, `DemoForm` passed `onCancel` to the legacy `RgxCrudForm`; however the legacy component
  rendered its clear button only when `options?.buttons?.clear` was configured, and `DemoForm` never
  passed `options`, so `onCancel` was already never invoked. The reference crud-form clear button also
  only calls `handleReset`, and the approved Door 5 `DecafCrudForm` contract has no `onCancel` output.
- No approved acceptance criterion is unmet and no user-visible behavior regressed in R13; left unchanged.
  The existing reviewer follow-up note stands if the demo later needs cancel feedback.

## Changed files

- `src/lib/components/layout/DecafLayout.tsx` — accepts `isModalChild?: boolean` prop and documents it.
- `src/lib/components/layout/README.md` — documents `isModalChild`.
- `src/lib/components/section/DecafSection.tsx` — forwards `isModalChild` to `DecafLayout`; docs updated.
- `src/lib/components/section/README.md` — documents the forwarded flag.
- `src/lib/components/crud-wizard/DecafCrudWizard.tsx` — corrected `onListen` JSDoc.
- `src/lib/components/fieldset/DecafFieldset.tsx` — injects `parentForm` into active-page child definitions.
- `src/lib/components/fieldset/README.md` — documents `parentForm` in the active-page child list.
- `tests/unit/components/section.spec.tsx` — regression assertion for `isModalChild` forwarding.
- `tests/unit/components/fieldset.spec.tsx` — regression assertions for child `parentForm` in single and multiple modes.
- `workdocs/ai/specs/features/crud/evidence/R13-REVIEW-FIXES.md` — this evidence file.

No files outside the working folder were touched. No commit, push, install, worktree or delegation was performed.

## Validators / proofs

Affected component specs (after changes):

```
NODE_ENV=test npx jest --watchman=false --runInBand \
  tests/unit/components/section.spec.tsx tests/unit/components/fieldset.spec.tsx \
  tests/unit/components/layout.spec.tsx tests/unit/components/crud-field.spec.tsx \
  tests/unit/components/crud-wizard.spec.tsx
```

```
PASS tests/unit/components/crud-field.spec.tsx
PASS tests/unit/components/layout.spec.tsx
PASS tests/unit/components/section.spec.tsx
PASS tests/unit/components/fieldset.spec.tsx
PASS tests/unit/components/crud-wizard.spec.tsx
Test Suites: 5 passed, 5 total
Tests:       53 passed, 53 total
```

Typecheck:

```
npx tsc --noEmit -p tsconfig.json
```

exit 0 (no output).

Lint:

```
npm run lint
```

exit 0 (no output).

Full suite:

```
npm run test:all
```

```
Test Suites: 283 passed, 283 total
Tests:       3648 passed, 3648 total
Snapshots:   0 total
Time:        90.841 s
```

Build and built-artifact gate:

```
npm run build:prod && npm run test:lib
```

```
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
```

Circular dependency check and program gate:

```
npm run test:circular
node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
```

```
no circular dependency was found in your project.
ok: 34 rows, 357 for-angular sources, 25 contracts
```

## Flagged decisions

- `DECISION FLAGGED FOR REVIEW`: added optional `isModalChild` to the shared `DecafLayoutProps` (accepted for
  base-directive parity, no DOM behavior) vs correcting only the `DecafSection` JSDoc and leaving the AC14
  forwarding unmet — AC14/Door 6 explicitly list `isModalChild` among the props forwarded to `DecafLayout`,
  so the pass-through was implemented.
- `DECISION FLAGGED FOR REVIEW`: injected `parentForm` into `DecafFieldset` active-page child definitions vs
  keeping it only on the layout definition (reviewer note 4) — Door 3 lists `parentForm` among the injected
  child props and single-mode active children have no injected `formGroup`, so the injection is required for
  child group resolution.

## Documented symbols touched

- `DecafLayoutProps.isModalChild` — new prop JSDoc (`src/lib/components/layout/DecafLayout.tsx:79`).
- `DecafSection` / `DecafSectionProps.isModalChild` — forwarding and summary JSDoc updated.
- `DecafCrudWizardProps.onListen` — JSDoc corrected.
- `DecafFieldset` active-page child injection — behavior documented in `fieldset/README.md`.
- README prop/behavior listings updated in `layout/README.md`, `section/README.md`, `fieldset/README.md`.

## Tokens

- implementer: not available

STATUS: DONE
