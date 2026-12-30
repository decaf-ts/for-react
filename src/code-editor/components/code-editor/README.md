# DecafCodeEditor (`ngx-decaf-code-editor`)

This guide covers the public contract and behavior of the code editor. The
component is a React 19 function component registered through
`registerCodeEditorComponents()` and exposes its imperative API through the React
19 `ref` prop.

## What it is

`DecafCodeEditor` edits code or compact formula expressions with CodeMirror 6. It
lazy-loads the optional CodeMirror packages after the first render and keeps the
CodeMirror view inside a single `.dcf-code-editor-host` mount element. If a
package cannot load, the component renders an accessible native textarea
fallback.

The editor treats content as text. It does not execute or persist the document.
The code-mode linter parses JavaScript syntax to report errors; it does not run
the supplied program.

## Consumer API

```tsx
import React, { useState } from "react";
import { DecafCodeEditor } from "@decaf-ts/for-react/code-editor";

export function Editor() {
  const [source, setSource] = useState("return value * 2;");
  return (
    <DecafCodeEditor
      code={source}
      onCodeChange={setSource}
      mode="code"
      placeholder="return value * 2;"
      ariaLabel="Transform expression"
      className="mt-4"
      enableDarkMode
    />
  );
}
```

| Member | Contract |
| --- | --- |
| `code` | Controlled `string` document; defaults to `""`. |
| `onCodeChange` | Callback receiving the full document after each edit. |
| `mode` | `"code"` or `"formula"`; defaults to `"code"`. |
| `placeholder` | Placeholder shown in the native textarea fallback. |
| `ariaLabel` | Accessible name; an empty value uses the translated catalog label. |
| `className` | Caller classes appended to the editor host theme classes. |
| `height` | CSS height of the editor in code mode, inline on the host; empty uses `--code-editor-height`, then `160px`. |
| `minHeight` | CSS minimum height in code mode; empty uses `--code-editor-min-height`, then `160px`. |
| `uid` | Stable per-instance identifier; defaults to a generated React id. |
| `locale` | Locale contract member; content remains plain text. |
| `refreshing` | Refresh contract member. |
| `enableDarkMode` | Gates the host `dcf-palette-dark` class toggle only; the CodeMirror surface is always One Dark. |
| `handlers` / `events` | Contract registries accepted for rendering-engine parity. |
| `theme` | Consumer override merged one level deep over `codeEditorTheme`. |
| `node` | Engine node handle; document edits emit `codeChange` through it. |
| `ref` | React 19 ref exposing `{ view, state, editor, focus() }`. |

Import the component from `@decaf-ts/for-react/code-editor`. The entry also
exports `codeEditorTheme`, `codeEditorSyntaxTokens`, `ICodeEditorTheme`,
`ICodeEditorSyntaxTokens`, `CodeEditorMode`, `DecafCodeEditorProps`,
`DecafCodeEditorHandle` and `registerCodeEditorComponents`.

## Behavior contracts

- Code mode adds line numbers, folding, a lint gutter and JavaScript syntax
  diagnostics. Empty and whitespace-only documents have no diagnostic.
- Formula mode omits the code gutter and diagnostics, and uses the compact host
  slot. A mode change reconfigures the existing editor view through its mode
  compartment. The fallback textarea auto-grows only in formula mode.
- User edits call `onCodeChange(fullDocument)` and emit `codeChange` through
  `node.emit` with the whole document. Parent changes replace the document only
  when its value differs.
- Feeding an emitted value back through `code` is skipped when it already matches
  the editor document, so an echo does not dispatch and reset the cursor.
- The theme lives in a `Compartment` and applies One Dark unconditionally, in
  both app palettes and with `enableDarkMode` false: the dark editor surface on a
  light page is the intended look. Palette changes keep the same view and only
  toggle the host class.
- The fallback is a native textarea. It uses eight rows in code mode and one
  content-sized row in formula mode, and its input updates the same callback and
  node emit paths. While loading, or when a CodeMirror module fails to load, it
  stays inside the reference fallback contract.
- Teardown destroys the view only when it was created, so unmounting before the
  async load settles is safe and a late load result is ignored.

## Styling and accessibility

`theme.ts` owns the `host`, `hostSized`, `hostFormula`, `fallback` and
`fallbackFormula` Tailwind slots, plus `codeEditorSyntaxTokens`: the three One
Dark syntax families (`violet`, `coral`, `stone`) recoloured to the palette
classes `text-primary-300`, `text-error-300` and `text-gray-400` and applied
through the CodeMirror `TagStyle.class` field. `theme.ts` imports only types.

The reference stylesheet rules are installed through CodeMirror
`EditorView.theme()` on the mounted view: `.cm-editor` takes `height: 100%`, the
monospace stack and `var(--text-sm)`; `.cm-editor.cm-focused` replaces
CodeMirror's base dotted outline with `outline: 2px solid transparent` and
`outline-offset: -2px`; formula mode sets the compact minimum height and the
nowrap horizontal scroller.

Focus uses the shared text-field pattern with one indicator: the host wrapper
draws `focus-within:border-primary-500`, `focus-within:ring-3`,
`focus-within:ring-primary-500/20` and `dark:focus-within:border-primary-300`,
and the fallback textarea draws `focus:outline-hidden`, `focus:ring-3`,
`focus:border-primary-500`, `focus:ring-primary-500/20` and
`dark:focus:border-primary-300`.

Both the CodeMirror content element and the fallback textarea receive `ariaLabel`
when supplied; otherwise they use `component.code_editor.aria_label`, defined in
the English and Portuguese catalogs. The CodeMirror name updates when the active
language changes.

## Gotchas (do not regress)

1. Keep every CodeMirror package behind the dynamic imports in `loadCodeMirror`;
   a static package import pulls it into the entry import path.
2. Skip document synchronization when the `code` prop already matches the editor
   document; dispatching an echo resets the user's cursor.
3. Keep line numbers, folding and lint extensions in code mode only.
4. Keep One Dark unconditional in the theme compartment and `enableDarkMode`
   limited to the host `dcf-palette-dark` class.
5. Keep the fallback native and named, with mode-based rows, formula-only
   content sizing and the same callback and node emit paths as CodeMirror.
6. Keep the syntax palette in `codeEditorSyntaxTokens`, keyed by the package's
   exported `color.violet`/`color.coral`/`color.stone`; no hex value belongs in
   this component's sources.
7. Keep `height`/`minHeight` limited to code mode; formula mode ignores them.

## Testing

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/code-editor.spec.tsx
```

The adjacent `tests/unit/components/code-editor.spec.tsx` covers the entry
surface, registration, mount and seed behavior, mode extensions, document
synchronization and echo suppression, syntax diagnostics, fallback behavior,
teardown, accessible names, palette reconfiguration, rendered syntax-token
classes and every theme slot through the DOM.
