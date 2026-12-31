# Review: for-react parity Lane B

Date: 2026-12-31
Reviewer: independent review, clean context
Commits reviewed (`DECAF-895_newForReact`): `14a24bc` (math), `4481814` (barcode), `19f7cc2` (cron),
`cbe5515` (code-editor), `cd4e053` (calendar), `727684e` (gantt), against
`workdocs/ai/specs/angular-parity/REPORT-lane-b.md` and `../for-angular` (read-only reference).

## How verified

- Servers reused as running: Angular `localhost:8110`, for-react `localhost:8111`. Logged in as
  `demo` / `Demo@1234` on both; every capture is a fresh browser context.
- Routes: `/features/math`, `/features/barcode-model`, `/features/cron-selector`,
  `/features/code-editor`, `/features/calendar`, `/features/gantt`, `/features/charts` on Angular
  against `/math`, `/barcode`, `/cron`, `/code-editor`, `/calendar`, `/gantt`, `/charts` on React.
- Own Playwright/Chromium captures of all seven pages on both apps at 1280 x 900 light,
  1280 x 900 dark (`document.documentElement.classList.add('dcf-palette-dark')` after load) and
  375 x 812 light, full page: 42 screenshots, stored in the job temp directory (not committed).
- DOM dumps (titles, buttons, inputs, badges) of every capture plus interaction probes on both
  apps: math typing, Clear and Quadratic; barcode payload typing, symbology/scale changes and
  Reset; code-editor mode select, Clear editor, Value transform and Range formula; calendar day
  select, month navigation, Add event and Reset; cron hour change and preset; gantt view-scale
  change. Node snapshot values inspected on React through the React fiber to separate handler
  writes from component rendering.
- Code read: React models/handlers diffed against the Angular `*PageModel` / `*Handler` pair;
  `DecafButton`, `DecafBadge`, `useRgxField`, `DecafTextArea`, `DecafMathInput`, `DecafCodeEditor`,
  `DecafCalendar` read for the behaviour behind the findings.
- Gates re-run: `npx tsc --noEmit -p tsconfig.json` exit 0; lane B integration specs
  `NODE_ENV=test npx jest --watchman=false tests/integration/{barcode,cron,code-editor,calendar,gantt}-demo.spec.tsx`
  5 suites, 19/19 pass.

## Verified as correct

- Initial rendering of the six converted routes matches Angular at 1280 light/dark and 375 light:
  math card/sections/badges, barcode intro/panels/barcode/count, cron card/builder/current line,
  code-editor panels/editor/counters/status/emitted placeholder, calendar editor/toolbar/month
  grid/badges, gantt title/view-scale card/Ready badge/timeline header/chart/alert. The vendor
  differences listed in the report for gantt are the visible ones.
- Model and handler ports follow the Angular pattern (`model:` route + `isCrud: false`, Angular
  menu title, registration at boot, old `demo/pages/*Page.tsx` removed). Event payload names match
  the emitted payloads (`CalendarMonthChangeEvent`, `CalendarSelectionEvent`, `cron` `changeEvent`,
  gantt outputs).
- Working interactions confirmed on both apps: math typing (`x+1` updates LaTeX and Result),
  barcode payload typing updates count and SVG, cron hour change updates `Current cron`, calendar
  day select / month navigation / Add event / Reset, gantt view-scale select updates the badge.
- Run 1 blockers `DecafButton` click wiring and `DecafBadge` caller `className` wrapper were fixed
  in the library by another lane after the report (`5eb1db4`), so model-route buttons now invoke
  `handleClick`; the report's blocker statements were accurate for the tree at the time.
- Blocked claims verified:
  - `apexcharts` is absent from `for-react` `package.json`, lockfile and `node_modules`
    (`../for-angular/node_modules/apexcharts` exists); `src/charts/register-charts.ts` registers
    only `ngx-decaf-chart`, `-line-chart`, `-bar-chart`, `-pie-chart`, `-scatter-chart`; no Apex
    family component or `ngx-decaf-curve-editor` tag exists (`CurveEditor.tsx` exists but is not
    registered). `/charts` is still the old bespoke page, as reported.
  - gantt vendor: `for-react` uses `dhtmlx-gantt` and Angular uses `@worktile/gantt`. Timeline
    header labels (`September 28 / 05 Oct` vs `2026 40th / 41st`) and bar label overflow differ
    on screen; the report documents these as known vendor differences.

## Findings

### H1 (high) Programmatic field writes do not update rendered controls on the converted pages

Handlers write through the React node contract `node.setInput("value", ...)`, and the node
snapshot changes, but the rendered field keeps its own value. Visible result:

- **Math**: clicking **Clear** updates the LaTeX/Result badges and sets the input node
  `value: ""`, but the `<math-field>` DOM still shows `\frac{1}{2} x^{2} + 3`. Clicking
  **Quadratic Expression** updates the badges and the node (`value: "x^{2} - 4x + 4"`) while the
  math field still shows the default formula. Angular clears/replaces the math field content.
- **Barcode**: clicking **Reset** sets the payload node `value: "DECAF-1234-5678"` and the count
  badge returns to `15 characters encoded`, but the textarea still shows `HELLO`; after changing
  symbology to `qrcode` and scale to `7`, Reset leaves the select showing `qrcode` and the range
  at `7`. Angular Reset restores `datamatrix`, scale `4` and the default payload.
- **Code editor**: switching to `Formula` and clicking **Clear editor** clears the document and
  resets the editor mode (`Enter code to check its syntax.`), but the mode select keeps showing
  `Formula`; Angular shows `Code`.

Root cause is in the field components, not `setInput`: `useRgxField` exposes `value: localValue`
(`src/lib/hooks/useRgxField.ts:359`), `DecafTextArea` resolves `field.control.value` → `field.value`
→ `value` (`src/lib/components/form-elements/text-area/DecafTextArea.tsx:107-110`), and
`DecafMathInput` resolves `field.control.value` before the incoming `value` prop
(`src/math/components/math-input/DecafMathInput.tsx:180-184`), so a snapshot prop change never
reaches the DOM once local state/control exists. Angular handlers used the components' public write
paths (`setValue`, `handleSelect`); React has no exposed write API and the documented engine path is
`setInput`.

Fix belongs in `src/lib` (Lane A): make the field components accept an externally changed `value`
prop (and sync the form control), or expose a write method on the node API and use it from the
handlers. Add interaction coverage for Clear/example/Reset in the math, barcode and code-editor
specs. The report marks these pages `Done`; their reset/clear actions do not complete on screen
once the button blocker is removed.

### M1 (medium) Code editor examples are reported as user edits in `LATEST EMITTED CODE`

On React, clicking **Value transform** or **Range formula** fills the editor and sets
`LATEST EMITTED CODE` to the snippet (`const value = Number($input.value ?? 0);\nreturn value * 2 + 1;`
/ `$input.value > 0 && $input.value < 100`). Angular keeps
`Edit the document to see its latest emitted value.` after examples; only a user edit should set
the emitted value (the Angular handler suppresses its own writes with the `applying` flag).

Cause: `CodeEditorHandler.handleClick` calls `editor.setInput("code", snippet.code)`
(`demo/handlers/CodeEditorHandler.ts:200-212`); `DecafCodeEditor`'s `code` prop sync effect
dispatches a CodeMirror change (`src/code-editor/components/code-editor/DecafCodeEditor.tsx:380-384`)
and the update listener emits `codeChange` (`:355-360`), which the React handler's `codeChange`
takes as a user edit and stores in `lastEmitted` (`demo/handlers/CodeEditorHandler.ts:170-176`).
Fix in the handler (restore an `applying` guard as Angular does) or in `DecafCodeEditor` (do not
emit `codeChange` for changes originating from the `code` prop). Update the demo spec to cover an
example click.

### L1 (low) Math route has no integration spec; the report's run-2 gate lists a missing file

`tests/integration/math-demo.spec.tsx` does not exist; no test references `MathPageModel` or
`MathHandler`. The run-2 gate command names it and reports "math-demo spec file name differs", but
the 5 suites / 19 tests counted are barcode, cron, code-editor, calendar and gantt only. Math's
model route and handler have manual/screenshot verification only.

### L2 (low) Sidebar menu icons differ from Angular for barcode and cron

`demo/AppRoutes.ts` keeps `menu.barcode` / `ti-barcode` against Angular `menu.features.barcode` /
`ti-file-barcode`, and `menu.cron` / `ti-clock` against Angular `menu.features.cronSelector` /
`ti-clock-cog`. Displayed labels match; the icons differ in the sidebar at 1280. Cosmetic.

## Verdict

`CHANGES REQUESTED` — the converted pages match Angular on first render, the model/handler
pattern follows Angular, and the blocked claims (apexcharts, gantt vendor) are accurate. However,
the reset/clear/example actions do not complete on screen: external field value writes via
`setInput` are ignored by the React form fields (H1, affecting math, barcode and code-editor), and
the code-editor example buttons wrongly record emitted code (M1). Fix H1 (with the library owner,
or expose/use a write path) and M1, add the missing math route spec and the interaction assertions,
then update the report.

STATUS: DONE

## Round 2 — re-review of RUN3 fixes

Date: 2026-12-31
Commits re-reviewed: `6386bea` (fixes), `3e98a3a` (gantt demo-shell assertions), `f5f5484`
(report RUN3) against `REPORT-lane-b.md` "Run 3 — review findings".

### How verified

- Source read of both fixes: `src/lib/hooks/useRgxField.ts` (`incomingValue` prop tracking with
  `incomingValueRef`, syncing `localValue` and the bound form control when the prop changes
  externally), `src/code-editor/components/code-editor/DecafCodeEditor.tsx` (`applyingCodeRef`
  around the `code` prop-sync dispatch and the update-listener guard), `demo/AppRoutes.ts` (barcode
  `menu.features.barcode` / `ti-file-barcode`, cron `menu.features.cronSelector` / `ti-clock-cog`).
- Browser re-probe on the live apps (`localhost:8110` Angular, `localhost:8111` for-react; fresh
  contexts, logged in as `demo` / `Demo@1234`): math Clear + Quadratic, barcode payload/symbology/
  scale changes + Reset, code-editor Formula mode + Clear editor + Range formula + Value transform.
- Specs re-run: math-demo, barcode-demo, cron-demo, code-editor-demo, calendar-demo, gantt-demo
  and demo-shell — 7 suites, 48 tests, all pass. Unit suites for the hook and fields touched by the
  library fix (useRgxField, useRgxForm, input-field, select, range, text-area, math-input,
  code-editor, code-editor-theme-parity) — 9 suites, 116 tests, all pass.
  `npx tsc --noEmit -p tsconfig.json` exit 0.

### Findings resolved

- **H1 fixed**: with the `useRgxField` external-value sync, programmatic `node.setInput("value", ...)`
  writes now reach the rendered controls. Verified on screen, React matching Angular in every case:
  math Clear empties the `<math-field>` and both badges (`badges ["",""]`), Quadratic sets
  `x^{2} - 4x + 4` in the field and badges; barcode Reset after `HELLO` / `qrcode` / scale `7`
  restores payload `DECAF-1234-5678`, symbology `datamatrix`, scale `4` and `15 characters encoded`;
  code-editor Clear from Formula shows `Code`, empty document and the emitted placeholder.
- **M1 fixed**: `DecafCodeEditor` no longer emits `codeChange` for changes originating from the
  `code` prop. On screen React now matches Angular: Range formula shows `Formula mode is active.`
  and keeps `LATEST EMITTED CODE` at `Edit the document to see its latest emitted value.`; Value
  transform switches to `Code`, `Syntax is valid.`, same placeholder.
- **L1 fixed**: `tests/integration/math-demo.spec.tsx` added with 4 tests (initial render, Clear,
  Quadratic example, input event); it passes.
- **L2 fixed**: the barcode and cron route menu metadata now match Angular (`ti-file-barcode`,
  `ti-clock-cog`); both labels resolve through the existing catalog keys.
- **Coverage**: barcode spec now asserts Reset restores payload, symbology, scale and preview;
  code-editor spec asserts Formula → Clear restores `Code` mode and placeholder, and that a snippet
  click leaves the emitted placeholder untouched. Gantt demo-shell assertions updated for the
  model route and pass.

### Remaining / accepted

- Charts conversion and the Apex family / `ngx-decaf-curve-editor` work remain blocked on the
  missing `apexcharts` dependency (owner decision, nothing installed); unchanged from the blocked
  claim verified in Round 1.
- Gantt vendor differences (`dhtmlx-gantt` vs `@worktile/gantt` header labels and bar overflow)
  remain the documented, accepted deviation.

## Verdict (Round 2)

`APPROVED` — H1, M1, L1 and L2 are fixed and verified on screen against Angular and by the new
automated assertions; the math, barcode, cron, code-editor, calendar and gantt model routes match
the Angular pages and behaviour, and the blocked claims remain accurate.

ROUND2: DONE
