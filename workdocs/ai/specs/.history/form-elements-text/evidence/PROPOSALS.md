# Shape proposals - R10 form-elements-text

Written before judging any option, in this run, no subagents. Three lenses per choice: P1 minimal and local, P2 at
the boundary, P3 structural. No code here.

## A. Where the shared field props and described-by join live

- **A-P1 minimal and local**: each of the eight field components declares its own props interface and repeats the
  `describedBy` computed inline (the reference template pattern).
  - Changes: 8 component files only.
  - Blast radius: local to `form-elements`.
  - Pros: zero new modules; closest line-by-line mirror of the Angular templates.
  - Cons: 8 copies of the id-join algorithm (caller ids, error id, helper id last, dedupe) that can drift; unit
    proofs must go through rendered components instead of pure functions.
  - Risk: medium for drift; low for delivery.
- **A-P2 at the boundary**: one `form-field-props.ts` module owns `IFormFieldBaseProps`,
  `IFormSelectorFieldBaseProps` and the pure helpers `resolveDescribedBy`, `matchesFieldValue`, `effectiveError`,
  `effectiveSuccess`; every component maps props to the R03 hooks through it.
  - Changes: new helper module plus the 9 components.
  - Blast radius: `form-elements` only; no edit to R03 hooks.
  - Pros: one tested rule for the id join and value comparison; components stay thin; the contract spec proves the
    helpers directly.
  - Cons: one indirection layer the Angular source does not have.
  - Risk: low.
- **A-P3 structural**: extend `useRgxField`/`useRgxSelectorField` (R03) with `describedBy`, `effectiveError`,
  `matchesFieldValue` so every later form row (R11, R13, R14) inherits them.
  - Changes: R03 hook files plus the components.
  - Blast radius: R03-owned hooks and every existing hook consumer.
  - Pros: all form rows share the rules automatically.
  - Cons: edits R03 files outside R10 ownership without a domain need; the described-by join also needs the
    component's hint and crud flags, which the hook does not know today.
  - Risk: medium (hook contract churn).

## B. How the text input owns typed text (partial numbers)

- **B-P1 minimal and local**: controlled React input whose `value` is computed from the hook value; for
  `type="number"` keep a local string draft updated on input.
  - Changes: `DecafInputField.tsx` only.
  - Blast radius: the input field.
  - Pros: idiomatic React controlled input; simple tests.
  - Cons: two writers (draft state and hook value) to reconcile on every external change; the password/text area
    share the same problem if later copied.
  - Risk: medium (draft/control desync).
- **B-P2 at the boundary**: the native DOM value stays the single writer of typed text; a shared
  `matchesFieldValue(incoming, current, type)` rule decides when an external value/control change writes the DOM
  value, and clear writes `""`/`null`; other fields stay controlled from the hook value.
  - Changes: `form-field-props.ts` helper plus `DecafInputField.tsx`.
  - Blast radius: input field and helper module.
  - Pros: mirrors for-angular BUG-25-12-2026-01, keeps `"-"`, `"1e"`, `"1."` and leading zeros intact, one rule
    tested in isolation.
  - Cons: imperative DOM write effect needs care for refs/StrictMode.
  - Risk: low.
- **B-P3 structural**: every text-like R10 component (input, password, text area) uses an uncontrolled DOM input with
  an effect syncing from the hook and an onChange writing the hook.
  - Changes: 3 components plus helper.
  - Blast radius: 3 components.
  - Pros: uniform single-writer model everywhere.
  - Cons: unnecessary for non-numeric inputs where React controlled values are safe and simpler; more code.
  - Risk: low-medium (more surfaces to test).

## C. `error` / `success` props against control-derived state

- **C-P1 minimal and local**: no `error`/`success` props; state always derived from the hook control.
  - Changes: components only.
  - Blast radius: local.
  - Pros: smallest prop surface.
  - Cons: loses the for-angular inputs; standalone `error={true}` and the `setInput('error', false)` clearing case
    cannot be expressed.
  - Risk: medium (contract loss).
- **C-P2 at the boundary**: `error?: boolean` and `success?: boolean` are optional override props; `undefined` uses
  hook-derived state, an explicit boolean (including `false`) wins (`effectiveError`/`effectiveSuccess`).
  - Changes: helper module plus every field component.
  - Blast radius: `form-elements`.
  - Pros: keeps the for-angular names and clearing behaviour; standalone usage and control usage both work; one pure
    rule to test.
  - Cons: default value is `undefined` instead of the Angular `false` (documented difference).
  - Risk: low.
- **C-P3 structural**: components always take booleans and mirror the control state in an internal effect setter
  like the Angular directive does.
  - Changes: every component with local state.
  - Blast radius: `form-elements`.
  - Pros: closest to the Angular model signal.
  - Cons: duplicates the hook snapshot state, extra renders, can desync under StrictMode.
  - Risk: medium.

## D. `presentModalPin` shape over the R09 modal

- **D-P1 minimal and local**: mount a dedicated overlay host in the pin folder with a pin-only modal wrapper.
  - Changes: `pin/pin-modal.ts` with its own host code.
  - Blast radius: pin folder.
  - Pros: no dependency on the modal props shape.
  - Cons: second overlay host implementation; duplicates `presentModal` globals/teardown logic; drifts from R09.
  - Risk: medium.
- **D-P2 at the boundary**: build on the R09 `presentModal`: register `ngx-decaf-pin`, call
  `presentModal({ tag: "ngx-decaf-pin", headerTransparent: true, className: "dcf-modal-pin", globals: { role:
  ActionRoles.confirm, ...props, alert: false } }, {})`, return the presented `IDecafModal` adapter by default, and
  with `awaitDismiss: true` await the dismissal via `onDidDismiss` and resolve the `data` string or `undefined`.
  - Changes: `pin/pin-modal.ts` only.
  - Blast radius: pin folder + existing modal helper.
  - Pros: reuses the single overlay host and modal props; mirrors for-angular globals/tag/class; testable with the
    existing modal helpers.
  - Cons: default call presents immediately (unlike Angular's unpresented IonModal) because `presentModal` presents.
  - Risk: low.
- **D-P3 structural**: add a `presentModalWithResult` API to `modal.helpers.ts` and use it from the pin helper.
  - Changes: R09 modal helper plus pin helper.
  - Blast radius: `modal.helpers.ts` (R09-owned, archived row).
  - Pros: a reusable promise-returning modal API for later rows.
  - Cons: edits an archived row's module for one caller; more surface than needed.
  - Risk: medium.
