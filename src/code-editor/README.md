# `@decaf-ts/for-react/code-editor`

Code and formula editing surface backed by the CodeMirror 6 family, exposed as
the `./code-editor` subpath export of `@decaf-ts/for-react`. CodeMirror is loaded
lazily from this entry point, so the root bundle does not include it. When the
optional CodeMirror packages cannot load, `DecafCodeEditor` renders a native
textarea fallback.

## Install

```bash
npm install @decaf-ts/for-react \
  @codemirror/state@^6.7.6 @codemirror/view@^6.43.14 \
  @codemirror/commands@^6.11.1 @codemirror/language@^6.13.1 \
  @codemirror/autocomplete@^6.20.3 @codemirror/lint@^6.9.7 \
  @codemirror/lang-javascript@^6.2.5 @codemirror/theme-one-dark@^6.1.3
```

Every CodeMirror package is an optional peer dependency of the library. Install
them only in applications that import `/code-editor`.

### Compatibility

| Package | Tested range |
| --- | --- |
| `react` / `react-dom` | `>=19` |
| CodeMirror packages | versions listed above |

## Controlled-view contract

The editor never persists code and never runs it. `code` is the controlled
document; the component mirrors it, and `onCodeChange` and
`node.emit("codeChange", value)` report the full document after each editor or
fallback edit. Feeding that value back through `code` skips the echo update, so
the cursor remains in place.

`mode="code"` enables JavaScript syntax diagnostics, line numbers, folding and
the lint gutter. `mode="formula"` removes code diagnostics and gutters and
renders a compact expression field. The editor surface is statically One Dark in
both app palettes; the syntax colours are the library palette steps
(`text-primary-300`, `text-error-300`, `text-gray-400`) applied through
CodeMirror's token `class`. `enableDarkMode` only gates the host
`dcf-palette-dark` class toggle and never lightens the editor.

## Fallback

If CodeMirror cannot load, the native `textarea.dcf-code-editor-fallback` stays
editable and emits through the same `onCodeChange` and `node.emit("codeChange",
value)` paths. It uses eight rows in code mode and one content-sized row in
formula mode.

## Theme override

Pass `theme` with any subset of the `codeEditorTheme` slots (`host`, `hostSized`,
`hostFormula`, `fallback`, `fallbackFormula`). The component renders classes from
`mergeTheme(codeEditorTheme, theme)`, so each active slot override reaches the
DOM and `theme={undefined}` restores the defaults.

## Usage

```tsx
import React, { useState } from "react";
import { DecafCodeEditor } from "@decaf-ts/for-react/code-editor";

export function ExpressionEditor() {
  const [source, setSource] = useState("return value * 2;");

  return (
    <DecafCodeEditor
      mode="code"
      code={source}
      placeholder="return value * 2;"
      ariaLabel="Transform expression"
      onCodeChange={setSource}
    />
  );
}
```

### API

| Member | Type | Purpose |
| --- | --- | --- |
| `mode` | `'code' \| 'formula'` | Full editor or compact expression field. Defaults to `'code'`. |
| `code` | `string` | Controlled document content. Defaults to `''`. |
| `onCodeChange` | `(value: string) => void` | Called with the full document after each change. |
| `placeholder` | `string` | Placeholder on the native fallback textarea. Defaults to `''`. |
| `ariaLabel` | `string` | Accessible name; empty uses the translated catalog label. |
| `height`, `minHeight` | `string` | Inline CSS sizes in code mode; ignored in formula mode. |
| `className` | `string` | Classes appended to the host theme classes. |
| `enableDarkMode` | `boolean` | Gates the host `dcf-palette-dark` class; the surface stays One Dark. Defaults to `true`. |
| `theme` | `ThemeOverride<ICodeEditorTheme>` | Overrides one level of the theme slots. |
| `ref` | `Ref<DecafCodeEditorHandle>` | Exposes `view`, `state`, `editor` and `focus()`. |

The entry also exports `codeEditorTheme`, `codeEditorSyntaxTokens`,
`ICodeEditorTheme`, `ICodeEditorSyntaxTokens`, `CodeEditorMode`,
`DecafCodeEditorProps`, `DecafCodeEditorHandle` and `registerCodeEditorComponents`.
Importing the entry does not register any component; call
`registerCodeEditorComponents()` during application boot to register
`ngx-decaf-code-editor` as a display component.

## Accessibility and SSR

- The CodeMirror content and native textarea receive the supplied `ariaLabel`,
  or the translated `component.code_editor.aria_label` catalog entry; the name
  updates when the active language changes.
- Keyboard editing, history, folding and completion use CodeMirror keymaps.
- CodeMirror loads only after mount inside an effect. Import-time code does not
  touch `window` or `document`, and server rendering emits the host element.
- The content is never executed or persisted by this component.

## Testing

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/code-editor.spec.tsx tests/unit/components/code-editor-theme-parity.spec.ts
```

## License

The CodeMirror packages are MIT-licensed; they are external optional peers and
are not vendored.
