# R21 code-editor - implementer evidence (component-only run)

Date: 2026-12-30
Working folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react` (branch `DECAF-895_newForReact`)
Spec: `workdocs/ai/specs/features/code-editor/plan.md`, `checks.md`, `IMPLEMENTER-PROMPT.md`
Reference: for-angular `80bb2db4` (read-only)

## Scope of this run

The orchestrator task page overrides `IMPLEMENTER-PROMPT.md` with a narrower scope: write only
`src/code-editor/`, dedicated code-editor unit tests, and this evidence file; defer package/config,
root styles and shared integration to a later phase; no commits, push, installs, shared builds,
worktrees, subagents or secrets. This run therefore implements slices S1-S3 and the component-level
part of S4 (new specs + legacy spec removal), and leaves for the deferred shared phase:

- W2 caller updates: `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx`,
  `demo/pages/CodeEditorPage.tsx`, and the waits in `tests/integration/code-editor-demo.spec.tsx` and
  `tests/integration/agent/chat-artifact-panels.spec.tsx`;
- W3 shared files: `package.json` + `package-lock.json` (CodeMirror packages to optional peers, drop
  `@uiw/react-codemirror`), `src/tailwind.lib.css` (`@source "./code-editor/**/*.{ts,tsx}";`) and
  regenerated `src/assets/core.css`;
- commits (one per slice), `REPORT.md` completion sections, full row gates, build gates and the
  Storybook visual check.

## Dependency inspection

The eight CodeMirror 6 packages (`@codemirror/state`, `view`, `commands`, `language`, `autocomplete`,
`lang-javascript`, `theme-one-dark`, `lint`) are framework-neutral and already installed in
`node_modules` and `package.json` (currently under `dependencies`, move deferred). `@uiw/react-codemirror`
was removed from the implementation and the eight packages are loaded directly through dynamic
`import()` in `code-editor-loader.ts`. No component needed exclusion for an Angular-exclusive library:
the Angular decorators, DI, signals and `ngx-translate` were replaced with the existing React
library surface (`useRgxBase`, `useTranslate`, `RgxServicesProvider`, `mergeTheme`, `IRgxNode.emit`,
`RgxRenderingEngine.registerComponent`).

## Files created / changed / deleted

Created:

- `src/code-editor/components/code-editor/theme.ts` - `CodeEditorMode`, `ICodeEditorTheme`,
  `codeEditorTheme`, `ICodeEditorSyntaxTokens`, `codeEditorSyntaxTokens`; class strings byte-equal to
  for-angular `80bb2db4`; no imports.
- `src/code-editor/components/code-editor/code-editor-loader.ts` - internal `loadCodeMirror()` and
  `CodeMirrorModules`; the only module with dynamic `import()` of the eight `@codemirror/*`
  packages; builds the recoloured One Dark highlight style mapping `color.violet`/`coral`/`stone` to
  `codeEditorSyntaxTokens`.
- `src/code-editor/components/code-editor/DecafCodeEditor.tsx` - React 19 function component (no
  `forwardRef`) with the reference props/defaults, React 19 ref handle, lazy mount in an effect,
  mode/theme/aria-label compartments, compile-only `Syntax:` linter (`delay: 0`), `EditorView.theme()`
  rules (height/font/size, transparent 2px focus outline with -2px offset, formula min-height and
  nowrap scroller), controlled `code` sync with echo suppression, native `textarea` fallback with
  mode rows/`field-sizing-content`, `onCodeChange` + `node.emit("codeChange", value)` paths,
  `dcf-palette-dark` via `useRgxBase({ enableDarkMode })`, translated accessible name via
  `useTranslate`, `mergeTheme` theme override and `useId()` uid fallback.
- `src/code-editor/components/code-editor/DecafCodeEditor.stories.tsx` - `Default`,
  `CodeWithSyntaxError`, `Formula`, `Empty`, `CallerClasses`, `CustomHeight`, `DarkMode`,
  `ThemeOverride`.
- `src/code-editor/components/code-editor/README.md` - React consumer guide and gotchas.
- `src/code-editor/register-code-editor.ts` - idempotent `registerCodeEditorComponents()` calling
  `RgxRenderingEngine.registerComponent("ngx-decaf-code-editor", DecafCodeEditor, { kind: "display" })`.
- `tests/unit/components/code-editor.spec.tsx` - 32 cases with the exact `checks.md` names.
- `tests/unit/components/code-editor-theme-parity.spec.ts` - 1 case deep-equal to for-angular
  `80bb2db4` read through `git show`.

Changed:

- `src/code-editor/public-api.ts` - exports exactly the nine door-1 symbols.
- `src/code-editor/index.ts` - namespace doc and `export * from "./public-api.js";` with no import
  side-effect registration.
- `src/code-editor/README.md` - entry guide adapted to React (install, compatibility, controlled-view
  contract, fallback, theme override, usage, API, accessibility/SSR, testing).

Deleted:

- `src/code-editor/components/code-editor/CodeEditor.tsx` (old `@uiw/react-codemirror` wrapper).
- `tests/unit/code-editor.spec.tsx` (legacy spec).

## Flags / deferred items (expected red until the shared phase lands)

- `DECISION FLAGGED FOR REVIEW: deferred caller updates` - `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx`
  and `demo/pages/CodeEditorPage.tsx` still import `CodeEditor`, which this task page deferred
  (write scope excludes them). Consequence: `npx tsc --noEmit -p tsconfig.json` reports
  `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10): error TS2305: Module
  '"../../../code-editor/public-api.js"' has no exported member 'CodeEditor'.` and
  `(121,26): error TS7006: Parameter 'value' implicitly has an 'any' type.`; the two integration specs
  fail with `Element type is invalid ... got: undefined`.
- `DECISION FLAGGED FOR REVIEW: deferred manifest/Tailwind changes` - `package.json`,
  `package-lock.json`, `src/tailwind.lib.css` and `src/assets/core.css` were not touched. Spec test
  C18 (`updates the demo and agent callers to DecafCodeEditor`) and C20 (`keeps CodeMirror as
  optional peers and scans the entry in the Tailwind source`) are written to the frozen checks and
  currently fail for exactly that reason; they must turn green when the deferred shared changes land.
- `DECISION FLAGGED FOR REVIEW: uid applied as host id` - the reference host element does not bind
  `uid`; React uses `uid || useId()` as the host `id` so the contract member is observable and
  stable (same pattern as `DecafCrudForm`/`DecafSearchbar`), instead of leaving it unbound.
- `DECISION FLAGGED FOR REVIEW: fallback dark class` - the `dcf-palette-dark` class is applied to
  both the host element and the fallback textarea (plan difference table), matching the Angular
  component element that wraps both; the reference template itself puts it on the component host.
- `DECISION FLAGGED FOR REVIEW: formula theme in mode compartment` - the two reference formula SCSS
  rules (`.cm-editor` min-height and nowrap `.cm-scroller`) are installed with
  `EditorView.theme()` inside the mode compartment in formula mode; the base rules (height, font,
  focus outline) stay in the theme compartment. Reference SCSS scoped them by the host `--formula`
  class, which React replicates via the host slot plus this mode-compartment theme.

## Documented symbols

- `theme.ts`: `CodeEditorMode`, `ICodeEditorTheme`, `codeEditorTheme`, `ICodeEditorSyntaxTokens`,
  `codeEditorSyntaxTokens`.
- `code-editor-loader.ts`: `CodeMirrorModules`, `loadCodeMirror`.
- `DecafCodeEditor.tsx`: `modeExtensions`, `themeExtensions`, `DecafCodeEditorProps`,
  `DecafCodeEditorHandle`, `DecafCodeEditor`.
- `register-code-editor.ts`: `registerCodeEditorComponents`.

## React-inapplicable reference cases (from `evidence/PLAN.md`)

- Angular signal-member check (`isSignal` for 13 members) -> React props contract and defaults are
  asserted through the DOM and prop types instead.
- Writable signal registries (`handlers.set(...)`, `events.set(...)`) -> React accepts
  `handlers`/`events` props for engine parity and emits through `node.emit`; the writable-signal
  assertion does not apply.
- `showFallback` signal setter -> React has no public signal setter; the fallback is driven by the
  module-load failure case plus the fallback DOM assertions.
- Angular `TranslateModule` `setTranslation`/`firstValueFrom(translate.use(...))` -> React uses
  `I18nLoader.cache` and `RgxTranslateService.use()` through `RgxServicesProvider`.
- Reading `code-editor.component.scss` as a file for the outline reset -> React installs the rule
  through `EditorView.theme()` and the spec reads the installed style/theme instead.

## Code index

`no index - use the paths below` (no `.codegraph/` and no `graphify-out/` exist in this checkout).

## Focused test results

Command:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/code-editor.spec.tsx tests/unit/components/code-editor-theme-parity.spec.ts
```

Result (verbatim summary):

```text
✓ exports the DecafCodeEditor entry surface without the old aliases
✓ registers the ngx-decaf-code-editor tag as display without import side effects
✓ ships the component folder with a type-only theme, README and stories
✓ merges the theme override into every active slot
✓ renders under StrictMode and on the server without window or CodeMirror import
✓ declares the for-angular props with their defaults and unions
✓ exposes the React 19 ref handle with view, state, editor and focus
✓ mounts a real CodeMirror editor lazily inside the host element
✓ falls back to the textarea when a CodeMirror module fails to load
✓ sizes the fallback textarea by mode and auto-grows only in formula mode
✓ binds code, placeholder and resolved aria label on the fallback textarea
✓ emits onCodeChange and node.emit codeChange from the fallback textarea
✓ destroys the mounted view once on unmount and ignores load after unmount
✓ enables line numbers, fold gutter, lint gutter and only the compile-only Syntax diagnostic in code mode
✓ reports no diagnostic for empty or whitespace-only code in code mode
✓ omits line numbers, fold gutter and diagnostics in formula mode with the formula host slot
✓ reconfigures the live view when the mode prop changes keeping the same view instance
✓ seeds the editor with the initial code value
✓ emits onCodeChange and node.emit codeChange on document edits
✓ syncs a changed code prop into the existing view without dispatching equal values
✓ suppresses echo updates and preserves selection after emitting
✓ renders every theme slot in code mode, formula mode and the fallback
✓ sets the inline height and minHeight from the inputs
✓ carries the var-based default classes and ignores height and minHeight in formula mode
✓ keeps One Dark in light, dark and enableDarkMode false and recolours the syntax tokens
✓ applies the three palette syntax classes to rendered keyword, name and comment spans
✓ toggles dcf-palette-dark on the host with the media service and enableDarkMode
✓ resolves the accessible name from ariaLabel or the translated catalog key and updates on language change
✓ uses one focus indicator on the host and fallback and installs the transparent CodeMirror focus outline
✕ updates the demo and agent callers to DecafCodeEditor (deferred W2)
✓ ships the component spec and theme parity spec without the legacy spec
✕ keeps CodeMirror as optional peers and scans the entry in the Tailwind source (deferred W3)
✓ matches codeEditorTheme and codeEditorSyntaxTokens to the for-angular reference
Test Suites: 1 failed, 1 passed, 2 total
Tests:       2 failed, 31 passed, 33 total
```

Parity spec alone: `Test Suites: 1 passed, 1 total`, `Tests: 1 passed, 1 total`.
Component spec count: 32 cases (31 passing, the 2 exclusions above belong to deferred shared scope;
note the 33 total is 32 component cases + 1 parity case).

## Lint / type-check / deferred integration specs

- `npx eslint src/code-editor tests/unit/components/code-editor.spec.tsx tests/unit/components/code-editor-theme-parity.spec.ts`
  -> `ESLint: No issues found` (exit 0).
- `npx tsc --noEmit -p tsconfig.json` -> exit 2 with only the deferred caller errors:
  `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10): error TS2305: Module '"../../../code-editor/public-api.js"' has no exported member 'CodeEditor'.`
  and `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(121,26): error TS7006: Parameter 'value' implicitly has an 'any' type.`
  No error in `src/code-editor/**`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/code-editor-demo.spec.tsx tests/integration/agent/chat-artifact-panels.spec.tsx`
  -> `Test Suites: 2 failed, 2 total`, `Tests: 8 failed, 12 passed, 20 total`; all 8 failures are the
  deferred callers still importing the removed `CodeEditor` (`Element type is invalid: expected a
  string ... but got: undefined`), 7 in `code-editor-demo.spec.tsx` and 1 in `chat-artifact-panels.spec.tsx`
  (`mounts a real CodeMirror for editable code`).

## Exclusions summary

No component excluded for Angular-exclusive dependencies. Checks C18 (caller updates and their
integration proofs) and C20 (manifest/Tailwind source) are deferred by the task page; their spec
cases remain in the frozen 32-case spec and fail until the shared integration phase lands. C21 row
gates, build gates, Storybook visual check and commits are likewise deferred.

## Tokens

- implementer: not available (harness exposes no token report for this run)

## Result

Implementation of S1-S3 plus component-level S4 complete under the narrowed task page scope.
Deferred shared integration (W2 callers, W3 manifest/Tailwind, commits, full gates) remains for the
orchestrator's shared phase.

STATUS: DONE
