# Reference delta - R21 code-editor

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (`80bb2db4 DECAF-26 fix(graph): address reviewer notes on port-field
  teardown and docs`), inspected 2026-12-30.
- The roadmap records `b618a724`. `git -C ../for-angular diff --name-only b618a724..80bb2db4 -- src/code-editor/`
  prints nothing; `git diff --stat b618a724..80bb2db4 -- src/code-editor/` is empty, so the R21 reference paths did
  not move between the roadmap pin and the checkout HEAD. This plan records `80bb2db4` as the row's reference commit
  and inspects the files at that commit (read-only).
- The reference working tree is dirty with unrelated in-progress edits; this plan reads the committed state at
  `80bb2db4`.
- R21 reference paths inspected at `80bb2db4` (read-only):
  - `src/code-editor/components/code-editor/code-editor.component.ts` (lazy `loadCodeMirror()` dynamic imports of
    eight `@codemirror/*` packages; `DcfCodeEditorComponent` with `mode`/`code` models, `placeholder`, `ariaLabel`,
    `className`, `height`, `minHeight`, `uid`, `locale`, `refreshing`, `handlers`, `events`, `enableDarkMode` inputs;
    mode/theme/ariaLabel `Compartment`s; `codeChange` model output; `showFallback` signal; `Syntax:` linter with
    `delay: 0`; One Dark unconditional theme; palette `TagStyle.class` remap)
  - `src/code-editor/components/code-editor/code-editor.component.html` (host div with `elementClass`, inline height
    and min-height in code mode, native textarea fallback with mode rows and `aria-label`)
  - `src/code-editor/components/code-editor/code-editor.component.scss` (four rules under `.dcf-code-editor-host`:
    `.cm-editor` height/font/size using `var(--text-sm)`, `.cm-focused` transparent 2px outline and -2px offset,
    formula `.cm-editor` min-height `calc(var(--dcf-control-height) - 0.5rem)`, formula `.cm-scroller` nowrap
    horizontal overflow)
  - `src/code-editor/components/code-editor/theme.ts` (`CodeEditorMode`, `ICodeEditorTheme`, `codeEditorTheme` with
    `host`, `hostSized`, `hostFormula`, `fallback`, `fallbackFormula`; `ICodeEditorSyntaxTokens`,
    `codeEditorSyntaxTokens` with `violet: text-primary-300`, `coral: text-error-300`, `stone: text-gray-400`)
  - `src/code-editor/components/code-editor/code-editor.component.spec.ts` (38 cases: signals contract, registries,
    `elementClass`, defaults, mount, seed, code/formula gutters, formula marker, live mode reconfiguration, codeChange,
    sync, echo suppression, syntax diagnostic, blank diagnostics, fallback render/mock failure, fallback rows/auto-grow,
    fallback binding/emit, destroy never-mounted/mounted, ariaLabel name/default/language update, palette spans, three
    palette classes, One Dark in both palettes and enableDarkMode false, dark palette class toggle, focus indicator
    tokens, focus outline reset, every theme slot, four height/minHeight cases)
  - `src/code-editor/components/code-editor/code-editor.stories.ts` (Default, CodeWithSyntaxError, Formula, Empty,
    CallerClasses, CustomHeight, DarkMode)
  - `src/code-editor/components/code-editor/README.md`, `src/code-editor/README.md`, `src/code-editor/public-api.ts`
  - `package.json`: the eight `@codemirror/*` packages are optional peers (`peerDependenciesMeta`), kept in
    `devDependencies`; no `@uiw/react-codemirror` entry
  - `src/lib/i18n/data/{en,pt}.json:1469`: `component.code_editor.aria_label` (`Code editor` / `Editor de código`)
- for-react state inspected: `src/code-editor/{index.ts,public-api.ts,README.md}` and
  `src/code-editor/components/code-editor/CodeEditor.tsx` (old `@uiw/react-codemirror` wrapper with `forwardRef`,
  static imports, hex remaps, no fallback/i18n/theme/registration/sizes/enableDarkMode, aliases
  `CodeEditorComponent`/`RgxCodeEditor`), `tests/unit/code-editor.spec.tsx` (22 cases), `.tsx` demo integration spec
  (7 cases), `tests/integration/agent/chat-artifact-panels.spec.tsx` (code-editor case asserts `.cm-editor` after a
  synchronous render), `demo/pages/CodeEditorPage.tsx`, `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx`,
  `package.json`/`package-lock.json` (CodeMirror packages and `@uiw/react-codemirror` under `dependencies`),
  `src/tailwind.lib.css` (`@source "./lib/**/*.{ts,tsx}"` only), `src/assets/core.css` (missing the entry-only
  utilities listed in `evidence/baseline-gates.md`).
- Inventory impact: `inventory.md:171` already lists `DcfCodeEditorComponent` mapped to row R21 and target component
  `DecafCodeEditor`; no for-angular source path was added or removed on the R21 paths, so the inventory content stays
  true and is not edited (the task page allows only this row's spec folder).
