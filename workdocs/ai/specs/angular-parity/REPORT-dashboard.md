# Dashboard parity with for-angular

Date: 2026-12-31
Branch: `DECAF-895_newForReact`
Reference (read-only, reused on port 8110): `../for-angular`
Compared pages: `/dashboard` of both apps (for-react demo served by Vite on 8111, started and stopped
for this run).

Method: full-page screenshots of both apps at 1440x900 and 375x812, light and dark (`dcf-color-scheme`
set to the same scheme in storage), viewed side by side; pixel diff of the PNGs; DOM text/geometry
dump of the routed content; and source comparison (`../for-angular/src/app/layouts/DashboardLayout.ts`,
`EmployeeModel`, `CategoryModel` vs `demo/layouts/Dashboard.ts`, `demo/models/*`).

## Differences found

| # | Difference | State | Where |
| --- | --- | --- | --- |
| D1 | Row titles ("Title of first line", "Title of second line", "Title of third line") were shifted 12px right on for-react: the heading had `padding-left: var(--dcf-padding-small)` (12px) and Angular computes 0. The reference `grid.component.scss` rule is scoped to the Angular grid component and does not reach the rendered title. Phase 1 row C6 added the padding to `layout.css`; it was wrong. | fixed | `src/lib/components/layout/layout.css:16-29` (padding-left removed), `src/assets/theme-stack.css` rebuilt |
| D2 | At 375px the `Create` and `Back` buttons of the Employee form were stretched full width (295px) on for-react and content-sized, centered (79px / 65px) on for-angular. Angular styles the `ngx-decaf-button` host (`width:100%; display:flex; center`) and leaves the inner `<button>` natural; the React port applied `width:100%; min-width:100%` to the `button` itself, which is the visible pill. | fixed | `src/lib/components/crud-form/crud-form.css:36-68` (mobile rules styled the wrapper `div` like the Angular host and set the button to natural width; direct children centered), `src/assets/theme-stack.css` rebuilt. Closes `TICKET-31-12-2026-01` (moved to `workdocs/ai/artifacts/.history/`); the `375 button.box` exception was removed from `tests/playwright/parity-computed-styles.spec.ts` and the cross-app spec now passes 8/8 with no exceptions |
| D3 | Sidebar menu catalogue differs: for-angular renders 42 entries, for-react 21. Missing on for-react: Features children Graph, Diagrams, Workflows, Cron selector, Medication schedule, User request, Feature flags, Form elements, ASCII art; the Angular Demos group has 8 entries (Categories, Categories lazy, List only, Fieldset, View overrides, Fieldset CRUD model, Form only, Handler-driven forms) against for-react's 4 (CRUD form, Fieldset form, Model lists, Components); the Layouts and Handlers groups do not exist on for-react. Shared entries also differ in order (Angular Features: Scrum, Kanban, Math, Storyboard tutorial, Barcode, Gantt, Calendar, Charts, Code Editor, Stepped form; Builders: Dashboard Builder then Model Builder), label ("Code Editor" vs "Code editor"; Angular "Cron selector" vs React "Cron expression") and icon (Scrum, Kanban, Storyboard tutorial, Barcode, Gantt, Charts). | not fixed | The missing entries have no for-react demo page/route. That roster was deferred by the `demo-parity` spec (`workdocs/ai/specs/features/demo-parity/evidence/reference-inventory.md`: 57 reference path entries vs 22 React paths; graph editor out by AD-010) and the menu catalogue is pinned by the S2 tests (`tests/unit/demo-shell.spec.tsx`, C22). Aligning the menu would mean porting ~20 reference routes/pages, outside this dashboard task. No demo page for the dashboard itself depends on it |
| D4 | Header (logo, search, dark toggle, language button), container, cards, twice-padded empty states, Employee and Category CRUD forms (fields, labels, required markers, select, radio group, textarea, buttons), titles, icons, colours and spacing | equal | Pixel diff of the routed content after D1/D2 fixes: 0 differing pixels at 1440 light/dark and 375 light/dark |
| D5 | DOM structure only: Angular renders component host elements (`ngx-decaf-*`), React renders `div`/native elements; Angular `ion-content` inner scroll measures 836px vs 900px on React, both content scroll heights are 1007px. No visible effect | not applicable | comparison probes only |

## Screenshots

All under `workdocs/ai/reports/dashboard-shots/` (ignored by git; not committed):

- Before: `before-{angular,react}-{1440,375}-{light,dark}.png`, `before-{angular,react}-1440-light-scrolled.png`
- Before crops: `crop-title-1440.png`, `crop-buttons-375.png`
- After: `after-{angular,react}-{1440,375}-{light,dark}.png`

Final pixel diff (for-angular vs for-react):

- 375 light and dark: 0 differing pixels (whole page).
- 1440 light and dark: 0 differing pixels outside the sidebar; sidebar (menu, D3) is the only
  remaining difference (19381px light, 19453px dark).

## Gates

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 1 — 333/334 suites, 3553/3554 tests pass. Failing: `tests/unit/components/form-elements-pickers-theme-parity.spec.ts` (`folderInputTheme` still carries `skeletonIcon`/`skeletonBar` that for-angular dropped), the pre-existing baseline failure already recorded in `REPORT-phase1.md`; untouched by this change |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs and 58 declared targets verified |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `npm run test:circular` | exit 0 |
| `npx playwright test tests/playwright/parity-computed-styles.spec.ts` | 8/8 pass, no exceptions |

## Files changed

- `src/lib/components/layout/layout.css` — D1
- `src/lib/components/crud-form/crud-form.css` — D2
- `src/assets/theme-stack.css` — rebuilt by `npm run build:theme-stack`
- `tests/playwright/parity-computed-styles.spec.ts` — exception removed
- `workdocs/ai/artifacts/.history/TICKET-31-12-2026-01-mobile-submit-button-box-parity-with-for.md` — ticket closed
- `workdocs/ai/specs/angular-parity/REPORT-dashboard.md` — this report

STATUS: DONE
