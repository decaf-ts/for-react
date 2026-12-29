# REPORT - R11 form-elements-pickers

**Base commit:** 8caaf023a83814b52d7956e48b61443644bdc3e4

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 must land first because select and multi-select share `select/select-combobox.ts` and
  the R11 contract/parity specs start there; R10's `form-field-props.ts`, `DecafLabel`, `DecafFieldError`,
  `DecafInputField`, the R03 hooks, the R08 overlay hook, the R09 modal helper, the R06 kit and the catalogs
  already exist (R10 verified); S3 owns the one forced exception to W3 ordering: `package.json` adds `flatpickr`
  and `npm run do-install` refreshes the lockfile before date/time picker code and tests (the same forced
  exception R10 had for `InputFieldSize`).
- **Independent workstreams:** after S1, S2 (multi-input, file-input), S3 (date-picker, time-picker) and S4
  (folder-input) touch disjoint folders; the task page requires a single thread and no subagents, so the
  implementer runs the slices in order.
- **Shared mutable state:** `package.json`/`package-lock.json` (flatpickr, S3),
  `src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts`,
  `tests/unit/rendering.spec.tsx`; one writer, S5 serialises the shared edits on top of the branch tip.
- **Smallest safe decomposition:** one implementer, five slices matching `checks.md` (S1 combobox/select/multi-select;
  S2 multi-input/file-input; S3 date/time pickers; S4 folder input; S5 parity/contract/registration/gates).

## Decision

Chosen lens: **at the boundary (P2)** for every shape fork (`evidence/PROPOSALS.md`).

- A-P2 (add `flatpickr` `^4.6.13` as a runtime dependency and bind it through one lazy effect per picker) won;
  A-P1 (native inputs) lost: loses range/multiple/time modes, localized alt format and typed invalid-text rules;
  A-P3 (`react-day-picker` + `date-fns` engine) lost: re-implements the vendor contract and cannot carry the
  flatpickr instance payload.
- B-P2 (`useRgxCombobox` hook in `select/select-combobox.ts` shared by `DecafSelect` and `DecafMultiSelect`) won;
  B-P1 (duplicate state per component) lost: two copies of keyboard/search/overlay rules drift; B-P3 (generic kit
  listbox primitive) lost: new primitive outside the analog and R11 ownership.
- C-P2 (folder-input `handlers` prop through `resolveHandler` with `node.handlers` fallback) won; C-P1 (prop only)
  lost: nodes rendered from `@uihandlers`/route handlers would not see the registry; C-P3 (new handler provider
  service) lost: shared engine API for one customer.
- D-P2 (compose `DecafInputField` and keep one validation alert) won; D-P1 (raw styled input) lost: bypasses the
  kit input (POLICY C5); D-P3 (add an error-suppression prop to `DecafInputField`) lost: edits R10-owned public API.
- E-P1 (keep `resolveSelectInterface`, bind the Ionic select interface directly, render all options; defer the
  list-backed modal to R14) won; E-P2 (own option-list modal body) lost: new modal content not in the analog,
  dead at R14; E-P3 (legacy `RgxList` select modal) lost: depends on the legacy list R14 rewrites and edits R09
  helpers.

DECISION FLAGGED FOR REVIEW: add `flatpickr` `^4.6.13` as a runtime dependency vs native inputs or the existing
`react-day-picker` peer - the reference config (modes, localized `altFormat`, typed invalid text, `dateChangeEvent`
instance) requires flatpickr; the implementer runs `npm run do-install` (token never printed).

DECISION FLAGGED FOR REVIEW: select `interface="modal"` presentation waits for R14's `DecafList` vs building or
hooking a list modal now - R11 binds Ionic 9's own `modal` interface directly (all options rendered) and keeps the
reference resolution rules; the hidden non-selected options and list modal are listed in Out of scope and the row
report (POLICY C11 exclusion).

DECISION FLAGGED FOR REVIEW: folder-input composes `DecafInputField` and keeps one validation alert vs the
reference template's duplicated alert - the reference passes `[error]` to the inner input while also rendering its
own field error; React lets the composed input own the validation alert and the folder input adds only the handler
error alert.

DECISION FLAGGED FOR REVIEW: the date-picker reference spec (`date-picker.component.spec.ts:64`) expects a native
`required` attribute while its README and every sibling form element state the opposite; R11 follows the README
(`aria-required` only) and reports the conflict in `evidence/reference-delta.md` and the row report.

DECISION FLAGGED FOR REVIEW: flatpickr is lazily imported inside a React effect (`import("flatpickr")`) vs a
static top-level import - lazy loading keeps server rendering without `window` safe and follows POLICY P2's
heavy-vendor rule.

## Complexity

- Score: 9
- Justification: seven React picker components with themes, READMEs, stories and specs, a shared combobox hook,
  a path helper module, two Ionic branches (IonSelect and IonReorderGroup), a flatpickr dependency and two ported
  stylesheets, the registration/barrel/surface updates and the parity/contract specs; 13 one-way doors, 50 checks
  and about 45 changed source/spec files; wide UI/accessibility/keyboard/Ionic/form-binding surface with no data
  migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
`tests/unit/components/form-elements-contract.spec.tsx`, `tests/unit/components/form-elements-theme-parity.spec.ts`,
`tests/unit/engine/core/exports.spec.ts` and `tests/unit/styling/styles-bundle.spec.ts` guard the root surface,
the registered tags, the R06/R10 pattern, the theme parity, the stylesheet walker, the shared form hooks and the
R06-R10 components this row composes; the POLICY S2 specs (`security-f2-html-sinks`, `security-f3-url-allowlist`,
`barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`) guard the sanitizer and URL sinks; the new
`tests/unit/components/{select,multi-select,multi-input,date-picker,time-picker,file-input,folder-input,folder-paths}.spec.tsx`
(`folder-paths` may be `.ts`), `form-elements-pickers-contract.spec.tsx` and
`form-elements-pickers-theme-parity.spec.ts` guard the seven picker contracts, the shared combobox, the path
helpers, the registry entries and the theme parity with for-angular; `npm run build:prod && npm run test:lib` and
`npm run build-storybook` guard the emitted package surface, the bundled stylesheet, the flatpickr dependency
and the stories. `checks.md` C49 is the added check whose proofs are those existing guard specs.

## Baseline gates

All green at base `8caaf023a83814b52d7956e48b61443644bdc3e4` (see `evidence/baseline-gates.md`): `npm run lint` exit 0;
`npx tsc --noEmit -p tsconfig.json` exit 0; `npm run test:all` 257 suites / 3459 tests passed (80.114 s);
`npm run build:prod` exit 0 and `npm run test:lib` `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`
(20.767 s); `npm run test:circular` exit 0; `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
`ok: 34 rows, 357 for-angular sources, 25 contracts`.

## Tokens

- planner: not available
- implementer: not available
