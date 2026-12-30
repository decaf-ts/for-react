# R19-R21 shared integration evidence

- Task source: ai-memory page `prompts/for-react-r19-21-integration.md`
  (`page_id: 01a2c778-627e-7487-8f1a-9ca52b81d695`, not truncated).
- Work folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, branch `DECAF-895_newForReact`.
- Code index: no index - `.codegraph/` and `graphify-out/` are absent in this checkout; located symbols through the
  row plans and direct grep/reads.
- Token report: implementer - not available (this harness exposes no input/output token report for the run).

## Scope executed

Shared integration finishing R19 barcode, R20 math and R21 code-editor while preserving concurrent R13-R15 and
R24-R26 working-tree work. No commit, push, dependency install, worktree, delegation or secrets.

### R19 barcode

- `demo/pages/BarcodePage.tsx`: migrated to `DecafBarcode` (`value={payload.trim()}`, `type={symbology}`,
  `options={{ scale }}`, `className="barcode-page__canvas"`, `label={translate("barcode.preview_aria")}`); the
  synchronous `renderBarcodeSvg` `useMemo` removed; payload/symbology/scale/reset controls and `barcode-chars` kept;
  file/module/component JSDoc updated to the new API.
- `tests/integration/barcode-demo.spec.tsx`: async `waitFor` on the validated SVG, `.barcode-page__canvas svg` inside
  `[role="img"]`, `component.barcode.*` catalog keys in the test cache, empty/error states now owned by
  `DecafBarcode`; proof names match `checks.md` C15 (the empty case renamed to `shows the empty state for an empty
  payload`).
- No R19 shared config edit was needed (`./barcode` stays the ESM-only import condition; no barcode CSS).

### R20 math

- `package.json`: added `"./math/styles.css": "./lib/math/styles.css"` beside `"./math"`.
- `scripts/bundle-styles.mjs`: appended the `src/math` -> `lib/math/styles.css` bundle call; build log:
  `[bundle-styles] wrote lib/math/styles.css from 2 stylesheets`.
- `demo/pages/MathPage.tsx`: `DecafMathInput` from `../../src/math` with `value`, `placeholder`, `disabled` and
  `onValueChange={setValue}` (legacy `onChange` prop removed).
- `tests/unit/styling/styles-bundle.spec.ts`: fixture `ENTRIES` gained `math` (bundle script now expects `src/math`).

### R21 code-editor

- Callers `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` and `demo/pages/CodeEditorPage.tsx` were
  already on `DecafCodeEditor` in the working tree at integration start; verified against the C18 spec case.
- `package.json`: eight `@codemirror/*` packages moved from `dependencies` to optional `peerDependencies`
  (`peerDependenciesMeta` optional true) and kept in `devDependencies`; `@uiw/react-codemirror` removed.
- `package-lock.json`: refreshed with `npm install --package-lock-only --offline --ignore-scripts` (no network, no
  `node_modules` write); root package reflects the move and the `@uiw/*` / `codemirror` meta entries leave the lock.
- `src/tailwind.lib.css`: added `@source "./code-editor/**/*.{ts,tsx}";`; `src/assets/core.css` regenerated with
  `npm run build:lib-css` (contains the escaped utilities `h-\[var\(--code-editor-height\,160px\)\]`,
  `min-h-\[var\(--code-editor-min-height\,160px\)\]`, `resize-y`, `max-h-30`, `field-sizing-content`).
- `tests/integration/code-editor-demo.spec.tsx`: host selector `.dcf-code-editor-host`, formula class
  `dcf-code-editor-host--formula`, lazy-mount `waitFor` in all seven cases.
- `tests/integration/agent/chat-artifact-panels.spec.tsx`: editable-code case awaits the lazy CodeMirror mount.
- `tests/unit/components/code-editor.spec.tsx` C20: unescapes Tailwind selector escapes (`replace(/\\(.)/g, "$1")`)
  before matching the five utilities; name, count and proof unchanged.

## Changed files (this run)

- `package.json`
- `package-lock.json`
- `scripts/bundle-styles.mjs`
- `src/tailwind.lib.css`
- `src/assets/core.css` (regenerated)
- `demo/pages/BarcodePage.tsx`
- `demo/pages/MathPage.tsx`
- `tests/integration/barcode-demo.spec.tsx`
- `tests/integration/code-editor-demo.spec.tsx`
- `tests/integration/agent/chat-artifact-panels.spec.tsx`
- `tests/unit/components/code-editor.spec.tsx`
- `tests/unit/styling/styles-bundle.spec.ts`
- `workdocs/ai/specs/features/{barcode,math,code-editor}/REPORT.md`
- `workdocs/ai/specs/features/barcode/evidence/R19-R21-INTEGRATION.md`

## Proofs (verbatim)

### Affected integration specs

Command:
`NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/barcode-demo.spec.tsx tests/integration/code-editor-demo.spec.tsx tests/integration/agent/chat-artifact-panels.spec.tsx tests/integration/math-packaging.spec.ts tests/integration/barcode-packaging.spec.ts`

```text
  Barcode demo page — end to end
    ✓ renders the default DataMatrix payload as validated SVG
    ✓ re-renders the SVG when the payload changes
    ✓ re-renders the SVG when the symbology changes
    ✓ shows the empty state for an empty payload
    ✓ shows the error state when the payload cannot be encoded
    ✓ reflects the requested scale and restores the defaults on reset
  math packaging
    ✓ declares ./math as a dual ESM+CJS export
    ✓ declares and bundles the ./math/styles.css entry
    ✓ keeps the mathlive require inside the component body, never at top level
    ✓ resolves ./math through plain-node ESM and exposes the new exports
    ✓ loads ./math through plain-node CJS without evaluating mathlive
    ✓ resolves mathlive to the import-only SSR entry for the node condition
    ✓ resolves mathlive from CJS via the default/require condition
    ✓ server-renders the inert math-field host without evaluating mathlive
  CodeEditor demo page — end to end
    ✓ renders the seeded transform snippet in code mode
    ✓ updates the counters and last-emission panel after an edit
    ✓ switches to formula mode from the mode selector
    ✓ loads the Formula snippet and switches mode and code
    ✓ loads the Filter snippet in code mode with a valid status
    ✓ reports a syntax error for malformed code without throwing
    ✓ resets mode, document, counters, and last emission
  ChatArtifactEditor
    ✓ mounts a real CodeMirror for editable code
  barcode packaging
    ✓ declares ./barcode as an ESM-only import condition
    ✓ resolves ./barcode to the ESM bundle and exposes exactly the seven public exports
    ✓ loads @bwip-js/browser lazily on the first renderBarcodeSvg call only

Test Suites: 5 passed, 5 total
Tests:       39 passed, 39 total
```

### Row unit specs

Command:
`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/code-editor.spec.tsx tests/unit/components/code-editor-theme-parity.spec.ts tests/unit/components/math-input.spec.tsx tests/unit/components/math-contract.spec.tsx tests/unit/components/math-theme-parity.spec.ts tests/unit/math-ssr.spec.tsx tests/unit/components/barcode.spec.tsx tests/unit/barcode-renderer.spec.ts tests/unit/barcode.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/unit/barcode-theme-parity.spec.ts`

```text
Test Suites: 11 passed, 11 total
Tests:       104 passed, 104 total
```

### Guards and POLICY S2 specs

Command:
`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx tests/integration/for-react-declaration-resolution.spec.ts tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`

```text
Test Suites: 10 passed, 10 total
Tests:       81 passed, 81 total
```

### Bundle fixture spec

Command: `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/styling/styles-bundle.spec.ts`

```text
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
```

### Gates

- `npm run lint` - exit 0 (`LINT_EXIT:0`).
- `npx tsc --noEmit -p tsconfig.json` - exit 0 (`TypeScript: No errors found`). A first run reported 6 TS2307 errors
  in the concurrent `src/scrum/public-api.ts` / `src/scrum/register-scrum.ts` while that delegate was mid-write; the
  retry was clean and no R19-R21 file was ever implicated.
- `npm run build:prod` - exit 0; tail:
  `[bundle-styles] wrote lib/math/styles.css from 2 stylesheets`, `[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)`.
- `npm run test:lib` - exit 0: `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`.
- `npm run test:circular` - exit 0 (`no circular dependency was found in your project.`).
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`).
- `npm run build-storybook` - exit 0 (`Storybook build completed successfully`).
- `npm run test:all` - exit 1: `Test Suites: 4 failed, 321 passed, 325 total` / `Tests: 12 failed, 3605 passed, 3617 total`.
  Failing suites: `tests/unit/components/scrum-backlog.spec.tsx`, `tests/unit/styling/styles-bundle.spec.ts`,
  `tests/unit/scrum-subpath-isolation.spec.ts`, `tests/integration/scrum-packaging.spec.ts`. The styles-bundle failure
  was caused by the new `math` bundle call in a fixture lacking `src/math` and is fixed (passes standalone above). The
  three scrum suites assert the pre-rewrite scrum surface/CSS while the concurrent scrum delegate's rewrite is still
  in flight in the shared tree (`src/scrum/public-api.ts` exports 9 new symbols, old tests expect 8 legacy symbols;
  `src/scrum/scrum.css` deleted); no R19-R21 suite fails.
- `npm run build:demo` - exit 1: `error during build: Could not resolve "../src/scrum/scrum.css" from "demo/main.tsx"`
  (`demo/main.tsx:9` still imports the CSS file the concurrent scrum rewrite deleted; `demo/main.tsx` is not a
  R19-R21 file and was left untouched).

### Storybook visual check

Served `storybook-static` locally and inspected in Playwright:

- barcode `entries-barcode--default` and `entries-barcode--dark-mode` at 375 px and 1280 px: one
  `[role="img"] svg` (160x160, `viewBox`-sized) inside `.dcf-barcode`, accessible label `Barcode`, no horizontal page
  overflow; dark story uses the repo document-class decorator and keeps the contract-forced white background.
- code-editor `libraries-code-editor--default`, `--formula` at 375 px and 1280 px, `--dark-mode` at 1280 px:
  `.dcf-code-editor-host` mounts `.cm-editor` lazily (One Dark, line numbers + compile-only diagnostic in code mode;
  no line numbers and `--formula` host slot in formula mode), `.cm-content` aria-label `Code editor`, no page
  overflow.
- math `libraries-math-math-input--default` at 375 px and 1280 px, `--dark-mode` at 1280 px: `<math-field>` defined
  and holding the story value, formula and toggle buttons centered, dark palette classes present in the dark story,
  no page overflow.
- No screenshots committed; temporary screenshots in `.playwright-mcp/` were deleted.

## Flagged decisions

DECISION FLAGGED FOR REVIEW: changed `tests/unit/components/code-editor.spec.tsx` C20 to unescape Tailwind CSS escapes
before matching the five utilities vs forcing an unescaped string into `core.css` - Tailwind 4 minifies arbitrary
utilities as escaped selectors (`h-\[var\(--code-editor-height\,160px\)\]`); the utilities are shipped and the test
intent is kept unchanged.

DECISION FLAGGED FOR REVIEW: added `math` to `ENTRIES` in `tests/unit/styling/styles-bundle.spec.ts` vs reverting the
math bundle in `scripts/bundle-styles.mjs` - the script now bundles `src/math` as required by plan AC14/C12, so the
shared fixture must provide the directory.

DECISION FLAGGED FOR REVIEW: refreshed `package-lock.json` with `npm install --package-lock-only --offline --ignore-scripts`
vs hand-editing the lock - the R21 implementer prompt names this exact refresh and it performs no network access and
no `node_modules` change; the integration prompt's no-install rule was read as no dependency installation.

DECISION FLAGGED FOR REVIEW: `tests/integration/barcode-demo.spec.tsx` now asserts `DecafBarcode`'s internal empty and
error states (`component.barcode.*` keys) and names the empty case `shows the empty state for an empty payload`
(checks.md proof name) instead of the old `clears the preview for an empty payload` - the migrated page renders
`DecafBarcode`, which owns those states.

DECISION FLAGGED FOR REVIEW: barcode dark story and code-editor dark story keep the repository's document-class
decorator; the components read dark mode from the media service, so the probes showed no `dcf-palette-dark` on the
component host in those stories (the code-editor surface is statically One Dark and the barcode keeps its white
background by contract). Left as written by the row implementers; component specs prove the media-service toggle.

DECISION FLAGGED FOR REVIEW: root `README.md` still documents the removed `<Barcode>` and `<MathInput>` symbols -
the row plans keep the root docs under R33; `src/{barcode,math,code-editor}/README.md` are current.

DECISION FLAGGED FOR REVIEW: `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` and
`demo/pages/CodeEditorPage.tsx` were already migrated to `DecafCodeEditor` in the shared working tree when this run
started; no new edit was made to them beyond verifying the C18 spec case.

DECISION FLAGGED FOR REVIEW: `npm run test:all` (3 scrum suites) and `npm run build:demo` (`demo/main.tsx` importing
the deleted `src/scrum/scrum.css`) fail on the concurrent scrum rewrite's in-flight files; they were preserved and
reported instead of edited.

## Documented symbols

- `demo/pages/BarcodePage.tsx`: `BarcodePage` JSDoc and file header updated to `DecafBarcode`/`BarcodeTypes`.
- Other edits were shared configuration, test/spec files and generated CSS; no new public symbol.

## Tokens

- implementer: not available (harness exposes no input/output token report for this run)

STATUS: BLOCKED - `npm run test:all` and `npm run build:demo` exit non-zero on the concurrent R24-R26 scrum rewrite in flight in the shared tree (3 scrum suites assert the pre-rewrite 8-symbol surface/CSS; `demo/main.tsx:9` imports the deleted `src/scrum/scrum.css`); all R19-R21 specs, lint, tsc, build:prod, test:lib, test:circular, check-program and build-storybook pass and those concurrent files were preserved untouched per the task.
