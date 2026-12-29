# Shape proposals - R12 renderer

Written before the criteria, per `skt-teams` playbook README ("Fix proposals: the planner writes three
fixed lenses"). Each fork lists the three lenses; the judgement lives in `REPORT.md` `## Decision`.

## Fork A - where the renderer behaviour lives

- **A-P1 minimal and local:** put all selection, record refresh, session ownership and event routing inside
  `DecafRenderer.tsx`; no new hook.
  Where it changes: `src/lib/components/renderer/DecafRenderer.tsx` and its spec. Blast radius: the component
  folder only. Pros: one file, no public hook surface. Cons: the roadmap row names `useRgxRenderable` as the
  React replacement of `DcfRenderableComponentDirective`; every consumer (R13 CRUD, R15 pages) that needs
  headless selection/refresh would re-implement it or import a component hook; state logic is harder to test
  without rendering a component. Risk: misses the row deliverable and the E9 adaptation rule.
- **A-P2 at the boundary:** `useRgxRenderable` owns the renderable directive's contract — input normalization,
  source selection, context precedence, operation resolution, record refresh with the per-key cache, host node
  and transaction context, session sink normalization and session ownership — and composes the existing
  `useRgxModel` and `useRenderTree`/`RgxRenderingEngine` APIs. `DecafRenderer` is the thin component wrapper
  that applies the theme/className/uid host element, renders `RgxNodeView` and projects `content`.
  Where it changes: `src/lib/hooks/useRgxRenderable.ts` (new), `src/lib/components/renderer/DecafRenderer.tsx`
  (new) and the tests. Blast radius: R12-owned files plus W3 barrels/registration. Pros: matches E9/E10, the
  roadmap deliverable and the test surface (hook and component specs); reuses `useRgxModel`/`useRenderTree`
  instead of copying; R13/R15 consume the hook directly. Cons: one new public hook API to keep stable. Risk:
  low; the API is the for-angular renderable + model directive surface in React terms.
- **A-P3 structural:** teach `RgxRenderingEngine` all renderer inputs, loading and event routing and make
  both the hook and component wrappers around a new engine method.
  Where it changes: `src/lib/engine/**` (R01-owned) and the renderer folder. Blast radius: shared engine core
  and its specs. Pros: engine owns everything. Cons: pushes React rendering inputs, host node and output
  callbacks into the pure engine layer, outside R12 ownership; duplicates the model hook logic; larger risk of
  breaking R01 contract specs. Risk: medium-high.

## Fork B - definition source and projected consumer content

- **B-P1 minimal and local:** render a `definition` only by building a component-source request from it, and
  render consumer JSX `content` outside `RgxNodeView` (beside the rendered tree).
  Where it changes: `useRgxRenderable.ts`, `DecafRenderer.tsx`. Blast radius: R12 only. Pros: no engine file
  touched. Cons: a parent session cannot be shared through `renderNode` (breaks the nested renderer contract),
  and content is not inside the rendered component, so the for-angular projection case cannot be ported.
  Risk: fails the renderer spec projection and nested-session cases.
- **B-P2 at the boundary:** split the two concerns. A `definition` with a parent `session` builds its node
  through `RgxRenderingEngine.renderNode(definition, { session: parent, parent? })` and takes no ownership; a
  `definition` without a parent session maps to an owned component-source request built from
  `{ tag, props, children }`. Consumer projection is one named `ReactNode` prop `content` on `DecafRenderer`
  (E11: one named prop per projected region), and `RgxNodeView` accepts the existing optional `children` in
  `IRgxNodeProps` and renders it inside the rendered component after its node children.
  Where it changes: `useRgxRenderable.ts`, `DecafRenderer.tsx`, and an additive optional `children` pass-through
  in `src/lib/engine/RgxNodeView.tsx`. Blast radius: R12 files plus one small additive shared engine view
  change with existing callers unaffected when no children are passed. Pros: satisfies both the nested-session
  and projection contracts with the smallest engine change; no new engine API; `children` keeps the
  for-angular `RenderDefinition[]` input name while `content` is the React projection region. Cons: one
  shared file touched in the row's W3 commit. Risk: low.
- **B-P3 structural:** add a `renderDefinition` engine API and a projection registry to `RgxRenderingEngine`.
  Where it changes: engine core, renderer folder. Blast radius: shared engine API and specs. Pros: one engine
  entry point for definitions. Cons: new engine surface outside the row's target, and a registry for one
  projection slot; over-built. Risk: medium.

## Fork C - contract ports and fixture components

- **C-P1 minimal and local:** port the two for-angular contract specs against the production selectors
  (`ngx-decaf-crud-form`/`ngx-decaf-crud-field`) currently mapped to the legacy `RgxCrudForm`/`RgxCrudField`.
  Where it changes: the two contract specs only. Pros: names match for-angular. Cons: the legacy components
  have the old behaviour (no new transaction/event contract) and R13 replaces them; the contract would test
  the wrong components or force editing R13-owned code. Risk: high false failures and cross-row edits.
- **C-P2 at the boundary:** add a shared fixture module
  `tests/unit/engine/support/renderer-fixtures.tsx` with neutral fixture components registered under their own
  fixture tags (`ngx-decaf-fixture-form`, `ngx-decaf-fixture-field`, `ngx-decaf-fixture-node`,
  `ngx-decaf-fixture-leaf`, `ngx-decaf-fixture-plain`, `ngx-decaf-spec-item`), decorated fixture models using
  those tags, and a fixture form that submits through `node.emit("SubmitEvent", ...)`. Port all 12
  `render-hook` cases and the one `renderer-update-read` case; for the update case assert the handler adds no
  existence read: `repository.read` 2 times total (renderer load + core `Repository.updatePrefix` validation read) and
  one `repository.update`; a handler existence read would make read 3.
  Where it changes: the fixture module and the two contract specs. Blast radius: tests only; no production
  selector is overridden and R13 keeps the production names later. Pros: matches the prompt's "proven with
  fixture components", works before R13, isolates the contract to the new renderer. Cons: the fixture form
  must emulate the submit event shape. Risk: low.
- **C-P3 structural:** rebuild `DecafCrudForm`/`DecafCrudField` in R12 so the contracts run against the final
  components.
  Where it changes: R13-owned CRUD folder and specs. Blast radius: another row's scope, routes and forms.
  Pros: contracts run against production components immediately. Cons: pulls R13 into R12, violates the scope
  boundary and enlarges the row far beyond the renderer. Risk: high scope violation.
