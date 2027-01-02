# Demo menu parity with for-angular

## Summary

The for-react demo menu catalogue and menu/shell translations now mirror the for-angular demo app
(`../for-angular/src/app/AppRoutes.ts`, `app.component.ts`, `app.config.ts`, `public/i18n`):
same entries, order, grouping, label keys, icons, header items, footer item, menu options and
en/pt translations. Verified in the browser against Angular 8110 (light/dark, expanded/collapsed,
1280 x 800 and 375 x 800, en and pt).

Commit: `8fb84bf` feat(demo): mirror the for-angular demo menu catalog and shell translations.

## What changed

- `demo/App.tsx`: `DEMO_MENU_GROUPS` is now the for-angular catalogue: Dashboard first, then
  Features (19 entries), Builders (2), Demos (8), Layouts (2) and Handlers (5), with the
  for-angular label keys and Tabler icons. `buildDemoMenuRoutes` builds the same route/menu tree
  as Angular's `builMenu`: existing for-react routes are reused so their leaf links still work and
  highlight; catalog entries without a for-react router route produce menu-only routes with the
  for-angular path (navigation lands on the wildcard not-found page).
- `public/i18n/en.json` / `public/i18n/pt.json`: added `menu.features.ascii`
  (`ASCII art` / `Arte ASCII`) and aligned `menu.expand` in pt with Angular
  (`Expandir barra lateral`). All 81 Angular `menu.*` keys now resolve with the same value in both
  languages.
- `tests/unit/demo-shell.spec.tsx`: asserts the full catalogue tree (labels, icons, URLs, groups,
  order), that every label resolves in en and pt, every icon exists in the sprite, and that the
  for-angular entries without a for-react page remain in the menu with the Angular routes.
- Unchanged: `ShellModel` (`menu.hoverable = false`, defaults `when`, `glassEffect`,
  `fixedOnly`, `collapseButtonPosition: inline`, `borders: all`), `DecafShell` composition, header
  controls (menu toggle, search, theme toggle, language toggle), custom footer (`AppMenuFooter`
  logout button, icon, label and click behavior) already matched Angular.

## Menu entries and routes

Existing for-react pages keep their current working router path; entries without a page keep
the for-angular route verbatim.

| Menu entry | Route used in for-react | Source |
| --- | --- | --- |
| Dashboard | `/dashboard` | existing page |
| Scrum | `/scrum` | existing page |
| Kanban | `/kanban` | existing page |
| Math | `/math` | existing page |
| Storyboard tutorial | `/storyboard` | existing page |
| Barcode | `/barcode` | existing page |
| Gantt | `/gantt` | existing page |
| Calendar | `/calendar` | existing page |
| Charts | `/charts` | existing page |
| Code Editor | `/code-editor` | existing page |
| Graph | `/features/graph` | no for-react page — Angular route |
| Diagrams | `/features/diagrams` | no for-react page — Angular route |
| Workflows | `/features/workflows` | no for-react page — Angular route |
| Cron selector | `/cron` | existing CronPage |
| Medication schedule | `/features/medication-schedule` | no for-react page — Angular route |
| Stepped form | `/steps-form` | existing page |
| User request | `/features/user-request` | no for-react page — Angular route |
| Feature flags | `/features/feature-flags` | no for-react page — Angular route |
| Form elements | `/features/form-elements` | no for-react page — Angular route |
| ASCII art | `/features/ascii` | no for-react page — Angular route |
| Dashboard Builder | `/dashboard-builder` | existing page |
| Model Builder | `/model-builder` | existing page |
| Categories | `/demos/categories` | no for-react page — Angular route |
| Categories (lazy) | `/demos/categoriesLazy` | no for-react page — Angular route |
| List only | `/demos/listOnly` | no for-react page — Angular route |
| Fieldset | `/fieldset` | existing page |
| View overrides | `/demos/overrides` | no for-react page — Angular route |
| Fieldset CRUD model | `/demos/fieldsetCrud` | no for-react page — Angular route |
| Form only (default create) | `/demos/noOperation` | no for-react page — Angular route |
| Handler-driven forms | `/demos/handlerForms` | no for-react page — Angular route |
| Grid | `/layouts/grid` | no for-react page — Angular route |
| Flex | `/layouts/flex` | no for-react page — Angular route |
| Classes (@uihandlers) | `/handlers/classes` | no for-react page — Angular route |
| Property (@uionrender) | `/handlers/property` | no for-react page — Angular route |
| Route override | `/handlers/route` | no for-react page — Angular route |
| Children (@uichild) | `/handlers/children` | no for-react page — Angular route |
| Switch-driven visibility | `/handlers/visibility` | no for-react page — Angular route |

### Entries without a for-react page (22)

- Features: `/features/graph`, `/features/diagrams`, `/features/workflows`,
  `/features/medication-schedule`, `/features/user-request`, `/features/feature-flags`,
  `/features/form-elements`, `/features/ascii`
- Demos: `/demos/categories`, `/demos/categoriesLazy`, `/demos/listOnly`, `/demos/overrides`,
  `/demos/fieldsetCrud`, `/demos/noOperation`, `/demos/handlerForms`
- Layouts: `/layouts/grid`, `/layouts/flex`
- Handlers: `/handlers/classes`, `/handlers/property`, `/handlers/route`, `/handlers/children`,
  `/handlers/visibility`

No pages were built for them. Clicking one lands on the wildcard not-found page inside the shell.

### Removed from the menu (not in the Angular catalogue)

`/crud` (CRUD form), `/list-model` (Model lists), `/model` (Model page) and `/components`
(Components) are no longer menu entries; their routes/pages remain accessible by URL. The old
agent entry was already removed.

## Browser verification

React app 8111 (owner's running server, reused and left running) vs Angular app 8110, 1280 x 800
and 375 x 800, each state loaded fresh:

| State | Result |
| --- | --- |
| Desktop light expanded | Panel `240 x 800` at `[0,0]`, header `[240,0,1040,64]`, footer `[0,756,239,36]` with Logout icon/label/aria identical; 37 menu entries in the same order with the same text and icon classes; search input `[727,15,404,34]` placeholder `Search`; theme button `sun` and language button `language` at the same rects. |
| Desktop light collapsed | Panel `48 x 800`, header `[48,0,1232,64]`, footer `[4,756,39,36]` with icon-only logout button `[6,756,36,36]` aria `Logout`; rail icons identical. |
| Desktop dark expanded/collapsed | `dcf-palette-dark` on both; same panel/header/footer rects, labels and icons; theme toggle switches to `moon` / `Switch to light mode`. |
| Desktop pt (light/dark) | Labels translated identically (`Painel`, `Recursos`, `Scrum`, `Kanban`, `Matemática`, `Tutorial storyboard`, ..., `Sair`); search placeholder `Buscar`, aria `Alterar idioma` / `Mudar para modo escuro` / `Mudar para modo claro`. |
| Mobile 375 light/dark closed | Header `[0,0,375,64]` with menu button `[15,14,36,36]`, theme `[280,14,36,36]`, language `[324,14,36,36]`; search hidden; panel closed in both. |
| Mobile 375 light/dark open | Drawer panel `288 x 800` at `[0,0]` (the `ion-menu` host is `375 x 800`) with the same menu entries/icons/rects, footer `[0,756,287,36]` logout `[8,756,271,36]`. |

The only computed difference found is CSS class order on the footer root (`block
dcf-app-menu-footer px-2 w-full` in Angular vs `dcf-app-menu-footer block w-full px-2` in React);
the classes, rects and computed styles are identical. Existing-page leaf hrefs point to the
working for-react routes listed above; all missing-page hrefs match Angular verbatim. Screenshots
(`r-menu-{react,angular}-*.png`) were reviewed side by side and kept outside the repository.

## Gates

`npm run lint` 0; `npx tsc --noEmit -p tsconfig.json` 0; `tsconfig.demo.json` 0;
`npm run test:all` 340/340 suites, 3652/3652 tests; `npm run build:prod` 0; `npm run test:lib` 0
(15 esm, 14 cjs, 58 targets); `npm run test:circular` 0; `check:theme-stack` 0;
`check:theme-drift` 0; `node scripts/build-theme-stack.mjs --check` 0.

No push, no install, no screenshots committed. React 8111 was reused and not stopped; Angular
8110 and 6007 were reused untouched.

STATUS: DONE

## RUN2

Review findings M1 and L1 fixed; N2 report details corrected.

- **M1 (mobile-open brand offset).** `DecafShell` wraps the menu header `DecafLogo` in a
  `min-w-0` block host matching Angular's `ngx-decaf-logo` block host, so the logo root is no
  longer a stretched flex item of `.dcf-menu-header-brand` in the 375 px drawer. Browser
  (React 8111 vs Angular 8110, 375 x 800 light and dark): brand wrapper `[12,8,263,47]` in both,
  logo host `[14,8,96,47]`, logo root `[14,8,96,24]`, icon `[14,8,24,24]` and wordmark
  `[14,8,84,24]` in both (was React y=20). Desktop expanded (`[14,19.5,24,24]` and
  `[14,19.5,84,24]`, brand `[12,19.5,171,24]`) and collapsed (`[11.5,19.5,24,24]`, wordmark
  `[2,19.5,84,24]`) still match Angular. Regression assertion added to `shell.spec.tsx`
  (`b9f4d1a`).
- **L1 (duplicated collapsed footer width token).** The collapsed `AppMenuFooter` expand block
  no longer repeats `w-(--dcf-control-height)`; the size slot keeps the 36 px square and the
  `mx-auto flex` block keeps centring. Browser collapsed footer button class now carries the
  width token once like Angular, rect `[5.5,756,36,36]` in both. Regression assertion added to
  `demo-shell.spec.tsx` (`4d20814`).
- **N2 (report details).** Corrected the mobile-open drawer width to `288 x 800` at `[0,0]`
  (ion-menu host `375 x 800`); `menu.expand` renders from Angular's library i18n defaults
  (`../for-angular/src/lib/i18n/data/pt.json`) and matches the rendered label; the opaque React
  body background remains the known residual and does not affect menu output.

### Gates (RUN2 final)

`npm run lint` 0; `npx tsc --noEmit -p tsconfig.json` 0; `tsconfig.demo.json` 0;
`npm run test:all` 340/340 suites, 3653/3653 tests; `npm run build:prod` 0; `npm run test:lib` 0
(15 esm, 14 cjs, 58 targets); `npm run test:circular` 0; `check:theme-stack` 0;
`check:theme-drift` 0; `node scripts/build-theme-stack.mjs --check` 0.

No push, no install, no screenshots committed; React 8111 and Angular 8110 were reused and left
running.

RUN2: DONE
