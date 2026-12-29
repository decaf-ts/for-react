# DecafPasswordField

Standalone password form element rendering the for-angular `ngx-decaf-password-field`
contract as a native password input with a show/hide visibility toggle.

## What it is

Extends the input-field contract with a masked native input, the eye/eye-off toggle overlay,
the masked read-only branch and no clear button. It merges the input field theme and password
field theme one level deep and accepts the input field props minus the clear-button effect.

## Consumer API

```tsx
<DecafPasswordField
  name="password"
  label="Password"
  required
  placeholder="Your password"
  size="small"                     // inherits InputFieldSize: small | default | large
  showToggle                       // show/hide button; default true
  autocomplete="current-password"  // override e.g. "new-password"
  clearInput={false}               // accepted; password fields render no clear button
  readonly={false}
  hint="Minimum 8 characters"
  operation={operation}            // "read" / "delete" or readonly -> masked text view
  onInput={(detail) => preview(detail.value)}
  onChange={(detail) => save(detail.value)}
  onBlur={(event) => blur(event)}
  onFocus={(event) => focus(event)}
/>
```

- Visibility: the eye/eye-off toggle flips the input `type` between `password` and `text` while
  enabled and editable; it renders disabled while `disabled || readonly` and exposes the
  translated `common.show_password` / `common.hide_password` aria label.
- READ/DELETE operations and `readonly` render the label and the masked value (`••••••••`) or
  `-` when empty, never the plain password.
- No clear button renders even with `clearInput` and a value; `showToggle={false}` removes the
  toggle entirely.
- Required announcement uses `aria-required="true"`; the native `required` attribute is never
  emitted.
- `disabled` or a disabled bound control (`control.disabled`) sets the native `disabled`
  attribute, disables the toggle and ignores input/change events. A bound control stays
  caller-owned and is never mutated.
- `error`/`success` overrides apply over the control-derived state, the standalone error
  renders only while `error && !inCrudField`, the hint keeps rendering independently and
  `aria-describedby` follows the shared caller-error-helper order.
- Element classes use the size slot, base utilities, caller `className`, one state entry
  (disabled, error or default) and the dark palette class.

## Gotchas (do not regress)

1. Read-only rendering must stay masked; showing the stored password is a security regression.
2. The actions overlay lives inside `inputWrap` so the icon never drops when an error/hint line
   renders below the input.
3. Never render a clear button from this component; `clearInput` is inherited and ignored.
4. `readonly` and `autocomplete` deliberately override the input field defaults.

## Testing

Spec: `tests/unit/components/password-field.spec.tsx` — default masked input, toggle behavior
and labels, disabled/readonly handling, no clear button, readonly masking, hint/error and
described-by ids, value and event updates, theme override and dark class.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/password-field.spec.tsx
```

Stories: `src/lib/components/form-elements/password-field/DecafPasswordField.stories.tsx`
(imports `../error-message/error-message.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `IInputFieldTheme & IPasswordFieldTheme`, merged one level deep
over the combined themes by `mergeTheme`; setting `theme` to `undefined` restores the defaults.

```tsx
<DecafPasswordField theme={{ inputWrap: "custom-class" }} />
```
