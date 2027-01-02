# Demo layout parity with for-angular

**Approved**: 2026-12-31 - user: "e vai buscar no for angular de hoje, que muita coisa mudou. nao existe motivo pra nao ter paridade de pixel aqui"

## Problem

The for-react demo does not match the current for-angular reference (`../for-angular` HEAD `8f89cebb`)
when it opens a page. The stylesheet order lets Tailwind preflight beat utilities, so the header has
0 padding and no bottom border (`evidence/repro.md` #4). The Angular-scoped menu geometry in
`src/assets/theme/overrides/ionic.scss` never matches the React DOM, so the sidebar takes 403px of a
1440px window (358px at 1280px) instead of a 240px column, and the mobile drawer opens 375px wide with
a 240px panel instead of 288px (`evidence/repro.md` #2, #3). The shell model adds a logo title and
subtitle that clip inside the 240px panel, and the logo icon asset is missing (`evidence/repro.md` #5).
Every demo page is a bare `<section class="app-page">`: content sits flush with no container, padding,
card or page title (`evidence/repro.md` #1), `/list-model` logs the Ionic infinite-scroll warning
(`evidence/repro.md` #6), and opening `/steps-form` renders a blank screen because the fieldset active
page re-registration loses `page`/`childOf` context and throws from `RgxFormService.ts:486`
(`evidence/repro.md` #7). The owner pays for this in every parity review: the demo cannot be used to
judge the React port against the Angular reference.

When this ships, every demo route that exists today renders inside the same shell chrome (menu,
header, logo, footer), the same page frame (scrolling `ion-content`, 1200px container, card, title) and
the same reference login, model, dashboard and list-model layouts, and `/steps-form` opens without
errors.

## Shape

This reuses the existing library components (`DecafShell`, `DecafIMenu`, `DecafHeader`, `DecafLogo`,
`DecafContainer`, `DecafCard`, `DecafPage`) and only moves the React DOM geometry into their own
component stylesheets; no new library component is introduced. The rules that change a rendered
outcome live where the repo's tests reach them: component CSS under `src/lib/**`, the fieldset context
propagation in `src/lib/components/fieldset/DecafFieldset.tsx`, and the demo entry/pages; proven by
Jest unit tests and the Playwright layout spec.

1. Browser loads `demo/main.tsx` (exists) - loads `tailwind.css` (exists) first, then `ionic.css` (exists), then `demo/styles.css` (exists) which imports the component sheets including `imenu.css` (exists), and mounts the React root.
2. `demo/App.tsx` (exists) - builds `ShellModel` without logo text, adds the menu footer logout, routes the root to `/login`, and renders `DecafShell` (exists) with `DecafIMenu` (exists) and `DecafHeader` (exists).
3. `DecafIMenu` (exists) and `DecafShell` (exists) - own their React structural CSS in `imenu.css`/`shell.css`: desktop menu in flow at 240px (48px rail), mobile drawer 288px, shell content clears the rail, header utilities win.
4. Active route renders a page wrapper (exists) inside `IonContent` (exists) -> `DecafContainer` (exists) -> `DecafCard` (exists) / `DecafPage` (exists), with custom login, model and dashboard frames matching the reference templates; `/list-model` list sits inside `ion-content`.
5. `/steps-form` renders `DecafFieldset` (exists) inside the paged wizard; `DecafFieldset` copies `page`, `childOf` and `pages` from the fieldset node into its synthetic layout props, `RenderTree.build` (exists) passes them to `RgxFormService.addControlFromProps` (exists), which registers the page group without throwing.
6. out: rendered DOM and screenshots; the Playwright spec asserts the measured geometry and saves the after screenshots under `evidence/`.

```mermaid
sequenceDiagram
    participant Main as demo/main.tsx (exists)
    participant Styles as tailwind.css + ionic.css + demo/styles.css (exists)
    participant App as demo/App.tsx (exists)
    participant Shell as DecafShell + DecafIMenu + DecafHeader (exists)
    participant Page as IonContent + DecafContainer + DecafCard / DecafPage (exists)
    participant Fieldset as DecafFieldset (exists)
    participant Build as RenderTree.build + RgxFormService.addControlFromProps (exists)
    Main->>Styles: 1. load Tailwind before ionic.css and styles.css after
    Main->>App: 1. mount React root
    App->>Shell: 2. ShellModel (hoverable false, no logo text), routes, logout footer
    Shell->>Shell: 3. imenu.css / shell.css position menu and content
    App->>Page: 4. render active route page frame
    Page->>Fieldset: 5. /steps-form active page fieldset
    Fieldset->>Build: 5. propagate page, childOf, pages into active layout props
    Build-->>Page: 5. register page group, render without throw
    Page-->>App: 6. rendered layout for screenshots and assertions
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | none - no domain term changes meaning; "menu", "page", "fieldset" keep their current meanings |
| stored data | nothing to migrate; `window.loggedUser` stays an in-memory browser session marker, set on login and cleared on logout |
| readers | demo shell pages (all 20 page routes), `tests/unit/demo-shell.spec.tsx`, component specs, new Playwright layout spec, every library consumer of `DecafIMenu`/`DecafShell`/`DecafFieldset` |

Data: none - no stored entity is read or written; the layout changes are DOM, CSS and component props only.

## Surface

None - no HTTP route; the consumed surface is the library component DOM/CSS contract and the `DecafFieldset` prop propagation listed in Landing.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| React menu geometry contract | `src/lib/components/imenu/imenu.css`: `ion-menu.dcf-imenu.dcf-imenu-no-hover { position: relative; inset: auto; }` in `@media (min-width: 1200px)`, width `var(--dcf-sidebar-width-expanded)` (240px) / collapsed `var(--dcf-sidebar-width)` (48px), and `@media (max-width: 1199.98px)` `--width: var(--dcf-sidebar-width-mobile)` (288px) + `aside { width: 100%; max-width: 100% }` | Demo-only CSS override in `demo/styles.css` (disqualified: library consumers keep the 403px menu) or a React wrapper custom element mimicking `ngx-decaf-imenu` (disqualified: changes the public DOM contract to chase Angular selectors) |
| Page frame contract | Every demo route except `/login` renders `<IonContent fullscreen>` -> `<DecafContainer>` -> `<DecafCard>` with optional `<DecafCardTitle className="mb-6">`, or its custom reference layout (login/model/dashboard) | Padding hack on `.app-page` in `demo/styles.css` (disqualified: cannot host `ion-infinite-scroll`, keeps outlet overflow workaround) or porting the generic `model/:modelName/:operation/:modelId` route engine (disqualified: page-feature program, out of scope) |
| Fieldset active-page context | In `DecafFieldset.activeDefinition`, the synthetic `ngx-decaf-layout` props copy `page`, `childOf` and `pages` from the fieldset node's props: `{ ...layoutProps, page: nodeProps.page, childOf: nodeProps.childOf, pages: nodeProps.pages }` | Bypassing the orphan throw in `RgxFormService.addControlFromProps` (disqualified: weakens an engine contract pinned by `form-service.spec.ts:439`) or splitting fieldset rendering into a non-registering pass (disqualified: engine rewrite) |
| Demo route table and menu catalog | Root `''` redirects to `/login` (`<Navigate to="/login" replace />`), `dashboard` serves `DashboardPage` at `/dashboard`, `home` redirects to `/dashboard`, menu groups `menu.features.label` / `menu.builders.label` / `menu.demos.label`, footer button `menu.logout` clears `window.loggedUser` and navigates `/login` | Keeping `''` as Dashboard and the flat menu (disqualified: diverges from `../for-angular/src/app/AppRoutes.ts:42-68` and `app.config.ts:71`) |

- Nothing else in this change is hard to reverse: the component CSS, page wrappers, i18n keys and tests are normal edits.

## Criteria

### S1: Global styles, shell chrome and menu geometry (P1)

The demo loads the same global layer order, tokens, assets, header and menu geometry as the reference.

**Acceptance Criteria**

1. WHEN the demo entry evaluates THEN `demo/main.tsx` SHALL load `./tailwind.css` before `../src/assets/theme/overrides/ionic.css` and `./styles.css` after `./tailwind.css` (reference `angular.json:76-85`, `src/tailwind.css:1-14`).
2. The demo stylesheet SHALL import `../src/lib/components/imenu/imenu.css`, `../src/lib/components/menu/menu.css` and `../src/lib/components/structure/shell/shell.css`, and SHALL NOT contain the rules `.dcf-shell-content ion-router-outlet { overflow-y: auto }` or `.dcf-shell.menu-content { transform: none }` (reference pages scroll inside `ion-content`, `page.component.html:1`).
3. WHEN the demo loads in light or dark theme THEN `body` SHALL compute `background-color` equal to the resolved `--dcf-background-color` token and `font-family` equal to `var(--dcf-default-dynamic-font)`, and no `--app-bg` rule SHALL paint the page background (`../for-angular/src/assets/main.no-core.scss:48-57`, `variables.scss:302-304,373-378`).
4. The demo SHALL carry the reference thin scrollbar rules (`--dcf-scrollbar-size: 0.375rem`, 6px `::-webkit-scrollbar` thumb, `ion-content::part(scroll)`), matching `../for-angular/src/assets/main.no-core.scss:82-140`.
5. The page `index.html` SHALL declare `meta name="color-scheme" content="light dark"`, viewport `viewport-fit=cover, width=device-width, initial-scale=1.0`, `format-detection` `telephone=no`, `msapplication-tap-highlight` `no`, `mobile-web-app-capable` `yes`, `apple-mobile-web-app-status-bar-style`, and favicon links for SVG and PNG (`../for-angular/src/index.html:9-45`).
6. The asset `public/assets/images/decaf-logo-icon.svg` SHALL exist, and `demo/App.tsx` SHALL construct `ShellModel` with `menu.hoverable = false` and no `logo.title` or `logo.subtitle` override (`../for-angular/src/app/app.component.ts:18`).
7. WHEN the demo renders at 1440px or 1280px width THEN `header.dcf-header` SHALL compute `min-height: 64px`, `padding-left: 40px`, `padding-right: 40px`, `padding-top: 12px`, `padding-bottom: 12px`, `border-bottom-width: 1px` and `width: 100%` (reference `header/theme.ts:42-43`, `header.css`, `ionic.scss` `--dcf-shell-header-height: 64px`).
8. WHEN the demo renders at 375px width THEN `header.dcf-header` SHALL compute `padding-left: 15px` and `padding-right: 15px`, the menu toggle button `.dcf-header-menu-toggle` SHALL be visible, and `.dcf-header-search` SHALL compute `display: none`; at 1280px `.dcf-header-search` SHALL be visible with width 430px and `.dcf-header-menu-toggle` SHALL compute `display: none` (`header/theme.ts`, `DecafHeader.tsx:98-108`, `header.css` split-pane rule).
9. WHEN the demo renders at 1440px or 1280px with the default shell model THEN `ion-menu.dcf-imenu.dcf-imenu-no-hover` SHALL compute `position: relative` and `inset: auto` with bounding width 240px, and `#main-content` SHALL have `margin-left: 0` with left edge at 240px and width equal to `viewport - 240px` (`ionic.scss:1079-1123`, `shell.css:16-36`).
10. WHEN the user clicks `.dcf-menu-collapse-button` on desktop with `hoverable: false` THEN the menu SHALL enter the collapsed rail, `ion-menu` SHALL compute bounding width 48px, `#main-content` left edge SHALL move to 48px, `.dcf-menu-leaf-label` SHALL compute `display: none`, and the button `aria-label` SHALL match the translated state (`menu.expand` = "Expand sidebar" while hoverable and expanded, `menu.fixed` = "Pin sidebar", `menu.collapse` = "Collapse sidebar" when fixed) (`imenu.component.html:42-58`).
11. WHEN the user clicks a header menu item for a route in the menu THEN the browser SHALL navigate to that route, the clicked item SHALL carry the active class or `aria-current` state, and the menu SHALL stay collapsed/expanded per the current state (existing `DecafMenu` active-route behavior, `RouteSync`).
12. WHEN the demo renders at 375px and the user clicks `.dcf-header-menu-toggle` THEN `ion-menu` SHALL open with bounding width 288px and its inner `aside` SHALL compute width 288px and `max-width: 100%`, with a visible `ion-backdrop`; clicking the backdrop SHALL close the drawer (`ionic.scss:911-923`, `variables.scss:95` `--dcf-sidebar-width-mobile: 288px`).

### S2: Page frames, reference layouts, routes and menu catalog (P1)

Every existing demo page gets the reference page frame and the shell uses the reference route/menu model for the routes that exist.

**Acceptance Criteria**

13. WHEN any existing demo route except `/login` renders THEN its page root SHALL be an `ion-content` element and its content SHALL be wrapped in `.dcf-container` and `.dcf-card` (plus `.dcf-card-title.mb-6` when titled), matching `../for-angular/src/lib/components/page/page.component.html:1-46`; at 1440px `.dcf-container` SHALL compute `max-width: 1200px`, `padding-left: 40px`, `padding-right: 40px`, `padding-top: 30px`, `padding-bottom: 30px` and auto side margins; at 375px `padding-left` and `padding-right` SHALL be 15px (`container.component.scss:12-38`).
14. WHEN `/login` renders THEN it SHALL show `ion-content[data-testid="login-page"]` with `.dcf-login-page` computing `padding-top: 15vh` and `min-height: 100vh`, `#dcf-logo img` with `src` ending `/assets/images/decaf-logo.svg` and `width: 220`, a `.dcf-card-container` computing `max-width: 400px` at viewport >= 420px and `max-width: 95vw` at 375px, and the card classes `dcf-card bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 p-6`; no `CardTitle` or `DecafLogo` text block SHALL render (`login.page.html:1-28`, `login.page.scss:1-27`).
15. WHEN the user submits valid credentials on `/login` THEN `window.loggedUser` SHALL equal the username and the route SHALL be `/dashboard` (`login.page.ts:88-96`), and a validation error SHALL keep the user on `/login` with the existing `DemoForm` validation message.
16. WHEN `/dashboard` renders THEN `DashboardLayout` SHALL match `../for-angular/src/app/layouts/DashboardLayout.ts:12-50`: `gap: 'medium'`, row titles `layouts.dashboard.first_title`, `layouts.dashboard.second_title`, `layouts.dashboard.third_title`, main empty state title `First component - full width` / subtitle `Using all layout columns`, employee child `{ card: 'default', flexMode: true }`, category child `{ card: 'default', operation: OperationKeys.CREATE }`, categoryRight empty state title `Segundo componente` / subtitle `Subtítulo do segundo componente` / `className: 'dcf-card-default'`; the page SHALL render inside `ion-content` + `DecafContainer` + blank `DecafCard` with title from `menu.dashboard` (value `Dashboard`).
17. WHEN `/model` renders THEN it SHALL use the reference model page frame: `ion-content` containing `.dcf-model-page` centered with `padding: 1.5rem 1rem`, an inner container computing `max-width: 56rem`, one `DecafCard`, and a title `<h1>` with classes `text-2xl font-bold text-gray-900 dark:text-white` (`model.page.html:1-79`, `model.page.scss:1-25`).
18. WHEN `/list-model` renders THEN the `DecafList` infinite scroll SHALL be inside the page `ion-content` and the browser console SHALL contain zero messages matching `must be used inside ion-content` (`page.component.html:1`, `model.page.html:34-44`).
19. WHEN `/steps-form` loads THEN the page SHALL render inside the S2 page frame and the browser console SHALL contain zero `Property 'page' is required` errors (with the S3 fix applied).
20. The route table SHALL keep every existing demo path (22 paths) and SHALL route `''` to `/login`, serve `DashboardPage` at `/dashboard`, route `home` to `/dashboard`, keep `login` with `showMenu: false` and `showHeader: false`, and keep `**` as `DecafNotFound` (`../for-angular/src/app/AppRoutes.ts:42-68`).
21. WHEN the menu is shown THEN it SHALL list in order Dashboard (`/dashboard`), group `menu.features.label` with Stepped form (`/steps-form`), Code Editor (`/code-editor`), Barcode (`/barcode`), Math (`/math`), Cron (`/cron`), Gantt (`/gantt`), Calendar (`/calendar`), Kanban (`/kanban`), Scrum (`/scrum`), Storyboard tutorial (`/storyboard`), Charts (`/charts`); group `menu.builders.label` with Model builder (`/model-builder`), Dashboard Builder (`/dashboard-builder`); group `menu.demos.label` with CRUD form (`/crud`), Fieldset (`/fieldset`), Model lists (`/list-model`), Components (`/components`); and a footer Logout button labelled `menu.logout` (`../for-angular/src/app/AppRoutes.ts` group labels, `app-menu-footer.component.html:1-19`).
22. WHEN the user clicks the menu footer Logout button THEN `window.loggedUser` SHALL be `undefined` and the route SHALL be `/login` (`app-menu-footer.component.ts:66-79`).
23. The catalogs `public/i18n/en.json` and `public/i18n/pt.json` SHALL define `menu.collapse` ("Collapse sidebar" / "Reduzir barra lateral"), `menu.fixed` ("Pin sidebar" / "Fixar menu"), `menu.expand` ("Expand sidebar" / "Expandir menu"), `menu.logout` ("Logout" / "Sair"), `menu.features.label` ("Features" / "Recursos"), `menu.builders.label` ("Builders" / "Construtores") and `menu.demos.label` ("Demos" / "Demos").
24. The existing route sync SHALL keep hiding the menu and header on `/login` and setting the page title from the active route's title key (`RouteSync`; existing `demo-shell.spec.tsx` behavior).

### S3: Fieldset active-page context fix (P1)

`/steps-form` opens without the `RgxFormService` page-context throw and the orphan rule stays enforced.

**Acceptance Criteria**

25. WHEN a `DecafFieldset` renders inside a paged wizard (`pages` greater than 0 on the ancestor) THEN `DecafFieldset.activeDefinition` SHALL copy the fieldset node's `page`, `childOf` and `pages` prop values into the synthetic `ngx-decaf-layout` props passed to `useRgxRenderable` (for `SteppedForm`: `page: 1`, `childOf: 'category'`, `pages: 3`).
26. IF a nested field has `childOf` different from its parent and the ancestor has `pages` greater than 0 THEN `RenderTree.build` -> `RgxFormService.addControlFromProps` SHALL register the control in the page group equal to the propagated `page` (1) and SHALL NOT throw `Property 'page' is required and greather than 0 on <name>` (`RgxFormService.ts:458-495`).
27. WHEN `/steps-form` loads in the demo THEN step 1 SHALL display the nested category fieldset fields and the browser console SHALL contain zero `Property 'page' is required` errors.
28. The orphan rejection SHALL stay unchanged: `addControlFromProps` called with a paged parent, a child with `childOf` differing from its parent and no `page` or `page: 0` SHALL still throw `Property 'page' is required and greather than 0 on <name>` (existing test `tests/unit/engine/forms/form-service.spec.ts:439`).

### S4: Layout proof and evidence (P1)

The layout parity is verified by a Playwright spec and saved screenshots.

**Acceptance Criteria**

29. WHEN `npx playwright test --config=./playwright.config.ts tests/playwright/demo-layout.spec.ts` runs against the dev server THEN every test SHALL pass with the assertions in S1 and S2 (header metrics and breakpoints, desktop menu 240/48, mobile drawer 288, container geometry, login/model/dashboard frames, `/list-model` and `/steps-form` console checks) and it SHALL save six screenshots under `workdocs/ai/specs/features/demo-parity/evidence/` named after-dashboard-1440.png, after-dashboard-1280.png, after-dashboard-375.png, after-mobile-menu-open-375.png, after-steps-form-1440.png and after-login-1440.png.
30. WHEN `npm run build:demo` runs THEN it SHALL exit 0 with the demo bundle containing the token, component and Ionic CSS layers in the corrected order (`tailwind.css` layer declaration before `ionic.css` `@layer utilities`).

## Out of scope

| Excluded | Why |
| --- | --- |
| Deferred reference routes/pages: `login-form`, `features/{graph,diagrams,graph/create,graph/read/:workflowId,graph/update/:workflowId,workflows,workflows/:workflowId/runs,workflows/:workflowId,cron-selector,medication-schedule,user-request,feature-flags,form-elements}`, topology `graph`, `builders/*`, `demos/{categories,categoriesLazy,listOnly,overrides,fieldsetCrud,noOperation,handlerForms}`, `layouts/{grid,flex}` + `ProductLayout`/`ProductGridLayout`/`SideLayout`/`layout-replica`, `handlers/*`, `access`, parameterized `model/:modelName/:operation/:modelId`, `Alfred` models | Page-feature ports, separate specs; only layout shell parity is bounded here (`evidence/reference-inventory.md`) |
| Syncing `src/assets/theme/variables.scss` to reference HEAD (`--dcf-color-text-muted`, `--dcf-color-surface-hover`, `--dcf-color-danger-text`) | Pre-existing base drift reported in `evidence/baseline-gates.md`; not caused by this lane and no menu/page token in this scope consumes the three tokens |
| Editing `src/assets/theme/overrides/ionic.scss` | Byte-identical copy enforced by `scripts/check-theme-drift.mjs`; React structural rules go in component CSS |
| Inner content parity of demo pages (charts, kanban, scrum, storyboard, calendar, gantt, barcode, math, cron, code-editor, builders) | Layout parity only; existing page content and tests stay |
| Storybook visual regression, library package versioning | Not part of demo layout parity |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Reference demo cannot be booted for screenshots | Cite reference source, compiled CSS and component tests for expected values; capture our dev/build screenshots under evidence | `../for-angular` is read-only and `ng serve` writes `.angular/cache`/dist outside the working folder (boundary gate) | n |
| Root route changes to `/login` redirect | Match reference `AppRoutes.ts:42-43`; add `/dashboard` for the dashboard page | Reference parity includes the default landing and login-first flow; flagged for owner review in `REPORT.md` | n |
| Deferred routes stay out of this lane | Keep the 22 existing routes and add `/dashboard`; menu lists only existing routes | Bounded spec; deferred page ports are feature work, not layout parity | n |
| Dark palette verification | Verify body token values in light and dark via the existing theme toggle | Reference tokens define both palettes; a single light check would miss the dark `--dcf-background-color` branch | n |
| Menu footer logout keeps the existing login session marker | Clear `window.loggedUser` and navigate `/login`, matching `LoginPage` and reference `AppMenuFooterComponent` | No new auth model in this lane; same in-memory marker already used by login | n |

**Open questions:** none - all resolved or logged above.

## Differences from the source

None - for the routes and chrome in scope the product matches the reference; deferred routes and the pre-existing `variables.scss` drift are listed in `## Out of scope`.

## Sources

- `../for-angular` read-only clone at HEAD `8f89cebb` - reference shell, layouts, pages, global styles, assets, i18n, routes and menu footer (`evidence/discrepancies.md`).
- `workdocs/ai/specs/features/demo-parity/evidence/repro.md` - base reproduction of all seven reported symptoms with DOM measurements, computed styles and console stacks.
- `workdocs/ai/specs/features/demo-parity/evidence/baseline-gates.md` - base commit `dddbcf418b2a8c6e84093c2524cbf300517bc61d` gates and scoped test baseline.
- `workdocs/ai/specs/features/demo-parity/evidence/discrepancies.md` - discrepancy register with reference and for-react `file:line`.
- `workdocs/ai/specs/features/demo-parity/evidence/reference-inventory.md` - reference route roster, mapping and deferred list.
- `workdocs/ai/specs/features/demo-parity/evidence/PROPOSALS.md` - three-lens proposals and judged choices.
- Owner request: "e vai buscar no for angular de hoje, que muita coisa mudou. nao existe motivo pra nao ter paridade de pixel aqui" and "eh mesma coisa, só muda o framework" - scope and parity target.

## Skills

- `decaf-react-component` (`workdocs/ai/skills/decaf-react-component/SKILL.md`) - component CSS/theme/DOM conventions for `DecafIMenu`, `DecafShell`, `DecafFieldset`.
- `decaf-angular-styling` (`../for-angular/workdocs/ai/skills/decaf-angular-styling/SKILL.md`) - Tailwind-first styling, tokens and override scoping rules the React port mirrors.
- `decaf-angular-pages` (`../for-angular/workdocs/ai/skills/decaf-angular-pages/SKILL.md`) - page frame, container/card/title rules and empty page SCSS rule.
- `decaf-angular-ui` (`../for-angular/skills/decaf-angular-ui/SKILL.md`) - reference UI/kits and app chrome conventions.
- `spec-lean` - plan/checks schema and gates used by this spec.
- `frontend-design` and `accessibility-audit` - UI quality floor and WCAG 2.2 checks for header/menu/drawer controls.
- `playwright-cli` and `playwright-tests` - Playwright layout spec and screenshot evidence.
- `typescript` and `context7-mcp` - typed React/TS edits and library version references.
