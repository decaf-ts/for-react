# REPORT - R16 lib-close

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all four shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: delete the nine legacy files and engine-barrel exports, remove the legacy
  `RgxComponentRegistry.register` method, migrate every caller through
  `RgxRenderingEngine.registerComponent` with the correct kind, remove the unused
  `provideDynamicComponents`/`DefaultFormReactiveOptions` leftovers and the `RgxFormDirective` logger scope, and
  keep the R18 `dashboard/**`, `model-builder/RgxModelBuilder.tsx` and `utils/structured-output.ts` files. P1
  (named files only, keep legacy register and dead helpers) lost because R01 deferred the legacy register to R16
  and E2/W6 forbid leaving a compatibility path; P3 (also deleting R18/R17/R33 files) lost because those rows own
  their inputs and roadmap scope.
- Fork B chose P2: one typed `DEFAULT_COMPONENTS` table of 68 `[tag, component, kind]` entries (16 `field`, 52
  `display`) calling `RgxRenderingEngine.registerComponent(tag, component, { kind })`, with no module-level
  `registered` flag; strict same-component idempotence replaces the flag, re-registration after
  `RgxComponentRegistry.clear()` restores all 68, and conflicting pre-registration throws `InternalError`. P1
  (patching calls without kinds/keeping the flag) lost because kinds are part of E3 and the flag hides entries
  after clear; P3 (auto-registration/decorators) lost because E2 forbids import side effects.
- Fork C chose P2: complete the component barrel with the 25 missing `theme.ts` exports (all 64 theme modules
  public), keep `DecafMenuList`, `table/useTable.ts` and `crud-form/model-props.ts` internal, and keep R18 exports
  until R18. P1 (partial 39/64 barrel) lost because every theme map is a required public contract; P3 (exporting
  internal helpers) lost because R14/R15 deliberately keep them internal.
- Fork D chose P2: update `workdocs/5-HowToUse.md` (final root setup/install, peer requirements, strict
  registration and integrated subpath component names) and the `decaf-react-component` repository skill; leave
  root `README.md` (generated from `workdocs` sources with concurrent edits), `workdocs/4-Description.md` and full
  missing entry sections to R33. P1 (root example only) lost because peers/entry names would stay wrong; P3 (full
  docs rewrite) lost to R33 ownership and AGENTS' source-doc rule.

DECISION FLAGGED FOR REVIEW: remove `RgxComponentRegistry.register` and edit the R01-owned
`src/lib/engine/ComponentRegistry.ts` vs keep the legacy method as a deprecated alias - R01's plan defers this
removal to R16, E2 names the engine static as the only registration API, and W6 forbids compatibility aliases; W2
requires migrating the remaining callers (modal/pin helpers, charts register, demo components and tests).

DECISION FLAGGED FOR REVIEW: remove the unused `provideDynamicComponents` and `DefaultFormReactiveOptions` helpers
vs keep them as public exports - both have no callers, docs or tests and are artifacts of the old Angular port; the
other `for-react-common` data helpers stay because they are still exported/tested.

DECISION FLAGGED FOR REVIEW: export all 25 missing component theme modules from `src/lib/components/index.ts` vs
leave the current 39-of-64 partial barrel - every `theme.ts` is a required public component contract; the reference
barrel is itself partial, so this is a deliberate final React surface decision.

DECISION FLAGGED FOR REVIEW: migrate only the three legacy registration calls in
`demo/pages/dashboard-builder/demo-components.tsx` (R33-owned) and five in `src/charts/register-charts.ts`
(R22-owned) vs leave the legacy API for them - deleting the symbol requires moving every caller (W2); no other
demo/charts behavior is touched.

DECISION FLAGGED FOR REVIEW: update `workdocs/5-HowToUse.md` and the component skill while leaving root
`README.md`, `workdocs/4-Description.md` and full missing entry sections (camera/scanner/terminal) to R33 - R16
names `5-HowToUse.md`, AGENTS says edit source docs not generated README, R33 owns release docs, and the working
tree has concurrent README edits.

## Throughput

- **Blocking first steps:** S1 legacy deletion and strict-only registry plus S2 default registration must land
  before the barrel/spec/doc slices because every caller and proof compiles against the removed files and the
  strict API.
- **Independent workstreams:** after S1/S2, S3 barrel/surface work and S4 lib-close spec are independent; S5 docs
  edit (`workdocs/5-HowToUse.md`, skill) touches no source file; one implementer remains safe for the row.
- **Shared mutable state:** `src/lib/components/index.ts`, `register-defaults.ts`, `engine/index.ts`,
  `public-apis.ts` and the surface/lib-close specs are edited sequentially in the row's final commits; no parallel
  writers.
- **Smallest safe decomposition:** one implementer, five small slices (S1-S5), one commit per slice; the row is
  mechanical cleanup plus two small behavior changes (strict default registration, complete theme barrel), so no
  lane split is needed.

## Complexity

- Score: 5
- Justification: nine legacy files removed, the registry loses its last legacy API with caller and test migration,
  68 default registrations gain explicit kinds and strict idempotence, 25 component themes are added to the final
  barrel, and the root how-to and component skill are corrected with a deterministic leftover scan; seven one-way
  doors and sixteen criteria, no data migration and no new dependency.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/engine.spec.ts`, `tests/unit/engine/core/registry.spec.tsx`,
`tests/unit/engine/core/exports.spec.ts`, `tests/unit/components/crud-contract.spec.tsx`,
`tests/unit/components/modal.spec.tsx`, `tests/unit/components/offcanvas.spec.tsx`,
`tests/unit/components/pin-modal.spec.tsx`, `tests/unit/components/theme-contract.spec.tsx`,
`tests/unit/components/surfaces-contract.spec.tsx`, `tests/unit/components/layout-contract.spec.tsx`
and the five POLICY S2 specs guard the final public surface, the strict registry, default
registration, component contracts and security sinks; the new `tests/unit/lib-close.spec.ts`
guards file deletion, caller migration, default kinds/idempotence, the leftover scan and the docs
updates; `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular` and
`check-program.mjs` guard the full suite, emitted package surface, acyclicity and program row
inventory. `checks.md` C1-C16 name the added/changed checks and proofs.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the approved R13/R14/R15 and
concurrent integrated entry work uncommitted in the working tree (preserved); details in
`evidence/baseline-gates.md`.

- `npm run lint` - exit 0, clean
- `npx tsc --noEmit -p tsconfig.json` - exit 0, no output
- Scoped Jest (surface, rendering, engine, registry, exports, modal, offcanvas, pin-modal, crud-contract,
  surfaces-contract, layout-contract) - 11 suites / 127 tests passed (7.062 s)
- `npm run test:circular` - exit 0 (`no circular dependency was found in your project.`)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`)
- Build-only gates (`build:prod`, `test:lib`, `build:demo`, `build-storybook`) were not re-run by the planner
  because they write generated output outside the allowed R16 planning folder; the R15 completion report records
  them green on the same working tree before the concurrent entry work.

No gate is red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/`
absent; codegraph answered `not indexed`) exist in this checkout. Reference for-angular moved to `285fee53`; only
`src/lib/components/index.ts` changed on the R16 reference paths from `b618a724` (`evidence/reference-delta.md`).

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available (harness exposes no token report for this run)
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/lib-close/`:

- `plan.md` - 16 EARS criteria in 5 slices, 7 one-way doors, Shape with path/drawing/`Data: none`, Surface `None`,
  exact Files to change (delete/modify/create/verified unchanged), React-inapplicable list, Out of scope,
  Assumptions (5 flagged decisions + 5 settled), Differences from the source, Sources, Skills, Complexity (5) and
  Regression test (`required`).
- `checks.md` - 15 checks in 5 slices, fixed test names/counts, Coverage join (16 sets including the 16 acceptance
  criteria), Swept (9 dimensions), Handoff.
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md` - both dispatch prompts with the feature playbook steps copied as
  written, the `## Code map` (no Graphify/CodeGraph index: `First query: no index - use the paths below.`), the
  task's skills by path in read order, and the `## Files to change` list in the implementer prompt.
- `REPORT.md` (this file).

Planner validators: `validate_plan.py` exit 0 (0 errors, 0 warnings); `validate_checks.py` exit 0 (0 errors, 4
warnings - lone command proofs for the lint/tsc/build/grep gates in C15, same class as R14/R15 findings).
`build-prompt.py --check-map` on both dispatch prompts: exit 0.

No code change, no test change, no package change, no commit, no push, no install, no worktree, no other agent;
R13/R14/R15 and the concurrent integrated entry work preserved (working-tree changes and unrelated files were not
altered). Documented symbols: none (planning artifacts only; the implementer documents `RgxComponentRegistry`,
`registerDefaultComponents`, the final barrels and the updated docs).

R13/R14/R15 preserved in the working tree; no file outside `workdocs/ai/specs/features/lib-close/` was created or
edited by this planning run. Reference commit: `285fee53`. No UI screen is added or changed, so no screenshot
capture applies; the live proof is the fixed Jest/gates set in `checks.md`.

STATUS: DONE

## Implementer completion

Executed row R16 `lib-close` in five slices on branch `DECAF-895_newForReact` (working tree, base
`d42839210fd30e6b0f590e90489b445699e421cd`). The page prompt for this lane asked for no commit,
push, install, worktree, subagent or secrets, so all changes are uncommitted in the working tree.

Code index: not used: no Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent; codegraph answered `not indexed`); the planner's Code map paths were used.

### What was built

- S1: deleted the nine legacy engine files (`RgxComponentDirective`, `RgxParentComponentDirective`,
  `RgxRenderableComponentDirective`, `RgxFormFieldDirective`, `RgxFormDirective`, `RgxPageDirective`,
  `RgxModelPageDirective`, `RgxEventHandler`, `DynamicModule`), removed their `src/lib/engine/index.ts`
  exports (keeping `../guards/index.js`, `./uidecorators/index.js` and `./routes.js`), removed
  `provideDynamicComponents` (`src/lib/for-react-common.ts`) and `DefaultFormReactiveOptions`
  (`src/lib/engine/constants.ts`, plus its `ICrudFormOptions` import), and changed the
  `src/lib/hooks/useRgxForm.ts` logger scope to `useRgxForm`.
- S2: removed the legacy `RgxComponentRegistry.register` and updated its JSDoc; rewrote
  `src/lib/components/register-defaults.ts` around one typed
  `DEFAULT_COMPONENTS: ReadonlyArray<[string, ComponentType<any>, RgxComponentKind]>` table
  (68 entries: 16 `field`, 52 `display`; image/dropdown/tooltip/visible-when stay unregistered)
  calling `RgxRenderingEngine.registerComponent(tag, component, { kind })` in a loop with no
  module-level `registered` flag; migrated `modal.helpers.ts` (confirm `display`), `pin-modal.ts`
  (pin `field`), `src/charts/register-charts.ts` (five chart tags `display`) and
  `demo/pages/dashboard-builder/demo-components.tsx` (three demo tags `display`) to the strict
  engine API; migrated the modal/offcanvas/engine/registry/pin-modal specs.
- S3: added the 25 missing `theme.ts` exports to `src/lib/components/index.ts` (all 64 component
  themes now public; `DecafMenuList`, `table/useTable.ts` and `crud-form/model-props.ts` stay
  internal; R18 `RgxDashboard`, `dashboard.types`, `dashboard.utils`, `RgxModelBuilder` stay
  exported); updated `tests/unit/surface.spec.ts` to 11 tests with the two fixed new tests and the
  removed-symbol/internal-helper assertions; left `tests/unit/rendering.spec.tsx` at 5 tests and
  its 68-selector list.
- S4: updated `workdocs/5-HowToUse.md` (exact root install command, React `>= 19` and the required
  Ionic/React Router peers, `setupIonicReact()` + `registerDefaultComponents()` +
  `RgxI18nProvider` + `DecafRenderer` example without `getRgxRenderingEngine().render`, strict
  68-tag 16-field/52-display registration statement, custom tags through
  `RgxRenderingEngine.registerComponent(tag, component, { kind })`, and the integrated subpath
  `Decaf*` names plus `register<Entry>Components()` helpers) and the registration section of
  `workdocs/ai/skills/decaf-react-component/SKILL.md`.
- S5: added `tests/unit/lib-close.spec.ts` (6 fixed tests), ran the live scenario and gates, saved
  the proofs in `evidence/R16-IMPLEMENT.md` and `evidence/after-lib-close.md`.

### Fixed test counts (observed)

| Spec | Fixed | Observed |
| --- | ---: | ---: |
| `tests/unit/surface.spec.ts` | 11 | 11 passed |
| `tests/unit/lib-close.spec.ts` | 6 | 6 passed |
| `tests/unit/engine.spec.ts` | 6 | 6 passed |
| `tests/unit/engine/core/registry.spec.tsx` | 9 | 9 passed |
| `tests/unit/rendering.spec.tsx` | 5 | 5 passed |
| `tests/unit/components/crud-contract.spec.tsx` | 4 | 4 passed |
| `tests/unit/components/modal.spec.tsx` | 27 | 27 passed (group total 71 with offcanvas 37 + pin-modal 7) |
| `tests/unit/components/offcanvas.spec.tsx` | 37 | 37 passed |
| `tests/unit/components/pin-modal.spec.tsx` | 7 | 7 passed (entry `ngx-decaf-pin` kind `field`) |
| `tests/unit/engine/core/exports.spec.ts` | 6 | 6 passed |
| `tests/unit/components/theme-contract.spec.tsx` | 8 | 8 passed |
| `tests/unit/components/surfaces-contract.spec.tsx` | 8 | 8 passed |
| `tests/unit/components/layout-contract.spec.tsx` | 8 | 8 passed |

### Deviations and difficulties

- `DEFAULT_COMPONENTS` is declared inside `registerDefaultComponents()` (one typed table, built
  per call) rather than as a module-level constant. The first full-suite run failed
  `tests/unit/engine/contract/crud-route.spec.tsx` (2 tests) because a module-level table captured
  the `DecafList` binding at module load, before the R15 spec's `jest.spyOn` installed its spy;
  building the table at registration time keeps component references resolved when
  `registerDefaultComponents()` runs and the R15 contract stays green unchanged.
- The table type is `[string, ComponentType<any>, RgxComponentKind]`: bare `ComponentType` defaults
  props to `{}` and rejects components with required props such as `DecafPagination`,
  `DecafMenuList` and `DecafIMenu`.
- `npm run build:prod` refreshed `src/assets/core.css` (generated by `scripts/build-lib-css.mjs`,
  already modified in the working tree before this row). It was left uncommitted with the rest of
  the working tree.
- `evidence/R16-IMPLEMENT.md` is the lane's evidence file (per the lane prompt) and
  `evidence/after-lib-close.md` is the plan-named copy of the same proofs.

### Implementer flagged decisions

DECISION FLAGGED FOR REVIEW: no commits were made, all R16 changes stay uncommitted in the working
tree, vs one commit per slice in `IMPLEMENTER-PROMPT.md` - the dispatched lane prompt explicitly
forbade commits; the reviewer diffs the working tree.

DECISION FLAGGED FOR REVIEW: the `DEFAULT_COMPONENTS` table is built inside
`registerDefaultComponents()` on each call vs a module-level constant table - a module-level table
snapshots imported component references before test spies, breaking the R15
`crud-route.spec.tsx` contract (2 tests); building per call keeps the single typed table and
preserves R15 unchanged.

DECISION FLAGGED FOR REVIEW: table entry type uses `ComponentType<any>` vs bare `ComponentType` -
bare `ComponentType` fails `tsc` for components with required props (`DecafPagination`,
`DecafMenuList`, `DecafIMenu`); no runtime or surface change.

DECISION FLAGGED FOR REVIEW: the generated `src/assets/core.css` refreshed by `npm run build:prod`
is left modified and uncommitted vs committing it per the R07-R15 precedent - the lane prompt
forbids commits.

The planner's five flagged decisions (legacy register/ComponentRegistry ownership, dead helpers,
complete theme barrel, demo/charts call-site migration, docs scope) were applied as recorded in
`## Decision`; no plan criterion was changed.

### Documented symbols

- `RgxComponentRegistry` class, `registerStrict`, `get`, `entries`, `entry` - `src/lib/engine/ComponentRegistry.ts`
  (strict-only contract, duplicate refusal, kind default, same-component no-op).
- Engine barrel file doc - `src/lib/engine/index.ts` (removed legacy directive/emitter/DynamicModule exports).
- `registerDefaultComponents` and the `DEFAULT_COMPONENTS` table - `src/lib/components/register-defaults.ts`
  (strict engine API, explicit kinds, same-component idempotence, clear restore, conflict `InternalError`).
- Component barrel file doc - `src/lib/components/index.ts`.
- `ensureConfirmTagRegistered` (`src/lib/components/modal/modal.helpers.ts`) and `presentModalPin`
  (`src/lib/components/form-elements/pin/pin-modal.ts`) - strict `display`/`field` registration.
- `workdocs/5-HowToUse.md` root usage, registration/peers contract and integrated subpath names;
  `workdocs/ai/skills/decaf-react-component/SKILL.md` registration section.

### Changed files

Deleted: `src/lib/engine/RgxComponentDirective.ts`, `RgxParentComponentDirective.ts`,
`RgxRenderableComponentDirective.ts`, `RgxFormFieldDirective.ts`, `RgxFormDirective.ts`,
`RgxPageDirective.ts`, `RgxModelPageDirective.ts`, `RgxEventHandler.ts`, `DynamicModule.ts`.

Modified: `src/lib/engine/ComponentRegistry.ts`, `src/lib/engine/index.ts`,
`src/lib/engine/constants.ts`, `src/lib/components/register-defaults.ts`,
`src/lib/components/index.ts`, `src/lib/for-react-common.ts`, `src/lib/hooks/useRgxForm.ts`,
`src/lib/components/modal/modal.helpers.ts`, `src/lib/components/form-elements/pin/pin-modal.ts`,
`src/charts/register-charts.ts`, `demo/pages/dashboard-builder/demo-components.tsx`,
`tests/unit/surface.spec.ts`, `tests/unit/engine.spec.ts`,
`tests/unit/engine/core/registry.spec.tsx`, `tests/unit/components/crud-contract.spec.tsx`,
`tests/unit/components/modal.spec.tsx`, `tests/unit/components/offcanvas.spec.tsx`,
`tests/unit/components/pin-modal.spec.tsx`, `workdocs/5-HowToUse.md`,
`workdocs/ai/skills/decaf-react-component/SKILL.md`,
`workdocs/ai/specs/features/lib-close/REPORT.md`, generated `src/assets/core.css`.

Created: `tests/unit/lib-close.spec.ts`, `workdocs/ai/specs/features/lib-close/evidence/R16-IMPLEMENT.md`,
`workdocs/ai/specs/features/lib-close/evidence/after-lib-close.md`.

Verified unchanged: `src/lib/public-apis.ts`, `src/lib/index.ts`, `src/index.ts`,
`src/lib/model-builder/index.ts`, `src/global.d.ts`, `package.json`, `package-lock.json`,
`src/lib/components/dashboard/**`, `src/lib/components/model-builder/RgxModelBuilder.tsx`,
`src/lib/utils/structured-output.ts`, `src/agent/**`, `src/diagrams/**`, root `README.md`,
`workdocs/4-Description.md`.

R13/R14/R15 preserved: R13 CRUD, R14 lists-and-tables and R15 routes-page-shell files and
contracts are untouched except the sanctioned shared-file/call-site/spec migrations above; the
full suite passes with R13/R14/R15 specs included.

### Proofs (checks.md groups, verbatim excerpts)

Run surface
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts
PASS tests/unit/surface.spec.ts
    ✓ exports the complete component surface (6 ms)
    ✓ removes the legacy engine directives RgxEventEmitter DynamicModule and legacy register from the root surface (1 ms)
    ✓ exports every component theme constant from the root surface (11 ms)
    ✓ exports engine, services, pipes, and utils (4 ms)
    ✓ exports the seven components and themes registers all seven tags and drops the legacy names (2 ms)
    ✓ removes the legacy list table filter searchbar pagination and list-item and migrates callers and guards (1 ms)
    ✓ does not export the removed Rgx icon and SVG directive
    ✓ exports the for-angular helper parity functions (1 ms)
    ✓ exposes the session ram adapter flavour (18 ms)
    ✓ returns no repository when the model is not registered
    ✓ resolves the window-backed adapter flavour (1 ms)
Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Snapshots:   0 total
Time:        0.833 s, estimated 1 s
Ran all test suites matching tests/unit/surface.spec.ts.
exit: 0  duration_ms: 1502
```

Run libclose
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/lib-close.spec.ts
PASS tests/unit/lib-close.spec.ts
    ✓ removes the seven legacy directive classes RgxEventEmitter and DynamicModule from src/lib (265 ms)
    ✓ leaves only the R18 dashboard model-builder and structured-output legacy files under src/lib (2 ms)
    ✓ removes the legacy register API and migrates every caller in src, tests and demo (44 ms)
    ✓ registers the default components with the strict engine API kinds and idempotence (9 ms)
    ✓ updates workdocs/5-HowToUse.md to the final root usage registration and peer requirements (1 ms)
    ✓ updates the decaf-react-component skill to the final registration contract (1 ms)
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        1.102 s
Ran all test suites matching tests/unit/lib-close.spec.ts.
exit: 0  duration_ms: 1471
```

Run engine
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine.spec.ts
PASS tests/unit/engine.spec.ts
    ✓ registers and retrieves components by tag (1 ms)
    ✓ renders a field definition using the registry (11 ms)
    ✓ stores and parses control values (1 ms)
    ✓ supports nested child forms via childOf (1 ms)
    ✓ attaches validateFn when validation keys are present (1 ms)
    ✓ returns a validator that reports errors for required fields
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        0.617 s, estimated 1 s
Ran all test suites matching tests/unit/engine.spec.ts.
exit: 0  duration_ms: 979
```

Run registry
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/registry.spec.tsx
PASS tests/unit/engine/core/registry.spec.tsx
    ✓ rejects a second component for a tag and keeps the first (8 ms)
    ✓ accepts the same component twice (1 ms)
    ✓ replaces a component with override
    ✓ rejects an unknown tag (1 ms)
    ✓ returns a snapshot of the registered components
    ✓ defaults kind to display and passes field to the node (8 ms)
    ✓ registers the default components once (1 ms)
    ✓ removes the legacy silent register API
    ✓ rejects a request that cannot be resolved (3 ms)
Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
Snapshots:   0 total
Time:        0.805 s, estimated 1 s
Ran all test suites matching tests/unit/engine/core/registry.spec.tsx.
exit: 0  duration_ms: 1158
```

Run rendering
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/rendering.spec.tsx
PASS tests/unit/rendering.spec.tsx
    ✓ converts ui-decorators metadata into a field definition (14 ms)
    ✓ renders a model through the engine and the component registry (70 ms)
    ✓ renders a model instance through DecafRenderer (8 ms)
    ✓ registers every component selector exposed by for-angular (2 ms)
    ✓ keeps form state in the shared form service (1 ms)
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
Snapshots:   0 total
Time:        0.987 s, estimated 1 s
Ran all test suites matching tests/unit/rendering.spec.tsx.
exit: 0  duration_ms: 1362
```

Run crud
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-contract.spec.tsx
PASS tests/unit/components/crud-contract.spec.tsx
    ✓ exports the CRUD surface and registers the seven tags (19 ms)
    ✓ gives every CRUD component its folder README story and spec (3 ms)
    ✓ renders the components under StrictMode and on the server without window and never uses forwardRef (55 ms)
    ✓ keeps every CRUD theme module type only and matches the for-angular reference (115 ms)
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
Snapshots:   0 total
Time:        1.325 s
Ran all test suites matching tests/unit/components/crud-contract.spec.tsx.
exit: 0  duration_ms: 1724
```

Run modal
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal.spec.tsx tests/unit/components/offcanvas.spec.tsx tests/unit/components/pin-modal.spec.tsx
PASS tests/unit/components/modal.spec.tsx
    ✓ ships the ported modal stylesheet without a palette declaration (63 ms)
    ✓ declares the for-angular prop defaults (85 ms)
    ✓ renders one IonModal with the host classes variants and resolved options (66 ms)
    ✓ adds the dark palette class and forwards the ref to the IonModal element (74 ms)
    ✓ renders the centered panel dialog with the header title and floating variants (89 ms)
    ✓ translates the title and follows language changes (72 ms)
    ✓ sanitizes the translated title through the HTML sink (72 ms)
    ✓ renders the expand toggle and flips the expanded state and labels (77 ms)
    ✓ renders the close button and cancels the modal (71 ms)
    ✓ derives the icon color from the header background transparency and lightbox (85 ms)
    ✓ renders the panel body and loading spinner when no content source is set (77 ms)
    ✓ renders inline content before or after the main content and children after (94 ms)
    ✓ sanitizes a hostile string inlineContent (72 ms)
    ✓ rebuilds an HTMLElement inlineContent images-only skipping non-image content (88 ms)
    ✓ attaches HTMLElement images once per element and resets on swap (78 ms)
    ✓ renders a ReactNode inlineContent as a trusted child (70 ms)
    ✓ renders the model hop through DecafRenderer and prefers it over tag (72 ms)
    ✓ renders the tag hop only with globals and renders nothing for an unresolvable model (73 ms)
    ✓ ignores field events and confirms or cancels on child emissions (70 ms)
    ✓ routes submit outcomes with data to confirm and without data to cancel (69 ms)
    ✓ merges options three layers in prepare and binds handlers onto the model (69 ms)
    ✓ presents with removeFocusTrap and cancels on browser popstate once (75 ms)
    ✓ dismisses through IonModal with cancel and confirm roles and emits pending details (76 ms)
    ✓ emits the dismissal detail data or event on willDismiss (73 ms)
    ✓ accepts deep-frozen options and globals without mutation (66 ms)
    ✓ overrides every modal theme slot through the theme prop (125 ms)
    ✓ renders every modal theme slot from the constant (75 ms)
PASS tests/unit/components/pin-modal.spec.tsx
    ✓ registers the pin tag and presents ngx-decaf-pin with the modal pin classes and globals (204 ms)
    ✓ returns undefined without a document (201 ms)
    ✓ returns the presented adapter by default without awaiting dismissal (227 ms)
    ✓ resolves the confirmed code when awaitDismiss is true (202 ms)
    ✓ resolves undefined when awaitDismiss is true and the modal is cancelled (200 ms)
    ✓ confirms the modal with the code when codeCompleteEvent carries data (205 ms)
    ✓ ignores a data-less codeChangeEvent in the modal (204 ms)
PASS tests/unit/components/offcanvas.spec.tsx
    ✓ ships the ported offcanvas stylesheet without a host selector or palette (1 ms)
    ✓ has the documented defaults and renders an inert closed panel (5 ms)
    ✓ renders no Ionic elements and renders on the server without window (8 ms)
    ✓ keeps the panel in flow in push mode and renders no mask (16 ms)
    ✓ renders every theme slot for each side and open state (8 ms)
    ✓ paints the panel shadow only while open (4 ms)
    ✓ renders the mask and its states only with the overlay (3 ms)
    ✓ renders the title as translated text with the close action and empty message (4 ms)
    ✓ renders the title as text never as HTML (2 ms)
    ✓ renders the icon button and none close variants and override props (5 ms)
    ✓ hides the whole header when none is set with no title and no header prop (2 ms)
    ✓ renders content by children and by renderer model or tag (18 ms)
    ✓ opens closes and toggles through the handle and emits the lifecycle outputs in order (4 ms)
    ✓ locks page scroll while the overlay is open and restores it on close (4 ms)
    ✓ moves focus into the panel on open and restores it on close (5 ms)
    ✓ leaves focus outside when the user closed the panel from an outside control (4 ms)
    ✓ closes on Escape unless escClose is false and honours defaultPrevented (7 ms)
    ✓ wraps the overlay Tab focus from the last focusable element to the first and back (5 ms)
    ✓ keeps focus on the overlay panel when it has no focusable element (2 ms)
    ✓ pulls focus back into the overlay panel when focus lands outside (4 ms)
    ✓ does not contain focus without the overlay (3 ms)
    ✓ closes on an outside click but not on a drag or a lone pointerup (10 ms)
    ✓ does not close when the confirming click is default-prevented (4 ms)
    ✓ does not close on outside clicks when bgClose is false (4 ms)
    ✓ lets the clicked toggle control close the panel instead of being flipped back open (13 ms)
    ✓ never closes on an outside click in push mode but Escape still closes (5 ms)
    ✓ releases the document listeners and the scroll lock on destroy (2 ms)
    ✓ overrides every offcanvas theme slot through the theme prop (42 ms)
      ✓ never touches the popover layer by default and keeps the closed panel out of it (3 ms)
      ✓ escapes into the top layer while open when fullscreen is on (2 ms)
      ✓ applies the UA-neutralizing fullscreen root classes (2 ms)
      ✓ returns to the page only after the slide-out transition ends (3 ms)
      ✓ falls back to the hide timer when no transitionend fires (325 ms)
      ✓ re-shows after a close that is still sliding out (5 ms)
      ✓ toggles the top layer while the panel stays open (3 ms)
      ✓ has no effect in push mode the panel never leaves the flow (2 ms)
      ✓ cancels the deferred exit on destroy no stray hide lands later (407 ms)
Test Suites: 3 passed, 3 total
Tests:       71 passed, 71 total
Snapshots:   0 total
Time:        5.682 s, estimated 6 s
Ran all test suites matching tests/unit/components/modal.spec.tsx|tests/unit/components/offcanvas.spec.tsx|tests/unit/components/pin-modal.spec.tsx.
exit: 0  duration_ms: 6195
```

Run exports
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/exports.spec.ts
PASS tests/unit/engine/core/exports.spec.ts
    ✓ exports the engine core from the package root (445 ms)
    ✓ exports the form store hooks and theme from the package root (1 ms)
    ✓ removes the repository directive, Dynamic and the axios adapter from the package root
    ✓ keeps the ModelBuilder and AttributeBuilder re-exports on the package root
    ✓ exports the data and transaction hooks and handlers from the package root (1 ms)
    ✓ requires React 19 as a peer
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        0.947 s, estimated 1 s
Ran all test suites matching tests/unit/engine/core/exports.spec.ts.
exit: 0  duration_ms: 1343
```

Run theme
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-contract.spec.tsx tests/unit/components/surfaces-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx
PASS tests/unit/components/theme-contract.spec.tsx
    ✓ exports the shared component unions from src/lib/shared/types.ts (2 ms)
    ✓ renames RgxIcon to DecafIcon and removes its legacy CSS sheet (1 ms)
    ✓ removes RgxSvgDirective and exports useRgxSvg (342 ms)
    ✓ gives every primitive its folder README story spec and theme module (4 ms)
    ✓ keeps every theme module free of runtime imports (1 ms)
    ✓ renders every primitive under StrictMode and on the server without window (31 ms)
    ✓ never uses forwardRef in a component source
    ✓ ships the decaf-react-component repository skill (1 ms)
PASS tests/unit/components/layout-contract.spec.tsx
    ✓ gives every R08 component its pattern files and non-empty spec (8 ms)
    ✓ keeps every R08 theme module free of runtime imports (1 ms)
    ✓ renders every R08 component under StrictMode and on the server without window (13 ms)
    ✓ never uses forwardRef in a R08 component source
    ✓ exports the R08 shared type vocabulary from src/lib/shared/types.ts
    ✓ removes the legacy RgxLayout RgxTooltip and layout stylesheet
    ✓ registers the five R08 engine tags and leaves the four components unregistered (1 ms)
    ✓ exports the R08 components hooks helpers and access rules from the package root (1 ms)
PASS tests/unit/components/surfaces-contract.spec.tsx
    ✓ gives every R07 component its pattern files and non-empty spec (5 ms)
    ✓ keeps every R07 theme module free of runtime imports
    ✓ renders every R07 component under StrictMode and on the server without window (23 ms)
    ✓ never uses forwardRef in a R07 component source
    ✓ exports the R07 shared type vocabulary from src/lib/shared/types.ts
    ✓ copies the six fixed grid images into src/assets/images/grid-image (1 ms)
    ✓ removes the legacy RgxCard RgxContainer and RgxEmptyState files
    ✓ registers the eight R07 engine tags and leaves the image components unregistered
Test Suites: 3 passed, 3 total
Tests:       24 passed, 24 total
Snapshots:   0 total
Time:        1.407 s
Ran all test suites matching tests/unit/components/theme-contract.spec.tsx|tests/unit/components/surfaces-contract.spec.tsx|tests/unit/components/layout-contract.spec.tsx.
exit: 0  duration_ms: 1895
```

Run s2
```
$ NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx
PASS tests/integration/fa1-empty-state-xss.spec.tsx
    ✓ DecafList renders the search value in the empty-state subtitle as inert text (64 ms)
    ✓ DecafTable renders the search value in the empty-state subtitle as inert text (16 ms)
    ✓ DecafEmptyState escapes the search value before the subtitle interpolation (5 ms)
    ✓ DecafEmptyState keeps attribute breakout payload inert (3 ms)
    ✓ DecafEmptyState keeps svg onload payload inert (2 ms)
    ✓ DecafEmptyState keeps script tag payload inert (2 ms)
    ✓ DecafEmptyState keeps svg use data url payload inert (3 ms)
PASS tests/unit/security-f2-html-sinks.spec.tsx
    ✓ sanitizes a hostile DecafCardDescription content item while preserving benign markup (7 ms)
    ✓ sanitizes string inlineContent inside the open modal (16 ms)
    ✓ sanitizes a hostile DecafEmptyState subtitle while preserving benign markup (4 ms)
    ✓ sanitizes the SMIL set payload from DecafCardDescription content (2 ms)
    ✓ strips every SMIL animation element from DecafEmptyState subtitle (3 ms)
    ✓ sanitizes the legacy animateColor payload from DecafCardDescription content (1 ms)
PASS tests/unit/security-f3-url-allowlist.spec.tsx
    ✓ allows safe DecafEmptyState buttonLink targets and blocks dangerous ones (49 ms)
    ✓ binds allowed DecafCard href and image sources and drops unsafe ones (11 ms)
    ✓ binds allowed DecafImage sources and omits unsafe ones (4 ms)
    ✓ binds the allowed href https://example.test/next unchanged
    ✓ binds the allowed href /relative-path unchanged
    ✓ binds the allowed href docs/page unchanged (1 ms)
    ✓ does not bind a dangerous href for javascript:alert(document.domain) (1 ms)
    ✓ does not bind a dangerous href for vbscript:alert(document.domain)
    ✓ does not bind a dangerous href for data:text/html,<script>alert(document.domain)</script> (1 ms)
    ✓ binds the allowed href https://example.test/next unchanged (1 ms)
    ✓ binds the allowed href /relative-path unchanged (1 ms)
    ✓ binds the allowed href docs/page unchanged
    ✓ does not bind a dangerous href for javascript:alert(document.domain) (1 ms)
    ✓ does not bind a dangerous href for vbscript:alert(document.domain)
    ✓ does not bind a dangerous href for data:text/html,<script>alert(document.domain)</script>
    ✓ binds the allowed image sources unchanged (1 ms)
    ✓ falls back to the built-in asset for an unsafe source javascript:alert(document.domain) (1 ms)
    ✓ falls back to the built-in asset for an unsafe source vbscript:alert(document.domain) (1 ms)
    ✓ falls back to the built-in asset for an unsafe source data:text/html,<script>alert(document.domain)</script> (1 ms)
PASS tests/unit/barcode-sink-gate.spec.tsx
    ✓ rejects hostile encoder output with an onload handler before it reaches the DOM (11 ms)
    ✓ rejects hostile encoder output with an inline script before it reaches the DOM (5 ms)
    ✓ runs validateBarcodeSvg on encoder output and writes no HTML string sink (4 ms)
    ✓ binds the exact validated markup as an imported svg node when the encoder output passes the gate (5 ms)
PASS tests/integration/fa2-svg-sanitizer.spec.tsx
    ✓ loadSvg rejects same-origin SVG with script element (4 ms)
    ✓ loadSvg rejects same-origin SVG with root onload handler (1 ms)
    ✓ loadSvg rejects same-origin SVG with foreignObject html breakout (2 ms)
    ✓ loadSvg rejects same-origin SVG with javascript xlink:href (8 ms)
    ✓ loadSvg rejects same-origin SVG with data: use href (2 ms)
    ✓ loadSvg rejects same-origin SVG with animation vector (1 ms)
    ✓ loadSvg does not execute a hostile cross-origin SVG (2 ms)
    ✓ loadSvg still injects a benign same-origin SVG (2 ms)
    ✓ useRgxSvg applies the same rejection through loadSvg (5 ms)
Test Suites: 5 passed, 5 total
Tests:       45 passed, 45 total
Snapshots:   0 total
Time:        1.438 s
Ran all test suites matching tests/unit/security-f2-html-sinks.spec.tsx|tests/unit/security-f3-url-allowlist.spec.tsx|tests/unit/barcode-sink-gate.spec.tsx|tests/integration/fa1-empty-state-xss.spec.tsx|tests/integration/fa2-svg-sanitizer.spec.tsx.
exit: 0  duration_ms: 1855
```

### Row gates

### lint
```
$ npm run lint

> @decaf-ts/for-react@0.0.1 lint
> eslint .

exit: 0  duration_ms: 9002
```

### tsc
```
$ npx tsc --noEmit -p tsconfig.json
exit: 0  duration_ms: 6705
```

### circular
```
$ npm run test:circular

> @decaf-ts/for-react@0.0.1 test:circular
> dpdm -T --no-warning --no-tree --exit-code circular:1 ./src/index.ts

- Start analyzing dependencies...
[32m✔[39m [251/251] Analyze done!
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.

exit: 0  duration_ms: 1336
```

### program
```
$ node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
ok: 34 rows, 357 for-angular sources, 25 contracts
exit: 0  duration_ms: 743
```

### lib
```
$ npm run test:lib

> @decaf-ts/for-react@0.0.1 test:lib
> node scripts/test-lib.mjs

PASS  . esm artifact
PASS  . cjs artifact
PASS  . import-types artifact
PASS  . require-types artifact
PASS  ./code-editor esm artifact
PASS  ./code-editor cjs artifact
PASS  ./code-editor import-types artifact
PASS  ./code-editor require-types artifact
PASS  ./gantt esm artifact
PASS  ./gantt cjs artifact
PASS  ./gantt import-types artifact
PASS  ./gantt require-types artifact
PASS  ./diagrams esm artifact
PASS  ./diagrams cjs artifact
PASS  ./diagrams import-types artifact
PASS  ./diagrams require-types artifact
PASS  ./barcode esm artifact
PASS  ./barcode import-types artifact
PASS  ./math esm artifact
PASS  ./math cjs artifact
PASS  ./math import-types artifact
PASS  ./math require-types artifact
PASS  ./cron esm artifact
PASS  ./cron cjs artifact
PASS  ./cron import-types artifact
PASS  ./cron require-types artifact
PASS  ./calendar esm artifact
PASS  ./calendar cjs artifact
PASS  ./calendar import-types artifact
PASS  ./calendar require-types artifact
PASS  ./camera esm artifact
PASS  ./camera cjs artifact
PASS  ./camera import-types artifact
PASS  ./camera require-types artifact
PASS  ./scanner esm artifact
PASS  ./scanner cjs artifact
PASS  ./scanner import-types artifact
PASS  ./scanner require-types artifact
PASS  ./kanban esm artifact
PASS  ./kanban cjs artifact
PASS  ./kanban import-types artifact
PASS  ./kanban require-types artifact
PASS  ./scrum esm artifact
PASS  ./scrum cjs artifact
PASS  ./scrum import-types artifact
PASS  ./scrum require-types artifact
PASS  ./storyboard esm artifact
PASS  ./storyboard cjs artifact
PASS  ./storyboard import-types artifact
PASS  ./storyboard require-types artifact
PASS  ./charts esm artifact
PASS  ./charts cjs artifact
PASS  ./charts import-types artifact
PASS  ./charts require-types artifact
PASS  ./agent esm artifact
PASS  ./agent cjs artifact
PASS  ./agent import-types artifact
PASS  ./agent require-types artifact
PASS  ./terminal esm artifact
PASS  ./terminal cjs artifact
PASS  ./terminal import-types artifact
PASS  ./terminal require-types artifact
PASS  . esm import
PASS  ./code-editor esm import
PASS  ./gantt esm import
PASS  ./diagrams esm import
PASS  ./barcode esm import
PASS  ./math esm import
PASS  ./cron esm import
PASS  ./calendar esm import
PASS  ./camera esm import
PASS  ./scanner esm import
PASS  ./kanban esm import
PASS  ./scrum esm import
PASS  ./storyboard esm import
PASS  ./charts esm import
PASS  ./agent esm import
PASS  ./terminal esm import
PASS  . cjs require
PASS  ./code-editor cjs require
PASS  ./gantt cjs require
PASS  ./diagrams cjs require
PASS  ./math cjs require
PASS  ./cron cjs require
PASS  ./calendar cjs require
PASS  ./camera cjs require
PASS  ./scanner cjs require
PASS  ./kanban cjs require
PASS  ./scrum cjs require
PASS  ./storyboard cjs require
PASS  ./charts cjs require
PASS  ./agent cjs require
PASS  ./terminal cjs require
PASS  root esm baseline surface
PASS  root esm ModelBuilder runtime
PASS  root cjs baseline surface
PASS  root cjs ModelBuilder runtime
PASS  root styles.css carries compiled theme
PASS  assets/icons-sprites.svg emitted
PASS  esm and cjs subpath parity

test:lib OK — 16 esm, 15 cjs and 62 declared targets verified
exit: 0  duration_ms: 1338
```


Full gates (verbatim tails from the final runs):

```
$ npm run test:all
Test Suites: 355 passed, 355 total
Tests:       3936 passed, 3936 total
Snapshots:   0 total
Time:        135.054 s
Ran all test suites matching /tests.
```

```
$ npm run build:prod
[fix-declaration-specifiers] repaired 2842 specifier(s) across 914 of 1294 declaration file(s); all relative specifiers resolve
[copy-json-assets] copied 2 json file(s) to lib/cjs
[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css
[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets and 27 component stylesheets
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
```

```
$ npm run build:demo
✓ built in 19.74s
```

```
$ npm run build-storybook
│  Vite ✓ built in 16.88s
└  Storybook build completed successfully
```

STATUS: DONE
