# DecafBuilderDashboard (`ngx-decaf-builder-dashboard`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

GridStack-powered editable dashboard. The library owns the drag/resize/packing engine
([GridStack 14](https://github.com/gridstack/gridstack.js)); this component owns the Decaf
contracts: the `@dashcomponent()` palette, per-tile delete with confirmation, the one-based
`DashDocument` persistence shape, READ rendering through `DecafRenderer`, and the standard CRUD
submit events.

## Consumer API

Lives in the secondary entry point `@decaf-ts/for-react/builders` (source `src/builders/`), so
the root bundle does not import `gridstack`. Consumers that use it must install `gridstack` and
load its functional stylesheet globally (once, app-wide):

```ts
import "gridstack/dist/gridstack.min.css";
```

```tsx
import {
  DecafBuilderDashboard,
  type DashDocument,
} from "@decaf-ts/for-react/builders";

<DecafBuilderDashboard
  operation="create"                      // create | update | read | delete (CRUD event semantics)
  mode="edit"                             // display surface: 'edit' (default) | 'view'; onModeChange
  buttonEditPosition="bottom-right"       // floating button anchor: top-left | top-center | top-right | bottom-left | bottom-right (invalid values fall back)
  document={savedDocument}                // DashDocument to restore (optional)
  cols={4}                                // grid columns; default 4; onColsChange
  gap="small"                             // 'small' | 'medium' | 'large'; onGapChange
  density="default"                       // 'compact' (56px) | 'default' (72px) | 'large' (88px); onDensityChange
  layout="float"                          // 'float' (keep gaps) | 'compact' (pack upwards); onLayoutChange
  showGrid                            // editing grid guides; default true; onShowGridChange
  allowDuplicates={false}                 // duplicates policy; onAllowDuplicatesChange
  onSave={(document) => save(document)}   // DashDocument, standard CRUD submit
  onDeleted={() => deleted()}             // whole-dashboard delete
/>;
```

Register palette widgets with the shared decorator (any component, class or function):

```ts
import { dashcomponent } from "@decaf-ts/ui-decorators";
import { DecafCard } from "@decaf-ts/for-react";

dashcomponent("ngx-decaf-card", {
  label: "Card",
  defaultSize: { cols: 2, rows: 1 },
})(DecafCard);
```

The decorator is the only registration step: the default catalog (`dashboardCatalog`) reads the
shared ui-decorators registry (`dashComponents()`), deduplicated by tag. There is no
`register()` call on the catalog — do not regress by adding one. Pass `catalog` to override the
source (tests, custom registries).

The component also exposes an imperative handle through the React 19 `ref` prop
(`DecafBuilderDashboardHandle`): `togglePanel`, `handleEnterEditMode`, `handleExitEditMode`,
`handleAddFromPalette`, `handleGapChange`, `handleColsChange`, `handleDensityChange`,
`handleLayoutChange`, `handleShowGridChange`, `handleDuplicatesChange`, `handleSave`,
`handleDelete`, `handleReset`, `restoreDocument`, `handleRequestDelete`, `handleConfirmDelete`,
`getPlacements`. The setting writers are event-shaped (`{ value }`) like the Angular change
outputs.

### Behavior contracts

- **Sizing and typography**: the floating edit button reads `--dcf-control-height` (36px desktop /
  42px touch; its label carries `whitespace-nowrap` so the zero-width label never wraps the box)
  and the dashboard text uses the derived `text-sm` / `text-xs` steps instead of the fixed
  `text-theme-*` utilities. The tile delete chip is `T*2/3` (24px at 36px).

- **Insertion footprint**: every widget enters as **1 column wide**; the **height** comes from
  the catalog `defaultSize.rows` (1 row when absent). `defaultSize.cols` is not applied on
  entry — the consumer widens tiles by resizing.
- **Auto-pack**: every insertion (click or drop) calls `grid.compact()`, so existing tiles
  re-arrange and nothing overlaps.
- **Rows are always unlimited** (`maxRow: 0`); the canvas grows with its widgets. There is no
  row-limit setting. Serialization stores the occupied row count (`contentRows()`).
- **Settings panel** (gear icon in the palette header): gap, columns, density, layout, grid
  lines, duplicates. All apply live via GridStack APIs — no rebuild. The summary strip above the
  canvas mirrors them reactively.
- **Restored documents are authoritative for columns**: `document.cols` is applied to the model
  and the engine before placements render; the settings panel reflects it.
- Unknown placement tags are dropped on restore (palette whitelist, AC-12).
- Drag from the palette **and** click-to-add are independent paths; the engine's `dropped`
  event fires only for external drops, so they never double-insert.

### Persistence shape

`DashDocument` (`builder-dashboard.types.ts`): `{ name, cols, rows, placements[] }`, where each
`DashPlacement` is `{ id, tag, labelKey?, col, row, cols, rows, config }` — **one-based** cells.
The `config` props are forwarded to the rendered component on READ via `buildDashboardModel`.
Save emits the serialized document through `onSave` plus the standard submit event
(`node.emit("submitEvent", payload)` with the resolved `SubmitEvent` handler and the active
`operation` role); storage belongs to the consumer (repository/adapter or a handler class).

## Editing vs read

- **`mode` governs the display surface; `operation` keeps only the CRUD event semantics**
  (submit roles, whole-dashboard delete confirmation). Do not re-derive the surface from
  `operation`.
- `mode='edit'` (default): editable grid (drag, resize, keyboard arrows; Shift+arrow resizes),
  palette, settings, and the action bar with **Close immediately to the left of Save** — Close
  flips back to `mode='view'` and never emits `onSave`.
- `mode='view'`: the composition renders through the Decaf renderer
  (`buildDashboardModel` + `DecafRenderer`) with **no editor chrome** (no palette, no settings,
  no save bar, no grid lines). Composition source: the `document` prop placements when provided
  (its `cols` and its placements), otherwise the live canvas placement snapshot. Unregistered
  tags are skipped; zero placements renders the empty view.
- The view carries a **floating edit button** (cog icon, `ti-settings` sprite): fixed,
  semi-transparent at rest, anchored per `buttonEditPosition`, expanding to icon + "Edit
  Dashboard" at full opacity on hover (pure CSS `group-hover` transition); click sets
  `mode='edit'` (emits `onModeChange`).
- DELETE keeps its whole-dashboard confirmation regardless of `mode`.

## Gotchas (learned the hard way — do not regress)

1. **Never pass `content` to `placementToNode`/`addWidget`**: the default `GridStack.renderCB`
   rewrites `.grid-stack-item-content` text whenever it considers the label changed, wiping the
   decorated card. Tile markup is owned by this component.
2. **Never clear the grid item element** (`element.textContent = ''`): GridStack resize handles
   (`.ui-resizable-handle`) are DOM elements inside the item — clearing the item kills resizing.
   Only the `.grid-stack-item-content` wrapper may be cleared/recreated.
3. **Dropped clones carry source markup**: the drag-in helper is a `cloneNode` of the palette
   host. After a drop, remove all clone children except `.ui-resizable-handle` before appending
   the content wrapper (`decorateTileContent`). The React palette wraps each `DecafButton` in a
   `div.dcf-builder-dashboard-palette-drag` carrying `data-tag`, `gs-w` and `gs-h`, because
   `DecafButton` does not forward arbitrary DOM attributes to the native button.
4. **`setupDragIn` needs an explicit `handle`**: the default handle is
   `.grid-stack-item-content`, which does not exist in the palette, and GridStack skips
   mousedowns landing on native buttons unless the button is the resolved handle. Use
   `handle: '.dcf-builder-dashboard-palette-drag button'`. Also arm it after the palette DOM
   exists (deferred through `setTimeout`).
5. **CSS cascade**: `gridstack/dist/gridstack.min.css` must be imported by the consumer app
   (demo imports it in the dashboard demo model); the `builder-dashboard.scss` utility rules
   live in the theme stack. The canvas fixed-height (if reintroduced) needs a stylesheet
   `!important` rule driven by a CSS variable — the engine keeps rewriting its own inline height.
   `gridstack-animate` transitions height, so don't trust instant computed-style reads.
6. **Grid lines geometry** reuses the engine variables (`--gs-columns`, `--gs-cell-height`),
   so guides follow columns/density/gap changes for free. Don't hardcode sizes.
7. **Palette items must never carry `.grid-stack-item`** (GridStack CSS absolutely-positions
   them); external-drop acceptance uses the custom `.dcf-builder-dashboard-palette-drag`
   selector.
8. **The GridStack engine is bound to ONE element**: the editor branch owns the grid `div`, so
   a `mode` round trip (edit → view → edit) re-creates the element. The engine lifecycle effect
   destroys the stale instance (`offAll` + `destroy(false)`) on teardown and the mount effect
   re-inits on the fresh element, re-materializing the placement mirror — do not remove either
   half, or the second edit pass renders a dead grid.
9. **The view composition reads the `document` prop directly** (not the grid restore): the grid
   element does not exist in view mode, so the restore effect can never run there — the view
   model memo resolves placements from `document` first, live mirror as fallback.
10. **Grid callbacks outlive React renders**: `handlePaletteDrop`, tile delete/keyboard handlers
    and the grid event listeners are bound once when the editor mounts, so they read latest
    state through refs (`paletteRef`, `translateRef`, `themeRef`, `isEditingRef`, `placementsRef`).
    Do not swap them back to closure state or drag/drop/delete break after the first render.
11. **Submit dispatch**: the builder emits `node.emit("submitEvent", { data, component, name,
    role, handler, handlers })` with `handler` resolved from `node.handlers.get("SubmitEvent")`.
    The root session sink routes it to `useRgxModel.handleEvent`; a `@uihandlers` handler class
    runs bound to the node handle and drives restores through `node.setInput(...)`.

## Testing

Component spec: `tests/unit/components/builder-dashboard.spec.tsx` — editor contracts, mode/view
contracts (mode default, chromeless view rendering, document-first vs live fallback, surface
switch, unregistered-tag skipping, empty view, floating button anchoring/click, position
fallback, Close-without-save, i18n keys) and the theme contract (every `theme.ts` slot rendered
in the state that gates it, the empty palette, and the gap and density preset walks). Run:

```bash
NODE_ENV=test npx jest --watchman=false --verbose tests/unit/components/builder-dashboard.spec.tsx
```
