# Layout and positioning

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)
**Break the plan:** round 1 - critical: 0 - the break pass found no critical gap; it added the legacy visibility/`includeHidden` columns, the `wrapItems` stopgap and the observable/tooltip host-naming exclusions to the criteria and doors.

Row R08 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `dade7939` (`DECAF-26_newForAngular`; moved from `b618a724`;
the R08 reference paths are unchanged between the two commits - `evidence/reference-delta.md`).

## Problem

An application that uses `@decaf-ts/for-react` has no layout and positioning components that follow the current
for-angular contract: there is no `DecafLayout`, `DecafGrid`, `DecafFlex`, `DecafCol`, `DecafDropdown`,
`DecafDropdownItem`, `DecafTab`, `DecafTooltip` or `DecafVisibleWhen`, and no `useRgxGrid` or `useRgxOverlayPanel`
hook. The legacy `RgxLayout` (`src/lib/components/layout/RgxLayout.tsx`) with its `layout.component.css` sheet is a
div/grid markup port of an older for-angular with no `theme.ts`, README, story, component spec or
`ngx-decaf-*`-pattern contract, and it accepts neither the for-angular `@uilayout` props (`flexMode`,
`maxColsLength`, `wrapItems`, `match`, `breakpoints`) nor the engine node path. The legacy `RgxTooltip` is an
always-rendered inline span whose `ITooltipConfig` in `src/lib/engine/interfaces.ts` accepts `left`/`right` and lacks
`color` and `announce`. The layout class vocabulary (`dcf-grid*`, `dcf-width-*@bp`, `dcf-flex-*`, `dcf-hidden`,
`dcf-first-column`, `dcf-grid-margin`) has no definition in any for-react stylesheet - R05 copied only tokens,
breakpoints, variables and the Ionic overrides, and the R07 review recorded the missing `dcf-flex*` utilities - and
the tooltip surface classes and arrows have no definition either. The shared type vocabulary lacks `TooltipColor` and
`LayoutGridGap`.

The people who pay are application authors and the later component rows R09, R10, R11, R13, R14 and R15: R13
renders the CRUD form through the layout, R14 uses the tooltip in table cells, R09 builds overlays over the shared
overlay-panel helper, and R15 consumes the layout/grid primitives inside pages. The evidence is the for-angular
sources at `dade7939` (`src/lib/components/{layout,dropdown,tab}/`, `src/lib/directives/{grid,overlay-panel,tooltip,visible-when}/`,
`src/assets/theme/utils/*.scss`, `src/lib/shared/{types,interfaces}.ts`) and the legacy for-react files above.

When this ships, an application renders the nine components with the for-angular input names, byte-identical theme
class maps, `theme` overrides, translated titles, keyboard and ARIA contracts and top-layer positioning; the
`useRgxGrid` and `useRgxOverlayPanel` hooks drive the grid row classes and top-layer placement; `DecafLayout` handles
both the new engine node path and legacy `childrenDefinitions`/`formProvider` until R13; the legacy layout and
tooltip markup is gone with their callers moved; and the ported utility sheets ship in `lib/styles.css`.

## Must never

| Must never | Mechanism | Criterion |
| --- | --- | --- |
| The tooltip writes HTML from its text | plain-text React child in the bubble; tag stripping before render | 38, 39 |
| A ported stylesheet declares a `:root` palette after the consumer's own palette | literal breakpoint and spacing values; no `:root` block in the ported sheets | 20, 48 |
| A server render reads `window` or `document` | effects and guarded reads only in hooks and components; `renderToStaticMarkup` check without `window` | 49 |
| A removed legacy component stays exported or aliased | the three file deletions plus barrel/surface updates, no alias (W6) | 47, 49 |
| A layout render mutates its caller definitions | pure row builder; deep-frozen `childrenDefinitions` spec case | 17 |

## External behavior

None - the components call no third-party service; the only browser APIs are the History API through
`RgxRouterService`, the native Popover API (`showPopover`/`hidePopover`) guarded by feature detection, and the
platform `MutationObserver`/`ResizeObserver`/`requestAnimationFrame` that degrade to no-ops when absent.

States: the dropdown panel is closed (renders nothing) or open (rendered in the top layer, focus inside the menu);
the tooltip bubble is hidden at rest or shown on hover/keyboard focus and dismissed until leave; the visible-when
wrapper is allowed, denied, or pending an async rule.

## Shape

This reuses the R06/R07 component pattern and helpers (`mergeTheme`/`ThemeOverride`, `expectThemeOverrideRendered`),
`useRgxBase`/`useTranslate`, the R01 render tree (`useRenderTree`, `RgxNodeView`, `RgxComponentRegistry`), the legacy
`renderFieldDefinition` path, the sanitizing helper `truncate` and `getLogger`; it duplicates none of them. The rules
that change an outcome (row and width resolution, visibility filtering, grid row classification, overlay placement,
menu keyboard navigation, tooltip reveal/name rules and access-rule evaluation) run in plain functions and
components reachable by Jest without a browser; every class map lives in a type-only theme/config module.

1. a consumer, story or engine node renders one of the nine R08 components (door 2) with props, `theme` and
   `children`; each component reads `mergeTheme` (exists) for its resolved theme and `useTranslate` (exists) for
   visible strings
2. `DecafLayout` (door 2) resolves rows and widths with `layout.helpers` (door 3) from `node.children` on the
   engine path (exists, `RgxNodeView`) or from legacy `childrenDefinitions` (exists, `renderFieldDefinition`), then
   renders `DecafGrid` (door 2) and `DecafCol` (door 2) per row
3. `DecafGrid`, `DecafFlex` and `DecafCol` (door 2) compose their class lists from their themes; the ported utility
   sheets (door 4) give the classes meaning in the browser
4. `useRgxGrid` (door 2) classifies host children through `getRows` (door 2) and toggles `dcf-grid-margin` and
   `dcf-first-column`; `useRgxOverlayPanel` (door 2) calls `openOverlayPanel` (door 2) to lift a panel into the
   top layer
5. `DecafDropdown` (door 2) positions its panel through `useRgxOverlayPanel` (door 2), closes outside and on
   Escape/Tab, and `DecafDropdownItem` (door 2) emits `onClick` or navigates through `useRgxBase().router` (exists)
6. `DecafTab` (door 2) renders the ARIA tablist/tab/panel contract over `tabTheme` (door 2) and `DecafIcon` (door 2)
7. `DecafTooltip` (door 2, door 6) renders its bubble inside the host through `openOverlayPanel` (door 2) using
   `tooltipTheme` (door 6) and `tooltip.css` (door 4); `DecafVisibleWhen` (door 2) evaluates named rules from
   `RgxAccessRulesProvider` (door 7) and renders children or `else`
8. out: stories import the ported sheets and `scripts/bundle-styles.mjs` (exists) bundles them into `lib/styles.css`;
   `registerDefaultComponents` (exists) registers the five tags and the barrels (exists) export the new surface; the
   legacy `RgxLayout`, `RgxTooltip` and `layout.component.css` leave with their callers moved (door 6)

```mermaid
flowchart TD
    A["consumer, story or engine node"] -->|1| B["DecafLayout, DecafGrid, DecafFlex, DecafCol, DecafDropdown, DecafDropdownItem, DecafTab, DecafTooltip, DecafVisibleWhen (door 2)"]
    B -->|1| C["mergeTheme, useTranslate and useRgxBase (exists)"]
    B -->|2| D["layout.helpers (door 3)"]
    D -->|2| E["DecafGrid and DecafCol (door 2)"]
    B -->|2| F["RgxNodeView and renderFieldDefinition (exists)"]
    G["DecafGrid, DecafFlex and DecafCol (door 2)"] -->|3| H["ported utility sheets (door 4)"]
    I["useRgxGrid (door 2)"] -->|4| J["getRows (door 2)"]
    K["useRgxOverlayPanel (door 2)"] -->|4| L["openOverlayPanel (door 2)"]
    M["DecafDropdown (door 2)"] -->|5| K
    M -->|5| N["RgxRouterService through useRgxBase (exists)"]
    O["DecafTab (door 2)"] -->|6| P["tabTheme (door 2) and DecafIcon (door 2)"]
    Q["DecafTooltip (door 2)"] -->|7| K
    Q -->|7| R["tooltipTheme (door 6) and tooltip.css (door 4)"]
    S["DecafVisibleWhen (door 2)"] -->|7| T["RgxAccessRulesProvider (door 7)"]
    H -->|8| U["scripts/bundle-styles.mjs (exists)"]
    V["legacy RgxLayout, RgxTooltip and layout.component.css (door 6)"] -->|8| W["RgxTable, demo/main.tsx and barrels (exists)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | `RgxLayout` meant the legacy `LayoutRow[]`/`childrenDefinitions` div-grid component; `DecafLayout` now means the for-angular `ngx-decaf-layout` with `rows`/`cols`/`gap`/`grid`/`flexMode`/`maxColsLength`/`wrapItems`/`borders`/`match`/`breakpoint` and the row/width contract, keeping legacy `childrenDefinitions`/`formProvider` until R13; `RgxTooltip` meant a static inline span with `resolveTooltip`; `DecafTooltip` now means the hover/focus top-layer bubble with for-angular `ITooltipConfig` (`position` `top`/`bottom`/`over`, `color`, `announce`); callers `RgxTable` renders `DecafTooltip` |
| shared types | `src/lib/shared/types.ts` gains `TooltipColor` and `LayoutGridGap` (door 1); `ITooltipConfig` in `src/lib/engine/interfaces.ts` takes the for-angular shape (door 1) |
| stored data | nothing to migrate - no persisted schema, storage key or repository record changes; the ported sheets are static CSS |
| readers | `src/lib/components/index.ts`, `src/lib/directives/index.ts`, `src/lib/hooks/index.ts`, `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/components-behavior.spec.tsx`, `demo/main.tsx` and `src/lib/components/table/RgxTable.tsx` read the removed or added symbols |
| shared code | `RgxLayout.tsx`, `RgxTooltip.tsx` (with `resolveTooltip`/`ResolvedTooltip`/`RgxTooltipOptions`/`RgxTooltipProps`) and `layout.component.css` removed; callers (`grep -rn "RgxLayout\|RgxTooltip\|resolveTooltip\|layout.component.css" src tests demo`): `src/lib/components/layout/RgxLayout.tsx`, `src/lib/directives/RgxTooltip.tsx`, `src/lib/components/table/RgxTable.tsx:9,205`, `src/lib/components/index.ts:33`, `src/lib/directives/index.ts:6`, `src/lib/components/register-defaults.ts:22,70`, `demo/main.tsx:11`, `tests/unit/surface.spec.ts:45,95`, `tests/unit/components-behavior.spec.tsx:6,9,88-100,232-341` - each updated in criteria 47 and 48 |

Data: none - the components render props, CSS is static and no stored entity, schema or browser key is written.

## Surface

None - the components and hooks are package exports; their prop contracts are the `Landing` doors and the
`Criteria` sections.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Shared vocabulary and tooltip config | `src/lib/shared/types.ts` adds `export type TooltipColor = Extract<ElementColor, 'primary' \| 'success' \| 'error' \| 'warning' \| 'info' \| 'light' \| 'dark'>` and `export type LayoutGridGap = (typeof LayoutGridGaps)[keyof typeof LayoutGridGaps]` (importing `LayoutGridGaps` from `@decaf-ts/ui-decorators`); `src/lib/engine/interfaces.ts` replaces `ITooltipConfig` with `text: string; truncate?: boolean; limit?: number; trail?: string; position?: 'top' \| 'bottom' \| 'over'; color?: TooltipColor; announce?: boolean`; `src/lib/public-apis.ts` keeps re-exporting the shared types and engine interfaces | Declaring the two types inside the component folders (duplicates the for-angular shared vocabulary, R14 imports `TooltipColor` from a directive folder) or keeping the old `left`/`right` position union beside the for-angular one (C6 requires the for-angular input unions and defaults) |
| 2. Component and hook folder, registration and export shape | `src/lib/components/layout/` holds `DecafLayout.tsx`, `theme.ts`, `layout.helpers.ts`, `layout.css`, `width.css`, `visibility.css`, `README.md`, `DecafLayout.stories.tsx`; `layout/grid/` holds `DecafGrid.tsx`, `theme.ts`, `grid.css`, `README.md`, `DecafGrid.stories.tsx`; `layout/flex/` holds `DecafFlex.tsx`, `theme.ts`, `flex.css`, `README.md`, `DecafFlex.stories.tsx`; `layout/col/` holds `DecafCol.tsx`, `theme.ts`, `README.md`, `DecafCol.stories.tsx`; `src/lib/components/dropdown/` holds `DecafDropdown.tsx`, `theme.ts`, `README.md`, `DecafDropdown.stories.tsx` and `item/` holds `DecafDropdownItem.tsx`, `theme.ts`, `README.md`, `DecafDropdownItem.stories.tsx`; `src/lib/components/tab/` holds `DecafTab.tsx`, `theme.ts`, `README.md`, `DecafTab.stories.tsx`; `src/lib/directives/tooltip/` holds `DecafTooltip.tsx`, `config.ts`, `tooltip.css`, `README.md`, `DecafTooltip.stories.tsx`; `src/lib/directives/visible-when/` holds `DecafVisibleWhen.tsx`, `config.ts`, `README.md`, `DecafVisibleWhen.stories.tsx`; `src/lib/directives/grid/` holds `constants.ts`, `helpers.ts`, `interfaces.ts`; `src/lib/directives/overlay-panel/` holds `overlay-panel.helpers.ts`; `src/lib/hooks/` adds `useRgxGrid.ts` and `useRgxOverlayPanel.ts`; specs live at `tests/unit/components/{layout,grid,flex,col,dropdown,dropdown-item,tab,tooltip,visible-when}.spec.tsx`, `tests/unit/components/layout-helpers.spec.ts`, `tests/unit/hooks/{use-rgx-grid,use-rgx-overlay-panel}.spec.tsx`; `registerDefaultComponents` registers `ngx-decaf-layout`, `ngx-decaf-grid`, `ngx-decaf-flex`, `ngx-decaf-col`, `ngx-decaf-tab`; dropdown, dropdown item, tooltip and visible-when stay unregistered; `theme.ts`/`config.ts` modules export `I<Name>Theme`/`<name>Theme` with only `import type`; every component is a function component (no `forwardRef`), keeps the for-angular props with `theme?: ThemeOverride<T>`, `className`, `locale`, `uid` and the React 19 `ref` prop attached to its root, and maps outputs to `on` callbacks (`closeEvent` -> `onClose`, `clickEvent` -> `onClick`, `tabChangeEvent` -> `onTabChange`, model `activeIndex` -> `activeIndex` + `onActiveIndexChange`) | Angular-shaped class components with `forwardRef` (breaks C9/E7/E8); naming them `Rgx*` or `Dcf*` (AD-015: `Decaf<Name>`); registering dropdown/item/tooltip/visible-when as tags (for-angular does not `@Dynamic()` them); exporting separate hooks for the tooltip/visible-when beside the components (doubles the surface for no caller) |
| 3. Layout contract and legacy compatibility | `DecafLayout` props: `theme`, `gap='collapse'`, `grid=true`, `flexMode=false`, `maxColsLength=6`, `wrapItems=false`, `rows=1`, `cols=1`, `borders=false`, `match=false`, `breakpoint='medium'`, `className=''`, `enableDarkMode=true`, `locale`, `uid`, `operation`, `includeHidden=false`, `parentForm`, `childrenDefinitions`, `formProvider`, `cardBody='default'`, `cardType='clear'`, `ref`, `children`, `node`. New path: rows from `node.children` (already engine-filtered) rendered with `<RgxNodeView node={child}/>`; legacy path: `childrenDefinitions` filtered with `resolveDefinitionVisibility`, rendered with `getRgxRenderingEngine().renderFieldDefinition`, `ngx-decaf-crud-form` entries wrapped in `DecafCard` (`size={cardBody}`, `boxShadow={cardType === 'shadow' ? 'default' : 'none'}`), `formProvider` and `operation` accepted; raw React `children` are not distributed into rows. Row builder ported from for-angular `buildRows` (`rows` number/array, `UIKeys.LAST` placement, flex single-row growth, grid clamping, declared-count denominator, flex row-weight sum, `maxColsLength` cap, raw width fractions); `wrapItems` wraps cell content in an element carrying `dcf-list-item` until R14 replaces the list item | Distributing raw `ReactNode` children across rows by `cols` (invents a second row contract that collides with `RgxNodeView`'s children and has no for-angular counterpart) or a public `useRgxLayoutRows` hook (new API no row asks for, R02-owned hook prefix) or keeping the legacy `LayoutRow[]` embedded-cols rows array (its only users were the barrel, registration and the deleted legacy spec; no caller in `src`, `demo` or the engine) |
| 4. Ported layout and tooltip utility stylesheets | `src/lib/components/layout/width.css` ports `src/assets/theme/utils/width.scss` (`dcf-child-width*`, `.dcf-width-*@s/@m/@l/@xl`); `grid.css` ports `grid.scss` (`.dcf-grid`, gutters, `dcf-grid-small/medium/large/collapse`, `dcf-grid-divider`, `dcf-grid-margin`, `dcf-first-column`); `flex.css` ports `flex.scss` (`.dcf-flex*`); `visibility.css` ports `visibility.scss` (`.dcf-hidden`, `.dcf-invisible`, `@s/@m/@l/@xl/@2xl` hidden/visible); `layout.css` ports `layout.component.scss` adapted to React column divs (`.dcf-grid-bordered` frames column content, `.dcf-grid-title` resets the direct title heading, `.dcf-grid-match` stretches rendered content); `src/lib/directives/tooltip/tooltip.css` ports `tooltip.scss`; all use literal breakpoint widths (`480px`, `640px`, `992px`, `1024px`, `1200px`, `1536px`) and literal spacing (`0.75rem`, `1.5rem`, `2rem`) from `breakpoints.scss`/`variables.scss`, declare no `:root` palette and are imported by their stories; `scripts/bundle-styles.mjs` keeps walking `src/lib/**/*.css` into `lib/styles.css` | Compiling the for-angular SCSS through R05's `scripts/build-lib-css.mjs`/`src/tailwind.lib.css` (edits R05-owned scripts and drift-checked generated `src/assets/core.css` for a later row's need) or expressing the classes as Tailwind utilities (breaks C2 byte-for-byte class strings and the responsive `@s/@m/@l/@xl` fractions) |
| 5. Tooltip component contract | `DecafTooltip` (`props`: `options: string \| ITooltipConfig` default `{ text: '' }`, `className?`, `locale?`, `theme?: ThemeOverride<ITooltipTheme>`, `children?`, `ref?`) clones its single child element as host, or renders a `<span>` host carrying the visible text when no child; string input defaults `position: 'bottom'`, object input defaults `'top'`, `over` maps to `top`; defaults `truncate: false`, `limit: 30`, `trail: '...'`, `color: 'dark'`, `announce: true`; text is tag-stripped and trimmed; bubble only when length > `limit` (`0` always for non-empty); `truncate: true` replaces the host's visible content with the cut text + trail; bubble is a plain-text `aria-hidden="true"` span inside the host with `dcf-tooltip dcf-tooltip-<side>`, `tooltipTheme.base`, `tooltipTheme.color[color]` and `dcf-tooltip-<n>` id, positioned by `openOverlayPanel(bubble, host, { align:'center', placement, matchWidth:false, gap:0, inheritColor:false, constrain:false, onPlace })`; host semantics/names ported from the for-angular directive (`role="img"`+`aria-label` on plain nameless hosts, `aria-label` on nameless native controls/`ion-*`, `role="group"` on `ngx-decaf-button`/wrappers around unnamed controls, `aria-describedby` preserved and restored, `announce: false` writes nothing); cleanup removes only written values | Keeping the legacy static inline `RgxTooltip` markup (fails C8/E8 and the hover/focus/Escape contract), or returning host props from a `useRgxTooltip` hook only (no component/story and a `RgxTable` rewrite) |
| 6. Legacy removal and caller migration | Delete `src/lib/components/layout/RgxLayout.tsx`, `src/lib/components/layout/layout.component.css` and `src/lib/directives/RgxTooltip.tsx`; no alias; `RgxTable` imports and renders `DecafTooltip` with its existing `options`; `demo/main.tsx` drops the deleted stylesheet import; barrels, `register-defaults.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx` and the legacy `components-behavior.spec.tsx` blocks move to the new names | Keeping `RgxLayout`/`RgxTooltip` as wrappers or aliases (W6 forbids aliases and the roadmap row removes the old markup) |
| 7. Access rules and visible-when contract | `src/lib/directives/visible-when/config.ts` exports `IRgxAccessContext<R> { requires: R \| undefined; operation?: string; route?: unknown; data?: unknown }`, `AccessRule<R> = (ctx) => boolean \| Promise<boolean>`, `AccessRules = Record<string, AccessRule>`, `DEFAULT_ACCESS_RULE = 'default'`, the React rules context and `RgxAccessRulesProvider` (props `rules`, `children`) merging parent rules by name with the nearest level winning per key; `useRgxAccessRules()` returns the merged rules or `undefined` without a provider; `DecafVisibleWhen` props `requires?`, `operation?`, `rule?` (default `DEFAULT_ACCESS_RULE`), `data?`, `else?`, `children?`; no provider renders children; unknown rule name logs a warning through `getLogger` and hides; rule context `{ requires, operation, route: undefined, data }`; boolean result allows only `=== true`; `Promise` result renders neither children nor `else` until it resolves; children are never mounted while denied; input or rules changes re-evaluate and stale Promises are discarded | Porting RxJS `Observable` rules (for-react has no `rxjs` dependency) or wiring the Angular `ActivatedRoute` fallback now (R15 owns route integration; `route` stays in the context for R15 to supply; `requires` and `operation` are explicit inputs in this row) |

- Nothing else in this change is hard to reverse (the components, hooks, sheets and specs are plain source; theme
  constants are data; the CSS is static).

## Criteria

### S1: shared vocabulary, width helpers and the grid, flex and col primitives (P1)

The shared types and width resolvers exist, and the three layout primitives render their for-angular class
contracts with the ported utility sheets.

**Acceptance Criteria**

1. The `src/lib/shared/types.ts` module SHALL export `TooltipColor` (extract of `ElementColor`: `primary`,
   `success`, `error`, `warning`, `info`, `light`, `dark`) and `LayoutGridGap` (`LayoutGridGaps` values `small`,
   `medium`, `large`, `collapse`, `''`), `src/lib/public-apis.ts` SHALL keep re-exporting the module, and
   `ITooltipConfig` in `src/lib/engine/interfaces.ts` SHALL declare `text: string`, optional `truncate`, `limit`,
   `trail`, `position?: 'top' | 'bottom' | 'over'`, `color?: TooltipColor` and `announce?: boolean`.
2. `src/lib/components/layout/layout.helpers.ts` SHALL export `resolveGridWidth(col, colsLength)` and
   `resolveFlexWidth(col, colsLength, rowPosition, maxColsLength)` ported from for-angular `layout.helpers.ts`:
   `half` maps to `1-2`, `full` maps to `1-1` and other strings pass through; numbers emit the raw
   `${col}-${colsLength}` fraction and collapse to `1-1` at or above the declared count; `undefined` and `0`
   return `1-1`; a flex numeric column uses the row weight denominator while it fits `maxColsLength` and
   `${rowPosition + 1}-${col}` beyond it; only the numeric `2-4` and `3-6` fractions normalize to `1-2` in flex
   mode.
3. `src/lib/components/layout/grid/` SHALL contain `DecafGrid.tsx`, `theme.ts` (exporting `IGridTheme` and
   `gridTheme` with `base: 'dcf-grid'`), `README.md` and `DecafGrid.stories.tsx`, the spec SHALL live at
   `tests/unit/components/grid.spec.tsx`, and `theme.ts` SHALL contain only `import type` imports.
4. `DecafGrid` SHALL accept `theme`, `gap='small'`, `match=false`, `divider=false`, `bordered=false`, `childWidth`,
   `className=''`, `locale`, `uid`, `ref` and `children`, and SHALL render one root element whose class list equals
   `dcf-grid` plus `dcf-grid-${gap}` when `gap` is truthy, `dcf-grid-match` when `match` is true,
   `dcf-grid-divider` when `divider` is true, `dcf-grid-bordered` when `bordered` is true,
   `dcf-child-width-${childWidth}` when `childWidth` is set and `className`; WHEN `gap` is `''` THEN no
   `dcf-grid-` gap modifier SHALL render; the `ref` prop SHALL attach to the root element.
5. `src/lib/components/layout/flex/` SHALL contain `DecafFlex.tsx`, `theme.ts` (exporting `IFlexTheme` and
   `flexTheme` with `base: 'dcf-flex'`), `README.md` and `DecafFlex.stories.tsx`, with the spec at
   `tests/unit/components/flex.spec.tsx` and a type-only `theme.ts`; `DecafFlex` SHALL accept `theme`,
   `justify`, `align`, `direction`, `wrap`, `gap=''`, `className=''`, `locale`, `uid`, `ref` and `children`, and
   SHALL emit `dcf-flex` followed by `dcf-flex-${justify}`, `dcf-flex-${align}`, `dcf-flex-${direction}` and
   `dcf-flex-${wrap}` for each set input, `dcf-grid-${gap}` when `gap` is set, and `className`; its default
   class list SHALL be exactly `dcf-flex`.
6. `src/lib/components/layout/col/` SHALL contain `DecafCol.tsx`, `theme.ts` (exporting `ColBreakPointSuffix`
   with `small:'s'`, `medium:'m'`, `large:'l'`, `xlarge:'xl'`, `IColTheme` and `colTheme` with `base: ''`),
   `README.md` and `DecafCol.stories.tsx`, with the spec at `tests/unit/components/col.spec.tsx` and a type-only
   `theme.ts`; `DecafCol` SHALL accept `theme`, `width=''`, `breakpoint='medium'`, `hidden=false`, `first=false`,
   `className=''`, `locale`, `uid`, `ref` and `children`, and SHALL emit `dcf-width-${width}@${suffix}` only when
   the resolved width is non-empty (`half` maps to `1-2`, `full` maps to `1-1`, other strings pass through; the
   suffix comes from `ColBreakPointSuffix` for a lowercased known breakpoint and the raw breakpoint otherwise),
   `dcf-first-column` when `first` is true, `dcf-hidden` when `hidden` is true and `className`.
7. The grid, flex and col specs SHALL walk every theme slot and union key through the DOM reading the classes from
   the theme constants and SHALL prove the `theme` override reaches every leaf through
   `expectThemeOverrideRendered`.
8. `src/lib/components/layout/width.css`, `grid.css`, `flex.css` and `visibility.css` SHALL port the for-angular
   `src/assets/theme/utils/{width,grid,flex,visibility}.scss` at `dade7939` using literal breakpoint media queries
   (`480px`, `640px`, `992px`, `1024px`, `1200px`, `1536px`) and literal spacing (`0.75rem`, `1.5rem`, `2rem`), and
   SHALL NOT declare a `:root` palette; `.dcf-hidden` SHALL set `display: none !important`; every fraction up to 6
   columns emitted by the resolvers SHALL have a rule in each breakpoint block; the grid, flex and col stories
   SHALL import the sheets they render.
9. `tests/unit/components/layout-helpers.spec.ts` SHALL prove the resolver contract table (grid `1-3`, `2-4`,
   `2-6`, `3-6`, `4-6`, `1-1`, `1-1`, `1-1`, `2-5`, `1-9`, `2-7`; grid strings `1-2`, `1-1`, `3-6`, `2-4`, `auto`,
   `expand`, `abc`; defaults `1-1`; flex `1-2`, `2-3`, `1-2`, `1-2`, `2-6`, `1-1`, `2-2`) and SHALL read
   `src/lib/components/layout/width.css` to prove every fraction up to 6 columns has a class in every breakpoint
   block with the expected percentage.

### S2: `DecafLayout` over the engine node and legacy definition paths (P1)

The layout exists with the for-angular rows/cols contract, legacy compatibility until R13 and its translated
titles and visibility handling.

**Acceptance Criteria**

10. `src/lib/components/layout/` SHALL contain `DecafLayout.tsx`, `theme.ts` (exporting `ILayoutTheme` with `row`,
    `title` and `flexMode` and `layoutTheme` with `row: 'dcf-layout-row'`, `title: 'dcf-grid-title'` and
    `flexMode: 'dcf-flex-mode'`), `layout.helpers.ts`, `layout.css`, `README.md` and `DecafLayout.stories.tsx`,
    the spec SHALL live at `tests/unit/components/layout.spec.tsx`, and `theme.ts` SHALL contain only
    `import type` imports.
11. `DecafLayout` SHALL accept `theme`, `gap='collapse'`, `grid=true`, `flexMode=false`, `maxColsLength=6`,
    `wrapItems=false`, `rows=1`, `cols=1`, `borders=false`, `match=false`, `breakpoint='medium'`, `className=''`,
    `enableDarkMode=true`, `locale`, `uid`, `operation`, `includeHidden=false`, `parentForm`,
    `childrenDefinitions`, `formProvider`, `cardBody='default'`, `cardType='clear'`, `ref`, `children` and the
    engine `node` handle; its root SHALL be a `section` carrying `dcf-palette-dark` when the active scheme is dark
    and `enableDarkMode` is true.
12. WHEN `DecafLayout` computes rows THEN `rows` SHALL normalize as: a number yields that many `{ title: '' }`
    definitions, an array maps each string entry to `{ title: entry }` and keeps each object entry, and any other
    value yields one `{ title: '' }`; each child's row SHALL be `Number(props.row ?? 1)` when finite and positive
    and 1 otherwise, except a child with `props.order === UIKeys.LAST` and no `props.row` which SHALL land on the
    last effective row; WHEN `flexMode` is true with exactly one declared row THEN children rows above it SHALL
    extend the row list (a `LAST` child without a row joins the final row and never grows the layout); WHEN
    `flexMode` is false THEN a child row above the declared count SHALL clamp into the last declared row; a child
    without `props.col` SHALL use the declared column count (boolean yields 1, number yields `max(1, n)`, array
    yields its length or 1).
13. WHEN `DecafLayout` resolves a row's widths THEN the denominator SHALL start at
    `Math.min(row child count, maxColsLength)` and, when it differs from the declared column count, SHALL become
    the declared count for grid mode and, in flex mode, the row weight sum (a numeric column contributes itself; a
    non-numeric column contributes 1 on a multi-row layout, `full` contributes 0 and any other string is summed
    with JavaScript `+` on a single-row layout); each cell width SHALL be `resolveFlexWidth(col, denominator,
    rowIndex, maxColsLength)` in flex mode and `resolveGridWidth(col, denominator)` in grid mode; rows without
    cells SHALL be omitted.
14. WHEN a row renders THEN it SHALL render through `DecafGrid` when `grid` is true, receiving `gap`, `match`,
    `bordered={borders}` and `className` equal to the caller `className` plus `layoutTheme.flexMode` when
    `flexMode` is true, and through a plain `div` carrying `layoutTheme.row` plus `layoutTheme.flexMode` when
    `flexMode` is true otherwise; WHEN the row carries a title THEN a first `DecafCol` with `width='full'`,
    `breakpoint={breakpoint || 'medium'}`, `first` and `className={layoutTheme.title}` SHALL render a translated
    `h3` that follows language changes; each cell SHALL render a `DecafCol` with the resolved width, the
    breakpoint, `first` only on the first cell of a row without a title, and `hidden` for a hidden-included child.
15. WHEN `DecafLayout` receives an engine `node` THEN rows and cells SHALL come from `node.children`, each cell
    SHALL render `<RgxNodeView node={child}/>`, `childrenDefinitions` SHALL be ignored, and a
    `@uilayout('ngx-decaf-layout', colsMode, rows)` model with `@uilayoutprop(col, row)` children rendered through
    `useRenderTree`/`RgxNodeView` SHALL reproduce the for-angular decorator contract: grid (`2, 2`) yields two
    rows with widths `1-2@m`, `1-1@m` and `1-2@m` and `dcf-first-column` on the first cell; flex (`true`) grows the
    rows and weights widths `1-6@m`, `2-6@m` and `1-2@m` for weights 1, 2 and 3; each child node resolves through
    `findComponent` and `findElement`.
16. WHEN `DecafLayout` receives legacy `childrenDefinitions` THEN each definition SHALL render through
    `getRgxRenderingEngine().renderFieldDefinition` with the layout `operation` forwarded, `formProvider` SHALL be
    accepted, entries whose `resolveDefinitionVisibility` has `shouldSkip` true (hidden without `includeHidden` or
    `renderSatisfied === false`) SHALL be omitted from rows so no empty cells remain, entries with
    `shouldRenderHidden` when the layout `includeHidden` or the child's own `includeHidden` is true SHALL render in
    a column carrying `dcf-hidden`, a `visibility.hidden === false` child SHALL render without `dcf-hidden`, a
    `ngx-decaf-crud-form` definition SHALL render inside `DecafCard` with `size={cardBody}` and
    `boxShadow={cardType === 'shadow' ? 'default' : 'none'}`, and a deep-frozen `childrenDefinitions` array SHALL
    pass through unmutated.
17. WHEN `wrapItems` is true THEN each cell content SHALL be wrapped in an element carrying `dcf-list-item`
    without changing rows, columns or widths; `DecafLayout` SHALL render no `ion-*` elements; the `theme` override
    SHALL reach every leaf through `expectThemeOverrideRendered` (row from a plain-row render).
18. `src/lib/components/layout/layout.css` SHALL port `layout.component.scss` adapted to the React column DOM
    (`.dcf-grid-bordered` frames the rendered column content, `.dcf-grid-title` resets the direct title heading,
    `.dcf-grid-match` stretches the rendered content, no rule reaching a nested grid) and `DecafLayout.stories.tsx`
    SHALL import it; `tests/unit/components-behavior.spec.tsx` SHALL drop its legacy `RgxLayout` block
    and `layout.spec.tsx` SHALL cover the legacy compatibility cases (titled rows, definitions grouping, width
    classes, crud-form card wrap).

### S3: `useRgxGrid` and `useRgxOverlayPanel` hooks with their helpers (P1)

The grid row classifier and the top-layer positioning helper exist as hooks with their pure helpers.

**Acceptance Criteria**

19. `src/lib/directives/grid/constants.ts` SHALL export `GRID_CLASS = 'dcf-grid'`,
    `GRID_MARGIN_CLASS = 'dcf-grid-margin'`, `FIRST_COLUMN_CLASS = 'dcf-first-column'` and
    `GRID_SKIP_SELECTORS = ['ngx-decaf-grid']`; `src/lib/directives/grid/interfaces.ts` SHALL export
    `IGridRowItem` (`offsetTop`, `offsetLeft`, `offsetHeight`, `offsetWidth`, `offsetParent`) and `IGridOffset`
    (`top`, `left`, `bottom`); `src/lib/directives/grid/helpers.ts` SHALL export `getRows` ported from for-angular
    (groups visible children into rows by offsets with a 1px tolerance and left-to-right insertion order, sorting
    each row by `offsetLeft`, normalizing offsets through the offsetParent chain when siblings differ, treating a
    child as visible through `checkVisibility` when present else `offsetWidth`/`offsetHeight`/`getClientRects`,
    always returning at least one row).
20. `src/lib/hooks/useRgxGrid.ts` SHALL export `useRgxGrid()` returning a ref callback and SHALL re-export the
    four constants, `getRows` and the two interfaces; WHEN the callback receives a host that does not match any
    `GRID_SKIP_SELECTORS` selector THEN it SHALL add `GRID_CLASS`, observe `childList` mutations (`childList:
    true`, `subtree: false`) and resizes of the host and its direct children, batch reclassification into one
    `requestAnimationFrame`, and per batch toggle `GRID_MARGIN_CLASS` on every child not in the first row and
    `FIRST_COLUMN_CLASS` on the first child of each row (the last child when `document.dir === 'rtl'`); a host
    matching a skip selector SHALL receive no class and no observers; each batch SHALL bail when the host is
    disconnected; missing `MutationObserver` or `ResizeObserver` implementations SHALL be skipped; detach or
    unmount SHALL disconnect the observers and cancel the pending frame; on the server without `window` nothing
    SHALL run during render.
21. `src/lib/directives/overlay-panel/overlay-panel.helpers.ts` SHALL export `OverlayAlign`, `OverlayPanelAlign`,
    `OverlayPlacement`, `IOverlayPanelOptions` and `openOverlayPanel(panel, anchor, options)` ported from
    for-angular: it SHALL return a no-op cleanup when `panel.showPopover` is not a function and touch nothing;
    otherwise it SHALL set `popover="manual"`, fixed positioning with `color: inherit` unless `inheritColor` is
    `false`, optional `min-width` from the anchor width when `matchWidth` is true, a side computed from the panel's
    CSS rect before promotion when `placement` is `'auto'`, an alignment from the nearer edge when `align` is
    `'auto'`, the CSS gap when placement is `'auto'` and the CSS gap is positive else the configured `gap`, flip
    to the other side when the preferred side lacks room and the other has more, clamp horizontally inside the
    viewport, set `max-height` and `overflow-y: auto` when neither side fits unless `constrain` is `false`, call
    `onPlace(side, left, anchorRect)` on every placement, reposition on window resize, on scroll of the window and
    the anchor's composed ancestors (crossing shadow roots while ignoring scrolls inside the panel) and on panel
    resize, and its cleanup SHALL remove listeners and observer, hide the popover, remove `popover` and restore the
    previous `style` attribute.
22. `src/lib/hooks/useRgxOverlayPanel.ts` SHALL export `useRgxOverlayPanel(options)` returning a ref callback with
    `open: boolean`, `anchor: HTMLElement | { current: HTMLElement | null } | null` and optional `align`,
    `placement`, `matchWidth`, `gap`, `inheritColor`, `constrain` and `onPlace`; it SHALL open when `open` is true
    with a resolved anchor and an attached panel, close and clean up when `open` becomes false, the anchor or panel
    changes or the component unmounts, and do nothing on the server.
23. `tests/unit/hooks/use-rgx-grid.spec.tsx` and `tests/unit/hooks/use-rgx-overlay-panel.spec.tsx` SHALL prove the
    grid classifier (grouping, tie-breaks, hidden children skipped, offsetParent normalization, base class on the
    attribute form, row toggling LTR and RTL, skip guard both sides, observer teardown, missing observers, server
    render) and the overlay panel (no Popover API no-op, below-at-left with minimum width, `matchWidth: false`,
    flip above, clamp horizontally, constrain and beyond, `auto` placement/align/gap, inheritColor, `onPlace`,
    reposition on resize, ancestor scroll including a shadow root, panel scroll ignored, cleanup restores the
    style, server render).

### S4: `DecafDropdown` and `DecafDropdownItem` (P1)

The dropdown panel and its item exist with the top-layer panel, outside close, keyboard menu pattern and route
navigation.

**Acceptance Criteria**

24. `src/lib/components/dropdown/` SHALL contain `DecafDropdown.tsx`, `theme.ts` (exporting `IDropdownTheme` and
    `dropdownTheme` with `base: 'absolute z-40 right-0 mt-2 rounded-xl border border-gray-200 bg-white shadow-lg
    overflow-hidden dark:border-gray-700 dark:bg-gray-800'`), `README.md` and `DecafDropdown.stories.tsx`;
    `dropdown/item/` SHALL contain `DecafDropdownItem.tsx`, `theme.ts` (exporting `IDropdownItemTheme` and
    `dropdownItemTheme` with `base: 'block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100
    hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-gray-300'`), `README.md` and
    `DecafDropdownItem.stories.tsx`; specs SHALL live at `tests/unit/components/dropdown.spec.tsx` and
    `tests/unit/components/dropdown-item.spec.tsx`; both themes SHALL have only `import type` imports.
25. `DecafDropdown` SHALL accept `theme`, `className=''`, `baseClassName=''`, `isOpen=false`, `id`, `ariaLabel`,
    `ariaLabelledBy`, `anchor`, `enableDarkMode=true`, `locale`, `uid`, `ref`, `children` and `onClose`; WHEN
    `isOpen` is false THEN it SHALL render nothing; WHEN `isOpen` is true THEN it SHALL render one
    `div[role="menu"][tabindex="-1"]` carrying `id` and `aria-label`/`aria-labelledby` only when given, the class
    list `${baseClassName || dropdownTheme.base} ${className}` trimmed, `dcf-palette-dark` when the active scheme
    is dark and `enableDarkMode` is true, and its children.
26. WHEN the dropdown panel opens THEN it SHALL be positioned through `useRgxOverlayPanel` with `align='auto'`,
    `placement='auto'`, `matchWidth=false` and the default gap against the explicit `anchor`, else the panel's
    previous element sibling, else its parent element; WHEN a document `mousedown` lands outside the panel and
    outside this dropdown's own toggle THEN it SHALL call `onClose` once; the own toggle SHALL be the trigger
    whose `aria-controls` list contains the panel `id` (or the legacy `.dropdown-toggle` closest ancestor) found
    from the element focused when the menu opened, falling back to the previous element sibling; mousedown on
    another dropdown's toggle or outside any toggle SHALL close; the listener SHALL be removed when the panel
    closes or the component unmounts.
27. WHEN the menu opens THEN it SHALL capture the previously focused element and focus the first enabled
    `[role="menuitem"], [role="menuitemradio"]` button (or the panel when none), with roving tabindex (focused
    enabled item `0`, other enabled items and disabled items `-1`); WHILE focus is in the panel, ArrowDown and
    ArrowUp SHALL wrap among the enabled items, Home and End SHALL jump to the ends, each setting roving tabindex
    and moving focus, and unhandled keys SHALL be ignored; Escape SHALL prevent default, call `onClose` and return
    focus to the captured element; Tab SHALL call `onClose` without returning focus; clicking an enabled menu item
    SHALL close and return focus; clicking a disabled item or the panel background SHALL not close.
28. `DecafDropdownItem` SHALL accept `theme`, `route=''`, `disabled=false`, `ariaLabel`, `checked`, `className=''`,
    `baseClassName=''`, `locale`, `uid`, `ref`, `children` and `onClick`, and SHALL render one
    `<button type="button">` with role `menuitem` when `checked` is undefined and `menuitemradio` otherwise,
    `aria-checked` only when `checked` is a boolean, `aria-label` only when given, native `disabled` when disabled,
    `tabindex="-1"` and the class list `${baseClassName || dropdownItemTheme.base} ${className}` trimmed; WHEN
    clicked while disabled THEN it SHALL prevent default and do nothing; WHEN clicked with a non-empty `route`
    THEN it SHALL navigate through `useRgxBase().router.navigate(route)` and emit no `onClick`; otherwise it SHALL
    prevent default and call `onClick` once with the native event.
29. The dropdown and dropdown-item specs SHALL prove the contracts above, every theme slot and both `theme`
    overrides through `expectThemeOverrideRendered`, menu keyboard navigation across both menu roles, focus return
    and outside-click behaviour; the stories SHALL cover open/closed, plain and radio items, a disabled item and
    the dark scheme.

### S5: `DecafTab` (P1)

The accessible tab widget exists with the for-angular theme, ARIA contract, keyboard pattern and both panel modes.

**Acceptance Criteria**

30. `src/lib/components/tab/` SHALL contain `DecafTab.tsx`, `theme.ts`, `README.md` and `DecafTab.stories.tsx`,
    the spec SHALL live at `tests/unit/components/tab.spec.tsx`, and `theme.ts` SHALL copy for-angular
    `tab/theme.ts` byte for byte (types `TabPosition`, `TabMode`, `ITabItem`, `ITabPanelContext`, `ITabTheme` and
    `tabTheme` with the `root`, `tabList`, `tab`, `active`, `inactive` functions, `disabled` and `panel`) with only
    `import type` imports and `as const satisfies ITabTheme`.
31. `DecafTab` SHALL accept `theme`, `className=''`, `uid` (default a stable per-instance prefix derived from
    React `useId`), `items=[]`, `activeIndex=0`, `onActiveIndexChange`, `position='top'`, `mode='default'`,
    `handler`, `onTabChange`, `renderPanel`, `locale` and `children`; its root class SHALL be
    `${tabTheme.root(position)} ${className}`.trim() and it SHALL carry `dcf-palette-dark` when the active scheme
    is dark, following scheme changes.
32. The tablist SHALL carry `role="tablist"`, the `tabTheme.tabList(position, mode)` classes and
    `aria-orientation="vertical"` for `left` and `horizontal` otherwise; each item SHALL render one
    `button[type="button"][role="tab"]` with id `${uid}-tab-${index}`, `aria-controls` `${uid}-panel-${index}`,
    `aria-selected` true only for the selected index, `aria-disabled="true"` only when the item is disabled,
    roving `tabindex` (`0` on the focused or selected tab, `-1` otherwise), native `disabled` when disabled and
    the class `${tabTheme.tab(position, mode)} ${active | inactive | disabled}`; the selected index SHALL be
    `activeIndex` when that item is not disabled and the first enabled item index otherwise (none when all items
    are disabled).
33. The tab body SHALL wrap inside `min-w-0 flex-1`; WHEN `renderPanel` is given THEN one
    `section[role="tabpanel"]` SHALL render per item with id `${uid}-panel-${index}`, `aria-labelledby`
    `${uid}-tab-${index}`, `tabindex="0"`, `hidden` when not selected, the `tabTheme.panel` class and the
    `renderPanel(item, index)` content; otherwise a single projected `section[role="tabpanel"]` SHALL keep its
    children mounted and follow the selected tab's `id`, `aria-labelledby` and `tabindex="0"` (hidden and without
    role when no item is enabled), plus hidden empty `section[role="tabpanel"][tabindex="-1"]` elements keeping
    each non-selected item's panel id and labelledby association.
34. WHEN an enabled, non-selected tab is clicked THEN it SHALL select it, call `onActiveIndexChange(index)` and
    `onTabChange({ index, item })` once, focus it and then call `handler(index, item)` when given; clicking the
    selected tab or a disabled tab SHALL do nothing; WHEN a tab has focus THEN its forward and backward arrow
    keys (ArrowRight/ArrowLeft for `top`, ArrowDown/ArrowUp for `left`) SHALL wrap over enabled tabs skipping
    disabled ones, Home and End SHALL move to the enabled boundaries, Enter and Space SHALL prevent default and
    select the current tab, each handled arrow/Home/End key SHALL move focus and the roving tabindex to the target
    tab, and unhandled keys SHALL do nothing.
35. Item titles SHALL resolve through `useTranslate` and follow language changes; an item `icon` SHALL render a
    `DecafIcon` with `aria-hidden="true"`; the tab spec SHALL walk every `TabPosition` × `TabMode` combination
    through the `tabTheme` slot functions, every string slot, the theme override for the function slots (one
    override per position/mode) and the string slots through `expectThemeOverrideRendered`, and the story SHALL
    cover default, positions, modes, disabled items, `renderPanel` and the dark scheme.

### S6: `DecafTooltip`, `DecafVisibleWhen`, removals, callers, registration, contract/parity and gates (P1)

The tooltip and access-rule wrapper exist, the legacy layout and tooltip leave with callers moved, the components
are registered and exported, and every gate is green.

**Acceptance Criteria**

36. `src/lib/directives/tooltip/config.ts` SHALL export `ITooltipTheme` and `tooltipTheme` copied byte for byte
    from for-angular `tooltip/config.ts` (`base` and the seven `TooltipColor` entries) with only `import type`
    imports; `src/lib/directives/tooltip/tooltip.css` SHALL port `tooltip.scss` (`.dcf-tooltip-parent`, the
    `.dcf-tooltip` absolute/top-layer rules, `@starting-style`, the `:not([popover])` top and bottom fallback rules,
    the `::after` arrow with `var(--dcf-tooltip-arrow, 50%)` and the top/bottom arrow offsets) without a `:root`
    palette; `DecafTooltip.stories.tsx` SHALL import it.
37. `src/lib/directives/tooltip/` SHALL contain `DecafTooltip.tsx`, `config.ts`, `tooltip.css`, `README.md` and
    `DecafTooltip.stories.tsx`, the spec SHALL live at `tests/unit/components/tooltip.spec.tsx`; `DecafTooltip`
    SHALL accept `options: string | ITooltipConfig` (default `{ text: '' }`), `className`, `locale`,
    `theme?: ThemeOverride<ITooltipTheme>`, `ref` and `children`, SHALL render its single child element cloned as
    the host or a `<span>` host carrying the visible text when no child, and SHALL merge `theme` one level over
    `tooltipTheme`.
38. WHEN `DecafTooltip` resolves its options THEN a string input SHALL default `position` to `bottom` and an
    object input to `top`, `over` SHALL map to `top`, defaults SHALL be `truncate: false`, `limit: 30`,
    `trail: '...'`, `color: 'dark'` and `announce: true`, and the text SHALL be tag-stripped and trimmed; WHEN the
    sanitized text is empty THEN the host SHALL stay untouched (no bubble, no tooltip classes, no semantics); a
    bubble SHALL render only when the sanitized text length exceeds `limit` (`limit: 0` always for non-empty
    text); WHEN `truncate` is true THEN the host's visible content SHALL be replaced by the text cut to `limit`
    plus `trail`; the host class list SHALL gain `className` and `dcf-tooltip-parent` while the text qualifies.
39. WHILE the bubble is shown THEN a `span` inside the host SHALL carry `dcf-tooltip`, `dcf-tooltip-<top|bottom>`,
    the resolved `tooltipTheme.base` and `tooltipTheme.color[color]` classes, id `dcf-tooltip-<n>` from an
    increasing module counter, `aria-hidden="true"` and the sanitized text as plain text, and SHALL be positioned
    through `openOverlayPanel(bubble, host, { align: 'center', placement, matchWidth: false, gap: 0,
    inheritColor: false, constrain: false, onPlace })` where `onPlace` sets the side class and
    `--dcf-tooltip-arrow` to `anchorRect.left + anchorRect.width / 2 - left` in px; WHEN the bubble hides THEN the
    placement cleanup SHALL run, the bubble SHALL leave the DOM and `aria-describedby` SHALL be restored; nothing
    of the bubble SHALL exist in the DOM at rest; unmount SHALL run the cleanup.
40. Pointer enter and leave on the host SHALL control hover, focusin and focusout SHALL control keyboard focus,
    a pointer press SHALL NOT count as keyboard focus (a later keydown clears the pointer origin), Escape keydown
    on the host or document WHILE the bubble is shown and pointer or focus is inside SHALL dismiss it until both
    pointer and keyboard focus leave, leaving and re-entering with the pointer SHALL clear a pointer-held
    dismissal while keyboard focus keeps it dismissed across pointer leave and re-entry, and blur or pointer
    leave SHALL hide the bubble.
41. WHEN `announce` is not `false` THEN the bubble SHALL be the host's `aria-describedby` target appended to any
    existing value (restored on hide, removed when it was the only value), a plain `div`, `span` or `i` host with
    a bubble, no role and no name without an interactive descendant or a non-hidden custom element SHALL receive
    `role="img"` and `aria-label` equal to the sanitized text, a host with its own role, `aria-label`,
    `aria-labelledby` or `title` SHALL keep them, a host with no text and no label of its own SHALL be named after
    render regardless of text length (icon-only native `button` and `a` and unlabelled `input`, `select` or
    `textarea` get `aria-label` with no role change; form controls count as labelled with a wrapping `<label>`, a
    `<label for>` bound to their id, `placeholder`, or the button input `value`/image `alt`; an icon-only
    `ngx-decaf-button` and a wrapper around an unnamed control get `role="group"`; `div`, `span`, `i`, `p`,
    `abbr` and icons get `role="img"`; `ion-*` elements get `aria-label` with no role change unless they carry
    `label` or `placeholder`), and `td`, `th`, `summary`, roles `none`/`presentation`/`generic`, hosts with
    `aria-label`/`aria-labelledby`/`title`/`alt`, named controls, wrappers around named controls or a focusable
    non-control, and hosts with their own text SHALL stay untouched; WHEN `announce` is `false` THEN no role,
    `aria-label` or `aria-describedby` SHALL be written and the bubble SHALL keep `aria-hidden="true"` with no
    reference; cleanup SHALL remove only values the component wrote, restore previous attributes and remove
    `dcf-tooltip-parent`.
42. The tooltip spec SHALL prove the contracts above, SHALL render every `tooltipTheme.color` entry through the
    DOM reading the theme constant, SHALL prove the `theme` override reaches the bubble leaves, all reveal,
    dismissal and naming cases ported from the for-angular tooltip spec (the Angular-only `Renderer2` and
    `DestroyRef` mechanics excluded with the reason in `REPORT.md`), StrictMode and server rendering without
    `window`.
43. `src/lib/directives/visible-when/config.ts` SHALL export `IRgxAccessContext<R>` (`requires`, `operation?`,
    `route?`, `data?`), `AccessRule<R> = (ctx: IRgxAccessContext<R>) => boolean | Promise<boolean>`,
    `AccessRules = Record<string, AccessRule>`, `DEFAULT_ACCESS_RULE = 'default'`, the access-rules React
    context, `RgxAccessRulesProvider` (props `rules` and `children`) merging the parent rules with its own by name
    (nearest level wins per key) and `useRgxAccessRules()` returning the merged rules or `undefined` without a
    provider.
44. `src/lib/directives/visible-when/` SHALL contain `DecafVisibleWhen.tsx`, `config.ts`, `README.md` and
    `DecafVisibleWhen.stories.tsx`, the spec SHALL live at `tests/unit/components/visible-when.spec.tsx`, and
    `DecafVisibleWhen` SHALL accept `requires`, `operation`, `rule` (default `DEFAULT_ACCESS_RULE`), `data`,
    `else` and `children`; WHEN no provider exists above it THEN it SHALL render children; WHEN a provider exists
    but the named rule is missing THEN it SHALL log a warning through `getLogger` and hide; the rule SHALL receive
    `{ requires, operation, route: undefined, data }`; a boolean result SHALL render children only when it equals
    `true`, otherwise `else` when given or nothing; a Promise result SHALL render neither children nor `else` until
    it resolves and then follow the resolved value; children SHALL never mount while denied; WHEN inputs or the
    provider rules change THEN it SHALL re-evaluate and discard a late-resolved previous Promise, and unmount SHALL
    discard pending results.
45. The visible-when spec SHALL prove sync true and false, Promise true and false, the `else` branch, the unknown
    rule warning and hidden result, the no-provider allowed result, hierarchical provider merging, the rule
    context values, re-evaluation on input and rules changes, stale Promise discard, that denied children never
    mount, StrictMode and server rendering without `window`; README and story SHALL exist.
46. `src/lib/components/layout/RgxLayout.tsx`, `src/lib/components/layout/layout.component.css` and `src/lib/directives/RgxTooltip.tsx` SHALL be absent, and `RgxLayout`, `RgxTooltip`, `resolveTooltip`,
    `RgxTooltipOptions` and `ResolvedTooltip` SHALL NOT be exported from the root; `src/lib/components/table/RgxTable.tsx`
    SHALL import and render `DecafTooltip` with its existing `options`; `demo/main.tsx` SHALL NOT import the
    deleted layout stylesheet; no stale import of the removed names SHALL remain in `src`, `tests` or `demo`.
47. `src/lib/components/register-defaults.ts` SHALL register `ngx-decaf-layout` (`DecafLayout`),
    `ngx-decaf-grid` (`DecafGrid`), `ngx-decaf-flex` (`DecafFlex`), `ngx-decaf-col` (`DecafCol`) and
    `ngx-decaf-tab` (`DecafTab`) and SHALL NOT register dropdown, dropdown item, tooltip or visible-when;
    `src/lib/components/index.ts` SHALL export the nine components; `src/lib/hooks/index.ts` SHALL export
    `useRgxGrid` and `useRgxOverlayPanel`; `src/lib/directives/index.ts` SHALL export the tooltip and
    visible-when modules plus the grid and overlay-panel helpers; the root SHALL re-export them;
    `tests/unit/surface.spec.ts` SHALL list the new component names and neither removed name; and
    `tests/unit/rendering.spec.tsx` SHALL list the four added tags.
48. A contract spec at `tests/unit/components/layout-contract.spec.tsx` SHALL prove for the nine R08 components:
    the component, theme/config (where the component has one), README, story and spec files exist; every R08
    `theme.ts`/`config.ts` imports only types; every component renders under `StrictMode` and with
    `renderToStaticMarkup` without `window`; no component source calls `forwardRef`; `TooltipColor` and
    `LayoutGridGap` are exported from `src/lib/shared/types.ts` and re-exported by the root; the three removed
    legacy files are absent; and the five registered tags and four unregistered components match criterion 47.
49. A theme parity spec at `tests/unit/components/layout-theme-parity.spec.ts` SHALL prove every R08 theme
    constant deep-equals its for-angular entry at `../for-angular` `dade7939`: `layoutTheme`, `gridTheme`,
    `flexTheme`, `colTheme`, `ColBreakPointSuffix`, `dropdownTheme`, `dropdownItemTheme`, `tooltipTheme`, and
    `tabTheme` function outputs for all six `TabPosition` × `TabMode` combinations plus the `disabled` and `panel`
    strings.
50. The gates `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL exit 0; `lib/styles.css` SHALL contain the ported layout and tooltip rules
    (`dcf-grid-margin`, `dcf-width-1-2@m` escaped, `dcf-tooltip`); and the stories SHALL be opened in light and
    dark at phone and desktop widths with the check recorded in `REPORT.md` (screenshots not committed, POLICY
    gates).

## Out of scope

| Excluded | Why |
| --- | --- |
| RxJS `Observable` access rules in `DecafVisibleWhen` | for-react has no `rxjs` dependency; `AccessRule` accepts `boolean \| Promise<boolean>` (flagged in `REPORT.md`) |
| Route-derived `requires` and `:operation` fallback in `DecafVisibleWhen` | R15 owns the route integration and `toReactRoutes`; `route` stays in the rule context for R15 |
| React Router `useNavigate` for dropdown item routes | R15 owns the route integration; R08 uses the R02 `RgxRouterService` through `useRgxBase` |
| A raw-JSX `children` row mapper in `DecafLayout` | Landing door 3; direct composition uses the grid/flex/col primitives |
| Rewriting `RgxListItem` for `wrapItems` | R14 owns the list item rewrite; `wrapItems` wraps in a `dcf-list-item` element until then |
| Rewriting `RgxTable` beyond the tooltip call swap | R14 owns the table rewrite; W2 allows only the import and call update |
| The legacy `LayoutRow[]` embedded-columns rows array | No caller in `src`, `demo` or the engine; the roadmap removes the old layout markup |
| Rewriting `RgxCrudForm`, `RgxSteppedForm` or the demo pages | R13 and R33 own them; R08 only updates the `demo/main.tsx` stylesheet import |
| `src/diagrams/**` | Out of the program (AD-010, W8) |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Shared types edit timing | `src/lib/shared/types.ts` (W3) is edited in S1 | Every R08 theme/config and `ITooltipConfig` imports `TooltipColor`/`LayoutGridGap` and cannot compile without them; R07 recorded the same forced early W3 edit | y |
| Tooltip and visible-when naming | `DecafTooltip` and `DecafVisibleWhen` components, `RgxAccessRulesProvider`/`useRgxAccessRules` in the config module | AD-015 names component classes `Decaf<Name>`; the inventory's `RgxTooltip`/`RgxVisibleWhen` target predates AD-015 for component classes (R06/R07 used `Decaf<Name>`) | y |
| Tooltip host DOM semantics | The component runs the for-angular DOM inspection and attribute writes imperatively on the host ref in effects, restoring only what it wrote | The for-angular directive judges rendered content (`checkVisibility`, labels, custom elements) that only exists in the real DOM after render; React props alone cannot see a wrapping `<label>` or a bound `<label for>` | y |
| Dropdown route navigation | `DecafDropdownItem` navigates through `useRgxBase().router.navigate(route)` | R02 established `RgxRouterService`; R15 owns React Router integration; history navigation works without a Router provider | y |
| Tab `uid` default | A stable per-instance prefix from React `useId` (non-alphanumeric characters stripped) when `uid` is omitted | C9 forbids `Math.random` during render; for-angular generates a random 8-digit uid; `useId` is SSR-safe and stable | y |
| Grid hook skip guard | `GRID_SKIP_SELECTORS` keeps `['ngx-decaf-grid']` from for-angular and the hook skips hosts matching it | Faithful port; `DecafGrid` does not attach the hook, and the guard both sides is proven by the hook spec | y |
| Utility sheet placement | `width.css`, `grid.css`, `flex.css`, `visibility.css` beside the layout family and `tooltip.css` beside the tooltip, imported by stories, bundled by the existing walker | Landing door 4; matches R07's component-owned CSS pattern and closes the R07-noted missing `dcf-flex*` utilities | y |
| `DecafVisibleWhen` has no theme module | No `theme.ts`/theme prop for the structural wrapper | The for-angular directive has no theme; the wrapper renders no class of its own | y |
| `wrapItems` wrapper | Each cell content is wrapped in an element with `dcf-list-item` until R14 | for-angular wraps in `ngx-decaf-list-item` with a content template; the React `RgxListItem` has no content slot and R14 owns its rewrite | y |
| Tooltip `theme` prop | `DecafTooltip` accepts `theme?: ThemeOverride<ITooltipTheme>` merged over `tooltipTheme` | POLICY C2 requires the component theme override; the for-angular directive uses the constant directly | y |
| Storybook visual check | Stories open in light and dark at phone and desktop widths; the check is recorded in `REPORT.md` without committed screenshots | POLICY gates say screenshots are not committed; AD-008 requires one story per component | y |

**Open questions:** none - all decisions are covered by the owner decisions in `workdocs/ai/specs/STATE.md`,
the POLICY rules and the assumptions above.

## Answers

- Owner's approval of the row (team mode, plan review waived): "Pronto, segue sem narrar. Só me diz X% de 100%
  feito, previsão, N horas. Commit puxa cada entrega." - the Approved line; the Assumptions rows and criteria
  below carry the defaults under the team-mode waiver.

## Differences from the source

None - the product matches the reference contracts; the React-specific adaptations (components instead of
directives, React 19 `ref` props, `RgxRouterService` navigation, `useId` uid default, the `wrapItems` stopgap,
Promise-only async rules and the ported plain-CSS utility sheets) come from POLICY C2/C6/C9, Landing doors 3-7 and
the React platform and are recorded in `Landing` and `Assumptions`.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E4, E7, E8, E10, E11, C1-C12, I3, S1, W2, W3, W5, W6, W7, gates
- [STATE.md](../../STATE.md) - AD-005, AD-008, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R08 deliverables and removals
- [inventory.md](../for-react-new-pattern-program/inventory.md) - R08 rows and the `dade7939` snapshot note
- for-angular `dade7939`: `src/lib/components/layout/{layout.component.ts,layout.component.html,layout.component.scss,layout.component.spec.ts,layout.decorator.spec.ts,layout.helpers.ts,layout.helpers.spec.ts,layout.stories.ts,theme.ts,README.md}`, `layout/{grid,flex,col}/`, `dropdown/{dropdown.component.ts,dropdown.component.html,dropdown.component.spec.ts,dropdown.stories.ts,theme.ts,README.md,item/}`, `tab/{tab.component.ts,tab.component.html,tab.component.spec.ts,tab.stories.ts,theme.ts,README.md}`, `src/lib/directives/grid/`, `src/lib/directives/overlay-panel/`, `src/lib/directives/tooltip/`, `src/lib/directives/visible-when/`, `src/assets/theme/utils/{grid,width,flex,visibility,tooltip}.scss`, `src/assets/theme/{breakpoints,variables}.scss`, `src/lib/shared/{types,interfaces}.ts`, `src/lib/directives/{base/base.directive.ts,parent-component/parent-component.directive.ts}`, `src/lib/components/table/table.component.html`
- `workdocs/ai/specs/.history/surfaces/` - R07 plan, checks, REPORT, evidence and prompt style
- `workdocs/ai/specs/.history/primitives/` - R06 plan, checks and REPORT style
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/project/instructions.md` - component, styling and testing rules
- for-angular skills: `decaf-angular-component`, `decaf-angular-styling`, `decaf-angular-testing`, `decaf-angular-storybook`, `decaf-code-smells`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local skill first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (R06 pattern: folder layout,
type-only `theme.ts` contract, props/output mapping, composition, accessibility, i18n, security, registration, README,
story and spec rules). Every skill that suits the row, collected from the global catalog and the for-angular reference
skills:

- `decaf-react-component` - the React component pattern every R08 component obeys (repository-local).
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props and unions, `import type`, barrels and the shared type module.
- `context7-mcp` - current React 19 ref/event facts, Popover API `showPopover` semantics and Tailwind 4 utilities before writing them.
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, shared-first reuse, README and naming rules (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - token family, dark variant on `dcf-palette-dark`, control-size tokens and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases, theme-slot DOM assertions, adapted from Vitest to Jest.
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set, adapted to React CSF3.
- for-angular `decaf-code-smells` - smells to keep out of the new component and hook code.
- `frontend-design` - craft and self-critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA names, roles, keyboard paths, focus and contrast for the nine components.
- `security-check` - tooltip text and HTML-free bubble plus the ported stylesheets (POLICY S1).
- `playwright-cli`, `playwright-tests` - the Storybook visual check and e2e reference for the UI row.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 8
- Justification: nine React components (four layout primitives, dropdown and item, tab, tooltip, visible-when), two
  hooks with pure helpers, six ported utility stylesheets, three legacy file removals with caller migration,
  one shared-type edit, 7 one-way doors, 50 checks and 78 changed files; wide UI/accessibility/DOM surface
  with cross-row caller updates, but no data migration or engine rewrite.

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
