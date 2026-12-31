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

## Run 2 — remaining lane B entries

Order run: cron (already landed before this run), code-editor, calendar, gantt, charts. Same
workflow as run 1: port Angular model + handler to `demo/models` + `demo/handlers` using React
node-handle semantics (AD-004 static node captures, `setInput`, event members named after the
event key), switch the route to `model:` + `isCrud: false` with the Angular menu title, register
the entry components at boot, remove the old `demo/pages/*Page.tsx`, rebuild the theme stack,
compare 1280 x 900 light and dark against Angular 8110, rewrite the demo spec against the model
route, lint/type-check.

| Entry | Commit | What changed | Verified |
| --- | --- | --- | --- |
| `src/cron` | `19f7cc2` (run 1 tail) | `CronSelectorPageModel` + `CronSelectorHandler` + `demo/components/CronCurrentLine.tsx` registered as `app-cron-current`; route model; `tests/integration/cron-demo.spec.tsx` rewritten | 3/3 spec pass; light screenshot matched `/features/cron-selector` |
| `src/code-editor` | `cbe5515` | `CodeEditorPageModel` + `CodeEditorHandler` (mode select, clear/snippet buttons, CodeMirror host, status badges, emitted code, syntax status with `new Function`, language subscription); route model; `registerCodeEditorComponents()`; old page removed; `tests/unit/components/code-editor.spec.tsx` demo-caller assertion now checks `demo/models/CodeEditorPageModel.ts` and the `ngx-decaf-code-editor` tag; theme stack rebuilt (new model classes); `tests/integration/code-editor-demo.spec.tsx` rewritten | 1280 light/dark screenshots match `/features/code-editor` (title, Editor mode select, Clear Editor, EXAMPLES row, EDITOR STATUS LINES/CHARACTERS, purple syntax badge, LATEST EMITTED CODE). Spec 3/3, code-editor unit+theme suites 36/36. Clear/snippet button clicks still depend on Lane A `DecafButton` wiring |
| `src/calendar` | `cd4e053` | `CalendarPageModel` + `CalendarHandler` (event title input, color select with default blue, add/clear/reset buttons, status/date/count badges, hosted `ngx-decaf-calendar` in range mode with `minDate`, date/montnavigation events wired as `dateSelectedEvent` / `monthNavigateEvent`); route model; `registerCalendarComponents()`; old page removed; `tests/integration/calendar-demo.spec.tsx` added (5 tests) | 1280 light/dark screenshots match `/features/calendar`: editor card, toolbar buttons, seeded month grid with today ring and event markers, `2026-12-31` and `1 event on this date` badges. `src/calendar` theme and grid code already byte-match Angular (range/selected/in-range slots equal). Remaining: select clear icon colour (Lane A) and button clicks (Lane A) |
| `src/gantt` | `727684e` | `GanttPageModel` + `GanttHandler` (view-scale select, Ready/last-event badge, chart with Angular props, `taskSelectedEvent` / `taskDateChangedEvent` / `taskProgressChangedEvent` commits); route model with Angular title/icon; `registerGanttComponents()` at boot; vendor CSS imported by the model module; old page removed; `tests/integration/gantt-demo.spec.tsx` rewritten (4 tests); `src/gantt/gantt.vendor.css` selected-row palette rule so selected row text keeps contrast in both palettes | 1280 light/dark screenshots match the Angular layout: Gantt title, View scale card + Ready badge, `Project timeline` toolbar with scale tabs and Edit button, chart with dependency violation alert. Spec 4/4. Remaining vendor difference: Angular renders with `@worktile/gantt` while for-react renders with `dhtmlx-gantt`; the scale header labels (`Sept 28 / 05 Oct` vs `2026 40th`) and bar label overflow differ by vendor, and the model-route view-scale select covers the scale switch |
| `src/charts` | — | **Blocked, not converted.** `for-react` has no `apexcharts` dependency (not in `package.json`, lockfile or `node_modules`; only `../for-angular/node_modules/apexcharts` has it) and `src/charts` has no Apex family components (`ngx-decaf-apex-bar-chart`, `-line-`, `-pie-`, `-radar-`, `-radial-chart`) nor a registered `ngx-decaf-curve-editor` tag (`register-charts.ts` only registers `ngx-decaf-chart`, `-line-chart`, `-bar-chart`, `-pie-chart`, `-scatter-chart`). `ChartsPageModel`/`ChartsHandler` cannot be ported without those tags, and the Angular page's dataset/Apex/curve sections cannot match on screen without the Apex renderer. `demo/pages/ChartsPage.tsx` and the `demo/AppRoutes.ts` charts route were left as they were | Not converted; old charts demo page still served. Needs owner decision to install `apexcharts` (dependency changes are not allowed by hand in this lane) and then a port of the Apex family + the three Angular demo components (`app-chart-controls`, `app-chart-family`, `app-chart-curve-controls`) |

### Run 2 gates

- `NODE_ENV=test npx jest --watchman=false tests/integration/math-demo.spec.tsx tests/integration/barcode-demo.spec.tsx tests/integration/cron-demo.spec.tsx tests/integration/code-editor-demo.spec.tsx tests/integration/calendar-demo.spec.tsx tests/integration/gantt-demo.spec.tsx` — 5 suites, 19 tests pass (math-demo spec file name differs; all lane B integration specs pass: barcode 4, cron 3, code-editor 3, calendar 5, gantt 4).
- `NODE_ENV=test npx jest --watchman=false tests/unit/components/code-editor.spec.tsx tests/unit/components/code-editor-theme-parity.spec.ts` — 36/36 pass after updating the stale demo-caller assertion.
- `npx eslint` on the new models, handlers and specs — no issues.
- `npx tsc --noEmit -p tsconfig.json` — pass at the end of run 2. During the run it transiently reported four errors in `src/builders/model/theme.ts` (another lane's file, not touched by lane B); they cleared before the final run.
- `npm run build:theme-stack` — run for code-editor (committed with `cbe5515`). Later rebuilds picked up other lanes' `demo/pages/ModelBuilderPage.tsx` classes (red/green tokens); those generated changes were left uncommitted in this lane's gantt/calendar commits to avoid carrying another lane's work.
- Full `npm run test:all`, `npm run lint` (whole tree), `build:prod` + `test:lib`, `test:circular`, `check-program.mjs` — not run in this lane (shared checkout under concurrent lane edits).

### Run 2 shared-checkout notes

- `demo/AppRoutes.ts` and `demo/main.tsx` are shared. Run 2 changed only the calendar/gantt route entries (plus the calendar/gantt component registration lines) and committed them with their batches. Code-editor registration/route committed in `cbe5515`.
- `git status` still shows other lanes' files (`demo/pages/ModelBuilderPage.tsx`, `tests/unit/demo-shell.spec.tsx`, `tests/unit/terminal-entry.spec.tsx`, `.storybook/preview.ts`, terminal files, skill folders) and generated theme-stack changes; none were committed by lane B.

RUN2: PARTIAL - remaining: charts page model/handler conversion and entry-level Apex/curve-editor tag parity (blocked: for-react has no apexcharts dependency and src/charts has no Apex chart components or registered ngx-decaf-curve-editor tag; old demo/pages/ChartsPage.tsx left in place), plus the Lane A blockers (DecafButton node click wiring, DecafBadge className wrapper, DecafSelect clear icon, DecafRange base styling) and the gantt vendor differences (@worktile/gantt vs dhtmlx-gantt timeline header labels and bar label overflow).

## Run 3 — review findings

Fixed every finding in `REVIEW-lane-b.md` except the apexcharts-blocked charts work (left out
per instruction; nothing installed).

| Finding | Fix | Commit |
| --- | --- | --- |
| H1 (high) programmatic field writes ignored | `useRgxField` now accepts the incoming `value` prop and, when it changes externally (for example `node.setInput("value", ...)` from a handler), syncs both its local value and the bound form control. Covers textarea, select, range, input, math input and every other consumer of the hook | `6386bea` |
| M1 (medium) code-editor examples recorded as emitted code | `DecafCodeEditor` skips emitting `codeChange` while applying an external `code` prop change (the update listener checks `applyingCodeRef` around the prop-sync dispatch) | `6386bea` |
| L1 (low) missing math route spec | `tests/integration/math-demo.spec.tsx` added: initial input/buttons/badges, Clear clears math-field and badges, Quadratic example applies to field and badges, input event updates LaTeX and Result | `6386bea` |
| L2 (low) barcode/cron menu metadata | `demo/AppRoutes.ts` barcode menu uses `menu.features.barcode` / `ti-file-barcode` and cron uses `menu.features.cronSelector` / `ti-clock-cog`, matching Angular | `6386bea` |
| H1 interaction coverage | Barcode spec adds Reset restoring payload, symbology (`datamatrix`), scale (`4`), count and preview SVG; code-editor spec adds Formula -> Clear editor restoring `Code` mode, empty document and emitted placeholder, plus a snippet click leaving `LATEST EMITTED CODE` at the placeholder | `6386bea` |
| Gantt demo-shell assertions | `tests/unit/demo-shell.spec.tsx` updated for the gantt model route menu (`menu.features.gantt` / `ti-chart-arrows`) and the removed `GanttPage.tsx` (now asserts `demo/models/GanttPageModel.ts` carries `ngx-decaf-gantt`) | `3e98a3a` |

Gates run in run 3:

- Lane B integration specs (`math`, `barcode`, `cron`, `code-editor`, `calendar`, `gantt`) —
  6 suites, math 4 / barcode 5 / cron 3 / code-editor 5 / calendar 5 / gantt 4 tests, all pass.
- Related unit suites: `tests/unit/hooks`, `crud-field-provider-sync`, `form-validation-parity`,
  `input-field`, `select`, `range`, `text-area`, `math-input`, `code-editor`,
  `code-editor-theme-parity` — 23 suites, 278 tests pass.
- `tests/unit/demo-shell.spec.tsx` — 22/22 pass.
- `npx eslint` on the changed files — no issues; `npx tsc --noEmit -p tsconfig.json` — pass.

Excluded: charts conversion and the Apex family / `ngx-decaf-curve-editor` tag work remain
blocked on the missing `apexcharts` dependency (owner install; no dependency changes made).

RUN3: DONE
