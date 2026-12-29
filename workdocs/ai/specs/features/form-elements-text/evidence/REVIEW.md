# Review - R10 form-elements-text

- Base commit: `80dcbe743134afb9738a7dc55fd5213ea2625d6f`
- Head under review: `6216546291df67582096aac909c43d9b0f90ec53` (`80dcbe7..6216546`), branch
  `DECAF-895_newForReact`
- Read: `REPORT.md`, `plan.md`, `checks.md`, `evidence/{PLAN,PROPOSALS,baseline-gates,reference-delta}.md`,
  the whole `git diff 80dcbe7..HEAD` (67 files), `git status --porcelain`, every R10 source,
  theme, README, CSS and spec, plus the for-angular reference at `8d9202f1`.

## Verdict

**CHANGES REQUESTED** - one refusing finding (disabled state never reaches the native input).
Every `checks.md` proof, the POLICY gates, the parity spec, the contract spec, the ported CSS and
the Storybook build are green at this head; the finding is a behaviour bug the criteria and the
analog cover but no check proves.

## Refusing findings

### 1. Blocker - `disabled` on `DecafInputField` / `DecafPasswordField` (and a disabled bound control) never disables the native input

- `src/lib/components/form-elements/input-field/DecafInputField.tsx:321-349` renders the native
  `<input>` without `disabled={disabled}`; `disabled` only feeds the class builder and the clear
  button rule.
- `src/lib/components/form-elements/password-field/DecafPasswordField.tsx:254-273` renders the
  native `<input>` without `disabled={disabled}`; only the toggle icon receives
  `disabled={disabled || readonly}` (`:280`).
- The bound control's disabled snapshot is not reflected either:
  `DecafInputField.tsx:321-349`, `DecafPasswordField.tsx:254-273` and
  `DecafTextArea.tsx:208-237` never read `control.disabled` / the hook snapshot `disabled`.

Proof at this head (`evidence/review-head-probe-disabled.md`):

```
PROBE_DISABLED {"inputField":false,"passwordField":false,"textArea":true,"range":true,"pin":true,"checkbox":true,"radio":true,"inputFieldWithControl":false}
PROBE_CONTROL_DISABLED {"inputFieldDisabledControl":false,"passwordFieldDisabledControl":false,"textAreaDisabledControl":false}
```

Failure scenario: `<DecafInputField name="email" disabled />` or
`<DecafPasswordField name="password" disabled />` renders an enabled native input. The user can
focus it, type, and `handleInput`/`handleChange` write the value, the control and emit
`inputEvent`/`changeEvent` - a field the application marked disabled accepts edits (and the
password field shows the editable password input next to a disabled eye-toggle). Same for a
bound `RgxFormControl` put in the disabled state on `DecafInputField`, `DecafPasswordField` and
`DecafTextArea`.

Why the criteria / analog expect otherwise:
- `form-field-props.ts:71-72` documents `disabled?: boolean` as "Disables the control".
- `plan.md` door 1 lists `disabled?` (false) in the shared vocabulary and door 5/6 phrase the
  components as rendering native controls with the for-angular inputs.
- for-angular achieves it through `[formControl]` + the internal fallback control:
  `input-field.component.ts` effect (`if (this.disabled()) this.internalControl.disable()`) and
  `input-field.component.spec.ts:155-164` asserts `input.disabled === true` for the no-form
  branch; `password-field.component.ts:52` extends the input field, so the password field
  behaves the same. React has no `[formControl]` directive, so the Angular mechanism does not
  carry over by itself.
- Every other R10 component already forwards `disabled` to its native control (`DecafTextArea`,
  `DecafRange`, `DecafPin`, `DecafCheckbox`, `DecafRadio` all probe `true`).

Suggested fix (implementer's choice): forward `disabled={disabled}` on the native `<input>` of
`DecafInputField` and `DecafPasswordField` (and combine with the bound control's disabled state),
and reflect the bound control's disabled state on `DecafTextArea`/`DecafRange` as well; add the
proof to C9/C12 (a native `disabled` assertion for each component and for a disabled control).

## Notes (non-refusing)

1. `checks.md` Coverage rows overstate the C32 sweep: the row claims
   `checkbox label placements (5): start C32 · end C32 · floating C32 · stacked C32 · fixed C32`,
   `checkbox alignments (3): start C32 · center C32 · end C32` and
   `checkbox justifications (3): start C32 · end C32 · space-between C32`, but
   `tests/unit/components/checkbox.spec.tsx` ("applies justify alignment label placement and
   color classes", `:129-164`) never passes `labelPlacement="floating"`, never asserts the
   `center` alignment or the `space-between` / `start` justification classes. C32 would still
   pass if those branches broke. The radio spec likewise skips the `start` alignment assertion
   (center/end are asserted). With the disabled finding fixed, extend those sweeps.
2. `plan.md` Complexity says "50 checks"; `checks.md` defines C1-C47 and `REPORT.md` says 47.
   Documentation-only inconsistency.
3. `code-reviewer` scripts: `review_report_generator.py` prints `BLOCK 0/100` from two
   `sql_concatenation` regex hits on `src/assets/core.css` and `plan.md` (CSS text / prose) and
   `csharp_*` rules firing on TypeScript; `code_quality_checker.py` gives grade A (90.2) with
   structural smells only. No real critical issue.
4. Sensitive data: none in the diff or the flow folder files. `Secret123!` and `you@example.com`
   are test/story fixtures; `127.0.0.1:6006` in `REPORT.md` is the local Storybook preview.
   `workdocs/ai/project/secret-allowlist.md` does not exist and no entry is needed.
5. Test/overfit pass: specs are behaviour-oriented (real renders, no mocks of the components,
   class assertions read theme constants). Minor hard-coded assertions: checkbox/radio SVG path
   literals and the radio spec's literal `text-[length:calc(.../3)]` class instead of the
   `radioTheme` slot. No deletion-only or tautological tests found.
6. `README.md` files, doc comments and the story visual-check record are current; no doc fix was
   needed (`DOC FIXED: none`).
7. Reference tree note: `../for-angular` worktree HEAD is `5ee7ab46`, but every R10 reference path
   is byte-identical to `8d9202f1` in both HEAD and the worktree, so the parity spec's disk read is
   against the pinned reference (see `evidence/review-head-gates.md`).

## Flagged decisions verdict

Planner (`REPORT.md` `## Decision`):

1. `presentModalPin` default returns the presented `IDecafModal` adapter vs an unpresented modal
   - **holds**. `presentModal` mounts and presents; the adapter still exposes `present`/`cancel`/
   `confirm` and `onWillDismiss`; door 10 and the assumption row fix the contract and
   `pin-modal.spec.tsx` proves both branches.
2. `error`/`success` props default to `undefined` (hook-derived) vs Angular `false` - **holds**.
   An explicit `false` must clear a control-derived error; `effectiveError`/`effectiveSuccess`
   and the input/range specs prove both directions (C2, C12).
3. R10 field components accept `onListenEvent` and forward `{ name, component, ...detail }` vs
   relying on a renderer sink - **holds**. The R09 modal bridge supplies the callback now and R12
   owns the renderer; C29/C44 prove the event names and payloads (`codeCompleteEvent` carries
   `data`, `codeChangeEvent` does not).
4. `DecafPin` exposes `DecafPinHandle { reset, focusOnField }` via React 19 `ref`;
   `DecafCheckbox` keeps `toggleChecked`/`setChecked` internal - **holds**. Only pin callers need
   imperative methods; C28 proves the handle and the throw message; the checkbox state is driven
   by props and clicks as the reference test helpers expect.

Implementer S1-S3:

5. `DecafRange` omitted `value` defaults to `0`, explicit `value={undefined}` / `null` control is
   absent and paints the midpoint - **holds**. Matches door 8 and AC22; the Angular model input
   `value()` is also `undefined` when the parent passes `undefined`, so the behaviour matches
   both the criteria and the analog.
6. `DecafRange` writes the resolved bound control (including the group control) and marks it
   dirty vs only the forwarded `formControl` - **holds**. React has no `[formControlName]` to
   update the group control (the reference component itself documents this as BUG-25-12-2026-01
   for the input field); `range.spec.tsx` proves the forwarded-control path and the
   read-only control follow.

Implementer S4-S6:

7. `DecafLabel` optional `id` prop vs an id-carrying wrapper - **holds**. `aria-labelledby` needs
   a real element id; the label element is the analog's host, and the checkbox/radio group specs
   prove the association.
8. `DecafRadio` label `onClick` clear for `allowEmptySelection` vs relying on the native `change`
   - **holds**. Browsers do not fire `change` for an already-selected radio; AC41 requires the
   clear; the browser check recorded in `REPORT.md` verified the label path.
9. `DecafInputField` `handleClear` writes `inputRef.current.value = ""` vs effect-only - **holds**.
   AC13 requires the clear button to clear the visible field; the single-writer rule ("Must
   never" table) is about typed text while the user types, which the clear-button path does not
   touch.
10. `src/assets/core.css` refreshed by `npm run build:prod` in the S6 commit - **holds**. Generated
    file tracked by precedent; the diff is the regenerated minified bundle (new utilities from
    the R10 stories/components) and re-running `npm run build:prod` at this head reproduces it
    byte for byte (working tree clean).

`DECISION FLAGGED FOR REVIEW: reviewer token line written only in evidence/REVIEW.md (## Tokens) vs also editing REPORT.md's ## Tokens section — the task's hard limit confines writes to evidence/ and the page prompt asks for the `## Tokens` line in REVIEW.md; the common rule's REPORT.md edit was not applied to respect the write scope.`

`DECISION FLAGGED FOR REVIEW: the disabled finding refuses even though checks.md C9/C12 only assert the disabled classes — the prop contract ("Disables the control"), the analog's proven `input.disabled === true` behaviour (input-field.component.spec.ts:155-164) and the probe make it a bug a user would hit, which the refusal rule accepts with a run proof.`

## Code index

`not used: no .codegraph/ or graphify-out/ directory exists in this checkout (the prompt's Code map confirms it); callers were traced by reading the hooks (useRgxField, useRgxSelectorField), modal.helpers.ts, register-defaults.ts, components/index.ts and public-apis.ts directly.`

## Commands run (summary)

Proofs and gates are recorded in `evidence/review-head-proofs.md` and
`evidence/review-head-gates.md`. Exit 0 for: all 14 `Run ...` proof groups, `npm run lint`,
`npx tsc --noEmit -p tsconfig.json`, `npm run test:all` (257 suites / 3455 tests),
`npm run build:prod && npm run test:lib`, `npm run test:circular`,
`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`,
`npm run build-storybook`; `lib/styles.css` carries `.dcf-range-input` (9), `.radio-dot` (3),
`.dcf-error-message` (2). The two throwaway probes ran under Jest and were deleted (evidence in
`evidence/review-head-probe-disabled.md`).

## Tokens

- reviewer: not available
