# `@decaf-ts/for-react/math`

LaTeX input surface wrapping the MathLive `<math-field>` custom element, exposed as the
`./math` subpath export of `@decaf-ts/for-react`. MathLive is loaded lazily from this entry
point, so the root bundle never imports it.

## Install

```bash
npm install @decaf-ts/for-react mathlive@^0.111.1
```

`mathlive` is an **optional peer dependency** of `@decaf-ts/for-react`. Install it only in
applications that import `/math`. If the dynamic import fails (for example in a non-browser
environment), the field stays inert instead of throwing.

Import the entry stylesheet once in the application (or the Storybook preview):

```tsx
import "@decaf-ts/for-react/math/styles.css";
```

The stylesheet imports `mathlive/fonts.css`, enables MathLive static fonts and styles the
`math-field` shadow parts, the `--dcf-math-*` custom properties and the body-level virtual
keyboard close button. Consumers install the optional `mathlive` peer and need no second
stylesheet import.

### Compatibility

| Package | Tested range |
| --- | --- |
| `react` / `react-dom` | `>=19` |
| `mathlive` | `^0.111.1` (optional peer) |
| `@decaf-ts/for-react` | `0.0.x` |

MathLive is MIT-licensed; see the package `LICENSE.txt`.

## Controlled-view contract

`DecafMathInput` is a form control surface with no persistence and no validation policy of its
own.

- `value` is the controlled LaTeX value (`unknown`, a string in normal use). Writing a new
  value updates the field; typing in the field reports the new value through `onValueChange`
  and emits `{ value, event }` through `onInput`/`onChange` (also forwarded through
  `onListenEvent` and `node.emit`). Feed the value back through `value` to keep the component
  controlled.
- Writes are guarded: when the incoming `value` already matches the field content the
  component skips the assignment, so the cursor and selection are not clobbered. The first
  sync after MathLive settles is forced through commands so the rendered formula is never
  blank.
- `disabled`, `readonly`, `operation="read"` and `operation="delete"` render the field
  read-only while keeping the math-field markup.
- The component composes the shared form-field boundary: label (`DecafLabel`), hint and
  standalone field error with accessible described-by ids; inside a `crud-field` host the
  wrapper draws the error so it is not duplicated.

## Usage

```tsx
import { useState } from "react";
import { DecafMathInput } from "@decaf-ts/for-react/math";
import "@decaf-ts/for-react/math/styles.css";

export function FormulaField() {
  const [latex, setLatex] = useState("\\frac{a}{b}");

  return (
    <DecafMathInput
      name="formula"
      label="Formula"
      value={latex}
      placeholder="\\frac{a}{b}"
      hint="Enter a formula"
      onValueChange={setLatex}
    />
  );
}
```

### API

| Member | Type | Default | Purpose |
| --- | --- | --- | --- |
| `value` | `unknown` | — | Controlled LaTeX content of the field (a string in normal use). |
| `placeholder` | `string` | `""` | Placeholder translation key or literal when empty. |
| `translatable` | `boolean` | `true` | Translates the placeholder key when true. |
| `disabled` | `boolean` | `false` | Disables the field and sets read-only. |
| `readonly` | `boolean` | `false` | Sets read-only. |
| `required` | `boolean` | `false` | Required mark on the label. |
| `label`, `hint`, `helperText` | `string` | — | Label and helper text (translation keys). |
| `size` | `"small" \| "default" \| "large"` | `"large"` | Math field size floor. |
| `theme` | `ThemeOverride<IInputFieldTheme & IMathInputTheme>` | — | One-level theme override. |
| `error`, `success` | `boolean` | — | Explicit state overrides over the bound control. |
| `onValueChange` | `(value: unknown) => void` | — | Reports the new LaTeX value. |
| `onInput` | `({ value, event }) => void` | — | Native `input` detail. |
| `onChange` | `({ value, event }) => void` | — | Native `change` detail. |
| `onBlur`, `onFocus` | `(event: Event) => void` | — | Native focus events. |
| `onListenEvent` | `(detail: unknown) => void` | — | Forwarded output bridge. |
| `className` | `string` | — | Extra classes appended to the math field. |

The public API exports `DecafMathInput`, `DecafMathInputProps`, `mathInputTheme`,
`IMathInputTheme`, `IMathfieldElementLike` and `registerMathComponents`. No MathLive type is
exported or re-exported; the MathLive `<math-field>` interaction is typed through the
structural `IMathfieldElementLike` shape.

### Registration

```tsx
import { registerMathComponents } from "@decaf-ts/for-react/math";

registerMathComponents(); // idempotent; registers ngx-decaf-math-input as a field
```

Registration is explicit (no import side effect). `registerMathComponents()` registers
`ngx-decaf-math-input` as `DecafMathInput` with kind `field`.

### Virtual keyboard

- The MathLive virtual keyboard shows a translated close button (`component.math_input.keyboard_close`)
  as a `document.body` sibling of `.ML__keyboard`, positioned over the keyboard toolbar. Clicking
  it or pressing Escape while the keyboard is visible hides the keyboard and returns focus to
  the `<math-field>` that opened it.
- Unmount hides the visible keyboard and detaches the keyboard and window listeners.
- Inside a React Router context, a location change hides the visible keyboard and removes the
  close button without unmounting the component. Outside a router the component renders
  normally without reading a location.

## Loading and SSR

- MathLive is imported with a dynamic `import('mathlive')` after the component mounts, at most
  once per component lifetime. The promise is released on unmount.
- A failed import is swallowed: the field stays inert and the component never throws. This
  covers server rendering, non-browser runtimes and installs that omitted the optional peer.
- Server rendering emits the empty `<math-field>` host. No import-time code touches `window` or
  `document`, and no MathLive bundle is evaluated during server rendering.
- MathLive's package export map resolves the `node` condition to an import-only SSR bundle, so
  CommonJS hosts resolve the lazy load through the browser/default `require` condition and Node
  falls back to the inert path.

## Accessibility

- The underlying MathLive field provides its own keyboard editing, math semantics and virtual
  keyboard. The component pins `mathVirtualKeyboardPolicy` to `'manual'` so the on-screen
  keyboard never steals focus unexpectedly.
- Without a `label` the field receives the translated `aria-label`
  `component.math_input.field`. With a label, `DecafLabel` links to the field id. The error and
  hint ids are linked by `aria-describedby` in caller, error, helper order, and the field marks
  `aria-invalid="true"` while in error.
- The virtual keyboard close button is a native `<button type="button">` with a translated
  `aria-label` and `title`, `aria-keyshortcuts="Escape"` and a visible focus outline.

## License

MathLive is MIT-licensed. It is an external optional peer and is not vendored.
