# Lane B parity report — secondary entries and their demo pages

Date: 2026-12-31
Branch: `DECAF-895_newForReact`
Prompt: ai-memory `prompts/fr-parity-lanes.md` (page_id `01a2ce24-f955-7082-b4af-c8aa6c1ddb57`, not
truncated), base task `prompts/fr-parity-rest-s1.md` plus
`prompts/fr-parity-rest-s1-addendum.md`.

Scope of this lane: `src/charts`, `src/code-editor`, `src/cron`, `src/math`, `src/calendar`,
`src/gantt`, `src/barcode` and their demo pages. Reference: `../for-angular` (read-only). Compared
on screen against Angular 8110 (authenticated as `demo` / `Demo@1234`, routes under `/features/*`)
and for-react 8111, 1280 x 900 light and dark, 375 x 812 light. Servers 8110 and 8111 were reused
and left running; no storybook was started; no screenshots committed.

## Summary

The Angular lane B demo routes are model-driven: every page is a `*PageModel` class rendered by the
default page, with a `*Handler` class driving it. The for-react demo pages were bespoke
`demo/pages/*Page.tsx` components. Two routes were converted to the Angular model-handler pattern
and verified on screen; the remaining five are compared and their concrete differences listed
below.

## Completed batches

| Entry | Commit | What changed | Verified |
| --- | --- | --- | --- |
| math | `14a24bc` | `demo/models/MathPageModel.ts` + `demo/handlers/MathHandler.ts` ported from Angular (same layout, buttons, badges, compute-engine evaluation with the rendered node handles); route now `model:` + `isCrud: false`; `registerMathComponents()` at demo boot; old `demo/pages/MathPage.tsx` removed; `demo-shell.spec.tsx` accepts lazy model-loader routes; `withPageShell` leaves default-page model routes unwrapped (the library `DecafPage` carries its own Ionic page and card) | 1280 light/dark and 375 light screenshots match Angular `/features/math`: card title, framed controls section, MathLive field, Clear + example buttons, framed output section with LaTeX and Result badges. Input-event path verified: dispatching `input` `x+1` updates LaTeX `x+1` and Result `x + 1`. `math-input` / `math-contract` / `math-ssr` / `math-packaging` specs pass; `tsc` and eslint pass |
| barcode | `4481814` | `demo/models/BarcodePageModel.ts` + `demo/handlers/BarcodeHandler.ts` ported from Angular (payload textarea, symbology select, scale range, preview barcode, translated character count, reset) with the React DOM selector equivalents (`[&>section>div.dcf-grid]`, `[&>section>div.dcf-grid+div.dcf-grid]`), `md:w-80!` panel width and the translated count overrides; route now `model:` + `isCrud: false`; `registerBarcodeComponents()` at demo boot; `tests/integration/barcode-demo.spec.tsx` rewritten against the route model; theme stack rebuilt and committed | 1280 light screenshots match Angular `/features/barcode-model`: intro width (68ch), 320px controls panel, preview panel min-height 80, purple range thumb/fill, `4×` readout, centered barcode and `15 characters encoded`. Verified in browser and in Jest: payload change updates SVG + count, symbology change to `qrcode` changes the SVG, blank payload clears barcode and count. `tsc`, eslint and the rewritten spec pass |

## Cross-lane blocker: model-route button clicks do nothing in React

`@uionclick(() => Handler)` resolves to the node `handleClick` callback
(`src/lib/engine/render-tree.ts:265-266`, `invokeClick` at `:460-500`), but `DecafButton`
(`src/lib/components/button/DecafButton.tsx:220-231`) never calls `node.handleClick` nor emits
`clickEvent` (its README has no node/click contract). In Angular the engine replaces the component's
`handleClick` and forwards the click (`../for-angular/src/lib/engine/NgxRenderingEngine.ts:1692-1695`,
`button.component.ts:216-285`). Observed on screen on 8111: Math **Clear**, **Quadratic
Expression**, **Fractions**, **Definite Integral** and Barcode **Reset** do nothing; the handler
`handleClick` never runs. `src/lib` is Lane A's scope, so this was not changed here. Every Angular
model route in this lane uses `ngx-decaf-button` with `@uionclick`, so button parity for all lane B
pages depends on this wiring (component calls `node.handleClick(event)` and/or emits `clickEvent`
on click).

## Entry-level differences that belong to Lane A (`src/lib`), not fixed here

| Where | Difference |
| --- | --- |
| `DecafBadge` | Caller `className` is appended to the badge `<span>`; Angular puts `className` on a wrapper `<div>` and keeps the badge `inline-flex`. On the React Math page the LaTeX and Result badges stretch full width and center the text; Angular keeps them inline at the left. The Barcode count relies on overrides that Angular reached through `[&>span]`; resolved here with direct `!` overrides on the span |
| `DecafSelect` | The clear button renders as a purple `×` icon in React; Angular renders a smaller neutral (`gray-500`) clear icon. Visible on Barcode and Charts |
| `DecafRange` | Track/thumb base styling differs before the model override (React screenshot without `SCALE_CLASS` drew a blue accent track; Angular primary purple); the Angular SCALE_CLASS model override was replicated so the Barcode page matches |
| `DecafCardDescription` | `max-w-[68ch]` only applies after the theme stack is rebuilt (`npm run build:theme-stack`), which is expected; no component defect |

## Coverage table (one row per lane B entry)

| Entry | Compared (how) | Difference found | Fix commit / state |
| --- | --- | --- | --- |
| `src/math` | 1280 light/dark + 375 light screenshots vs `/features/math`; interaction test via dispatched `input` event; code read of `DecafMathInput` vs `math-input.component` (template, SCSS, theme, virtual keyboard) | Page structure and behaviour differed completely (bespoke showcase page vs Angular model route); component implementation matched (MathLive lazy load, label/error/describedby, bar classes, keyboard close/Escape/route close, SSR inert field). Remaining visual differences are `DecafBadge` className handling (Lane A) and button clicks (blocker above) | Done — `14a24bc` |
| `src/barcode` | 1280 light screenshots vs `/features/barcode-model`; computed-style/DOM structure comparison; browser + Jest interaction tests | Page structure differed completely; entry `DecafBarcode` matched (barcode-renderer files byte-parity: constants/types/interfaces renderer). Remaining: select clear icon colour (Lane A), reset button blocked (Lane A) | Done — `4481814` |
| `src/charts` | 1280 light screenshots vs `/features/charts`; code read of `src/charts` vs Angular apex/echarts wrappers | React page is a bespoke showcase; differences: delete-row control is a text `×` vs Angular red trash icon; Add Row button larger and label `Add row` vs Angular `Add row` small outline (`Add Row`); chart line series is blue vs Angular primary purple; chart title `Live chart` overlaps the legend inside the ECharts canvas (Angular title hidden / not overlapping); section headings smaller; select clear icon (Lane A). Angular route is `ChartsPageModel` + `ChartsHandler` | Not converted; page model/handler port + ECharts theme colours + row action markup pending |
| `src/code-editor` | 1280 light screenshots vs `/features/code-editor`; code read of `src/code-editor` vs Angular component/theme | Title `Code editor` vs `Code Editor`, React adds an intro subtitle Angular lacks; controls panel uses `Editing mode` / `Clear editor` vs Angular `Editor mode` / `Clear Editor` with different button fill/size; snippets label `Load a snippet` (bold) + neutral buttons vs Angular uppercase `EXAMPLES` + outline primary buttons; status panel is a React card with mixed-case labels vs Angular `EDITOR STATUS` uppercase headings; status value green text vs Angular purple pill badge `Syntax is valid`; `Last emitted value` / `No edits emitted yet.` vs `LATEST EMITTED CODE` / `Edit the document to see its latest emitted value.`. Angular route is `CodeEditorPageModel` + `CodeEditorHandler` | Not converted; page model/handler port pending |
| `src/calendar` | 1280 light screenshots vs `/features/calendar`; code read of Angular `CalendarPageModel` | Page content differs completely: Angular has an event editor section (Event title input, Event color select, Add Event / Clear Day Events / Reset Calendar buttons, status badge) and a calendar section hosting `ngx-decaf-calendar` with `selectionMode: 'range'`, `minDate` and selected-date/event-count badges; React page is a host-state showcase with a controlled-state side panel and different copy. The rendered calendar look also differs (Angular outlines the selected day with a range border and shows an `N events on this date` badge; React fills the selected day solid). Angular route is `CalendarPageModel` + `CalendarHandler`; `src/calendar` component range/event-marker parity not yet diffed in code | Not converted; page model/handler port + `DecafCalendar` range/marker parity pending |
| `src/gantt` | 1280 light screenshots vs `/features/gantt`; code read of Angular `GanttPageModel` | Angular page: title `Gantt`, `View scale` select + `Ready` badge card, `Project timeline` heading with scale tabs, chart, violation alert. React page adds Reset / Read only / Loading / Error checkboxes, a Locale select, an event status line (`No Gantt event yet.`), a disabled `Select A Task To Edit` button, a keyboard hint paragraph and title `Delivery timeline`; task bar fill/labels differ (Angular solid purple bars with `5 d · 100%` labels; React light outlined bars with labels beside them); Angular page is model-driven (`GanttPageModel` + handler); `src/gantt` component prop/theme parity not yet diffed in code | Not converted; page model/handler port + gantt bar/theme parity pending |
| `src/cron` | 1280 light screenshots vs `/features/cron-selector`; code read of Angular `CronSelectorPageModel` + `CronSelectorHandler` + `AppCronCurrentComponent` | Angular page: title `Cron Selector`, `ngx-decaf-cron-builder` (`describeCron: false`), and an `app-cron-current` line `Current cron: 0 9 * * *`. React page is `Cron expression` with Preview options checkboxes, a `Cron selector` field card plus a `Cron builder` card, preview list and different copy. `DecafCronBuilder` already emits `changeEvent` on its node, so the Angular handler maps directly; an `app-cron-current` equivalent component + its display registration are needed | Not converted; page model/handler port + `CronCurrentLine` demo component pending |

## Gates run in this lane

- `npx tsc --noEmit -p tsconfig.json` — pass.
- `npx eslint` on the changed demo files, models, handlers and specs — pass.
- `NODE_ENV=test npx jest tests/integration/barcode-demo.spec.tsx` — 4/4 pass.
- `NODE_ENV=test npx jest tests/unit/components/math-input.spec.tsx tests/unit/components/math-contract.spec.tsx tests/unit/math-ssr.spec.tsx tests/integration/math-packaging.spec.ts` — pass (27 tests).
- Combined math + barcode demo specs after the barcode batch: 5 suites, 31 tests, all pass.
- `NODE_ENV=test npx jest tests/unit/demo-shell.spec.tsx` — 22/22 pass after the other lane's ascii spec commit.
- `npm run build:theme-stack` — pass; the generated `demo/theme-stack/tailwind.css` and `src/assets/theme-stack.css` were committed with the barcode batch.
- Full `npm run test:all`, `npm run lint` (whole tree), `build:prod` + `test:lib`, `test:circular`, `check-program.mjs` — not run in this lane (other lanes are editing the shared tree concurrently).

## Shared-checkout notes

- Commit `06449d3` (Lane C, ascii) swept this lane's `demo/App.tsx` `withPageShell` change (`usesDefaultPage`) into its own commit because the file was edited in the shared checkout before commit; the change is in the tree and correct, but the attribution is mixed.
- `demo/AppRoutes.ts` and `demo/main.tsx` are shared; only the Math/Barcode route entries and their registration lines were touched and committed with their batches. Both now hold Math and Barcode as lazy model routes and call `registerMathComponents()` / `registerBarcodeComponents()` at boot.
- Screenshots lived outside the repository (job temp dir) and were not committed; the MCP screenshot folder `lane-b/` inside the checkout was removed.

STATUS: PARTIAL - remaining: charts, code-editor, calendar, gantt, cron pages converted to the Angular model/handler pattern with their demo specs rewritten, entry-level component diffs for calendar/gantt/charts/code-editor, and the Lane A blockers (DecafButton node click wiring, DecafBadge className wrapper, DecafSelect clear icon, DecafRange base styling)
