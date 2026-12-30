# Shape proposals - R21 code-editor

Three lenses for each shape fork, written before judging. Lens P1 = minimal and local (smallest port of the existing
React component); P2 = at the boundary (fit for the current for-angular contract and React 19 under POLICY);
P3 = structural (what removes the class of problem across entries).

## Fork A - how CodeMirror is loaded and what happens when it is absent

- **P1 (minimal and local):** keep `@uiw/react-codemirror` as a regular dependency and keep the current `forwardRef`
  component, adding the missing props around it. Rejected: the wrapper imports CodeMirror statically at entry import
  time (no lazy vendor, no fallback when a module cannot load), keeps a hard regular dependency against POLICY P3,
  and cannot express the mode/theme/aria-label compartments the reference contract tests assert.
- **P2 (chosen, boundary fit):** a single internal `code-editor-loader.ts` owns the dynamic `import()` calls of the
  eight `@codemirror/*` packages and returns a typed module record or `null`; the component calls it in an effect
  after mount, mounts one `EditorView` with base extensions plus mode/theme/aria-label compartments, and renders
  the native textarea fallback when the load rejects. The manifest declares the CodeMirror packages as optional
  peers kept in devDependencies and drops `@uiw/react-codemirror`. Rejected alternative under this lens: importing
  the `@codemirror/*` modules in separate lazy React components (extra component boundary, still one vendor set,
  no behavioural gain).
- **P3 (structural):** introduce a shared optional-vendor loader utility under `src/lib/` used by every entry. Rejected:
  `src/lib/**` is outside R21 ownership (R16 closes the library), other entries have different vendor contracts
  (barcode, maths, charts) and the utility would be designed from one consumer.

## Fork B - where the generated CodeMirror DOM rules live

- **P1 (minimal port):** copy `code-editor.component.scss` to `src/code-editor/code-editor.css`, import it from the
  component, and add a `./code-editor/styles.css` export. Rejected: `scripts/bundle-styles.mjs` and `package.json`
  exports are shared W3 files not otherwise touched by this row, entry CSS is not part of the root `styles.css`
  bundle, and the rules target CodeMirror generated DOM that only exists on the mounted view.
- **P2 (chosen, boundary fit):** the four reference rules become CodeMirror `EditorView.theme()` extensions on the
  mounted view (`.cm-editor` height/font/size, `.cm-focused` transparent 2px outline with -2px offset, formula
  min-height and nowrap scroller), while the Tailwind slots stay in the type-only `theme.ts` consumed through
  `mergeTheme`. The test reads the installed style/theme for the outline rule. Rejected alternative under this
  lens: inline `style` objects on the host for the generated DOM (cannot reach CodeMirror descendants).
- **P3 (structural):** a CSS-in-JS/theme adapter layer for all entries. Rejected: no second consumer, adds an
  abstraction with one implementation (POLICY/ponytail), and CodeMirror's own theme API is the native mechanism.

## Fork C - how the entry's Tailwind utilities reach the shipped package

- **P1 (chosen, minimal complete):** add `@source "./code-editor/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and
  commit the regenerated `src/assets/core.css` in the row's final shared commit. Rejected alternative:
  `@source "./src/**/*.{ts,tsx}"` for every entry at once (broadens the compiled root CSS for unrelated legacy
  entries and overlaps other concurrent rows).
- **P2 (per-entry stylesheet):** compile a dedicated entry stylesheet with its own `./code-editor/styles.css` export.
  Rejected: needs a new build step and package export (shared W3 files plus `scripts/**`), and duplicates the token
  theme that the root `styles.css` already ships as the zero-setup stylesheet.
- **P3 (do nothing):** document that consumers must compile Tailwind themselves. Rejected: the shipped `styles.css`
  promises zero-setup styling; without the source line the host sizing, fallback focus and `field-sizing-content`
  classes silently disappear in the published package. The file is in R05's `scopes.json` scope, so the change is
  flagged for review and kept to one line in the final shared commit.

## Fork D - React output and model-callback surface

- **P1 (minimal React):** export only `mode`, `code`, `placeholder`, `ariaLabel`, `className`, `onCodeChange` plus the
  existing `style` and `CodeEditorHandle`. Rejected: POLICY C6 keeps the for-angular input names, defaults and
  unions (`height`, `minHeight`, `enableDarkMode`, `uid`, `locale`, `refreshing`, `handlers`, `events`) and the
  reference contract tests cover the sizes, dark class and translated naming.
- **P2 (chosen, boundary fit):** the full reference prop set with React callback names (`onCodeChange`,
  `onModeChange`, `onLocaleChange`, `onRefreshingChange`, `onListen`), `node?: IRgxNode` emitting `codeChange`,
  React 19 `ref` prop to `DecafCodeEditorHandle` (`view`, `state`, `editor`, `focus()`), and the React-inapplicable
  `style` prop dropped because it is not a for-angular input. Rejected: `forwardRef` and old aliases (POLICY C9/W6).
- **P3 (structural):** a generic controlled-editor hook shared by future editor components. Rejected: one consumer,
  the only shared rules are extension/load helpers already extracted to `code-editor-loader.ts`.

## Fork E - registration

- **P1 (side-effect registration):** call registration at the bottom of `src/code-editor/index.ts` like `cron`/`charts`.
  Rejected: POLICY E2 forbids registration as an import side effect.
- **P2 (chosen, boundary fit):** export an idempotent `registerCodeEditorComponents()` from
  `src/code-editor/register-code-editor.ts` (re-exported by the entry) that calls
  `RgxRenderingEngine.registerComponent("ngx-decaf-code-editor", DecafCodeEditor, { kind: "display" })`. Rejected:
  adding the tag to `src/lib/components/register-defaults.ts` (R16/lib-close ownership and the entry would be pulled
  into the root bundle).
- **P3 (structural):** a decorator/annotation on components discovered at build time. Rejected: the React engine uses
  explicit registration (POLICY E2) and no build-time codegen exists.

## Judgement

Chosen lens: **P2 (at the boundary)** for forks A, B, D and E, **P1 (minimal complete)** for fork C.

DECISION FLAGGED FOR REVIEW: direct dynamic imports of the eight `@codemirror/*` packages with optional peer
dependencies vs keeping `@uiw/react-codemirror` as a static dependency - the reference contract requires lazy loading
and a native fallback, and POLICY P2/P3 make the vendor optional and entry-only.

DECISION FLAGGED FOR REVIEW: the reference component SCSS ported into CodeMirror `EditorView.theme()` vs an entry CSS
file and `./code-editor/styles.css` export - the package does not bundle entry CSS and the extra shared files are
outside component-only ownership.

DECISION FLAGGED FOR REVIEW: adding `@source "./code-editor/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and committing
regenerated `src/assets/core.css` (both in R05's scope) vs leaving entry utilities out of the shipped `styles.css` -
the zero-setup stylesheet omits the sizing and fallback utilities otherwise.

DECISION FLAGGED FOR REVIEW: moving the eight `@codemirror/*` packages to optional peers + devDependencies and dropping
`@uiw/react-codemirror` in `package.json`/`package-lock.json` in the final shared commit vs leaving the current hard
dependencies - POLICY P3 requires optional peers and the wrapper is obsolete with direct dynamic imports.

DECISION FLAGGED FOR REVIEW: `mode`/`locale`/`refreshing` callbacks accepted for parity and not invoked, only document
edits emitting `onCodeChange` and `node.emit("codeChange", value)` - matches the reference component, which never
writes those models itself.

DECISION FLAGGED FOR REVIEW: `inventory.md` and `roadmap.md` not edited by the planner vs the roadmap sentence that the
planner records the new reference commit - the task page allows only this row's spec folder; no R21 reference path
changed since `b618a724`.
