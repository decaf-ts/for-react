# Lib close

**Approved**: 2026-12-30 - user: "Plan row R16 `lib-close` following the same spec-lean format used by prior rows (`workdocs/ai/specs/features/<slug>/`: REPORT.md, plan.md, checks.md, IMPLEMENTER-PROMPT.md, REVIEWER-PROMPT.md, evidence/)." (program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R16 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `285fee53321e29ddbbb66ff312ebe9fd149a1342` (`DECAF-26_newForAngular`, moved from the roadmap pin `b618a724`; R16 reference paths changed only `src/lib/components/index.ts` by three context-menu/dialog lines - `evidence/reference-delta.md`).

## Problem

`@decaf-ts/for-react` still carries the old Angular-shaped surface after R13-R15 rewrote the
rendering path. `src/lib/engine/` exports seven abstract `Rgx*Directive` classes and the
`RgxEventEmitter` they share, plus the no-op `DynamicModule`; none is extended by a component and
they cannot exist in a function-component library (E9, E10, E16). `registerDefaultComponents()`
still writes through the legacy `RgxComponentRegistry.register`, which silently replaces entries,
ignores `kind`, and is guarded by a module-level `registered` flag that makes the defaults
unavailable after a registry clear. The registry therefore still has two registration APIs, and
the built-in field components are not declared as `kind: 'field'` anywhere. `src/lib/components/index.ts`
exports only 39 of the 64 component theme modules, so the public theme surface is incomplete.
`workdocs/5-HowToUse.md` still tells a reader to render through the removed
`getRgxRenderingEngine().render(user)`, installs without the required Ionic and React Router peers,
states React `>= 18`, names old components, and tells custom tags to register in
`RgxComponentRegistry`; no check proves that old files, CSS or symbols are gone from `src/lib`.

The people who pay are every application that imports the root package or a theme override, every
new row that has to know whether a tag is a field or display, and the reviewer of R16 who must
re-audit the whole legacy surface by hand. When this ships, `src/lib` has one strict registration
contract with explicit kinds, the barrels expose every supported component and theme, the root
documentation describes the pattern that exists, and a deterministic scan proves the old pattern
and legacy files are gone (with only the documented R18 dashboard/model-builder exceptions).

## Shape

This reuses the existing `RgxComponentRegistry` map, `RgxRenderingEngine.registerComponent` /
`components`, the 68 built-in component registrations in `register-defaults.ts`, the root barrel
chain `src/index.ts` -> `src/lib/index.ts` -> `src/lib/public-apis.ts`, and the existing Jest
contracts; it adds no dependency and no new runtime subsystem. The rules that change an outcome
(registration kind and strict duplicate handling, default table completeness, barrel membership,
leftover scan) run in plain TypeScript that Jest reaches without a browser.

1. `src/lib/engine/ComponentRegistry.ts` (door 1) keeps the strict tag map, drops the legacy
   `register` method and updates its documentation; `RgxRenderingEngine.registerComponent` remains
   the only public registration path.
2. `src/lib/components/register-defaults.ts` (door 2) registers every built-in component through
   `RgxRenderingEngine.registerComponent(tag, component, { kind })` from one literal table; the
   module-level flag goes away and strict same-component idempotence provides the repeat guarantee.
3. `src/lib/components/index.ts` (door 3) exports every built-in component and all 64 component
   theme modules, while keeping internal helpers out; `src/lib/engine/index.ts` stops exporting the
   deleted modules.
4. `src/lib/public-apis.ts` (door 4) re-exports the final component, engine, hook, service and
   utility barrels; `src/lib/index.ts` and `src/index.ts` delegate to it, and the
   `src/lib/model-builder/index.ts` and `src/global.d.ts` contracts stay as AD-012 and the
   inventory require.
5. out: applications import the final root surface, register custom tags through the engine, and
   read `workdocs/5-HowToUse.md`; the R16 scan and fixed-count specs prove the deleted legacy
   surface is gone (door 5, door 6).

```mermaid
flowchart TD
    A["`src/lib/engine/ComponentRegistry.ts` strict map (door 1)"] -->|1| B["`src/lib/components/register-defaults.ts` 68 defaults (door 2)"]
    B -->|2| C["`src/lib/components/index.ts` components and themes (door 3)"]
    C -->|3| D["`src/lib/public-apis.ts` root barrels (door 4)"]
    D -->|4| E["root import and how-to (door 4)"]
    F["legacy files deleted (door 1)"] -->|1| A
    G["lib-close.spec.ts scan and docs (door 5, door 6)"] -->|5| E
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| engine | `src/lib/engine/ComponentRegistry.ts` loses the legacy `register` method; `RgxComponentRegistry.registerStrict` and the `RgxRenderingEngine` statics stay; `src/lib/engine/index.ts` stops exporting the seven `Rgx*Directive` classes, engine `RgxEventHandler`/`RgxEventEmitter` and `DynamicModule`; `src/lib/hooks/useRgxForm.ts` changes its logger scope to `useRgxForm` |
| components | `register-defaults.ts` becomes one typed table registered with the strict engine API and explicit `field`/`display` kinds; `src/lib/components/index.ts` exports the 25 missing component themes; `modal.helpers.ts` and `pin-modal.ts` use the strict API with their real kinds; no component code changes |
| legacy files | delete the seven `src/lib/engine/Rgx*Directive.ts` files, `src/lib/engine/RgxEventHandler.ts` and `src/lib/engine/DynamicModule.ts`; `src/lib/for-react-common.ts` drops the unused `provideDynamicComponents` no-op and `src/lib/engine/constants.ts` drops the dead `DefaultFormReactiveOptions`; `src/lib/components/dashboard/**`, `src/lib/components/model-builder/RgxModelBuilder.tsx` and `src/lib/utils/structured-output.ts` stay for R18 |
| readers and callers | `src/charts/register-charts.ts`, `demo/pages/dashboard-builder/demo-components.tsx`, `tests/unit/engine.spec.ts`, `tests/unit/engine/core/registry.spec.tsx`, `tests/unit/components/{modal,offcanvas,pin-modal,crud-contract}.spec.tsx` and `tests/unit/rendering.spec.tsx` read/migrate to the strict API; `tests/unit/surface.spec.ts` and the new `tests/unit/lib-close.spec.ts` read the final surface and leftovers |
| docs | `workdocs/5-HowToUse.md` and `workdocs/ai/skills/decaf-react-component/SKILL.md` describe the final root usage, registration API and peer requirements; root `README.md` and `workdocs/4-Description.md` stay for R33 |

Data: none - the row removes dead code and moves in-memory registration metadata; no persisted
record, storage key or model schema changes.

## Surface

None - no HTTP route, no CLI, no stored entity; the exported TypeScript surface is in Landing and
the fixed specs in Criteria.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Legacy deletion and strict-only registry | Delete `src/lib/engine/{RgxComponentDirective,RgxParentComponentDirective,RgxRenderableComponentDirective,RgxFormFieldDirective,RgxFormDirective,RgxPageDirective,RgxModelPageDirective,RgxEventHandler,DynamicModule}.ts`; `src/lib/engine/index.ts` removes `export *` lines for `RgxComponentDirective.js`, `RgxParentComponentDirective.js`, `RgxRenderableComponentDirective.js`, `RgxFormFieldDirective.js`, `RgxFormDirective.js`, `RgxPageDirective.js`, `RgxModelPageDirective.js`, `RgxEventHandler.js` and `DynamicModule.js` while retaining `export * from "../guards/index.js"` and the rest; `RgxComponentRegistry` exposes only `registerStrict(tag, component, options?)`, `get`, `entries`, `entry` and `clear`, with no `register`; `RgxRenderingEngine.registerComponent` delegates to `registerStrict`; `src/lib/for-react-common.ts` removes `provideDynamicComponents`; `src/lib/engine/constants.ts` removes `DefaultFormReactiveOptions`; `src/lib/hooks/useRgxForm.ts` logger scope is `useRgxForm` | Keeping a deprecated `register` alias or keeping the legacy classes until a later row: R01 explicitly deferred the legacy register to R16, E2 makes the engine static the only registration API, and W6 forbids a compatibility alias |
| 2. Default registration table and kinds | `src/lib/components/register-defaults.ts` uses one `DEFAULT_COMPONENTS: ReadonlyArray<[string, ComponentType, RgxComponentKind]>` table and calls `RgxRenderingEngine.registerComponent(tag, component, { kind })` for each entry; there are 68 entries: the 16 field tags `ngx-decaf-crud-field`, `ngx-decaf-file-upload`, `ngx-decaf-input`, `ngx-decaf-password-field`, `ngx-decaf-text-area`, `ngx-decaf-pin`, `ngx-decaf-checkbox`, `ngx-decaf-radio`, `ngx-decaf-range`, `ngx-decaf-select`, `ngx-decaf-multi-select`, `ngx-decaf-multi-input`, `ngx-decaf-date-picker`, `ngx-decaf-time-picker`, `ngx-decaf-file-input`, `ngx-decaf-folder-input`, and 52 display tags (including `ngx-decaf-dashboard` and `ngx-decaf-model-builder` until R18); `ngx-decaf-image*`, `ngx-decaf-dropdown*`, `ngx-decaf-tooltip` and `ngx-decaf-visible-when` remain unregistered; `registered` module-state is removed; `registerDefaultComponents()` is idempotent for the same components, throws `InternalError` for a different component already under a default tag, and re-registers all 68 after `RgxComponentRegistry.clear()`; `presentModalPin` registers `ngx-decaf-pin` with `{ kind: "field" }` and `presentModalConfirm`/`presentModalAlert` register `ngx-decaf-modal-confirm` with `{ kind: "display" }` when missing | Patching the 68 legacy calls without kinds, keeping the module flag, or auto-registering on import: E2/E3 require the strict engine API and declared kinds; strict same-component idempotence replaces the flag; import side effects would bundle components into every app |
| 3. Final component barrel | `src/lib/components/index.ts` exports every built-in component and all 64 component `theme.ts` modules; the 25 additions are `alert/theme.js`, `badge/theme.js`, `button/theme.js`, `card/theme.js`, `container/theme.js`, `dropdown/theme.js`, `dropdown/item/theme.js`, `empty-state/theme.js`, `icon/theme.js`, `image/theme.js`, `image/responsive-image/theme.js`, `image/two-column-image-grid/theme.js`, `image/three-column-image-grid/theme.js`, `layout/theme.js`, `layout/col/theme.js`, `layout/flex/theme.js`, `layout/grid/theme.js`, `loading/theme.js`, `modal/theme.js`, `offcanvas/theme.js`, `progress/theme.js`, `spinner/theme.js`, `tab/theme.js`, `toast/theme.js` and `utils/logo/theme.js`; `DecafMenuList`, `table/useTable.ts` and `crud-form/model-props.ts` stay internal; `RgxDashboard`, `dashboard.types`/`dashboard.utils` and `RgxModelBuilder` stay exported until R18; `src/lib/engine/index.ts` is cleaned as door 1; `src/lib/public-apis.ts`, `src/lib/index.ts`, `src/index.ts`, `src/lib/model-builder/index.ts` and `src/global.d.ts` stay the final root chain (no removed symbols, `ModelBuilder`/`AttributeBuilder`/`DecorateOption` and the `@decaf-ts/core` side-effect import unchanged); `package.json` exports and peers stay untouched | Leaving 25 themes out of the barrel, exporting internal menu/table helpers, or moving `ModelBuilder` out of the root: theme overrides are public component contracts, internal exports widen the surface, and AD-012 requires the root ModelBuilder re-export |
| 4. Caller and test migration with fixed counts | Migrate callers to the strict API without widening scope: `src/lib/components/modal/modal.helpers.ts`, `src/lib/components/form-elements/pin/pin-modal.ts`, `src/charts/register-charts.ts` (display chart tags), `demo/pages/dashboard-builder/demo-components.tsx` (display demo tags) and tests `tests/unit/engine.spec.ts`, `tests/unit/engine/core/registry.spec.tsx`, `tests/unit/components/{modal,offcanvas}.spec.tsx`; `tests/unit/surface.spec.ts` has 11 tests, including the two new names in Checks; `tests/unit/lib-close.spec.ts` has 6 fixed tests; `tests/unit/engine.spec.ts` has 6, `tests/unit/engine/core/registry.spec.tsx` 9 (the legacy test becomes `removes the legacy silent register API`), `tests/unit/rendering.spec.tsx` 5, `tests/unit/components/crud-contract.spec.tsx` 4 (asserts the deleted `RgxFormDirective.ts` is absent), `tests/unit/components/modal.spec.tsx` 27, `tests/unit/components/offcanvas.spec.tsx` 37 and `tests/unit/components/pin-modal.spec.tsx` 7 (the pin fallback entry has `kind: "field"`) | Leaving tests on the legacy API, deleting the registry failure tests, or changing unrelated component specs: every removed API needs its replacement proof, and the per-component contracts remain regression guards |
| 5. Leftover scan and R18 exceptions | `tests/unit/lib-close.spec.ts` scans every `.ts`/`.tsx` under `src/lib` and `src` callers for `RgxEventEmitter`, `DynamicModule`, `RgxComponentDirective`, `RgxParentComponentDirective`, `RgxRenderableComponentDirective`, `RgxFormFieldDirective`, `RgxFormDirective`, `RgxPageDirective`, `RgxModelPageDirective`, `RgxComponentRegistry.register(`, `provideDynamicComponents`, `DefaultFormReactiveOptions`, `@Dynamic`, `NgModule`, `reflectComponentType` and `@angular/`; it asserts no `*.component.css` under `src/lib` except `src/lib/components/dashboard/dashboard.component.css`, no removed legacy component file names under `src/lib`, and that the only old files left are the R18 `src/lib/components/dashboard/**`, `src/lib/components/model-builder/RgxModelBuilder.tsx` and `src/lib/utils/structured-output.ts`; `src/agent/**` (R17), `src/diagrams/**` (AD-010/W8) and the rest of `demo/**` (R33) stay untouched except the sanctioned call-site migrations | Relying on grep output in the report or deleting R18/R17/R33 files early: an automated scan keeps the row closed, and the roadmap assigns those files to their own rows |
| 6. Root documentation and component skill | `workdocs/5-HowToUse.md` SHALL show the final root setup with the exact install command `npm install @decaf-ts/for-react react react-dom @ionic/react @ionic/react-router react-router react-router-dom`, `setupIonicReact()`, `registerDefaultComponents()`, `RgxI18nProvider` and `DecafRenderer`, and an example that no longer calls `getRgxRenderingEngine().render`; it SHALL state React `>= 19`, the required Ionic and React Router peers, strict registration of 68 tags (16 `field`, 52 `display`), idempotence, and custom tags through `RgxRenderingEngine.registerComponent(tag, component, { kind })`; it SHALL update the integrated subpath sections from old names (`<Barcode>`, `<MathInput>`, `<CronSelector>`, `<CronBuilder>`, `<CronSelectorField>`, `<Calendar>`, `<KanbanBoard>`, `<SprintBoard>`, `<Backlog>`, `<SprintSelector>`, `<StoryboardTutorial>`) to `DecafBarcode`, `DecafMathInput`, `DecafCronBuilder`/`DecafCronSelectorField` (no standalone selector), `DecafCalendar`, `DecafKanbanBoard`/`DecafKanbanCard`/`DecafKanbanColumn`, `DecafScrumSprintBoard`/`DecafScrumBacklog`/`DecafSprintSelector`, `DecafStoryboardTutorial` and their `register<Entry>Components()` helpers; `workdocs/ai/skills/decaf-react-component/SKILL.md` SHALL state that `register-defaults.ts` registers every `ngx-decaf-*` tag through `RgxRenderingEngine.registerComponent(tag, component, { kind })` with `kind: 'field' \| 'display'` and mentions `register<Entry>Components()` for entries | Editing only the generated `README.md`, leaving the removed `render` example or legacy custom-tag instruction, or rewriting the whole docs catalog: AGENTS says source docs win over generated README, R33 owns final docs/release, and the component skill must not teach the deleted API |
| 7. Gates and regression preservation | `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular` and `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` exit 0; the five POLICY S2 specs stay green; existing R13/R14/R15 specs and components remain unchanged except the explicit caller/spec updates; `tests/unit/engine.spec.ts` no longer imports `RgxEventHandler`; `tests/unit/components/crud-contract.spec.tsx` asserts the deleted directive file; `REPORT.md` records the proof outputs and `R13/R14/R15 preserved` | Carrying a red gate or rewriting unrelated component/contract specs: the row closes the library on a green branch and proves no regression |

## Criteria

### S1: Legacy removal and strict-only registry (P2)

**Acceptance Criteria**

1. The nine legacy files `src/lib/engine/RgxComponentDirective.ts`, `src/lib/engine/RgxParentComponentDirective.ts`, `src/lib/engine/RgxRenderableComponentDirective.ts`, `src/lib/engine/RgxFormFieldDirective.ts`, `src/lib/engine/RgxFormDirective.ts`, `src/lib/engine/RgxPageDirective.ts`, `src/lib/engine/RgxModelPageDirective.ts`, `src/lib/engine/RgxEventHandler.ts` and `src/lib/engine/DynamicModule.ts` SHALL NOT exist after the row.
2. The `src/lib/engine/index.ts` barrel SHALL NOT export `RgxComponentDirective`, `RgxParentComponentDirective`, `RgxRenderableComponentDirective`, `RgxFormFieldDirective`, `RgxFormDirective`, `RgxPageDirective`, `RgxModelPageDirective`, `RgxEventEmitter` or `DynamicModule`; it SHALL keep its existing exports including `./uidecorators/index.js`, `./routes.js` and `../guards/index.js`.
3. The `RgxComponentRegistry` class SHALL expose `registerStrict`, `get`, `entries`, `entry` and `clear` and SHALL NOT expose a `register` method; `registerStrict` SHALL throw `InternalError("Component already registered under <tag>")` for a different component unless `override: true`, SHALL accept the same component twice without adding an entry, and `RgxRenderingEngine.registerComponent` SHALL delegate to it.
4. WHEN source, demo or test code registers a component THEN it SHALL call `RgxRenderingEngine.registerComponent` (or `registerStrict` only in existing low-level component stories/tests) and SHALL NOT call `RgxComponentRegistry.register`; `modalHelpers` SHALL register `ngx-decaf-modal-confirm` as display, `presentModalPin` SHALL register `ngx-decaf-pin` as field, `registerChartComponents` SHALL register the five chart tags as display and `registerDemoDashboardComponents` SHALL register the three demo tags as display.
5. The file `src/lib/for-react-common.ts` SHALL NOT export `provideDynamicComponents` and `src/lib/engine/constants.ts` SHALL NOT export `DefaultFormReactiveOptions`; no source, test or demo file SHALL import them; `src/lib/hooks/useRgxForm.ts` SHALL log under the `useRgxForm` scope.

### S2: Default registration (P2)

**Acceptance Criteria**

6. `registerDefaultComponents()` SHALL register exactly 68 tags through `RgxRenderingEngine.registerComponent(tag, component, { kind })`: 16 tags with `kind: 'field'` (`ngx-decaf-crud-field`, `ngx-decaf-file-upload`, `ngx-decaf-input`, `ngx-decaf-password-field`, `ngx-decaf-text-area`, `ngx-decaf-pin`, `ngx-decaf-checkbox`, `ngx-decaf-radio`, `ngx-decaf-range`, `ngx-decaf-select`, `ngx-decaf-multi-select`, `ngx-decaf-multi-input`, `ngx-decaf-date-picker`, `ngx-decaf-time-picker`, `ngx-decaf-file-input`, `ngx-decaf-folder-input`) and 52 tags with `kind: 'display'` (including `ngx-decaf-dashboard` and `ngx-decaf-model-builder`); `ngx-decaf-image`, `ngx-decaf-image-grid`, `ngx-decaf-responsive-image`, `ngx-decaf-two-column-image-grid`, `ngx-decaf-three-column-image-grid`, `ngx-decaf-dropdown`, `ngx-decaf-dropdown-item`, `ngx-decaf-tooltip` and `ngx-decaf-visible-when` SHALL remain unregistered.
7. WHEN `registerDefaultComponents()` runs twice THEN the second call SHALL NOT throw and `RgxRenderingEngine.components()` SHALL equal the first snapshot; WHEN `RgxComponentRegistry.clear()` runs and then `registerDefaultComponents()` runs THEN all 68 entries SHALL be restored; IF a different component is already registered under a default tag THEN `registerDefaultComponents()` SHALL throw `InternalError` and leave that entry unchanged.
8. The module `src/lib/components/register-defaults.ts` SHALL use one typed table for the 68 entries and SHALL NOT carry module-level `registered` state or any `RgxComponentRegistry.register` call; its JSDoc SHALL describe strict registration, explicit kinds and same-component idempotence.

### S3: Final barrels and public surface (P2)

**Acceptance Criteria**

9. The barrel `src/lib/components/index.ts` SHALL export every built-in component module and every one of the 64 component `theme.ts` modules (including the 25 missing theme modules named in door 3); `DecafMenuList`, `table/useTable.ts` and `crud-form/model-props.ts` SHALL remain internal; `RgxDashboard`, `dashboard.types`, `dashboard.utils` and `RgxModelBuilder` SHALL stay exported until R18.
10. The barrel chain `src/lib/public-apis.ts`, `src/lib/index.ts`, `src/index.ts`, `src/lib/model-builder/index.ts` and `src/global.d.ts` SHALL form the final root surface: the root SHALL expose the current components/themes/engine/hooks/services/utilities, `ModelBuilder`, `AttributeBuilder` and `DecorateOption` with the `@decaf-ts/core` side-effect import, and SHALL NOT expose the nine removed modules, `RgxEventEmitter`, `DynamicModule`, `provideDynamicComponents`, `DefaultFormReactiveOptions` or `RgxComponentRegistry.register`; `package.json` exports, peers and dependencies SHALL remain unchanged.
11. The surface spec `tests/unit/surface.spec.ts` SHALL contain 11 tests, including `removes the legacy engine directives RgxEventEmitter DynamicModule and legacy register from the root surface` and `exports every component theme constant from the root surface`; its existing `exports the complete component surface` and `exports engine, services, pipes, and utils` lists SHALL reflect the final surface and the removed names SHALL be asserted undefined.

### S4: Fixed test cleanup and row proof (P2)

**Acceptance Criteria**

12. The updated specs (`tests/unit/engine.spec.ts` etc.) SHALL contain 6 tests and no `RgxEventEmitter` import/test; `tests/unit/engine/core/registry.spec.tsx` SHALL contain 9 tests, replacing the legacy test with `removes the legacy silent register API`; `tests/unit/rendering.spec.tsx` SHALL contain 5 tests with `registers every component selector exposed by for-angular` still proving all 68 selectors; `tests/unit/components/crud-contract.spec.tsx` SHALL contain 4 tests and assert `src/lib/engine/RgxFormDirective.ts` is absent; `tests/unit/components/modal.spec.tsx` SHALL contain 27 tests, `offcanvas.spec.tsx` 37 and `pin-modal.spec.tsx` 7 (its tag test asserts `ngx-decaf-pin` is `field`).
13. The new spec `tests/unit/lib-close.spec.ts` SHALL contain exactly 6 tests named `removes the seven legacy directive classes RgxEventEmitter and DynamicModule from src/lib`, `leaves only the R18 dashboard model-builder and structured-output legacy files under src/lib`, `removes the legacy register API and migrates every caller in src, tests and demo`, `registers the default components with the strict engine API kinds and idempotence`, `updates workdocs/5-HowToUse.md to the final root usage registration and peer requirements` and `updates the decaf-react-component skill to the final registration contract`.

### S5: Leftover scan, docs and gates (P2)

**Acceptance Criteria**

14. The source scan of every `.ts`/`.tsx` under `src/lib` and `src` callers SHALL find no `RgxEventEmitter`, `DynamicModule`, `RgxComponentDirective`, `RgxParentComponentDirective`, `RgxRenderableComponentDirective`, `RgxFormFieldDirective`, `RgxFormDirective`, `RgxPageDirective`, `RgxModelPageDirective`, `RgxComponentRegistry.register(`, `provideDynamicComponents`, `DefaultFormReactiveOptions`, `@Dynamic`, `NgModule`, `reflectComponentType` or `@angular/`; `src/lib` SHALL contain no `*.component.css` except `src/lib/components/dashboard/dashboard.component.css`, and no old component file other than the R18 `src/lib/components/dashboard/**`, `src/lib/components/model-builder/RgxModelBuilder.tsx` and `src/lib/utils/structured-output.ts`.
15. The how-to `workdocs/5-HowToUse.md` SHALL contain the exact root install command, `DecafRenderer`, `RgxRenderingEngine.registerComponent`, `registerDefaultComponents`, `>= 19`, the strict 68-tag kinds/registration statement, and the updated integrated subpath component names from door 6; it SHALL NOT contain `getRgxRenderingEngine().render` or `react`/`react-dom` `>= 18`; `workdocs/ai/skills/decaf-react-component/SKILL.md` SHALL contain the statement `RgxRenderingEngine.registerComponent(tag, component, { kind })` and `kind: 'field' | 'display'` and SHALL NOT teach `RgxComponentRegistry` as the registration path.
16. The row gates `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular` and `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` SHALL exit 0; the five POLICY S2 specs SHALL stay green; R13/R14/R15 components and contracts SHALL remain preserved except the sanctioned caller/spec migrations.

## Files to change

### Delete

- `src/lib/engine/RgxComponentDirective.ts`
- `src/lib/engine/RgxParentComponentDirective.ts`
- `src/lib/engine/RgxRenderableComponentDirective.ts`
- `src/lib/engine/RgxFormFieldDirective.ts`
- `src/lib/engine/RgxFormDirective.ts`
- `src/lib/engine/RgxPageDirective.ts`
- `src/lib/engine/RgxModelPageDirective.ts`
- `src/lib/engine/RgxEventHandler.ts`
- `src/lib/engine/DynamicModule.ts`

### Modify

- `src/lib/engine/ComponentRegistry.ts` - remove legacy `register`, update strict/kind JSDoc.
- `src/lib/engine/index.ts` - remove the nine deleted-module exports, keep `../guards/index.js` and the rest.
- `src/lib/components/register-defaults.ts` - typed 68-entry table, strict engine calls with kinds, no flag.
- `src/lib/components/index.ts` - add the 25 missing theme exports, keep internal and R18 exports.
- `src/lib/for-react-common.ts` - remove `provideDynamicComponents` and its doc block.
- `src/lib/engine/constants.ts` - remove `DefaultFormReactiveOptions` and unused `ICrudFormOptions` import.
- `src/lib/hooks/useRgxForm.ts` - logger scope `useRgxForm`.
- `src/lib/components/modal/modal.helpers.ts` - strict confirm registration (`display`).
- `src/lib/components/form-elements/pin/pin-modal.ts` - strict pin registration (`field`).
- `src/charts/register-charts.ts` - strict chart registrations (`display`), call-site only.
- `demo/pages/dashboard-builder/demo-components.tsx` - strict demo registrations (`display`), call-site only.
- `tests/unit/surface.spec.ts` - 11 tests, final surface and two new names.
- `tests/unit/engine.spec.ts` - 6 tests, remove emitter/migrate calls.
- `tests/unit/engine/core/registry.spec.tsx` - 9 tests, replace legacy test.
- `tests/unit/rendering.spec.tsx` - 5 tests (keep 68-selector assertion).
- `tests/unit/components/crud-contract.spec.tsx` - 4 tests, deleted directive assertion.
- `tests/unit/components/modal.spec.tsx` - 27 tests, migrate registration.
- `tests/unit/components/offcanvas.spec.tsx` - 37 tests, migrate registration.
- `tests/unit/components/pin-modal.spec.tsx` - 7 tests, field-kind assertion.
- `workdocs/5-HowToUse.md` - final root usage, peers, registration, integrated entry names.
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - final registration contract.
- `workdocs/ai/specs/features/lib-close/REPORT.md` - implementer completion report and tokens.
- `workdocs/ai/specs/features/lib-close/evidence/after-lib-close.md` - implementer proof evidence.

### Create

- `tests/unit/lib-close.spec.ts` - 6 fixed tests (file removal/scan, R18 exceptions, caller migration,
  default kinds/idempotence, how-to, skill).

### Verified unchanged

- `src/lib/public-apis.ts`, `src/lib/index.ts`, `src/index.ts`, `src/lib/model-builder/index.ts`,
  `src/global.d.ts`, `package.json`, `package-lock.json`, `src/lib/components/dashboard/**`,
  `src/lib/components/model-builder/RgxModelBuilder.tsx`, `src/lib/utils/structured-output.ts`,
  `src/agent/**`, `src/diagrams/**`, root `README.md`, `workdocs/4-Description.md`.

## React-inapplicable

Cases of the for-angular reference that cannot apply to React, with the reason:

- `ForAngularCommonModule` (`@NgModule`, `forRoot()`, module bootstrapping with `new NgxRenderingEngine()`) - React
  has no NgModule or module-scope providers; `registerDefaultComponents()` and `RgxServicesProvider`/`RgxI18nProvider`
  are the explicit boot path (inventory line 328, door 2/4).
- `@Dynamic()` self-registration and `reflectComponentType` kind detection - React components carry no Angular
  component metadata; registration is the explicit `RgxRenderingEngine.registerComponent(tag, component, { kind })`
  and `registerDefaultComponents()` / entry `register<Entry>Components()` (POLICY E2/E3).
- `provideDecafDynamicComponents` as a runtime wiring mechanism - React has no DI token/provider tree; the unused
  for-react `provideDynamicComponents` no-op is removed and services come from React context (door 1/3).
- The seven abstract `Rgx*Directive` classes (`RgxComponentDirective`, `RgxParentComponentDirective`,
  `RgxRenderableComponentDirective`, `RgxFormFieldDirective`, `RgxFormDirective`, `RgxPageDirective`,
  `RgxModelPageDirective`) and `RgxEventEmitter` - React uses function components, hooks (`useRgxBase`,
  `useRgxForm`, `useRgxPage`, `useRgxRenderable`, `useRgxParent`) and `node.emit`; directive inheritance has no
  counterpart (POLICY E9/E10).
- `DynamicModule`/Angular module loading, `@Component` templates, `styleUrl`/SCSS `@HostBinding` and content
  projection - the React library uses function components, `theme.ts` Tailwind maps, per-component CSS sheets and
  named `ReactNode` props, so the placeholder module is deleted (doors 1/3).
- Angular `src/lib` entry layout (`src/lib/public-apis.ts` with only folder wildcards, no `src/lib/index.ts`,
  `src/index.ts` or `model-builder/`) - for-react keeps its package entry chain and the AD-012
  `ModelBuilder`/`AttributeBuilder`/`DecorateOption` root re-export; R16 keeps that surface and deletes only the
  legacy Angular classes/modules.

## Out of scope

| Excluded | Why |
| --- | --- |
| R17 agent removal (`src/agent/**`, `./agent` and `./agent/styles.css` exports, agent demo/tests/README sections) | Owned by R17 |
| R18 builders (`src/lib/components/dashboard/**`, `src/lib/components/model-builder/RgxModelBuilder.tsx`, `src/lib/utils/structured-output.ts`, `src/builders/**`) | Owned by R18; `RgxDashboard`, `RgxModelBuilder` and `dashboard.component.css` stay for that row |
| R33 demo rebuild and final docs (`demo/**` beyond the sanctioned `demo-components.tsx` call migration, root `README.md`, `workdocs/4-Description.md`, full entry docs) | Owned by R33; root README is generated from `workdocs` sources and has concurrent uncommitted edits |
| `src/diagrams/**` | Out of the program (AD-010, W8) |
| `package.json` exports/peers and dependency installs | No dependency change is needed; R05 already owns the peer set |
| Editing `roadmap.md`, `inventory.md`, `STATE.md`, archived specs or other rows' code | Planning/implementation writes only the task's files and its spec folder |
| Rewriting `src/charts` or `src/cron` behavior beyond the call-site migration | R22/R25 own those entries; only the removed legacy registration call is migrated |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Legacy `RgxComponentRegistry.register` and `ComponentRegistry.ts` ownership | Remove the method and edit `src/lib/engine/ComponentRegistry.ts` (R01-owned in scopes) because R01 explicitly deferred this removal to R16 and E2 makes the engine static the only registration API | Keeping a deprecated alias violates E2/W6; W2 allows moving the call sites when the symbol is deleted | n - flagged for review |
| Dead Angular leftovers | Remove `provideDynamicComponents` from `for-react-common.ts` and `DefaultFormReactiveOptions` from `engine/constants.ts`; keep the other data helpers and tokens | Both are unused no-ops left by the old port; the other helpers are still exported/tested or used by R04 consumers | n - flagged for review |
| Complete theme barrel | Export all 25 missing component theme modules from `src/lib/components/index.ts` | Theme maps are public component contracts and the reference exposes its theme modules; the current 39/64 split is accidental | n - flagged for review |
| Demo and charts caller migration | Edit only the legacy registration call sites in `src/charts/register-charts.ts` and `demo/pages/dashboard-builder/demo-components.tsx` | Deleting the legacy API requires moving every caller (W2); the rest of those rows stays with R22/R33 | n - flagged for review |
| Documentation scope | Edit `workdocs/5-HowToUse.md` (root usage, registration, peers, integrated entry names) and `workdocs/ai/skills/decaf-react-component/SKILL.md`; leave root `README.md`, `workdocs/4-Description.md` and full missing entry sections to R33 | R16 names `workdocs/5-HowToUse.md`; AGENTS says edit source docs not generated README; R33 owns release docs | n - flagged for review |
| R18 old files | Keep `src/lib/components/dashboard/**` (including `dashboard.component.css`), `src/lib/components/model-builder/RgxModelBuilder.tsx` and `src/lib/utils/structured-output.ts` | Roadmap R18 removes them and imports them; deleting now would break R18 inputs and the demo | y - roadmap R18/scopes |
| Strict registry public lower-level API | Keep `RgxComponentRegistry.registerStrict` and the existing `RgxRenderingEngine.registerComponent` strict behavior; only remove `register` | Existing R01/R14 tests and component stories use `registerStrict`; E2 names `RgxRenderingEngine.registerComponent` as the public entry | y - R01/R14 |
| Test runner and signals | Jest + React Testing Library stay the runner; no new dependency | AGENTS.md and POLICY W7; the row deletes code and updates specs only | y - AGENTS/POLICY |
| Reference commit | Reference for this row is `285fee53`; the R16 reference paths moved from `b618a724` only in `components/index.ts` (+3 context-menu/dialog exports) | Branch moved; planner compared the R16 paths (`evidence/reference-delta.md`) | y - evidence |
| Generated build output | If `npm run build:prod` refreshes `src/assets/core.css`, commit the refreshed generated file and flag it if changed | R07-R15 precedent | y - prior rows |

**Open questions:** none - every ambiguity is recorded above as a flagged decision or settled by POLICY/roadmap.

## Differences from the source

None - no binding visual source exists for this cleanup row. The deliberate differences from
for-angular are the React contract already approved in POLICY: explicit strict registration with
`kind` instead of `@Dynamic`/`reflectComponentType`, no `NgModule`/`DynamicModule`, no abstract
directives, and the for-react-only root helpers/ModelBuilder export required by AD-012; the
complete 64-theme component barrel is the final React surface for the themes introduced by
R06-R15.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E2, E3, E9, E10, E16, S2, W2, W5, W6, W7, W8 and row gates
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R16 (`lib-close`), R17 agent removal, R18 builders, R33 demo/release
- [inventory.md](../for-react-new-pattern-program/inventory.md) - lines 328, 439, 457-458 and 463 and the `global.d.ts`/`index.ts`/`model-builder/index.ts` keep rows
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R16 target list, R18 target list, excluded diagrams
- `../for-angular` at `285fee53321e29ddbbb66ff312ebe9fd149a1342` (read-only): `src/lib/public-apis.ts`, `src/lib/components/index.ts`, `src/lib/for-angular-common.module.ts`, `src/lib/shared/dynamic-components.ts`, `src/lib/engine/NgxRenderingEngine.ts`
- `src/lib/engine/{ComponentRegistry.ts,RgxRenderingEngine.tsx,index.ts}`, `src/lib/components/{index.ts,register-defaults.ts}`, `src/lib/public-apis.ts`, `src/index.ts`, `src/lib/index.ts`, `src/lib/model-builder/index.ts`, `src/global.d.ts`
- `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/engine.spec.ts`, `tests/unit/engine/core/{registry,exports}.spec.*`, `tests/unit/components/{modal,offcanvas,pin-modal,crud-contract,surfaces-contract,layout-contract,theme-contract}.spec.*`
- `workdocs/5-HowToUse.md`, `workdocs/4-Description.md`, `workdocs/ai/skills/decaf-react-component/SKILL.md`
- R13/R14/R15 specs under `workdocs/ai/specs/features/{crud,lists-and-tables,routes-page-shell}/`
- `workdocs/ai/specs/features/lib-close/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first, then the for-angular reference skills, then global skills:

- `workdocs/ai/skills/decaf-react-component/SKILL.md` - component folder/theme/README/story/spec pattern and the registration/export section this row updates.
- for-angular `decaf-angular-renderer` - engine/registry contract reference; Angular syntax does not apply.
- for-angular `decaf-angular-component` - component barrel, theme and README conventions (reference).
- for-angular `decaf-angular-testing` - contract/spec coverage expectations (adapted to Jest/RTL).
- for-angular `decaf-code-smells` - cleanup and surface smells to keep out of the final barrels.
- `spec-lean` - plan/checks/proof and slice discipline (implementer reads `references/build.md`; reviewer reads `references/verify.md`).
- `typescript` - typed registration table, barrels, JSDoc/TSDoc and strict module exports.
- `context7-mcp` - current TypeScript/React barrel and `import type` facts only when a detail is uncertain.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - reviewer's review method only; not used by the implementer.

## Complexity

- Score: 5
- Justification: nine legacy files removed, the registry loses its last legacy API with caller and test migration, 68 default registrations gain explicit kinds and strict idempotence, 25 component themes are added to the final barrel, and the root how-to and component skill are corrected with a deterministic leftover scan; seven one-way doors and sixteen criteria, no data migration and no new dependency.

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
