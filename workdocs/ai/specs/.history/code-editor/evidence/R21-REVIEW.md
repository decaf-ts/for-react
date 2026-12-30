# R21 code-editor - independent review

**Reviewer prompt:** ai-memory page `prompts/for-react-r19-r21-review.md`, page_id
`01a2c855-b43d-7272-97d4-c031f4b95311`, `truncated: false`, `total_chars: 1878`.
**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd (working tree uncommitted).
**Scope reviewed:** the uncommitted R21 code-editor work (`src/code-editor/**`,
`tests/unit/components/{code-editor,code-editor-theme-parity}.spec.tsx`,
`tests/integration/{code-editor-demo,agent/chat-artifact-panels}.spec.tsx`, W2 callers
`src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` and
`demo/pages/CodeEditorPage.tsx`, shared `package.json`, `package-lock.json`,
`src/tailwind.lib.css`, `src/assets/core.css`) against `plan.md`, `checks.md`,
`REVIEWER-PROMPT.md`, `REPORT.md`, `evidence/R21-IMPLEMENT.md` and
`evidence/R19-R21-INTEGRATION.md`. Concurrent rows' files excluded from fault attribution.

**Code index:** `not used: no CodeGraph index (.codegraph/ absent) and no Graphify index
(graphify-out/ absent); callers checked with grep and diff: src/code-editor is imported only by
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx, demo/pages/CodeEditorPage.tsx,
tests/unit/components/{code-editor,code-editor-theme-parity}.spec.tsx and
tests/integration/{code-editor-demo,agent/chat-artifact-panels}.spec.tsx; no stale
CodeEditor/CodeEditorComponent/RgxCodeEditor reference remains outside the removed-alias
assertions.`

## Verdict

APPROVED

## Sensitive data

None found in the R21 diff, `REPORT.md`, `evidence/`, the specs or the new READMEs. Scanned for
credential/token/password/key/connection-string/private-key/PII patterns; the only hits were the
word "token" in syntax-token prose and "secrets" in the no-secrets rule text. No secret-allowlist
entry needed.

## Gates rerun at head (foreground, one heavy command at a time)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0, 7.8 s |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, 6.0 s |
| code-editor unit specs (`code-editor`, `code-editor-theme-parity`) | 2 suites / 33 tests passed (32 / 1), 1.2 s |
| `tests/integration/code-editor-demo.spec.tsx` + `agent/chat-artifact-panels.spec.tsx` | 2 suites / 20 tests passed; code-editor demo 7/7, ChatArtifactEditor case 1/1 with the lazy `waitFor` |
| surface/theme-contract/rendering guards | green in `npm run test:all` |
| POLICY S2 specs | green in `npm run test:all` (all 5 suites) |
| `npm run test:circular` | exit 0, `no circular dependency was found` |
| `check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| `npm run build:prod` | exit 0, 22.9 s |
| `npm run test:lib` | exit 0, `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` (count grew from the recorded 13/12/50 because the concurrent camera/scanner/terminal rows landed after the row report) |
| `npm run build-storybook` | exit 0, `Storybook build completed successfully`, 17.4 s |
| `npm run build:demo` | exit 0, `built in 19.17s`, 19.3 s (was exit 1 on the concurrent scrum rewrite in the row report; fixed at head) |
| `npm run test:all` | exit 0, 354 suites / 3929 tests passed, 131 s (was 4 failing suites in the concurrent scrum rewrite at the row report; green at head) |

## Landing doors and criteria verification

- **Door 1 (entry surface):** `src/code-editor/public-api.ts` exports the nine symbols
  (`DecafCodeEditor`, `DecafCodeEditorProps`, `DecafCodeEditorHandle`, `CodeEditorMode`,
  `ICodeEditorTheme`, `codeEditorTheme`, `ICodeEditorSyntaxTokens`, `codeEditorSyntaxTokens`,
  `registerCodeEditorComponents`); `CodeEditor.tsx` deleted; no `CodeEditor`/`CodeEditorComponent`/
  `RgxCodeEditor` alias; `index.ts` re-exports with no import side effect.
- **Door 2 (component API/ref/emit):** `DecafCodeEditorProps` carries the reference props,
  defaults and unions plus `node`, `onCodeChange`, `onModeChange`, `onLocaleChange`,
  `onRefreshingChange`, `onListen` and the React 19 `ref` to `DecafCodeEditorHandle`
  (`editor`, `state`, `view`, `focus()`); document edits call `onCodeChange(fullDocument)` and
  `node.emit("codeChange", fullDocument)` from both the CodeMirror update listener and the
  fallback textarea; `useId` uid fallback; no `forwardRef`.
- **Door 3 (theme contract):** `theme.ts` is type-only imports and exports `host`, `hostSized`,
  `hostFormula`, `fallback`, `fallbackFormula` and the three syntax classes
  (`text-primary-300`, `text-error-300`, `text-gray-400`); the reference SCSS rules live in
  `EditorView.theme()` (`height: 100%`, monospace stack, `var(--text-sm)`, transparent 2px focus
  outline with -2px offset, formula min-height and nowrap scroller); `codeEditorTheme` and
  `codeEditorSyntaxTokens` deep-equal the reference at `80bb2db4` (parity spec passes).
- **Door 4 (lazy vendor boundary):** `code-editor-loader.ts` is the only module with dynamic
  imports of the eight `@codemirror/*` packages; no static import in `src/code-editor/**`
  (the only `@codemirror` import lines are type-only `import type`/`import(...)` annotations);
  failed or empty load yields `null` and renders the native `textarea.dcf-code-editor-fallback`
  with rows 8 / 1, `field-sizing-content` in formula mode and the same emit path;
  `package.json` declares the eight packages as optional peers plus devDependencies and removes
  `@uiw/react-codemirror`; `package-lock.json` refreshed offline (root deps moved, `@uiw` and
  `codemirror` meta entries gone).
- **Door 5 (registration):** `registerCodeEditorComponents()` registers
  `ngx-decaf-code-editor` as `DecafCodeEditor` with `kind: "display"`, idempotent, no import side
  effect.
- **Shared styling:** `src/tailwind.lib.css` has `@source "./code-editor/**/*.{ts,tsx}";`;
  regenerated `src/assets/core.css` carries `h-\[var\(--code-editor-height\,160px\)\]`,
  `min-h-\[var\(--code-editor-min-height\,160px\)\]`, `resize-y`, `max-h-30` and
  `field-sizing-content`; C20 spec unescapes Tailwind selector escapes before matching (flagged
  decision, utilities are present escaped).
- **Callers:** `ChatArtifactEditor.tsx` and `demo/pages/CodeEditorPage.tsx` import and render
  `DecafCodeEditor`; integration specs wait for the lazy CodeMirror mount; the R17-owned
  `chat-artifact-panels.spec.tsx` diff is only the async `waitFor` + `async` on the editable-code
  case.

## Live scenario (built Storybook served on loopback, Chromium via Playwright MCP)

`npm run build-storybook` exit 0, served `storybook-static` with a loopback-only
`python3 -m http.server 6173 --bind 127.0.0.1` (stopped by PID afterward). No console errors.

- `libraries-code-editor--default` (1280 px; `review-head-code-editor-default-1280.png`):
  `.cm-editor` mounts lazily inside `.dcf-code-editor-host` with `hostSized` classes, gutters on,
  `.cm-content` accessible name `Code editor`, no overflow.
- `libraries-code-editor--code-with-syntax-error` (1280 px;
  `review-head-code-editor-syntax-error-1280.png`): malformed `return $input.value * ;` renders
  one red lint range + gutter error marker and the red diagnostic, no crash.
- `libraries-code-editor--formula` (375 px; `review-head-code-editor-formula-375.png`):
  host carries `dcf-code-editor-host--formula`, no gutters, zero lint ranges, content
  `$input.value > 0`, no overflow.
- `libraries-code-editor--dark-mode` (375 px; `review-head-code-editor-dark-375.png`):
  One Dark surface, accessible name intact, no overflow.

## Findings

### Minor (non-refusing)

1. **Root `README.md` still documents the removed `@uiw/react-codemirror` stack.** The subpath
   list says "CodeMirror 6 code/formula editor built on `@uiw/react-codemirror`"; the package
   now loads the eight `@codemirror/*` packages directly and drops the wrapper. Flagged for
   review and assigned to R33 (root-docs rebuild); `src/code-editor/README.md` and the component
   README are current. Left unedited because R33 owns that file.

### External (concurrent working tree, not R21)

- `npm run test:lib` reports 16 esm / 15 cjs / 62 declared targets against the recorded
  13 / 12 / 50; the difference is the concurrent camera/scanner/terminal rows that landed after
  the row report. All probes pass.
- `npm run test:all` and `npm run build:demo` are green at head after the concurrent scrum
  rewrite landed its fix; the row report's failures were external and are superseded.

## Flagged decisions spot-check

- Direct lazy CodeMirror vs `@uiw`: no static `@codemirror` import, `@uiw/react-codemirror`
  gone. Holds.
- `EditorView.theme()` vs entry CSS: rules installed through `EditorView.theme()`; no
  `./code-editor/styles.css` export. Holds.
- `src/tailwind.lib.css` + regenerated `src/assets/core.css`: `@source` and the escaped utilities
  present. Holds.
- Manifest move to optional peers + lock refresh: verified in `package.json`/`package-lock.json`.
  Holds.
- Accepted-unused model callbacks (`onModeChange`, `onLocaleChange`, `onRefreshingChange`,
  `onListen`) are consumed as `void` and documented; only `onCodeChange`/`codeChange` emit.
  Holds.
- Inventory/roadmap not edited: allowed by the task; reference delta empty. Holds.
- Agent integration wait: only the `waitFor` change in the R17-owned spec. Holds.
- C20 spec unescape of Tailwind selector escapes: utilities are present escaped in `core.css`;
  test intent unchanged. Holds.

## Documented symbols

No code symbol changed by the reviewer. The row documents `DecafCodeEditor`,
`DecafCodeEditorProps`, `DecafCodeEditorHandle`, `CodeEditorMode`, `ICodeEditorTheme`,
`codeEditorTheme`, `ICodeEditorSyntaxTokens`, `codeEditorSyntaxTokens`, `CodeMirrorModules`,
`loadCodeMirror`, `registerCodeEditorComponents` and the callers' JSDoc.

## Tokens

- reviewer: not available (harness exposes no token report for this run)

APPROVED

STATUS: DONE
