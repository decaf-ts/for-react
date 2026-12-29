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
implementer: not available (this harness exposes no token counters)
reviewer: not available (this harness exposes no token counters)

## Implementer report - S1 to S3

Code index: not used - no CodeGraph index (`.codegraph/` absent) and no Graphify index
(`graphify-out/` absent) in this checkout; the `First query:` line in the prompt was `no index - use
the paths below`.

### What was built

- **S1 (`831f138`):** `TooltipColor` and `LayoutGridGap` in `src/lib/shared/types.ts` (W3 early edit,
  Landing door 1); the for-angular `ITooltipConfig` shape in `src/lib/engine/interfaces.ts`;
  `layout.helpers.ts` (`resolveGridWidth`, `resolveFlexWidth`); `DecafGrid`, `DecafFlex` and `DecafCol`
  with their type-only themes, READMEs and CSF3 stories; ported plain-CSS utility sheets `width.css`,
  `grid.css`, `flex.css`, `visibility.css` with literal breakpoints/spacing and no `:root` palette;
  specs `layout-helpers.spec.ts`, `grid.spec.tsx`, `flex.spec.tsx`, `col.spec.tsx`.
- **S2 (`33e845b`):** `DecafLayout` with the for-angular row builder (rows normalization, `UIKeys.LAST`
  placement, flex single-row growth, grid clamping, declared-count denominator, flex row-weight sum,
  `maxColsLength`, raw fractions), engine `node.children` path rendering `<RgxNodeView node={child}/>`,
  legacy `childrenDefinitions` path with `resolveDefinitionVisibility`, `operation` forwarding,
  `ngx-decaf-crud-form` `DecafCard` wrap and deep-frozen input support, `wrapItems` `dcf-list-item`
  wrapper, `layout.css` ported to the React column DOM, `layoutTheme`, README, story and
  `layout.spec.tsx`; the legacy `RgxLayout` block and imports dropped from
  `tests/unit/components-behavior.spec.tsx` (criterion 18).
- **S2 story fix (`c3bd0d9`):** moved `registerDefaultComponents()` out of module evaluation into the
  story render function so Storybook module loading has no registration side effect.
- **S3 (`81b6760`):** `directives/grid/{constants,interfaces,helpers}.ts` (`getRows` ported),
  `hooks/useRgxGrid.ts`, `directives/overlay-panel/overlay-panel.helpers.ts` (`openOverlayPanel`
  verbatim) and `hooks/useRgxOverlayPanel.ts`; specs `use-rgx-grid.spec.tsx` and
  `use-rgx-overlay-panel.spec.tsx`. Both hooks are SSR-safe (effects and guarded reads only).

### Data shape

`DecafLayout` consumes either `node.children` (engine path) or `childrenDefinitions: KeyValue[]`
(legacy path, entries carrying `props.row`, `props.col`, `props.order`, `props.visibility`,
`props.includeHidden`). Row definitions normalize to `{ title: string }`; built rows carry
`{ title, cols: [{ key, width, hidden, definition?, node? }] }`. No persisted schema or storage key
changes.

### Deviations from the plan and flagged decisions

DECISION FLAGGED FOR REVIEW: the `@uilayout` engine models in `layout.spec.tsx` pass
`{ breakpoint: "medium" }` to reproduce criterion 15's `1-2@m` / `1-1@m` / `1-2@m` and
`1-6@m` / `2-6@m` / `1-2@m` widths vs relying on the engine default breakpoint - `ui-decorators`
stamps `breakpoint: UIMediaBreakPoints.LARGE` on `@uilayout` definition props, and `RgxNodeView`
forwards every snapshot prop to `DecafLayout`, so the unadorned decorator yields `@l` widths.
`DecafLayout` honors the breakpoint prop it receives; the test pins `medium` to match the
criterion's exact widths (the for-angular decorator spec only forwarded selected props, omitting
the engine's `breakpoint`).

DECISION FLAGGED FOR REVIEW: legacy `operation` forwarding through `renderFieldDefinition` merges
`operation` into the definition `props` before calling the engine vs passing it as a second
argument - `renderFieldDefinition(def, inheritedHidden)` has no operation parameter and spreads
`def.props` into the rendered component, so the merge is the only non-invasive way to forward the
layout operation; `formProvider` and `parentForm` are accepted and merged the same way (the engine
still supplies its own `formProvider` from `RgxFormService`).

Implementation choices recorded for review:

- `DecafGrid`, `DecafFlex` and `DecafCol` accept the common `locale` and `uid` props and render no
  DOM attributes for them, matching the `DecafContainer` kit pattern (no criterion requires an id).
- `DecafLayout` accepts `hidden` and maps it to the root section's `hidden` attribute, following the
  `RgxNodeView` contract (the node view passes `hidden` declaratively to registered components).
- Raw React `children` are not distributed into rows; they render after the built rows only when
  neither `node` nor `childrenDefinitions` is present.
- `layout.css` adapts the bordered/match selectors to `> div > :not(.dcf-grid)` so a nested grid
  rendered as column content is not framed by an outer grid rule.
- S1-S3 proofs that reference the S6 deliverables (`layout-contract.spec.tsx`,
  `layout-theme-parity.spec.ts`, `npm run test:all`, `build:prod && test:lib`, `test:circular`,
  `check-program.mjs`, `build-storybook`) are deferred to S6; they were not created or run in this
  partial run.

### Proofs run (verbatim results)

S1 - `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/layout-helpers.spec.ts tests/unit/components/grid.spec.tsx tests/unit/components/flex.spec.tsx tests/unit/components/col.spec.tsx`
```
PASS tests/unit/components/layout-helpers.spec.ts
  layout width resolvers (upstream contract)
    ✓ emits raw grid fractions and collapses at the declared count
    ✓ passes declared strings through in grid mode (only half/full alias)
    ✓ supplies defaults for absent and zero columns
    ✓ resolves flex weights against the row total and normalizes 2-4 and 3-6
  layout width classes (width.css)
    ✓ sizes every fraction up to six columns in width.css breakpoint blocks
PASS tests/unit/components/grid.spec.tsx
  DecafGrid
    ✓ renders a single root with the base and default gap classes
    ✓ walks every gap value from the grid theme
    ✓ applies the match divider bordered and childWidth modifiers
    ✓ drops the gap modifier when gap is empty
    ✓ appends caller classes and attaches the ref to the root
    ✓ overrides every theme slot through the theme prop
    ✓ ships the ported grid utilities without a palette declaration
PASS tests/unit/components/flex.spec.tsx
  DecafFlex
    ✓ renders only the base class by default
    ✓ applies only configured flex modifier classes for every union key
    ✓ emits the grid gap class for gap and caller classes
    ✓ overrides every theme slot through the theme prop
    ✓ ships the ported flex utilities without a palette declaration
PASS tests/unit/components/col.spec.tsx
  DecafCol
    ✓ maps width aliases and named breakpoints from the theme map
    ✓ emits no width class without a width
    ✓ applies first and hidden classes and caller classes
    ✓ attaches the ref to the root
    ✓ overrides every theme slot through the theme prop
    ✓ ships the ported visibility utilities without a palette declaration
Test Suites: 4 passed, 4 total
Tests:       23 passed, 23 total
```

S2 - `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/layout.spec.tsx`
```
PASS tests/unit/components/layout.spec.tsx
  DecafLayout
    ✓ adds the dark palette class on the root and ignores it when enableDarkMode is false
    ✓ renders the layout section root and forwards the ref
    ✓ places a LAST child without a row on the last declared row in grid and flex mode
    ✓ keeps an explicit row on a LAST child
    ✓ places an unordered child without a row on row one
    ✓ groups multiple LAST children without rows on the last row
    ✓ clamps children whose row exceeds the declared rows into the last row
    ✓ flex mode grows the declared row from the children row props
    ✓ omits row containers without children
    ✓ derives grid widths from the declared column count
    ✓ resolves flex weights for mixed columns and single-row full columns
    ✓ uses full width when a child column is at least the row length
    ✓ renders rows with the caller className and flex marker on the grid host
    ✓ renders translated row titles as the first full-width column
    ✓ translates the row title and follows language changes
    ✓ passes breakpoint first and resolved visibility to cols
    ✓ renders plain row blocks when grid is disabled
    ✓ keeps the flex-mode marker on a plain row when the grid is disabled
    ✓ renders engine-materialized layout rows from the node children with session lookup
    ✓ reproduces the uilayout decorator grid contract through the engine
    ✓ reproduces the uilayout decorator flex contract and row growth through the engine
    ✓ groups children definitions into ordered rows and renderer columns
    ✓ omits skipped definitions and keeps explicit visibility hidden false
    ✓ widens children definitions into dcf-hidden columns when includeHidden is set
    ✓ accepts a deep-frozen children definitions array without mutation
    ✓ wraps crud form columns in a card and forwards cardBody and cardType
    ✓ wraps cell content in a dcf-list-item element when wrapItems is true
    ✓ renders no Ionic elements
    ✓ overrides every theme slot through the theme prop
    ✓ ships the ported layout utilities without a palette declaration
Test Suites: 1 passed, 1 total
Tests:       30 passed, 30 total
```

S3 - `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/hooks/use-rgx-grid.spec.tsx tests/unit/hooks/use-rgx-overlay-panel.spec.tsx`
```
PASS tests/unit/hooks/use-rgx-overlay-panel.spec.tsx
  useRgxOverlayPanel / openOverlayPanel
    ✓ does nothing without the Popover API
    ✓ shows the panel below the anchor at its left edge at least as wide
    ✓ leaves the width alone when matchWidth is false
    ✓ closes when open becomes false and reopens when it becomes true
    ✓ flips above when there is no room below and more room above
    ✓ clamps horizontally inside the viewport
    ✓ constrains the height and scrolls when neither side fits
    ✓ reads placement alignment and gap from the panel CSS when auto
    ✓ omits the inherited colour when inheritColor is false
    ✓ reports the used side left and anchor rect through onPlace
    ✓ repositions on window resize and on scroll of composed ancestors
    ✓ ignores scrolls inside the panel
    ✓ cleans up listeners observers and the popover style on close and unmount
    ✓ does nothing on the server without window
PASS tests/unit/hooks/use-rgx-grid.spec.tsx
  getRows
    ✓ groups visible children into rows with a 1px tolerance
    ✓ sorts each row left to right and omits invisible children
    ✓ normalizes offsets through the offsetParent chain when siblings differ
    ✓ always returns at least one row
  useRgxGrid
    ✓ adds the base class to a host that is not skipped
    ✓ toggles the margin class on later rows and the first-column class per row
    ✓ toggles the last child of each row as first when document dir is rtl
    ✓ skips hosts matching the grid skip selectors
    ✓ skips missing observer implementations
    ✓ bails out when the host is disconnected
    ✓ disconnects observers and cancels the pending frame on unmount
    ✓ renders on the server without window
Test Suites: 2 passed, 2 total
Tests:       26 passed, 26 total
```

Legacy (C18/C23/C46/C47 compatibility surface at head `c3bd0d9`) - `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`
```
Test Suites: 7 passed, 7 total
Tests:       67 passed, 67 total
Time:        2.571 s
```
(`tests/unit/components-behavior.spec.tsx` passes after the legacy `RgxLayout` block removal.)

Type-check - `npx tsc --noEmit -p tsconfig.json` -> exit 0, no diagnostics (run after each slice and
after the story fix).
Lint - `npm run lint` -> exit 0, no findings (run after each slice and after the story fix).

### Reference Map

- Target: `src/lib/components/layout/DecafLayout.tsx:1`, `src/lib/components/layout/layout.helpers.ts:1`,
  `src/lib/components/layout/grid/DecafGrid.tsx:1`, `src/lib/components/layout/flex/DecafFlex.tsx:1`,
  `src/lib/components/layout/col/DecafCol.tsx:1`, `src/lib/hooks/useRgxGrid.ts:1`,
  `src/lib/hooks/useRgxOverlayPanel.ts:1`.
- Analog (for-angular `dade7939`, read-only): `src/lib/components/layout/layout.component.ts:54`
  (inputs `:56,62,64,66,68,71`, `buildRows` `:152`), `layout.component.html:1`,
  `layout.component.scss:1`, `layout.helpers.ts:42,60`, `layout/theme.ts:28`,
  `layout/grid/grid.component.ts:24`, `grid/theme.ts:20`, `grid/grid.component.html:1`,
  `flex/flex.component.ts:24`, `flex/theme.ts:20`, `col/col.component.ts:24`, `col/theme.ts:8,31`,
  `src/lib/directives/grid/constants.ts:17,26,35,48`, `grid/helpers.ts:23`, `grid/interfaces.ts:16,38`,
  `overlay-panel/overlay-panel.helpers.ts:53`,
  `src/assets/theme/utils/{width,grid,flex,visibility}.scss`,
  `src/assets/theme/breakpoints.scss:14-21`, `src/assets/theme/variables.scss:104-109`.
- Kit primitives used: `src/lib/components/button/DecafButton.tsx:156` (component pattern),
  `src/lib/components/container/DecafContainer.tsx:55` (simple root),
  `src/lib/components/card/DecafCard.tsx:170` (crud-form card wrap),
  `src/lib/components/icon/DecafIcon.tsx:86`, `src/lib/components/card/theme.ts:104`.
- Styles and tokens inherited: `src/lib/components/container/container.css:1` (component-owned CSS
  with literal breakpoints and no palette), `src/lib/components/container/DecafContainer.stories.tsx:11`
  (CSS import in stories), `src/lib/components/layout/visibility.css:1`,
  `src/assets/theme/breakpoints.scss:14-21`, `src/assets/theme/variables.scss:104-109`.
- Engine and helpers composed: `src/lib/engine/RgxRenderingEngine.tsx:340,741`,
  `src/lib/engine/RgxNodeView.tsx:24`, `src/lib/engine/render-tree.ts:219`,
  `src/lib/hooks/useRenderTree.ts:57`, `src/lib/component-renderer/RgxComponentRenderer.tsx:30`,
  `src/lib/utils/helpers.ts:1005` (`mergeTheme`), `src/lib/shared/theme-testing.ts:65`,
  `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/engine/constants.ts:26`.
- Repository rules and skills applied:
  `workdocs/ai/skills/decaf-react-component/SKILL.md:1` (folder layout, type-only theme, props/ref,
  README/story/spec, SSR), `workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md:42`
  (C1-C12), `AGENTS.md` repository guidance.
- Gaps: no Graphify/CodeGraph index; theme parity and contract specs land in S6; the story visual
  check is deferred to S6 (below).

### Frontend report

- **Deviations from analog and why:** `DecafGrid`/`DecafFlex`/`DecafCol` bind their classes to a
  plain root `div` instead of an Angular host element (React 19 components render DOM); `DecafLayout`
  adds the React `children`/`node`/`ref` props and `wrapItems` uses a `div.dcf-list-item` stopgap
  until R14 (Landing door/assumptions); `layout.css` targets React column `div`s with
  `> div > :not(.dcf-grid)` so nested grids are untouched; `DecafLayout` reads `useRgxBase` for the
  dark palette class and `useTranslate` for row titles.
- **Quality checklist:** decoration (no reflex ornament, tokens only): verified by class contract
  specs; states and feedback (dropdown/tab/tooltip/visible-when states are S4-S6): not checked for
  R08 beyond layout empty-row omission; accessibility (WCAG 2.2 AA): layout/grid/flex/col are
  structural containers with no interactivity; native section/div semantics, dark class and
  ref/className contracts verified by layout/grid/flex/col specs; keyboard/ARIA of the remaining
  S4-S6 components: not checked in this partial run.
- **Visual verification:** `not visually verified - check Layout/Grid (Default, Bordered, Gaps,
  Child width, Dark mode, Theme override), Layout/Flex (Default, Column, Justify, Dark mode, Theme
  override), Layout/Col (Default, Widths, Breakpoints, Dark mode, Theme override) and
  Layout/Layout (Default, Titled rows, Flex mode, Plain rows, Wrap items, Dark mode, Theme
  override) in light and dark at 375 px and 1280 px; S6 runs the full Storybook visual check and
  records it here. Screenshots are not committed (POLICY gates).`
- **Kit findings worth a ticket:** none found in S1-S3; the R07-noted missing `dcf-flex*` utilities
  are closed by `src/lib/components/layout/flex.css`.
- **Flagged decisions:** see the two `DECISION FLAGGED FOR REVIEW` entries above.

### Documented symbols (JSDoc/TSDoc added or updated)

`TooltipColor`, `LayoutGridGap` (`src/lib/shared/types.ts`), `ITooltipConfig`
(`src/lib/engine/interfaces.ts`), `resolveGridWidth`, `resolveFlexWidth`
(`src/lib/components/layout/layout.helpers.ts`), `ILayoutTheme`, `layoutTheme`
(`src/lib/components/layout/theme.ts`), `IGridTheme`, `gridTheme`
(`src/lib/components/layout/grid/theme.ts`), `IFlexTheme`, `flexTheme`
(`src/lib/components/layout/flex/theme.ts`), `ColBreakPointSuffix`, `IColTheme`, `colTheme`
(`src/lib/components/layout/col/theme.ts`), `DecafGridProps`, `DecafGrid`,
`DecafFlexProps`, `FlexJustify`, `FlexAlign`, `FlexDirection`, `FlexWrap`, `DecafFlex`,
`DecafColProps`, `resolveColWidth`, `DecafCol`, `DecafLayoutProps`, `DecafLayout`,
`GRID_CLASS`, `GRID_MARGIN_CLASS`, `FIRST_COLUMN_CLASS`, `GRID_SKIP_SELECTORS`,
`IGridRowItem`, `IGridOffset`, `getRows`, `useRgxGrid`, `OverlayAlign`, `OverlayPanelAlign`,
`OverlayPlacement`, `IOverlayPanelOptions`, `openOverlayPanel`, `composedAncestors`,
`IUseRgxOverlayPanelOptions`, `useRgxOverlayPanel`.

### Files created/changed/deleted (S1 to S3)

- Created: `src/lib/components/layout/layout.helpers.ts`, `theme.ts`, `width.css`, `grid.css`,
  `flex.css`, `visibility.css`, `DecafLayout.tsx`, `layout.css`, `README.md`,
  `DecafLayout.stories.tsx`, `grid/{DecafGrid.tsx,theme.ts,README.md,DecafGrid.stories.tsx}`,
  `flex/{DecafFlex.tsx,theme.ts,README.md,DecafFlex.stories.tsx}`,
  `col/{DecafCol.tsx,theme.ts,README.md,DecafCol.stories.tsx}`,
  `src/lib/directives/grid/{constants.ts,interfaces.ts,helpers.ts}`,
  `src/lib/directives/overlay-panel/overlay-panel.helpers.ts`, `src/lib/hooks/useRgxGrid.ts`,
  `src/lib/hooks/useRgxOverlayPanel.ts`, `tests/unit/components/{layout-helpers.spec.ts,grid.spec.tsx,flex.spec.tsx,col.spec.tsx,layout.spec.tsx}`,
  `tests/unit/hooks/{use-rgx-grid.spec.tsx,use-rgx-overlay-panel.spec.tsx}`.
- Changed: `src/lib/shared/types.ts` (two shared types), `src/lib/engine/interfaces.ts`
  (`ITooltipConfig` for-angular shape), `tests/unit/components-behavior.spec.tsx` (removed legacy
  `RgxLayout` block and imports).
- Deleted: none in S1-S3 (`RgxLayout.tsx`, `layout.component.css` and `RgxTooltip.tsx` remain for
  the S6 removals).

## Implementer report - S4 to S6

Code index: not used - no CodeGraph index (`.codegraph/` absent) and no Graphify index
(`graphify-out/` absent) in this checkout; the `First query:` line in the prompt was
`no index - use the paths below`.

### Slice commits

- S4 `ae0c1ea` - `DecafDropdown` and `DecafDropdownItem`.
- S5 `c312b8f` - `DecafTab`.
- S6 `5d1d9e3` - `DecafTooltip`, `DecafVisibleWhen`, caller migration, barrels, registration,
  contract/parity specs and the refreshed generated `src/assets/core.css`.
- `82c1bb4` - removal of the three legacy sources (`RgxLayout.tsx`, `layout.component.css`,
  `RgxTooltip.tsx`) that stayed staged after the pathspec commit.
- This docs commit - the S4 to S6 completion report in `REPORT.md`.

### What was built

- **S4:** `src/lib/components/dropdown/{theme.ts,DecafDropdown.tsx,README.md,DecafDropdown.stories.tsx}`
  and `dropdown/item/{theme.ts,DecafDropdownItem.tsx,README.md,DecafDropdownItem.stories.tsx}`.
  Themes copy the for-angular `base` strings byte for byte. `DecafDropdown` renders nothing while
  `isOpen` is false; open it renders one `div[role="menu"][tabindex="-1"]` with optional `id`,
  `aria-label`/`aria-labelledby`, the class list `${baseClassName || dropdownTheme.base} ${className}`
  plus `dcf-palette-dark`, positions through `useRgxOverlayPanel({ align: "auto", placement: "auto",
  matchWidth: false })` against the explicit `anchor`, else the panel's previous element sibling,
  else its parent element, and ports the outside-mousedown toggle lookups (`aria-controls` list
  with the panel `id`, `.dropdown-toggle` fallback, previous element sibling fallback), focus
  capture/return and the menu-button keyboard pattern (roving tabindex, Arrow wrap, Home/End,
  Escape focus return, Tab close, enabled-item click close). `DecafDropdownItem` renders one
  `button[type="button"]` with `menuitem`/`menuitemradio`, optional `aria-checked`/`aria-label`,
  native `disabled`, `tabindex="-1"`, the trimmed class list, disabled-click prevention,
  `onClick(event)` or `useRgxBase().router.navigate(route)` without emission.
- **S5:** `src/lib/components/tab/{theme.ts,DecafTab.tsx,README.md,DecafTab.stories.tsx}`.
  `theme.ts` copies the for-angular `tab/theme.ts` byte for byte (function slots included).
  `DecafTab` ports the ARIA tablist/tab/panel contract, `useId`-derived default uid prefix, the
  disabled `activeIndex` fallback, roving tabindex, both panel modes (`renderPanel` and mounted
  projected children with hidden empty panel associations), selection callbacks
  (`onActiveIndexChange`, `onTabChange`, `handler`), click/keyboard handling, `useTranslate`
  titles, `DecafIcon` (hidden from assistive technology) and the dark palette class on the root.
- **S6:** `src/lib/directives/tooltip/{config.ts,tooltip.css,DecafTooltip.tsx,README.md,DecafTooltip.stories.tsx}`
  and `src/lib/directives/visible-when/{config.ts,DecafVisibleWhen.tsx,README.md,DecafVisibleWhen.stories.tsx}`.
  `DecafTooltip` clones its single child element as the host (or a `<span>` host with the visible
  text), resolves string/object options with the for-angular defaults (`over` -> `top`, `truncate:
  false`, `limit: 30`, `trail: '...'`, `color: 'dark'`, `announce: true`), strips markup, gates the
  bubble on `limit` (`0` always for non-empty text), truncates host visible content, appends a
  plain-text `aria-hidden` bubble with the theme classes and `dcf-tooltip-<n>` id positioned
  through `openOverlayPanel(...)` with side class and arrow offset updates, ports hover/focus/Escape
  reveal rules and host naming/`aria-describedby` semantics, and removes only written values.
  `DecafVisibleWhen` + `RgxAccessRulesProvider`/`useRgxAccessRules` port the access-rules
  provider/evaluation contract (`boolean | Promise<boolean>`, explicit `requires`/`operation`,
  `route: undefined`, nearest-level merge by name, missing-rule warning, stale Promise discard,
  denied children never mount, SSR synchronous decision). Legacy `RgxLayout.tsx`,
  `layout.component.css` and `RgxTooltip.tsx` are deleted with no alias; `RgxTable` renders
  `DecafTooltip` with its existing `options`; `demo/main.tsx` drops the deleted stylesheet import;
  barrels, `register-defaults.ts` (five tags), `surface.spec.ts`, `rendering.spec.tsx` and the
  `components-behavior.spec.tsx` tooltip block are updated; `layout-contract.spec.tsx` and
  `layout-theme-parity.spec.ts` are added.

### Data shape

No persisted schema, storage key or repository record changed; the ported sheets are static CSS.
`ITooltipConfig` is `{ text, truncate?, limit?, trail?, position?: 'top'|'bottom'|'over', color?:
TooltipColor, announce? }`; tooltip options resolve to `{ text, truncate, limit, trail, position,
color, announce }`; the access-rule context is `{ requires, operation, route, data }` with `route:
undefined` in this row.

### Deviations from the plan and flagged decisions

DECISION FLAGGED FOR REVIEW: `src/lib/directives/visible-when/config.ts` contains the React
context/provider/hook (runtime `react` import, using `React.createElement` instead of JSX so the
`.ts` file compiles) vs the literal C48 phrasing "every R08 `theme.ts`/`config.ts` imports only
types" - criterion 43 requires `config.ts` to export the React context, `RgxAccessRulesProvider`
and `useRgxAccessRules`, which cannot be type-only; the type-only assertion of
`layout-contract.spec.tsx` covers the seven component `theme.ts` modules and the type-only
`tooltip/config.ts`.

DECISION FLAGGED FOR REVIEW: `DecafVisibleWhen` evaluates the rule during render (a pure rule call
like a render prop) so synchronous rules decide on the first pass and on the server without
relying on effects vs an effect-only evaluation that would render nothing during
`renderToStaticMarkup` and flash empty on first client render; effects resolve Promises, discard
stale results and log the missing-rule warning through `getLogger(DecafVisibleWhen)`.

DECISION FLAGGED FOR REVIEW: generated `src/assets/core.css` refreshed by `npm run build:prod`
(`build:lib-css`) and committed (outside the `Files to change` list) vs leaving it stale - the
new R08 component and story classes change the Tailwind output, and `scripts/build-lib-css.mjs`
states both compiled outputs are committed (R05 precedent `1b7a844`, R07 report commit `2fb42c6`).

DECISION FLAGGED FOR REVIEW: `DecafDropdown`'s anchor fallback uses the panel's previous element
sibling (React has no component host element) and `anchor` accepts `HTMLElement | { current:
HTMLElement | null } | null` vs the Angular host-element previous sibling and `ElementRef` type -
the sibling topology is identical for the documented usage; tests prove both the explicit anchor
and the sibling fallback.

DECISION FLAGGED FOR REVIEW: truncation in `DecafTooltip` replaces a cloned child's children
through `cloneElement` (React-owned) and renders the cut text on the `<span>` host when no child
vs imperative `innerHTML` replacement in the Angular directive - same visible result without
breaking React reconciliation; text is still plain text, never HTML.

DECISION FLAGGED FOR REVIEW: `DecafTab` default uid prefix is `decaf-tab-<useId stripped>` vs the
planner note's bare `useId` prefix - keeps ids valid CSS/ARIA tokens while remaining stable per
instance; an explicit `uid` is used verbatim as `${uid}-tab-${index}` / `${uid}-panel-${index}`.

DECISION FLAGGED FOR REVIEW: the component `theme.ts` constants are not re-exported from the
package root (R07 barrel pattern); `tooltipTheme` and the access-rule surface are exported
because criterion 47 requires `directives/index.ts` to export the tooltip and visible-when
modules. `hooks/index.ts` exports `useRgxGrid` and `useRgxOverlayPanel` explicitly (not `export *`)
to avoid ambiguous duplicate re-exports of the grid/overlay helper symbols that
`directives/index.ts` also exports.

Angular-only tooltip mechanics excluded from the spec with reason: `Renderer2` DOM operations are
replaced by native DOM calls on the host element and `DestroyRef`/`afterNextRender` by React
effects, so the Angular `Renderer2`/`DestroyRef` specs do not apply (criterion 42). RxJS
`Observable` rules and route-derived `requires`/`:operation` are out of scope per `plan.md`.

### Proofs run (verbatim results)

Run helpers - `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/layout-helpers.spec.ts`
```
PASS tests/unit/components/layout-helpers.spec.ts
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

Run grid - `... tests/unit/components/grid.spec.tsx` -> `PASS tests/unit/components/grid.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 7 passed, 7 total`.

Run flex - `... tests/unit/components/flex.spec.tsx` -> `PASS tests/unit/components/flex.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 5 passed, 5 total`.

Run col - `... tests/unit/components/col.spec.tsx` -> `PASS tests/unit/components/col.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 6 passed, 6 total`.

Run layout - `... tests/unit/components/layout.spec.tsx` -> `PASS tests/unit/components/layout.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 30 passed, 30 total`.

Run hook-grid - `... tests/unit/hooks/use-rgx-grid.spec.tsx` -> `PASS tests/unit/hooks/use-rgx-grid.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 12 passed, 12 total`.

Run hook-overlay - `... tests/unit/hooks/use-rgx-overlay-panel.spec.tsx` -> `PASS tests/unit/hooks/use-rgx-overlay-panel.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 14 passed, 14 total`.

Run dropdown - `... tests/unit/components/dropdown.spec.tsx` -> `PASS tests/unit/components/dropdown.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 17 passed, 17 total`.

Run dropdown-item - `... tests/unit/components/dropdown-item.spec.tsx` -> `PASS tests/unit/components/dropdown-item.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 7 passed, 7 total`.

Run tab - `... tests/unit/components/tab.spec.tsx` -> `PASS tests/unit/components/tab.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 17 passed, 17 total`.

Run tooltip - `... tests/unit/components/tooltip.spec.tsx` -> `PASS tests/unit/components/tooltip.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 27 passed, 27 total`.

Run visible-when - `... tests/unit/components/visible-when.spec.tsx` -> `PASS tests/unit/components/visible-when.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 13 passed, 13 total`.

Run contract - `... tests/unit/components/layout-contract.spec.tsx` -> `PASS tests/unit/components/layout-contract.spec.tsx`
`Test Suites: 1 passed, 1 total` / `Tests: 8 passed, 8 total`.

Run parity - `... tests/unit/components/layout-theme-parity.spec.ts` -> `PASS tests/unit/components/layout-theme-parity.spec.ts`
`Test Suites: 1 passed, 1 total` / `Tests: 1 passed, 1 total`.

Run legacy - `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`
```
Test Suites: 7 passed, 7 total
Tests:       62 passed, 62 total
Time:        2.523 s
```

Run circular - `npm run test:circular` -> `✔ [164/164] Analyze done!` ... `no circular dependency was found in your project.`

Run program - `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` ->
```
ok: 34 rows, 357 for-angular sources, 25 contracts
```

Run lib - `npm run build:prod && npm run test:lib` (18.5 s) ->
```
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
```
`lib/styles.css` carries the ported rules: `dcf-grid-margin` (43 occurrences), the escaped
`dcf-width-1-2\@m`, and `dcf-tooltip`/`dcf-tooltip-parent` (18 occurrences).

Run full - `npm run test:all` (63.0 s) ->
```
Test Suites: 234 passed, 234 total
Tests:       3188 passed, 3188 total
Time:        63.009 s
```

Build - `npm run lint` exit 0 (no findings), `npx tsc --noEmit -p tsconfig.json` exit 0 (no
diagnostics), `npm run build-storybook` exit 0 (8.7 s, `Storybook build completed successfully`).

### Reference Map (S4 to S6)

- Target: `src/lib/components/dropdown/DecafDropdown.tsx:1`,
  `src/lib/components/dropdown/item/DecafDropdownItem.tsx:1`,
  `src/lib/components/tab/DecafTab.tsx:1`,
  `src/lib/directives/tooltip/{DecafTooltip.tsx,config.ts,tooltip.css}:1`,
  `src/lib/directives/visible-when/{DecafVisibleWhen.tsx,config.ts}:1`.
- Analog (for-angular `dade7939`, read-only): `src/lib/components/dropdown/dropdown.component.ts:29`,
  `dropdown.component.html:1`, `dropdown/theme.ts:20`, `dropdown.component.spec.ts:1`,
  `dropdown/item/dropdown-item.component.ts:22`, `item/dropdown-item.component.html:1`,
  `item/theme.ts:20`, `dropdown/README.md:1`, `dropdown.stories.ts:1`,
  `src/lib/components/tab/tab.component.ts:57`, `tab.component.html:1`, `tab/theme.ts:45`,
  `tab.component.spec.ts:1`, `tab/README.md:1`, `tab.stories.ts:1`,
  `src/lib/directives/tooltip/tooltip.directive.ts:50`, `tooltip/config.ts:40`,
  `tooltip.directive.spec.ts:1`, `tooltip/README.md:1`, `tooltip.stories.ts:1`,
  `src/lib/directives/visible-when/visible-when.directive.ts:62`,
  `visible-when/config.ts:11`, `visible-when.directive.spec.ts:1`,
  `src/assets/theme/utils/tooltip.scss:1`, `src/lib/shared/types.ts:114,555`,
  `src/lib/shared/interfaces.ts:1002`.
- Kit primitives and helpers used: `src/lib/hooks/useRgxOverlayPanel.ts:60`,
  `src/lib/directives/overlay-panel/overlay-panel.helpers.ts:53`,
  `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/services/RgxRouterService.ts:165`, `src/lib/components/icon/DecafIcon.tsx:86`,
  `src/lib/utils/helpers.ts:35,769,1005`, `src/lib/pipes/truncate.ts:16`,
  `src/lib/shared/theme-testing.ts:65`, `src/lib/for-react-common.ts:67`,
  `src/lib/engine/constants.ts:26`, `src/lib/engine/interfaces.ts:361`.
- Styles and tokens inherited: `src/lib/components/alert/alert.css:1` (component-owned CSS
  pattern), `src/lib/components/layout/grid.css:1`, `src/assets/theme/utils/tooltip.scss:1`,
  `src/tailwind.theme.css` (`--color-tooltip`), `src/lib/components/button/DecafButton.tsx:156`
  and `alert/DecafAlert.stories.tsx:11` (story pattern), `.storybook/preview.ts:12-31` (dark
  toolbar).
- Repository rules and skills applied: `workdocs/ai/skills/decaf-react-component/SKILL.md:1`,
  `workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md` (C1-C12, S1, W1-W7),
  `AGENTS.md` repository guidance.
- Gaps: no Graphify/CodeGraph index; Angular `Renderer2`/`DestroyRef` mechanics and RxJS rules are
  out of scope as recorded above.

### Frontend report

- **Deviations from analog and why:** React components replace Angular directives and host
  elements: `DecafDropdown` positions the `role="menu"` div itself, `DecafTooltip` runs the
  for-angular DOM naming over the cloned host ref in effects (no `Renderer2`), `DecafVisibleWhen`
  evaluates pure synchronous rules during render and Promises in an effect, and `DecafTab` uses
  `useId` for the default uid prefix. Details and rationale in the flagged decisions above.
- **Quality checklist:**
  - Decoration: verified - no ornament, classes copied byte for byte from the for-angular
    themes/configs (parity spec) and no `:root` palette in `tooltip.css`.
  - States and feedback: verified - dropdown closed/open/disabled/radio/route, tab active/
    inactive/disabled/both panel modes, tooltip rest/hover/focus/Escape/truncated/silent/plain,
    visible-when allowed/denied/async, all rendered in Storybook (state sweep below).
  - Accessibility: verified by specs and a11y addon build: menu `role`/`aria-label`/`aria-describedby`,
    roving tabindex and keyboard paths (dropdown, tab), Escape/Tab focus rules, tooltip host naming
    and `aria-describedby` restore, visible-when never mounting denied children; contrast and focus
    rings come from the copied theme classes; targets meet the control height token. Not checked:
    manual screen-reader pass and axe report review of every story.
  - Localization: tab titles and any visible strings resolve through `useTranslate` (tab spec) and
    language-change follow is proven; no other new visible string exists.
  - Cursor: theme classes carry `cursor-pointer` on tab controls, `cursor-not-allowed` on the
    disabled tab slot; dropdown items inherit the host button cursor from the trigger.
  - Responsiveness: stories opened at 375 px and 1280 px; `DecafCol` width is 624/1248 px at 1280
    and 343/343 px at 375 (the `@m` width rule does not apply below 640 px), grid/flex/tab
    layouts render without overflow.
- **Visual verification:** BEFORE: none (new components; the legacy layout/tooltip had no
  Storybook story). AFTER: opened all nine default stories (`layout-grid--default`,
  `layout-flex--default`, `layout-col--default`, `layout-layout--default`,
  `layout-dropdown--default`, `layout-dropdown-item--default`, `layout-tab--default`,
  `layout-tooltip--default`, `layout-visible-when--allowed`) in the built Storybook in light and
  dark at 1280 px and 375 px, plus every remaining Layout story in the light 1280 px sweep:
  - `Layout/Grid`: `.dcf-grid` computed `display: flex` with the UIKit gutters from `grid.css`;
    modifiers (bordered/divider/match/child width) and gap gallery render.
  - `Layout/Flex`: `.dcf-flex` computed `display: flex`, `justify-content: space-between`;
    column/justify galleries render.
  - `Layout/Col`: `dcf-width-1-2@m` applies at 1280 px and falls back to full width at 375 px;
    widths and breakpoints stories render 6 width columns and 5 breakpoint classes.
  - `Layout/Layout`: 2 grids / 3 rows, titled rows render `h3` titles, flex mode marker, plain
    rows (`.dcf-layout-row`), `wrapItems` (`dcf-list-item` x3).
  - `Layout/Dropdown`: open panel has `popover="manual"`, `position: fixed` from the overlay
    helper and 3 menuitems; closed renders no `[role="menu"]`; radio story renders 2
    `menuitemradio`; keyboard menu 3 items.
  - `Layout/Dropdown Item`: button renders, 2 radio items, 1 disabled, 2 icon-only labelled.
  - `Layout/Tab`: 1 tablist, 3 tabs, 1 selected, 3 panels; positions story 2 tablists, modes
    story 3, render-panel 2 panels, disabled 1 disabled tab.
  - `Layout/Tooltip`: hovered default shows the bubble (`popover="manual"`, arrow offset
    `--dcf-tooltip-arrow: 160px`, light fill `oklch(0.551 ...)` and dark fill
    `oklch(0.447 ...)`); colors story 7 hosts, positions 3, truncated host shows
    "Very long text ...", silent host renders, plain host gets `role="img"`.
  - `Layout/Visible When`: allowed renders "Allowed content", denied renders "Access denied",
    context and nested providers render, async resolves to allowed.
  - Dark check: html carried `dcf-palette-dark` in every dark pass and the dark screenshot of the
    dropdown was inspected and is dark (near-black page, dark panel with light text).
  - Screenshots saved (not committed): `workdocs/ai/specs/features/layout-and-positioning/evidence/after-<story-id>-<light|dark>-<1280|375>.png`
    (36 files, one per default story x scheme x width). The static server was stopped by its PID.
- **Kit findings worth a ticket:** none new; `DecafIcon` already renders `aria-hidden` when
  unlabelled, so tab icons needed no wrapper.
- **Flagged decisions:** see the `DECISION FLAGGED FOR REVIEW` entries above.

### Documented symbols (JSDoc/TSDoc added or updated)

`IDropdownTheme`, `dropdownTheme`, `IDropdownItemTheme`, `dropdownItemTheme`,
`DecafDropdownProps`, `DecafDropdown`, `DecafDropdownItemProps`, `DecafDropdownItem`,
`TabPosition`, `TabMode`, `ITabItem`, `ITabPanelContext`, `ITabTheme`, `tabTheme`,
`DecafTabProps`, `DecafTab`, `ITooltipTheme`, `tooltipTheme`, `DecafTooltipProps`,
`DecafTooltip`, `IRgxAccessContext`, `AccessRule`, `AccessRules`, `DEFAULT_ACCESS_RULE`,
`RgxAccessRulesContext`, `RgxAccessRulesProviderProps`, `RgxAccessRulesProvider`,
`useRgxAccessRules`, `DecafVisibleWhenProps`, `DecafVisibleWhen`, plus module/function docs
updated on `src/lib/components/index.ts`, `src/lib/directives/index.ts`,
`src/lib/hooks/index.ts`, `src/lib/components/register-defaults.ts` and
`src/lib/components/table/RgxTable.tsx`.

### Files created/changed/deleted (S4 to S6)

- Created: `src/lib/components/dropdown/{theme.ts,DecafDropdown.tsx,README.md,DecafDropdown.stories.tsx}`,
  `src/lib/components/dropdown/item/{theme.ts,DecafDropdownItem.tsx,README.md,DecafDropdownItem.stories.tsx}`,
  `src/lib/components/tab/{theme.ts,DecafTab.tsx,README.md,DecafTab.stories.tsx}`,
  `src/lib/directives/tooltip/{config.ts,tooltip.css,DecafTooltip.tsx,README.md,DecafTooltip.stories.tsx}`,
  `src/lib/directives/visible-when/{config.ts,DecafVisibleWhen.tsx,README.md,DecafVisibleWhen.stories.tsx}`,
  `tests/unit/components/{dropdown.spec.tsx,dropdown-item.spec.tsx,tab.spec.tsx,tooltip.spec.tsx,visible-when.spec.tsx,layout-contract.spec.tsx,layout-theme-parity.spec.ts}`.
- Changed: `src/lib/components/index.ts`, `src/lib/directives/index.ts`, `src/lib/hooks/index.ts`,
  `src/lib/components/register-defaults.ts`, `src/lib/components/table/RgxTable.tsx`,
  `demo/main.tsx`, `src/assets/core.css` (generated refresh, flagged), `tests/unit/surface.spec.ts`,
  `tests/unit/rendering.spec.tsx`, `tests/unit/components-behavior.spec.tsx`,
  `workdocs/ai/specs/features/layout-and-positioning/REPORT.md`.
- Deleted: `src/lib/components/layout/RgxLayout.tsx`,
  `src/lib/components/layout/layout.component.css`, `src/lib/directives/RgxTooltip.tsx`.

## Fix round 1 - R1 (DecafVisibleWhen async rule re-invocation and unhandled rejection)

Fix commit: `a9a30ea` - `DECAF-895: fix(visible-when): evaluate access rules once per dependency state`.
This report update is the following docs commit.

### What changed

- `src/lib/directives/visible-when/DecafVisibleWhen.tsx`: the rule evaluation moved into a
  `useMemo` keyed on `[rules, ruleName, requires, operation, data]`, so the rule runs exactly
  once per dependency identity (including across unrelated re-renders and the re-render caused
  by an async resolution). The created Promise receives an immediate no-op rejection handler at
  creation (`void promise.then(() => undefined, () => undefined)`), so no Promise is ever left
  unobserved even if the effect never attaches or the component unmounts; the effect then
  subscribes with an `active` flag, stores the settled value keyed to its deps, and discards
  stale resolutions on dependency change or unmount. Synchronous rules still decide during
  render (SSR without effects), and the missing-rule warning still runs once per state in the
  effect.
- `tests/unit/components/visible-when.spec.tsx`: the async resolution test now asserts one
  rule call per resolution; the new spec "evaluates the rule once per input state and handles a
  rejected async rule" proves the rule is called once on mount, once more only on input change,
  that an unrelated re-render reuses the cached evaluation, that a rejected rule renders the
  `else` branch, and that no `unhandledRejection` event fires.

### Probe rerun at the new head (verbatim output)

Same probe command as `evidence/review-head-proofs.md`, after `npm run build:prod` (16.6 s, exit
0; generated `src/assets/core.css` unchanged):

```
calls 1 text "Denied" unhandled []
```

Resolving variant:

```
calls after resolve 1 text "Allowed" unhandled []
```

### Affected gates (verbatim results)

- `npm run lint` -> exit 0, no findings.
- `npx tsc --noEmit -p tsconfig.json` -> exit 0, no diagnostics.
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/visible-when.spec.tsx`
  -> `PASS tests/unit/components/visible-when.spec.tsx` / `Test Suites: 1 passed, 1 total` /
  `Tests: 14 passed, 14 total`.
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/layout-contract.spec.tsx`
  -> `PASS tests/unit/components/layout-contract.spec.tsx` / `Test Suites: 1 passed, 1 total` /
  `Tests: 8 passed, 8 total`.
- `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/layout.spec.tsx`
  -> `PASS tests/unit/components/layout.spec.tsx` / `Test Suites: 1 passed, 1 total` /
  `Tests: 30 passed, 30 total`.
- Legacy - `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/surface.spec.ts
  tests/unit/rendering.spec.tsx tests/unit/components.spec.tsx
  tests/unit/components-behavior.spec.tsx tests/unit/components/theme-contract.spec.tsx
  tests/unit/engine/core/exports.spec.ts tests/unit/styling/styles-bundle.spec.ts`
  -> `Test Suites: 7 passed, 7 total` / `Tests: 62 passed, 62 total`.
- `npm run build:prod` -> exit 0 (16.6 s).

### Files changed in the fix

- `src/lib/directives/visible-when/DecafVisibleWhen.tsx` (documented symbol updated:
  `DecafVisibleWhen`, plus the new internal `evaluateRule`, `IEvaluation`, `ISettledDecision`).
- `tests/unit/components/visible-when.spec.tsx` (new spec + call-count assertions).
- `workdocs/ai/specs/features/layout-and-positioning/REPORT.md` (this section).
