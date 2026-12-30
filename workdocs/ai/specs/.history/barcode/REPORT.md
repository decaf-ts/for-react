# REPORT - R19 barcode

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all three shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: port the reference renderer folder
  `src/barcode/barcode-renderer/{constants.ts,types.ts,interfaces.ts,barcode-renderer.ts,README.md}` with read-only
  allowlist sets, typed `BarcodeOverrides`, `ValidationError`, white background forced last, padding raised to at least 1,
  and async `renderBarcodeSvg`/`createBarcodeContainer` that load `@bwip-js/browser` with a lazy dynamic `import()` on
  first render. P1 (keep the one-file sync static-import renderer) lost: it keeps the ~1 MB encoder on the entry graph
  and contradicts the reference contract and the for-angular 2026-11-26 decision; P3 (a generic lazy-SVG abstraction)
  lost: one consumer, speculative reuse and a cross-entry shared module outside `scopes.json`.
- Fork B chose P2: `DecafBarcode` follows the reference DOM pipeline - effect clears container/error, async
  `renderBarcodeSvg`, own `validateBarcodeSvg` gate, `DOMParser` `text/html`, single SVG-namespace root, `importNode`,
  `viewBox` sizing, `replaceChildren`, stale flag, translated `role="alert"` error with `onRenderError` and
  `node.emit("renderErrorEvent", message)`, `DecafEmptyState` for empty values, no HTML string sink. P1 (keep
  `dangerouslySetInnerHTML`) lost: the reference forbids the HTML string sink and the browser DOM root check is the
  contract; P3 (a shared `useValidatedSvg` hook) lost: one consumer and a shared module outside R19 ownership.
- Fork C chose P2: `DecafBarcode` with the reference prop names/defaults, `theme`, `node`, `onRenderError`, `uid` from
  `useId` (C9), no `Barcode`/`BarcodeComponent` alias (W6), explicit `registerBarcodeComponents()` calling
  `RgxRenderingEngine.registerComponent("ngx-decaf-barcode", DecafBarcode, { kind: "display" })` with no import side
  effect (E2/E3), and a public API of seven runtime names plus types. P1 (keep the old `Barcode` names and alias) lost:
  AD-015, C6, W6 and the `@Dynamic()` tag contract; P3 (a shared entry-registration convention in `src/lib/shared`) lost:
  outside R19 ownership and program-wide scope.

DECISION FLAGGED FOR REVIEW: R19 planned and built in parallel with R16 (roadmap lists R19 depends on R16) vs waiting
for R16 - R19 has no logical dependency on R16: it touches only `src/barcode/**`, its specs and the barcode demo
call-site; every composed library piece, i18n key, export-map entry and the optional `@bwip-js/browser` peer already
exist at the base commit, and the owner explicitly authorizes waiting-free parallel component rows.

DECISION FLAGGED FOR REVIEW: `DecafBarcode` calls `validateBarcodeSvg` on the encoder output itself before parsing
(reference relies only on `renderBarcodeSvg`'s internal validation) vs the reference single gate - keeps the for-react
SAA-1915 AC#2 `barcode-sink-gate` spec (POLICY S2) meaningful after the `dangerouslySetInnerHTML` sink is removed and
adds defense in depth; the validator is idempotent on valid markup.

DECISION FLAGGED FOR REVIEW: async `renderBarcodeSvg`/`createBarcodeContainer` with a lazy dynamic `@bwip-js/browser`
import, forced white background and minimum padding 1 (reference; for-angular owner decision 2026-11-26) vs the current
synchronous static import with free background/padding overrides - the reference is the program's source of behaviour,
POLICY P2 loads heavy vendors lazily, and no consumer outside Demo/tests/README uses the old API.

DECISION FLAGGED FOR REVIEW: `DecafBarcode` replaces `Barcode`/`BarcodeComponent` with no alias, React props follow E8
(`onRenderError` + `node.emit("renderErrorEvent")`, `node` handle instead of Angular `handlers`/`events` model signals,
`uid` from `useId` per C9), and registration is an explicit `registerBarcodeComponents()` export (E2) instead of the
Angular `@Dynamic()` side effect - AD-015, W6, C9 and E2/E3.

DECISION FLAGGED FOR REVIEW: `demo/pages/BarcodePage.tsx` receives a minimal import/call migration to `DecafBarcode`
(R33 owns the demo rebuild) vs leaving the demo and its integration spec on the removed symbol - W2 requires updating
callers of a renamed/removed symbol and W5 keeps the branch green at every commit.

## Throughput

- **Blocking first steps:** S1 (renderer folder: constants, types, interfaces, async helpers, README) lands first
  because the component consumes `renderBarcodeSvg`, `BarcodeTypes` and `BarcodeRenderOptions`; S2 (component, theme,
  stories, registration, entry surface) lands next because the specs, demo call-site and packaging spec consume
  `DecafBarcode` and the seven runtime exports; S3 (demo call-site, integration specs, READMEs, gates) closes the row.
- **Independent workstreams:** none after S1 within one implementer; the renderer folder and the component folder are
  disjoint after S1 and could run with a second implementer, but the task keeps a single thread. The integration specs
  and the demo call-site wait for S2.
- **Shared mutable state:** no W3 shared file is touched. `src/barcode/public-api.ts` and `src/barcode/index.ts` have a
  single writer in S2; `demo/pages/BarcodePage.tsx` is R33-owned and edited once in S3 for the import/call migration
  only; all other paths are disjoint from the concurrent R13-R15 work.
- **Smallest safe decomposition:** one implementer, three slices matching `checks.md` (S1 renderer, S2 component/surface,
  S3 integration/gates), one commit per slice, fixed test names and counts (renderer 20, component 16, probe 10, sink 3,
  parity 1, demo 6, packaging 5).

## Complexity

- Score: 6
- Justification: one React component (`DecafBarcode`) with theme, README, story and spec; the barcode renderer rewritten
  into the four reference modules with async lazy encoder loading, enforced white background and quiet zone, read-only
  allowlists and typed options; entry surface, explicit registration and removal of the old component/renderer/alias with
  a minimal demo call-site migration; five unit spec files (two new) and two integration specs adapted, including the
  SAA-1630 and SAA-1915 security gates and the packaging lazy-load probe; no dependency, data migration or W3 shared
  file change.

## Regression test

required: the existing `tests/unit/barcode-renderer.spec.ts`, `tests/unit/barcode.spec.tsx`,
`tests/unit/barcode-sink-gate.spec.tsx`, `tests/integration/barcode-demo.spec.tsx` and
`tests/integration/barcode-packaging.spec.ts` guard the renderer validation/security/output contract, the SAA-1630
payload chain, the SAA-1915 component gate, the demo integration and the ESM-only lazy packaging contract; the new
`tests/unit/components/barcode.spec.tsx` and `tests/unit/barcode-theme-parity.spec.ts` guard the component contract,
folder/theme/stories/registration and the reference theme parity; the five POLICY S2 specs (`security-f2-html-sinks`,
`security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`) guard the sanitizer and URL
sinks; `npm run build:prod && npm run test:lib`, `npm run build-storybook` and `npm run build:demo` guard the emitted
package surface, the stories and the migrated demo. `checks.md` C17 is the added check whose proofs include those guard
specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the R13-R15 work preserved in the working
tree; details in `evidence/baseline-gates.md`.

- `npx tsc --noEmit -p tsconfig.json` - exit 0
- Scoped ESLint (`src/barcode`, the barcode specs and `demo/pages/BarcodePage.tsx`) - exit 0, `ESLint: No issues found`
- Scoped Jest (3 barcode unit suites) - 3 suites / 226 tests passed (1.796 s)
- Scoped Jest (barcode demo + packaging) - 2 suites / 11 tests passed (2.456 s)
- POLICY S2 sibling specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `fa1-empty-state-xss`,
  `fa2-svg-sanitizer`) - 4 suites / 41 tests passed (1.197 s)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357
  for-angular sources, 25 contracts`)
- Full `npm run lint`, `npm run test:all` and the build-only gates were not re-run by the planner (concurrent delegates
  on the shared tree; build commands write generated output outside the planning folder) - the implementer runs every
  row gate.

## Live scenario

Pass predicate: on the migrated demo page (or the `DecafBarcode` stories), a non-empty payload renders exactly one
`<svg>` with `viewBox` plus width/height inside the `role="img"` container with the translated accessible label; an empty
or whitespace payload renders the shipped `component.barcode.empty` empty state and no SVG; a payload over 4096
characters or an invalid GS1 payload renders the translated `component.barcode.error` `role="alert"`, no SVG, and emits
one render-error message; switching symbology or scale replaces the SVG; no HTML string sink write occurs. On the spec
route this is covered by `checks.md` C11, C13 and C15.

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/barcode/`:

- `plan.md` - 21 EARS criteria in 3 slices, 5 one-way doors, Shape with path/drawing/Data: none/state diagram, Surface
  `None`, Assumptions (4 flagged decisions, 5 confirmed), Differences from the source, Sources, Skills, Complexity (6)
  and Regression test (`required`). `validate_plan.py`: exit 0 (0 errors, 0 warnings).
- `checks.md` - 17 checks in 3 slices, fixed test names and counts (renderer 20, component 16, probe 10, sink 3, parity 1,
  demo 6, packaging 5), Coverage join (15 sets including the 21 acceptance criteria), Swept (9 dimensions), Handoff.
  `validate_checks.py`: exit 0 (0 errors, 7 warnings - lone command proofs for the grep and gate commands, same class
  as prior rows).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md` and `REVIEWER-PROMPT.md` - feature playbook steps copied as written, the fixed test names, the
  `## Files to change` list (24 paths, 3 deletions) and the `## Code map` with
  `First query: no index - use the paths below.` (no Graphify/CodeGraph index).
- Dependency check: R19 has no logical dependency on R16 (flagged); the R13-R15 working-tree work stays untouched.
- Reference: for-angular `80bb2db4`; `src/barcode/` unchanged from the roadmap pin `b618a724`; inventory not edited
  (flagged, no reference change).
- No code change, no commit, no push, no dependency install, no worktree, no other agent; only this spec folder was
  created. Documented symbols: none (planning artifacts only; the implementer will document the renderer helpers,
  constants, types, `DecafBarcode`, `barcodeTheme` and `registerBarcodeComponents`).

## Implementer completion (R19-R21 shared integration)

R19's shared integration (component-only run had deferred the caller migration and demo spec):

- `demo/pages/BarcodePage.tsx` migrated to `DecafBarcode` (imports `DecafBarcode`, `BarcodeTypes`, `type BarcodeType`;
  renders `<DecafBarcode value={payload.trim()} type={symbology} options={{ scale }} className="barcode-page__canvas"
  label={translate("barcode.preview_aria")} />`; keeps payload, symbology, scale and reset controls and the
  `barcode-chars` count; no direct `renderBarcodeSvg` call; JSDoc updated).
- `tests/integration/barcode-demo.spec.tsx` adapted to the async `DecafBarcode` render and its internal empty/error
  states with the six fixed proof names; the test catalog supplies `component.barcode.*`.
- The R19 component, renderer, probe, sink-gate, parity and packaging specs were already complete and stay green;
  `package.json`, `scripts/bundle-styles.mjs` and `src/tailwind.lib.css` needed no R19 change (`./barcode` stays the
  ESM-only import condition; no R19 tailwind source).

Proofs (verbatim):

- `NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/barcode-demo.spec.tsx`:
  `✓ renders the default DataMatrix payload as validated SVG`, `✓ re-renders the SVG when the payload changes`,
  `✓ re-renders the SVG when the symbology changes`, `✓ shows the empty state for an empty payload`,
  `✓ shows the error state when the payload cannot be encoded`, `✓ reflects the requested scale and restores the
  defaults on reset` - `Test Suites: 5 passed, 5 total` / `Tests: 39 passed, 39 total` (shared run with the math and
  code-editor integration specs).
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/barcode.spec.tsx
  tests/unit/barcode-renderer.spec.ts tests/unit/barcode.spec.tsx tests/unit/barcode-sink-gate.spec.tsx
  tests/unit/barcode-theme-parity.spec.ts` plus the math and code-editor row specs:
  `Test Suites: 11 passed, 11 total` / `Tests: 104 passed, 104 total`.
- `tests/integration/barcode-packaging.spec.ts` - `Test Suites: 5 passed, 5 total` (after `npm run build:prod`).
- `grep -q "DecafBarcode" demo/pages/BarcodePage.tsx` - exit 0; `! grep -q "renderBarcodeSvg" demo/pages/BarcodePage.tsx` - exit 0.
- POLICY S2 specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
  `fa2-svg-sanitizer`) - all green in the 10-suite/81-test guard run.
- `npm run lint` - exit 0; `npx tsc --noEmit -p tsconfig.json` - exit 0; `npm run test:circular` - exit 0
  (`no circular dependency was found in your project.`); `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` -
  exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`); `npm run build:prod` - exit 0;
  `npm run test:lib` - `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`; `npm run build-storybook` -
  exit 0 (`Storybook build completed successfully`).
- `npm run test:all` - 4 failing suites, all in the concurrent scrum rewrite in flight in the shared tree
  (`tests/unit/components/scrum-backlog.spec.tsx`, `tests/unit/scrum-subpath-isolation.spec.ts`,
  `tests/integration/scrum-packaging.spec.ts`, plus `tests/unit/styling/styles-bundle.spec.ts` until its bundle
  fixture gained `math`; after that fix the styles-bundle suite passes). No barcode/math/code-editor suite fails.
- `npm run build:demo` - exit 1: `Could not resolve "../src/scrum/scrum.css" from "demo/main.tsx"` - the concurrent
  scrum rewrite deleted `src/scrum/scrum.css`; `demo/main.tsx` is another row's file and was not touched.

Storybook visual check: opened the built Storybook (`storybook-static` served locally) for `entries-barcode--default`
and `entries-barcode--dark-mode` at 375 px and 1280 px. Exactly one `[role="img"] svg` (160x160, `viewBox`-sized)
rendered inside `.dcf-barcode` with accessible label `Barcode`, no horizontal page overflow at either width; the dark
story uses the repository's document-class decorator and the barcode keeps its contract-forced white background. No
screenshots committed.

R13-R15 preserved: concurrent R13-R15 and R24-R26 working-tree changes were not reverted, amended or edited.

Flagged decisions: see `evidence/R19-R21-INTEGRATION.md`. Token report: implementer - not available (harness exposes
no input/output token report for this run). Documented symbols: `BarcodePage` (`demo/pages/BarcodePage.tsx` JSDoc
updated for `DecafBarcode`).

STATUS: DONE
