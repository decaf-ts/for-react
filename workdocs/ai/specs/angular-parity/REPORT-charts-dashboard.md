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

## Round 1

Date: 2027-01-01
Trigger: `workdocs/ai/specs/angular-parity/REVIEW-charts-dashboard.md` (verdict
`CHANGES REQUESTED`). Findings H1, H2, M1–M6 and L1 addressed; N1–N4 kept.

### Fixes

- **H1 — ECharts option offsets/axis name ported.**
  `src/charts/chart-options.ts` now ports the Angular constants and helpers:
  `TITLE_TOP = 4`, `LEGEND_TOP_UNDER_TITLE = 28`, `LEGEND_TOP = 24`,
  `GRID_TOP_WITH_TITLE = 76`, `GRID_TOP_WITHOUT_TITLE = 24`, `GRID_BOTTOM = 48`,
  `AXIS_NAME_GAP = 30`, `chartTitle`, `headerOffsets`, `chartLegend(config,
  selectedMode?)`, `chartGrid`, `horizontalNamedAxis`. Cartesian grids use
  `chartGrid`, the horizontal category axis uses `horizontalNamedAxis`
  (`nameLocation: "middle"`, `nameGap: 30`), the line legend uses
  `chartLegend(config, true)` (`selectedMode: true`), and bar/scatter/pie use
  `chartLegend`/`chartTitle` as in Angular. `tests/unit/chart-options.spec.ts`
  updated and extended for the title/legend/grid/axis-name offsets. On screen
  the `category` x-axis name is centred below the tick labels, matching
  Angular.
- **H2 — ECharts palette-aware option and accessible contract ported.**
  Added `src/charts/echarts-theme.ts` (`resolveEChartColorToken`, OKLCH→hex
  conversion, chain dereferencing, terminal `var(--dcf-…)` fallback) and the
  token constants `CHART_TEXT_TOKEN_CHAIN`, `CHART_BACKGROUND_TOKEN_CHAIN`,
  `CHART_GRID_TOKEN_CHAIN`, `CHART_DARK_SERIES_TOKENS`,
  `CHART_LIGHT_SERIES_TOKENS`, `CHART_SERIES_SYMBOLS` in
  `src/charts/chart.types.ts`. `src/charts/components/BaseChart.tsx` now:
  applies `applyChartPalette` per axis (`axisLabel`, `axisLine`, `splitLine`),
  background/text/title/legend colours from the token chains; resolves the
  light/dark series palette with `ensureContrast(…, 3)` in dark mode and gives
  dark/forced series distinct `lineStyle.type` dashes, `symbol`, `showSymbol`
  and `itemStyle.decal` (pie points get per-slice colour/decal); uses
  `CanvasText`/`Canvas`/`GrayText` and enables `aria.decal.show` under
  `forced-colors: active`; sets `animation: false` under
  `prefers-reduced-motion: reduce`; adds the accessible contract matching
  Angular: `role="img"` canvas with translated `aria-label` and `aria-details`,
  a visually hidden captioned table (all fields, at most
  `CHART_TABLE_ROW_LIMIT = 200` rows with a translated truncation note),
  polite `role="status"` live region for loading/load-error/empty, and
  `DecafEmptyState` on empty/failed loads. Added props
  `node`/`locale`/`uid`/`enableDarkMode`/`theme`/`refreshing`/`handlers`/`events`
  and `chartErrorEvent`/`configChangedEvent` emissions; exported `chartTheme`.
  New tests in `tests/unit/base-chart.spec.tsx` cover the table/aria-details/
  status link, table updates, empty state, 200-row truncation, forced-colors
  series patterns/decal, dark palette contrast ≥ 3:1 with patterned series,
  reduced-motion animation off and theme override. Integration and Playwright
  specs updated for the new translated ECharts label/capitalised chart names.
- **M1 — Curve editor palette-resolved colours.**
  Added `src/charts/curve-editor-theme.ts` (`curveEditorTheme` with the Angular
  `root`, `chart`, `curveColor`, `handleFill`, `handleStroke` chains for
  light/dark and their types) and `src/charts/public-api.ts` exports.
  `CurveEditor.tsx` dropped `CURVE_COLOUR = "#3880ff"`; it resolves
  curve/handle fill/handle stroke per palette via `resolveEChartColorToken`
  (new `enableDarkMode` prop defaulting true), uses the theme root/chart
  classes and ticks after mount for the computed style. New tests in
  `tests/unit/curve-editor.spec.tsx` prove the light chain fallbacks and the
  dark resolved hex colours.
- **M2 — Dashboard palette button width.** Wrapped the palette drag entry in
  `DecafBuilderDashboard.tsx` with `w-fit` around the `w-full!` button; the
  rendered palette buttons now measure **92×36** (x=297, y=172) at 1280 and
  **92×36** at 375, matching Angular's 92×36. Theme stack regenerated and
  committed (`demo/theme-stack/{tailwind,main}.css`, `src/assets/theme-stack.css`).
- **M3 — Settings toggle position.** Wrapped the palette settings toggle in an
  `inline-flex` span so the `ml-auto!` slot applies to the inner button; the
  toggle now renders at 24×28 at x=432, y=113 (1280) and x=167, y=113 (375),
  next to the "Components" heading and identical to Angular.
- **M4 — Curve controls single row.** `demo/components/ChartCurveControls.tsx`
  wraps `DecafSelect` in the `interpolation` wrapper and `DecafInputField` in
  the `formula` wrapper instead of putting width classes on the fragment-root
  fields. At 1280 the three controls sit on one row: select **224×62** (x=318,
  y=3689), input **507×62** (x=554, y=3689), badge **105×36** (x=1073, y=3715),
  matching Angular's measured 224×62 / 507×62 / 105×36 row. At 375 both React
  and Angular stack select/input/badge the same way (select 224×62, input
  245×36, badge 105×36; verified side by side).
- **M5 — check-program baseline owner ticket.** Opened
  `workdocs/ai/artifacts/TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`
  with reproduction command, exit 1, 306 `owned by 0 rows` lines, the observed
  categories (`src/ascii*`, `src/lib/components/{context-menu,dialog,dialog-section,skeleton}`)
  and suggested fix. The gate remains red on the untouched baseline; the
  ticket now owns it.
- **M6 — apexcharts license documented.** `src/charts/README.md` now states
  apexcharts is a proprietary dual-license model, not OSI-approved, and quotes
  the `LICENSE.md` terms summarized below (no legal opinion). Compatibility
  paragraph and License section updated.
- **L1 — Consumer skill catalog regenerated (uncommitted).**
  `node skills/decaf-react-ui/scripts/build.mjs` wrote
  `skills/decaf-react-ui/api.json` (117 entries), `INDEX.md` and 95 component
  guides; `scripts/check.mjs` passed 117 components. The regenerated `skills/`
  tree stays uncommitted as instructed.
- **N1–N4** kept unchanged (`DecafBuilderDashboardComponent` submit name,
  `listenEvent` forwarding note, `export` before decorators, `CurveEditor`
  `forwardRef`).

### apexcharts license terms (quoted from `node_modules/apexcharts/LICENSE.md`; summary only, not legal advice)

`LICENSE.md` begins: "ApexCharts is offered under a **dual-license model**".
It is a proprietary license, not an OSI-approved open-source license.

- **Community License (Free)**: "For individuals, and for organizations,
  including non-profits and educational institutions, whose **annual revenue,
  operating budget, funding, or equivalent financial resources are less than
  $1 million USD** (from February 1, 2027; $2 million USD until then),
  including any parent, affiliate, or entity under common control." Not
  allowed: "Use by companies or entities at or above $1M in annual revenue,
  budget or funding (from February 1, 2027)", "Use in competing charting
  products", "Sublicensing under different terms", and "Shipping it inside a
  product you distribute to customers, or a hosted product where users build,
  customize, or configure charts, which needs the OEM License below whatever
  your size, unless it is a free open-source project". The text adds: "By
  using ApexCharts under this license, you confirm that **you qualify as a
  Small Organization**."
- **Commercial License (Paid)**: "The Commercial License applies to every paid
  plan: Community + Commercial, Pro, Premium and OEM." "Pro and Premium are
  priced per developer". Not allowed: "Redistribution in toolkits, SDKs, or
  platforms", "Selling or licensing the same product to multiple customers,
  which is redistribution and needs the OEM License below", "Use by unlicensed
  developers", "Competing charting products".
- **OEM / Redistribution License (Paid)**: "Required if you ship ApexCharts
  inside a **product you distribute** to customers or other developers, or
  inside a **hosted product where users build, customize, or configure
  charts**, such as: No-code dashboards, Developer platforms, Embedded BI
  tools, SDKs." "**Developer licenses are purchased separately.**" Redistribution
  rights cover "one application or product"; "OEM **not required** for a
  hosted app that only shows predefined charts, which users **cannot** build,
  customize, or configure."
- **Open-Source Projects (Free)**: exempt when maintained by individuals or a
  qualifying small organization, "The whole project is released under an
  [OSI-approved license](https://opensource.org/licenses), and its source code
  is publicly available", "It is distributed free of charge", neither the
  project nor anyone acting for it sells paid editions/features/licenses/hosted
  versions, and it is not a competing charting library. Conditions: "ApexCharts
  stays under this license. Keep this license file, or a link to it, with any
  copy you redistribute, and do not present ApexCharts as covered by your
  project's license."; "Premium features are not included, and they show the
  trial watermark without a valid key."; "If the project stops qualifying, for
  example when a paid edition launches, the OEM License applies from that
  point."
- **License Acceptance**: "By installing ApexCharts (e.g., via `npm install
  apexcharts`), you are agreeing to the applicable license based on your
  usage: Community License (if under $1M … from February 1, 2027), Commercial
  License (if at or above $1M … from February 1, 2027), OEM License (if you
  distribute a product containing it, or host one where users build charts,
  unless it qualifies as an Open-Source Project)."

Full license: `https://apexcharts.com/license` (and
`node_modules/apexcharts/LICENSE.md`). This report and the README only
summarize those terms and give no legal opinion.

### Screen comparison — Round 1 (browser, live)

Owner's for-react dev server on 8111 was reused untouched (never
stopped/restarted); for-angular dev server on 8110 was started with `npm start`
(8110 did not answer) and its process stopped afterwards (8110 closed, 8111
still 200). for-angular `src/environments/environment.ts` stayed untouched and
uncommitted. Screenshots/measurements kept in the job temp directory and not
committed. **24 captures** (16 page captures + 8 curve-editor captures): React `/charts` vs Angular `/features/charts` and
React `/dashboard-builder` vs Angular `/builders/dashboard`, light and dark,
viewport 1280×1000/1200 and 375×812; 0 console errors and 0 page errors.

- Charts light 1280: title "Live chart", legend under title, centred x-axis
  name, purple palette line, 6 accessible chart tables (5 Apex + 1 ECharts) —
  visually matches Angular (`react-charts-light-1280.png` vs
  `angular-charts-light-1280.png`). Dark 1280: dark chart surface, themed grid
  and axes, dashed/patterned purple series matching Angular
  (`react-charts-dark-1280.png` vs `angular-charts-dark-1280.png`).
- Curve editor light/dark 1280 and 375: palette-resolved purple curve/handles
  (no literal `#3880ff`), controls one row at 1280 (`react-curve-light-1280.png`
  vs `angular-curve-light-1280.png`, `react-curve-dark-1280.png` vs
  `angular-curve-dark-1280.png`), identical stacking at 375
  (`react-curve-light-375.png` vs `angular-curve-light-375.png`).
- Dashboard builder light/dark 1280 and 375: palette buttons 92×36 (M2 fixed),
  settings toggle 24×28 next to heading (M3 fixed); dimensions equal Angular on
  both widths. React `/dashboard-builder` screenshots:
  `react-builder-light-1280.png`, `react-builder-dark-1280.png`,
  `react-builder-light-375.png`, `react-builder-dark-375.png` vs Angular
  `angular-builder-*`.

### Gates — Round 1

| Gate | Result |
| --- | --- |
| `npm run lint` | pass (0 errors, 0 warnings) |
| `npx tsc --noEmit -p tsconfig.json` | pass (0 errors) |
| `npm run typecheck` (lib + demo) | pass (0 errors) |
| `npm run test:all` | 367 suites passed, 4288 tests passed, 26 skipped, 4314 total |
| `npm run build:prod` | pass |
| `npm run test:lib` | pass — 19 esm, 18 cjs, 74 declared targets verified |
| `npm run test:circular` | pass — no circular dependencies |
| `npm run build-storybook` | pass |
| `npm run build:demo` | pass (existing chunk-size warning only) |
| Playwright (5 specs above, against 8111) | 14/14 pass; axe charts/edit/view 100% raw and scoped, 0 unexpected |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 1, 306 `owned by 0 rows` baseline; owned by `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md` |

Built `./charts` runtime surface is now **115** exports (previous 108 + 7:
`CHART_BACKGROUND_TOKEN_CHAIN`, `CHART_GRID_TOKEN_CHAIN`,
`CHART_SERIES_SYMBOLS`, `CHART_TEXT_TOKEN_CHAIN`, `chartTheme`,
`curveEditorTheme`, `resolveEChartColorToken`); packaging and isolation specs
updated to 115 and `test:lib` re-verified.

### Carried differences (not waived)

The former "Remaining gaps" items are now resolved: ECharts main chart palette,
axis-name placement and curve editor colour are ported (H1/H2/M1) and verified
on screen. Lane A shared-component notes recorded in `REPORT-lane-b.md`
(`DecafSelect` clear icon colour, `DecafBadge` className wrapper) remain
documented in that report; N1–N4 above remain as noted. No parity gap from this
review is waived as outside scope.

STATUS: ROUND1 DONE
