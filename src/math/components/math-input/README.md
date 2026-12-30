# DecafMathInput (`ngx-decaf-math-input`)

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

LaTeX formula input backed by [MathLive](https://mathlive.io). Wraps the `<math-field>`
custom element, loaded after the first render through a dynamic `import('mathlive')`.
`mathlive` is an optional peer dependency. If the import fails, the field stays inert and the
component does not throw. It composes the shared form-field boundary (`useRgxField`,
`useRgxBase`, `DecafLabel`, `DecafFieldError`, `resolveDescribedBy`, `mergeTheme`) and is
registered for dynamic rendering by `registerMathComponents()`.

The entry stylesheet `@decaf-ts/for-react/math/styles.css` loads MathLive's font stylesheet,
enables static fonts and styles the `math-field` shadow parts and the body-level virtual
keyboard close button. See the [math entry README](../../README.md).

## Consumer API

```tsx
<DecafMathInput
  name="formula"
  label="Formula"
  value={latex}                     // controlled LaTeX model, string in normal use
  onValueChange={setLatex}          // value writes
  placeholder="Type a formula"      // translation key; literal when translatable is false
  translatable
  required
  disabled={false}
  readonly={false}
  hint="Enter a formula"
  helperText="Optional help text"
  size="large"                      // small | default | large; defaults to large
  error={false}
  success={false}
  onInput={({ value, event }) => undefined}
  onChange={({ value, event }) => undefined}
  onBlur={(event) => undefined}
  onFocus={(event) => undefined}
  onListenEvent={(detail) => undefined}
/>
```

- `value` is controlled and typed `unknown`; its value is a LaTeX string in normal use.
  A non-string value normalizes to `""`. Input edits write the bound control (when present),
  call `onValueChange`, and emit `{ value, event }` through `onInput`/`onChange` and
  `node.emit("inputEvent"|"changeEvent", detail)`.
- `size` defaults to `'large'`. The math theme owns the `size` slot: each size sets a
  math-specific `min-height` floor derived from `--dcf-control-height` (`small` =
  `calc(var(--dcf-control-height) - 0.25rem)`, `default` =
  `calc(var(--dcf-control-height) + 0.25rem)`, `large` =
  `calc(var(--dcf-control-height) + 0.75rem)`), and the field grows with MathLive's content
  instead of using the input field's fixed `h-*` heights.
- The field class combines the input-field theme's size floor and base utilities with the
  math theme's `field` slot (`block`), the caller `className`, the disabled/error/default
  state palette and the dark palette class while `enableDarkMode` is true. Focus is the single
  text-field indicator (`focus:outline-hidden`, `focus:ring-3`, `focus:ring-primary-500/20`,
  `focus:border-primary-500`, dark `dark:focus:border-primary-300`); the math stylesheet adds
  no outline or box-shadow.
- `disabled`, `readonly`, `operation="read"` and `operation="delete"` set MathLive's
  `readOnly` property while keeping the `<math-field>` editable-control markup.
- The label renders through `DecafLabel` (`for={inputId}`, `required`); without a label the
  `<math-field>` gets the translated `aria-label` `component.math_input.field`. The hint and
  `DecafFieldError` render in the group wrapper with unique instance ids linked by
  `aria-describedby` in caller, error, helper order; inside a `crud-field` host the wrapper
  draws the error so the field does not duplicate it.

### Math sizing custom properties

Every value below is read as `var(--dcf-math-*, <default>)` on the host, so a consumer overrides
it on the math field or any ancestor. The defaults follow the global tokens
(`--dcf-control-height`, `--dcf-font-size`, `--text-*`), which the library updates for narrow /
touch viewports.

| Custom property | Default | Effect |
| --- | --- | --- |
| `--dcf-math-font-size-small` | `var(--text-sm)` | Formula font size for `size="small"`. |
| `--dcf-math-font-size-default` | `var(--text-base)` | Formula font size for `size="default"`. |
| `--dcf-math-font-size-large` | `calc(var(--text-lg) + 0.125rem)` | Formula font size for `size="large"`. |
| `--dcf-math-padding-block` | `calc(var(--dcf-control-height) * 0.125)` | Vertical padding between the border and MathLive's content. |
| `--dcf-math-padding-inline` | `calc(var(--dcf-font-size) + 0.125rem)` | Horizontal padding of the math field. |
| `--dcf-math-toggle-size` | `max(1.5rem, calc(formula font size * 1.75))` | Square size of the keyboard and menu toggles. |
| `--dcf-math-toggle-gap` | `calc(var(--dcf-font-size) * 0.125)` | Gap after each toggle against the field edge. |

```tsx
<DecafMathInput
  style={{ "--dcf-math-font-size-default": "1.125rem", "--dcf-math-padding-block": "0.5rem" }}
/>
```

### Behavior contracts

- The initial value is pushed through MathLive commands (`selectAll` then `['insert', next]` or
  `deleteAll`) even when the custom element already holds the same string, so its rendered
  formula cannot remain blank. Later external `value` writes are pushed only when they differ
  (zero writes on a repeated equal value); a field without `executeCommand` falls back to
  `field.value = next`.
- `placeholder` (translated when `translatable` is true), `readOnly` and
  `mathVirtualKeyboardPolicy='manual'` are synchronized imperatively after MathLive loads and
  when the props or the active language change.
- The MathLive virtual keyboard shows a native close button in its top-right toolbar slot. The
  button carries the translated accessible label and tooltip from
  `component.math_input.keyboard_close` (English and Portuguese library catalogs),
  `aria-keyshortcuts="Escape"` and a 32px target; its styles live in `math-keyboard.css`
  because MathLive appends the keyboard panel to `document.body`. The button is a `body`
  sibling of `.ML__keyboard`, positioned over the keyboard toolbar from MathLive's
  `boundingRect` (updated on show and `geometrychange`); placing it inside `.ML__keyboard`
  would trap focus back to the math field. Clicking it or pressing Escape while the keyboard
  is visible hides the keyboard and returns focus to the math field that opened it; unmount
  hides the global keyboard and detaches the listeners, and a React Router location change
  hides it without unmounting, so it never stays open after leaving the page.
- `math-input.css` styles MathLive through CSS custom properties (caret, selection,
  placeholder, formula font size, padding, UI menu font size and line height) and the
  `container`, `content`, `menu-toggle` and `virtual-keyboard-toggle` parts. MathLive exposes
  no input for swapping the toggle icons. The keyboard and menu toggles are positioned
  absolutely in `::part(container)` at `top: 50%; transform: translateY(-50%)` (the container
  reserves their width plus gaps on the right) so they stay vertically centered for one-line
  and tall formulas at every size.
- Every colour in the stylesheets reads a library palette token with no hex fallback:
  `--dcf-color-primary`, `--dcf-color-primary-shade`, `--dcf-color-gray-5`,
  `--dcf-color-gray-4` and `--dcf-color-contrast-white`. The focus border and glow come from
  the inherited input-field utilities.

## Gotchas (do not regress)

1. **Do not type the field against `import('mathlive')` types** — the structural
   `IMathfieldElementLike` interface keeps MathLive types out of the public API.
2. The dynamic import failure is swallowed on purpose; do not "fix" the empty catch.
3. Attribute sync is imperative on the custom element. Keep placeholder, read-only and keyboard
   policy synchronization in the attribute effect.
4. The placeholder is resolved imperatively: the effect translates the key when `translatable`
   is on and re-runs when the active language changes.
5. Never reintroduce a hex or `rgb(`/`rgba(`/`hsl(`/`hsla(` value in `math-input.css` or
   `math-keyboard.css`; read palette tokens instead.
6. Keep the math sizing in the `--dcf-math-*` custom properties with defaults derived from the
   global tokens; do not restore MathLive's 39px container min-height or 60px coarse toggle
   minimum, and keep the `::part(container)` and toggle part rules.
7. Keep the toggle vertical centering and the reserved right padding in sync.
8. Keep the virtual keyboard close button and dismissal wiring: `virtual-keyboard.ts` injects
   the button after each open as a `body` sibling, the component pins
   `mathVirtualKeyboardPolicy='manual'`, and the Escape listener, unmount hide and route-change
   hide stay in place.

## Testing

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/math-input.spec.tsx
```

Spec: `tests/unit/components/math-input.spec.tsx` — folder/theme/story/registration coverage,
rendered attributes and theme override, dark palette, event callbacks, forced initial value
sync and no-op writes, translation/language sync, lazy load and inert fallback, read-only/error
states, virtual-keyboard helper guards, close button and focus return, Escape dismissal,
unmount teardown and route-change close, and the stylesheet contract.
