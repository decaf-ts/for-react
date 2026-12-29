# REPORT - R08 layout-and-positioning

**Base commit:** 5ef2f108f882b31026f5240ade72dfd73c632f81

## Playbook

feature

## Throughput

- **Blocking first steps:** S1 must land first because every layout grid/flex/col theme and the tooltip
  config/props import the `TooltipColor` and `LayoutGridGap` types added to `src/lib/shared/types.ts` (W3 shared,
  edited early for that reason) and `ITooltipConfig` changes shape; S2 depends on S1's primitives and width
  helpers; S4 depends on S3's `useRgxOverlayPanel`; S6 is the last commit and carries the W3 barrel edits
  (`src/lib/components/index.ts`, `src/lib/directives/index.ts`, `src/lib/hooks/index.ts`,
  `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`) on
  top of the branch tip.
- **Independent workstreams:** after S1, S2 (layout), S3 (hooks), S5 (tab) touch disjoint folders; S4 depends on
  S3; S6 depends on all, but the task page requires a single thread and no subagents, so the implementer runs the
  slices in order.
- **Shared mutable state:** `src/lib/shared/types.ts`, `src/lib/engine/interfaces.ts`,
  `src/lib/components/index.ts`, `src/lib/directives/index.ts`, `src/lib/hooks/index.ts`,
  `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
  `tests/unit/components-behavior.spec.tsx`, `demo/main.tsx` and `src/lib/components/table/RgxTable.tsx`; one
  writer, S6 serialises the removals and caller migration.
- **Smallest safe decomposition:** one implementer, six slices matching `checks.md` (S1 shared vocabulary, width
  helpers, grid/flex/col; S2 layout; S3 grid and overlay hooks; S4 dropdown and item; S5 tab; S6 tooltip,
  visible-when, removals, callers, registration, contract/parity specs and gates).

## Decision

Chosen lens: **P2 - at the boundary** for all three shape choices (`evidence/PROPOSALS.md`). `DecafLayout` consumes
definitions from the engine node children on the new path and legacy `childrenDefinitions`/`formProvider` until
R13, with the grid/flex/col primitives for direct composition; the tooltip and visible-when directives become the
`DecafTooltip` (child-clone host + bubble) and `DecafVisibleWhen` (with `RgxAccessRulesProvider`) components; the
for-angular utility sheets are ported as component-owned plain CSS with literal breakpoint and spacing values. The
change admitted more than one valid shape, so the proposals were written and judged before the criteria were
written.

- A-P1 (definitions from `node.children` or `childrenDefinitions`) won; A-P2 (raw `ReactNode` row mapper) lost:
  invents a second row contract that collides with `RgxNodeView`'s children; A-P3 (public `useRgxLayoutRows`
  hook) lost: new API with no caller and an R02-owned hook prefix.
- B-P1 (`DecafTooltip`/`DecafVisibleWhen` components) won; B-P2 (host-props hooks only) lost: no component, no
  story, `RgxTable` rewrite; B-P3 (hook + component for each) lost: double the surface for no caller.
- C-P1 (component-owned plain CSS with literal values) won; C-P2 (compile the SCSS via R05's build) lost: edits
  R05-owned scripts and drift-checked generated `src/assets/core.css`; C-P3 (Tailwind utilities) lost: breaks
  C2 byte-for-byte class strings.

DECISION FLAGGED FOR REVIEW: extending the W3-shared `src/lib/shared/types.ts` in S1 (not the last commit) with
`TooltipColor` and `LayoutGridGap` vs deferring the edit to S6 - every R08 theme/config and `ITooltipConfig`
imports the new types and cannot compile without them; R07 recorded the same forced early W3 edit.

DECISION FLAGGED FOR REVIEW: `DecafTooltip` and `DecafVisibleWhen` component names vs the inventory's `RgxTooltip`
and `RgxVisibleWhen` targets - AD-015 names component classes `Decaf<Name>`, and R06/R07 followed it
(`DecafButton`, `DecafCard`); the old `RgxTooltip` is deleted with no alias (W6).

DECISION FLAGGED FOR REVIEW: `DecafDropdownItem` navigates a `route` through `useRgxBase().router.navigate(route)`
(`RgxRouterService`, History API) vs React Router `useNavigate` - R15 owns the `IonReactRouter`/`toReactRoutes`
integration, `useNavigate` throws outside a Router context and breaks standalone stories/specs, and R02/R07
established `RgxRouterService` as the React router service.

DECISION FLAGGED FOR REVIEW: `DecafVisibleWhen` supports `boolean | Promise<boolean>` rules and receives explicit
`requires`/`operation` with `route: undefined` in the context vs RxJS `Observable` rules and the Angular
`ActivatedRoute` fallback - for-react has no `rxjs` dependency and R15 owns the route integration; the context
keeps `route` for R15 to supply.

DECISION FLAGGED FOR REVIEW: `DecafTab` derives its default `uid` prefix from React `useId` vs the for-angular
`generateRandomValue(8, true)` default - C9 forbids `Math.random` during render, and `useId` is SSR-safe and
stable; an explicit `uid` is used verbatim.

DECISION FLAGGED FOR REVIEW: `DecafLayout` `wrapItems` wraps each cell content in an element carrying
`dcf-list-item` vs the for-angular `ngx-decaf-list-item [content]` wrapper - the legacy React `RgxListItem` has no
content slot and R14 owns the list-item rewrite; R14 replaces the wrapper.

DECISION FLAGGED FOR REVIEW: the ported utility sheets (`width.css`, `grid.css`, `flex.css`, `visibility.css`,
`layout.css`, `tooltip.css`) live beside their components with literal breakpoint and spacing values vs compiling
the for-angular SCSS through R05's build script or adding them to `src/assets/core.css` - R05's compiled files are
generated and drift-checked, and R07's `container.css`/`alert.css` set the component-owned CSS pattern; the R07
review had recorded the missing `dcf-flex*` utilities, which `flex.css` now closes.

DECISION FLAGGED FOR REVIEW: `DecafTooltip` accepts a `theme` prop merged over `tooltipTheme` vs keeping the
for-angular constant fixed - POLICY C2 requires the component theme override contract on every `Decaf<Name>`
component; the for-angular directive has no theme input.

## Complexity

- Score: 8
- Justification: nine React components (four layout primitives, dropdown and item, tab, tooltip, visible-when), two
  hooks with pure helpers, six ported utility stylesheets, three legacy file removals with caller migration, one
  shared-types edit, 7 one-way doors, 50 checks and 78 changed files; wide UI/accessibility/DOM surface with
  cross-row caller updates, but no data migration or engine rewrite.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components-behavior.spec.tsx`, `tests/unit/components.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/engine/contract/*`,
`tests/unit/engine/core/exports.spec.ts` and `tests/unit/styling/styles-bundle.spec.ts` guard the root surface,
the registered tags, the engine materialization path, the styles bundle walker and the R06/R07 component pattern
this row changes; the new `tests/unit/components/` specs, `layout-helpers.spec.ts`, the two hook specs, the
`layout-contract.spec.tsx` and `layout-theme-parity.spec.ts` guard the nine component contracts, the two hooks,
the theme parity with for-angular, the theme overrides, the ported utility sheets, the removals and the
unregistered/registered tag split; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard
the emitted package surface, the bundled stylesheet and the stories.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `5ef2f108f882b31026f5240ade72dfd73c632f81`: `npm run lint`
exit 0 (4.62 s), `npx tsc --noEmit -p tsconfig.json` exit 0 (4.19 s), `npm run test:all` exit 0 (220 suites, 3028
tests, 61.566 s), `npm run build:prod` exit 0, `npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50
declared targets verified`, build + gate 17.35 s), `npm run test:circular` exit 0 (0.78 s), `check-program.mjs`
exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`). No gate was red before the change. No Graphify
(`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index exists in this checkout.

## Tokens

planner: not available
