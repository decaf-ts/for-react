# Reference delta - R15 routes-page-shell

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `ab55080e20c4d7f6cafb6a4b9f08eed4295772b6` (`ab55080e DECAF-26 fix(graph): resolve brand logo paths in the diagrams
  entry`), inspected 2026-12-30.
- The roadmap records `b618a724`; R14 pinned `60d5fd9b`. `git -C ../for-angular diff --name-only b618a724..ab55080e --`
  on the R15 reference paths (`src/lib/engine/routes.ts`, `src/lib/engine/uidecorators/`, `src/lib/guards/`,
  `src/lib/directives/page/`, `src/lib/components/page/`, `src/lib/components/structure/`, `src/lib/components/menu/`,
  `src/lib/components/imenu/`, `src/lib/components/utils/`, the six R15 contract specs) printed only:
  - `src/lib/components/imenu/README.md` (+2/-1: separator group titles `text-xs`, `mt-3` above every group except the
    first entry of its list)
  - `src/lib/components/menu/README.md` (+5/-1: same separator sizing note)
  - `src/lib/components/menu/theme.ts` (+12/-7: `separatorSection` drops `mt-2 first:mt-0`, `separatorButton` and
    `separatorHeading` move to `text-xs` and add `[li:not(:first-child)>div>&]:mt-3`)
  - `src/lib/components/menu/menu.component.spec.ts` (+102: separator sizing cases)
  No other R15 reference path changed; nothing changed on R15 paths between `60d5fd9b` and `ab55080e`.
  `git diff --stat b618a724..ab55080e` on the R15 paths: `4 files changed, 119 insertions(+), 11 deletions(-)`.
- The reference working tree is dirty with unrelated in-progress edits; this plan reads the committed state at
  `ab55080e`, read-only.
- R15 reference paths inspected at `ab55080e` (read-only):
  - `src/lib/engine/routes.ts` (652 lines: `toAngularRoutes`, `absolutePath`, `toPageProps`, `expandLevel`,
    `validateLevel`, `transformRoute`, `mergeRouteView`, `crudChildRoutes`, `modelBlockedOperations`, `toGuardFn`,
    `uiPageConfigs`, `pageLoader`, `defaultPageLoader`, `inheritRouteKeys`)
  - `src/lib/engine/uidecorators/{constants,decorators,interfaces,readers,types,utils,index}.ts` and `README.md`
  - `src/lib/guards/{DcfGuard.ts,index.ts}`
  - `src/lib/directives/page/page.directive.ts` (442 lines) and `page.directive.spec.ts`
  - `src/lib/components/page/{page.component.ts,page.component.html,page.component.scss,page.component.spec.ts,page.stories.ts,theme.ts,README.md}`
  - `src/lib/components/structure/header/{header.component.ts,header.component.html,header.component.scss,header.component.spec.ts,header.stories.ts,theme.ts,README.md}`
  - `src/lib/components/structure/shell/{shell.component.ts,shell.component.html,shell.component.scss,shell.component.spec.ts,shell.stories.ts,ShellModel.ts,theme.ts,README.md}`
  - `src/lib/components/menu/{menu.component.ts,menu.component.html,menu.component.scss,menu.component.spec.ts,menu-footer.spec.ts,menu-fixed-only.spec.ts,menu.builder.ts,menu.builder.spec.ts,menu-list.component.ts,menu-list.component.html,menu-list.component.scss,menu-list.component.spec.ts,menu.stories.ts,theme.ts,README.md}`
  - `src/lib/components/imenu/{imenu.component.ts,imenu.component.html,imenu.component.scss,imenu.component.spec.ts,imenu.stories.ts,theme.ts,README.md}`
  - `src/lib/components/utils/lang-toggle/*`, `src/lib/components/utils/theme-toggle/*`,
    `src/lib/components/utils/not-found/*`
  - `src/lib/engine/contract/{crud-route,page-component-selection,route-data-precedence,route-handlers,views-route,route-access-doc}-contract.spec.ts`
  - supporting behaviour read for adaptation: `src/lib/shared/{providers,constants,interfaces,types}.ts`,
    `src/lib/services/menu/menu.service.ts`, `src/lib/engine/NgxRenderingEngine.ts`,
    `workdocs/ai/skills/decaf-angular-{route-access,pages,providers}/SKILL.md`
- Reference shapes observed for the row (all lines are the committed `ab55080e` files):
  - `toAngularRoutes` (`routes.ts:202`): decorated `@uiroutes()` class or plain array; `NEVER_INHERIT_KEYS` (17 keys);
    `RESERVED_GUARD_PROPS`; `ACCESS_KEYS = ['blockOperations','requires','roles','namespaces']`; `RouteReservedKeys`
    (17 keys including the access keys); `toPageProps` builds `data`: caller `data`, merged `views` (list/CRUD
    shorthand merge + props shallow merge), `handlers`, `showMenu`, `showHeader`, `title`, `operation` (config or
    decorated operation), `modelId`, `modelName` (non-loader), page inputs when the default page is used (`route` =
    absolute path, `page.route` override, `page.model` removed after becoming `modelName`), `blockOperations`;
    `validateLevel` throws `InternalError` for wildcard not last, duplicate non-empty path, model instance;
    `transformRoute` expands CRUD children `['', ':operation', ':operation/:modelId']` when `isCrud` (config override
    else model present, no `operation`, no decorated operation, and `modelSupport` absent or
    `!(form && !list)`), removes the CRUD parent `loadComponent`, adds a `modelName` `resolve` for a lazy model
    loader, applies `@uiguard` props over passthrough keys, resolves `blockOperations` own → model
    `@BlockOperations` (`isOperationBlocked`, warning when unregistered) → inherited parent, computes the effective
    `inheritKeys` policy (omitted `true`, array accumulates, `false` resets), copies allowed parent keys by
    reference, applies the default page loader to routable leaves (`DEFAULT_PAGE_LOADER` lazy import of the page).
  - Guard decorators (`uidecorators/decorators.ts`): `@uiroutes(props?)`, `@uipage(config)`, `@uiguard(config?,
    inheritKeys=true, handler={})`, slot decorators `@uicanactivate`, `@uicanactivatechild`, `@uicanmatch`,
    `@uicandeactivate` delegating to `uiguard(undefined, true, { slot: fn })`; class guards detected by a slot method
    on the prototype and resolved through `inject(Class)`; `DEFAULT_INHERIT_KEYS =
    ['blockOperations','canActivate','canDeactivate','runGuardsAndResolvers','requires']`.
  - `DcfGuard` (`guards/DcfGuard.ts`): optional base with `canActivate`, `canActivateChild`, `canMatch`,
    `canDeactivate`, all returning `true`; no policy in the library.
  - Contracts: `crud-route` 4 cases (LIST at path, CRUD form at `:operation` through `@uimodel`, default list props
    `createButton: true`, `views.list.props` override); `page-component-selection` 3 cases (model support selects the
    list, view tag override, supplied model instance); `route-data-precedence` 10 cases (views shorthand/merge, legacy
    key removal, precedence data < generated < page, `page.props` separate, raw views, `page.model` → `modelName`,
    no page inputs with custom loader, route path default/override); `route-handlers` 6 cases (route submit handler,
    route override keeps model render handler, component-by-tag handler + output bubble, decorator-only behavior,
    default persistence, no handler leak across routes); `views-route` 22 cases (list model class/instance/loader/name,
    raw views binding, default route model, CRUD kept on route model for create/update, CRUD tag for 4 operations,
    CRUD view props, CRUD override repository load for read/update, CRUD model sources ×4, list-to-CRUD renderer
    switch, loader resolved once, stale loader discarded); `route-access-doc` 2 cases (optional route-access skill
    guidance + `uidecorators/README.md` emitted contract).
  - `DcfPageDirective` (`directives/page/page.directive.ts`): list/CRUD view computed with `view.props` over defaults
    (`list`: tag, model, globals `{ model, operations without blocked, type: 'infinite', createButton: true, route }`;
    `crud`: tag, model, globals `{ operation, operations without blocked, modelId, allowClear: false }`);
    `resolvedOperation` via `NgxRenderingEngine.resolveOperation`; view model resolution effect with loader
    `WeakMap` cache and stale-completion guard; title effect `${locale}.<operation>` / `${locale}.title` or explicit
    title, stale-guard, `NgxMenuService.setPageTitle` with `<app name> - <title>` handled by the service;
    `navigateToCreate`/`navigateBack`/`resolveState`; `DcfPageComponent` renders `ion-content fullscreen` →
    `<div data-testid="decaf-page">` (not `<main>`, BUG-08-12-2026-04) → container → card (title only outside
    fullscreen) → one renderer (`tag`, `model`, `operation`, `modelId`, `globals`, `props`, `handlers`, `listenEvent`).
  - `DcfHeaderComponent`: theme 6 slots; inputs `theme`, `className`, `uid`, `title`, `showMenuButton` (default true),
    `showBackButton` (false), `showThemeButton` (true), `showLangButton` (`false | 'icon' | 'full'`, default
    `'icon'`), `showSearch` (true), `searchBreakpoint` (`'always' | 'lg' | 'xl'`, default `'xl'`), `menuId`,
    `backButtonLink` (`string | (() => void)`); fixed order menu toggle → back → start slot → title h1 → end slot →
    controls (searchbar with `showShortcutBadge`, theme toggle, lang toggle); no Ionic imports; aria labels
    `menu.collapse`, `component.crud_form.back`; search classes `dcf-header-search` with `hidden lg:block` /
    `hidden xl:block` / `block` and `w-full xl:w-[430px]`.
  - `DcfMenuComponent`, `DcfMenuListComponent`, `builMenu`, `filterRoutes`: 30 theme slots + `MENU_FALLBACK_ICON =
    'ti-file'`; handlers `buildHandler`/`filterHandler`/`refreshHandler`; `collapsible`, `fixedOnly`, `breakpoint`
    (1200), `collapsed`/`fixed` two-way, `refreshing`, `items`; slots `menuHeader`/`menuTop`/`menuMain`/`menuFooter`;
    `navigateEvent`; `SidebarToggle` window event; 3-state pin/collapse cycle persisted only on explicit toggle;
    `matchMedia`; sequence-guarded async builds; footer split (`footer: true`, nested lift, empty group drop);
    ARIA keyboard model (ArrowDown/Up/Home/End/ArrowRight/ArrowLeft/Escape); active-route exact then `activeWhen`.
    `builMenu` rules C1-C9; `filterRoutes` recursive drop, no mutation, async.
  - `DcfIMenuComponent`: extends the menu; `IonMenu` shell (`contentId` required, `menuId`, `type` `'overlay'`,
    `side` `'start'`, `swipeGesture` true, `disabled` false), `autoCloseOnNavigate` (true), `collapseButtonPosition`
    (`'inline' | 'below'`, default `'inline'`), `hoverable` (true), `borders` (`'all' | 'none' | 'top' | 'bottom'`),
    `glassEffect` (false); theme exports `IMENU_HOVER_OPEN_DELAY = 200`, `IMENU_HOVER_CLOSE_DELAY = 1000`,
    `CollapseButtonPosition`, `MenuBorders`; borders `all` + `inline` resolves to `bottom`; below breakpoint drawer
    (open/close/toggle through the Ionic menu controller), desktop pane `open(false)`; hover/focus debounce rules.
  - `DcfShellComponent` + `ShellModel`: `ShellMenu` (`when '(min-width: 1200px)'`, `glassEffect: true`,
    `fixedOnly: false`, `collapseButtonPosition: 'inline'`, `hoverable: true`, `borders: 'all'`, `filterHandler?`),
    `ShellHeader` (`showSearch: true`, `showThemeButton: true`, `showLangButton: 'icon'`, `searchBreakpoint: 'xl'`,
    `mobileOnly: false`), `ShellLogo` (title/subtitle `''`, optional srcs/sizes/alt), `ShellModel` (`id 'main'`,
    `inset: false`, `@uimodel('ngx-decaf-shell')`); `IonSplitPane` + `IonRouterOutlet`; imenu only when
    `menuService.visible()`, header only when `headerVisible()`; header `showBackButton` = operation truthy,
    `showMenuButton` = `!operation || (operation === READ && !modelId)`; flow-content places `menuTop`/`menuMain`/`main`;
    `provideDecafMenu` global handlers bound by the shell (menu model `filterHandler` wins); model instance / string /
    `modelId` repository read pinned to READ, defaults fallback, destroyed guard; inset mode tokens
    `--dcf-shell-inset-gap: 0.5rem`, `--dcf-shell-inset-radius: 0.5rem`, `--dcf-shell-inset-frame-color`
    (`--dcf-color-gray-0` light / `--dcf-color-gray-950` dark) and 4.5:1 contrast contract; `shellTheme` 4 slots,
    `SHELL_CONTENT_ID = 'dcf-shell-main'`.
  - `DcfLangToggleButtonComponent`: theme 3 slots; mode `'icon' | 'full'`; `languages` default en/pt;
    `borders`/`fill`/`size`/`className`/`shape`; providers/services: translate `use(code)` and `NgxStorage.set(
    DCF_LANG_STORAGE_KEY, code)` queued in write order; `component.lang_toggle.change_language` label.
  - `DcfThemeToggleButtonComponent`: theme 2 slots; `borders`/`fill`/`size`/`className`/`shape`, `lightIcon 'sun'`,
    `darkIcon 'moon'`; `NgxMediaService.toggleDarkMode()`; `component.theme_toggle.to_light` / `to_dark`.
  - `DcfNotFoundComponent`: theme 1 slot; `appName ''`, `homeRoute '/'`; translated `notFound.title`,
    `notFound.message`, `notFound.back`; inline 404 SVG `role="img" aria-label="404"` with `text-error-500`;
    `currentYear`; footer only when `appName` set.
