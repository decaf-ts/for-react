# Demo layout parity with for-angular checks

Build: `npm run lint`; `npm run typecheck`; `npm run build:demo`
Run unit: `NODE_ENV=test npx jest --watchman=false --verbose tests/unit/demo-shell.spec.tsx tests/unit/components/imenu.spec.tsx tests/unit/components/shell.spec.tsx tests/unit/components/fieldset.spec.tsx tests/unit/engine/forms/form-service.spec.ts`
Run e2e: `npx playwright test --config=./playwright.config.ts tests/playwright/demo-layout.spec.ts --reporter=list`
Plan: `workdocs/ai/specs/features/demo-parity/plan.md`

31 checks in 4 slices · 4 one-way doors · 0 open, of which 0 block

## Checks

### S1 - Global styles, shell chrome and menu geometry

**C1** - Demo entry loads Tailwind before Ionic and styles after Tailwind (AC 1)
Proof: run unit | ✓ imports Tailwind before Ionic so utilities beat preflight

**C2** - Demo styles import the component sheets and drop the outlet workaround and menu-content transform rules (AC 2)
Proof: run unit | ✓ imports the menu sheet and drops the outlet scroll workaround

**C3** - Body computes the `--dcf-background-color` token and `--dcf-default-dynamic-font` in light and dark themes with no `--app-bg` page paint (AC 3)
Proof: run e2e | ✓ body uses the reference background font and scrollbar tokens

**C4** - The reference thin scrollbar rules and `--dcf-scrollbar-size` 0.375rem token are shipped (AC 4)
Proof: run unit | ✓ ships the reference scrollbar and font rules

**C5** - `index.html` declares the reference color-scheme, viewport-fit, mobile and favicon metadata (AC 5)
Proof: run unit | ✓ declares the reference index.html mobile metadata and favicons

**C6** - `public/assets/images/decaf-logo-icon.svg` exists and the demo shell model has hoverable false with no logo title/subtitle override (AC 6)
Proof: run unit | ✓ ships the decaf logo icon asset and drops the demo logo text override

**C7** - Header computes 64px min-height, 40px inline and 12px block padding, 1px bottom border and full width at 1440 and 1280 (AC 7)
Proof: run e2e | ✓ header keeps the reference desktop spacing

**C8** - Header shows 15px padding and the menu toggle at 375, hides search at 375, shows search at 430px and hides the toggle at 1280 (AC 8)
Proof: run e2e | ✓ header adapts padding search and menu toggle at mobile and xl

**C9** - Desktop menu is relative with 240px width and the content column starts at x=240 with width viewport minus 240 at 1440 and 1280 (AC 9)
Proof: run e2e | ✓ desktop menu sits in flow at 240px and the content starts at 240px

**C10** - Clicking the collapse control enters the 48px rail, moves content to x=48, hides leaf labels and updates the button aria-label (AC 10)
Proof: run e2e | ✓ collapse button closes the menu into a 48px rail and updates its label

**C11** - Clicking a menu item navigates and marks that item active while preserving menu state (AC 11)
Proof: run e2e | ✓ menu items navigate and mark the active route

**C12** - At 375 the header toggle opens a 288px drawer with a 288px aside and a visible backdrop; backdrop click closes it (AC 12)
Proof: run e2e | ✓ mobile menu opens as a 288px drawer with a backdrop

**C13** - `imenu.css` carries React-native desktop rail, hover and mobile drawer selectors with no `ngx-decaf-imenu` selector (AC 9, AC 10, AC 12)
Proof: run unit | ✓ ships React structural geometry for desktop rail hover and mobile drawer

### S2 - Page frames, reference layouts, routes and menu catalog

**C14** - Every demo route except `/login` renders inside `ion-content` -> `.dcf-container` -> `.dcf-card` with 1200px max-width, 40px inline and 30px block padding at 1440 and 15px inline at 375, table-driven over all 20 page routes (AC 13)
Proof: run e2e | ✓ every demo route renders the ion-content container card frame

**C15** - `/login` computes 15vh top padding, 100vh min-height, a 220px decaf-logo image and a 400px card container (95vw at 375) with the reference card classes and no CardTitle (AC 14)
Proof: run e2e | ✓ login matches the reference logo card and viewport frame

**C16** - Submitting valid credentials on `/login` stores `window.loggedUser` and navigates to `/dashboard`; invalid submit stays on `/login` (AC 15)
Proof: run e2e | ✓ login submit stores loggedUser and navigates to dashboard

**C17** - Dashboard layout matches the reference medium gap, row title keys, empty-state literals and card/flexMode/operation child options (AC 16)
Proof: run unit | ✓ matches the reference dashboard layout gaps titles and card options

**C18** - `/model` renders the reference centered 56rem model frame with the 2xl bold title (AC 17)
Proof: run e2e | ✓ model page uses the reference centered 56rem frame

**C19** - `/list-model` renders its list inside `ion-content` with zero infinite-scroll console warnings (AC 18)
Proof: run e2e | ✓ list model renders inside ion-content without infinite scroll warnings

**C20** - `/steps-form` renders inside the page frame with zero page-context console errors (AC 19, AC 27)
Proof: run e2e | ✓ steps form renders the wizard inside the page frame without errors

**C21** - Route table keeps the 22 paths, redirects `''` to `/login`, serves `/dashboard`, redirects `/home` to `/dashboard`, keeps login chrome hidden and keeps the not-found route (AC 20)
Proof: run unit | ✓ redirects the root route to login and serves dashboard at /dashboard

**C22** - Menu renders Dashboard, the Features, Builders and Demos groups with the existing page entries in order (AC 21)
Proof: run unit | ✓ builds the reference menu groups for the existing routes

**C23** - Menu footer Logout clears `window.loggedUser` and navigates to `/login` (AC 21, AC 22)
Proof: run unit | ✓ renders the menu footer logout that clears the logged user and navigates to login

**C24** - Both i18n catalogs define the seven menu chrome keys with the reference English and Portuguese labels (AC 23)
Proof: run unit | ✓ adds the reference menu chrome labels to both catalogs

**C25** - Route sync still hides shell chrome on `/login` and sets the page title for the active route (AC 24)
Proof: run unit | ✓ syncs the active route snapshot and hides the shell on login

### S3 - Fieldset active-page context fix

**C26** - `DecafFieldset.activeDefinition` copies `page`, `childOf` and `pages` from the fieldset node into the synthetic layout props (AC 25)
Proof: run unit | ✓ propagates page childOf and pages into a nested fieldset active layout

**C27** - A nested field in a paged wizard registers in the page group equal to the propagated page with no throw (AC 26)
Proof: run unit | ✓ registers a nested fieldset page control in the page group without throwing

**C28** - The orphan rejection throw for a missing page stays unchanged and the existing test passes (AC 28)
Proof: run unit | ✓ places page controls in the page group and rejects a missing page

### S4 - Layout proof and evidence

**C29** - The Playwright layout spec passes all layout assertions against the dev server (AC 29)
Proof: `npx playwright test --config=./playwright.config.ts tests/playwright/demo-layout.spec.ts`

**C30** - The six after screenshots exist and are non-empty under `workdocs/ai/specs/features/demo-parity/evidence/` (AC 29)
Proof: `test -s workdocs/ai/specs/features/demo-parity/evidence/after-dashboard-1440.png && test -s workdocs/ai/specs/features/demo-parity/evidence/after-dashboard-1280.png && test -s workdocs/ai/specs/features/demo-parity/evidence/after-dashboard-375.png && test -s workdocs/ai/specs/features/demo-parity/evidence/after-mobile-menu-open-375.png && test -s workdocs/ai/specs/features/demo-parity/evidence/after-steps-form-1440.png && test -s workdocs/ai/specs/features/demo-parity/evidence/after-login-1440.png`

**C31** - The demo production build exits 0 with the corrected CSS layer order (AC 30)
Proof: `npm run build:demo`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| Surface HTTP routes (0) | none - Surface states None - no HTTP route | - |
| Landing door 1: React menu geometry contract (4) | CSS selector C13 · desktop 240 C9 · collapsed 48 C10 · mobile 288 C12 | - |
| Landing door 2: page frame contract (4) | container frame C14 · login layout C15 · model frame C18 · dashboard layout C17 | - |
| Landing door 3: fieldset active-page context (3) | page C26 · childOf C26 · pages C26 | - |
| Landing door 4: demo route and menu catalog (4) | root redirect C21 · dashboard route C21 · menu groups C22 · logout footer C23 | - |
| demo route paths (23) | C21, C22, C14 table-driven over all 23 | - |
| demo page frames (20) | C14, table-driven over all 20 | - |
| header metrics and breakpoints (8) | padding-left C7 · padding-right C7 · padding-top C7 · padding-bottom C7 · border-bottom C7 · min-height C7 · mobile padding C8 · search breakpoint C8 | - |
| shell controls and gestures (4) | collapse C10 · mobile menu toggle C12 · menu item navigation C11 · logout C23 | - |
| i18n chrome keys (7) | menu.collapse C24 · menu.fixed C24 · menu.expand C24 · menu.logout C24 · menu.features.label C24 · menu.builders.label C24 · menu.demos.label C24 | - |
| evidence after screenshots (6) | after-dashboard-1440 C30 · after-dashboard-1280 C30 · after-dashboard-375 C30 · after-mobile-menu-open-375 C30 · after-steps-form-1440 C30 · after-login-1440 C30 | - |
| fieldset context keys (3) | page C26 · childOf C26 · pages C26 | - |

## Swept

- validation: existing - `DemoForm` and `LoginForm` decorator validation guarded by `tests/unit/demo-shell.spec.tsx`; C16 proves the invalid submit path stays on `/login`
- failure modes: C19, C20, C27 - console warnings and page-context errors are asserted absent and the fieldset throw path is covered
- idempotency: n/a - no persisted writes or retryable operations; login and logout only set or clear `window.loggedUser`
- authorization: existing - `/login` hides menu and header through the existing `RouteSync` guard proven by C25; there is no route-level auth in the demo
- concurrency: n/a - layout CSS and synchronous React state; Playwright viewport assertions run sequentially per test
- data lifecycle: n/a - only the in-memory `window.loggedUser` marker is set by C16 and cleared by C23
- dependency failure: n/a - no external calls or new dependencies in this change; the reference clone is read-only
- state transitions: C10, C11, C12, C25 - menu rail, navigation active state, drawer toggle and route sync
- observability: C19, C20 - browser console assertions for the infinite-scroll warning and fieldset page error

## Handoff

- **Settled mid-build:** none
- **Dispatched:** none
- **Boundary:** none
- **Abandoned:** booting the reference `../for-angular` app for live screenshots (read-only clone; `ng serve` writes outside the working folder); replaced by reference source/CSS citation plus for-react screenshots in `evidence/`
- **Walked:** base demo served on 127.0.0.1:8111 and inspected with Playwright MCP at 1440, 1280 and 375; captured `evidence/head-dashboard-1440.png`, `head-dashboard-1280.png`, `head-dashboard-375.png`, `head-mobile-menu-open-375.png`, `head-steps-form-1440.png` and recorded measured DOM and console output in `evidence/repro.md`
