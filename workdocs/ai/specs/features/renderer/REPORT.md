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
  stack-adapted read count) won; C-P1 (production selectors pointing at legacy `RgxCrudForm`/`RgxCrudField`) lost:
  wrong behaviour before R13; C-P3 (rebuild DecafCrudForm/Field in R12) lost: R13 scope violation.

DECISION FLAGGED FOR REVIEW: `renderer-update-read` expects 1 `repository.read` total in for-react vs for-angular's 2
- `RgxTransactionHandler.update` skips its own read when `ctx.current` carries the loaded record and the for-react core
`Repository.update` performs no read; a repeated handler upsert check would raise the count to 2. The invariant proved
(no handler read beyond the wrapper) is the same; the absolute count differs by stack.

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
