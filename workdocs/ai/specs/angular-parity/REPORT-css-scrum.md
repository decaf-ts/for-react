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

STATUS: DONE ROUND2
