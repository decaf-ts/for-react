# Planner trace - R16 lib-close

## Classification and route

- Route: **spec** (`plan.md` + `checks.md`) because this is a feature/cleanup row of the program roadmap touching
  more than 10 files (9 deletions, engine/component barrels, registration table, callers, specs and docs). No data
  migration and no completed spec exists for R16.
- Playbook: **feature** (named surface/registration shape, proven by fixed specs, docs assertions and gates). No
  `tiny-fix`/`small-fix`; the row is neither trivial nor a bug fix. Planning wrote only
  `workdocs/ai/specs/features/lib-close/{plan.md,checks.md,REPORT.md,IMPLEMENTER-PROMPT.md,REVIEWER-PROMPT.md,evidence/*}`;
  no source, test, package or shared file was changed, no commit/push/install/worktree/subagent was used.
- R13 `crud`, R14 `lists-and-tables`, R15 `routes-page-shell` and the concurrent integrated secondary-entry work are
  uncommitted in the working tree and are preserved. R17 (`agent-removal`), R18 (`builders`), R33
  (`demo-and-release-close`) and `src/diagrams` (AD-010/W8) stay out of scope.

## Trace: current state (base `d42839210fd30e6b0f590e90489b445699e421cd` + working tree)

- Engine barrel `src/lib/engine/index.ts`: lines 21-27 export the seven `Rgx*Directive` classes, line 20 exports
  engine `RgxEventHandler.js` (`RgxEventEmitter`) and line 32 exports `DynamicModule.js`; line 35 exports
  `../guards/index.js` (R15) and must stay.
- Legacy files still present: `src/lib/engine/{RgxComponentDirective,RgxParentComponentDirective,RgxRenderableComponentDirective,RgxFormFieldDirective,RgxFormDirective,RgxPageDirective,RgxModelPageDirective,RgxEventHandler,DynamicModule}.ts`.
  `RgxFormDirective` imports `DefaultFormReactiveOptions` (`src/lib/engine/constants.ts:124`); `RgxComponentDirective`
  imports `getModelRepository` from `for-react-common.ts`; no component extends the directive chain after R13-R15.
- Registry `src/lib/engine/ComponentRegistry.ts`: `RgxComponentRegistry` at line 42; legacy `register` at line 51
  silently replaces and preserves existing kind; `registerStrict` at line 70 enforces duplicate refusal and kind
  defaults to display; `RgxRenderingEngine.registerComponent` (`RgxRenderingEngine.tsx:236`) delegates to
  `registerStrict`; `components()` at line 250 reads snapshots/entries.
- Default registration `src/lib/components/register-defaults.ts`: 156 lines; `let registered = false` at line 71;
  `registerDefaultComponents()` at line 81; 68 legacy calls at lines 83-150; no kinds passed. Field-kind components
  identified from `useRgxField`/`useRgxSelectorField` usage: crud-field, file-upload, input, password-field,
  text-area, pin, checkbox, radio, range, select, multi-select, multi-input, date-picker, time-picker, file-input,
  folder-input (16); the other 52 are display (including R18 `ngx-decaf-dashboard` / `ngx-decaf-model-builder`).
- Legacy `register` callers: `src/lib/components/modal/modal.helpers.ts:34` (confirm display),
  `src/lib/components/form-elements/pin/pin-modal.ts:69` (pin should be field), `src/charts/register-charts.ts:29-33`
  (five display chart tags), `demo/pages/dashboard-builder/demo-components.tsx:150-152` (three display demo tags).
  Tests: `tests/unit/engine.spec.ts:2,11-24,29,38`, `tests/unit/engine/core/registry.spec.tsx:120`,
  `tests/unit/components/modal.spec.tsx:158-159`, `tests/unit/components/offcanvas.spec.tsx:160-164`,
  `tests/unit/components/pin-modal.spec.tsx` (clears registry and expects pin registration), plus
  `tests/unit/components/crud-contract.spec.tsx:281` reads the deleted `RgxFormDirective.ts`.
- Barrels: `src/lib/public-apis.ts` re-exports components, engine, handlers, hooks, directives, i18n, pipes, services,
  shared/ionic, shared/types, storage, utils, for-react-common, model-builder; `src/lib/index.ts` delegates to it and
  `src/index.ts` delegates to `./lib/index.js`; `src/lib/model-builder/index.ts` re-exports `ModelBuilder`,
  `AttributeBuilder` and `DecorateOption` with `import "@decaf-ts/core"` (AD-012); `src/global.d.ts` declares ambient
  stylesheets. `src/lib/components/index.ts` exports components and 39 of the 64 `theme.ts` modules; the 25 missing
  theme modules are listed in plan door 3. `DecafMenuList`, `table/useTable.ts` and `crud-form/model-props.ts` are
  intentionally internal.
- Leftovers scan facts at base: no `@angular/`, `NgModule`, `@Dynamic` or `reflectComponentType` under `src/lib`;
  `src/lib/hooks/useRgxForm.ts:191` logs under `"RgxFormDirective"`; `src/lib/for-react-common.ts:56` has unused
  `provideDynamicComponents`; `src/lib/engine/constants.ts:124` has unused `DefaultFormReactiveOptions`; the only
  `*.component.css` left under `src/lib` is `src/lib/components/dashboard/dashboard.component.css` (R18);
  `src/lib/components/dashboard/**`, `src/lib/components/model-builder/RgxModelBuilder.tsx` and
  `src/lib/utils/structured-output.ts` are the only old files left (R18).
- Docs `workdocs/5-HowToUse.md`: line 27 imports `getRgxRenderingEngine`; line 38-40 renders the removed
  `getRgxRenderingEngine().render(user)`; line 45 describes `registerDefaultComponents()` without kinds;
  lines 146 and 180 state React `>= 18`; lines 63, 69-70, 185, 200, 208, 213-214, 239, 244-247, 279, 328, 382 and
  388-390 + remaining hits name old entry components; line 559 says palette components register in
  `RgxComponentRegistry`; line 616-617 instructs custom tags in `RgxComponentRegistry`. Skill
  `workdocs/ai/skills/decaf-react-component/SKILL.md:77-78` teaches `register-defaults.ts` registers in
  `RgxComponentRegistry`. Root `README.md` is generated from `workdocs` sources and has concurrent uncommitted edits;
  `workdocs/4-Description.md:5,7,11` is stale but R33 owns final docs.
- Test baseline counts (scoped 11 suites / 127 tests, 7.062 s): surface 9, engine 7, registry 9, rendering 5,
  exports 6, modal 27, offcanvas 37, pin-modal 7, crud-contract 4, surfaces-contract 8, layout-contract 8,
  theme-contract 8 (`evidence/baseline-gates.md`).

## Data shape named first

- `RgxComponentKind = 'field' | 'display'` already exists (`ComponentRegistry.ts:11`); `IRgxRegisterComponentOptions`
  carries `{ kind?, override? }`; `IRgxComponentEntry` is `{ tag, component, kind }`.
- New literal shape in `register-defaults.ts`: `DEFAULT_COMPONENTS: ReadonlyArray<[string, ComponentType, RgxComponentKind]>`
  with 68 entries (16 field, 52 display); `registerDefaultComponents(): void` iterates and calls
  `RgxRenderingEngine.registerComponent(tag, component, { kind })`; no module state.
- Strict duplicate semantics are existing R01 behavior: same component no-op; different component throws
  `InternalError("Component already registered under <tag>")`; `override: true` replaces.
- No persisted entity or storage key changes.

## Shape decisions and modules

- See `PROPOSALS.md` (four forks) and `REPORT.md` `## Decision` for the chosen boundary lens and flagged decisions:
  remove legacy register + edit R01-owned `ComponentRegistry.ts`; remove dead `provideDynamicComponents` and
  `DefaultFormReactiveOptions`; export all 64 themes; migrate demo/charts call sites only; docs scope
  `workdocs/5-HowToUse.md` + skill with R33 owning root README/4-Description/full missing entry sections.
- Modules reused: `RgxComponentRegistry`, `RgxRenderingEngine.registerComponent/components`, existing 68 component
  imports, `public-apis.ts` barrel chain, `mergeTheme`, existing per-component theme modules, existing Jest/RTL setup.
- No new dependency, no source new file except test/docs; deleted files listed in plan AC1; files changed listed in
  `IMPLEMENTER-PROMPT.md` `## Files to change`.

## Proofs and fixed counts

- `tests/unit/surface.spec.ts`: 11 tests (9 + 2 new: legacy engine surface removal, all component theme constants).
- `tests/unit/lib-close.spec.ts`: 6 fixed tests (file removal/scan, R18 remaining files, caller migration, default
  registration kinds/idempotence, how-to, skill).
- `tests/unit/engine.spec.ts`: 6 (remove emitter test, migrate register calls); `registry.spec.tsx`: 9 (replace legacy
  test with `removes the legacy silent register API`); `rendering.spec.tsx`: 5; `crud-contract.spec.tsx`: 4 (deleted
  file assertion); modal 27, offcanvas 37, pin-modal 7 (kind field assertion); exports 6, theme 8, surfaces 8,
  layout 8 unchanged.
- `checks.md`: 15 checks in 5 slices, 7 doors, Coverage join (16 sets incl. 16 ACs), Swept all 9 dimensions;
  `validate_checks.py` 0 errors, 4 warnings (lone command proofs in C15, same class as R15/R14).

## Anti-duplication and scope

- Reuse existing theme modules and component registrations; do not create a new registry or theme map.
- R18 old files stay: `dashboard/**`, `model-builder/RgxModelBuilder.tsx`, `utils/structured-output.ts`.
- R17 agent, R33 demo/release/root docs, `src/diagrams` out; `package.json`, `roadmap.md`, `inventory.md`,
  `STATE.md` untouched.
- Planner checked `workdocs/ai/project`/skills and found no separate contract conflicting with R16; POLICY E2/E3,
  W2/W5/W6 and row gates drive the shape.
