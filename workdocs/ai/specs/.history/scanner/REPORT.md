# REPORT - R31 scanner

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all five shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: port the reference pure core verbatim - `src/scanner/scanner.helpers.ts` with the seven helpers
  (`normalizeFormats`, `toZxingFormats`, `fromZxingFormat`, `isWithinPause`, `limitManualInput`, `normalizeManualInput`,
  `nextScannerDeviceIndex`) and numeric ZXing format codes matching `@zxing/library` 0.21.3, and
  `src/scanner/components/scanner/theme.ts` with the reference types, constants and byte-equal `scannerTheme` (20 slots,
  type-only module); add `src/scanner/zxing-engine.ts` as the single lazy vendor adapter. P1 (inline helpers/theme and
  static vendor import in the component) lost: the rules would not be unit-testable without mounting and a static
  `@zxing/browser` import would break tsc/Jest/build without an install; P3 (excluding scanner or a shared abstraction in
  `src/lib`) lost: the framework-neutral `@zxing/browser` core exists and a shared abstraction is outside R31 ownership.
  **Dependency determination:** `@zxing/ngx-scanner` is an Angular-exclusive wrapper, but its core `@zxing/browser`
  (`^0.1.5`, peer `@zxing/library` `^0.21.3`: `BrowserMultiFormatReader`, `BrowserCodeReader`, `decodeFromVideoDevice`,
  `listVideoInputDevices`, `IScannerControls.stop`/`switchTorch`, re-exported `BarcodeFormat`) is framework-neutral and
  was verified in the reference checkout; POLICY P2 allows vendor divergence and lazy loading and P3 makes the optional
  vendor an entry peer. No component or capability is excluded and no substitute library is introduced. The Ionic
  elements `<ion-modal>` and `<ion-spinner>` map through POLICY I3 row `R30, R31` and AD-014 to `IonModal` and
  `IonSpinner` from the existing required `@ionic/react` peer.
- Fork B chose P2: React 19 function component `DecafScanner` (no `forwardRef`, no imperative handle because the
  reference README exposes only inputs/outputs) in `src/scanner/components/scanner/`, with the reference prop names and
  defaults plus common props (`theme`, `node`, `className`, `uid` with a `useId` fallback, `locale`, `refreshing`,
  `enableDarkMode`); outputs `scannedEvent`/`failedEvent`/`closedEvent` become `onScanned`/`onFailed`/`onClosed` plus
  `node.emit` with the original names (E8); markup follows the reference template with `data-action` hooks, theme slots,
  `DecafIcon`, `IonModal` and `IonSpinner`. P1 (props-only with different output names or the flat reference folder)
  lost on E8/layout; P3 (generic hook or an added imperative handle) lost on ownership and unrequested API.
- Fork C chose P2: use `IonModal` and `IonSpinner` from `@ionic/react` for the reference raw `<ion-modal>`/`<ion-spinner>`
  (POLICY I3 row `R30, R31`, AD-014), `DecafIcon` for icons, and add only the top-level `scanner` namespace (18 leaf keys
  copied verbatim from for-angular `src/assets/i18n/{en,pt}.json`) to `src/lib/i18n/data/{en,pt}.json`. P1
  (`DecafModal`/`DecafSpinner` plus untouched catalogs) lost: I3 names the reference modal and spinner and missing keys
  render as key strings (C7); P3 (inline CSS/literals) lost on duplication and infrastructure.
- Fork D chose P2: `src/scanner/public-api.ts` exports exactly fourteen runtime names (the reference thirteen:
  `DecafScanner`, `scannerTheme`, the five constants/arrays and seven helpers, plus `registerScannerComponents`) and six
  types (`IScannerError`, `IScannerTheme`, `ScannerErrorReason`, `ScannerFormat`, `ScanResult`, `DecafScannerProps`);
  `src/scanner/register-scanner.ts` exports idempotent `registerScannerComponents()` calling
  `RgxRenderingEngine.registerComponent("ngx-decaf-scanner", DecafScanner, { kind: "display" })` with no import side
  effect; `src/scanner/index.ts` re-exports `public-api.ts`; helpers and `zxing-engine.ts` sit at the entry root and the
  component folder is `src/scanner/components/scanner/`. P1 (flat reference layout, auto-registration or
  `register-defaults.ts`) lost E2/E3/W6 and `src/lib` ownership; P3 (shared registration convention) lost on scope.
- Fork E chose P2: add `exports["./scanner"]` (dual ESM+CJS, no styles export), declare `@zxing/browser` `^0.1.5` and
  `@zxing/library` `^0.21.3` as optional peers in `package.json` (P3; no `@zxing/ngx-scanner`, no
  `dependencies`/devDependency, no lockfile edit or install), add `@source "./scanner/**/*.{ts,tsx}";` to
  `src/tailwind.lib.css`, regenerate `src/assets/core.css` with `npm run build:lib-css`, add the scanner declaration/
  import/symbol to `tests/integration/for-react-declaration-resolution.spec.ts`, add the catalog namespace and add
  `tests/integration/scanner-packaging.spec.ts`; all shared edits land in the final commit on top of the branch tip
  preserving concurrent rows' lines; no `demo/**` file is touched. P1 (entry files only) lost a usable export,
  styling and catalog; P3 (scanner CSS/styles export or devDependencies-only like for-angular) lost C4 and/or requires a
  forbidden install and contradicts P3.

DECISION FLAGGED FOR REVIEW: R31 planned and built in parallel with R16 (roadmap lists R31 depends on R16) vs waiting
for R16 - R31 has no logical dependency on R16: it owns only `src/scanner/**`, its five specs/test-double paths, the
scanner catalog keys and clean shared lines; every composed library piece (`useRgxBase`, `useTranslate`, `mergeTheme`,
`ReactEngineKeys`, `RgxRenderingEngine.registerComponent`, `DecafIcon`, `IonModal`/`IonSpinner` from the existing
`@ionic/react` peer) already exists at the base commit, and the owner authorizes independent component rows concurrently.

DECISION FLAGGED FOR REVIEW: no exclusion and no substitute library for R31 scanner vs excluding the entry because
`@zxing/ngx-scanner` is Angular-exclusive - the Angular wrapper has a framework-neutral core (`@zxing/browser` with
`@zxing/library`), verified in the reference checkout; POLICY P2/P3 map it to a lazy optional vendor of this entry, and
the two Angular template elements map through POLICY I3 row `R30, R31` and AD-014 to `IonModal`/`IonSpinner` from the
existing `@ionic/react` peer. No capability is dropped.

DECISION FLAGGED FOR REVIEW: `src/scanner/zxing-engine.ts` is the only module naming `@zxing/browser`, loads it lazily
through a non-literal dynamic import behind local internal types, and helpers carry numeric ZXing format codes matching
`@zxing/library` 0.21.3, with the component spec replacing the adapter by `tests/unit/scanner/zxing-engine.stub.ts` - vs
a static vendor import with a regular peer dependency. The dynamic boundary keeps tsc, Jest, the build and the shipped
entry loadable without any `@zxing` package installed (none is installed and no install is allowed in this run); the
numeric codes preserve the reference helper behaviour without importing the enum type.

DECISION FLAGGED FOR REVIEW: `@zxing/browser` `^0.1.5` and `@zxing/library` `^0.21.3` are declared as optional
peerDependencies (with `peerDependenciesMeta` optional) in `package.json`, with no `@zxing/ngx-scanner`, no
`dependencies`/devDependency and no lockfile edit or install - vs the for-angular practice of devDependencies only.
POLICY P3 says an optional vendor belongs to its entry only and is an optional peer dependency; the reference README
also tells consumers to install the packages themselves. This is a manifest-only addition in the final shared commit,
flagged for the owner because AGENTS forbids hand dependency changes and no install is performed.

DECISION FLAGGED FOR REVIEW: add the top-level `scanner` namespace (18 leaf keys) to the R02-owned shared catalogs
`src/lib/i18n/data/en.json` and `pt.json` vs leaving the catalogs untouched - the shipped for-react catalogs lack
`scanner.*`, C7 requires every visible string to translate, and the reference README names these keys; the addition is
copied verbatim from for-angular `src/assets/i18n/{en,pt}.json` and changes no other key. This is a minimal cross-row
catalog edit not listed in W3, placed in the row's final shared commit and flagged for the owner.

DECISION FLAGGED FOR REVIEW: `DecafScanner` is a React 19 function component with the reference props/defaults, outputs
mapped to `onScanned`/`onFailed`/`onClosed` plus `node.emit` with the original names, a `useId` fallback for `uid`, no
imperative handle (the reference exposes none), component folder `src/scanner/components/scanner/` with helpers and
adapter at the entry root, and `IonModal`/`IonSpinner` from `@ionic/react` plus `DecafIcon` - vs an Angular template-ref
model or a flat reference folder. React 19 function components, E8 output names, POLICY C9 (no `Math.random`), the
reference README surface and the repository `decaf-react-component` skill define the React adaptation.

DECISION FLAGGED FOR REVIEW: `registerScannerComponents()` is an explicit fourteenth runtime export registering
`ngx-decaf-scanner` as kind `display` idempotently with no import side effect vs the reference `@Dynamic()` side effect
or registering in `src/lib/components/register-defaults.ts` - POLICY E2/E3 requires explicit per-entry registration and
`register-defaults.ts` is a W3 shared file outside R31 ownership; scanner is a plugin display surface like camera and
barcode.

DECISION FLAGGED FOR REVIEW: the final shared commit edits `package.json` (adds only `./scanner` plus the two optional
zxing peers), `src/tailwind.lib.css` (adds only the scanner `@source`), regenerates `src/assets/core.css`,
`tests/integration/for-react-declaration-resolution.spec.ts` (adds only scanner) and the two catalog files, on top of
the branch tip, preserving concurrent rows' lines - W3/W2 allow shared edits in the last commit and those files already
carry concurrent row edits; one writer per file, core CSS regenerated last. No vendor install and no lockfile change.

DECISION FLAGGED FOR REVIEW: no demo page is added and no `demo/**` file is edited (page features deferred to R33) vs
adding a scanner demo page or caller - the task defers page features and the task's "up to three concurrent component
rows" authorizes the entry only; R33 owns the demo rebuild.

DECISION FLAGGED FOR REVIEW: baseline `npx tsc --noEmit -p tsconfig.json` exits 2 with six errors in the concurrent R28
gantt work (`src/gantt/components/gantt/DecafGantt.tsx:1184,1198,1230,1233`,
`src/gantt/components/gantt/gantt-task-detail.model.ts:82`, `src/gantt/register-gantt.ts:26`) vs an R31 defect - R31
touches no gantt path; recorded in `evidence/baseline-gates.md` and reported to the owner; the implementer re-runs the
gate after the concurrent work lands and does not repair R28 files.

## Throughput

- **Blocking first steps:** S1 (helpers, theme/types/constants, lazy engine adapter, `scanner` catalog namespace, helper
  and parity specs) lands first because the component, entry and packaging consume those names and translations; S2
  (`DecafScanner` component, stories, READMEs, registration, `public-api.ts`/`index.ts`, test double and component spec)
  lands next; S3 (packaging spec, `package.json` export and optional peers, Tailwind source + regenerated core CSS,
  declaration guard, README completion, row gates and visual check) closes the row and edits the shared files last.
- **Independent workstreams:** within one implementer the slices are serial (one component surface); the helper/theme/
  adapter modules and the component could be prepared in parallel once names are fixed, but the task keeps a single
  thread. Externally R31 is valid in parallel with other component rows (disjoint entries and specs) and with R13-R15
  (disjoint `src/lib`/demo pages) because it imports only shipped library pieces and never edits `src/lib/**` code; the
  listed shared lines are the only serialization points.
- **Shared mutable state:** `package.json`, `src/tailwind.lib.css`, `src/assets/core.css`,
  `tests/integration/for-react-declaration-resolution.spec.ts` and `src/lib/i18n/data/{en,pt}.json` are edited once in
  the final commit on the branch tip, preserving concurrent rows' lines; `src/assets/core.css` is regenerated last from
  the merged `tailwind.lib.css`.
- **Smallest safe decomposition:** one implementer, three slices matching `checks.md` (S1 helpers/theme/adapter/catalog,
  S2 component/entry surface, S3 packaging/shared/gates), one commit per slice, fixed test names and counts (helpers 6,
  component 31, parity 2, packaging 6). The task's "up to three concurrent component rows" is the owner's standing
  authorization for parallel component rows; R31 is one component row split into these three slices.

## Complexity

- Score: 6
- Justification: one new React component (`DecafScanner`) with a lazy vendor adapter boundary, format filtering,
  timestamp pause, camera switch, torch, error and manual-entry Ionic modals, modal focus return, mapped translated
  errors, twenty-slot type-only theme, README and eight stories; seven pure helpers with numeric ZXing codes; a lazy
  dynamic-import adapter with internal engine types; a new fourteen-name entry surface with explicit registration,
  optional zxing peers, an 18-key catalog addition, dual ESM+CJS export, one Tailwind `@source` line with regenerated
  core CSS and declaration guard, plus four new spec files and a test double; no install, no demo migration and no data
  change.

## Regression test

required: the new `tests/unit/scanner-helpers.spec.ts` (6 cases), `tests/unit/components/scanner.spec.tsx` (31 cases),
`tests/unit/scanner-theme-parity.spec.ts` (2 cases) and `tests/integration/scanner-packaging.spec.ts` (6 cases) guard the
helper format/pause/manual/device rules, every component state and theme slot, the translated catalog and error
messages, modal focus and manual suppression, engine lifecycle and StrictMode/SSR rendering, reference theme parity, the
fourteen-name dual-format package surface, optional zxing peers and root isolation; the updated
`tests/integration/for-react-declaration-resolution.spec.ts` and `tests/unit/i18n/loader.spec.ts` guard the emitted
scanner declarations and the shipped catalogs; `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts` and the five POLICY S2
specs stay green; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package
surface and the stories. `checks.md` C16-C18 are the checks whose proofs include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the 552 changed/untracked working-tree
entries (R13-R15 and concurrent component rows, camera included) preserved; details in `evidence/baseline-gates.md`.

- `npx tsc --noEmit -p tsconfig.json` - **exit 2, baseline red from concurrent R28 gantt work in progress**: six errors
  in `src/gantt/components/gantt/DecafGantt.tsx:1184,1198,1230,1233`,
  `src/gantt/components/gantt/gantt-task-detail.model.ts:82` and `src/gantt/register-gantt.ts:26`; no R31 path is
  implicated; flagged for review and re-run by the implementer after the concurrent work lands
- `npx eslint src/lib/i18n tests/unit/i18n` - exit 0, `ESLint: No issues found`
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/i18n` - exit 0, 25 tests passed in 3 suites
- `npm run test:circular` - exit 0, `no circular dependency was found in your project.`
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357
  for-angular sources, 25 contracts`)
- Full `npm run lint`, `npm run test:all` and build-only gates (`build:prod && test:lib`, `build-storybook`,
  `build:demo`) were not re-run by the planner (concurrent delegates on the shared tree; build commands write generated
  output outside the planning folder) - the implementer runs every row gate.

## Live scenario

Pass predicate: on the `Entries/Scanner` stories (or a host mounting `<DecafScanner />`), the component renders the
toolbar, preview frame and decorative mask; with a granted camera the engine starts and the status/spinner region
disappears; an accepted read inside the pause window emits once through `onScanned`/`scannedEvent` and further reads
inside the window are dropped; camera switch cycles devices, the torch button is disabled until compatible and swaps
`ti-bolt`/`ti-bolt-off`; a refused permission, absent camera or scan error removes the preview, opens the translated
error modal, emits `failed` and hides Try again for `no-camera`; closing the modal keeps the error state and the manual
button usable; the manual modal focuses its input, disables Confirm while blank, emits `{ text, format: null, source:
'manual' }` on Confirm/Enter, clears on Cancel/backdrop and suppresses camera reads while open; focus returns to the
opener; `fullscreen` swaps to `fixed inset-0`; enabling the dark palette adds `dcf-palette-dark`; without a real
camera, permission or the `@zxing` peer the story shows the translated error state, which is also a covered state. Real
decoding/cameras/torch are verified on a device and recorded as such. On the spec route this is covered by `checks.md`
C5-C16 and the visual check recorded in `REPORT.md` by the implementer (light and dark at 375 px and 1280 px, no
committed screenshots).

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/scanner/`:

- `plan.md` - 18 EARS criteria in 3 slices, 5 one-way doors, Shape with path/drawing/`Data: none`/state diagram,
  Surface `None`, Out of scope, Assumptions (12 flagged/confirmed rows), Differences from the source, Sources, Skills,
  Complexity (6) and Regression test (`required`). `validate_plan.py`: exit 0 (0 errors, 0 warnings).
- `checks.md` - 18 checks in 3 slices, fixed test names and counts (helpers 6, component 31, parity 2, packaging 6),
  Coverage join (including the 18 acceptance criteria), Swept (9 dimensions), Handoff. `validate_checks.py`: exit 0
  (0 errors, 12 warnings - lone command proofs for grep/gate lines, same class as prior rows).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md` and `REVIEWER-PROMPT.md` - feature playbook steps copied as written, the fixed test names, the
  `## Files to change` list (21 paths, no deletions) and the `## Code map` with
  `First query: no index - use the paths below.` (no Graphify/CodeGraph index in this checkout);
  `build-prompt.py --check-map` exit 0.
- Dependency determination: `@zxing/ngx-scanner` is Angular-exclusive but its framework-neutral core `@zxing/browser`
  (with `@zxing/library`) exists; scanner is ported with a lazy adapter and optional peer declarations, no capability
  excluded and no substitute library; Ionic `<ion-modal>`/`<ion-spinner>` map through POLICY I3 row `R30, R31` and
  AD-014 to `IonModal`/`IonSpinner` from the existing `@ionic/react` peer.
- R31 parallel execution with R16 and the other component rows documented and flagged; concurrent working-tree files
  preserved, no code change, no commit, no push, no dependency install, no worktree, no subagent; only this spec folder
  was created.
- Reference: for-angular `74f36f56`; `src/scanner/` unchanged from the roadmap pin `b618a724` and scanner catalog keys
  unchanged through HEAD `74f36f56`; `inventory.md` not edited (no reference change).
- Baseline: scoped lint, i18n Jest (25 tests), circular and program gates green; full tsc red only on the concurrent R28
  gantt paths (flagged, reported). Documented symbols: none (planning artifacts only; the implementer will document the
  seven helpers, `scannerTheme`, the constants/types, `DecafScanner`, `DecafScannerProps`, the engine adapter types and
  `registerScannerComponents`).

STATUS: DONE

## Implementer completion (S3 shared integration)

Scope: R31 shared integration on top of S1-S2 (`evidence/R31-COMPONENTS.md`); full proofs and
verbatim gate output are in `evidence/R31-INTEGRATION.md`.

Changed files:

- `package.json` - added `exports["./scanner"]` (dual ESM+CJS, same shape as `./camera`, no styles
  export) and the optional `@zxing/browser` `^0.1.5` / `@zxing/library` `^0.21.3` declarations in
  `peerDependencies`, `peerDependenciesMeta` (`optional: true`) and `devDependencies`; no install,
  `node_modules` and `package-lock.json` untouched.
- `src/tailwind.lib.css` - added `@source "./scanner/**/*.{ts,tsx}";` plus the scanner marker
  legal comment (same pattern as the existing camera/kanban marker comments, required by C4's
  `dcf-scanner` core CSS proof).
- `src/assets/core.css` - regenerated via `npm run build:lib-css`; carries the scanner utilities
  and marker comment.
- `tests/integration/scanner-packaging.spec.ts` - created with the 6 fixed tests (dual export and
  optional zxing peers, plain-node ESM/CJS fourteen exports, no `ngx-scanner`/Angular packages,
  root CJS/ESM isolation).
- `tests/integration/for-react-declaration-resolution.spec.ts` - added the
  `lib/types/scanner/index.d.mts` declaration target, the `DecafScanner` consumer import from
  `@decaf-ts/for-react/scanner` and the `DecafScanner` symbol.
- `README.md` - added the `./scanner` subpath bullet and the `### Scanner` section (optional
  peers, lazy adapter, dual ESM+CJS, shared `styles.css`, registration, catalog keys, fourteen
  runtime exports, removed aliases).
- `src/scanner/README.md` and `src/scanner/components/scanner/README.md` - replaced the stale
  pending-integration notes with the shipped manifest/Tailwind/declaration-guard facts.
- `workdocs/ai/specs/features/scanner/evidence/R31-INTEGRATION.md` - integration evidence and
  proofs.

Deviations and flagged decisions:

- DECISION FLAGGED FOR REVIEW: `@zxing/browser` and `@zxing/library` were added to
  `devDependencies` as well as optional `peerDependencies` (per the lane task page "optional
  peer/dev declarations ... same pattern as R32 terminal") vs `plan.md` door 5 "no
  `dependencies`/devDependency"; manifest only, no install, no lockfile change.
- DECISION FLAGGED FOR REVIEW: a scanner marker legal comment was added to `src/tailwind.lib.css`
  beside the `@source` line to satisfy C4's `grep -q "dcf-scanner" src/assets/core.css` proof,
  following the existing camera/kanban marker pattern.
- DECISION FLAGGED FOR REVIEW: the two R31-owned scanner READMEs were updated to remove stale
  pending-integration wording.
- No commit, push, install, worktree or subagent was used. The planner sections, `## Decision`,
  `## Throughput`, `## Complexity`, `## Regression test` and `## Tokens` were kept untouched.

Proofs (all run sequentially from the working folder):

- `npm run lint` - exit 0 (no output).
- `npx tsc --noEmit -p tsconfig.json` - exit 0.
- Scanner + guard specs (helpers, parity, component, packaging, declaration resolution, i18n
  loader, tailwind foundation, styles bundle) - `Test Suites: 8 passed, 8 total`,
  `Tests: 75 passed, 75 total`.
- `npm run build:prod && npm run test:lib` - exit 0; `test:lib OK — 16 esm, 15 cjs and 62 declared
  targets verified` (`PASS ./scanner esm import`, `PASS ./scanner cjs require`,
  `PASS esm and cjs subpath parity`).
- Packaging + declaration-resolution specs after the fresh build - `Test Suites: 2 passed, 2 total`,
  `Tests: 12 passed, 12 total` (all 6 packaging test names present).
- `npm run test:all` - exit 0; `Test Suites: 354 passed, 354 total`,
  `Tests: 3923 passed, 3923 total`.
- `npm run test:circular` - exit 0, no circular dependency found.
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0,
  `ok: 34 rows, 357 for-angular sources, 25 contracts`.
- `npm run build-storybook` - exit 0 (`Storybook build completed successfully`).
- `npm run build:demo` - exit 0 (`built in 18.79s`).
- Static proofs all true: scanner `@source` in `src/tailwind.lib.css`, `dcf-scanner` in
  `src/assets/core.css`, no scanner CSS file, `zxing-engine.ts` the only `@zxing` source,
  no `@zxing/ngx-scanner`/Angular/`@ionic/angular` in `src/scanner`, no
  `demo/pages/ScannerPage.tsx`, fixed test counts (helpers 6, component 31, parity 2,
  packaging 6).

Storybook visual check: served `storybook-static` and opened `entries-scanner--default` (light)
and `entries-scanner--dark-mode` (dark palette) at 1280x900 and 375x900 in Playwright. The
toolbar, preview frame with crop mask and the translated error modal render; the modal opens
because the optional `@zxing` peers are not installed in this checkout (documented covered
state). Dark mode applies the dark palette classes to the toolbar/preview/root and modal header;
the Ionic modal sheet body keeps its default white surface in dark mode (recorded as an
observation; Ionic sheet surface, not an R31 theme slot). At 375 px the Ionic modal covers the
viewport as the small-width sheet with visible, named buttons. Screenshots stayed in
`.playwright-mcp/` only for inspection and were deleted; none committed; no secrets or PII.

Concurrent work preserved: no edit to `src/terminal/**`, `src/gantt/**`, `src/camera/**`,
`src/storyboard/**`, other rows' folders, `demo/**`, `scripts/**`, `package-lock.json`,
`.storybook/main.ts`, other rows' specs or the planner sections; shared files keep their
concurrent lines and only add scanner lines.

Token report: `implementer: not available` (harness exposes no token accounting; unchanged from
the pre-filled `## Tokens` line).

Documented symbols touched in this slice: `tests/integration/scanner-packaging.spec.ts` module
JSDoc; `tests/integration/for-react-declaration-resolution.spec.ts` module JSDoc (scanner added
to the documented probe list); `src/scanner/README.md` and
`src/scanner/components/scanner/README.md` prose notes; no source-code symbol docs changed.

STATUS: DONE
