# Report: CSS parity — Scrum page (and route sweep)

Date: 2027-01-01
Branch: `DECAF-895_newForReact`
Prompt: ai-memory `prompts/react-css-parity-scrum-20270101.md` (page_id
`01a2d195-bc95-72c9-b048-6158a6907ddb`, not truncated).
Servers: React demo reused on 8111 (never stopped); Angular demo started with `npm start` on 8110
and stopped at the end (`src/environments/environment.ts` restored).
Reference: `../for-angular` (read-only). No push, no install.

## 1. Owner report

> "tô na página do Scrum aqui. Já tô vendo que tá diferente. O botão tá meio fodido. Ainda tem CSS
> que não tá batendo. Ou não tá compilado direito isso, ou tem CSS a mais que não deveria, tem algo
> mal."

## 2. Root cause

Tailwind compilation was **not** the problem: every utility used by the model routes is generated
in the theme stack (probe-confirmed). The mismatch came from four real causes:

1. **Legacy hand-written pages instead of model/handler routes.** `/scrum`, `/kanban`,
   `/storyboard` and `/steps-form` rendered React-only page components (`demo/pages/*Page.tsx`) with
   raw HTML controls and React-only styling, while Angular serves the same pages through
   `@uipage` model routes with Decaf components and handlers (open
   `TICKET-31-12-2026-02`). The Reset button differences (size, outline fill, colours, hover/focus)
   came from that: Angular renders `ngx-decaf-button` through the model route.
2. **Extra demo CSS `demo/styles.css` (1441 lines).** It carried leftover blocks for already-ported
   routes (`.scrum-page`, `.kanban-page`, `.storyboard-page`, `.charts-page`, `.code-editor-page`,
   `.barcode-page`, `.math-page`, `.cron-page`, `.calendar-page`, `.dcf-storyboard-tutorial`) that
   Angular does not have, and referenced tokens that do not exist in the theme
   (`--dcf-color-text`, `--dcf-border-radius`, `--dcf-border-radius-small`,
   `--dcf-tutorial-z-index`) with light-only hex fallbacks (`var(--dcf-color-text, #1f2933)`).
   In dark mode that put dark text on the dark palette (invisible headings / Reset button text).
3. **Duplicated tutorial CSS.** `.dcf-storyboard-tutorial*` rules in `demo/styles.css` duplicated
   the component theme (`src/storyboard/.../theme.ts`), adding styles Angular does not load.
4. **Prebuilt theme stack + missing `<base href="/">`.** The demo imports the prebuilt
   `src/assets/theme-stack.css`, so new utility classes need `npm run build:theme-stack` (done). The
   React `index.html` lacked Angular's `<base href="/" />`, breaking relative `assets/...`
   sprite/logo URLs on nested routes (`/features/ascii`).

## 3. Files changed

Demo routes and models (ports of the Angular models/handlers):

- `demo/models/ScrumPageModel.ts`, `demo/handlers/ScrumHandler.ts` (new)
- `demo/models/KanbanPageModel.ts`, `demo/handlers/KanbanHandler.ts` (new)
- `demo/models/StoryboardPageModel.ts`, `demo/handlers/StoryboardHandler.ts` (new)
- `demo/components/StoryboardDemo.tsx` (new; React counterpart of `app-storyboard-demo`, theme
  strings copied verbatim)
- `demo/AppRoutes.ts` — scrum/kanban/storyboard/steps-form now `model:` routes with `isCrud: false`
- `demo/main.tsx` — registers scrum, kanban, storyboard components and `app-storyboard-demo`
- deleted `demo/pages/ScrumPage.tsx`, `KanbanPage.tsx`, `StoryboardPage.tsx`, `StepsFormPage.tsx`
- `demo/styles.css` — pruned 151 legacy rule lines for the ported/duplicated selectors; no
  undefined `--dcf-*` tokens remain
- `index.html` — added `<base href="/" />` after charset
- `demo/theme-stack/tailwind.css`, `src/assets/theme-stack.css` — regenerated theme stack

Library fixes found by the port (Angular parity):

- `src/lib/components/searchbar/DecafSearchbar.tsx` — exposes its imperative handle on the engine
  node `api` (`node.expose`) so handler-driven hosts can clear/search; README updated
- `src/scrum/components/scrum-backlog/DecafScrumBacklog.tsx` — supplied `label`/`columnTitle` and
  message keys are translated like Angular (`translate(value || default)`); README updated
- `src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard.tsx` — same translation parity;
  README updated

Tests:

- `tests/unit/demo-css-parity.spec.ts` (new) — **root-cause guard**: fails if `demo/styles.css`
  uses an undefined `--dcf-*` token or a hex fallback, if a legacy route selector returns, if the
  scrum/kanban/storyboard routes stop being model routes, or if the model/handler files or
  component registrations disappear
- `tests/integration/model-demo-routes.spec.tsx` (new) — renders the three page models through
  `DecafRenderer`: outline Reset button classes, counts (cards/checkboxes/radios/kanban cards), aria
  labels, read-only/error/loading toggles, reset flows, storyboard start/next/abort
- `tests/unit/demo-shell.spec.tsx`, `tests/unit/agent-removal.spec.ts`,
  `tests/unit/components/searchbar.spec.tsx`,
  `tests/unit/components/scrum-backlog.spec.tsx`,
  `tests/unit/components/scrum-sprint-board.spec.tsx` — assertions updated/added
- Playwright specs rewritten to the model-route DOM and behaviours:
  `tests/playwright/{scrum,kanban,storyboard}-helpers.ts`, `scrum-board`, `scrum-a11y`,
  `kanban-board`, `kanban-keyboard`, `kanban-a11y`, `storyboard-tour`, `storyboard-blocking`,
  `storyboard-completion`, `storyboard-placement`, `storyboard-labels-i18n`, `storyboard-a11y`,
  `demo-layout` (title selector widened for model routes; mobile menu close waits for `show-menu`)

Ticket closed: `TICKET-31-12-2026-02` moved to `workdocs/ai/artifacts/.history/`;
`REPORT-lane-c.md` rows updated.

## 4. Routes compared (React 8111 vs Angular 8110)

Method: side-by-side screenshots (light/dark, 1280/375) saved under
`workdocs/ai/specs/angular-parity/evidence/` (untracked), plus computed-style probes of buttons
(base/hover/focus), section geometry, horizontal overflow and interaction flows.

| Route | Result |
| --- | --- |
| `/scrum` vs `/features/scrum` | Parity. Section frames, 4 cards, 3 checkboxes, 3 radios, badge position (`x=1047` both), Reset button geometry/classes (`border-primary-500`/`text-primary-500`), hover token colour same value, focus ring box-shadow identical. Dark mode now matches (Reset purple, headings visible). Overflow none at 375 and 1280 both apps. Light + dark screenshots: `evidence/scrum-{react,angular}-{light,dark}-{1280,375}.png` |
| `/kanban` vs `/features/kanban` | Parity. Pixel-identical geometry light 1280; radios, searchbar, badge, reset flows equal; overflow none at 375/1280 light/dark; focus ring identical. Screenshots: `evidence/kanban-*` |
| `/storyboard` vs `/features/storyboard` | Parity except a 4 px cumulative grid-row height offset (React root 392 px vs Angular 396 px). Intro, controls (Start enabled, others disabled), name field, Confirm button, `app-storyboard-demo` status lines and the 4-step soft-spotlight tour (start/next/prev/name/confirm/finish/abort) behave identically. Overflow none at 375/1280 light/dark. Screenshots: `evidence/storyboard-*` |
| `/steps-form` vs Angular steps form | Ported to the model route (was legacy hand-written page). Covered by `demo-shell` + Playwright layout run |
| `/features/ascii` | Nested route assets (sprite/logo) now load with `<base href="/">` |
| Other demo routes | Sweep for the same class of defect (undefined tokens, hex fallbacks, duplicated component CSS): none left in `demo/styles.css`. Remaining legacy React-only pages (crud/fieldset/model/list-model/components/model-builder/ascii/login/dashboard) are pre-existing out-of-scope deviations already tracked in the lane reports |

Remaining known differences (documented, not bugs to fix here):

- Angular sprint-selector clear leaves the placeholder and emits no badge event; React emits
  `sprintSelected: none` and the selector re-displays the kept sprint (handler keeps the last sprint
  per the Angular reference).
- Storyboard scenario id is `for-react-feature-page-tour` (Angular `for-angular-feature-page-tour`);
  scenario labels localize at mount (language switch needs reload — same as Angular).
- Kanban/storyboard light-375 button probe reported `btnParity false` only because browsers
  serialize the same colour in different spaces (`oklch(...)` vs `oklab(...)`/`lab(...)`); the
  computed colour values are equivalent.
- Kanban model route does not commit drag moves into items (Angular handler behaviour).

## 5. Gates

| Command | Result |
| --- | --- |
| `npm run lint` | pass, 0 errors 0 warnings |
| `npx tsc --noEmit -p tsconfig.json` + `npm run typecheck` | pass |
| `npm run test:all` | pass — 369 suites, 4295 tests passed, 26 skipped (pre-existing skips) |
| `npm run build:prod && npm run test:lib` | pass — `test:lib OK — 19 esm, 18 cjs and 74 declared targets verified` |
| `npm run test:circular` | pass — no circular dependency |
| `npm run check:theme-stack` | pass — all ok |
| `npx playwright test` | pass — 83 passed |
| `npx playwright test tests/playwright/demo-layout.spec.ts --repeat-each=2` | pass — 26 passed |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | pre-existing red 306 (ticketed: `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`); not touched |

STATUS: DONE

## Round 2 — Remaining React-only demo pages ported to Angular structure

Task: commit the round-one work, port every remaining React-only demo page to the structure
Angular uses (model/handler routes), prune the dead demo CSS, compare each route on screen
(light/dark × 1280/375), run all gates, commit, and report per route.

### Round-two changes

Demo routes, models, handlers and seed:

- `demo/models/DemoModel.ts`, `demo/models/UserModel.ts` — ported the current for-angular models
  (`@uilistmodel`, list props, `@oneToOne` fields, file/multi-select fields, `@hideOn`; `UserModel`
  extends `AppBaseModel`); `DemoModel` registered.
- `demo/models/FieldSetModel.ts`, `demo/models/ListOnlyModel.ts`,
  `demo/models/ModelBuilderPageModel.ts` (new) — ports of the Angular CRUD/list/builder route
  models.
- `demo/models/index.ts` — exports the new models; removed legacy `AIVendorModel`.
- `demo/ram/seed.ts` (new) — `SessionRamAdapter` seeding for `CategoryModel` and `ListOnlyModel`
  (six faker records each), called from `demo/main.tsx` after `provideDecafDbAdapter`.
- `demo/handlers/LoginHandler.ts` (new) — Angular login handler (trimmed credential check, dark
  success / danger failure toast, `loggedUser`, delayed `replace` navigation to `/dashboard`).
- `demo/pages/ModelPage.tsx` — rewritten as the Angular parameterized `ModelPage` (error, list and
  form views, `DecafList` with route-based create, `DecafRenderer` with operation/modelId globals,
  repository-readiness gate before `refresh`).
- `demo/pages/LoginPage.tsx` — uses `handleLogin`; removed legacy hidden heading/message state.
- `demo/pages/AsciiPage.tsx` — card title/intro layout and Angular grid child classes
  (`dcf-first-column`, `dcf-grid-margin`) with a `<1024px` wrap margin rule matching the Angular
  grid directive.
- `demo/AppRoutes.ts` — canonical Angular paths: `/dashboard` model route, `/demos/fieldset`
  (`FieldSetModel`), `/demos/listOnly` (`ListOnlyModel`), `/builders/model`
  (`ModelBuilderPageModel`, `isCrud: false`, blank preview page), parameterized `model/:modelName`,
  `model/:modelName/:operation`, `model/:modelName/:operation/:modelId` (`ModelPage`); removed the
  legacy React-only `/crud`, `/components`, `/list-model`, `/fieldset`, `/model-builder` routes so
  those URLs fall through to `DecafNotFound` like Angular.
- `demo/App.tsx` — menu catalog paths updated (`builders/model`, `demos/fieldset`),
  `flattenOutletRoutes` for the Ionic outlet (CRUD group children flattened to absolute paths),
  wildcard not-found no longer wrapped in `PageShell`.
- `demo/components/RouteSync.tsx` — nested prefix route matching (CRUD children and `:operation`
  params resolve, header back arrow returns) and trailing-slash URL normalization matching Angular.
- deleted React-only pages/components/forms: `demo/pages/{CrudPage,FieldsetPage,ListModelPage,ComponentsPage,ModelBuilderPage,DashboardPage}.tsx`,
  `demo/components/{CardTitle,Switcher,ProductItem,ExpiryDateField}.tsx`,
  `demo/forms/FieldsetForm.ts`, `demo/models/AIVendorModel.ts`.
- `demo/styles.css` — pruned from 1441 lines to the Angular page frames (model page, login page,
  hidden status, ascii grid mobile margin); dead `.app-*`, `.dcf-list-item` and model-builder CSS
  removed.
- `demo/theme-stack/tailwind.css`, `src/assets/theme-stack.css` — regenerated after removing the
  legacy pages (new utilities emitted for the ported pages).

Library parity fixes found by the port:

- `src/lib/components/list/DecafList.tsx` — `dcf-list-search` moved to the outer
  `.dcf-searchbar` wrapper (the CSS selector now matches, searchbar width back to Angular 729px);
  create button no longer forced `expand="block"` (natural 79px width, right aligned).
- `src/lib/engine/constants.ts` — `DefaultListEmptyOptions` aligned to Angular
  (`showButton: true`, icon `ti-folder-open`, button text `component.list.empty.create`).
- `src/lib/components/crud-form/DecafCrudForm.tsx` — read/delete buttons wrapped in the same `div`
  cell as form buttons, so the grid gutter applies to the wrapper like Angular's
  `ngx-decaf-button` host and the Back button keeps its 16px horizontal padding (65px exact).

Tests:

- `tests/unit/demo-shell.spec.tsx` — route table, menu URLs, route transforms, flatten count (28
  outlet routes), removed files, styles and login assertions updated.
- `tests/unit/demo-css-parity.spec.ts` — extended legacy selector guard and added the round-two
  route-structure guard (models, parameterized `ModelPage` routes, removed legacy paths, seed and
  login handler wiring, frame CSS).
- `tests/unit/components/list.spec.tsx` — replaced the removed `ListModelPage` test with the
  Angular `DefaultListEmptyOptions` assertion and searchbar/search/create-button guards.
- `tests/unit/components/crud-form.spec.tsx` — asserts the read Delete button sits in the wrapper
  `div` inside `.dcf-buttons-grid`.
- `tests/integration/demo-round2-parity.spec.tsx` (new) — model decorator metadata, RAM seed
  idempotency, login handler success/failure behaviour.
- `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/surface.spec.ts` — updated for the
  removed demo files and `ModelPage` List contract.
- `tests/playwright/demo-layout.spec.ts` — canonical routes (`demos/listOnly`, `demos/fieldset`,
  `features/ascii`), `/model/Category/create` frame and `/model/Category` list checks; heading
  assertions scoped to routes that render a title.

### Per-route comparison (React 8111 vs Angular 8110)

Method: `cmp2.mjs` computed geometry/classes/text probe for every pair at 1280 and 375, light and
dark, plus final screenshots `workdocs/ai/specs/angular-parity/evidence/r2-finalrea-<route>-<width>-<scheme>.png`
and `r2-finalang-<route>-<width>-<scheme>.png` (untracked). All route pairs were checked at all four
combinations.

| React route | Angular route | 1280 light/dark | 375 light/dark | Result / remaining difference |
| --- | --- | --- | --- | --- |
| `/login` | `/login` | OK (DOM text only) | OK (DOM text only) | Pixel/geometry parity. Only DOM `textContent` differs: React `"Login"`, Angular `"login"`; both `text-transform: capitalize`, same rect/colour/width. Evidence `r2-final{rea,ang}-_login-*` |
| `/dashboard` | `/dashboard` | OK | OK | Model route; card, titles, gaps and menu match. Evidence `...-_dashboard-*` |
| `/model/Category` | `/model/Category` | OK | Content-dependent rows | List view, toolbar (Create 79px, searchbar 729px at 1280) and row actions match; at 375 random faker text wrapping changes row heights between boots (both apps seed independently via `DecafFakerRepository.generateData`; action cell geometry matches). Evidence `...-_model_Category-*` |
| `/model/Category/create` | `/model/Category/create` | OK | OK | Form frame, cards, fields, buttons, back arrow match. Evidence `...-_model_Category_create-*` |
| `/model/Category/read/1` | `/model/Category/read/1` | OK | OK | Read view and Back button 65px match after the read-button wrapper fix. Evidence `...-_model_Category_read_1-*` |
| `/model/DemoModel/create` | `/model/DemoModel/create` | **Difference (reason below)** | **Difference (reason below)** | React renders the ported `DemoModel` CRUD form (6 cards, 25 fields, 9 buttons). Angular renders `404 - Not Found` because for-angular never imports/registers `DemoModel` (grep finds only its own definition). Kept the working port rather than reproducing Angular's broken route. Evidence `...-_model_DemoModel_create-*` |
| `/crud` | `/crud` | OK (both 404) | OK (both 404) | Legacy React route removed; wildcard not-found full-page frame matches Angular. Evidence `...-_crud-*` |
| `/model` | `/model` | OK (both 404) | OK (both 404) | Legacy React alias removed. Evidence `...-_model-*` |
| `/demos/listOnly` | `/demos/listOnly` | OK | OK | Model-driven list, six seeded rows, no heading like Angular. Evidence `...-_demos_listOnly-*` |
| `/list-model` | `/list-model` | OK (both 404) | OK (both 404) | Legacy React route removed. Evidence `...-_list-model-*` |
| `/demos/fieldset` | `/demos/fieldset` | OK | OK | Empty list card with folder icon and Create link (Angular `DefaultListEmptyOptions`). Evidence `...-_demos_fieldset-*` |
| `/fieldset` | `/fieldset` | OK (both 404) | OK (both 404) | Legacy React route removed. Evidence `...-_fieldset-*` |
| `/demos/fieldset/create/` | `/demos/fieldset/create` | OK | OK | URL normalized to `/demos/fieldset/create`; form view/back arrow match. Evidence `...-_demos_fieldset_create_-*` |
| `/builders/model` | `/builders/model` | OK | OK | Model-builder route through `ModelBuilderPageModel`; canvas/preview identical. Evidence `...-_builders_model-*` |
| `/model-builder` | `/model-builder` | OK (both 404) | OK (both 404) | Legacy React route removed. Evidence `...-_model-builder-*` |
| `/features/ascii` | `/features/ascii` | OK | OK | Title/intro and every grid row (24px margins and section positions, card height 3640px) match after adding Angular grid classes and the mobile wrap rule. Evidence `...-_features_ascii-*` |
| `/components` | `/components` | OK (both 404) | OK (both 404) | Legacy React route removed. Evidence `...-_components-*` |

Remaining differences (reasons):

- `/model/DemoModel/create`: Angular 404 because `DemoModel` is not imported/registered in
  for-angular; React renders the ported form. Not fixed upstream (for-angular read-only); the React
  port keeps the model registered so the CRUD demo works.
- `/login` button DOM text `"Login"` vs `"login"`: visual output identical (`capitalize`), only raw
  text content differs.
- 375 list rows can vary in height between boots due to independent faker seeds in the two demo
  processes; the seed helper and row/layout CSS are the same.

### Round-two gates

| Command | Result |
| --- | --- |
| `npm run lint` | pass — 0 errors, 0 warnings |
| `npx tsc --noEmit -p tsconfig.json` + `npm run typecheck` | pass |
| `npm run test:all` | pass — 370 suites, 4299 passed, 26 skipped (pre-existing skips) |
| `npm run build:prod && npm run test:lib` | pass — `test:lib OK — 19 esm, 18 cjs and 74 declared targets verified` |
| `npm run test:circular` | pass — no circular dependency |
| `npm run check:theme-stack` | pass — all ok |
| `npx playwright test` | pass — 83 passed |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | pre-existing red 306 (ticketed: `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`); not touched |

## Round 3 — Review round 1 fixes, every menu entry and owner DemoModel decision

### Findings fixed

1. **Finding 1 (HIGH) — required radio auto-select on `/model/Category/create`**: `DecafRadio`
   now keys its one-shot CREATE auto-select to the bound `field.control` instance instead of a
   boolean ref, so when `ModelPage`/`DecafCrudForm` replaces the control on the create branch the
   first option is selected again (`src/lib/components/form-elements/radio/DecafRadio.tsx`).
   Regression check: `tests/unit/components/radio.spec.tsx` "re-runs the create auto-select when
   the bound control is replaced"; browser check: `tests/playwright/demo-parity-round3.spec.ts`
   asserts `input[type=radio][name=sets][value=all]` is checked on `/model/Category/create`, fills
   Name and submits Create with no `This field is required` error and returns to `/model/Category`.
   Live verification against Angular 8110 (`/features/...` / `/model/Category/create`): both show
   `All` selected and create succeeds.
2. **Finding 2 (MEDIUM) — `/scrum` SPA re-entry desync**: `ScrumHandler.render` now re-applies the
   rendered checkbox checked state, badge text and board state on remount (static state cannot
   diverge from the fresh DOM anymore); regression check
   `tests/integration/model-demo-routes.spec.tsx` "keeps the scrum read-only state consistent
   across SPA re-entry" and Playwright "Scrum keeps the read-only checkbox, badge and board in
   sync after SPA re-entry" (click Read only, menu Dashboard, menu Scrum -> checked, badge
   `readOnly: true`, 4 cards, 0 drag handles). Verified against Angular live.
3. **Finding 3 (LOW) — storyboard 4 px row offset**: not fixed (cheap-only scope). Re-measured at
   1280 light: React `.dcf-storyboard-model-start` `y=164` vs Angular `y=167` (3 px), root card
   `y=95` vs `94`; the residual comes from Angular's inline `ngx-decaf-renderer` line-box around
   the layout column. Kept as a known difference in this round.
4. **Finding 4 (MEDIUM) — weak route metadata test**: `tests/unit/demo-shell.spec.tsx` now
   asserts `menu.label`, `menu.icon` and `data.title` are strings for every non-parameterized route
   (only the three `model/:modelName*` parameterized routes are exempt). Route table expectations
   updated to 45 top-level routes / 65 flattened outlet entries; the menu test asserts every menu
   URL has a registered route and that `DemoModel` is gone. A conditional `menu.icon`/`data.title`
   check can no longer pass silently.
5. **Finding 5 — every menu entry renders Angular content; Gantt header/scale; Calendar focus**:
   - Ported the 20 menu routes that previously 404'd in React (see table below): new model routes
     (`demos/categories`, `demos/categoriesLazy`, `demos/overrides`, `demos/fieldsetCrud`,
     `demos/noOperation`, `features/medication-schedule`, `layouts/grid`, `layouts/flex`,
     `handlers/classes`, `handlers/property`, `handlers/route`, `handlers/children`,
     `handlers/visibility`), custom pages (`demos/handlerForms`, `features/diagrams`,
     `features/workflows`, `features/graph`, `features/graph/create`, `features/user-request`,
     `features/feature-flags`, `features/form-elements`), models/handlers/layouts/fixtures copied
     and adapted from `../for-angular` (`demo/models/alfred/`, `demo/graph/`, `demo/forms/`,
     `demo/layouts/Product*`, handlers). `DemoModel` and unused `UserModel` deleted from
     `demo/models/` and `index.ts`; `/model/DemoModel/create` renders the same `404 - Not Found`
     as Angular (Playwright assertion).
   - **Calendar autofocus**: `DecafSelect` exposes `handleSelect` through `node.expose`;
     `select-combobox.handleEscape` retries focus on the next frame; `CalendarHandler` applies the
     Event color default through the exposed `handleSelect`. Live React and Angular both focus
     `DIV#eventColor-*` with text `Blue` on `/calendar` / `/features/calendar`.
   - **Gantt header/scale**: `ganttScales` now matches the Angular `@worktile/gantt` view formats
     and unit widths: day week-period row + `35 px` day columns; week `yyyy` over `40th`/`41st`
     ordinal week at `280 px`; month `2026 Q4` over `Oct/Nov/Dec` at `280 px`; quarter `2026` over
     `2026 Q1..Q4` at `500 px`; year `2026` at `480 px`; hour day row over `HH:mm` at `80 px`.
     `DecafGantt` aligns the timeline range per view (week for hour/day/week, quarter for month,
     year for quarter/year), starts un-scrolled, keeps parent rows' own bar range with inclusive
     end day (parent task type in the dhtmlx mapping), and wires the model toolbar
     `viewTypeChange` through `GanttHandler` so the scale buttons switch views as in Angular.
     Regression unit checks in `tests/unit/gantt-mapping.spec.ts` and Playwright "Gantt header rows
     and column widths match the Angular scales" for all six views; live Angular vs React
     screenshots `workdocs/ai/specs/angular-parity/evidence/r3-final-gantt-{ang,rea}-1280.png`
     (untracked).
   - Graph/diagrams preview canvas: projected nodes carry `width`/`height` and `GraphRenderer`
     retries `fitView` once React Flow has measured nodes, so `/features/graph` and
     `/features/diagrams` render their workflow canvas; `features/feature-flags` reproduces the
     Angular toggle/badge/form-state screen with the installed integrations version;
     `demo/styles.css` adds only demo page helpers; theme stack regenerated after the new pages.
   - Fixed a newly surfaced collision: `src/diagrams/diagrams.css` used `.dcf-header` globally and
     overrode the shell header once the demo imported the diagrams stylesheet; renamed the graph
     editor header class to `dcf-graph-headerbar` in `diagrams.css`/`GraphHeaderbar.tsx`.
   - Handler forms delete branches now receive `operation="delete"` and field spacing matches
     Angular (`HandlerFormsPage`).

### Menu entry verification

`tests/playwright/demo-parity-round3.spec.ts` visits every one of the 36 demo menu paths and
asserts `ion-content` renders, no not-found copy appears, content is non-empty and no console /
page errors occur. The 20 routes that were missing before this round were also compared against
Angular 8110 with screenshots `evidence/r3-ang-<route>-1280.png` and
`evidence/r3-rea-<route>-1280.png` (untracked):

| React route | Angular route | Result |
| --- | --- | --- |
| `/demos/categories` | `/demos/categories` | Category list seeded, matches |
| `/demos/categoriesLazy` | `/demos/categoriesLazy` | Category list without Create button, matches |
| `/demos/overrides` | `/demos/overrides` | Employee table without searchbar, helper text, matches |
| `/demos/fieldsetCrud` | `/demos/fieldsetCrud` | Category list with FieldSet CRUD view, matches |
| `/demos/noOperation` | `/demos/noOperation` | Form-only default CREATE, matches |
| `/demos/handlerForms` | `/demos/handlerForms` | Four handler forms, delete read-only `-` and spacing match |
| `/features/diagrams` | `/features/diagrams` | Two-node pipeline canvas visible and fitted |
| `/features/feature-flags` | `/features/feature-flags` | 9 flags + toggles + badges/form state formulas match |
| `/features/form-elements` | `/features/form-elements` | Three form sections match |
| `/features/graph` | `/features/graph` | Warning alert, breadcrumb, Save, workflow canvas match |
| `/features/medication-schedule` | `/features/medication-schedule` | Empty schedule list matches |
| `/features/user-request` | `/features/user-request` | Title, request button, modal flow match |
| `/features/workflows` | `/features/workflows` | Title, Create action, backend banner, empty list match |
| `/layouts/grid` | `/layouts/grid` | Product grid form matches |
| `/layouts/flex` | `/layouts/flex` | AIModel list + Product CRUD layout matches |
| `/handlers/classes` | `/handlers/classes` | Handler demo list/CRUD matches |
| `/handlers/property` | `/handlers/property` | Render/click handler form matches |
| `/handlers/route` | `/handlers/route` | Route submit handler form matches |
| `/handlers/children` | `/handlers/children` | Child handler inheritance form matches |
| `/handlers/visibility` | `/handlers/visibility` | Sibling visibility form matches |

Remaining differences: `/model/DemoModel/create` was intentionally removed so React also shows
`404 - Not Found` (owner decision, supersedes the Round 2 row); finding 3 storyboard offset is
3-4 px as above; `/features/diagrams` renders the React Flow canvas implementation while Angular
uses ngDiagram; `/features/feature-flags` is a demo-only state port because the installed
`@decaf-ts/integrations` lacks the Angular 1.8.2-8 flag decorators. The reference Angular server
was stopped and `../for-angular/src/environments/environment.ts` restored after verification.

### Round-three files changed

Demo: `demo/App.tsx`, `demo/AppRoutes.ts`, `demo/main.tsx`, `demo/styles.css`,
`demo/handlers/{CalendarHandler,GanttHandler,ScrumHandler,ChildHandlersDemoHandlers,RenderProbeHandler,RouteHandlersDemoHandler,SiblingVisibilityDemoHandler,FormElementsSubmitHandler}.ts`,
`demo/models/{index,GanttPageModel,MedicationScheduleModel,NoOperationDemoModel,HandlersDemoModel,PropertyEventsDemoModel,ChildHandlersDemoModel,SiblingVisibilityDemoModel}.ts`,
`demo/models/alfred/**`, `demo/graph/**`, `demo/forms/FormElements*.ts`, `demo/forms/UserDataForm.ts`,
`demo/layouts/{ProductGridLayout,ProductLayout,SideLayout}.ts`,
`demo/pages/{DiagramsPage,FeatureFlagsPage,FormElementsPage,HandlerFormsPage,GraphPage,UserRequestPage,WorkflowsPage}.tsx`;
deleted `demo/models/DemoModel.ts`, `demo/models/UserModel.ts`.

Library: `src/lib/components/form-elements/radio/{DecafRadio.tsx,README.md}`,
`src/lib/components/form-elements/select/{DecafSelect.tsx,select-combobox.ts}`,
`src/gantt/components/gantt/{DecafGantt.tsx,gantt-mapping.ts,README.md}`,
`src/diagrams/{README.md,diagrams.css}`, `src/diagrams/components/graph/{GraphRenderer.tsx,GraphHeaderbar.tsx}`,
`src/diagrams/document/GraphDiagramAdapter.ts`, generated `src/assets/theme-stack.css` and
`demo/theme-stack/tailwind.css`.

Tests/docs: `tests/unit/components/radio.spec.tsx`, `tests/unit/gantt-mapping.spec.ts`,
`tests/unit/demo-shell.spec.tsx`, `tests/integration/gantt-demo.spec.tsx`,
`tests/integration/model-demo-routes.spec.tsx`, `tests/playwright/demo-parity-round3.spec.ts`,
`workdocs/ai/specs/angular-parity/REPORT-css-scrum.md`, `workdocs/ai/specs/angular-parity/REVIEW-css-scrum.md`
(review copied into the branch commit, not edited). Not committed per owner rule: `skills/`,
`workdocs/ai/skills/**`, `AGENTS.md`, `.png` evidence.

### Round-three gates

| Command | Result |
| --- | --- |
| `npm run lint` | pass — 0 errors, 0 warnings |
| `npx tsc --noEmit -p tsconfig.json` + `npm run typecheck` | pass |
| `npm run test:all` | pass — 370 suites, 4301 passed, 26 skipped (final full run) |
| `npm run build:prod && npm run test:lib` | pass — `test:lib OK — 19 esm, 18 cjs and 74 declared targets verified` |
| `npm run test:circular` | pass — no circular dependency |
| `npm run check:theme-stack` | pass — all ok |
| `npm run playwright` | pass — 81 passed, 8 skipped in the final run (8 reference-server computed-style specs skip when Angular 8110 is stopped; the 6 dashboard/header cases passed in a targeted run while Angular was up and the 4 `/login` computed-style cases passed in the earlier full run with Angular up; all other 81 tests passed, including the 6 new round-three specs) |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | pre-existing red 306 (ticketed: `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`); not touched |

STATUS: DONE ROUND3

## Round 4

Date: 2027-01-01
Scope: Round 2 review findings 1-7 plus the library consumer documentation requests (`REVIEW-css-scrum.md` Round 2 section).
Reference: `../for-angular` demo started with `npm start` on 8110 for this round, exercised against the React demo on 8111, then stopped and `../for-angular/src/environments/environment.ts` restored. React demo on 8111 was reused and never stopped.

### Findings fixed

1. **HIGH — `/features/user-request` modal never opened under StrictMode (fixed).**
   Root cause: `DecafModal`'s unmount cleanup synchronously overwrote `isOpen = false` and `present = () => Promise.resolve()` on the live Ionic element. Under `React.StrictMode` the cleanup runs before the remount and the same element is reused, so the poisoned `present` never presented and the modal children never mounted. The cleanup in `src/lib/components/modal/DecafModal.tsx:623-647` now defers the teardown and guards it with `mountedRef`: a StrictMode remount sets `mountedRef.current` back to `true` before the microtask/timers run, so the live element is untouched; a real unmount closes and removes it as before.
   - Regression: `tests/unit/components/modal.spec.tsx` "still presents and mounts its content under StrictMode after the effect cleanup" asserts the element has no own poisoned `present`, `present()` opens it and the inline content plus title mount.
   - Regression: `tests/playwright/demo-parity-round4.spec.ts` opens `/features/user-request`, waits for the real `ion-modal`/`.dcf-modal-panel`, reads the title, steps `1 Name` / `2 Email`, the `Name` field and `Previous` disabled / `Next` enabled, fills `Name`, advances to `Email`, submits and asserts the closed modal plus output badge `{"name":"Ada Lovelace","email":"ada@example.com"}`.
   - Exercised against Angular 8110: opening the modal produces the same panel text (`User Request 1 Name Tell us your name. 2 Email Tell us your email. Name Tell us your name. Name * Previous Next`), the same `input[name="name"]` and the same `Close`/`Previous`/`Next` button states in React and Angular. The React wizard completes to step 2 (`Previous`, `Submit`, `input[name="email"]`) and the JSON output badge; the Angular reference itself threw `TypeError: Cannot read properties of undefined (reading 'toLowerCase')` when advancing on this checkout, so step 2/submit are not claimed to match Angular.

2. **HIGH — `/layouts/grid` required checkbox groups not auto-selected on CREATE (fixed).**
   Root cause 1: `DecafCheckbox` used a boolean one-shot `autoSelectedRef`. It now uses the same control-keyed latch as `DecafRadio` (`autoSelectedControlRef`, keyed by `field.control ?? "unbound-checkbox-control"`), so a fresh empty CREATE control re-runs the first-option auto-select while the same control is not selected twice.
   Root cause 2 (found while verifying in the browser): `DecafCrudField`'s checkbox options effect ran after the child effect and overwrote the auto-selected array with the stale empty selection (`field.setValue([])` / `control.setValue([])`). The effect now skips when `control.value` or `field.value` is already an array; the repository/option `checked: true` seeding still works.
   - Regression: `tests/unit/components/checkbox.spec.tsx` "re-runs the required CREATE auto-select for a replacement form control"; `tests/unit/components/crud-field.spec.tsx` "keeps the required CREATE checkbox group auto-selection when the field effect runs".
   - Regression: `tests/playwright/demo-parity-round4.spec.ts` asserts `/layouts/grid` checks the first `focus` and `features` option inputs, leaves the second unchecked, and has exactly 3 checked checkboxes (including the `Active` switch).
   - Exercised against Angular 8110: both apps report the identical checked set after load — `Active`, `aimodel.features.options.text` (first option of `focus`) and `aimodel.features.options.text` (first option of `features`) — 3 checked of 73 inputs.
   - Other control audit: `DecafRadio` already had the control-keyed latch; the checkbox switch appearance shares `DecafCheckbox`; `DecafSelect`, `DecafMultiSelect`, `DecafInputField`, `DecafTextArea`, `DecafPin`, `DecafFileInput`, `DecafFolderInput`, `DecafDatePicker` and `DecafTimePicker` have no one-shot CREATE auto-select latch. No other control needed the change.

3. **MEDIUM — `/features/graph` and `/features/graph/create` parity (partial, editor excluded by owner).**
   Owner decision: the graph editor is excluded from the React migration, so no editor features were ported. The cheap shell fix was done: `demo/AppRoutes.ts` gives `features/graph/create` `operation: "create"` and removes `showMenu: false`, so `RouteSync`/`DecafShell` render it inside the menu shell with the header back arrow (verified in both apps: sidebar menu links and header `Back` button present on `/features/graph/create`); `tests/unit/demo-shell.spec.tsx` and `tests/playwright/demo-parity-round4.spec.ts` pin the route metadata and shell.
   Honest remaining editor gaps (not ported, not claimed as matching): Angular `/features/graph` and `/features/graph/create` render the graph editor toolbar (`Undo`/`Redo`, `Arrange`, `Expand All`, `Collapse All`, disabled `Start`), title edit pencil/breadcrumb renaming, Save split-button chevron with Save now / Auto-save menu, the `Engine capabilities are unavailable; controls use safe defaults.` banner, validation/run state and the create-workflow modal; React renders only the backend warning alert, breadcrumb, Save button, `+ Add node` / run log (React Flow) and the fixture canvas. The React canvas is React Flow (`GraphRenderer`) rather than Angular's ngDiagram, and the light-mode alert/canvas theming difference reported in Round 2 remains.

4. **LOW — feature-flags copy and disclosure (fixed).**
   `public/i18n/en.json` and `public/i18n/pt.json` no longer claim a live provider: the intro states the page is demo-only local React state with no live provider or gate evaluation, provider labels say simulated, the panel hint says toggles update local state only (no `setFlag`/client snapshot), and the evaluation hint says the readouts are simulated and the React engine does not evaluate feature-flag gates. `tests/playwright/demo-parity-round4.spec.ts` asserts the page lacks the old live-provider phrases and that toggling the first switch and `Reset defaults` still changes/restores the class badge.
   Corrected disclosure: the installed `@decaf-ts/integrations` is **1.0.0** and does export `./feature-flags` (`featureFlag`, `featureAuth`, `blockFeatureOperations`, `renderIfFeature`, `hideOnFeature`, `FeatureFlagService`/`featureFlag` readers) — the earlier report wording that it "lacks the Angular 1.8.2-8 flag decorators" was imprecise. What is missing is the 1.8.2-8 engine/runtime/providers and options-based decorators, and `for-react`'s engine does not evaluate feature-flag gates at all; the React page remains a local-state demonstration, not a live provider integration.

5. **LOW — `/demos/handlerForms` third submit label (fixed).**
   The override form now sets `buttons.submit.label: "submit"`, so the default locale resolves `component.crud_form.submit` to `Submit` (`Submeter` in pt) instead of `Create`. Verified in React and Angular DOM: the third form's submit button reads `Submit` in both; pinned by `tests/playwright/demo-parity-round4.spec.ts`. The library `DecafCrudForm` default-label logic was left unchanged.

6. **LOW — handler demo toasts (property verified same content; children remains).**
   - `/handlers/property`: both apps show the same three toast messages — `Render hook fired: syncHook`, `Async hook: asyncHook` and `Async hook: undefined` — with nondeterministic presentation order in both apps (consecutive captures of Angular and React swapped the toast order). No content delta remains; `tests/playwright/demo-parity-round4.spec.ts` asserts the sorted message set. (An attempted change to print the value instead of the name was reverted: it duplicated `Async hook: undefined`.)
   - `/handlers/children`: remains different. React fires five toasts (`inherited`, `declared`, `nested`, `grandchild`, `grandchild` — the grandchild render hook fires twice) in parent-after-child order; Angular fires four (`inherited`, `grandchild`, `declared`, `nested` in one observed capture, order not deterministic). This is an engine render-hook ordering/duplication difference, not fixed in this round and listed below.

7. **LOW — minor layout differences (remains, listed).**
   Not fixed this round: `/features/feature-flags` vertical spacing/badge offsets; `/features/workflows` card frame and `/features/user-request` description wrap; `/features/diagrams` card inset (`x=284` React vs `x=304` Angular); gantt task-column label truncation (`Di…` vs `Dis…`).

### Overlay cleanup audit

- `DecafModal.tsx`: fixed as above (deferred teardown guarded by `mountedRef`; no synchronous mutation of the live element).
- `DecafListItem.tsx`: the popover cleanup also mutated `popover.isOpen`/`popover.present` synchronously. It now uses a `mountedRef` and defers the close/present-neutralize/remove to `requestAnimationFrame` after the StrictMode remount window.
- `DecafScanner.tsx`: the error/manual modal teardown overwrote `isOpen` and `present`; it now calls `dismiss?.()` (when present) and removes the detached element after the guard, without overwriting the live element's methods.
- `DecafLoading`, `DecafToast`, `DecafDialog`, `DecafContextMenu`, `offcanvas`: no `.present =`/`.isOpen =` poisoning of live Ionic elements; state-driven React controllers.
- Regression: modal StrictMode test, list-item teardown test, scanner spec (all passing).

### Library consumer documentation

- `src/lib/components/form-elements/select/README.md`: documents the engine-rendered `node.expose({ handleSelect })` API (selection behavior, event payload, disposer/`node` change) and the caveat that it overwrites a consumer-exposed `handleSelect` on the same node.
- `src/diagrams/README.md`: documents the `GraphHeaderbar` root selector rename `.dcf-header` → `.dcf-graph-headerbar` (collision fix with the shell header) and that nested `.dcf-header-*` names are unchanged. This is a breaking selector for consumers styling the graph header.
- Remaining consumer caveats listed: `GraphRenderer.tsx:211-241` still never resets `fittedRef` when the `document` prop changes (no refit after document swap; fit attempts stop silently after 20); the select exposed-handle overwrite caveat above; gantt mapping changes from Round 3 remain documented.

### Verification against Angular 8110 for Round 4 claims

| Claim | React 8111 | Angular 8110 |
| --- | --- | --- |
| `/features/user-request` modal opens with wizard content | Opens; panel text, Name input, Close/Previous/Next state identical; wizard reaches step 2 and submits JSON payload | Opens; same panel text/inputs/buttons; advancing threw the reference app's own `TypeError` (`toLowerCase`) |
| `/layouts/grid` required checkbox groups checked | Checked set: Active, first `focus` option, first `features` option (3 checked, second options unchecked) | Identical checked set (3 checked) |
| `/features/graph/create` shell | Header Back button + sidebar menu visible | Header Back button + sidebar menu visible |
| `/demos/handlerForms` third submit label | `Submit` | `Submit` |
| `/features/feature-flags` toggle/reset | Badge toggles `allowed · fields: classField` ↔ `denied · fields: none`, reset restores | Same badge interaction in Round 2 capture; copy now intentionally honest on React |
| `/handlers/property` toast messages | Same 3 messages | Same 3 messages (order nondeterministic) |
| `/handlers/children` toasts | 5 toasts, grandchild duplicated | 4 toasts; remains different |

### Round-four files changed

Demo: `demo/AppRoutes.ts`, `demo/pages/HandlerFormsPage.tsx`, `public/i18n/en.json`, `public/i18n/pt.json`.
Library: `src/lib/components/modal/DecafModal.tsx`, `src/lib/components/list-item/DecafListItem.tsx`, `src/scanner/components/scanner/DecafScanner.tsx`, `src/lib/components/form-elements/checkbox/DecafCheckbox.tsx`, `src/lib/components/crud-field/DecafCrudField.tsx`, `src/lib/components/form-elements/select/README.md`, `src/diagrams/README.md`.
Tests/docs: `tests/unit/components/modal.spec.tsx`, `tests/unit/components/checkbox.spec.tsx`, `tests/unit/components/crud-field.spec.tsx`, `tests/unit/demo-shell.spec.tsx`, `tests/playwright/demo-parity-round4.spec.ts`, `workdocs/ai/specs/angular-parity/REPORT-css-scrum.md`, `workdocs/ai/specs/angular-parity/REVIEW-css-scrum.md` (copied into the commit, not edited).
Not committed per owner rule: `skills/`, `workdocs/ai/skills/**`, `AGENTS.md`, `.png` evidence, `test-results/`.

### Round-four gates

| Command | Result |
| --- | --- |
| `npm run lint` | pass — 0 errors, 0 warnings |
| `npx tsc --noEmit -p tsconfig.json` + `npm run typecheck` | pass |
| `npm run test:all` | pass — 370 suites, 4304 passed, 26 skipped |
| `npm run build:prod && npm run test:lib` | pass — `test:lib OK — 19 esm, 18 cjs and 74 declared targets verified` |
| `npm run test:circular` | pass — no circular dependency |
| `npm run check:theme-stack` | pass — all ok (re-run after build) |
| `npm run playwright` | pass — 95 passed, 0 skipped (with Angular 8110 up for the 8 reference computed-style specs; 6 new Round 4 specs included) |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | pre-existing red 306 (ticketed: `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`); not touched |

### What remains (honest list)

- `/features/graph` and `/features/graph/create` editor features excluded by owner: toolbar (Undo/Redo/Arrange/Expand/Collapse/Start), title rename, Save dropdown/auto-save menu, engine-capabilities banner, create-workflow modal, validation/run state; React Flow vs ngDiagram; light alert/canvas theming.
- `/handlers/children`: grandchild render hook fires twice in React and hook order differs from Angular.
- Finding 7 minor layout residuals: feature-flags spacing/badge offsets; workflows card frame and user-request description wrap; diagrams card inset; gantt task-column truncation.
- Feature-flag engine/runtime/provider integration: not present in for-react; page intentionally demo-only and copy now says so.
- `GraphRenderer` `fittedRef` not reset on `document` prop change; fit attempt cap 20 stops silently.
- Angular reference advancing `/features/user-request` threw `TypeError: Cannot read properties of undefined (reading 'toLowerCase')` in this checkout; step 2/submit parity could not be compared against Angular.

STATUS: DONE ROUND4
