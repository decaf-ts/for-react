# Review: for-react demo parity with for-angular (CSS and demo page port)

Date: 2027-01-01
Reviewer: independent review (clean context), read-only on code
Range: `23b0436..HEAD` (commits `5aaaa61`, `6839291`)
Implementer report: `workdocs/ai/specs/angular-parity/REPORT-css-scrum.md`
Reference: `../for-angular` (read-only; demo started on 8110 for this review and stopped afterwards, `src/environments/environment.ts` restored)
Owner server: React demo on 8111 reused, never stopped

## Method

- Read the full diff of the range (demo routes/models/handlers/pages, library changes, theme stack, Jest and Playwright specs) and compared each ported model/handler/component against its `for-angular` counterpart.
- Independently opened both apps with Playwright (light/dark, 1280x900 and 375x812) on `/scrum` vs `/features/scrum`, `/kanban` vs `/features/kanban`, `/storyboard` vs `/features/storyboard`, `/steps-form` vs `/features/steps-form`, `/dashboard`, `/login`, `/demos/fieldset`, `/demos/listOnly`, `/model/Category`, `/model/Category/create`, `/builders/model`, `/features/ascii`, `/demos/categories`, `/demos/overrides`, `/cron`, `/math`, `/calendar`, `/charts`, `/code-editor`, `/barcode`, `/dashboard-builder`, `/gantt`.
- Probed computed styles for buttons in base/hover/keyboard-focus states (scrum Reset light and dark, storyboard Start) and drove live interactions (checkbox, radio, reset, SPA menu navigation, create submit).
- Re-ran every gate through `package.json` scripts: `npm run lint` (pass), `npx tsc --noEmit -p tsconfig.json` + `npm run typecheck` (pass), `npm run test:all` (370 suites, 4299 passed, 26 skipped), `npm run build:prod && npm run test:lib` (`test:lib OK — 19 esm, 18 cjs and 74 declared targets verified`), `npm run test:circular` (pass), `npm run check:theme-stack` (pass), `npm run playwright` (83 passed).
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` remains red (306 unowned files), pre-existing and covered by `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`.

## Findings

### HIGH

**1. Required radio group is not auto-selected on `/model/Category/create` (CRUD create via `ModelPage`), breaking parity and required validation**
- Where: `/model/Category/create` (React 8111 vs Angular 8110), rendered by `demo/pages/ModelPage.tsx:167-177` through `DecafRenderer`; auto-selection effect in `src/lib/components/form-elements/radio/DecafRadio.tsx:121-147`.
- Failure: in both light/dark and at 1280 and 375, Angular renders Period with `All` selected (`input[value="all"].checked === true`); React renders all four radios unchecked. `DecafRadio` has the `CREATE` auto-select effect and the same model does auto-select inside `/steps-form` (React) and in the unit spec, so the create-page path resets/clears the value after the effect and `autoSelectedRef` prevents a second attempt.
- Functional consequence: filling only `Category name` and clicking Create shows `* This field is required.` on React (`/model/Category/create` stays, no submit); Angular submits with no validation error. The same missing selection happens on `/model/DemoModel/create` (gender radio and nested category radio group).
- Report impact: `REPORT-css-scrum.md:223` marks `/model/Category/create` as "OK" for 1280 light/dark and 375 light/dark; the screenshots show the mismatch (`model-category-create-*`).
- Fix direction: make the first-option selection persist on the `ModelPage` create branch (trace the form value sync/reset that runs after the radio effect in `DecafCrudForm`/`useRgxForm` and either apply the default before the reset or re-run auto-select when the control is still empty). Add a regression assertion on the rendered radio checked state for the create route.

### MEDIUM

**2. `/scrum` state desync after SPA re-entry: checkbox renders unchecked while the board stays read-only**
- Where: `demo/handlers/ScrumHandler.ts:62-66` (static `checked`), `:93-118` (`sync()` writes `ScrumHandler.checked` into captured nodes), `:175-179` (`render` re-captures checkbox nodes but never re-syncs `checked`).
- Failure (reproduced): open `/scrum`, click `Read only` (badge `readOnly: true`, 0 `.dcf-kanban-card__handle`), open Dashboard from the menu, click Scrum again. React: the `Read only` checkbox renders unchecked but the sprint board still has 0 drag handles (read-only); the first click checks the box and the board stays read-only, the second click clears it. Angular keeps the checkbox checked, the badge and the read-only board consistent.
- Cause: the static `checked` record survives the remount while the freshly rendered checkbox starts from the model default `false`; `sync()` then applies the stale static record to the new board. The Angular handler reads the captured checkbox state (`checkbox.checked()`) instead.
- Fix direction: on checkbox capture, re-derive `checked` from the rendered checkbox value (or reset `checked` on mount) so handler state and DOM state cannot diverge across route re-entry. Add a Playwright check for menu navigation away/back.

### LOW

**3. Storyboard grid row offset of 4 px**
- Where: `demo/models/StoryboardPageModel.ts:83-88` (root layout) — `.dcf-storyboard-model-start` base box is at `y=163` in React and `y=167` in Angular at 1280 light; the following rows stay 4 px higher. Horizontally identical, no overflow at 375/1280. Already disclosed in the report; keep as a known difference or align the row height.

**4. Test guard weakened on route metadata**
- Where: `tests/unit/demo-shell.spec.tsx:156-166`.
- Problem: the menu icon and data title assertions became conditional (`if (route.menu?.icon !== undefined)`), so any page route can now drop its `menu.icon` or `data.title` without failing the suite. Restrict the exemption to the parameterized `model/:modelName*` routes (the only routes legitimately without menu/title) instead of making the check optional for all routes.

**5. Pre-existing (not introduced in this range): menu entries without a for-react route land on the in-shell 404**
- Where: `demo/App.tsx:243-291` menu-only entries; reproduced on `/demos/categories` and `/demos/overrides` (React renders 404; Angular renders the Category list and the Employee list empty state). `/gantt` also still differs in the chart header/scale and `/calendar` autofocuses the Event color field only in Angular. These routes predate the reviewed range and are documented as out-of-scope deviations in the report, but they remain visible gaps against the owner's "every demo page should match Angular" expectation.

## Library changes and consumer impact (checked, no finding)

- `src/lib/components/crud-form/DecafCrudForm.tsx:591-596`: clear/delete buttons wrapped in `div` inside `dcf-buttons-grid`, matching Angular's read/delete template and the read Back button padding (65 px measured in both).
- `src/lib/components/list/DecafList.tsx:447-471`: `dcf-list-search` moved to the wrapper and `expand="block"` removed from the create button. Angular puts the class on the `ngx-decaf-searchbar` host and its `expand="block"` renders 79 px (host-sized) — the React removal is the correct DOM-level adaptation; both apps render Create at 79 px right-aligned and the searchbar at 729 px at 1280.
- `src/lib/components/searchbar/DecafSearchbar.tsx:387-411`: `node.expose` API registered once per node, cleanup returned; unit spec asserts exposed names and disposal.
- `src/lib/engine/constants.ts:123-129`: `DefaultListEmptyOptions` matches Angular verbatim; `component.list.empty.create` exists in `src/lib/i18n/data/en.json`; list and table gates (`showButton && link`, table `showButton ? model`) match Angular.
- `src/scrum/components/scrum-backlog/DecafScrumBacklog.tsx:238-265` and `DecafScrumSprintBoard.tsx:234-249`: labels/messages now go through `translate(value || default)`, matching Angular's `resolvedX() | translate`; literal custom strings pass through, key inputs resolve (spec added for both).

## Route sweep results (independent screenshots and probes)

- Parity confirmed light + dark at 1280 and 375: `/scrum`, `/kanban`, `/storyboard`, `/steps-form`, `/dashboard`, `/login`, `/demos/fieldset`, `/demos/listOnly`, `/builders/model`, `/features/ascii`, `/cron`, `/math`, `/barcode`, `/charts`, `/code-editor`, `/dashboard-builder`.
- Reset button (scrum) and Start Tutorial button computed styles are identical in base, hover and keyboard focus, light and dark: colour, transparent fill, hover background (`oklch(0.946598 0.022335 287.201)` light / `oklab(0.466031 0.0659164 -0.212933 / 0.1)` dark), border, radius 8 px, focus box-shadow and box geometry `[318,189,58,28]` (scrum reset) match.
- Kanban radio select/reset works identically in both apps (reset clears the selection and restores 7 cards).
- Removed React pages/routes/models (`/crud`, `/components`, `/fieldset`, `/list-model`, `/model-builder`, `/model`, `AIVendorModel`, `CardTitle`, `Switcher`, `ProductItem`, `ExpiryDateField`, `FieldsetForm`) have no live Angular counterpart that React lost; Angular's demo routes do not use a matching `AIVendorModel`, and the old storyboard multi-scenario Playwright tests exercised library behaviour still covered by `tests/unit/components/storyboard-tutorial.spec.tsx` (59 tests incl. placements, keyboard block, timeout).

## Verdict

Findings 1 (functional + visual mismatch on an in-scope create route claimed OK) and 2 (interaction state desync on `/scrum` after SPA re-entry) must be fixed before approval.

CHANGES REQUESTED

## Round 2

Date: 2027-01-01
Scope: diff `6839291..7580063` (single commit `7580063`) and the "Round 3" section of `REPORT-css-scrum.md`.
Reference: `../for-angular` demo started on 8110 for this review and stopped afterwards; `src/environments/environment.ts` restored. React demo on 8111 reused, never stopped.

### Method

- Read every file of the diff: radio/select/gantt/diagrams library changes, `demo/App.tsx`, `demo/AppRoutes.ts`, new pages, models, layouts, handlers, styles, tests, theme stack.
- Re-verified findings 1, 2, 4 and 5 independently in the browser (Playwright, light and dark at 1280): radio on `/model/Category/create`, scrum SPA re-entry against Angular `/features/scrum`, route metadata specs, and menu-route parity.
- Captured paired React/Angular screenshots for all 21 newly ported routes in light, plus dark pairs for representative routes (graph, graph/create, feature-flags, form-elements, diagrams, layouts/grid, handlers), and ran interaction probes against both apps (feature-flag toggles/reset, handler-forms buttons, user-request modal, scrum SPA re-entry, graph Save, layouts/grid checkbox states).
- Re-read the library changes for consumer impact and any remaining references to the renamed diagrams class.
- Re-ran the gates through `package.json` scripts with Angular 8110 up.

### Gate results

| Command | Result |
| --- | --- |
| `npm run lint` | pass |
| `npx tsc --noEmit -p tsconfig.json` + `npm run typecheck` | pass |
| `npm run test:all` | pass — 370 suites, 4301 passed, 26 skipped |
| `npm run build:prod && npm run test:lib` | pass — `test:lib OK — 19 esm, 18 cjs and 74 declared targets verified` |
| `npm run test:circular` | pass |
| `npm run check:theme-stack` | pass |
| `npm run playwright` | pass — 89 passed, 0 skipped (with Angular up the 8 reference-server specs run) |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | pre-existing red 306, ticketed `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md` |

### Round 1 findings re-verified on screen

- **Finding 1 (radio auto-select): fixed.** `/model/Category/create` now renders `All` checked with focus ring in light (matches Angular); the Playwright round-3 radio/create spec passes. Root fix in `src/lib/components/form-elements/radio/DecafRadio.tsx:122-136` is sound.
- **Finding 2 (scrum SPA re-entry): fixed.** React `/scrum` keeps the `Read only` checkbox checked and the read-only badge after Dashboard → Scrum, matching Angular `/features/scrum`; independent checkbox mask `[false,false,true]` before and after re-entry in both apps. The integration and Playwright regression tests exist and pass.
- **Finding 4 (route metadata test): fixed.** `tests/unit/demo-shell.spec.tsx:161-205` again asserts `typeof menu.label/icon === "string"` and `typeof data.title === "string"` for every non-parameterized route (only `""`, `home`, `**`, `model/:modelName*` exempt); the route table expectations are 45/65. Passes.
- **Finding 5 (menu routes): partially fixed.** All 36 menu paths render without 404/console errors (round-3 Playwright sweep passes). Light pairs match for `/demos/categories`, `/demos/categoriesLazy`, `/demos/overrides`, `/demos/fieldsetCrud`, `/demos/noOperation`, `/features/form-elements`, `/features/medication-schedule`, `/features/workflows`, `/layouts/flex`, `/handlers/classes`, `/handlers/route`, `/handlers/visibility`, `/handlers/property`, `/handlers/children` (toast text deltas below), `/features/diagrams` (React Flow vs ngDiagram, disclosed). Calendar autofocus now shows the focus ring on Event color in both; gantt headers/widths now match Angular across the sampled scales (minor task-column truncation remains: `Di…` vs `Dis…`). Remaining mismatches are findings 1–3 and 5–6 below.

### Findings

#### HIGH

**1. `/features/user-request` modal never opens in React; report claims "modal flow match"**
- Where: `demo/pages/UserRequestPage.tsx:78-99` (`DecafModal isOpen={open} inlineContent={...}`), `demo/main.tsx:87` (`React.StrictMode`), `src/lib/components/modal/DecafModal.tsx:630-641`.
- Failure (reproduced): clicking `Request User Data` leaves an `<ion-modal class="... overlay-hidden hydrated" is-open>` with `innerHTML.length === 0`; no backdrop/panel appears (screenshot `r2-modal-react.png`). Angular `/features/user-request` opens the wizard modal (`User Request`, step 1/2 `Name`/`Email`, `Name` field, `Previous`/`Next`; screenshot `r2-modal-angular.png`). The trigger stays disabled (`pending=true`) and the flow cannot be completed or cancelled.
- Root cause: before any click, the modal element already has an own `present` property `() => Promise.resolve()` (`ownPresent === true`). `DecafModal`'s unmount cleanup overrides `element.isOpen = false` and `element.present = () => Promise.resolve()`; under StrictMode's mount→cleanup→mount cycle the element is reused and `present` stays poisoned, so Ionic's inline overlay never presents, never emits `willPresent`, and its children are never mounted. Calling `modal.present()` manually also resolves as a no-op.
- Report impact: the Round 3 table (`REPORT-css-scrum.md:352`) asserts "Title, request button, modal flow match"; the Playwright round-3 spec only checks the route renders and never opens the modal.
- Fix direction: do not mutate the live overlay element's methods on cleanup (or restore them on re-mount / skip cleanup for a still-connected element), and add a regression test that opens the modal and asserts its content. `DecafModal.tsx` is unchanged in this diff, but the new port is unusable as shipped.

**2. `/layouts/grid` required checkbox group is not auto-selected on CREATE (same bug class as Round 1 finding 1, fixed only in radio)**
- Where: `src/lib/components/form-elements/checkbox/DecafCheckbox.tsx:135-161` (boolean `autoSelectedRef`), rendered for `AIModel.features` (`demo/models/alfred/AIModel.ts:120-134`).
- Failure (reproduced, light and dark): Angular `/layouts/grid` checks the first `Features` option (`aimodel.features.options.text`); React renders all 36 option inputs unchecked (checkbox mask differs: Angular `[true,true,...]` vs React `[true,false,...]`; DOM `Features` group states all `false` in React, first `true` in Angular).
- Cause: identical control-replacement pattern that broke `DecafRadio`; `DecafCheckbox` still latches with a one-shot boolean ref, so when the create form swaps in a fresh empty control the auto-select does not run again.
- Report impact: `REPORT-css-scrum.md:354` marks `/layouts/grid` as "matches".
- Fix direction: apply the same control-keyed latch used in `DecafRadio` and add the matching unit/browser assertion.

#### MEDIUM

**3. `/features/graph` and `/features/graph/create` do not match Angular; the create route also loses the shell/back arrow**
- Where: `demo/pages/GraphPage.tsx:60-117` (static alert + breadcrumb + Save + `GraphRenderer` only), `demo/AppRoutes.ts:282-297` (`features/graph/create` with `showMenu: false`), `demo/App.tsx:315-316` (excludes `features/graph/` from the page shell). Angular: `../for-angular/src/app/AppRoutes.ts:153-167` (`graph/create` is a child with no `showMenu: false`, inherits menu shell and renders the back arrow; `data: { operation: CREATE }`).
- Failure (light and dark): Angular `/features/graph` shows the toolbar (`Undo`/`Redo`, `Arrange`, `Expand All`, `Collapse All`, disabled `Start`), title edit pencil, Save dropdown chevron and the `Engine capabilities are unavailable; controls use safe defaults.` banner; React shows only alert/breadcrumb/Save/+Add node/Run log, a light-themed alert with dark React Flow nodes in light mode, and no engine-capability banner. Angular `/features/graph/create` renders inside the shell with sidebar, back arrow and inset content; React renders the identical fullscreen bare canvas (no sidebar, no back arrow), ignoring the create operation.
- Report impact: the Round 3 table (`REPORT-css-scrum.md:350`) marks `/features/graph` as "Warning alert, breadcrumb, Save, workflow canvas match", and the remaining-differences paragraph only discloses the React Flow engine for `/features/diagrams`, not for graph. The missing page controls and the create-route shell are not just an engine swap.

#### LOW

**4. Feature-flags "demo-only state port" is true in substance, but the report reason is imprecise and the page copy misrepresents it as live**
- Where: `demo/pages/FeatureFlagsPage.tsx:106` (local `useState`), `:126-205` (derived badges), `:195` (hardcoded `unknown=true/FLAG_NOT_FOUND · notReady=false/PROVIDER_NOT_READY`), `:47-70` toggles; no import from `@decaf-ts/integrations`; page copy from i18n claims "Toggle the builtin in-memory provider", "Every change calls the provider setFlag and re-warms the client snapshot", "Live getBooleanDetails readouts".
- Honesty check: the installed `@decaf-ts/integrations` is **1.0.0** and does export `./feature-flags` with `featureFlag`, `featureAuth`, `blockFeatureOperations`, `renderIfFeature`, `hideOnFeature`, `FeatureFlag.service` and readers — contrary to the report wording "lacks the Angular 1.8.2-8 flag decorators". What is missing is the 1.8.2-8 engine/runtime/providers and the options-based decorators, and `for-react`'s engine does not evaluate feature-flag gates at all. Interaction parity is real: clicking the first switch and `Reset Defaults` produces the same badge texts in React and Angular; total text content matches apart from shell offset. Layout is tighter than Angular (`allowed · fields: classField` badge at y=754 vs y=842; provider rows and `Reset Defaults` spacing differ). Disclosure should state the real gap (no engine/runtime/provider in for-react and no gate evaluation) and the page should not claim live provider readouts it does not perform.

**5. `/demos/handlerForms` third form submit label differs: "Create" vs Angular "Submit"**
- Where: `demo/pages/HandlerFormsPage.tsx:207-216` (override form, no `operation`), `src/lib/components/crud-form/DecafCrudForm.tsx:372-389` (default submit label resolves to `create` and translates to "Create").
- Failure: DOM button lists are identical except the third form's submit button reads `Create` in React and `Submit` in Angular. This is a pre-existing `DecafCrudForm` default-label difference exposed by the new port; the other three forms (secondary action, delete defaults, delete overrides) match.

**6. Handler demo toast text deltas on new routes**
- `/handlers/property`: bottom toast shows `Async hook: asyncHook` in React vs `Async hook: undefined` in Angular (React reads the event name; Angular reads an undefined payload). `/handlers/children`: toast shows `Child render [grandchild]` in React vs `Child render [nested]` in Angular (hook firing order differs). Layouts match.

**7. Minor layout differences on new routes**
- `/features/feature-flags` vertical spacing/badge offsets (above); `/features/workflows` card frame and `/features/user-request` description wrap slightly narrower than Angular; `/features/diagrams` card inset differs (React x=284 vs Angular x=304) beyond the disclosed engine swap; gantt task-column labels truncate one character earlier (`Di…` vs `Dis…`).

### Library changes — consumer impact

- `DecafRadio` (`src/lib/components/form-elements/radio/DecafRadio.tsx:122-136`): control-keyed one-shot latch; safe for consumers (only re-runs auto-select while the value is empty and only when the control instance changes), README updated, unit test added. The same fix is missing in `DecafCheckbox` (finding 2).
- `DecafSelect` (`src/lib/components/form-elements/select/DecafSelect.tsx:172-300`): exposes `handleSelect` on the render node with a disposer (`render-tree.ts:347-360`); additive, cleanup runs on node change/unmount. Caveat: it overwrites any consumer-exposed `handleSelect` on the same node, and the new exposed method is not documented in the select docs/skills. `select-combobox.ts:226-241` only adds a next-frame focus retry; no regression found.
- Gantt (`src/gantt/components/gantt/gantt-mapping.ts`, `DecafGantt.tsx`): `ganttScales` formats/widths/structure changed, parent task `type` changed `'project' → 'task'`, non-milestone `end_date` is now inclusive end-of-day, timeline range is aligned per scale, `initial_scroll=false`, `smart_rendering=false`. Unit tests updated and component README documents the new header widths/range/parent rules. Anyone depending on the old mapping values/type sees different output; no root-entry public API break.
- Diagrams CSS rename (`src/diagrams/diagrams.css:740,1152`, `GraphHeaderbar.tsx:71`): `.dcf-header` → `.dcf-graph-headerbar` fixes the collision with the shell `header.dcf-header`; no stale references remain in source/tests/demo/skills outside shell code. It is a breaking selector for consumers styling the graph header through `.dcf-header`, and `src/diagrams/README.md` only mentions the GraphRenderer change, not this rename.
- `GraphRenderer.tsx:211-241`: fit retry is safe and fixes the demo canvas, but `fittedRef` never resets when the `document` prop changes, so consumers swapping documents get no refit; attempts stop silently after 20.
- `GraphDiagramAdapter.ts:723-736`: adding `width`/`height` to member nodes is additive (keeps `size`); no consumer break found.

### Verdict rationale

Findings 1 (new `/features/user-request` modal flow broken while the report claims it matches) and 2 (required checkbox auto-select parity bug on `/layouts/grid`, same class as the fixed radio issue) are functional defects on in-scope routes and block approval. Finding 3 is a medium parity gap on the newly ported graph routes and their shell config. The library changes themselves are safe for consumers apart from the two documentation gaps noted.

CHANGES REQUESTED

## Round 3

Date: 2027-01-01
Scope: commit `1b74ff6` and the "Round 4" section of `REPORT-css-scrum.md`; re-verification of the Round 2 findings, overlay cleanup and checkbox/crud-field library changes, gates, and the Angular `/features/user-request` `TypeError`.
Reference: `../for-angular` demo started on 8110 for this review and stopped afterwards; `src/environments/environment.ts` restored. React demo on 8111 reused, never stopped.

### Method

- Read the full commit diff (18 files): modal/list-item/scanner overlay teardown, checkbox/crud-field auto-select, graph/create route metadata, handler-forms label, feature-flags i18n, READMEs, unit/Playwright specs.
- Re-verified every Round 2 finding in the browser with Playwright against React 8111 and Angular 8110 at 1280x900 (DOM state, wiring, screenshots), including driving the React user-request wizard to submit and reproducing the Angular `TypeError`.
- Read the overlay cleanup call sites and their tests (modal/list-item/scanner) and traced the checkbox/crud-field effect ordering for consumer regressions.
- Re-ran every gate through `package.json` scripts with Angular 8110 up.

### Gate results

| Command | Result |
| --- | --- |
| `npm run lint` | pass |
| `npx tsc --noEmit -p tsconfig.json` + `npm run typecheck` | pass |
| `npm run test:all` | pass — 370 suites, 4304 passed, 26 skipped |
| `npm run build:prod && npm run test:lib` | pass — `test:lib OK — 19 esm, 18 cjs and 74 declared targets verified` |
| `npm run test:circular` | pass |
| `npm run check:theme-stack` | pass |
| `npm run playwright` | pass — 95 passed, 0 skipped (Angular 8110 up; all 6 Round 4 specs included) |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | pre-existing red 306 unowned files, ticketed `TICKET-01-01-2027-01-check-program-mjs-baseline-unowned-files.md`; not touched |

### Round 2 findings re-verified on screen

1. **`/features/user-request` modal (Round 2 HIGH) — fixed.** Clicking `Request User Data` opens `ion-modal` (`show-modal`, panel visible). Step 1 panel text, `input[name="name"]`, and `Previous` disabled / `Next` enabled match Angular exactly (`User Request | 1 Name ... | 2 Email ... | Name | Tell us your name. | Name | * | Previous | Next`). React advances to step 2 (`Email`, `input[name="email"]`, `Previous` enabled, `Submit`), submits, closes the modal and writes the output badge; no console/page errors. The new unit StrictMode test and Playwright round-4 modal spec exist and pass.
2. **`/layouts/grid` required checkbox groups (Round 2 HIGH) — fixed.** React and Angular now report the identical checked set on load: indices `[0, 1, 37]` of 73 inputs (Active switch, first `focus` option, first `features` option = `aimodel.features.options.text`), second options unchecked. Root fixes in `DecafCheckbox.tsx:135-152` (control-keyed latch) and `DecafCrudField.tsx:422-434` (no overwrite of an array value) align with the observed result; unit and Playwright specs pass.
3. **`/features/graph` and `/features/graph/create` (Round 2 MEDIUM) — shell fixed; editor gap disclosed.** React `/features/graph/create` now renders inside the shell: header `Back` button visible, sidebar menu with 38 links, main content rect `x=240 y=64 w=1040` identical to Angular's. `/features/graph` still hides the menu (matching Angular). The remaining editor differences (toolbar Undo/Redo/Arrange/Expand All/Collapse All/Start, title rename, Save split menu, engine-capabilities banner, create-workflow modal, validation/run state, React Flow vs ngDiagram, light theming) are listed verbatim in the Round 4 "What remains" section and attributed to an owner exclusion; they are not minor visually but are honestly disclosed and not claimed as matching.
4. **Feature-flags honesty (Round 2 LOW) — fixed.** `public/i18n/en.json` and `pt.json` now state demo-only local React state, simulated provider, no live provider or gate evaluation; the old live-provider phrases are absent from the React page (`Demo-only controls`, `Provider (simulated)`, `no provider setFlag call or client snapshot`, `Simulated evaluation readouts` present in both locales). Toggle/reset behavior still works; Playwright round-4 spec asserts the copy and the badge interaction. The report's corrected disclosure (installed `@decaf-ts/integrations` 1.0.0 exports `./feature-flags` decorators; engine/runtime/providers missing and for-react does not evaluate gates) is accurate.
5. **`/demos/handlerForms` third submit label (Round 2 LOW) — fixed.** Button lists now match Angular exactly; the third form (`Submit/clear overrides`) renders `Submit` in both. Playwright spec passes.
6. **Handler demo toasts (Round 2 LOW) — property fixed by verification, children disclosed.** `/handlers/property`: React and Angular show the same three toast messages (`Render hook fired: syncHook`, `Async hook: asyncHook`, `Async hook: undefined`), order differs nondeterministically in both. `/handlers/children`: React fires 5 toasts (grandchild twice), Angular 4; remains and is listed in "What remains".
7. **Minor layout residuals (Round 2 LOW)** — unchanged and listed: feature-flags spacing/badge offsets, workflows card frame and user-request description wrap, diagrams card inset, gantt task-column truncation. Accepted as honest and minor.

### Angular `TypeError` on `/features/user-request` — reproduces

- **Yes, reproduces on the reference checkout.** On Angular 8110, open `/features/user-request`, click `Request User Data`, fill `Name` with `Ada Lovelace`, click `Next`. The modal closes and the `.dcf-ur-output` badge shows `ERROR: TypeError: Cannot read properties of undefined (reading 'toLowerCase')`.
- **File and line:** `../for-angular/src/app/user-requests/handlers/user-data-handler.ts:54` — `email: submitted.email.toLowerCase(),` in `UserDataUserRequestHandler.handle`. The compiled stack points at `UserRequestPageModel-*.js:307:34` (same statement). Advancing from step 1 resolves the request with `submitted.email` undefined, so `.toLowerCase()` throws. Report-only; nothing edited in `../for-angular` except restoring `environment.ts`.
- Minor observation: because the Angular flow cannot complete, end-to-end parity after step 1 cannot be compared; React submits the form values unchanged (mixed-case email preserved), while Angular's handler intends to lowercase the email at the crashing line.

### Overlay cleanup and library changes — regression review

- **`DecafModal.tsx:623-648`**: teardown is deferred (microtask, 50 ms, 150 ms) and guarded by `mountedRef.current`; under StrictMode's mount→cleanup→remount the live element is no longer mutated. Real unmount still sets `isOpen=false`, neutralizes `present` and removes the connected element. New StrictMode unit test passes; modal open/submit flow and existing unmount tests pass. No regression found.
- **`DecafListItem.tsx:332-355`**: popover teardown deferred to `requestAnimationFrame` with the same `mountedRef` guard; existing StrictMode and orphan-popover teardown tests pass. Note: `actionMenuOpenRef.current` is cleared synchronously before the frame guard — harmless at the StrictMode initial-mount window (no popover open yet) and on real unmount. No regression observed.
- **`DecafScanner.tsx:552-570`**: unmount teardown now calls `dismiss?.()` and removes the detached element after the microtask guard instead of overwriting `isOpen`/`present`; scanner StrictMode/SSR and modal specs pass. `dismiss()` is fire-and-forget (`void`), so a rejecting `dismiss` would be an unhandled rejection in theory; not observed in the suite or demo.
- Remaining `.isOpen =`/`.present =` audit: only the guarded teardown code in `DecafModal` and `DecafListItem` mutates Ionic overlay elements; `DecafFieldset` assignments are internal state objects. Consistent with the report.
- **`DecafCheckbox.tsx:135-152`**: control-keyed latch mirrors `DecafRadio`; re-runs only for a replacement control whose value is still empty, and the new replacement-control unit test passes. No consumer regression found.
- **`DecafCrudField.tsx:422-434`**: early return when `control.value` or `field.value` is an array fixes the stale-overwrite bug; existing `checked: true` seeding test (control value `""`) passes. Two non-blocking observations: (a) a control pre-initialized to an empty array `[]` with options marked `checked: true` now skips seeding (old code wrote the seeded selection through `field.setValue`); no test or documented contract covers that combination; (b) `field` in the dependency list is a fresh object from `useRgxField` on every render, so the effect runs on every render for checkbox fields, but the array/`isCheckbox` guards make it a no-op after the first value write.
- Docs: `src/lib/components/form-elements/select/README.md` matches `DecafSelect.handleSelect` behavior and the overwrite caveat; `src/diagrams/README.md` matches the actual `.dcf-graph-headerbar` / `.dcf-header-*` selectors in `diagrams.css`.
- Disclosed remaining consumer caveats (`GraphRenderer` `fittedRef` not reset on `document` change, fit attempts cap, select exposed-handle overwrite, gantt mapping changes) are accurate against the code.

### Verdict rationale

All Round 2 blocking and medium demo findings are fixed and verified on screen; the library changes carry no observed regression, and the remaining items (graph editor excluded by owner decision, `/handlers/children` duplicate hook, minor layout residuals, feature-flag integration absence, `GraphRenderer` caveat, Angular reference `TypeError`) are honestly listed and mostly minor; the Angular `TypeError` reproduces at `../for-angular/src/app/user-requests/handlers/user-data-handler.ts:54`. Gates are green except the pre-existing ticketed `check-program.mjs` baseline.

APPROVED
