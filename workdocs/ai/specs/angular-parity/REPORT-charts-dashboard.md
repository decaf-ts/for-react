# Charts and dashboard builder parity report

Date: 2027-01-01
Branch: `DECAF-895_newForReact`
Prompt: ai-memory `prompts/for-react-charts-dashboard-d1.md` (page_id
`01a2cfa0-af56-75a3-b55e-1d1bd52a2bc9`, not truncated).
Reference: `../for-angular` (read-only). Repo: `for-react` only.

## Installed dependencies

Authorized by the owner and declared the way this repo declares optional
libraries (same shape as `echarts`) and the way `for-angular` declares them:
`peerDependencies` (optional peer in `peerDependenciesMeta`) plus
`devDependencies`.

| Package | Range declared | Installed | License note |
| --- | --- | --- | --- |
| `apexcharts` | `^8.9.1` | 8.11.0 | ships its own `LICENSE.md` (not vendored) |
| `gridstack` | `^14.0.0` | 14.2.0 | MIT |

No other package was required. Install ran through `npm run do-install`
(reads the token file itself; no `.npmrc`/`.npmtoken`/`.token` was opened).

## Ported — apexcharts part of `src/charts`

Component-by-component comparison with `for-angular/src/charts`:

- `src/charts/apex-options.ts`: option builders for every family
  (`buildApexOptions`, `buildApexOptions` per family, `apexCompact`,
  `apexCycleColors`, `apexXAxisLabels`, `APEX_FONT_SIZE_FALLBACKS`,
  `APEX_LABEL_ROTATION_WIDTH`, palette/a11y interfaces) — mechanical port.
- `src/charts/apex-config.ts`: Apex config types, defaults and decorated form
  models (`ApexPieChartConfigModel`, `ApexRadarChartConfigModel`,
  `ApexRadialChartConfigModel`, `ApexFunnelChartConfigModel`,
  `ApexHeatmapChartConfigModel`, `ApexTreemapChartConfigModel`) —
  `normalizeApexConfig`, `buildApexConfigModel`, `APEX_CONFIG_DEFAULTS`,
  `APEX_DEFAULT_TYPE`.
- `src/charts/components/ApexChart.tsx`: `createApexChartComponent` factory and
  the ten exported components (`ApexChart`, `ApexBarChart`, `ApexLineChart`,
  `ApexPieChart`, `ApexRadarChart`, `ApexRadialChart`, `ApexScatterChart`,
  `ApexFunnelChart`, `ApexHeatmapChart`, `ApexTreemapChart`) plus `*Component`
  aliases. Lazy `await import("apexcharts")`, palette resolution through the
  host tokens (`probe span + 1x1 canvas`, `--text-*` tiers, documented
  fallbacks), accessible figure/table contract (`role="figure"`,
  `aria-details`, sr-only table capped at `CHART_TABLE_ROW_LIMIT = 200`,
  translated caption/status), `DecafEmptyState` on empty/failed loads, CRUD form
  in `CREATE`/`UPDATE`, in-place `updateOptions`, rebuild on locale or
  bounded-axis change, `ResizeObserver` refit, `configChangedEvent` /
  `chartErrorEvent` node outputs and callback props, theme override.
- `src/charts/components/theme.ts`: `apexChartTheme` (byte-identical class
  strings to Angular) plus `APEX_TEXT_FALLBACK_LIGHT/DARK`,
  `APEX_GRID_FALLBACK`.
- `src/charts/chart.types.ts`: added `CHART_TABLE_ROW_LIMIT`,
  `CHART_LIGHT_SERIES_TOKENS`, `CHART_DARK_SERIES_TOKENS`, `IChartTheme`.
- `src/charts/components/CurveEditor.tsx`: node outputs `pointsChangedEvent`,
  `formulaChangedEvent`, `curveChangedEvent` for model-route handlers, and the
  `node` prop.
- `src/charts/register-charts.ts`: registers the ECharts tags, every
  `ngx-decaf-apex-*-chart` tag and `ngx-decaf-curve-editor` (idempotent).
- `src/charts/public-api.ts`: exports the full Apex surface (components, config
  types/models, option builders, theme, constants) — built charts entry now
  exposes 108 runtime exports.
- `src/charts/components/ApexChart.stories.tsx`: CSF3 stories (all families,
  colors, lone points, single point, create form, dark palette).
- `src/charts/README.md`: apexcharts optional peer/install/compatibility,
  updated registration list, ApexCharts section, curve editor node outputs,
  license notes.
- `src/charts/apex-config.ts` and `src/charts/chart-config.models.ts`: the
  decorated model classes use `export` before the decorators so Storybook's
  `react-docgen` (Babel parser with `decoratorsBeforeExport: false`) can parse
  the files reached from the chart stories. Behaviour is unchanged; `tsc`,
  lint, Jest and Storybook all pass.

## Ported — dashboard builder (`src/builders/dashboard`)

- `src/builders/dashboard/builder-dashboard.types.ts`,
  `builder-dashboard.utils.ts` (`placementToNode`, `gridNodesToPlacements`,
  `serializeDocument`, `buildDashboardModel`), `dashboard-catalog.ts`
  (`dashboardPalette`, `isDashboardTagRegistered`, `resolveDashboardEntry`,
  `dashboardCatalog`), `theme.ts` (theme slots byte-identical to Angular).
- `src/builders/dashboard/DecafBuilderDashboard.tsx`: React port of
  `DcfBuilderDashboardComponent` — GridStack canvas with click-to-add and
  drag-in palette, duplicates policy, settings panel (gap, columns, density,
  layout, grid lines, allow duplicates), summary strip, keyboard move/resize,
  per-tile delete confirm through `presentModalConfirm`, whole-dashboard delete
  confirmation, save/delete submit payloads matching the Angular contract,
  view surface through `DecafRenderer` with floating edit button, theme
  override slots. GridStack is loaded on demand (`import("gridstack")`) so
  importing `@decaf-ts/for-react/builders` in plain Node/SSR never evaluates
  the DOM-bound engine (its ESM entry uses extensionless imports that Node
  cannot resolve); `test:lib` proves the built `./builders` entry imports in
  ESM and CJS.
- `src/builders/dashboard/DecafBuilderDashboard.stories.tsx` and
  `src/builders/dashboard/README.md`.
- `src/builders/register-builders.ts`: registers `ngx-decaf-builder-dashboard`
  beside `ngx-decaf-model-builder`.
- `src/builders/public-api.ts` / `src/builders/README.md`: exports and docs for
  the dashboard builder and its types/helpers (gridstack optional peer).

## Demo routes and app components (Angular model-route pattern)

- `demo/models/ChartsPageModel.ts` + `demo/handlers/ChartsHandler.ts` +
  `demo/components/ChartControls.tsx`, `ChartFamily.tsx`,
  `ChartCurveControls.tsx` (registered `app-chart-controls`,
  `app-chart-family`, `app-chart-curve-controls`) — replaces the hand-written
  `demo/pages/ChartsPage.tsx`; route `/charts` is now a model route
  (`isCrud: false`, menu `menu.features.charts`, icon `ti-chart-bar`).
- `demo/models/BuilderDashboardModel.ts` + `demo/handlers/BuilderDashboardHandler.ts`
  + `demo/dashboard-palette.ts` — replaces `demo/pages/DashboardBuilderPage.tsx`
  and its demo components; route `/dashboard-builder` is a model route with
  `page: { card: "blank", fullscreen: true }` like Angular, menu
  `dashboard-builder.title`, icon `ti-layout-grid`.
- Removed the old pages and their CSS blocks from `demo/styles.css`; updated
  `tests/unit/demo-shell.spec.tsx`, `agent-removal.spec.ts`, `lib-close.spec.ts`.
- Theme stack regenerated (`npm run build:theme-stack`), including the new
  utility classes (`demo/theme-stack/{global,main,tailwind}.css`,
  `src/assets/theme-stack.css`, `src/assets/core.css`).

## Tests added / rewritten

Jest:

- `tests/unit/apex-options.spec.ts`, `apex-config.spec.ts`,
  `apex-new-families.spec.ts` — 54 tests ported from Angular.
- `tests/unit/components/apex-chart.spec.tsx` — 11 tests (lazy load,
  figure/table/status contract, all 10 wrappers, empty/error, updateOptions,
  colors, truncation, CREATE form, theme override).
- `tests/unit/components/builder-dashboard.spec.tsx` — 14 tests (shell/theme
  slots, palette, click-to-add, duplicates, settings, invalid settings, save
  payload, delete confirm, restore + tag whitelist, view surface + floating
  edit button, close, whole-dashboard delete flow, theme override, mode round
  trip).
- `tests/integration/charts-demo.spec.tsx` — 4 tests over `ChartsPageModel`
  through `DecafRenderer` (mock echarts/apexcharts): controls/rows/ECharts
  host/Apex figures/curve editor, family switch and option swap, checkbox +
  cell edit + add/remove row propagation, formula `x^2` -> 21 points.
- `tests/integration/dashboard-builder-demo.spec.tsx` rewritten — 3 tests over
  `BuilderDashboardModel` (palette save/view, restore + poisoned tag filter +
  edit, tile delete confirm modal).
- `tests/integration/charts-packaging.spec.ts` / `charts-subpath-isolation.spec.ts`
  updated to the 108-export surface, plus proofs that apexcharts/gridstack stay
  lazy from the root and `./charts`.

Playwright (`tests/playwright/`): `charts-demo.spec.ts` (2),
`charts-curve-editor.spec.ts` (2), `charts-a11y.spec.ts` (1 axe,
raw/scoped 100%), `dashboard-builder.spec.ts` (5: compose/persist/restore,
delete confirm, view mode + edit button, keyboard move, Portuguese),
`dashboard-builder-a11y.spec.ts` (4: semantics + axe edit/view, 100%).

## Gates

| Gate | Result |
| --- | --- |
| `npm run lint` | pass (0 errors, 0 warnings) |
| `npx tsc --noEmit -p tsconfig.json` | pass (0 errors) |
| `npm run typecheck` (lib + demo) | pass (0 errors) |
| `npm run test:all` | 367 suites passed, 4277 tests passed, 26 skipped, 4303 total |
| `npm run build:prod` | pass |
| `npm run test:lib` | pass — 19 esm, 18 cjs, 74 declared targets verified |
| `npm run test:circular` | pass — no circular dependencies |
| `npm run build-storybook` | pass |
| `npm run build:demo` | pass (existing chunk-size warning only) |
| Playwright (the 5 specs above, against 8111) | 14/14 pass |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | red, pre-existing baseline: 306 `owned by 0 rows` entries (ascii/ascii-core/ascii-kit, dialogs, skeleton, context-menu, etc.); no charts/dashboard file appears in the list. Not worked around |

## Screen comparison (browser)

Live servers: owner's for-react dev server on 8111 was reused untouched (never
stopped/restarted); for-angular dev server on 8110 was started for the
comparison (`npm start` in for-angular) and stopped afterwards (port 8110 closed,
8111 still 200). for-angular `src/environments/environment.ts` stays
uncommitted and untouched; no other file was changed there. Screenshots were
kept in the job temp directory and not committed.

- React `/charts` vs Angular `/features/charts` (1280x1200): page title and
  intro, Chart family select, the option checkboxes driven by the active family
  (Smooth line / Fill area for `line`, Stack series for `bar`, Show
  legend/tooltip always), Dataset editable table (5 seeded rows, trash remove
  icons, Add Row), Live chart section, Apex bar/line/pie/radar/radial sections
  (same TailAdmin look, purple bars, accessible figure/table), curve editor
  section with interpolation select, formula input and `5 control points`
  badge — structure, copy and behavior match. Browser interaction verified:
  family switch swaps the ECharts family and the option switches; edits/adds/
  removes update both ECharts and Apex; formula `x^2` yields 21 points; no
  console/page errors.
- React `/dashboard-builder` vs Angular `/builders/dashboard` (1280x1200):
  blank/fullscreen card, Components palette (Card, Empty state) with settings
  toggle, summary strip (Columns: 4, Gap: Small, Density: Default, Layout:
  Float, Grid lines: Yes, Allow duplicates: No), grid canvas with grid lines,
  Close + Save Dashboard actions; Save persists to
  `localStorage["dashboard-builder:composition"]` and switches to view mode
  (read surface through `DecafRenderer` + floating Edit Dashboard button);
  reload restores the saved composition in view mode; Edit returns to the
  editor with the saved tiles; tile delete opens the confirm modal and removes
  the tile; keyboard move persists the new column. Layout matches Angular
  (React palette buttons stretch to the panel width because of the shared
  `w-full!` slot class; minor visual difference).

## Remaining gaps (outside this scope)

- ECharts (not Apex) main chart reactor: line series renders its default blue
  instead of the Angular primary purple, the x-axis name is clipped/not
  centred ("category" shows as "c" at the right edge), and the ECharts
  palette-aware option/axis-name styling from Angular's BaseChart is not yet
  ported into the for-react ECharts `BaseChart`/`chart-options` layer (already
  recorded in `REPORT-lane-b.md`). The Apex family renders with the design
  palette correctly.
- Lane A component-level differences recorded in `REPORT-lane-b.md`
  (`DecafSelect` clear icon colour, `DecafBadge` className wrapper) remain;
  `DecafButton` node click wiring did not block this port because the charts
  and builder flows used here are node outputs on checkboxes/selects/inputs and
  handler events verified in the browser.
- `check-program.mjs` baseline red (306 unowned files) is pre-existing and left
  as found; no row ownership was added here.

STATUS: DONE
