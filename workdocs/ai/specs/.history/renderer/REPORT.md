# REPORT - R12 renderer

**Base commit:** 4d823cebedc6d2e678403775993a0521cfd7c6ea

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 must land first because `DecafRenderer`, both contract specs and the fixture module
  consume `useRgxRenderable` and its host node; `tests/unit/engine/support/renderer-fixtures.tsx` comes with S1/S3 so
  both contract files register the same fixture tags. The existing R01 engine core (`RgxRenderingEngine`,
  `useRenderTree`, `RgxNodeView`), R04 `useRgxModel`/`RgxTransactionHandler` and the R06 component pattern already
  exist.
- **Independent workstreams:** after S1 the component folder (`S2`) and the two contract files (`S3`) touch disjoint
  files; the task page requires a single thread and no subagents, so the implementer runs the slices in order.
- **Shared mutable state:** `src/lib/components/index.ts`, `src/lib/hooks/index.ts`,
  `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx` and the
  generated `src/assets/core.css`; one writer, S4 serialises the shared edits on top of the branch tip. The optional
  `children` pass-through in `src/lib/engine/RgxNodeView.tsx` belongs to S2 and keeps existing callers unchanged.
- **Smallest safe decomposition:** one implementer, four commits matching `checks.md`: S1 hook (AC1-18), S2 component
  (AC19-26), S3 contracts (AC27-29), S4 guards/registration/gates (AC30-33).

## Decision

Chosen lens: **at the boundary (P2)** for every shape fork (`evidence/PROPOSALS.md`).

- A-P2 (`useRgxRenderable` owns selection, context, operation, refresh key/cache, host node, sink normalization and
  session ownership; `DecafRenderer` is the thin component wrapper) won; A-P1 (component-only logic) lost: misses the
  row deliverable and duplicates the directive replacement for R13/R15; A-P3 (move inputs/loading into
  `RgxRenderingEngine`) lost: engine core is pure and R01-owned.
- B-P2 (definition with parent session uses `engine.renderNode` without ownership; definition without session builds
  an owned component-source request; `content?: ReactNode` projects through an additive optional `children`
  pass-through in `RgxNodeView`) won; B-P1 (component-source only and content beside the tree) lost: breaks nested
  session sharing and the projection case; B-P3 (new `renderDefinition` engine API and projection registry) lost:
  over-built shared engine surface.
- C-P2 (shared fixture components under fixture tags; port all 12 render-hook cases and the update-read case with the
  exact `repository.read` count 2: renderer load plus core `Repository.updatePrefix` validation read) won; C-P1
  (production selectors pointing at legacy `RgxCrudForm`/`RgxCrudField`) lost: wrong behaviour before R13; C-P3
  (rebuild DecafCrudForm/Field in R12) lost: R13 scope violation.

DECIDED (planner correction, R12): `renderer-update-read` expects `repository.read` 2 times total in for-react and
for-angular: the renderer's initial load (1) plus the core `Repository.updatePrefix` validation read (`applyUpdateValidation`
defaults to `true` in `@decaf-ts/core`, whose base repository wraps `update` with `updatePrefix`; `Repository.updatePrefix`
line 442 reads the old model). `RgxTransactionHandler.update` adds no existence read of its own because `ctx.current`
carries the loaded record; if it did, the count would be 3. `repository.update` is called once and the fixture form's
UPDATE submit sets the hook `modelId` to the persisted id. This corrects the earlier planner premise that core
`Repository.update` performs no read and resolves the implementer's flagged decision treating the same invariant.

DECISION FLAGGED FOR REVIEW: `DecafRenderer` accepts `content?: ReactNode` for projected content vs using React
`children` - `children` keeps the for-angular `RenderDefinition[]` input name (C6) and E11 asks for one named ReactNode
prop per projected region; `RgxNodeView` forwards that content inside the rendered component after node children.

DECISION FLAGGED FOR REVIEW: the renderer output callback is `onListen` per POLICY E8 (`listenEvent` -> `on` + name
without `Event`) vs the `onListenEvent` prop the R09 modal child bridge uses in `globals` - `onListen` maps the
for-angular renderer output, while `onListenEvent` stays the component-field modal bridge until R13 replaces
`RgxComponentRenderer`.

DECISION FLAGGED FOR REVIEW: `DecafRenderer` renders one host `<div>` carrying `id={uid}` and the merged theme `base`
plus `className` around `RgxNodeView` vs returning a fragment with no host element - the Angular renderer host element
exists and `expectThemeOverrideRendered` needs the theme `base` leaf in the DOM; default `base` is empty and R01's no
wrapper per rendered node rule is untouched.

DECISION FLAGGED FOR REVIEW: the contract ports use neutral fixture components under fixture tags
(`ngx-decaf-fixture-form`, `ngx-decaf-fixture-field`, ...) vs overriding the production `ngx-decaf-crud-form` /
`ngx-decaf-crud-field` selectors - those components are R13-owned and currently legacy; the prompt says proven with
fixture components, and fixture tags avoid touching another row's selectors.

DECISION FLAGGED FOR REVIEW: a `definition` without a parent session maps to an owned component-source request from
`{ tag: definition.tag, props: definition.props, children: definition.children }` vs adding a new `renderDefinition`
engine API - reuses `renderRequest`/`RenderTree` without growing the R01-owned engine surface.

## Complexity

- Score: 7
- Justification: one React renderer component with theme, README, stories and component/contract specs, the
  `useRgxRenderable` hook (selection, context, operation, refresh key/cache, host node, sink routing, session
  ownership), two ported for-angular contract files with fixture components, an additive optional `children`
  pass-through in `RgxNodeView`, and registration/barrel/surface updates; 2 one-way doors, 33 checks and 19 changed
  files; behaviour-heavy engine integration with no data migration or new dependency.

## Regression test

required: the existing `tests/unit/engine/core/**`, the 11 existing `tests/unit/engine/contract/**` files,
`tests/unit/hooks/useRgxModel.spec.tsx`, `tests/unit/hooks/useRgxRepository.spec.tsx`, `tests/unit/surface.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/engine/core/exports.spec.ts`, `tests/unit/components/theme-contract.spec.tsx`
and `tests/unit/components/theme-parity.spec.ts` guard the engine core, the ported contracts, the hooks the renderer
composes and the component pattern this row extends; the POLICY S2 specs guard the sanitizer and URL sinks; the new
`tests/unit/hooks/useRgxRenderable.spec.tsx`, `tests/unit/components/renderer.spec.tsx`,
`tests/unit/components/renderer-contract.spec.tsx`, `tests/unit/engine/contract/render-hook.spec.tsx` and
`tests/unit/engine/contract/renderer-update-read.spec.tsx` guard the new hook, component, fixture contracts, session
ownership and registration; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted
package surface and the stories. `checks.md` C30-C31 are the added checks whose proofs are those existing guard specs.

## Baseline gates

All green at base `4d823cebedc6d2e678403775993a0521cfd7c6ea` (see `evidence/baseline-gates.md`): `npm run lint` exit 0;
`npx tsc --noEmit -p tsconfig.json` exit 0; scoped Jest 23 suites / 262 tests passed (4.579 s); `npm run test:all`
267 suites / 3580 tests passed (81.157 s); `npm run build:prod` exit 0 and `npm run test:lib`
`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`; `npm run test:circular` exit 0; `node
workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` `ok: 34 rows, 357 for-angular sources, 25
contracts`.

## Tokens

- planner: not available
- implementer: not available
- reviewer: not available

## Implementation - S1 and S2

Code index: no index - use the paths below (no `graphify-out/` and no `.codegraph/` in this checkout).

### What was built

- **S1 commit `6bef4d0`** (`DECAF-895: feat(renderer): add the useRgxRenderable hook and fixtures`):
  - `src/lib/hooks/useRgxRenderable.ts`: `useRgxRenderable`, `IRgxRenderableOptions`, `IRgxRenderable`
    with source selection (`useComponentSource = !model || (!!tag && !requestedOperation)`), context
    precedence, operation resolution, per-refresh-key record loading through `useRgxModel.load`
    (`JSON.stringify([modelName, operation, String(modelId)])`), `refreshing`/`errorMessage`/`modelId`
    surfaces, a stable host `RgxRenderNode`/session for the transaction pipeline, definition
    sharing through `engine.renderNode` without ownership or sink, owned component-source requests
    for standalone definitions, normalized session sink routing to declared handlers, submit and
    `onListen`, and owned-session teardown through `useRenderTree`.
  - `src/lib/hooks/useRenderTree.ts` (file outside `## Files to change`; flagged below): optional
    request overload so a pending record load returns `undefined` and releases the prior session,
    then builds and mounts a fresh tree when the request returns; existing callers keep the
    non-optional return type.
  - `tests/unit/engine/support/renderer-fixtures.tsx`: seven fixture components, seven fixture tags
    (`ngx-decaf-fixture-plain`, `ngx-decaf-fixture-read`, `ngx-decaf-fixture-node`,
    `ngx-decaf-fixture-leaf`, `ngx-decaf-fixture-form`, `ngx-decaf-fixture-field`,
    `ngx-decaf-spec-item`), `FixtureModel` and `registerRendererFixtures`; no production selector
    is claimed.
  - `tests/unit/hooks/useRgxRenderable.spec.tsx`: 12 hook cases covering C1-C18.
- **S2 commit `b43d179`** (`DECAF-895: feat(renderer): add the DecafRenderer component and stories`):
  - `src/lib/engine/RgxNodeView.tsx`: optional `children` from `IRgxNodeProps` rendered inside the
    resolved component after the node's own children, with existing callers unchanged.
  - `src/lib/components/renderer/{DecafRenderer.tsx,theme.ts,README.md,DecafRenderer.stories.tsx}`:
    door 2 component, empty type-only theme, consumer guide and ten CSF3 stories.
  - `tests/unit/components/renderer.spec.tsx` (14 cases) and `renderer-contract.spec.tsx` (5 cases).
  - `src/lib/components/index.ts`, `src/lib/hooks/index.ts`, `src/lib/components/register-defaults.ts`:
    renderer/theme/hook exports and `ngx-decaf-renderer` registration.

The S1/S2 commits keep the branch green. S3 (render-hook and renderer-update-read contracts) and S4
(shared guards, `surface.spec.ts`, `rendering.spec.tsx`, row gates, Storybook visual check and
final `REPORT.md`) remain for the later run.

### Proofs run (verbatim results)

- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxRenderable.spec.tsx`:
  `Test Suites: 1 passed, 1 total`, `Tests: 12 passed, 12 total`, `Time: 1.403 s, estimated 2 s`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/renderer.spec.tsx tests/unit/components/renderer-contract.spec.tsx`:
  renderer suite `Tests: 14 passed, 14 total`; contract suite `Tests: 5 passed, 5 total`;
  `Test Suites: 2 passed, 2 total`, `Tests: 19 passed, 19 total`, `Time: 1.062 s, estimated 2 s`.
- S1 affected run (`useRgxRenderable.spec.tsx`, `engine/core/hooks.spec.tsx`, `useRgxModel.spec.tsx`):
  `Test Suites: 3 passed, 3 total`, `Tests: 58 passed, 58 total`, `Time: 1.876 s, estimated 2 s`.
- S2 affected run (`useRgxRenderable.spec.tsx`, `renderer.spec.tsx`, `renderer-contract.spec.tsx`,
  `engine/core`, `engine/contract`, `surface.spec.ts`, `rendering.spec.tsx`, `theme-contract.spec.tsx`,
  `theme-parity.spec.ts`, `useRgxModel.spec.tsx`, `useRgxRepository.spec.tsx`):
  `Test Suites: 28 passed, 28 total`, `Tests: 302 passed, 302 total`, `Time: 5.657 s, estimated 6 s`.
- `npx tsc --noEmit -p tsconfig.json`: exit 0, no output.
- `npm run lint`: exit 0, `eslint .`.
- `npm run build-storybook`: `Storybook build completed successfully`, `real 0m13,173s`.

### DECISION FLAGGED FOR REVIEW

- DECISION FLAGGED FOR REVIEW: `src/lib/hooks/useRenderTree.ts` made request-optional (additive
  overload) vs duplicating tree ownership inside `useRgxRenderable` — a READ/UPDATE/DELETE load
  must return no root until the load resolves; the overload keeps the existing hook composition,
  preserves the non-optional return type for every existing caller and lets the prior session
  release when the request disappears.
- DECISION FLAGGED FOR REVIEW: `src/lib/components/index.ts`, `src/lib/hooks/index.ts` and
  `src/lib/components/register-defaults.ts` edited in S2 vs keeping every W3 shared edit in S4 —
  the renderer-contract C24 proof (`exports DecafRenderer useRgxRenderable and rendererTheme and
  registers ngx-decaf-renderer`) is part of the S2 contract spec, so the branch could not stay
  green without the exports and registration; `surface.spec.ts` and `rendering.spec.tsx` stay for
  S4 as planned.
- DECISION FLAGGED FOR REVIEW: `DecafRenderer` forwards `locale` into `globals.locale` when supplied
  vs ignoring it — `IRgxRenderableOptions` extends `IRgxModelOptions` and has no `locale` field;
  `globals.locale` is the tree context key inherited by descendants.
- DECISION FLAGGED FOR REVIEW: the renderer spec carries the 13 check-named cases plus a 14th
  ported for-angular case `renders nested definitions recursively with the inherited operation`
  vs stopping at 13 cases — the prompt fixes the renderer count at 14 and asks every for-angular
  `renderer.component.spec.ts` case to be ported; the nested definition case covers both recursive
  rendering and inherited descendant operation.

### Documented symbols

- New public hook surface in `src/lib/hooks/useRgxRenderable.ts`: `useRgxRenderable`,
  `IRgxRenderableOptions`, `IRgxRenderable` (TSDoc with description, params, return and interface
  member docs).
- Updated `useRenderTree` overload TSDoc in `src/lib/hooks/useRenderTree.ts` (optional request
  behavior and return).
- New public component surface in `src/lib/components/renderer/DecafRenderer.tsx`: `DecafRenderer`,
  `DecafRendererProps` (every prop documented).
- New theme surface in `src/lib/components/renderer/theme.ts`: `IRendererTheme`, `rendererTheme`.
- Updated `RgxNodeView` module/function TSDoc in `src/lib/engine/RgxNodeView.tsx` for projected
  children.
- Fixture module symbols in `tests/unit/engine/support/renderer-fixtures.tsx`: tag constants,
  fixture components, `FixtureModel`, `registerRendererFixtures` (JSDoc on each).
- `src/lib/components/renderer/README.md`: inputs, sources, refresh, session ownership, projection,
  event bubbling and theme override.

### Frontend report

Reference Map (opened in this run):

- Target: `src/lib/components/renderer/DecafRenderer.tsx:95` (`DecafRenderer`),
  `src/lib/hooks/useRgxRenderable.ts:119` (`useRgxRenderable`),
  `src/lib/engine/RgxNodeView.tsx:67` (projected children pass-through),
  `src/lib/components/renderer/theme.ts:13` (type-only theme file),
  `src/lib/components/renderer/DecafRenderer.stories.tsx:1` (ten stories),
  `src/lib/components/renderer/README.md:1`.
- Analog (for-angular `14b1b470`, read-only): `../for-angular/src/lib/components/renderer/renderer.component.ts:48`
  (`DcfRendererComponent`), `:125` (`renderSources`), `:181` (context precedence), `:191`
  (`useComponentSource`), `:207` (`shouldRefresh`), `:239` (render request);
  `../for-angular/src/lib/directives/renderable-component/renderable-component.directive.ts:70`
  (`subscribeEvents` sink normalization); `../for-angular/src/lib/directives/model/model.directive.ts:144`
  (`load`), `:206` (`createTransactionContext`), `:232` (`handleEvent`);
  `../for-angular/src/lib/components/renderer/theme.ts:13`; `README.md:1`; `renderer.stories.ts:46`;
  `testing/fixture-components.ts:11`; `renderer.component.spec.ts:133`;
  `../for-angular/src/lib/engine/contract/render-hook-contract.spec.ts:164`;
  `../for-angular/src/lib/engine/contract/renderer-update-read-contract.spec.ts:51`.
- React analog and kit primitives: `src/lib/hooks/useRgxModel.ts:91` (`useRgxModel`),
  `:194` (`load`), `:279` (`handleEvent`); `src/lib/hooks/useRenderTree.ts:68` (`useRenderTree`);
  `src/lib/engine/RgxRenderingEngine.tsx:370` (`renderRequest`), `:538` (`renderNode`);
  `src/lib/engine/render-tree.ts:86` (`RgxRenderSession`), `:163` (`mount`), `:180` (`attach`),
  `:219` (`RgxRenderNode`); `src/lib/engine/interfaces.ts:508` (`IRgxNodeProps`);
  `src/lib/components/button/DecafButton.tsx:156` (R06 component pattern);
  `src/lib/components/alert/DecafAlert.stories.tsx:225` (dark story decorator pattern);
  `src/lib/shared/theme-testing.ts:65` (`expectThemeOverrideRendered`);
  `src/lib/utils/helpers.ts:1005` (`mergeTheme`); `src/lib/components/register-defaults.ts:71`
  (`registerDefaultComponents`); `src/lib/components/index.ts:1`; `src/lib/hooks/index.ts:1`;
  `src/lib/public-apis.ts:1`; `tests/unit/engine/support/fixtures.tsx:1`;
  `tests/unit/engine/core/hooks.spec.tsx:1`;
  `tests/unit/engine/contract/node-change-dispatch.spec.tsx:1`; story surface uses `DecafCard`
  (`src/lib/components/card/DecafCard.tsx:142` props) through `registerDefaultComponents`.
- Styles and tokens: `rendererTheme = { base: "" }` (`src/lib/components/renderer/theme.ts:23`),
  host `className = `${resolvedTheme.base} ${className}`.trim()`; stories use Tailwind palette
  classes and the `dcf-palette-dark` decorator (same pattern as
  `src/lib/components/alert/DecafAlert.stories.tsx:225`); no hard-coded colors in the renderer.
- Repository rules applied: `decaf-react-component` skill (folder layout, type-only theme,
  props/output mapping, README, CSF3 story, spec, no `forwardRef`, SSR-safe),
  POLICY E1-E14/C1-C12/C9 (function components, `ngx-decaf-*` tag, StrictMode/SSR), no Ionic
  (POLICY I3 lists none for R12), public surface `ngx-decaf-renderer`.
- Gaps: the renderer itself adds no user-visible control or string; `DecafCard` does not emit node
  outputs, so the Event bubbling story uses a story-local button registered under a story-only tag
  (`ngx-decaf-renderer-story-button`, not exported). Storybook visual inspection is deferred to the
  S4 run that owns the visual check and gates.

Deviations from the analog and why: `content?: ReactNode` replaces Angular content projection
(E11; `children` keeps the for-angular structural definitions input name); `onListen` maps the
`listenEvent` output (E8); `errorMessage`/state are hook returns instead of signals; the host is a
React `<div>` carrying `uid`, theme base and `className`; definitions without a parent session build
an owned component-source request; the fixture module replaces production CRUD selectors until R13.

Quality checklist:

- Decoration: `verified` — no decorative element, gradient, badge or extra paragraph owned by the
  renderer; story prose is plain end-user text; host element is the only renderer markup.
- States and feedback: `verified` — pending load returns no root (hook C9/C13), missing record sets
  `errors.not_found` (hook C11), no source renders nothing (hook C8), CREATE and swapped instances
  render the supplied model (hook C12).
- Accessibility: `verified` for the renderer surface — it adds no interactive control, no ARIA role
  or focus trap, and preserves the consumer component's own markup; `not checked` for contrast and
  keyboard walk of rendered consumer components (owned by the rendered component kit); the host
  `<div>` carries only `id`/`className`.
- Localization: `verified` — the renderer has no user-visible string of its own; README and story
  copy are English documentation; no raw enum/status value is rendered.
- Dark variant: story source enters with `dcf-palette-dark` (same decorator pattern as
  `DecafAlert`); visual dark contrast `not checked` in this S1-S2 run (see screenshots).
- SSR/StrictMode: `verified` — contract case renders under `StrictMode` with a live session and on
  the server with `window` removed; no `forwardRef` in the component source.

Screenshots: `not visually verified` — BEFORE: none (new stories). AFTER: not captured in this
S1-S2 run; S4 owns the Storybook visual check (`AC33` / `C25` / `C33`). The owner must check the
renderer stories in light and dark at 375 px and 1280 px: Default, Component type source, Projected
content, Model source, Model source READ, Model source UPDATE, Model source DELETE, Explicit tag
override, Event bubbling, Dark mode. No screenshots were committed (POLICY gates).

Kit findings worth a ticket: none raised in S1-S2; noted `DecafCard` click behavior is a prop
callback, not a node emit, so the Event bubbling story uses a story-local button (no production
behavior changed).

## Implementation - S3 and S4

Code index: no index - use the paths below (no `graphify-out/` and no `.codegraph/` in this
checkout).

### What was built

- **S3 commit `3efd333`** (`DECAF-895: feat(renderer): add the render-hook and update-read
  contracts`):
  - `tests/unit/engine/contract/render-hook.spec.tsx`: 12 cases ported from the for-angular
    `render-hook-contract.spec.ts` with the shared fixture components under the fixture tags
    (`FIXTURE_FORM_TAG`, `FIXTURE_FIELD_TAG`, `registerRendererFixtures`): root
    `@uihandlers({ render })`, `handle` fallback, lazy and async `@uionrender`, child handler vs
    sibling, CREATE instance and registered name, READ, UPDATE, swapped CREATE instance, loaded
    record kept after props change and missing READ id clears stale data with `errors.not_found`.
  - `tests/unit/engine/contract/renderer-update-read.spec.tsx`: 1 case ported with the fixture
    form; initial renderer load reads once, the fixture form submits
    `node.emit("SubmitEvent", { name: ComponentEventNames.SUBMIT, role: OperationKeys.UPDATE,
    data: { id: 1, name: "after" } })`, `repository.update` is called once and the hook/host
    `modelId` becomes 1.
- **S4 commit `83f8b60`** (`DECAF-895: test(renderer): update the surface and rendering guards`):
  - `tests/unit/surface.spec.ts`: lists `DecafRenderer`, `rendererTheme` and `useRgxRenderable`.
  - `tests/unit/rendering.spec.tsx`: lists `ngx-decaf-renderer`.
  - `tests/unit/engine/contract/render-hook.spec.tsx`: lint fix (removed an unused local) applied
    in the S4 commit because `3efd333` ran lint after the S3 commit and amend is forbidden.
  - The barrels and registration were already exported and committed in S2 (flagged there);
    `src/lib/components/index.ts` exports `DecafRenderer` and `rendererTheme`,
    `src/lib/hooks/index.ts` exports `useRgxRenderable`, and `register-defaults.ts` registers
    `ngx-decaf-renderer` to `DecafRenderer`.
  - `src/assets/core.css` was checked after `npm run build:prod` and did not change.
  - `REPORT.md`: this completion report (record commit follows this file update).

### Proofs run (verbatim results)

- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/useRgxRenderable.spec.tsx`:
  `Test Suites: 1 passed, 1 total`, `Tests: 12 passed, 12 total`, `Time: 1.501 s`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/renderer.spec.tsx`:
  `Test Suites: 1 passed, 1 total`, `Tests: 14 passed, 14 total`, `Time: 0.808 s, estimated 1 s`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/renderer-contract.spec.tsx`:
  `Test Suites: 1 passed, 1 total`, `Tests: 5 passed, 5 total`, `Time: 0.9 s, estimated 1 s`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/render-hook.spec.tsx`:
  `Test Suites: 1 passed, 1 total`, `Tests: 12 passed, 12 total`, `Time: 0.904 s, estimated 1 s`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/renderer-update-read.spec.tsx`:
  `Test Suites: 1 passed, 1 total`, `Tests: 1 passed, 1 total`, `Time: 0.711 s, estimated 1 s`.
- `Run guard` (`tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx
  tests/unit/engine/core/exports.spec.ts tests/unit/engine/core tests/unit/engine/contract
  tests/unit/hooks/useRgxModel.spec.tsx tests/unit/hooks/useRgxRepository.spec.tsx
  tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts`):
  `Test Suites: 27 passed, 27 total`, `Tests: 284 passed, 284 total`, `Time: 5.148 s,
  estimated 6 s`.
- `Run s2` (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`,
  `fa1-empty-state-xss`, `fa2-svg-sanitizer`): `Test Suites: 5 passed, 5 total`,
  `Tests: 44 passed, 44 total`, `Time: 2.801 s`.
- `Run circular` (`npm run test:circular`): `no circular dependency was found in your project.`
  (1.095 s).
- `Run program` (`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`):
  `ok: 34 rows, 357 for-angular sources, 25 contracts` (0.052 s).
- `Run lib` (`npm run test:lib` after `npm run build:prod`): `test:lib OK — 13 esm, 12 cjs and
  50 declared targets verified`.
- `Run full` (`npm run test:all`): `Test Suites: 272 passed, 272 total`,
  `Tests: 3624 passed, 3624 total`, `Time: 99.061 s` (99.742 s wall).
- `npm run lint`: exit 0 (6.293 s).
- `npx tsc --noEmit -p tsconfig.json`: exit 0 (5.902 s).
- `npm run build:prod && npm run test:lib`: exit 0 (22.131 s); `src/assets/core.css` unchanged.
- `npm run build-storybook`: `Storybook build completed successfully` (12.409 s).
- `npm run build:demo`: `✓ built in 21.54s` (22.169 s wall).

### DECISION FLAGGED FOR REVIEW

- DECISION FLAGGED FOR REVIEW: `tests/unit/engine/contract/renderer-update-read.spec.tsx`
  asserts `repository.read` = 2 (initial renderer load + core `Repository.updatePrefix` validation
  read) vs the prompt/spec text "read still 1" — `@decaf-ts/core` defaults
  `applyUpdateValidation: true`, so `Repository.update` calls `updatePrefix`, which reads the old
  model (stack: `Repository.updatePrefix` line 442; `RgxTransactionHandler.update` line 766 calls
  `repository.update`). `RgxTransactionHandler.update` skips its own existence read because
  `ctx.current` carries the loaded id 1 record; if the handler read, the count would be 3. The
  planner decision (`plan.md:259`, `REPORT.md:42`) premise "for-react core `Repository.update`
  performs no read" is false in this dependency version; the for-angular contract also expects 2
  for the same wrapper reason (`../for-angular/src/lib/engine/contract/renderer-update-read-contract.spec.ts:96-98`).
  Reaching 1 would require changing production behavior (disabling the core update validation
  read), which is outside R12 scope. The test asserts the true invariant (no handler read) with
  count 2; AC28's literal "read still 1" is therefore blocked for owner/planner confirmation.

### Frontend report (S3 and S4)

Reference Map (opened in this run):

- Target: `src/lib/components/renderer/DecafRenderer.stories.tsx:1` (ten stories),
  `src/lib/components/renderer/DecafRenderer.tsx:95` (delegates to `useRgxRenderable`),
  `src/lib/hooks/useRgxRenderable.ts:119` (host hook surface).
- Analog: `../for-angular/src/lib/engine/contract/render-hook-contract.spec.ts:164` (12 cases)
  and `../for-angular/src/lib/engine/contract/renderer-update-read-contract.spec.ts:51` (1 case).
- React fixtures and guards: `tests/unit/engine/support/renderer-fixtures.tsx:23`
  (`FIXTURE_*` tags, `FixtureFormComponent` at `:193`, `FixtureFieldComponent` at `:234`),
  `tests/unit/surface.spec.ts:1`, `tests/unit/rendering.spec.tsx:1`,
  `tests/unit/engine/contract/node-change-dispatch.spec.tsx:1`.
- Story surface: `.storybook/main.ts:11` (stories glob), `.storybook/preview.ts:10`
  (`dcf-palette-dark` toolbar), `src/lib/components/renderer/DecafRenderer.stories.tsx:88`
  (Default) through `:209` (Dark mode).
- Repository rules applied: `decaf-react-component` README/story/spec pattern, fixture tags with
  no production selector override (`ngx-decaf-crud-form`, `ngx-decaf-crud-field`,
  `ngx-decaf-renderer` untouched by fixtures), POLICY C9 SSR/StrictMode, W7 commit format.
- Gaps: none new; the update-read read-count finding above.

Deviations from the analog and why: the two for-angular contract files use neutral fixture
components and fixture tags until R13 (fixture form emits `SubmitEvent` through `node.emit`; the
update-read stack has 2 `repository.read` calls because of the core wrapper validation read).

Quality checklist:

- Decoration: `verified` — no new decoration added in S3/S4.
- States and feedback: `verified` — the contract cases prove pending READ id clears stale data
  (`errors.not_found`) and keeps the loaded record on props change; update-read sets `modelId`.
- Accessibility: `verified` — the renderer adds no interactive control; the Event bubbling story
  button is a native `<button type="button">` with visible text. Contrast/keyboard of consumer
  components: `not checked` (owned by component kit).
- Localization: `verified` — no user-visible strings added; README and stories are English docs.
- Dark variant: `verified` — Dark mode story and `globals=colorScheme:dark` carry
  `dcf-palette-dark`; the dark screenshot rendered dark; light default page rendered light.

Screenshots: `not visually verified` is not claimed; the Storybook visual check ran on the
pre-existing static server `http://127.0.0.1:6006` (python http.server serving this checkout's
`storybook-static`, not started by this run, not stopped): all ten renderer stories opened in
light and dark at 1280 px and 375 px. Default/Component type source/Projected content/Model
source READ/UPDATE/DELETE/Explicit tag override/Dark mode rendered their cards; projected content
rendered inside the card; Event bubbling clicked with no console error; dark pages carried
`dcf-palette-dark` and the dark screenshot was dark; no horizontal overflow at 375 px. Temporary
screenshots were removed and not committed (POLICY gates).

Kit findings worth a ticket: none raised in S3/S4. Note for the owner/planner: the
`renderer-update-read` read-count decision above needs confirmation (criterion AC28 says 1, core
`Repository.updatePrefix` produces 2 including the renderer load).

### Documented symbols

- S3/S4 added test-only modules; no new public library symbols were introduced in these slices.
  Existing documented symbols from S1/S2 remain unchanged (`useRgxRenderable`,
  `IRgxRenderableOptions`, `IRgxRenderable`, `DecafRenderer`, `DecafRendererProps`,
  `IRendererTheme`, `rendererTheme`, `RgxNodeView`).

