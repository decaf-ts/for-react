# DecafMenu

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

Route-driven sidebar navigation menu. Renders a hierarchical item tree as leaf links, dropdown
groups and separators, with a collapsible icon rail, a three-state pin cycle, active-route
tracking, `RgxMenuService` registration and ARIA disclosure keyboard navigation. `DecafMenu`
uses no Ionic elements; `DecafIMenu` reuses the same controller inside an `IonMenu`.

## Consumer API

```tsx
<DecafMenu
  routes={routes}              // route table; built through builMenu when items is unset
  items={items}                // explicit items bypass the pipeline
  filterHandler={(r) => true}  // runs before the build handler
  buildHandler={builMenu}      // custom builder
  refreshHandler={(refresh) => { /* subscribe */ return () => {}; }}
  collapsible={true}           // default true
  fixedOnly={false}            // pins open on matching viewports, hides the pin button
  breakpoint={1200}            // viewport width for rail collapse mode
  collapsed={false}            // controlled; internal state if omitted
  fixed={false}                // controlled; internal state if omitted
  refreshing={false}           // controlled; internal state if omitted
  onCollapsedChange={(v) => {}}
  onFixedChange={(v) => {}}
  onRefreshingChange={(v) => {}}
  onNavigate={(item) => {}}
  header={brandNode}           // header row content
  top={topNode}                // above the item list inside nav
  main={mainNode}              // replaces the main item list
  footer={footerNode}          // replaces fallback footer items
  theme={{ panel: "custom" }}  // one-level theme override
  className="extra"
  uid="my-menu"
/>
```

Helper exports from `menu.builder.ts`: `builMenu(routes)`, `filterRoutes(routes, filter)` and
the `IDcfRouteOptions`, `IDcfMenuItem` types.

### Behavior contracts

- **Pipeline**: `filterRoutes` awaits the filter first, then the build handler (default
  `builMenu`) runs on the filtered routes. Handler or route prop changes rebuild while `items`
  is unset; removing `items` rebuilds from routes.
- **Sequence guard**: only the latest build may update the tree or restore `refreshing`;
  a failing build logs once through `getLogger("DecafMenu")` and keeps the previous items.
- **Collapse cycle** (`toggleCollapse`): collapsed rail -> expanded unpinned -> pinned ->
  collapsed. The explicit cycle persists through `menuService.persistMenuState`.
  `toggleExpanded` toggles expanded/collapsed and never pins.
- **Breakpoint**: `matchMedia("(min-width: <breakpoint>px)")`. Below it both collapsed and
  fixed reset to false; at/above it an unpinned menu starts collapsed. `fixedOnly` keeps it
  pinned open on matching viewports.
- **Service & events**: registers under the instance id (`uid` or auto id);
  `RgxMenuService.toggle(id)` triggers the header-toggle behavior. Every collapsed change
  emits a `SidebarToggle` window event with `{ collapsed }`.
- **Active route**: exact URL match (query and hash stripped) wins; otherwise the first
  `activeWhen` segment prefix match. Matching ancestors open automatically.
- **Footer**: items flagged `footer` are extracted from the tree (nested ones lifted);
  dropdowns that lose all children are dropped. Empty footer areas are not rendered.
- **Rail**: collapsed depth-0 groups show a translated `...` dots marker; items without an
  icon fall back to `ti-file` only in the rail. Depth indents render inside open groups.
- **Keyboard**: ArrowDown/Up, Home/End move across visible items; ArrowRight/ArrowLeft
  expand/collapse or move between parent and child; Escape closes the group in focus.
- **CSS**: `menu.css` carries the panel containment and `grid-rows-[0fr]/[1fr]` fallback
  rules. Stories import the sheet themselves; components do not import CSS.

## Gotchas (do not regress)

- Do not import Ionic into `DecafMenu`; the Ionic shell lives in `DecafIMenu`.
- A leaf click calls `onNavigate` and the list renderer handles link navigation; the menu
  never prevents the default navigation of leaf links.
- `theme` merges one level deep via `mergeTheme`; nested state records are overridden whole.
- `SidebarToggle` must not fire during SSR — the emitter is guarded by `typeof window`.

## Testing

Specs: `tests/unit/components/menu-builder.spec.ts` and
`tests/unit/components/menu.spec.tsx`.

Story: `src/lib/components/menu/DecafMenu.stories.tsx`.
