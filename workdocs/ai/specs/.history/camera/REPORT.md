# REPORT - R30 camera

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all five shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: port the reference pure core verbatim - `src/camera/camera.helpers.ts` with `mapCameraError`,
  `resolveMirrored`, `nextDeviceIndex` and `captureSize`, and `src/camera/components/camera/theme.ts` with the reference
  types, constants (`CAMERA_CAPTURE_*`) and byte-equal `cameraTheme` (10 slots, no runtime import). P1 (inline helpers
  and theme strings in the component) lost: the rules that change an outcome would not be unit-testable without
  mounting the component and theme parity would have no source; P3 (shared media hook in `src/lib`) lost: one consumer
  and ownership outside R30. **Dependency determination:** the reference camera imports no Angular-exclusive
  third-party library and no camera vendor; its helpers/theme are framework-neutral and the only Angular element
  (`<ion-spinner>`) is mapped by POLICY I3 row R30 and AD-014 to `IonSpinner` from the existing `@ionic/react` peer, so
  nothing is excluded and nothing is substituted; scanner `@zxing/*` is R31 and outside camera.
- Fork B chose P2: React 19 function component `DecafCamera` (no `forwardRef`) with the reference props/defaults and a
  `DecafCameraHandle` exposed through the React 19 `ref` prop (`useImperativeHandle`) carrying live
  `state`/`devices`/`torch`/`hasTorch` and `start`/`stop`/`switchDevice`/`toggleTorch`/`capture`; outputs
  `failedEvent`/`devicesFoundEvent`/`readyEvent` become `onFailed`/`onDevicesFound`/`onReady` plus `node.emit` with the
  original names (E8); `uid` falls back to `useId` (C9); component folder `src/camera/components/camera/` per the
  repository skill. P1 (props-only or render-prop controller, flat reference folder) lost: the reference README/spec
  member surface and C1/C6/E8 allow one component name and the reference members; P3 (generic `useCameraStream` hook in
  `src/lib`) lost on ownership and speculative reuse.
- Fork C chose P2: use `IonSpinner` from `@ionic/react` (`name="crescent"`, `aria-hidden="true"`) inside the
  `role="status"` loading region per POLICY I3/AD-014, and add only the top-level `camera` namespace (7 keys copied
  verbatim from for-angular `src/assets/i18n/{en,pt}.json`) to `src/lib/i18n/data/{en,pt}.json`. P1 (`DecafSpinner`
  plus untouched catalogs) lost: I3 names the reference spinner and missing keys render as key strings (C7); P3 (inline
  CSS spinner and literal strings) lost on duplication and infrastructure.
- Fork D chose P2: `src/camera/public-api.ts` exports exactly ten runtime names (`DecafCamera`,
  `registerCameraComponents`, `cameraTheme`, `CAMERA_CAPTURE_WIDTH`, `CAMERA_CAPTURE_QUALITY`, `CAMERA_CAPTURE_TYPE`,
  `captureSize`, `mapCameraError`, `nextDeviceIndex`, `resolveMirrored`) plus eight types;
  `src/camera/register-camera.ts` exports idempotent `registerCameraComponents()` calling
  `RgxRenderingEngine.registerComponent("ngx-decaf-camera", DecafCamera, { kind: "display" })` with no import side
  effect; `src/camera/index.ts` re-exports `public-api.ts`; `camera.helpers.ts` sits at the entry root and the component
  folder is `src/camera/components/camera/`. P1 (flat reference layout, auto-registration or `register-defaults.ts`)
  lost E2/E3/W6 and `src/lib` ownership; P3 (shared entry-registration convention in `src/lib/shared`) lost on scope.
- Fork E chose P2: add `exports["./camera"]` (dual ESM+CJS, no styles export, no dependency change), add
  `@source "./camera/**/*.{ts,tsx}";` to `src/tailwind.lib.css`, regenerate `src/assets/core.css` with
  `npm run build:lib-css`, add the camera declaration/import/symbol to
  `tests/integration/for-react-declaration-resolution.spec.ts`, and add `tests/integration/camera-packaging.spec.ts`;
  all shared edits land in the final commit on top of the branch tip preserving concurrent rows' lines; no `demo/**`
  file is touched. P1 (entry files only) lost a usable export, styling and catalog; P3 (camera CSS file and styles
  export) lost C4 and added a dead stylesheet entry.

DECISION FLAGGED FOR REVIEW: R30 planned and built in parallel with R16 (roadmap lists R30 depends on R16) vs waiting
for R16 - R30 has no logical dependency on R16: it owns only `src/camera/**`, its four specs, the camera catalog keys
and clean shared lines; every composed library piece (`useRgxBase`, `useTranslate`, `mergeTheme`, `ReactEngineKeys`,
`RgxRenderingEngine.registerComponent`, `IonSpinner` from the existing `@ionic/react` peer) already exists at the base
commit, and the owner authorizes independent component rows concurrently.

DECISION FLAGGED FOR REVIEW: no exclusion and no substitution for R30 camera vs excluding a camera capability for an
Angular-exclusive dependency - the reference camera has no third-party library at all, its helpers/theme/state machine
are framework-neutral, and the only Angular element (`<ion-spinner>`) is mapped by POLICY I3 row R30 and AD-014 to
`IonSpinner` from the existing `@ionic/react` peer; the scanner `@zxing/ngx-scanner` (Angular wrapper around the
framework-neutral `@zxing/browser` core) belongs to R31 and is out of R30 scope.

DECISION FLAGGED FOR REVIEW: add the top-level `camera` namespace (7 keys) to the R02-owned shared catalogs
`src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` vs leaving the catalogs untouched - the shipped for-react
catalogs (copied from for-angular `src/lib/i18n/data`) lack `camera.*`, C7 requires every visible string to translate,
and the reference README names these keys; the addition is copied verbatim from for-angular `src/assets/i18n/{en,pt}.json`
and changes no other key. This is a minimal cross-row catalog edit not listed in W3, placed in the row's merge stage and
flagged for the owner.

DECISION FLAGGED FOR REVIEW: `DecafCameraHandle` is exposed through the React 19 `ref` prop with `useImperativeHandle`
(no `forwardRef`) carrying live `state`/`devices`/`torch`/`hasTorch` and the five methods, outputs map to
`onFailed`/`onDevicesFound`/`onReady` plus `node.emit` with the original event names, `uid` uses a `useId` fallback,
and the component folder moves to `src/camera/components/camera/` with `camera.helpers.ts` at the entry root - vs
keeping the Angular template-ref model or the flat reference folder. React 19 `ref` as a prop, POLICY C9 (no
`Math.random`), E8 output names and the repository `decaf-react-component` skill define the React adaptation.

DECISION FLAGGED FOR REVIEW: `registerCameraComponents()` is an explicit tenth runtime export registering
`ngx-decaf-camera` as kind `display` idempotently with no import side effect vs the reference `@Dynamic()` side effect
or registering in `src/lib/components/register-defaults.ts` - POLICY E2/E3 requires explicit per-entry registration and
`register-defaults.ts` is a W3 shared file outside R30 ownership; camera is a plugin surface (not a form field), like
barcode and calendar.

DECISION FLAGGED FOR REVIEW: the final shared commit edits `package.json` (adds only `./camera`), `src/tailwind.lib.css`
(adds only the camera `@source`), regenerates `src/assets/core.css`,
`tests/integration/for-react-declaration-resolution.spec.ts` (adds only camera) and the two catalog files, on top of
the branch tip, preserving concurrent rows' lines - W3/W2 allow shared edits in the last commit and those files already
carry concurrent row edits; one writer per file, core CSS regenerated last. No dependency or peer change is made.

DECISION FLAGGED FOR REVIEW: no demo page is added and no `demo/**` file is edited (page features deferred to R33) vs
adding a camera demo page or caller - the task defers page features and the task's "up to three concurrent component
rows" authorizes the entry only; R33 owns the demo rebuild.

DECISION FLAGGED FOR REVIEW: baseline `npx tsc --noEmit -p tsconfig.json` exits 2 with four errors in the concurrent
R28 gantt work (`src/gantt/components/gantt/Gantt.tsx:50`, `gantt-task-detail.model.ts:82`,
`src/gantt/public-api.ts:54,56`) vs an R30 defect - R30 touches no gantt path; recorded in
`evidence/baseline-gates.md` and reported to the owner; the implementer re-runs the gate after the concurrent work
lands and does not repair R28 files.

## Throughput

- **Blocking first steps:** S1 (helpers, theme/types/constants, `camera` catalog namespace, helper and parity specs)
  lands first because the component, entry and packaging consume those names and translations; S2 (`DecafCamera`
  component, stories, READMEs, registration, `public-api.ts`/`index.ts`, component spec) lands next; S3 (packaging
  spec, `package.json` export, Tailwind source + regenerated core CSS, declaration guard, README completion, row gates
  and visual check) closes the row and edits the shared files last.
- **Independent workstreams:** within one implementer the slices are serial (one component surface); the helper/theme
  modules and the component could be prepared in parallel once names are fixed, but the task keeps a single thread.
  Externally R30 is valid in parallel with other component rows (disjoint entries and specs) and with R13-R15 (disjoint
  `src/lib`/demo pages) because it imports only shipped library pieces and never edits `src/lib/**` code; the listed
  shared lines are the only serialization points.
- **Shared mutable state:** `package.json`, `src/tailwind.lib.css`, `src/assets/core.css`,
  `tests/integration/for-react-declaration-resolution.spec.ts` and `src/lib/i18n/data/{en,pt}.json` are edited once in
  the final commit on the branch tip, preserving concurrent rows' lines; `src/assets/core.css` is regenerated last from
  the merged `tailwind.lib.css`.
- **Smallest safe decomposition:** one implementer, three slices matching `checks.md` (S1 helpers/theme/catalog, S2
  component/entry surface, S3 packaging/shared/gates), one commit per slice, fixed test names and counts (helpers 6,
  component 24, parity 2, packaging 6).

## Complexity

- Score: 5
- Justification: one new React component (`DecafCamera`) with a `getUserMedia` stream state machine, React 19 ref
  handle, device switching, torch, canvas capture, mapped translated errors, ten-slot type-only theme, README and seven
  stories; four pure helpers, a new ten-name entry surface with explicit registration, a 7-key catalog addition, dual
  ESM+CJS export, one Tailwind `@source` line with regenerated core CSS and declaration guard, plus four new spec
  files; no vendor, no demo migration and no data change.

## Regression test

required: the new `tests/unit/camera-helpers.spec.ts` (6 cases), `tests/unit/components/camera.spec.tsx` (24 cases),
`tests/unit/camera-theme-parity.spec.ts` (2 cases) and `tests/integration/camera-packaging.spec.ts` (6 cases) guard the
helper mappings, mirroring/device/capture rules, every component state and theme slot, the translated catalog and error
messages, capture/cleanup behavior under StrictMode, reference theme parity, the ten-name dual-format package surface
and root isolation; the updated `tests/integration/for-react-declaration-resolution.spec.ts` and
`tests/unit/i18n/loader.spec.ts` guard the emitted camera declarations and the shipped catalogs;
`tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/components/theme-contract.spec.tsx`,
`tests/unit/components/theme-parity.spec.ts` and the five POLICY S2 specs stay green;
`npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface and the
stories. `checks.md` C16-C18 are the checks whose proofs include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the 529 changed/untracked working-tree
entries (R13-R15 and concurrent component rows) preserved; details in `evidence/baseline-gates.md`.

- `npx tsc --noEmit -p tsconfig.json` - **exit 2, baseline red from concurrent R28 gantt work in progress**: four errors
  in `src/gantt/components/gantt/Gantt.tsx:50`, `gantt-task-detail.model.ts:82` and `src/gantt/public-api.ts:54,56`;
  no R30 path is implicated; flagged for review and re-run by the implementer after the concurrent work lands
- `npx eslint src/lib/i18n tests/unit/i18n` - exit 0, `ESLint: No issues found`
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/i18n` - exit 0, 25 tests passed
- `npm run test:circular` - exit 0, `no circular dependency was found in your project.`
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357
  for-angular sources, 25 contracts`)
- Full `npm run lint`, `npm run test:all` and build-only gates (`build:prod && test:lib`, `build-storybook`,
  `build:demo`) were not re-run by the planner (concurrent delegates on the shared tree; build commands write generated
  output outside the planning folder) - the implementer runs every row gate.

## Live scenario

Pass predicate: on the `Entries/Camera` stories (or a host mounting `<DecafCamera ref={...} />`), the component mounts
with `state="starting"` when accepted and transitions to `ready` once the video has data, with `video.srcObject` set
and the preview mirrored for `facing="user"` and not for `environment`; `state="error"` hides the preview and shows a
translated `role="alert"` for the mapped reason; while `starting` a `role="status"` `aria-busy="true"` region shows the
translated loading name with the Ionic spinner and `sr-only` text; `fullscreen` swaps to the fixed full-viewport slots;
the handle's `start()`, `stop()`, `switchDevice()`, `torch`/`toggleTorch()` and synchronous `capture()` work as
documented (the first frame yields a `data:image/jpeg;base64,` URL, capture outside `ready` throws `camera not ready`);
`stop()` and unmount stop every track, null `srcObject` and return to `idle`; enabling the dark palette adds
`dcf-palette-dark`; without a real camera/browser permission the story shows the translated error state, which is also
a covered state. On the spec route this is covered by `checks.md` C5-C15 and the visual check recorded in `REPORT.md`
by the implementer (light and dark at 375 px and 1280 px, no committed screenshots).

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/camera/`:

- `plan.md` - 18 EARS criteria in 3 slices, 5 one-way doors, Shape with path/drawing/`Data: none`/state diagram,
  Surface `None`, Out of scope, Assumptions (11 flagged/confirmed rows), Differences from the source, Sources, Skills,
  Complexity (5) and Regression test (`required`). `validate_plan.py`: exit 0 (0 errors, 0 warnings).
- `checks.md` - 18 checks in 3 slices, fixed test names and counts (helpers 6, component 24, parity 2, packaging 6),
  Coverage join (17 sets including the 18 acceptance criteria), Swept (9 dimensions), Handoff. `validate_checks.py`:
  exit 0 (0 errors, 16 warnings - lone command proofs for grep/gate lines, same class as prior rows).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md` and `REVIEWER-PROMPT.md` - feature playbook steps copied as written, the fixed test names, the
  `## Files to change` list (19 paths, no deletions) and the `## Code map` with
  `First query: no index - use the paths below.` (no Graphify/CodeGraph index in this checkout).
- Dependency determination: the reference camera has no Angular-exclusive third-party library and no camera vendor; its
  helper/theme core is framework-neutral and `<ion-spinner>` maps through POLICY I3 row R30 and AD-014 to the existing
  `@ionic/react` peer `IonSpinner`; no exclusion and no substitution is proposed, and scanner `@zxing/*` is R31.
- R30 parallel execution with R16 and the other component rows documented and flagged; concurrent working-tree files
  preserved, no code change, no commit, no push, no dependency install, no worktree, no subagent; only this spec folder
  was created.
- Reference: for-angular `80bb2db4`; `src/camera/` unchanged from the roadmap pin `b618a724` and camera catalog keys
  unchanged through HEAD `9e0c2652`; `inventory.md` not edited (no reference change).
- Baseline: scoped lint, i18n Jest (25 tests), circular and program gates green; full tsc red only on the concurrent R28
  gantt paths (flagged, reported). Documented symbols: none (planning artifacts only; the implementer will document the
  four helpers, `cameraTheme`, the constants/types, `DecafCamera`, `DecafCameraProps`, `DecafCameraHandle` and
  `registerCameraComponents`).

STATUS: DONE

## Implementer completion (R30 integration lane)

- **ai-memory prompt:** `prompts/for-react-r30-integration.md`, page_id
  `01a2c7f9-d016-7413-abd9-2af23b019055`, `truncated: false`, `total_chars: 1188`.
- **Code index:** `not used: no CodeGraph (.codegraph/ absent) or Graphify (graphify-out/ absent) index; the planner
  Code map paths were followed.`
- **Lane scope:** shared integration on top of the S1-S2 component lane evidence (`evidence/R30-COMPONENTS.md`). Full
  proof in `evidence/R30-INTEGRATION.md`.

### Changed files

- `package.json` - added only `exports["./camera"]` (dual ESM+CJS, no styles export, no dependency change).
- `src/tailwind.lib.css` - added `@source "./camera/**/*.{ts,tsx}";` and the camera marker comment
  (`dcf-camera`, `dcf-camera-frame`, `dcf-camera-preview`, `dcf-camera-status`, `dcf-camera-error`).
- `src/assets/core.css` - regenerated with `npm run build:lib-css` (and by `build:prod`) from the merged Tailwind
  source; camera utilities present.
- `tests/integration/for-react-declaration-resolution.spec.ts` - camera declaration target, `DecafCamera` import and
  symbol added; concurrent kanban/calendar entries preserved.
- `tests/integration/camera-packaging.spec.ts` - created with the six fixed tests.
- `README.md` - added the `./camera` subpath bullet and a `### Camera` section.
- `workdocs/ai/specs/features/camera/evidence/R30-INTEGRATION.md` - this lane's evidence.

DECISION FLAGGED FOR REVIEW: added the camera marker comment line to `src/tailwind.lib.css` vs only the `@source`
line - Tailwind does not emit unknown `dcf-*` class names, and C4/C17 prove `grep -q "dcf-camera"
src/assets/core.css`; the comment follows the existing scrum/storyboard/kanban marker convention.

DECISION FLAGGED FOR REVIEW: added a `./camera` bullet and `### Camera` section to the root `README.md` vs leaving it
untouched - the prompt asks for the root camera section "if applicable" and the subpath list documents every
published subpath.

DECISION FLAGGED FOR REVIEW: full `npm run lint` exits 1 on four in-flight R32 `src/terminal/**` unused-`refreshing`
errors and full `npm run build-storybook` exits 1 on `@xterm/xterm` unresolved from
`src/terminal/components/terminal-emulator/terminal-xterm-loader.ts`; not fixed (outside R30; prompt directs
reporting them). Scoped eslint on every R30 path exits 0.

### Storybook visual check

`npm run build-storybook` failed solely on in-flight R32 `src/terminal/**` (`@xterm/xterm` not installed). The
camera stories were built and inspected in isolation (camera-only story glob, same preview config, temporary folders
removed; captures stayed in the git-ignored `.playwright-mcp/` and the four local PNGs were deleted - no screenshots
committed) at 375 px and 1280 px in light and dark: `entries-camera--default` and `entries-camera--dark-mode` render
the translated `role="alert"` error state (headless browser refused the camera) legible on both palettes and without
clipping at 375 px; `entries-camera--manual-start` renders the rounded 4:3 frame (`max-w-md`, light and dark
backgrounds/border) with the Start / Capture / Switch camera / Stop controls and no overflow. The live
`starting`/`ready` stream and capture stay covered by `tests/unit/components/camera.spec.tsx`.

### Concurrent work preservation

- **Concurrent work preserved:** `src/scanner/**`, `src/terminal/**`, `src/gantt/**`, `src/storyboard/**` and other
  row folders untouched; only camera lines in the shared files above edited; no commit, stage, revert, amend, reset
  or stash.

### Row gates

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 1 - four concurrent R32 `src/terminal/**` errors only; scoped eslint on R30 paths exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 (final head) |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 (`test:lib OK — 14 esm, 13 cjs and 54 declared targets verified`) |
| `npm run test:circular` | exit 0 (no circular dependency found) |
| `check-program.mjs` | exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`) |
| `npm run build-storybook` | exit 1 - concurrent R32 terminal `@xterm/xterm` unresolved (flagged baseline) |
| `npm run test:all` | exit 0 (`Test Suites: 352 passed, 352 total`, `Tests: 3911 passed, 3911 total`) |
| camera unit specs + i18n loader | 4 suites, 47 tests passed |
| camera packaging + declaration guard | 2 suites, 12 tests passed |
| POLICY S2 specs | 5 suites, 45 tests passed |

Note: the planner sections above are unchanged; the `## Tokens` `implementer:` line stays `not available` (harness
exposes no token report for this run).
