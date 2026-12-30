# Code editor

**Approved**: 2026-12-30 - user: "Owner prioritizes components and explicitly authorizes up to three independent component rows concurrently, without waiting for R15/R16 when no logical dependency exists. Plan R21 code-editor in `workdocs/ai/specs/features/` per roadmap and project policy; R13-R15 work is uncommitted and other delegates work concurrently, so preserve all existing files and only write a dedicated R21 spec folder. Inspect code, reference, dependencies, define precise component-only file ownership and tests; flag genuine dependency blockers and technical decisions, no owner questions for routine matters. Do not implement, commit, push, install, create worktrees or delegate; never read secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R21 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `80bb2db4` (`DECAF-26_newForAngular`, read-only; no
`src/code-editor/` path changed between the roadmap pin `b618a724` and this commit - `evidence/reference-delta.md`).

## Problem

An application that imports `@decaf-ts/for-react/code-editor` gets an editor built on the older for-angular contract.
`src/code-editor/components/code-editor/CodeEditor.tsx` is a `forwardRef` wrapper around `@uiw/react-codemirror` that
statically imports the CodeMirror packages from the entry, renders no native fallback when a CodeMirror module cannot
load, never reads the `component.code_editor.aria_label` translation key, has no `height`, `minHeight`,
`enableDarkMode`, `uid`, `locale`, `refreshing`, `handlers` or `events` props, no `theme.ts`, README, story or
registration, and pins hex colours (`#d99bec`, `#ff8a93`, `#9aa4b1`) instead of the library palette. The entry exports
`CodeEditor`, `CodeEditorComponent` and `RgxCodeEditor`, while the program decision AD-015 and POLICY C1/C2 expect
`DecafCodeEditor`, a type-only `theme.ts` with the for-angular slots and `codeEditorSyntaxTokens`, and a tag registered
through `RgxRenderingEngine.registerComponent`. The CodeMirror packages and `@uiw/react-codemirror` are regular
dependencies of the package instead of optional entry-only peers (POLICY P2/P3), so a consumer cannot opt out of the
vendor and the editor cannot lazy-load it. The `src/agent` artifact editor and the demo page import the old symbol, and
the only unit spec lives at `tests/unit/code-editor.spec.tsx`, outside the `tests/unit/components/<name>.spec.tsx` path
C1 sets for every component.

The people who pay are every application and demo screen that edits code or a formula through the entry, R33 when it
rebuilds the demo, and the rows that follow whose entries copy this first entry rewrite: the entry is the template for
how a `src/<entry>/` component follows the new pattern.

When this ships, `@decaf-ts/for-react/code-editor` exports `DecafCodeEditor` with the reference contract: lazy
CodeMirror 6 loading with a native textarea fallback, code and formula modes reconfigured on one live view, controlled
document synchronization with echo suppression, the five theme slots and three palette syntax classes, height and
minimum-height props, translated accessible naming, mid-edit language and palette updates, the `dcf-palette-dark`
class controlled by `enableDarkMode`, an explicit `registerCodeEditorComponents()` registration for
`ngx-decaf-code-editor` as a display component, and the old aliases removed.

## Shape

This reuses the R02 services and hooks (`useRgxBase`, `useTranslate`, `RgxServicesProvider`), `ReactEngineKeys`
(`DARK_PALETTE_CLASS`), `mergeTheme` and `ThemeOverride`, the `IRgxNode` `emit` bridge (`RgxNodeView` passes `node`),
`RgxRenderingEngine.registerComponent` and `RgxComponentRegistry`, `expectThemeOverrideRendered`, the shipped i18n key
`component.code_editor.aria_label`, the R05 Tailwind theme and tokens, and the CodeMirror packages already installed; it
duplicates none of them. The rules that change an outcome (lazy module loading and fallback decision, extension
building for code versus formula, syntax palette remapping, echo suppression and prop-to-document sync, accessible
name resolution) run in a pure loader module, small extension helpers and the component effect, all reachable by Jest.

1. input: `<DecafCodeEditor ... />` or `@uielement('ngx-decaf-code-editor', ...)` through `DecafRenderer` (exists) and
   `RgxNodeView` (exists) -> `DecafCodeEditor.tsx` (door 1) receives the merged props and the `node` handle
2. `DecafCodeEditor.tsx` (door 1) mounts the host element and, in an effect, calls `loadCodeMirror()` in `code-editor-loader.ts`
   (door 4), which dynamically imports the eight `@codemirror/*` packages and returns the module record or `null`
3. loaded: `DecafCodeEditor.tsx` (door 1) creates one `EditorView` with the base extensions, a mode compartment
   (`lineNumbers`, `foldGutter`, `foldKeymap`, compile-only `Syntax:` linter, `lintGutter` in code mode; empty in
   formula mode), the One Dark theme remapped through `codeEditorSyntaxTokens` and an aria-label compartment; a document
   change calls `onCodeChange(fullDocument)` and `node.emit("codeChange", fullDocument)` through `IRgxNode` (exists)
4. failed load: `DecafCodeEditor.tsx` (door 1) renders the native `textarea` fallback with the fallback theme slots and binds
   `placeholder`, `code` and the resolved accessible name; input calls `onCodeChange` and `node.emit("codeChange", ...)`
5. out: controlled rendering through `theme.ts` (door 3) slots, `height`/`minHeight` inline styles and the
   `dcf-palette-dark` class; `register-code-editor.ts` (door 5) registers the tag through `RgxRenderingEngine` (exists)

```mermaid
sequenceDiagram
    participant U as DecafRenderer / consumer
    participant C as DecafCodeEditor.tsx (door 1)
    participant L as code-editor-loader.ts (door 4)
    participant CM as CodeMirror modules
    participant T as theme.ts (door 3)
    participant R as register-code-editor.ts (door 5)
    U->>C: 1. props, node, theme override
    C->>L: 2. loadCodeMirror() in effect
    L->>CM: 2. dynamic import eight @codemirror packages
    alt modules loaded
        CM-->>L: module record
        L-->>C: EditorView factory and extensions
        C->>T: 5. host, hostSized or hostFormula slots
        C-->>U: 3. onCodeChange and node.emit("codeChange")
    else import rejected
        L-->>C: null
        C->>T: 5. fallback and fallbackFormula slots
        C-->>U: 4. onCodeChange and node.emit("codeChange")
    end
    R->>C: 5. register ngx-decaf-code-editor as display
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "CodeEditor" meant the `forwardRef` `@uiw/react-codemirror` wrapper with aliases and hex colours; it now means `DecafCodeEditor` on the reference contract (lazy CodeMirror, textarea fallback, `theme.ts` slots, translated accessible name, `enableDarkMode`, sizes, React 19 ref) - readers today: `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx`, `demo/pages/CodeEditorPage.tsx`, `tests/unit/code-editor.spec.tsx`, `tests/integration/code-editor-demo.spec.tsx`, `tests/integration/agent/chat-artifact-panels.spec.tsx`, `src/code-editor/README.md` |
| dependency manifest | the eight `@codemirror/*` packages move from `dependencies` to optional `peerDependencies` (kept in `devDependencies`), `@uiw/react-codemirror` leaves; no package is added or upgraded - readers: `scripts/test-lib.mjs`, consumers of `./code-editor` |
| styling source | `src/tailwind.lib.css` adds `./code-editor/**/*.{ts,tsx}` to its `@source` list and the committed `src/assets/core.css` is regenerated so the shipped `styles.css` carries the entry utilities (`h-[var(--code-editor-height,160px)]`, `min-h-[var(--code-editor-min-height,160px)]`, `resize-y`, `max-h-30`, `field-sizing-content`); generated CodeMirror element rules stay in the component's `EditorView.theme()` (door 3) - reader: `scripts/build-lib-css.mjs` |
| stored data | nothing to migrate - the editor renders in-memory `code` and `mode` props and persists nothing |

Data: none - the component holds no entity, schema, storage key or repository record; `code` stays caller-owned.

## Surface

None - nothing consumed outside. The entry is a React module with exported components, types and the registration
function; no route, command or network contract is added.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| Public entry surface | `src/code-editor/public-api.ts` exports `DecafCodeEditor`, `DecafCodeEditorProps`, `DecafCodeEditorHandle`, `CodeEditorMode`, `ICodeEditorTheme`, `codeEditorTheme`, `ICodeEditorSyntaxTokens`, `codeEditorSyntaxTokens` and `registerCodeEditorComponents`; `CodeEditor`, `CodeEditorComponent` and `RgxCodeEditor` are deleted (POLICY W6) | Keeping `CodeEditor` as a compatibility alias or exporting the old aliases beside the new names - W6 forbids compatibility aliases for removed or renamed components in version 0.0.1 |
| Component API and output contract | `DecafCodeEditorProps` keeps every for-angular input name, default and union (`mode` `"code"`, `code` `""`, `placeholder` `""`, `ariaLabel` `""`, `className` `""`, `height` `""`, `minHeight` `""`, `enableDarkMode` `true`, `uid` `""`, `locale` `""`, `refreshing` `false`, `handlers` `{}`, `events` `{}`, `theme`), plus `node`, `onCodeChange`, `onModeChange`, `onLocaleChange`, `onRefreshingChange`, `onListen` and the React 19 `ref` to `DecafCodeEditorHandle` (`view`, `state`, `editor`, `focus()`); document edits call `onCodeChange(fullDocument)` and `node.emit("codeChange", fullDocument)` | A smaller React-only prop set (`code`/`onCodeChange` only, `forwardRef` handle, Angular `codeChange` naming) - POLICY C6/C9, AD-009 and E8 require reference inputs, React 19 ref props and the `on` plus name mapping |
| Theme contract and generated CodeMirror styling | `theme.ts` exports `ICodeEditorTheme`/`codeEditorTheme` with `host`, `hostSized`, `hostFormula`, `fallback`, `fallbackFormula` and `ICodeEditorSyntaxTokens`/`codeEditorSyntaxTokens` with `violet`, `coral`, `stone`, class strings byte-equal to for-angular `80bb2db4`; the component renders `mergeTheme(codeEditorTheme, theme)`; the reference SCSS rules (`.cm-editor` height/font/size, `.cm-focused` 2px transparent outline with -2px offset, formula min-height and nowrap scroller) live in CodeMirror `EditorView.theme()` | Porting `.component.scss` into an entry CSS file and a new `./code-editor/styles.css` export - the package bundles entry styles only through touched W3 scripts and exports, while the generated CodeMirror DOM is only reachable from the mounted view; keeping the old inline hex colours loses the palette classes and C2 |
| Lazy optional vendor boundary | `code-editor-loader.ts` is the only module with `import()` of `@codemirror/state`, `@codemirror/view`, `@codemirror/commands`, `@codemirror/language`, `@codemirror/autocomplete`, `@codemirror/lang-javascript`, `@codemirror/theme-one-dark`, `@codemirror/lint`; no static import of any of them in `src/code-editor/**`; a failed import selects the native fallback; `package.json` declares them optional peers and devDependencies and drops `@uiw/react-codemirror` (POLICY P2/P3) | Static imports through `@uiw/react-codemirror` with a hard dependency - it pulls CodeMirror into the entry at import time, disables the fallback, and keeps a regular vendor dependency against P3 |
| Registration boundary | `registerCodeEditorComponents()` is exported from the entry, is idempotent, calls `RgxRenderingEngine.registerComponent("ngx-decaf-code-editor", DecafCodeEditor, { kind: "display" })`, and importing the entry performs no registration side effect (POLICY E2/E3) | Import-time self-registration (the `charts`/`cron` precedent) or registering as `field` - E2 forbids import side effects, and the reference component has no `formControl` input so `isDisplayOnly` is true (kind `display`) |

- Nothing else in this change is hard to reverse.

## Criteria

### S1: Entry surface, component contract, theme and registration (P1)

The entry ships the new component, theme and registration without the old aliases.

**Acceptance Criteria**

1. The `src/code-editor/` entry SHALL export exactly `DecafCodeEditor`, `DecafCodeEditorProps`, `DecafCodeEditorHandle`, `CodeEditorMode`, `ICodeEditorTheme`, `codeEditorTheme`, `ICodeEditorSyntaxTokens`, `codeEditorSyntaxTokens` and `registerCodeEditorComponents`, and SHALL NOT export `CodeEditor`, `CodeEditorComponent` or `RgxCodeEditor` (door 1, W6).
2. WHEN `registerCodeEditorComponents()` runs THEN the `ngx-decaf-code-editor` tag SHALL resolve to `DecafCodeEditor` with `kind: "display"`, and importing the entry SHALL NOT register any component as an import side effect (E2, E3, door 5).
3. The component folder SHALL contain `DecafCodeEditor.tsx`, `theme.ts`, `README.md` and `DecafCodeEditor.stories.tsx`, the component SHALL be a function component with no `forwardRef`, and `theme.ts` SHALL carry only `import type` statements (C1, C3, C9).
4. The `codeEditorTheme` constant SHALL expose `host`, `hostSized`, `hostFormula`, `fallback` and `fallbackFormula`, and the `codeEditorSyntaxTokens` constant SHALL expose `violet`, `coral` and `stone`, with class strings byte-equal to the for-angular reference at `80bb2db4` (C2, door 3).
5. WHEN a consumer passes `theme` THEN the component SHALL render classes from `mergeTheme(codeEditorTheme, theme)` so each active slot override reaches the DOM and `theme={undefined}` restores the defaults (C2).
6. WHEN the component renders under `StrictMode` or on the server without `window` THEN it SHALL emit the host element without throwing and without evaluating CodeMirror (C9, door 4).
7. The story file SHALL provide `Default`, `CodeWithSyntaxError`, `Formula`, `Empty`, `CallerClasses`, `CustomHeight`, `DarkMode` and `ThemeOverride` stories (AD-008, C1).
8. The entry and component READMEs SHALL document the consumer API, the controlled-view and echo contract, the fallback textarea, the theme override and the component testing command (C1, reference README).

### S2: Lazy CodeMirror lifecycle, modes and controlled document (P1)

The editor lazy-loads CodeMirror, switches modes on one live view and keeps the controlled document stable.

**Acceptance Criteria**

9. WHEN the component mounts THEN it SHALL call `loadCodeMirror()` in an effect, dynamically import the eight `@codemirror/*` packages through `code-editor-loader.ts`, and mount a real CodeMirror editor inside the `.dcf-code-editor-host` element (door 4).
10. IF any CodeMirror dynamic import rejects or resolves nothing THEN the component SHALL render the native `textarea.dcf-code-editor-fallback` with `rows="8"` in code mode and `rows="1"` plus `field-sizing-content` in formula mode (C6, door 4).
11. WHEN the CodeMirror load settles after the component unmounted THEN the component SHALL ignore the result without throwing, and unmounting a mounted view SHALL call `view.destroy()` once (C9).
12. WHILE the mode is `code` the view SHALL enable line numbers, the fold gutter, the lint gutter and the compile-only `Syntax:` JavaScript linter, and empty or whitespace-only documents SHALL produce zero diagnostics (reference contract).
13. WHILE the mode is `formula` the view SHALL omit line numbers, the fold gutter, the lint gutter and diagnostics, and the host SHALL carry `codeEditorTheme.hostFormula` instead of `codeEditorTheme.hostSized` (reference contract).
14. WHEN the `mode` prop changes THEN the component SHALL reconfigure the live view through its mode compartment without recreating the `EditorView` instance, swapping gutters and host mode slots (reference contract).
15. WHEN a user edits the CodeMirror document THEN the component SHALL call `onCodeChange(fullDocument)` and `node.emit("codeChange", fullDocument)` (E8).
16. WHEN the `code` prop changes to a value different from the current document THEN the component SHALL replace the document; WHEN it equals the current document THEN the component SHALL not dispatch and SHALL preserve the selection (reference echo contract).
17. WHEN a user types in the fallback textarea THEN the component SHALL call `onCodeChange(value)` and `node.emit("codeChange", value)` while `code`, `placeholder` and the resolved `aria-label` stay bound on the textarea (reference contract).

### S3: Theme, palette, i18n, geometry and accessibility (P1)

The editor renders the reference theme slots, keeps One Dark with palette-mapped syntax classes, follows dark mode
and language changes and exposes accessible geometry and naming.

**Acceptance Criteria**

18. The host element SHALL render `codeEditorTheme.host`, `codeEditorTheme.hostSized` in code mode or `codeEditorTheme.hostFormula` in formula mode, and the caller `className`; the fallback textarea SHALL render `codeEditorTheme.fallback` plus `codeEditorTheme.fallbackFormula` in formula mode only (C2, C11).
19. WHEN `height` or `minHeight` is non-empty in code mode THEN the host SHALL carry the matching inline `height` and `min-height`; without inputs the host SHALL carry no inline size; in formula mode the host SHALL ignore both inputs and the `hostSized` classes (reference contract).
20. The CodeMirror surface SHALL apply the One Dark theme (`EditorView.darkTheme` facet true) in light and dark palettes and with `enableDarkMode={false}`, and SHALL map the keyword, name and comment families to `text-primary-300`, `text-error-300` and `text-gray-400` through `codeEditorSyntaxTokens` (door 3).
21. WHEN `enableDarkMode` is true and the media service palette is dark THEN the host SHALL carry `dcf-palette-dark`; in the light palette or with `enableDarkMode={false}` the host SHALL not carry it, and a palette change SHALL keep the same `EditorView` instance (C4).
22. The host focus indicator SHALL be the `focus-within` border and ring from `codeEditorTheme.host`, the fallback textarea SHALL use the `focus:outline-hidden` ring classes, and the CodeMirror `.cm-editor` SHALL receive a transparent 2px outline with a -2px offset instead of its base dotted outline (C8).
23. The accessible name SHALL resolve to `ariaLabel` when non-empty and otherwise to the `component.code_editor.aria_label` translation key; WHEN the active language changes THEN the live CodeMirror content and the fallback textarea SHALL receive the updated name (C7, C8).
24. The component SHALL declare the for-angular props with the reference defaults and unions: `mode` (`"code"`), `code` (`""`), `placeholder` (`""`), `ariaLabel` (`""`), `className` (`""`), `height` (`""`), `minHeight` (`""`), `enableDarkMode` (`true`), `uid` (`""`), `locale` (`""`), `refreshing` (`false`), `handlers` (`{}`), `events` (`{}`), plus `node`, `onCodeChange`, `onModeChange`, `onLocaleChange`, `onRefreshingChange` and `onListen` (C6).
25. The React 19 `ref` prop SHALL expose `DecafCodeEditorHandle` with `view`, `state`, `editor` and `focus()`, where `focus()` focuses the mounted view and is a no-op before mount (C9, reference handle contract).

### S4: Callers, shared files, tests and gates (P1)

The callers move to the new symbol, the manifest and styling source carry the entry, and every row gate passes.

**Acceptance Criteria**

26. WHEN the row ships THEN `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` and `demo/pages/CodeEditorPage.tsx` SHALL import and render `DecafCodeEditor`, and `tests/integration/code-editor-demo.spec.tsx` and `tests/integration/agent/chat-artifact-panels.spec.tsx` SHALL stay green against the lazy mount (W2).
27. The old `tests/unit/code-editor.spec.tsx` SHALL be removed and replaced by `tests/unit/components/code-editor.spec.tsx` and `tests/unit/components/code-editor-theme-parity.spec.ts`, which SHALL cover every for-angular spec case adapted to React; cases that cannot apply to React SHALL be listed in `REPORT.md` with their reason (C1, C11).
28. WHEN the row's final shared commit lands THEN `package.json` and `package-lock.json` SHALL declare the eight `@codemirror/*` packages as optional peer dependencies kept in `devDependencies` and SHALL drop `@uiw/react-codemirror`, `src/tailwind.lib.css` SHALL include `./code-editor/**/*.{ts,tsx}` in its `@source` list and `src/assets/core.css` SHALL be regenerated from it (P3, door 4).
29. WHEN the row is delivered THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL each exit 0, and the five POLICY S2 specs SHALL stay green (POLICY gates, S2).
30. The R13-R15 uncommitted working-tree work and unrelated files SHALL stay preserved, and the row SHALL not push, install a new package, create a worktree or add any dependency beyond moving the existing CodeMirror packages (task page rules, W7).

## Out of scope

| Excluded | Why |
| --- | --- |
| Compatibility aliases `CodeEditor`, `CodeEditorComponent` or `RgxCodeEditor` | POLICY W6 forbids aliases for removed or renamed components in version 0.0.1; callers move to `DecafCodeEditor` |
| Entry CSS file or `./code-editor/styles.css` export | Generated CodeMirror DOM rules live in `EditorView.theme()` (door 3); shipped utilities come from the root `styles.css` scan |
| CodeMirror languages beyond JavaScript and theme features beyond oneDark | The reference imports `@codemirror/lang-javascript` and `oneDarkTheme` only; extra languages are a new capability |
| Light CodeMirror theme or palette-dependent editor theme | The reference applies One Dark unconditionally; `enableDarkMode` only gates the host `dcf-palette-dark` class |
| Executing, persisting or evaluating the document | The reference contract states the editor never executes or persists content; the linter compiles only to collect parse errors |
| Reworking the demo page layout or deleting `src/agent` | `demo/` is R33 and `src/agent` is R17; this row only updates the two caller imports and calls (W2) |
| Editing `src/diagrams/**` | Out of the program (AD-010, W8); the graph editor consumes the component through its own host contract |
| Editing `src/lib/**` barrels or `register-defaults.ts` | The entry owns its own export and `registerCodeEditorComponents()`; R16 owns `src/lib` closing work |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` or `roadmap.md` | The task page allows only this row's spec folder; the reference delta has no inventory impact (`evidence/reference-delta.md`) and both files are flagged in `REPORT.md` |
| Adding or upgrading any dependency | The eight CodeMirror packages are already installed; the row only moves their manifest sections and removes `@uiw/react-codemirror` |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| CodeMirror integration | Direct dynamic imports of the eight `@codemirror/*` packages through `code-editor-loader.ts`; `@uiw/react-codemirror` removed | Reference contract lazy-loads CodeMirror and has a native fallback; POLICY P2/P3 make the vendor optional and lazy (`evidence/PROPOSALS.md`, Fork A) | n - flagged for review |
| Generated CodeMirror DOM styling | Reference SCSS rules ported into CodeMirror `EditorView.theme()` instead of an entry CSS file | Entry CSS is not bundled by `scripts/bundle-styles.mjs` and has no package export; component-only ownership keeps the change in `src/code-editor/**` (`evidence/PROPOSALS.md`, Fork B) | n - flagged for review |
| Shipped Tailwind utilities for the entry | Add `@source "./code-editor/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and regenerate `src/assets/core.css` in the final shared commit | `src/assets/core.css` lacks `h-[var(--code-editor-height,160px)]`, `min-h-[var(--code-editor-min-height,160px)]`, `resize-y`, `max-h-30` and `field-sizing-content`; the file is in R05's `scopes.json` scope, so it is flagged and lands on top of the branch tip | n - flagged for review |
| Dependency manifest move | Move `@codemirror/*` to optional peer dependencies kept in devDependencies and drop `@uiw/react-codemirror` in `package.json` and `package-lock.json` in the final shared commit | POLICY P3; no package is added or upgraded, the lock is refreshed by the implementer without network fetch | n - flagged for review |
| Accessible name default | `ariaLabel` defaults to `""` and resolves to the translated `component.code_editor.aria_label` key | Reference contract; the old React default string `"Code editor"` is not the current contract (POLICY source rule) | y - reference contract |
| Placeholder rendering | `placeholder` renders only on the native fallback textarea | Reference contract and README API table; the old React CodeMirror placeholder is not part of the current contract | y - reference contract |
| Model callback parity | `onModeChange`, `onLocaleChange`, `onRefreshingChange` and `onListen` are accepted for contract parity and not invoked; only document edits emit `onCodeChange` and `node.emit("codeChange", value)` | Mirrors `DecafAddProperties` accepted-unused model callbacks; `mode`/`refreshing`/`locale` are never written by the component | n - flagged for review |
| Registration kind | `kind: "display"` for `ngx-decaf-code-editor` | The reference component has no `formControl` input, so `isDisplayOnly` classifies it as display; the engine kind matches POLICY E3 | y - reference engine rule |
| Reference commit | Reference is `80bb2db4` (`DECAF-26_newForAngular` HEAD); no `src/code-editor/` path changed from the roadmap pin `b618a724` | Planner compared the R21 paths (`evidence/reference-delta.md`); the inventory is not edited because the task page allows only this folder | n - flagged for review |
| Entry imports of the library | `src/code-editor/**` imports `src/lib/**` through relative paths (`../../lib/...`) | The build compiles entries from source and existing entries (`src/cron`, `src/charts`) use relative imports; POLICY P1 permits relative paths where today's build requires it | y - build requirement |
| Caller tests under `src/agent` | `tests/integration/agent/chat-artifact-panels.spec.tsx` gets only the async wait its lazy mount needs, or the CTRL import fix | W2 allows updating the import and call in files of other rows; R17 deletes `src/agent` later, so the change is minimal | n - flagged for review |
| Test runner and spec location | Jest + React Testing Library at `tests/unit/components/code-editor.spec.tsx` and `tests/unit/components/code-editor-theme-parity.spec.ts` | AGENTS.md collects only `tests/`; POLICY C1 sets the component spec path; `vitest` is reference only | y - POLICY/AGENTS.md |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules, the task authorization and the assumptions above.

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| Angular `model()` two-way bindings and signal outputs | Controlled React props (`mode`, `code`, `locale`, `refreshing`, `handlers`, `events`) plus `onCodeChange` and `node.emit("codeChange", value)` | y - AD-009, AD-015, POLICY E8 |
| `ngx-decaf-code-editor` Angular component registered by `@Dynamic()` | `DecafCodeEditor` function component with React 19 `ref` prop, registered only by `registerCodeEditorComponents()` under the same tag | y - AD-015, POLICY E2, E3, C9 |
| `ViewEncapsulation.None` stylesheet scoped under `.dcf-code-editor-host` | The same rules installed through CodeMirror `EditorView.theme()` on the mounted view | y - door 3 |
| `enableDarkMode` toggles `dcf-palette-dark` on the Angular host element | The same class toggled on the React host element (and fallback textarea) through `useRgxBase` | y - POLICY C4, E7 |
| `height`, `minHeight` inline styles and formula slot | Kept unchanged; template `[style.height]`/`[style.min-height]` map to React inline styles | y - POLICY C6 |
| `ariaLabel` translated through `ngx-translate` and reloaded on language change | Resolved through `useTranslate(key)` and reconfigured on language changes through the services context | y - POLICY C7, E13 |
| Angular `translate.instant` returns the key when no catalog is loaded | React `RgxTranslateService.instant` returns the same key fallback | y - R02 service contract |

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, S1-S2, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-001, AD-002, AD-009, AD-010, AD-011, AD-013, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R21 (`code-editor`), `scopes.json` R21 target `src/code-editor/`
- for-angular `80bb2db4` (read-only): `src/code-editor/components/code-editor/{code-editor.component.ts,code-editor.component.html,code-editor.component.scss,code-editor.component.spec.ts,code-editor.stories.ts,theme.ts,README.md}`, `src/code-editor/{public-api.ts,README.md}`, `package.json` peer/dev entries; `src/lib/i18n/data/{en,pt}.json` key `component.code_editor.aria_label`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - repository component pattern
- `workdocs/ai/specs/features/for-react-new-pattern-program/{POLICY.md,roadmap.md,scopes.json,inventory.md,check-program.mjs}`
- `workdocs/ai/specs/features/code-editor/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/{plan.md,checks.md}` and `scripts/validate_plan.py`, `validate_checks.py` - spec schema and gates

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every other skill that suits
the row, collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafCodeEditor`, its theme, README, story and spec.
- `spec-lean` - plan, checks, proofs and slice discipline of this row.
- `typescript` - typed props, ref handle, Compartment extensions, module record and optional peer types.
- `context7-mcp` - current React 19 (`StrictMode`, SSR, `useImperativeHandle` with a ref prop), CodeMirror 6
  (`EditorView`, `Compartment`, `HighlightStyle`, `linter`, `lintGutter`, `EditorView.theme`, `contentAttributes`)
  and Tailwind 4 `@source` behavior before writing them.
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, README and naming rules (reference).
- for-angular `decaf-angular-styling` - tokens, dark variant, `--dcf-control-height` sizing and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the component and helper modules.
- `frontend-design` - craft and critique pass; the reference theme and existing kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for accessible name, focus indicator, contrast and keyboard editing.
- `security-check` - review of the compile-only `new Function` syntax linter and the absence of HTML/URL sinks.
- `playwright-cli` and `playwright-tests` - the Storybook visual check in light and dark.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 6
- Justification: one entry component rewritten to the reference contract, but with five new files (component, theme,
  loader, registration, story), two rewritten READMEs, a full for-angular spec port (32 component cases plus one theme
  parity case), CodeMirror 6 lazy loading with compartments and fallback, a manifest change moving eight packages to
  optional peers, a Tailwind source change with regenerated `core.css`, two caller updates and two caller test updates;
  5 one-way doors and 30 criteria, with no data migration and no new dependency.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
`tests/integration/code-editor-demo.spec.tsx`, `tests/integration/agent/chat-artifact-panels.spec.tsx`, the five POLICY
S2 specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`), `tests/unit/engine/contract/**`, `tests/unit/hooks/**` and `tests/unit/services/**` guard the
public surface, component pattern, renderer/node emit bridge, services and security sinks; the new
`tests/unit/components/code-editor.spec.tsx` (32 cases) and `tests/unit/components/code-editor-theme-parity.spec.ts`
(1 case) guard the entry surface, registration, theme slots and parity, lazy CodeMirror mount and fallback, modes,
controlled sync and echo suppression, palette/A11y behavior, caller updates and the manifest/Tailwind source.
`checks.md` C21 is the added check whose proofs include those guard specs and gates.
