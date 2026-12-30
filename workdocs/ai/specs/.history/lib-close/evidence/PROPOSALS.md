# Shape proposals - R16 lib-close

Three lenses for each fork, written before judging. Lens P1 = smallest local cleanup; P2 = boundary fit for the
React contract in POLICY; P3 = structural rewrite / widest cleanup.

## Fork A - how much legacy API R16 removes

- **P1 (minimal deletion):** delete the nine named legacy files and their engine-barrel lines, switch
  `registerDefaultComponents` to the engine static, and leave `RgxComponentRegistry.register` and the dead
  `provideDynamicComponents`/`DefaultFormReactiveOptions` helpers in place. Rejected: R01 explicitly deferred the
  legacy register to R16, E2 makes `RgxRenderingEngine.registerComponent` the only registration path, and leaving
  dead helpers contradicts the row's leftover scan.
- **P2 (chosen, boundary fit):** delete the nine files and barrel lines, remove
  `RgxComponentRegistry.register` from `ComponentRegistry.ts`, migrate every caller (modal helpers, pin modal, charts
  register, demo components, engine/registry/modal/offcanvas tests) through the strict engine API with their true
  kinds, and remove the two unused dead helpers (`provideDynamicComponents`, `DefaultFormReactiveOptions`) plus the
  stale `RgxFormDirective` logger scope; keep R18 `dashboard/**`, `RgxModelBuilder.tsx` and `structured-output.ts`.
  This closes the old pattern without breaking R18 inputs or adding compatibility aliases (W6).
- **P3 (structural):** also delete R18 dashboard/model-builder/structured-output, R17 agent and R33 demo docs now.
  Rejected: out-of-scope rows own those files and the roadmap explicitly assigns R18 their removal; deleting them
  would leave R18 without inputs and widen the row's blast radius.

## Fork B - how `registerDefaultComponents` registers 68 components

- **P1 (patch calls):** replace the 68 `RgxComponentRegistry.register` calls with 68
  `RgxRenderingEngine.registerComponent` calls, adding `{ kind }` only where remembered, and keep the
  `registered` flag. Rejected: kinds become easy to miss, the flag still hides registrations after
  `RgxComponentRegistry.clear()` and is redundant with strict same-component idempotence.
- **P2 (chosen, boundary fit):** one typed `DEFAULT_COMPONENTS` table of `[tag, component, kind]` with 68 entries
  (16 field, 52 display), one loop calling `RgxRenderingEngine.registerComponent(tag, component, { kind })`, no
  module flag. Strict same-component no-op gives idempotence; re-running after clear restores all entries; a
  conflicting pre-registration throws `InternalError`; tests pin the exact 16 field tags, 52 display count and
  unregistered tags.
- **P3 (reflection/import side effects):** decorate components or auto-register on import so defaults appear
  automatically. Rejected: E2 forbids registration as an import side effect and bundlers can drop it; a static table
  is inspectable, tree-shakeable and matches the existing entry `register<Entry>Components()` pattern.

## Fork C - how far the component barrel is completed

- **P1 (leave barrel):** clean only removed symbols and leave the 25 unexported `theme.ts` modules as they are.
  Rejected: theme overrides are public component contracts (`theme.ts` is required for every component by POLICY C2),
  and the reference exports theme modules where it has them; a consumer cannot import the missing theme constants
  from the root.
- **P2 (chosen):** add the 25 missing theme-module exports to `src/lib/components/index.ts`, keeping the internal
  exclusions (`DecafMenuList`, `table/useTable.ts`, `crud-form/model-props.ts`) and the R18 exports (`RgxDashboard`,
  `dashboard.types`, `dashboard.utils`, `RgxModelBuilder`). The surface spec derives the list from every `theme.ts`
  file so future omissions fail.
- **P3 (widen barrel):** also export internal helpers such as `DecafMenuList`, `useTable` and the dashboard
  sub-helpers as first-class root API. Rejected: R15/R14 deliberately keep those internal, and widening the surface
  creates compatibility obligations for implementation helpers.

## Fork D - documentation scope

- **P1 (root example only):** fix the `Basic usage (root entry)` code block and registration sentence in
  `workdocs/5-HowToUse.md`, leaving peer versions and integrated entry names stale. Rejected: the page would still
  claim React `>= 18`, omit required Ionic/Router peers, and name removed entry components.
- **P2 (chosen):** update `workdocs/5-HowToUse.md` root setup/install, peer requirements, registration contract and
  the integrated subpath component names and registration helpers; update
  `workdocs/ai/skills/decaf-react-component/SKILL.md` registration section to the strict engine API/kinds. Leave
  root `README.md` (generated from `workdocs` sources, concurrent uncommitted edits), `workdocs/4-Description.md`
  and the full missing entry sections (camera/scanner/terminal) to R33.
- **P3 (full docs rewrite):** rewrite `README.md`, `workdocs/4-Description.md`, every entry section and add missing
  camera/scanner/terminal sections in this row. Rejected: R33 owns demo/release docs and the root README is generated
  from `workdocs/Readme.md`; rewriting generated docs violates AGENTS and conflicts with concurrent work.

## Judgement

Chosen lens: **P2 (at the boundary)** for all four forks.

DECISION FLAGGED FOR REVIEW: remove `RgxComponentRegistry.register` and edit the R01-owned
`src/lib/engine/ComponentRegistry.ts` vs keep the legacy method as a deprecated alias - R01's plan defers this
removal to R16, E2 names the engine static as the only registration API, and W6 forbids compatibility aliases; W2
requires migrating the remaining callers (charts register, demo components, modal/pin helpers and tests).

DECISION FLAGGED FOR REVIEW: remove the unused `provideDynamicComponents` and `DefaultFormReactiveOptions` leftovers
vs keep them as public exports - both have no callers/docs/tests and are artifacts of the old Angular port; the other
`for-react-common` data helpers remain because they are still exported/tested.

DECISION FLAGGED FOR REVIEW: export all 25 missing component theme modules from `src/lib/components/index.ts` vs
leave the current 39-of-64 partial barrel - every component's `theme.ts` is a required public theme contract; the
reference barrel itself is partial, so this is a deliberate final React surface decision.

DECISION FLAGGED FOR REVIEW: migrate only the three legacy registration calls in `demo/pages/dashboard-builder/demo-components.tsx`
(R33-owned) and five in `src/charts/register-charts.ts` (R22-owned) vs keep legacy API for them - deleting the
symbol requires moving every caller (W2); no other demo/charts behavior is touched.

DECISION FLAGGED FOR REVIEW: update `workdocs/5-HowToUse.md` and the component skill while leaving root `README.md`,
`workdocs/4-Description.md` and full missing entry sections to R33 - R16 names `5-HowToUse.md`, AGENTS says edit
source docs not generated README, and R33 owns the final release docs; the working tree has concurrent README edits.
