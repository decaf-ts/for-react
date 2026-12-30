# Lib close checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run surface: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts`
Run libclose: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/lib-close.spec.ts`
Run engine: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine.spec.ts`
Run registry: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/registry.spec.tsx`
Run rendering: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/rendering.spec.tsx`
Run crud: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/crud-contract.spec.tsx`
Run modal: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/modal.spec.tsx tests/unit/components/offcanvas.spec.tsx tests/unit/components/pin-modal.spec.tsx`
Run exports: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/core/exports.spec.ts`
Run theme: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/theme-contract.spec.tsx tests/unit/components/surfaces-contract.spec.tsx tests/unit/components/layout-contract.spec.tsx`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run build:prod && npm run test:lib`
Run full: `npm run test:all`
Run demo: `npm run build:demo`
Plan: `workdocs/ai/specs/features/lib-close/plan.md`

15 checks in 5 slices · 7 one-way doors · 0 open, of which 0 block

Test names in the proofs are the names the specs must use. Fixed test counts: surface 11, lib-close 6, engine 6,
registry 9, rendering 5, crud-contract 4, modal 27, offcanvas 37, pin-modal 7, exports 6, theme-contract 8,
surfaces-contract 8, layout-contract 8.

## Checks

### S1 - legacy removal and strict-only registry

**C1** - The nine legacy files and their engine-barrel exports are gone (AC 1, AC 2)
Proof: run libclose | ✓ removes the seven legacy directive classes RgxEventEmitter and DynamicModule from src/lib
Proof: run surface | ✓ removes the legacy engine directives RgxEventEmitter DynamicModule and legacy register from the root surface
Proof: run surface | ✓ exports engine, services, pipes, and utils

**C2** - RgxComponentRegistry exposes no legacy register, keeps strict registration semantics and the engine static delegates to it (AC 3)
Proof: run registry | ✓ removes the legacy silent register API
Proof: run registry | ✓ rejects a second component for a tag and keeps the first
Proof: run registry | ✓ accepts the same component twice
Proof: run registry | ✓ replaces a component with override

**C3** - Every legacy register caller is migrated to the strict engine API, including modal, pin, chart and demo callers and the tests (AC 4)
Proof: run libclose | ✓ removes the legacy register API and migrates every caller in src, tests and demo
Proof: run engine | ✓ registers and retrieves components by tag
Proof: run engine | ✓ renders a field definition using the registry
Proof: run modal | ✓ registers the pin tag and presents ngx-decaf-pin with the modal pin classes and globals
Proof: run crud | ✓ exports the CRUD surface and registers the seven tags

**C4** - The dead Angular helpers provideDynamicComponents and DefaultFormReactiveOptions and the old logger scope are gone (AC 5)
Proof: run libclose | ✓ removes the seven legacy directive classes RgxEventEmitter and DynamicModule from src/lib
Proof: run surface | ✓ removes the legacy engine directives RgxEventEmitter DynamicModule and legacy register from the root surface

### S2 - default registration

**C5** - registerDefaultComponents registers 68 tags through RgxRenderingEngine.registerComponent with 16 field tags and 52 display tags, leaves the unregistered tags out and reports the correct kinds (AC 6)
Proof: run libclose | ✓ registers the default components with the strict engine API kinds and idempotence
Proof: run registry | ✓ defaults kind to display and passes field to the node
Proof: run rendering | ✓ registers every component selector exposed by for-angular

**C6** - Default registration is idempotent for the same components, restores all 68 after a registry clear and throws InternalError without replacing a conflicting entry (AC 7)
Proof: run libclose | ✓ registers the default components with the strict engine API kinds and idempotence
Proof: run registry | ✓ registers the default components once
Proof: run registry | ✓ accepts the same component twice

**C7** - register-defaults uses one typed table, calls the strict engine API and carries no module-level flag or legacy register call (AC 8)
Proof: run libclose | ✓ registers the default components with the strict engine API kinds and idempotence
Proof: run libclose | ✓ removes the legacy register API and migrates every caller in src, tests and demo

### S3 - final barrels and public surface

**C8** - The components barrel exports every component and all 64 component themes while keeping internal helpers out and preserving the R18 exports (AC 9)
Proof: run surface | ✓ exports every component theme constant from the root surface
Proof: run surface | ✓ exports the complete component surface

**C9** - The root barrel chain exposes the final surface and ModelBuilder contract with no removed symbol and no package manifest change (AC 10)
Proof: run surface | ✓ removes the legacy engine directives RgxEventEmitter DynamicModule and legacy register from the root surface
Proof: run surface | ✓ exports engine, services, pipes, and utils
Proof: run exports | ✓ keeps the ModelBuilder and AttributeBuilder re-exports on the package root
Proof: run exports | ✓ exports the engine core from the package root
Proof: run exports | ✓ removes the repository directive, Dynamic and the axios adapter from the package root

**C10** - The surface spec has 11 tests, updated defined/undefined lists and the two row-specific tests (AC 11)
Proof: run surface | ✓ exports the complete component surface
Proof: run surface | ✓ exports engine, services, pipes, and utils
Proof: run surface | ✓ removes the legacy engine directives RgxEventEmitter DynamicModule and legacy register from the root surface
Proof: run surface | ✓ exports every component theme constant from the root surface

### S4 - fixed test cleanup and row proof

**C11** - The touched specs have their fixed counts and names, the removed directive assertion is updated and the pin fallback entry is a field (AC 12)
Proof: run engine | ✓ registers and retrieves components by tag
Proof: run engine | ✓ returns a validator that reports errors for required fields
Proof: run registry | ✓ removes the legacy silent register API
Proof: run rendering | ✓ registers every component selector exposed by for-angular
Proof: run crud | ✓ exports the CRUD surface and registers the seven tags
Proof: run modal | ✓ registers the pin tag and presents ngx-decaf-pin with the modal pin classes and globals
Proof: run modal | ✓ overrides every offcanvas theme slot through the theme prop
Proof: run theme | ✓ registers the eight R07 engine tags and leaves the image components unregistered

**C12** - The new lib-close spec contains exactly its six fixed tests (AC 13)
Proof: run libclose | ✓ removes the seven legacy directive classes RgxEventEmitter and DynamicModule from src/lib
Proof: run libclose | ✓ leaves only the R18 dashboard model-builder and structured-output legacy files under src/lib
Proof: run libclose | ✓ removes the legacy register API and migrates every caller in src, tests and demo
Proof: run libclose | ✓ registers the default components with the strict engine API kinds and idempotence
Proof: run libclose | ✓ updates workdocs/5-HowToUse.md to the final root usage registration and peer requirements
Proof: run libclose | ✓ updates the decaf-react-component skill to the final registration contract

### S5 - leftover scan, docs and gates

**C13** - The leftover scan proves no old symbol, CSS or component file remains in src/lib beyond the documented R18 exceptions (AC 14)
Proof: run libclose | ✓ removes the seven legacy directive classes RgxEventEmitter and DynamicModule from src/lib
Proof: run libclose | ✓ leaves only the R18 dashboard model-builder and structured-output legacy files under src/lib
Proof: run libclose | ✓ removes the legacy register API and migrates every caller in src, tests and demo

**C14** - The how-to and the component skill state the final root usage, registration and peer requirements (AC 15)
Proof: run libclose | ✓ updates workdocs/5-HowToUse.md to the final root usage registration and peer requirements
Proof: run libclose | ✓ updates the decaf-react-component skill to the final registration contract
Proof: run theme | ✓ ships the decaf-react-component repository skill

**C15** - All row gates and the five POLICY S2 specs exit 0 and the REPORT records preservation (AC 16)
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Test Suites:
Proof: run full | Tests:
Proof: run demo | built in
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "R13/R14/R15 preserved" workdocs/ai/specs/features/lib-close/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| legacy files removed (9) | RgxComponentDirective C1 · RgxParentComponentDirective C1 · RgxRenderableComponentDirective C1 · RgxFormFieldDirective C1 · RgxFormDirective C1 · RgxPageDirective C1 · RgxModelPageDirective C1 · RgxEventHandler C1 · DynamicModule C1 | - |
| removed symbols (12) | RgxComponentDirective C1 · RgxParentComponentDirective C1 · RgxRenderableComponentDirective C1 · RgxFormFieldDirective C1 · RgxFormDirective C1 · RgxPageDirective C1 · RgxModelPageDirective C1 · RgxEventEmitter C1 · DynamicModule C1 · legacy register C2 · provideDynamicComponents C4 · DefaultFormReactiveOptions C4 | - |
| default field tags (16) | ngx-decaf-crud-field C5 · ngx-decaf-file-upload C5 · ngx-decaf-input C5 · ngx-decaf-password-field C5 · ngx-decaf-text-area C5 · ngx-decaf-pin C5 · ngx-decaf-checkbox C5 · ngx-decaf-radio C5 · ngx-decaf-range C5 · ngx-decaf-select C5 · ngx-decaf-multi-select C5 · ngx-decaf-multi-input C5 · ngx-decaf-date-picker C5 · ngx-decaf-time-picker C5 · ngx-decaf-file-input C5 · ngx-decaf-folder-input C5 | - |
| default registrations (68) | table-driven over 68 tags C5 | - |
| unregistered tags (9) | ngx-decaf-image C5 · ngx-decaf-image-grid C5 · ngx-decaf-responsive-image C5 · ngx-decaf-two-column-image-grid C5 · ngx-decaf-three-column-image-grid C5 · ngx-decaf-dropdown C5 · ngx-decaf-dropdown-item C5 · ngx-decaf-tooltip C5 · ngx-decaf-visible-when C5 | - |
| component themes (64) | table-driven over 64 theme files C8 | - |
| root barrel chain (5) | public-apis C9 · lib/index C9 · src/index C9 · model-builder C9 · global.d.ts C9 | - |
| legacy scan patterns (16) | table-driven over 16 scan patterns C13 | - |
| R18 legacy exceptions (3) | dashboard C13 · RgxModelBuilder C13 · structured-output C13 | - |
| fixed specs (12) | surface C10 · lib-close C12 · engine C11 · registry C11 · rendering C11 · crud C11 · modal C11 · offcanvas C11 · pin-modal C11 · exports C9 · theme C14 · surfaces C11 | - |
| docs targets (2) | workdocs/5-HowToUse.md C14 · decaf-react-component skill C14 | - |
| one-way doors (7) | removal C1 · defaults C5 · component barrel C8 · root barrels C9 · tests C10 · scan C13 · docs C14 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C15 · security-f3-url-allowlist C15 · barcode-sink-gate C15 · fa1-empty-state-xss C15 · fa2-svg-sanitizer C15 | - |
| row gates (7) | lint C15 · tsc C15 · test:all C15 · build:prod C15 · test:lib C15 · circular C15 · check-program C15 | - |
| acceptance criteria (16) | AC1 C1 · AC2 C1 · AC3 C2 · AC4 C3 · AC5 C4 · AC6 C5 · AC7 C6 · AC8 C7 · AC9 C8 · AC10 C9 · AC11 C10 · AC12 C11 · AC13 C12 · AC14 C13 · AC15 C14 · AC16 C15 | - |

## Swept

- validation: C7, C13
- failure modes: C2, C6
- idempotency: C6
- authorization: existing - POLICY S2 specs and the R15 guard contracts; this row adds no authorization policy
- concurrency: existing - the registry map is synchronous; C6 covers idempotence and clear
- data lifecycle: n/a - no stored data or persisted schema changes
- dependency failure: existing - no external dependency is added; C15 runs the build and package gates
- state transitions: C2, C6
- observability: existing - the `useRgxForm` logger scope in C4; C15 records every gate result in REPORT.md

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates green at `d42839210fd30e6b0f590e90489b445699e421cd` with the approved R13/R14/R15 and integrated entry work uncommitted in the working tree (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
