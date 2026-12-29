# DecafPin

One-digit-per-box PIN/OTP form element rendering the for-angular `ngx-decaf-pin` contract as
native inputs bound to the R3 form hook, with a React 19 `ref` handle and the `presentModalPin`
modal helper.

## What it is

A configurable PIN control with `length` single-character boxes, optional masking
(`isCodeHidden`), digit-only input (`onlyNumbers`), a two-step confirm flow (`mustConfirmCode`),
paste spreading, Backspace/Delete/Android keyCode 229 keyboard handling, keyboard navigation,
reactive form control integration, per-box accessible labels and a masked read-only branch.

## Consumer API

```tsx
<DecafPin
  name="pin"
  label="PIN"
  length={4}                          // box count; default 4
  type="tel"                          // tel | number | text | password; default tel
  inputMode="numeric"                 // inputmode attribute; default numeric
  onlyNumbers                         // digits only; default true
  isCodeHidden                        // masks filled boxes; default true
  mustConfirmCode                     // two-step entry/confirm flow
  resetOnMismatch                     // clear the confirm entry on mismatch; default false
  introText="component.pin.intro"     // entry title key; default component.pin.intro
  confirmText="component.pin.confirm" // confirm title key
  reasonText="Enter the code"         // translation key, optional
  reasonPosition="above"              // above | below; default above
  showIcon                            // optional lock icon
  fill="outline"                      // outline | solid; default outline
  code="1234"                         // initial or controlled value (wins over value/control)
  value={pin}                         // model value
  initialFocusField={0}               // box focused on mount; default 0
  isPrevFocusableAfterClearing        // default true
  isFocusingOnLastByClickIfFilled     // default false
  required disabled readonly
  autocapitalize="off"
  hint="Some hint"
  onInput={(detail) => preview(detail.value)}
  onChange={(detail) => save(detail.value)}
  onCodeChange={(code) => track(code)}
  onCodeComplete={(event) => save(event.code)}
  onBlur={(event) => blur(event)}
  onFocus={(event) => focus(event)}
  onListenEvent={(event) => modalBridge(event)}
/>
```

Modal helper (`pin-modal.ts`) — `presentModalPin(props?, awaitDismiss?)`:

```ts
// Default (awaitDismiss=false): returns the presented IDecafModal adapter
const modal = await presentModalPin({ length: 4, mustConfirmCode: true });
await modal?.cancel();

// awaitDismiss=true: resolves the confirmed code, or undefined on cancel
const code = await presentModalPin({ length: 4, mustConfirmCode: true }, true);
```

## Behavior contracts

- **Required announcement**: `required` renders `aria-required="true"` on every box input; no
  native `required` attribute is emitted.
- **Control resolver**: the resolved control is the forwarded `formControl`, else the group
  control at `path || name`, else an internal fallback control kept in sync and disabled with the
  prop. User changes write the code and mark the control dirty on every keystroke.
- **Input rules**: `onlyNumbers` restricts input to digits; otherwise lowercase alphanumerics are
  accepted. `isCodeHidden` masks filled boxes through the theme class
  (`code-hidden [-webkit-text-security:disc]`), including `type="password"` boxes. Multi-character
  input spreads forward from the focused box and advances focus; paste fills forward keeping
  allowed characters only and blurs; Backspace clears and moves back per
  `isPrevFocusableAfterClearing`; Delete clears in place; clicking a filled pin focuses the last
  box when `isFocusingOnLastByClickIfFilled` is true.
- **Confirm flow**: `mustConfirmCode` stores the first complete code, clears the boxes and enters
  the confirm stage. A matching second entry emits `onCodeComplete` with `{ code, data: code }`;
  a mismatch keeps the stage open, sets the inline mismatch alert and error box styling and
  clears the boxes only when `resetOnMismatch` is true. A partial code never completes.
- **External changes**: a `code` prop wins over `value` and the control; every external source is
  normalized (trim, allowed characters, slice to length) into the boxes and resets the stage.
- **Ref handle**: `DecafPinHandle { reset(isChangesEmitting?), focusOnField(index) }` through the
  React 19 `ref` prop. `focusOnField` ignores negative indexes and throws
  `The index of the focusing input box should be less than the codeLength.` for an out-of-range
  index.
- **onListenEvent**: each output forwards `{ name, component: "DecafPin", ...detail }` so a modal
  child confirms through `codeCompleteEvent` (`{ code, data: code }`) while `codeChangeEvent`
  carries no `data`.
- **Read-only branch**: READ/DELETE operations or `readonly` render the label plus the masked
  value (`•` repeated by length) or plain digits when `isCodeHidden` is false, or `-` when empty.
- **Per-box labels** use the translated `component.pin.digit` key (`Digit {0} of {1}`).

## Gotchas (do not regress)

1. Read-only rendering must stay masked while `isCodeHidden` is true.
2. Partial codes never emit `codeCompleteEvent`; `codeCompleteEvent` keeps `data` equal to the
   code for the modal confirm contract and `codeChangeEvent` must stay data-less.
3. Keep the confirm mismatch inline in both `resetOnMismatch` modes.

## Testing

Specs: `tests/unit/components/pin.spec.tsx` and `tests/unit/components/pin-modal.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/pin.spec.tsx tests/unit/components/pin-modal.spec.tsx
```

Stories: `src/lib/components/form-elements/pin/DecafPin.stories.tsx`.

## Theme override (`theme` prop)

`theme` accepts a partial of `IPinTheme`, merged one level deep over `pinTheme` by `mergeTheme`;
setting `theme` to `undefined` restores the defaults.
