# DecafTextArea

Standalone multi-line text area form element rendering the for-angular `ngx-decaf-text-area`
contract as a native `<textarea>` bound to the R3 form hook.

## What it is

Multi-line text input with `rows`/`cols` sizing, translated label and hint, the shared
`DecafFieldError`, the read-only branch (keeping line breaks via `whitespace-pre-wrap`) and the
standard input outputs. The `autoGrow` prop is declared for input parity but has no template
effect, matching the for-angular reference.

## Consumer API

```tsx
<DecafTextArea
  name="bio"
  label="Bio"
  required
  rows={4}                        // default 3
  cols={10}                       // optional
  autoGrow={true}                 // declared only; no template effect
  placeholder="Enter description" // translated
  maxlength={200}
  minlength={10}
  spellcheck={false}
  inputmode="text"
  autocomplete="off"
  autofocus                       // focuses the textarea in an effect
  hint="errors.maxChars"          // or helperText; translated
  value={description}
  disabled={false}
  readonly={false}
  onValueChange={(next) => setDescription(next)}
  onInput={(detail) => preview(detail.value)}
  onChange={(detail) => save(detail.value)}
  onBlur={(event) => blur(event)}
  onFocus={(event) => focus(event)}
/>
```

- The textarea uses the hook `elementClass` (shared base plus disabled/error/success/default
  state classes) plus the dark palette class.
- No clear button renders even with `clearInput` and a value.
- The read-only branch (READ/DELETE operations or `readonly`) shows the value with
  `whitespace-pre-wrap` or `-` when empty.
- Required announcement uses `aria-required="true"`; the native `required` attribute is never
  emitted.
- `disabled` or a disabled bound control (`control.disabled`) sets the native `disabled`
  attribute and ignores input/change events; the bound control stays caller-owned and is never
  mutated.
- The error (only while `error && !inCrudField`) and the hint are independent blocks;
  `aria-describedby` follows the shared caller-error-helper order.

## Gotchas (do not regress)

1. `autoGrow` changes no rendered attributes; it is declared only for reference parity.
2. The read-only branch keeps `whitespace-pre-wrap` so user line breaks survive.
3. `autofocus` focuses the textarea through an effect; no clear button exists on text areas.

## Testing

Spec: `tests/unit/components/text-area.spec.tsx` — editable/read-only branches, mapped
attributes, `autoGrow` declaration, autofocus effect, state classes with dark class,
input/change/blur/focus events, error/hint and described-by ids, theme override.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/text-area.spec.tsx
```

Stories: `src/lib/components/form-elements/text-area/DecafTextArea.stories.tsx` (imports
`../error-message/error-message.css`).

## Theme override (`theme` prop)

`theme` accepts a partial of `ITextAreaTheme`, merged one level deep over `textAreaTheme` by
`mergeTheme`; setting `theme` to `undefined` restores the defaults.

```tsx
<DecafTextArea theme={{ readonlyGroup: "custom-class" }} />
```
