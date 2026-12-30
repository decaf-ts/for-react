# REPORT - R32 terminal

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all six shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: keep all four terminal components in scope and port the reference xterm.js boundary - declare
  `@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0` as optional peerDependencies + `peerDependenciesMeta`
  optional + devDependencies (same versions as for-angular), keep the only two literal dynamic imports in
  `terminal-xterm-loader.ts`, add the minimal build-time `src/terminal/xterm.d.ts` module shape, replace the loader
  with `tests/unit/terminal/xterm.stub.ts` in specs, and externalize the two peers in `.storybook/main.ts` until the
  owner installs them; `package-lock.json` is refreshed offline without installing. **Dependency determination:** the
  reference terminal imports Angular framework modules, `@ngx-translate/core`, the for-angular kit and only the
  framework-neutral xterm.js packages; no third-party library is Angular-exclusive without a framework-neutral core and
  no terminal template uses Ionic (POLICY I3 has no terminal row; no Ionic mapping applies). Nothing is excluded and
  nothing is substituted. P1 (drop/substitute the emulator or inline a textarea) lost: xterm.js is not Angular-exclusive,
  so the exclusion clause does not apply, and a substitute breaks the reference contract; P3 (shared vendor loader in
  `src/lib`) lost on ownership and speculative scope.
- Fork B chose P2: React 19 function components with the reference input names/defaults, callback props
  `onDecide`/`onCancel`, `onAnswered`/`onCancel`, `onSelect`/`onAnswer`/`onCancel`, `onData`/`onResize` plus `node.emit`
  with the original event names (E8/E4), sanitized `useId` uid fallback, component folders
  `src/terminal/components/<component>/`, helpers co-located in the emulator folder, a React 19 `ref` +
  `useImperativeHandle` handle `DecafTerminalEmulatorHandle` (`write`, `reset`, live `unavailable`), and an optional
  `theme` override on all four components including the emulator (C2). P1 (Angular output names, template-ref methods,
  module singleton xterm) lost E8/C9; P3 (shared `useTerminalInteraction` hook in `src/lib`) lost on ownership and YAGNI.
- Fork C chose P2: use `useTranslate` with the 36 existing `agent.terminal.*` keys (no catalog edit; both shipped
  catalogs already match the reference `src/lib/i18n/data` at `f359ab49`) and compose the shipped React kit (Button, Icon,
  Dropdown/DropdownItem, InputField, PasswordField, Checkbox, Badge, EmptyState), passing `translatable={false}` for
  host option labels and ignoring checkbox click bubbling so multi-select toggles once. P1 (hardcoded copy or copying
  the older `src/assets/i18n`) lost C7 and would edit shared catalogs unnecessarily; P3 (per-entry i18n loader) lost on
  duplication.
- Fork D chose P2: `src/terminal/public-api.ts` exports exactly nine runtime names (`DecafTerminalApproval`,
  `DecafTerminalQuestion`, `DecafTerminalSurface`, `DecafTerminalEmulator`, `registerTerminalComponents`,
  `terminalApprovalTheme`, `terminalQuestionTheme`, `terminalSurfaceTheme`, `terminalEmulatorTheme`) plus documented
  types; `src/terminal/register-terminal.ts` exports idempotent `registerTerminalComponents()` registering the four
  `ngx-decaf-terminal-*` tags as `display` with no import side effect; `src/terminal/index.ts` re-exports;
  `src/terminal/README.md` and four component READMEs document contracts. P1 (reference-only exports, auto-registration
  or `register-defaults.ts`) lost E2/E3/W3/W6; P3 (shared entry registration convention) lost on scope.
- Fork E chose P2: add dual ESM+CJS `exports["./terminal"]` plus `exports["./terminal/styles.css"]`, the optional xterm
  peer/dev entries, `@source "./terminal/**/*.{ts,tsx}";` in `src/tailwind.lib.css`, regenerated `src/assets/core.css`, a
  terminal adapter stylesheet `src/terminal/terminal.css` (vendor `@import` + data-attribute scoped cursor rules) bundled
  by `scripts/bundle-styles.mjs` with `"terminal"` in the styles-bundle spec `ENTRIES`, the terminal declaration guard
  lines and Storybook build externals; all shared edits land in the final shared commit preserving concurrent rows'
  lines; no `demo/**` edit. P1 (entry files only) leaves the entry unusable; P3 (inline `<style>` or a new CSS pipeline)
  violates C4/P1.
- Fork F chose P2: four slices with disjoint ownership - S1 types/themes/parity, S2 approval+question, S3
  surface+emulator/helpers/CSS, S4 entry/packaging/shared/gates - each ending in fixed specs, shared files edited once
  in the final commit; the four component folders are disjoint and could be split later. P1 (one giant slice) lost
  checkpoints and reviewability; P3 (four new roadmap rows) exceeds the allowed spec folder scope.

DECISION FLAGGED FOR REVIEW: R32 planned and built in parallel with R16 and the other component rows (roadmap lists R32
depends on R16) vs waiting for R16 - R32 owns only `src/terminal/**`, its eight specs and clean shared lines; every
composed library piece (`useRgxBase`, `useTranslate`, `mergeTheme`, `ReactEngineKeys`,
`RgxRenderingEngine.registerComponent`, the React kit) already exists at the base commit, and the owner authorizes
independent component rows concurrently.

DECISION FLAGGED FOR REVIEW: no exclusion and no substitution for R32 terminal vs excluding a component for an
Angular-exclusive dependency - the reference terminal imports no Angular-exclusive third-party library and no Ionic
element; its only third-party packages are the framework-neutral `@xterm/xterm`/`@xterm/addon-fit`; all four components
stay in scope.

DECISION FLAGGED FOR REVIEW: the xterm peers are absent from the for-react manifest and `node_modules`, so the row
declares `@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0` as optional peerDependencies + optional meta +
devDependencies, refreshes `package-lock.json` offline without installing, adds `src/terminal/xterm.d.ts` (minimal
build-time module shape), a single lazy loader `terminal-xterm-loader.ts`, a stubbed loader in specs and Storybook build
externals, and documents the owner install step for live xterm rendering vs leaving the emulator out or failing the
row gates until an install - updates are forbidden to the row and xterm.js is framework-neutral; no substitute renderer
is introduced.

DECISION FLAGGED FOR REVIEW: the emulator accepts the C2 optional `theme?: ThemeOverride<ITerminalEmulatorTheme>` and
renders through `mergeTheme` vs keeping the reference note that the emulator has no public `theme` input - POLICY C2
requires a partial theme override on every component, and the React adaptation keeps it consistent with the approval,
question and surface components; the reference class-map property becomes the merged override.

DECISION FLAGGED FOR REVIEW: `DecafTerminalEmulatorHandle` is exposed through the React 19 `ref` prop with
`useImperativeHandle` (`write`, `reset`, live `unavailable`) and every component output maps to `on*` callbacks plus
`node.emit` with the original event names, `uid` falls back to a sanitized `useId`, and the component folders move to
`src/terminal/components/<component>/` with helpers co-located - vs the Angular template-ref model, output names, random
uid or flat reference folder; React 19 conventions, E4/E8, C1/C2/C6/C9 and the `decaf-react-component` skill define the
React adaptation.

DECISION FLAGGED FOR REVIEW: no catalog edit is made - both `/terminal` catalogs already contain the 36
`agent.terminal.*` keys identical to for-angular `src/lib/i18n/data` at `f359ab49` - vs copying the older
`src/assets/i18n` terminal copy; the shipped catalogs are R02-owned shared data and are already complete for terminal,
so editing them would be unnecessary and could collide with concurrent rows.

DECISION FLAGGED FOR REVIEW: the emulator's Angular SCSS becomes the entry adapter stylesheet `src/terminal/terminal.css`
(`@import "@xterm/xterm/css/xterm.css";` plus data-attribute scoped cursor/height/font/viewport rules) exported as
`./terminal/styles.css` and bundled in `scripts/bundle-styles.mjs`, with `"terminal"` added to the styles-bundle spec -
vs keeping Angular `ViewEncapsulation.None` or inlining `<style>`; xterm builds its DOM outside React, so an entry
stylesheet follows the gantt/math adapter precedent while C4 still governs the component markup and no component `.css`
file is added.

DECISION FLAGGED FOR REVIEW: the final shared commit edits `package.json` (adds only `./terminal`,
`./terminal/styles.css`, optional xterm peers/meta/devDependencies), `package-lock.json` (offline lock-only refresh),
`src/tailwind.lib.css` (adds only the terminal `@source`), regenerates `src/assets/core.css`,
`scripts/bundle-styles.mjs` (adds only the terminal bundle), `tests/unit/styling/styles-bundle.spec.ts` (adds only
`"terminal"`), `tests/integration/for-react-declaration-resolution.spec.ts` (adds only terminal) and `.storybook/main.ts`
(externalizes only the two xterm peers) on top of the branch tip, preserving concurrent rows' lines - W2/W3 allow shared
edits in the last commit and those files already carry concurrent row edits; one writer per file, core CSS regenerated
last. No dependency upgrade/removal or `src/lib` code change is made.

DECISION FLAGGED FOR REVIEW: no demo page is added and no `demo/**` file is edited (page features deferred to R33) - the
task defers page features and R33 owns the demo rebuild.

DECISION FLAGGED FOR REVIEW: the planner measured only scoped baseline gates (`check-program`, `test:circular`, scoped
i18n Jest 25 tests and scoped ESLint) and did not run heavy global gates (`tsc`, full lint, `test:all`,
`build:prod && test:lib`, `build-storybook`, `build:demo`) while concurrent delegates write the shared tree - the task
forbids heavy global gates and writes outside the planning folder; the implementer runs and records every row gate.

## Throughput

- **Blocking first steps:** S1 (shared `types.ts`, four theme modules/constants, catalog verification, parity spec)
  lands first because every component, spec and entry consumes those names; S2 (approval and question folders, themes,
  stories, READMEs, specs) lands next; S3 (surface folder + spec, emulator folder with helpers/loader/CSS + specs)
  follows; S4 (entry surface, registration, packaging spec, shared manifest/Tailwind/bundle-styles/declaration-guard/
  Storybook lines, regenerated core CSS, README completion, every row gate and visual check) closes the row and edits
  the shared files last.
- **Independent workstreams:** within one implementer the slices are serial; the four component folders are disjoint and
  could be split across concurrent component rows later (surface depends on approval/question only for composition at
  the end; the emulator is independent except the shared entry/packaging slice). Externally R32 is valid in parallel
  with other component rows (disjoint entries/specs) and with R13-R15 (disjoint `src/lib`/demo pages) because it imports
  only shipped library pieces and never edits `src/lib/**` code or catalogs; the listed shared lines are the only
  serialization points.
- **Shared mutable state:** `package.json`, `package-lock.json`, `src/tailwind.lib.css`, `src/assets/core.css`,
  `scripts/bundle-styles.mjs`, `tests/unit/styling/styles-bundle.spec.ts`,
  `tests/integration/for-react-declaration-resolution.spec.ts` and `.storybook/main.ts` are edited once in the final
  commit on the branch tip, preserving concurrent rows' lines; `src/assets/core.css` is regenerated last from the merged
  `tailwind.lib.css`.
- **Smallest safe decomposition:** one implementer, four slices matching `checks.md` (S1 types/themes, S2
  approval/question, S3 surface/emulator/helpers/CSS, S4 entry/packaging/shared/gates), one commit per slice, fixed test
  names and counts (entry 8, parity 5, approval 14, question 15, surface 12, emulator 15, helpers 4, packaging 6).

## Complexity

- Score: 8
- Justification: four new React components (approval card, question form, surface composition, xterm emulator) with four
  type-only themes, three emulator helpers, an optional-peer lazy xterm boundary, an adapter stylesheet, 26 stories, four
  READMEs, nine runtime exports with explicit four-tag registration, dual ESM+CJS plus styles export, optional peer
  manifest/lock lines, Tailwind source with regenerated core CSS, bundle-styles and styles-bundle updates, declaration
  guard and Storybook externalization, plus eight new spec files (79 fixed tests); no demo migration, no catalog edit,
  no Angular-exclusive dependency and no data change.

## Regression test

required: the new `tests/unit/terminal-entry.spec.tsx` (8 cases), `tests/unit/terminal-theme-parity.spec.ts` (5 cases),
`tests/unit/components/terminal-approval.spec.tsx` (14 cases), `tests/unit/components/terminal-question.spec.tsx` (15
cases), `tests/unit/components/terminal-surface.spec.tsx` (12 cases),
`tests/unit/components/terminal-emulator.spec.tsx` (15 cases), `tests/unit/terminal-emulator-helpers.spec.ts` (4 cases)
and `tests/integration/terminal-packaging.spec.ts` (6 cases) guard the shared types, theme parity and dark classes, the
existing 36-key catalog parity, approval decisions/keyboard/disabled behavior, question selection/validation/ids, surface
pending/active/delegation guards, emulator lazy load/buffer/fit/typed/helpers behavior, the nine-name dual-format package
surface and root isolation; the updated `tests/integration/for-react-declaration-resolution.spec.ts` and
`tests/unit/styling/styles-bundle.spec.ts` guard the emitted terminal declarations and the adapter stylesheet;
`tests/unit/i18n/loader.spec.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts` and the five POLICY S2
specs stay green; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package
surface and the stories. `checks.md` C15-C21 are the added checks whose proofs include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the 555 changed/untracked working-tree
entries (R13-R15 and concurrent component rows) preserved; details in `evidence/baseline-gates.md`.

- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0, `ok: 34 rows, 357
  for-angular sources, 25 contracts`
- `npm run test:circular` - exit 0, `no circular dependency was found in your project.`
- `npx eslint src/lib/i18n tests/unit/i18n` - exit 0, `ESLint: No issues found`
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/i18n` - exit 0, `Test Suites: 3 passed, 3 total`,
  `Tests: 25 passed, 25 total`
- Full `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`,
  `npm run build-storybook` and `npm run build:demo` were not re-run by the planner (task forbids heavy global gates
  while concurrent delegates write the shared tree; build commands write generated output outside the planning folder) -
  the implementer runs every row gate.

## Live scenario

Pass predicate: on the `Entries/Terminal/Approval`, `Entries/Terminal/Question`, `Entries/Terminal/Surface` and
`Entries/Terminal/Emulator` stories (or a host mounting the four components inside `RgxServicesProvider` with the shipped
catalogs), the approval card shows the monospace block, numbered radio rows with Deny selected by default, the choices
dropdown when `choices` exist, the free-text row and one Confirm button, confirms the mapped decision and cancels on
Escape; the question form shows each question's badge/prompt, single rows with `aria-pressed` and multi rows with
checkboxes in the scrolling list, the own-answer row outside it, validates unanswered questions with a `role="alert"`
and emits ordered answers; the surface filters pending rows, resolves the requested/first pending interaction, labels
rail rows, shows the empty state when none are pending, delegates the detail region and wraps emitted answers/cancels
with the active id; the emulator story shows the translated `agent.terminal.emulator.unavailable` status when the
optional xterm peers are absent (the covered fallback state) and, once installed, opens xterm on the screen node, writes
and resets output, emits typed `dataEvent` and deduplicated `resizeEvent`; all four follow the dark palette class; the
Storybook visual check in light and dark at 375 px and 1280 px is recorded in `REPORT.md` with no committed screenshots.
On the spec route this is covered by `checks.md` C5-C16 and the visual check recorded in `REPORT.md` by the implementer.

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- implementer (R32 integration): not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/terminal/`:

- `plan.md` - 21 EARS criteria in 4 slices, 6 one-way doors, Shape with path/drawing/`Data: none`/interaction state
  diagram, Surface `None`, Out of scope, Assumptions (13 flagged/confirmed rows), Differences from the source, Sources,
  Skills, Complexity (8) and Regression test (`required`). `validate_plan.py`: exit 0 (0 errors, 0 warnings).
- `checks.md` - 21 checks in 4 slices, fixed test names and counts (entry 8, parity 5, approval 14, question 15,
  surface 12, emulator 15, helpers 4, packaging 6 = 79), Coverage join (20 sets including the 21 acceptance criteria),
  Swept (9 dimensions), Handoff. `validate_checks.py`: exit 0 (0 errors, 14 warnings - lone command proofs for
  grep/gate lines, same class as prior rows).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md` and `REVIEWER-PROMPT.md` - feature playbook steps copied as written, the fixed test names and
  counts, the `## Files to change` list (44 paths, no deletions) and the `## Code map` with
  `First query: no index - use the paths below.` (no Graphify/CodeGraph index in this checkout).
- Dependency determination: no exclusion and no substitution - the reference terminal has no Angular-exclusive
  third-party library and no Ionic element; the framework-neutral xterm.js optional peers are declared as optional
  peerDependencies + devDependencies, loaded lazily through one loader with the minimal `src/terminal/xterm.d.ts`
  build-time shape, stubbed in specs and externalized in Storybook; the owner installs them for live xterm rendering.
- R32 parallel execution with R16 and the other component rows documented and flagged; the four component folders are
  disjoint for possible later component-row splits; concurrent working-tree files preserved, no code change, no commit,
  no push, no dependency install, no worktree, no subagent; only this spec folder was created.
- Reference: for-angular `f359ab49`; terminal question/approval themes and question layout changed from the roadmap pin
  `b618a724` in `dc4f7661` and `38f2762e`; terminal types, entry exports and the 36 `agent.terminal.*` catalog keys are
  unchanged and for-react already carries those keys; `inventory.md` not edited (no reference path/class change).
- Baseline: scoped lint, i18n Jest (25 tests), circular and program gates green; heavy global gates not run per the task
  instruction and recorded for the implementer. Documented symbols: none (planning artifacts only; the implementer will
  document the four components, their props/handle types, their four themes, `DecafTerminalEmulatorHandle`,
  `registerTerminalComponents`, the shared types and the three emulator helpers).

STATUS: DONE

## Implementer completion (integration)

R32 terminal shared integration completed on top of the uncommitted component work (no commit, push or
install; evidence in `evidence/R32-INTEGRATION.md`):

- Removed the four unused `refreshing = false` destructuring lines in the terminal components (props
  keep `refreshing?: boolean`) so `npm run lint` is clean.
- `package.json`: added the dual ESM+CJS `./terminal` export, `./terminal/styles.css` and the optional
  `@xterm/xterm` `^6.0.0` / `@xterm/addon-fit` `^0.11.0` peer/meta/dev declarations. `node_modules` is
  unchanged; the `package-lock.json` offline refresh remains pending.
- `src/tailwind.lib.css` gained `@source "./terminal/**/*.{ts,tsx}";` and `src/assets/core.css` was
  regenerated with `npm run build:lib-css` (`45dvh` present).
- `scripts/bundle-styles.mjs` bundles `lib/terminal/styles.css`; `tests/unit/styling/styles-bundle.spec.ts`
  adds `"terminal"` to `ENTRIES`.
- `tests/integration/for-react-declaration-resolution.spec.ts` checks the terminal declaration target
  and `DecafTerminalSurface`; `.storybook/main.ts` externalizes the two xterm peers.
- Created `tests/integration/terminal-packaging.spec.ts` with the 6 fixed tests.
- `README.md` documents `./terminal` (peers, dual export, stylesheet, registration).
- Gates: lint, tsc, 7 terminal unit suites (73 tests), guards, S2 specs, `build:prod && test:lib`,
  packaging + declaration specs, `test:all` (353 suites / 3917 tests), circular, check-program,
  `build-storybook` and `build:demo` all pass.
- Storybook visual check: the `Entries/Terminal/{Approval,Question,Surface,Emulator}` Default and
  DarkMode stories were captured in light and dark at 375 px and 1280 px; the emulator shows the
  translated unavailable state without the xterm peers; no screenshots committed.
- Concurrent work preserved: only the paths above were touched; `src/scanner`, `src/camera`,
  `src/gantt`, `src/storyboard`, other rows' folders, catalogs, `src/lib` and `demo` were left intact.
- Documented symbols: none added; no public symbol signature changed.
