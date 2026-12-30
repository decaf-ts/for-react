# REPORT - R21 code-editor

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **P2 (at the boundary)** for forks A, B, D and E and **P1 (minimal complete)** for fork C
(`evidence/PROPOSALS.md`).

- Fork A chose P2: a single internal `code-editor-loader.ts` owns the dynamic `import()` calls of the eight
  `@codemirror/*` packages and returns a typed module record or `null`; `DecafCodeEditor` calls it in an effect,
  mounts one `EditorView` with base extensions and mode/theme/aria-label compartments, and falls back to a native
  textarea when the load rejects. P1 (keep `@uiw/react-codemirror` statically) lost because the wrapper prevents
  lazy loading and the fallback, and keeps a hard dependency against POLICY P2/P3; P3 (a shared optional-vendor
  loader under `src/lib/`) lost because that tree is R16's and would be designed from one consumer.
- Fork B chose P2: the four reference SCSS rules live in CodeMirror `EditorView.theme()` on the mounted view; the
  Tailwind slots stay in the type-only `theme.ts`. P1 (entry CSS file plus `./code-editor/styles.css` export) lost
  because the package bundles entry styles only through touched shared scripts/exports and the root `styles.css`
  does not include entries; P3 (a theme adapter layer) lost for having one consumer.
- Fork C chose P1: add `@source "./code-editor/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and commit the
  regenerated `src/assets/core.css` in the final shared commit. P2 (per-entry compiled stylesheet) lost because it
  needs a new build step and export; P3 (do nothing) lost because the shipped `styles.css` is the zero-setup
  stylesheet and lacks the entry sizing and fallback utilities.
- Fork D chose P2: the full reference prop set with React callback names (`onCodeChange`, `onModeChange`,
  `onLocaleChange`, `onRefreshingChange`, `onListen`), `node?: IRgxNode` emitting `codeChange`, and a React 19 ref
  prop to `DecafCodeEditorHandle`; P1 (old minimal React props) lost on POLICY C6, and P3 (a generic editor hook)
  lost for having one consumer.
- Fork E chose P2: `registerCodeEditorComponents()` is an explicit idempotent export registering
  `ngx-decaf-code-editor` as `DecafCodeEditor` with `kind: "display"` through `RgxRenderingEngine`; P1 (side-effect
  registration in `index.ts`) lost on POLICY E2; P3 (build-time discovery) lost because the engine uses explicit
  registration.

DECISION FLAGGED FOR REVIEW: direct dynamic imports of the eight `@codemirror/*` packages with optional peer
dependencies vs keeping `@uiw/react-codemirror` as a static dependency - the reference contract requires lazy loading
and a native fallback, and POLICY P2/P3 make the vendor optional and entry-only.

DECISION FLAGGED FOR REVIEW: the reference component SCSS ported into CodeMirror `EditorView.theme()` vs an entry CSS
file and `./code-editor/styles.css` export - the package does not bundle entry CSS and the extra shared files are
outside component-only ownership.

DECISION FLAGGED FOR REVIEW: adding `@source "./code-editor/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and committing
regenerated `src/assets/core.css` (both in R05's scope) vs leaving entry utilities out of the shipped `styles.css` -
the zero-setup stylesheet omits `h-[var(--code-editor-height,160px)]`, `min-h-[var(--code-editor-min-height,160px)]`,
`resize-y`, `max-h-30` and `field-sizing-content` otherwise.

DECISION FLAGGED FOR REVIEW: moving the eight `@codemirror/*` packages to optional peers plus devDependencies and
dropping `@uiw/react-codemirror` in `package.json`/`package-lock.json` in the final shared commit vs leaving the
current hard dependencies - POLICY P3 requires optional peers and the wrapper is obsolete with direct dynamic imports.

DECISION FLAGGED FOR REVIEW: `mode`, `locale` and `refreshing` callbacks accepted for parity and not invoked; only
document edits emit `onCodeChange` and `node.emit("codeChange", value)` - matches the reference component, which never
writes those models itself.

DECISION FLAGGED FOR REVIEW: `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` and `roadmap.md`
are not edited by this planning run vs the roadmap sentence that the planner records the new reference commit - the
task page allows only this row's spec folder; no R21 reference path changed between `b618a724` and `80bb2db4`
(`evidence/reference-delta.md`).

DECISION FLAGGED FOR REVIEW: `tests/integration/agent/chat-artifact-panels.spec.tsx` (R17-owned test) receives only the
async wait its lazy CodeMirror mount needs under W2 vs leaving the R17 test untouched - `npm run test:all` renders the
agent artifact editor, so the synchronous `.cm-editor` assertion must await the lazy load.

## Throughput

- **Blocking first steps:** S1 (`theme.ts`, `register-code-editor.ts`, `public-api.ts`, `index.ts`) lands first
  because the component, loader, stories and specs import the theme contract and registration helper; inside S1 the
  order is theme -> loader -> component -> registration/public-api.
- **Independent workstreams:** after S1, S2 (lazy lifecycle, modes, controlled document) and the S3 theme/palette/i18n
  specs touch disjoint cases around the same single component file, so they run sequentially in one writer; S4 caller
  updates (`src/agent`, `demo`, integration specs) are disjoint from `src/code-editor/**` and the manifest/Tailwind
  shared changes are isolated in the final shared commit.
- **Shared mutable state:** W3 shared files (`package.json`, `package-lock.json`, `src/tailwind.lib.css`,
  `src/assets/core.css`) and the two caller trees are edited only in the final commit of the row, on top of the branch
  tip; concurrent R13-R15 work is not touched.
- **Smallest safe decomposition:** one implementer, four slices (S1-S4) with one commit per slice; one component file
  and one internal loader, no second writer needed.

## Complexity

- Score: 6
- Justification: one entry component rewritten to the for-angular contract with a new type-only theme, an internal
  lazy loader, an explicit registration helper, a story, two READMEs, 32 adapted component cases plus one theme parity
  spec, two caller updates and two caller test waits, a manifest change moving eight installed packages to optional
  peers, and a one-line Tailwind source extension with regenerated `core.css`; 5 one-way doors and 30 criteria, no
  data migration and no new dependency.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
`tests/integration/code-editor-demo.spec.tsx`, `tests/integration/agent/chat-artifact-panels.spec.tsx`, the five POLICY
S2 specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
`fa2-svg-sanitizer`), `tests/unit/engine/contract/**`, `tests/unit/hooks/**` and `tests/unit/services/**` guard the
public surface, component pattern, renderer/node emit bridge, services and security sinks; the new
`tests/unit/components/code-editor.spec.tsx` (32 cases) and `tests/unit/components/code-editor-theme-parity.spec.ts`
(1 case) guard the entry surface, registration, theme slots and reference parity, lazy CodeMirror mount and fallback,
modes, controlled sync and echo suppression, palette and accessibility behavior, caller updates, and the
manifest/Tailwind source. `checks.md` C21 is the added check whose proofs include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the uncommitted R13-R15 work in the working
tree (preserved, not altered); details in `evidence/baseline-gates.md`.

- `npm run lint` - exit 0
- `npx tsc --noEmit -p tsconfig.json` - exit 0
- Scoped Jest (`tests/unit/code-editor.spec.tsx`, `tests/integration/code-editor-demo.spec.tsx`) - 2 suites / 29 tests
  passed (2.479 s)
- `npm run test:all` - 315 suites / 3828 tests passed (107.692 s)
- `npm run test:circular` - exit 0 (`no circular dependency was found in your project.`)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357
  for-angular sources, 25 contracts`)
- Build-only gates (`build:prod`, `test:lib`, `build-storybook`) were not re-run by the planner because they write
  generated output outside the allowed R21 planning folder; the R15 completion report records them green on this same
  working tree.

No gate is red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/`
absent) exist in this checkout. Reference for-angular is `80bb2db4` (`DECAF-26_newForAngular` HEAD); no
`src/code-editor/` path changed from the roadmap pin `b618a724` (`evidence/reference-delta.md`).

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/code-editor/`:

- `plan.md` - 30 EARS criteria in 4 slices, 5 one-way doors, Shape with path/sequence drawing/`Data: none`, Surface
  `None`, Assumptions (13 rows including 7 flagged decisions), Differences from the source, Sources, Skills, Complexity
  (6) and Regression test (`required`).
- `checks.md` - 21 checks in 4 slices, fixed test counts (code-editor 32, parity 1), Coverage join (15 sets including
  the 30 acceptance criteria and 38 reference spec cases), Swept (9 dimensions), Handoff. `validate_checks.py`: 0
  errors, 5 warnings (lone command proofs for lint/tsc/build/grep, same class as R15's 5 warnings).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PROPOSALS.md`, `evidence/PLAN.md`.
- `IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md` - both dispatch prompts with the feature playbook steps copied as
  written, the `## Code map` (`First query: no index - use the paths below.`), the task's skills by path in read order,
  the `## Files to change` list and the component-only ownership table in the implementer prompt.

Planner validators: `validate_plan.py` exit 0 (0 errors, 0 warnings); `validate_checks.py` exit 0 (0 errors, 5
warnings). No code change, no commit, no push, no dependency install, no worktree, no other agent; R13-R15 preserved
(working-tree changes and unrelated files were not altered). Documented symbols: none (planning artifacts only; the
implementer will document `DecafCodeEditor`, `DecafCodeEditorProps`, `DecafCodeEditorHandle`, `CodeEditorMode`,
`ICodeEditorTheme`, `codeEditorTheme`, `ICodeEditorSyntaxTokens`, `codeEditorSyntaxTokens`, `loadCodeMirror` and
`registerCodeEditorComponents`).

Component-only file ownership is recorded in `evidence/PLAN.md`; shared manifest/Tailwind changes (`package.json`,
`package-lock.json`, `src/tailwind.lib.css`, `src/assets/core.css`) and the R17-owned agent integration test wait are
flagged above for review. Reference commit recorded: `80bb2db4`. Visual check scope: the implementer opens the
`DecafCodeEditor` stories in light and dark at 375 px and 1280 px and records the visual inspection in this report
with no committed screenshots.

## Implementer completion (R19-R21 shared integration)

R21's deferred shared phase (callers, manifest/Tailwind shared files, integration spec waits and gates):

- Callers `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` and `demo/pages/CodeEditorPage.tsx` were
  already on `DecafCodeEditor` in the working tree at integration start; verified with the C18 spec case and left as
  written.
- `package.json`: the eight `@codemirror/*` packages moved from `dependencies` to optional `peerDependencies`
  (`peerDependenciesMeta.<pkg>.optional: true`) and kept in `devDependencies`; `@uiw/react-codemirror` removed.
- `package-lock.json`: refreshed with `npm install --package-lock-only --offline --ignore-scripts` (no network, no
  `node_modules` change): the root package reflects the peer/dev move and the `@uiw/*` + `codemirror` meta entries leave
  the lock.
- `src/tailwind.lib.css`: added `@source "./code-editor/**/*.{ts,tsx}";`; `src/assets/core.css` regenerated with
  `npm run build:lib-css` (emits `h-\[var\(--code-editor-height\,160px\)\]`,
  `min-h-\[var\(--code-editor-min-height\,160px\)\]`, `resize-y`, `max-h-30`, `field-sizing-content`).
- `tests/integration/code-editor-demo.spec.tsx`: host selector `.dcf-code-editor-host`, formula class
  `dcf-code-editor-host--formula`, lazy-mount waits (`waitFor`) on all seven cases.
- `tests/integration/agent/chat-artifact-panels.spec.tsx`: awaits the lazy CodeMirror mount in the editable-code case.
- `tests/unit/components/code-editor.spec.tsx` C20: the assertion unescapes Tailwind's CSS selector escapes
  (`replace(/\\(.)/g, "$1")`) before matching the five utilities; the utilities were already present escaped. Test name
  and proof unchanged.

Proofs (verbatim):

- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/code-editor.spec.tsx
  tests/unit/components/code-editor-theme-parity.spec.ts` - `Test Suites: 11 passed, 11 total` /
  `Tests: 104 passed, 104 total` (shared run with the barcode and math row specs; 32 component cases + 1 parity case).
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/code-editor-demo.spec.tsx
  tests/integration/agent/chat-artifact-panels.spec.tsx` (with the barcode/math integration specs):
  `✓ renders the seeded transform snippet in code mode`, `✓ switches to formula mode from the mode selector`,
  `✓ mounts a real CodeMirror for editable code` - `Test Suites: 5 passed, 5 total` / `Tests: 39 passed, 39 total`.
- Guard run (`surface.spec.ts`, `rendering.spec.tsx`, `theme-contract.spec.tsx`, `layout-contract.spec.tsx`,
  `for-react-declaration-resolution.spec.ts` plus the five POLICY S2 specs): `Test Suites: 10 passed, 10 total` /
  `Tests: 81 passed, 81 total`.
- `npm run lint` - exit 0; `npx tsc --noEmit -p tsconfig.json` - exit 0; `npm run build:prod` - exit 0;
  `npm run test:lib` - `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`; `npm run test:circular` - exit 0
  (`no circular dependency was found in your project.`);
  `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`); `npm run build-storybook` - exit 0
  (`Storybook build completed successfully`).
- `npm run test:all` - 4 failing suites, all in the concurrent scrum rewrite in flight in the shared tree (listed in
  `../barcode/evidence/R19-R21-INTEGRATION.md`); no code-editor suite fails.
- `npm run build:demo` - exit 1 on the concurrent scrum rewrite (`Could not resolve "../src/scrum/scrum.css" from
  "demo/main.tsx"`); `demo/pages/CodeEditorPage.tsx` compiles.

Storybook visual check: opened the built Storybook (`storybook-static` served locally) for
`libraries-code-editor--default` and `libraries-code-editor--formula` at 375 px and 1280 px and
`libraries-code-editor--dark-mode` at 1280 px. The `.dcf-code-editor-host` renders the lazily mounted `.cm-editor`
(One Dark, line numbers and the compile-only red diagnostic in code mode; no line numbers and the `--formula` host
slot in formula mode), `.cm-content` carries the accessible name `Code editor`, and there is no horizontal page
overflow at either width. The dark story uses the repository's document-class decorator; the host's
`dcf-palette-dark` class is driven by the media service, and the surface stays One Dark by contract. No screenshots
committed.

R13-R15 preserved: concurrent R13-R15 and R24-R26 working-tree changes were not reverted, amended or edited.
React-inapplicable reference cases are listed in `evidence/R21-IMPLEMENT.md`.

Flagged decisions: see `../barcode/evidence/R19-R21-INTEGRATION.md`. Token report: implementer - not available
(harness exposes no input/output token report for this run). Documented symbols: none new (shared integration and
test/spec edits only; the callers were already documented).

STATUS: DONE
