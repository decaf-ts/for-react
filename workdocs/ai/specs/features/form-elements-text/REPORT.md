# REPORT - R10 form-elements-text

**Base commit:** 80dcbe743134afb9738a7dc55fd5213ea2625d6f

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 must land first because every component imports the shared `InputFieldSize` type and
  the `form-field-props.ts` helpers; the two presentation elements (`DecafLabel`, `DecafFieldError`) come next because
  the field components compose them; S6 is the last commit and carries the W3 barrel/registration/surface edits on
  top of the branch tip.
- **Independent workstreams:** after S1, S2 (input and password), S3 (text area and range), S4 (pin and pin modal)
  and S5 (checkbox and radio) touch disjoint folders; the task page requires a single thread and no subagents, so the
  implementer runs the slices in order.
- **Shared mutable state:** `src/lib/shared/types.ts` (InputFieldSize), `src/lib/components/index.ts`,
  `src/lib/components/register-defaults.ts`, `src/lib/public-apis.ts`, `tests/unit/surface.spec.ts`,
  `tests/unit/rendering.spec.tsx`; one writer, S6 serialises the shared edits.
- **Smallest safe decomposition:** one implementer, six slices matching `checks.md` (S1 foundation; S2 input/password;
  S3 text area/range; S4 pin/pin modal; S5 checkbox/radio; S6 parity/contract/registration/gates).

## Decision

Chosen lens: **P2 - at the boundary** for all four shape choices (`evidence/PROPOSALS.md`). The shared props and
described-by/override/value-match rules live in `src/lib/components/form-elements/form-field-props.ts`; the native
input text stays the single writer for `DecafInputField` with a shared `matchesFieldValue` rule; `error`/`success`
are explicit optional overrides (`undefined` uses the hook-derived state) and `presentModalPin` builds on the R09
`presentModal`. The change admitted more than one valid shape, so the proposals were written and judged before the
criteria were written.

- A-P2 (shared `form-field-props.ts` helpers) won; A-P1 (per-component copies) lost: 8 copies of the id-join rule
  drift; A-P3 (extend R03 hooks) lost: edits R03-owned code and the join needs component-level flags.
- B-P2 (DOM single writer for `DecafInputField` plus `matchesFieldValue`) won; B-P1 (controlled number input with a
  draft) lost: two writers to reconcile; B-P3 (all text inputs uncontrolled) lost: more surfaces than needed.
- C-P2 (optional explicit `error`/`success` overrides) won; C-P1 (derived only) lost: loses the for-angular inputs and
  the clearing case; C-P3 (effect-mirrored booleans) lost: duplicates hook state and risks StrictMode desync.
- D-P2 (`presentModalPin` on the R09 `presentModal`) won; D-P1 (own overlay host) lost: duplicates the host; D-P3
  (new `presentModalWithResult` in R09 helper) lost: edits an archived row's module for one caller.

DECISION FLAGGED FOR REVIEW: `presentModalPin` default call returns the presented `IDecafModal` adapter vs an
unpresented modal like Angular's `IonModal` - the R09 `presentModal` mounts and presents and the adapter still
exposes `present`/`cancel`/`confirm`; the default `awaitDismiss: false` contract is kept with the presented adapter.

DECISION FLAGGED FOR REVIEW: `error`/`success` prop defaults are `undefined` (hook-derived) vs the Angular `false` -
an explicit boolean must be distinguishable to allow `error={false}` to clear a control-derived error.

DECISION FLAGGED FOR REVIEW: R10 field components accept `onListenEvent` and forward outputs as
`{ name, component, ...detail }` vs relying on a renderer sink - the R09 modal bridge provides the callback for modal
children (pin) and R12 owns the new renderer.

DECISION FLAGGED FOR REVIEW: `DecafPin` exposes `DecafPinHandle { reset, focusOnField }` through the React 19 `ref`
prop and `DecafCheckbox` keeps `toggleChecked`/`setChecked` internal (driven by props and clicks) vs exposing ref
methods for every Angular template method - only pin callers need imperative methods.

## Complexity

- Score: 9
- Justification: nine React form element components with themes, READMEs, stories and specs, the shared field-binding
  helper module, one imperative modal helper, three ported stylesheets, the `InputFieldSize` shared type, the
  registration/barrel/surface updates and the parity/contract specs; 13 one-way doors, 47 checks and about 55 changed
  files; wide UI/accessibility/dark/form-binding surface with no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
`tests/unit/engine/core/exports.spec.ts` and `tests/unit/styling/styles-bundle.spec.ts` guard the root surface, the
registered tags, the stylesheet walker, the shared form hooks and the R06 pattern this row extends; the POLICY S2
specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`) guard the sanitizer and URL sinks; the new
`tests/unit/components/{label,field-error,input-field,password-field,text-area,pin,pin-modal,checkbox,radio,range}.spec.tsx`,
`form-elements-contract.spec.tsx` and `form-elements-theme-parity.spec.ts` guard the nine component contracts, the
shared helpers, the modal helper, the registry entries and the theme parity with for-angular;
`npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface, the bundled
stylesheet and the stories.

## Baseline gates

All green at base `80dcbe743134afb9738a7dc55fd5213ea2625d6f` (see `evidence/baseline-gates.md`): `npm run lint` exit 0;
`npx tsc --noEmit -p tsconfig.json` exit 0; `npm run test:all` 245 suites / 3334 tests passed; `npm run build:prod`
exit 0 and `npm run test:lib` `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`;
`npm run test:circular` exit 0; `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
`ok: 34 rows, 357 for-angular sources, 25 contracts`.

## Tokens

- planner: not available

## Implementer report

## Reviewer report
