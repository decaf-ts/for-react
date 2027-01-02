# Review: for-react charts (apex) and dashboard builder

Date: 2027-01-01
Reviewer: independent review, clean context
Commit reviewed (`DECAF-895_newForReact`): `f2501ad` (diff `050abbc..f2501ad`), against
`workdocs/ai/specs/angular-parity/REPORT-charts-dashboard.md` and `../for-angular` (read-only
reference). Skills applied: `code-reviewer` (rules/universal + languages/typescript) and
`decaf-react` (and its `references/verification.md` gate chain).

## How verified

- Source read: `src/charts/{apex-options,apex-config,chart-options,chart.types,chart-config.models,public-api,register-charts}.ts`,
  `src/charts/components/{ApexChart,BaseChart,CurveEditor}.tsx`, `src/charts/components/theme.ts`,
  `src/charts/hooks/useECharts.ts`, `src/builders/dashboard/*`, `src/builders/{public-api,register-builders}.ts`,
  `demo/models/{ChartsPageModel,BuilderDashboardModel}.ts`, `demo/handlers/{ChartsHandler,BuilderDashboardHandler}.ts`,
  `demo/components/{ChartControls,ChartFamily,ChartCurveControls}.tsx`, `demo/dashboard-palette.ts`,
  `package.json`, `package-lock.json`, and the Angular counterparts under `../for-angular/src/charts/**`,
  `../for-angular/src/builders/dashboard/**`, `../for-angular/src/app/{models,handlers,components}/**`.
- Mechanical port check: token-normalized comparison of `apex-options.ts`, `apex-config.ts`,
  `components/theme.ts`, `builders/dashboard/{theme,types,utils}.ts` against for-angular — identical
  except import paths, the `ModelArg` import split and the `export`-before-decorator move in
  `apex-config.ts` / `chart-config.models.ts` (intentional for react-docgen; `tsc`, lint and
  Storybook pass).
- Browser side by side via Playwright (Chromium) against the owner's for-react demo on `8111`
  (never stopped) and for-angular on `8110` (started with `npm start` because 8110 did not answer;
  stopped afterwards, 8110 closed and 8111 still 200): `/charts` vs `/features/charts` and
  `/dashboard-builder` vs `/builders/dashboard`, 1280x1200 and 375x900, light and dark, plus a
  3600/5200-tall capture for the Apex, curve editor and lower sections. Console errors 0 and page
  errors 0 on all 16 captures. Screenshots kept in the job temp dir, not committed.
- DOM measurement on both servers for the palette buttons, the palette toggle, the curve controls
  row and the ECharts canvas styles.
- Gates re-run (exact results in "Gates").
- Playwright: the 5 specs named in the report (`charts-demo`, `charts-curve-editor`, `charts-a11y`,
  `dashboard-builder`, `dashboard-builder-a11y`) run against 8111 — 14 passed.

## Verified as matching

- **Dependencies**: `apexcharts@^8.9.1` and `gridstack@^14.0.0` declared in `peerDependencies`
  (both in `peerDependenciesMeta` as `optional: true`) and in `devDependencies`, same shape as
  `echarts` and as for-angular's `package.json`; `package-lock.json` carries the root entries,
  the peer metadata and the resolved packages (`apexcharts@8.11.0` + `apex-commons@0.13.1`,
  `gridstack@14.2.0`). `npm ls apexcharts gridstack` resolves both at the declared ranges.
- **Lazy loading**: no runtime static import of either peer (`grep` over `src/` finds only
  `import type`); `src/charts/components/ApexChart.tsx:408` uses `await import("apexcharts")` and
  `src/builders/dashboard/DecafBuilderDashboard.tsx:239` uses `import("gridstack")`. The built
  artifacts keep both lazy from the root and `./charts` (CJS require.cache and ESM
  `registerHooks` probes in `tests/integration/charts-subpath-isolation.spec.ts`), and `test:lib`
  imports `./builders` in ESM and CJS without evaluating the DOM engine.
- **Apex component parity** (read + screen): `ApexChart.tsx` mirrors `DcfApexChartComponent` —
  props (`operation`, `config`, `dataset`, `datasetQuery`, `data`, `colors`, `height`), lazy load,
  palette resolution (probe span + 1x1 canvas, `--text-*` tiers, fallbacks), figure/table/status
  contract (`role="figure"`, `aria-details`, sr-only table capped at `CHART_TABLE_ROW_LIMIT = 200`,
  translated caption/status), `DecafEmptyState` on empty/failed load, `CREATE`/`UPDATE` form,
  in-place `updateOptions`, rebuild on locale or bounded-axis change, `ResizeObserver` refit,
  `configChangedEvent`/`chartErrorEvent`, theme override. On screen the Apex bar, line, pie,
  radar and radial sections match Angular at 1280 and 375, light and dark (palette purple bars,
  dark series, accessible figures).
- **Dashboard builder runtime** (read + screen + Playwright): palette from the shared
  `@dashcomponent()` catalog, click-to-add, drag-in (`dropped`, duplicate toast, `dash_` brand
  guard), duplicates policy pruning, settings panel (gap/columns/density/layout/grid lines/
  duplicates) applying through the GridStack APIs, summary strip, keyboard move/resize, tile
  delete confirm through `presentModalConfirm` (`ionModalWillDismiss` role listener), save
  payload shape (one-based `DashDocument`, `serializeDocument`), whole-dashboard delete flow,
  view surface through `DecafRenderer` + floating edit button, restore with unregistered-tag
  whitelist, `gridEpoch` re-run after the async engine load, cleanup with `offAll`/`destroy` and
  cancelled async load. Theme slots byte-identical to Angular; `types`/`utils` identical.
- **Demo routes**: `/charts` and `/dashboard-builder` are model routes (`isCrud: false`, menu
  label/icon, `page: { card: "blank", fullscreen: true }` for the builder) ported from
  `../for-angular/src/app/{models,handlers,AppRoutes.ts}`; `/charts` upper sections (title,
  intro, Chart family, option switches, Dataset table, Add Row, Live chart heading, Apex
  sections) match at 1280 and 375, light and dark; `ChartsHandler`/`BuilderDashboardHandler`
  drive the nodes through `setInput`; old `demo/pages/{ChartsPage,DashboardBuilderPage}.tsx`
  removed and their CSS blocks dropped.
- **Tests**: no `.skip`/`.only`/`xit`; the rewritten specs keep the axe gate (95% raw and scoped,
  ≤1 known shell violation, skip only when axe-core is unresolvable); 14/14 Playwright pass;
  new Jest specs cover the Apex contract (11), builder contract (14), 54 option/config tests and
  the demo model routes.

## Findings

### High

- **H1 — ECharts option builders are not ported from Angular (owner-required parity).**
  `src/charts/chart-options.ts:140-162` (`cartesianFragments`) uses `top: config.title ? 56 : 24`,
  `bottom: 40`, `legend: { show, top: 24 }` and no axis-name placement; Angular
  `../for-angular/src/charts/components/echarts/chart-options.ts:31-111` pins the title
  (`TITLE_TOP = 4`), moves the legend under the title (`LEGEND_TOP_UNDER_TITLE = 28`), sizes the
  grid (`GRID_TOP_WITH_TITLE = 76`, `GRID_BOTTOM = 48`), centers the horizontal axis name
  (`horizontalNamedAxis`: `nameLocation: "middle"`, `nameGap: 30`) and passes `selectedMode: true`
  for the line legend (`chartLegend(config, true)`). Verified on screen: React x-axis name
  `category` is clipped at the right edge of the canvas (only "ca" visible) and not centred;
  Angular renders it centred under the tick labels with room below the axis
  (`react-charts-desk-light.png` vs `angular-charts-desk-light.png`). The Lane B title/legend
  overlap report is the same missing offset block.
- **H2 — ECharts `BaseChart` lacks the palette-aware option and the accessible contract
  (owner-required parity).** `src/charts/components/BaseChart.tsx:160-218` applies
  `buildChartOption(...)` directly through `useECharts` (`src/charts/hooks/useECharts.ts:112-117`)
  with no palette pass, and renders `<div role="img" aria-label>` with no `aria-details`, no
  sr-only data table, no status region and no empty state. Angular
  `../for-angular/src/charts/components/echarts/chart/chart.component.ts:435-470` (`paletteOption`)
  merges per-axis text/line/split colours from `--dcf-color-*` chains, resolves the series palette
  from `CHART_LIGHT_SERIES_TOKENS` / `CHART_DARK_SERIES_TOKENS` (with dark contrast and dashed
  patterned series), honors forced-colors and reduced-motion, and its template
  (`chart.component.html:15-75`) carries `aria-details`, the status span, the capped table and
  the empty state. Verified on screen: React line chart renders ECharts' default blue, has no
  dark chart surface/palette in dark mode (`react-charts-tall-dark.png`) and no dark series
  pattern; Angular renders the primary purple line, a dark panel with themed axes and dashed dark
  series. The report's "Remaining gaps (outside this scope)" does not waive the owner's parity
  requirement.

### Medium

- **M1 — Curve editor curve colour is hardcoded, not palette-resolved (owner-required parity).**
  `src/charts/components/CurveEditor.tsx:125` `CURVE_COLOUR = "#3880ff"` feeds the line and handle
  stroke at `:406` and `:441-442`; Angular resolves `curveEditorTheme.curveColor` through
  `resolveEChartColorToken` per palette
  (`../for-angular/src/charts/components/echarts/curve-editor/curve-editor.component.ts:881-893`).
  Verified on screen: React curve is blue, Angular purple, in light and dark.
- **M2 — Dashboard builder palette buttons stretch to the panel width.** On 1280 the React
  palette buttons measure 206px (full grid column); Angular's measure 92px (content width)
  (`react-dash-desk-light.png` vs `angular-dash-desk-light.png`; measured on both servers). Root
  cause: React wraps each entry in a block `<div className={theme.paletteDrag}>`
  (`src/builders/dashboard/DecafBuilderDashboard.tsx:1355-1377`) around `DecafButton`, whose
  `paletteItem` slot carries `w-full!` (`src/builders/dashboard/theme.ts:345-347`), while Angular
  puts the drag class on the `ngx-decaf-button` host (`display: flex`), so the inner button
  shrinks to content. The report lists this as a "minor visual difference"; parity is required.
- **M3 — Palette settings toggle is anchored differently.** React renders the gear at the far
  right of the palette header (`ml-auto!` applies to the button, which is the flex item:
  `DecafBuilderDashboard.tsx:1270-1286`, `theme.ts:349`); Angular renders it next to the
  "Components" heading because the class lands on the inner button while the component host is
  the flex item. Visible at 1280 and 375 on both palettes.
- **M4 — Curve controls row wraps into three lines in React.** `demo/components/ChartCurveControls.tsx:57-92`
  applies `w-56` (`interpolation`) and `block min-w-56 flex-1` (`formula`) to `DecafSelect` /
  `DecafInputField`, whose React implementations return the label and the control as siblings of
  a fragment (`src/lib/components/form-elements/select/DecafSelect.tsx:717-748`; the same shape in
  `DecafInputField.tsx:317-320`), so `w-56` lands on both the label and the combobox and the
  `flex flex-wrap` row splits: label+select+label row, formula row, badge row. Measured children
  in Angular: select 224x62, input 507x62, badge 105x36 on one row; React spreads the same
  controls across three rows (`react-charts-bottom.png` vs `angular-charts-bottom.png`). The
  report's "structure, copy and behavior match" does not hold for this section.
- **M5 — `check-program.mjs` is red and no open owner ticket covers it.** Exit 1 with 306
  `owned by 0 rows` entries (`src/ascii*`, `src/lib/components/{dialog,dialog-section,skeleton,context-menu}`);
  none of the new charts/builders-dashboard files appears in the list. Open artifacts in
  `workdocs/ai/artifacts/` are `HANDOFF-31-12-2026-01-demo-css-parity.md` and
  `TICKET-31-12-2026-02/03`; none mentions `check-program` or the unowned paths. The root
  `AGENTS.md` governance ("Baseline test failures are owned and fixed, not carried"; a tree-wide
  owner ticket must exist) is therefore not satisfied — the baseline is pre-existing but
  unowned.
- **M6 — apexcharts 8 is proprietary dual-licensed and the docs do not say so.** `apexcharts@8.11.0`
  ships `LICENSE.md` with a Community license free only to organizations under $1M revenue
  (from 2027-02-01), paid Commercial/Pro/Premium tiers, and an OEM/redistribution license
  required to ship it inside a distributed product, SDK or dashboard/chart builder (free open
  source projects exempt). `src/charts/README.md:34,313` says only "own license (see its
  `LICENSE.md`)", and the report only notes it "ships its own LICENSE.md (not vendored)". The
  dependency declaration itself matches Angular and the owner's authorization, but the README
  and report should state the non-OSI terms, the revenue threshold and the OEM/redistribution
  condition so consumers and the distribution decision are informed.

### Minor / notes

- **L1 — Consumer skill catalog not regenerated.** `skills/decaf-react-ui/INDEX.md:127-134` lists
  only the ECharts `charts` entries and the legacy `RgxDashboard` / `RgxModelBuilder`; the new
  Apex family and `DecafBuilderDashboard` are absent from `INDEX.md` and `api.json`
  (`documents leaves with the component` rule). `TICKET-31-12-2026-03` covers the `./builders`
  entry and model builder only, not the Apex/dashboard additions.
- **N1 — Submit payload component name differs.** `DecafBuilderDashboard.tsx:1054-1061` emits
  `component: "DecafBuilderDashboardComponent"`; Angular emits `'DcfBuilderDashboardComponent'`
  (`builder-dashboard.component.ts:488-497,558-567`). Handlers keyed on the name would see a
  different value. Low risk (the demo handler ignores it).
- **N2 — `listenEvent` forwarding.** Angular's ECharts/Apex `handleEvent` forwards every
  non-submit renderer event to `listenEvent`; React only emits `onListenEvent` on cancel
  (`ApexChart.tsx:326-333`). Accepted as component-contract parity note.
- **N3 — `export` on its own line before decorators** (`chart-config.models.ts:37-40` and the
  other three models, `apex-config.ts`) is unusual but intentional for react-docgen, compiles and
  passes the gates. Note only.
- **N4 — Pre-existing, out of scope**: `CurveEditor` still uses `forwardRef`
  (`src/charts/components/CurveEditor.tsx:134`) against the repo's "React 19 ref prop" rule; not
  changed by this commit.

## Gates (re-run, not taken from the report)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run typecheck` (lib + demo) | exit 0 |
| `npm run test:all` | exit 0 — 367 suites passed, 4277 passed, 26 skipped, 4303 total |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 19 esm, 18 cjs and 74 declared targets verified |
| `npm run test:circular` | exit 0 — no circular dependency |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 1 — 306 `owned by 0 rows` (see M5) |
| Playwright (`charts-demo`, `charts-curve-editor`, `charts-a11y`, `dashboard-builder`, `dashboard-builder-a11y` against 8111) | 14 passed |

The report's gate counts match the re-run for lint, tsc/typecheck, `test:all`, `build:prod`,
`test:lib`, `test:circular` and Playwright; its `check-program.mjs` row is accurate about the
306 entries but misses the missing owner ticket (M5).

## Verdict

`CHANGES REQUESTED` — the Apex component port, dashboard builder runtime, dependency
declarations, lazy loading, demo routes and gates are sound, and the Apex sections match Angular
on screen. But the owner-required ECharts parity gaps are real and verified on screen (H1 axis
name clipped and title/legend offsets missing; H2 default blue series, no palette-aware option
and no accessible table/status/empty state), the curve editor colour is hardcoded (M1), three
visible layout differences remain on the charts and dashboard screens (M2–M4), the
`check-program.mjs` baseline red has no open owner ticket (M5), and the apexcharts license terms
are not documented (M6).

STATUS: DONE

## Round 2

Date: 2027-01-01
Reviewer: independent review, clean context
Commit reviewed (`DECAF-895_newForReact`): `d5182cc` (incremental diff `41fe07f..d5182cc`) against
the round 1 findings above and `../for-angular` (read-only). Round 1 report section read:
`workdocs/ai/specs/angular-parity/REPORT-charts-dashboard.md` ("Round 1").

### How verified

- Diff read: `src/charts/chart-options.ts`, `src/charts/chart.types.ts`,
  `src/charts/echarts-theme.ts`, `src/charts/curve-editor-theme.ts`,
  `src/charts/components/{BaseChart,CurveEditor,theme}.tsx`, `src/charts/public-api.ts`,
  `src/builders/dashboard/DecafBuilderDashboard.tsx`, `demo/components/ChartCurveControls.tsx`,
  `demo/theme-stack/*`, `src/assets/*`, `src/charts/README.md`, the new ticket, and the added
  tests. Mechanical check: `resolveEChartColorToken` and `curveEditorTheme` match the Angular
  sources; `applyChartPalette` and `ensureContrast` in `BaseChart.tsx:227-342` match Angular
  `chart.component.ts:435-530`; `chart-options.ts` constants/helpers (`TITLE_TOP = 4`,
  `LEGEND_TOP_UNDER_TITLE = 28`, `GRID_TOP_WITH_TITLE = 76`, `GRID_BOTTOM = 48`,
  `AXIS_NAME_GAP = 30`, `horizontalNamedAxis`, `chartLegend(config, true)` for line) match
  `../for-angular/src/charts/components/echarts/chart-options.ts`.
- Browser side by side via Playwright (Chromium): for-react `8111` (owner's server, untouched) and
  for-angular `8110` (started with `npm start` because 8110 did not answer; stopped afterwards,
  8110 closed and 8111 still 200). `/charts` vs `/features/charts` and `/dashboard-builder` vs
  `/builders/dashboard`, 1280x1200 and 375x900, light and dark, plus 3600-tall and 5200-tall
  captures for the Apex sections and the curve editor. Console errors 0 and page errors 0 on all
  16 captures. Screenshots kept in the job temp dir, not committed.
- DOM measurement on both servers: palette buttons, palette toggle, curve controls row.
- Gates re-run (exact results in "Gates"); Playwright 5 specs 14/14.

### Findings re-checked

- **H1 fixed**: option offsets and axis-name placement ported. On screen the ECharts `category`
  x-axis name is centred below the tick labels at 1280 (light and dark) and matches Angular;
  `chart-options.spec.ts:95-196` asserts `title.top: 4`, `legend.top: 28/24`,
  `selectedMode: true`, `grid.top: 76/24`, `grid.bottom: 48`, `nameLocation: "middle"`,
  `nameGap: 30`.
- **H2 fixed**: `echarts-theme.ts` (`resolveEChartColorToken`, OKLCH→hex) + `applyChartPalette`
  ported; `BaseChart` builds the palette option and the accessible contract. On screen the line
  series is the primary purple in light and the dashed purple on the dark chart surface with
  themed axes/split lines in dark, matching Angular at 1280 and 375. The figure keeps
  `role="img"`, `aria-label`, `aria-details` to the capped (`CHART_TABLE_ROW_LIMIT = 200`)
  captioned table, the polite status region and `DecafEmptyState`; `base-chart.spec.tsx` and
  `charts-a11y` (axe 100% raw/scoped) cover them.
- **M1 fixed**: `CURVE_COLOUR` removed; `curveEditorTheme` chains resolved per palette through
  `resolveEChartColorToken`. On screen the curve and handle strokes are purple in light and dark,
  matching Angular (`react-charts-bottom.png` vs `angular-charts-bottom.png`).
- **M2 fixed**: measured at 1280 and 375 on both servers — palette buttons 92x36 (Card) and
  141x36 (Empty state) in React and Angular alike (was 206px full width). Root fix: `w-fit` on
  the palette drag wrapper (`DecafBuilderDashboard.tsx:1399`), theme stack regenerated with
  `.w-fit` (`demo/theme-stack/{global,main}.css`).
- **M3 fixed**: measured palette settings toggle 24x28 at x=432, y=113 (1280) and x=167, y=113
  (375) in both apps — next to the "Components" heading. Root fix: `inline-flex` wrapper
  (`DecafBuilderDashboard.tsx:1307`).
- **M4 fixed**: measured 1280 curve controls on one row — 224x62 / 507x62 / 105x36 in React and
  Angular alike; at 375 both stack select 224x62, input 245x62, badge 105x36. Root fix: width
  wrappers around `DecafSelect` / `DecafInputField` (`demo/components/ChartCurveControls.tsx:57-77`).
  Visual match confirmed in the 5200-tall captures.
- **M5 fixed (ticket opened)**: `workdocs/ai/artifacts/TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`
  is committed in `d5182cc`, carries the reproduction command (exit 1, 306 `owned by 0 rows`),
  the observed categories, the suggested fix and the resolution/move-to-`.history` rule; the
  gate stays red on the untouched baseline (exit 1, 306 lines, unchanged) and is now owned.
- **M6 fixed**: `src/charts/README.md:23-37,340-378` now states apexcharts is a proprietary
  dual-license model, not OSI-approved, and summarizes the Community revenue threshold
  (USD 1M from 2027-02-01, USD 2M until then), the Commercial tiers, the OEM/redistribution
  condition and the open-source exemption, pointing at the package `LICENSE.md`; no legal
  opinion claimed.
- **L1 fixed (uncommitted by instruction)**: `skills/decaf-react-ui/` regenerated — `INDEX.md`
  now lists `DecafBuilderDashboard` (line 118) and all ten `Apex*` components (lines 137-146) plus
  the updated ECharts not-for hints; `api.json` and `components/` updated. The `skills/` tree
  stays untracked as in the previous rounds.
- **N1–N4**: unchanged as reported; they remain notes only (submit payload `component` name,
  non-submit `listenEvent` forwarding, `export`-before-decorator formatting, pre-existing
  `CurveEditor` `forwardRef`).

### New code check

- No new test removed or weakened: new `base-chart.spec.tsx` cases cover the aria-details link,
  table updates, empty state, 200-row truncation, forced-colors decals, dark 3:1 contrast with
  patterned series and reduced motion; `curve-editor.spec.tsx` and `chart-options.spec.ts` add
  palette and offset assertions; export-count assertions moved 108 -> 115 with the new public
  symbols (`chartTheme`, `curveEditorTheme`, `resolveEChartColorToken`, token chains,
  `CHART_SERIES_SYMBOLS`).
- No new `any`/`@ts-ignore`/`eslint-disable`, no unsafe HTML, no hardcoded palette hex in the
  chart path (colours come from token chains; the `#ffffff` handle fill is gone).
- `git status`: only the pre-existing `AGENTS.md` and
  `workdocs/ai/skills/decaf-react-component/SKILL.md` modifications plus the untracked `skills/`
  remain outside the commit.

### Gates (re-run)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run typecheck` (lib + demo) | exit 0 |
| `npm run test:all` | exit 0 — 367 suites passed, 4288 passed, 26 skipped, 4314 total |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 19 esm, 18 cjs and 74 declared targets verified |
| `npm run test:circular` | exit 0 — no circular dependency |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 1 — 306 `owned by 0 rows`, owned by `TICKET-01-01-2027-01` (M5) |
| Playwright (`charts-demo`, `charts-curve-editor`, `charts-a11y`, `dashboard-builder`, `dashboard-builder-a11y` against 8111) | 14 passed |

### Verdict (Round 2)

`APPROVED` — every round 1 finding is fixed and verified on screen in light and dark at 1280 and
375 (ECharts palette/axis/accessible contract, curve editor colours and single-row controls,
dashboard palette button width and toggle placement), the `check-program.mjs` baseline red is
owned by a committed ticket, the apexcharts license terms are documented, the consumer skill
catalog is regenerated, and all gates except the ticketed pre-existing baseline are green.

STATUS: ROUND2 DONE
