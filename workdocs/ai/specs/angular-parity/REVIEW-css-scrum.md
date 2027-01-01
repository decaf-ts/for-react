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
