# R21 code-editor - implementation plan evidence

Date: 2026-12-30
Base: `d42839210fd30e6b0f590e90489b445699e421cd` with uncommitted R13-R15 work preserved.
Reference: for-angular `80bb2db4` (read-only; no `src/code-editor/` delta from `b618a724`).
Code index: none (`.codegraph/` and `graphify-out/` absent); `First query: no index - use the paths below.`

## Ownership

Component-only files owned by R21:

| Path | Action |
| --- | --- |
| `src/code-editor/components/code-editor/CodeEditor.tsx` | delete (replaced by `DecafCodeEditor.tsx`) |
| `src/code-editor/components/code-editor/DecafCodeEditor.tsx` | create: function component, React 19 ref prop, lazy mount, fallback, compartments, props and node emit |
| `src/code-editor/components/code-editor/code-editor-loader.ts` | create (internal): dynamic `import()` of the eight `@codemirror/*` packages, `loadCodeMirror()` |
| `src/code-editor/components/code-editor/theme.ts` | create: `CodeEditorMode`, `ICodeEditorTheme`, `codeEditorTheme`, `ICodeEditorSyntaxTokens`, `codeEditorSyntaxTokens` (type-only imports) |
| `src/code-editor/components/code-editor/README.md` | create: consumer guide and gotchas, adapted from the reference README |
| `src/code-editor/components/code-editor/DecafCodeEditor.stories.tsx` | create: `Default`, `CodeWithSyntaxError`, `Formula`, `Empty`, `CallerClasses`, `CustomHeight`, `DarkMode`, `ThemeOverride` |
| `src/code-editor/register-code-editor.ts` | create: idempotent `registerCodeEditorComponents()` -> `RgxRenderingEngine.registerComponent("ngx-decaf-code-editor", DecafCodeEditor, { kind: "display" })` |
| `src/code-editor/public-api.ts` | update: export the nine entry symbols |
| `src/code-editor/index.ts` | update: namespace doc, `export * from "./public-api.js";` (no side-effect registration) |
| `src/code-editor/README.md` | update: entry guide, React usage, install (CodeMirror optional peers), fallback, API, a11y |
| `tests/unit/code-editor.spec.tsx` | delete (legacy spec) |
| `tests/unit/components/code-editor.spec.tsx` | create: 32 cases |
| `tests/unit/components/code-editor-theme-parity.spec.ts` | create: 1 case deep-equal to for-angular `80bb2db4` |

Caller updates required by W2 (minimal import/call only):

| Path | Action |
| --- | --- |
| `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` | import and render `DecafCodeEditor` |
| `demo/pages/CodeEditorPage.tsx` | import and render `DecafCodeEditor` |
| `tests/integration/code-editor-demo.spec.tsx` | host selector `.dcf-code-editor-host`, `--formula` presence/absence, await lazy mount |
| `tests/integration/agent/chat-artifact-panels.spec.tsx` | await the lazy CodeMirror mount in the editable-code case |

Shared files in the final commit only (W3; flagged in `REPORT.md`):

| Path | Action |
| --- | --- |
| `package.json` | move the eight `@codemirror/*` packages from `dependencies` to optional `peerDependencies` (kept in `devDependencies`), drop `@uiw/react-codemirror` |
| `package-lock.json` | refresh the root manifest sections to match without adding or upgrading packages |
| `src/tailwind.lib.css` | add `@source "./code-editor/**/*.{ts,tsx}";` (R05 scope; flagged) |
| `src/assets/core.css` | regenerate through `npm run build:lib-css` (R05 scope; flagged) |

## Component contract map

- Props (`DecafCodeEditorProps`): `node?: IRgxNode`, `mode?: CodeEditorMode` (`"code"`), `code?: string` (`""`),
  `placeholder?: string` (`""`), `ariaLabel?: string` (`""`), `className?: string` (`""`), `height?: string` (`""`),
  `minHeight?: string` (`""`), `enableDarkMode?: boolean` (`true`), `uid?: string` (`""`), `locale?: string` (`""`),
  `refreshing?: boolean` (`false`), `handlers?: Record<string, UIFunctionLike>` (`{}`), `events?: Record<string,
  UIFunctionLike>` (`{}`), `theme?: ThemeOverride<ICodeEditorTheme>`, `onCodeChange?: (value: string) => void`,
  `onModeChange?: (mode: CodeEditorMode) => void`, `onLocaleChange?: (locale: string) => void`,
  `onRefreshingChange?: (refreshing: boolean) => void`, `onListen?: (event: unknown) => void`,
  `ref?: React.Ref<DecafCodeEditorHandle>`.
- Handle (`DecafCodeEditorHandle`): `editor`, `state`, `view`, `focus()` (view-backed members `undefined` before mount
  and after unmount).
- DOM: host element carries `codeEditorTheme.host` plus `hostSized` (code) or `hostFormula` (formula), caller
  `className`, optional `dcf-palette-dark`, inline `height`/`minHeight` in code mode only; when fallback is active the
  sibling `textarea.dcf-code-editor-fallback` carries `codeEditorTheme.fallback` plus `fallbackFormula` in formula
  mode, `rows` 8/1, `placeholder`, `aria-label`, `value={code}`.
- Loader: `loadCodeMirror()` returns `Promise<CodeMirrorModules | null>`, importing `@codemirror/state`,
  `@codemirror/view`, `@codemirror/commands`, `@codemirror/language`, `@codemirror/autocomplete`,
  `@codemirror/lang-javascript`, `@codemirror/theme-one-dark`, `@codemirror/lint`; builds the recoloured
  `oneDarkHighlightStyle` mapping `themeMod.color.violet/coral/stone` to `codeEditorSyntaxTokens` classes.
- Capabilities: base extensions (history, drawSelection, allowMultipleSelections, indentOnInput, bracketMatching,
  closeBrackets, autocompletion, highlightActiveLine, keymaps, javascript, One Dark + recoloured highlight, editor
  theme); mode compartment adds lineNumbers, foldGutter, foldKeymap, compile-only `Syntax:` linter (`delay: 0`) and
  lintGutter in code mode only; ariaLabel compartment reconfigures on `ariaLabel`/language change; updateListener
  emits `onCodeChange` and `node.emit("codeChange", fullDocument)`.

## Slices

- **S1 - entry surface, contract, theme, stories and registration (C1-C7):** `theme.ts`, `register-code-editor.ts`,
  `public-api.ts`, `index.ts`, READMEs, stories, ref handle, theme override, StrictMode/SSR cases.
- **S2 - lazy lifecycle, modes and controlled document (C8-C13):** `code-editor-loader.ts`, `DecafCodeEditor.tsx`
  mount/fallback/teardown, mode reconfiguration, code sync and echo suppression, emit paths.
- **S3 - theme, palette, i18n, size and accessibility (C14-C17):** slots walk, height/minHeight, One Dark and palette
  classes, `dcf-palette-dark`, accessible name/language update, focus indicator and outline reset.
- **S4 - callers, manifest, Tailwind source and gates (C18-C21):** caller updates and integration waits, legacy spec
  removal, new specs, final shared commit (`package.json`, `package-lock.json`, `src/tailwind.lib.css`,
  `src/assets/core.css`), all row gates, visual check record.

## Theme parity note

`codeEditorTheme` and `codeEditorSyntaxTokens` values are copied byte for byte from for-angular
`src/code-editor/components/code-editor/theme.ts` at `80bb2db4`; the parity spec reads the reference through
`git -C ../for-angular show 80bb2db4:src/code-editor/components/code-editor/theme.ts` (or imports the file) and
deep-equals both constants. `CodeEditorMode` stays `"formula" | "code"`.

## React-inapplicable reference cases (for `REPORT.md`)

- Angular signal-member check (`isSignal` for 13 members) -> React props contract and defaults are asserted through
  the DOM and prop types instead.
- Writable signal registries (`handlers.set(...)`, `events.set(...)`) -> React accepts `handlers`/`events` props for
  engine parity and emits through `node.emit`; the writable-signal assertion does not apply.
- `showFallback` signal setter -> React has no public signal setter; the fallback is driven by the module-load
  failure case plus the fallback DOM assertions.
- Angular `TranslateModule` `setTranslation`/`firstValueFrom(translate.use(...))` -> React uses `I18nLoader.cache`
  and `RgxTranslateService.use()` through `RgxServicesProvider`.
- Reading `code-editor.component.scss` as a file for the outline reset -> React installs the rule through
  `EditorView.theme()` and the spec reads the installed style/theme instead.
