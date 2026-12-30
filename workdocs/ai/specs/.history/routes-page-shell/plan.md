# Routes, pages and shell

**Approved**: 2026-12-30 - user: "Plan the next roadmap row `routes-page-shell` according to repository policy and the program spec workflow, with up to three independent implementation lanes. R13 and R14 are independently approved but uncommitted; preserve all current work and unrelated files. Read R14 plan's `R15 route-handlers` obligation and ensure it is explicitly covered in the R15 plan and checks. Investigate code, reference, skills, contracts, baseline and ordered dependencies. Only write R15 planning artifacts in its own spec folder; do not implement, commit, push, install, create worktrees or delegate. Do not read secrets. Write `REPORT.md` with STATUS: DONE or STATUS: BLOCKED. Proceed autonomously on sound technical choices; flag them rather than asking. ... this message is my authorization." (program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R15 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `ab55080e` (`DECAF-26_newForAngular`; moved from the roadmap
pin `b618a724`; only `menu`/`imenu` READMEs, `menu/theme.ts` and `menu.component.spec.ts` changed on the R15 paths -
`evidence/reference-delta.md`).

## Problem

An application that uses `@decaf-ts/for-react` cannot declare routes on the current for-angular pattern.
`src/lib/engine/` has no `uidecorators/` folder, no route decorators (`@uiroutes`, `@uipage`, `@uiguard`,
`@uicanactivate`, `@uicanactivatechild`, `@uicanmatch`, `@uicandeactivate`) and no route transformation: the legacy
`RgxPageDirective` only carries pagination counters and there is no `toReactRoutes` counterpart. `src/lib/guards/`,
`src/lib/components/page/`, `src/lib/components/structure/`, `src/lib/components/menu/` and
`src/lib/components/imenu/` do not exist, so a model route cannot render through a default page, the demo hand-writes
routes with `BrowserRouter` and `src/lib/components/utils/` holds only the logo, with no language toggle, theme
toggle or not-found page. Six for-angular contracts (`crud-route`, `page-component-selection`,
`route-data-precedence`, `route-handlers`, `views-route`, `route-access-doc`) and the route case of
`model-support` have no for-react counterpart, and R14's `route-handlers` obligation - the generated-route list case
(model `@uihandlers` list, route handlers override, explicit list tag) - is still open.

The people who pay are every screen routed through `@decaf-ts/for-react` (the demo rebuild in R33 and applications),
reviewers of R16 who would otherwise rebuild route decorators, and the R14 list handler proof that stops at the
renderer `handlers` boundary until a generated route supplies it.

When this ships, a decorated route table (`@uiroutes()` + `@uipage` + `@uiguard`) or a plain route array transforms
with `toReactRoutes` into React Router route objects that render the lazy default `DecafPage` (or a consumer
component) inside `IonReactRouter` and `IonRouterOutlet`; guards run through their four slots; the nine R15 components
(page, header, shell, menu, menu list, imenu, language toggle, theme toggle, not found) ship themed, translated,
accessible and registered; and the six contracts plus the R14 route-handlers obligation close in Jest.

## Shape

This reuses the R01 engine statics (`RgxRenderingEngine.modelSupport`, `getDecoratedOperation`, `modelNameOf`,
`resolveOperation`, `resolveModelComponent`), the R01 model metadata readers in `src/lib/engine/decoration-readers.ts`,
`isModelLoader` (`src/lib/engine/decorators.ts`), the R02 services (`RgxMenuService`, `RgxMediaService`,
`RgxTranslateService`, `RgxRouterService`, `RgxStorage`, `useRgxBase`, `RgxServicesProvider`), the R04 `useRgxModel`,
the R12 `DecafRenderer` and `useRgxRenderable`, the R06-R14 kit (`DecafButton`, `DecafIcon`, `DecafSearchbar`,
`DecafDropdown`, `DecafDropdownItem`, `DecafContainer`, `DecafCard`, `DecafCardTitle`, `DecafLogo`, `DecafList`,
`DecafCrudForm`, `DecafFieldset`, `DecafTable`), `mergeTheme`, `windowEventEmitter` and the shipped i18n catalogs; it
duplicates none of them. The rules that change an outcome (route validation, view merge, data precedence, CRUD
expansion, guard inheritance, `blockOperations` resolution, view/operation/title resolution, menu build and filter,
collapse state cycle, guard evaluation) run in pure functions and React hooks reachable by Jest without a browser.

1. input: a `@uiroutes()` class or plain `IDcfUiRouteConfig[]` -> `@uiroutes`/`@uipage`/`@uiguard` decorators record
   metadata read by `src/lib/engine/uidecorators/readers.ts` (door 2)
2. `toReactRoutes` in `src/lib/engine/routes.ts` (door 3) validates the levels, merges `views` and shorthands, builds
   the route `data` map, expands CRUD children, applies guard metadata and inheritance, resolves `blockOperations`
   and attaches the element (lazy `DecafPage`, a consumer component or a redirect)
3. `renderReactRoutes` (door 3) emits `<Route>` elements into `IonRouterOutlet` inside `IonReactRouter`, or the app
   renders the route objects; each generated element resolves the model loader, evaluates the route guard boundary
   through `RgxGuard` (`src/lib/guards/`, door 4) and renders `DecafPage` (`src/lib/components/page/`, door 5)
4. `DecafPage` composes `useRgxPage` (door 6) and `DecafRenderer` (exists) with the active view (`tag`, `model`,
   `globals`), `Props`, `handlers` and `onListen`; the renderer renders the model's list or crud form through the
   registered `Decaf*` components and `RgxRenderingEngine.resolveModelComponent` (exists)
5. route handlers reach the renderer root: `data.handlers` -> `DecafPage` `handlers` prop -> `DecafRenderer`
   `handlers` -> engine handler merge (exists) - a generated model route passes `@uihandlers` list handlers, route
   handlers override matching keys, and an explicit list view tag receives none
6. `DecafShell` (`src/lib/components/structure/shell/`, door 7) hosts `IonSplitPane`, `DecafIMenu`
   (`src/lib/components/imenu/`, door 8), `DecafHeader` (`src/lib/components/structure/header/`, door 9) and
   `IonRouterOutlet`; `ShellModel` resolves through `useRgxModel` (exists) and the shell bridges
   `RgxMenuService` visibility and collapse state
7. `DecafMenu` (`src/lib/components/menu/`, door 10) builds items from the `routes` prop with `builMenu` and
   `filterRoutes` or renders `items`, tracks the active route through React Router `useLocation`, navigates with
   `<Link>`, and registers in `RgxMenuService` (exists); `DecafIMenu` adds the `IonMenu` shell
8. `DecafHeader` composes `DecafSearchbar` (exists), `DecafThemeToggleButton` and `DecafLangToggleButton`
   (`src/lib/components/utils/`, door 11) and calls `RgxMenuService.toggle`; `DecafNotFound` (door 11) renders the
   404 page; every user-visible string resolves through the shipped catalogs; the deferred visual flush renders the
   themed DOM through React
9. out: the browser renders the routed page; `RgxMenuService.setPageTitle` updates the tab title and
   `RgxRouterService`/React Router performs navigation

```mermaid
flowchart TD
    A["@uiroutes / @uipage / @uiguard decorators (door 2)"] -->|1| B["readers (door 2)"]
    B -->|2| C["toReactRoutes (door 3)"]
    C -->|3| D["renderReactRoutes + guard boundary (door 3/4)"]
    D -->|4| E["DecafPage + useRgxPage (door 5/6)"]
    E -->|5| F["DecafRenderer + RgxRenderingEngine (exists)"]
    F -->|6| G["registered Decaf components (exists)"]
    H["DecafShell + ShellModel (door 7)"] -->|7| I["DecafIMenu (door 8)"]
    H -->|7| J["DecafHeader (door 9)"]
    J -->|8| K["DecafSearchbar (exists) + DecafThemeToggleButton / DecafLangToggleButton / DecafNotFound (door 11)"]
    I -->|8| L["DecafMenu + builMenu (door 10)"]
    D -->|3| H
    H -->|9| M["IonRouterOutlet (exists) renders D (door 3)"]
    L -->|7| N["RgxMenuService / RgxRouterService (exists)"]
    J -->|8| N
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "page, shell, menu, imenu, language toggle, theme toggle, not found" did not exist in for-react; they now mean the nine `Decaf*` components on `theme.ts`, i18n catalogs and the R06-R14 kit; route declaration moves from hand-written demo routes to `@uiroutes`/`@uipage`/`@uiguard` + `toReactRoutes` |
| engine | `src/lib/engine/uidecorators/` (constants, decorators, interfaces, types, readers, index), `src/lib/engine/routes.ts` and `src/lib/guards/` are added; existing `decoration-readers.ts` and R01 statics are reused unchanged; the legacy `RgxPageDirective`/`RgxModelPageDirective` stay untouched for R16 |
| hooks | new `src/lib/hooks/useRgxPage.ts` exported from the hooks barrel; `useRgxBase`, `useRgxModel`, `useRgxRenderable` are reused unchanged |
| components | nine new folders under `src/lib/components/{page,structure/header,structure/shell,menu,imenu,utils/lang-toggle,utils/theme-toggle,utils/not-found}/`; no legacy component is removed (R15 removes nothing) |
| stored data | the `ShellModel` record is a new optional model (`@uimodel('ngx-decaf-shell')`); nothing existing is migrated; `dcf-lang` storage key already exists (`DCF_LANG_STORAGE_KEY`) |
| readers | `src/lib/components/register-defaults.ts`, `src/lib/components/index.ts`, `src/lib/public-apis.ts`, `src/lib/engine/index.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx` read the new names; the six contracts and the `model-support` route case read the new transform; the demo is not rebuilt (R33) and keeps its `BrowserRouter` routes |

Data: none - routes are configuration computed in memory, the shell model is an in-memory or repository record with a
default id, and no existing persisted schema, record shape or storage key changes.

```mermaid
erDiagram
    ShellModel ||--|| ShellMenu : "menu"
    ShellModel ||--|| ShellHeader : "header"
    ShellModel ||--|| ShellLogo : "logo"
```

New: `ShellModel` with `ShellMenu`, `ShellHeader` and `ShellLogo` configuration records (in memory; no repository
table is added). One-way constraints: none - `ShellModel.id` defaults to `'main'` and is consumer-supplied.

```mermaid
stateDiagram-v2
    [*] --> List : no operation
    List --> Crud : :operation param (create|read|update|delete)
    Crud --> List : unknown or absent operation
    Crud --> Crud : operation or modelId change (refreshes the record)
    [*] --> CollapsedRail : desktop start, not pinned
    CollapsedRail --> ExpandedUnpinned : pin/collapse control or hover/focus
    ExpandedUnpinned --> Pinned : pin/collapse control
    Pinned --> CollapsedRail : pin/collapse control
    ExpandedUnpinned --> CollapsedRail : navigation completes
    [*] --> Allowed : guard resolves true
    Allowed --> Denied : guard resolves false or a redirect path
```

## Surface

None - no HTTP route. The exported TypeScript surface (decorators, readers, `toReactRoutes`, `renderReactRoutes`,
`RgxGuard`, `useRgxPage`, the nine components and themes, `ShellModel` and its nested models) is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Component folders, names, tags, stories and specs | `page/{DecafPage.tsx,theme.ts,README.md,DecafPage.stories.tsx}` (`ngx-decaf-page`, `IPageTheme`/`pageTheme` `root: 'dcf-page min-h-full w-full'`, stories Default, ExplicitListComponent, Fullscreen, CreateOperation, PropsForwarding, ThemeOverride); `structure/header/{DecafHeader.tsx,theme.ts,header.css,README.md,DecafHeader.stories.tsx}` (`ngx-decaf-header`, `IHeaderTheme`/`headerTheme` 6 slots, stories Default, BackButton, WithSearch, Bare, Slots, DarkMode, ThemeOverride); `structure/shell/{DecafShell.tsx,ShellModel.ts,theme.ts,shell.css,README.md,DecafShell.stories.tsx}` (`ngx-decaf-shell`, `IShellTheme`/`shellTheme` 4 slots, `SHELL_CONTENT_ID`, stories Default, CustomModel, MenuOptions, FooterItems, CustomFooterComponent, InsetPinned, InsetCollapsed, InsetPinnedDark, InsetCollapsedDark, MenuMain, MenuTop, MainContent); `menu/{DecafMenu.tsx,DecafMenuList.tsx,menu.builder.ts,theme.ts,menu.css,README.md,DecafMenu.stories.tsx}` (`ngx-decaf-menu`, `ngx-decaf-menu-list`, `IMenuTheme`/`menuTheme` 30 slots, `MENU_FALLBACK_ICON`, stories Default, Collapsed, WithFilter, ActiveRoute, Fixed, Empty, WithFooterItems, WithProjectedFooter, NarrowViewport, DarkMode, MenuMain, MenuTop); `imenu/{DecafIMenu.tsx,theme.ts,imenu.css,README.md,DecafIMenu.stories.tsx}` (`ngx-decaf-imenu`, `IMENU_HOVER_OPEN_DELAY`, `IMENU_HOVER_CLOSE_DELAY`, `CollapseButtonPosition`, `MenuBorders`, stories Default, CollapsedRail, Pinned, GlassOff, Drawer, InteractiveStates, ExpandedUnpinned, RailSeparatorMarkers, CollapseButtonInline, CollapseButtonBelow, BordersNone, BordersTop, BordersBottom, BordersAllBelow, HoverableFalse, RailFallbackIcon, DarkMode, MenuMain, MenuTop, TokenOverride); `utils/lang-toggle/{DecafLangToggleButton.tsx,theme.ts,README.md,DecafLangToggleButton.stories.tsx}` (`ngx-decaf-lang-toggle-button`, `ILangToggleTheme`/`langToggleTheme` 3 slots, stories Default, Icon, Full, InHeader, DarkMode, ThemeOverride); `utils/theme-toggle/{DecafThemeToggleButton.tsx,theme.ts,README.md,DecafThemeToggleButton.stories.tsx}` (`ngx-decaf-theme-toggle-button`, `IThemeToggleTheme`/`themeToggleTheme` 2 slots, stories Default, WithBorder, ThemeReactionShowcase, DarkMode, ThemeOverride); `utils/not-found/{DecafNotFound.tsx,theme.ts,README.md,DecafNotFound.stories.tsx}` (`ngx-decaf-not-found`, `INotFoundTheme`/`notFoundTheme` 1 slot `base`, stories Default, WithAppName, DarkMode, ThemeOverride); specs at `tests/unit/components/{page,header,shell,menu,imenu,lang-toggle,theme-toggle,not-found}.spec.tsx`, `tests/unit/components/menu-builder.spec.ts`, `tests/unit/components/shell-contract.spec.tsx`, `tests/unit/components/shell-theme-parity.spec.ts`, `tests/unit/hooks/useRgxPage.spec.tsx` | Keeping any folder empty, inventing new names or classes, or keeping Angular-only template features: violates AD-015, C1, C2 and the reference contract |
| 2. Route decorators and readers | `src/lib/engine/uidecorators/{constants.ts,decorators.ts,interfaces.ts,types.ts,readers.ts,index.ts,README.md}`: `RouteKeys = { REFLECT: UIKeys.REFLECT, ROUTES: 'uiroutes', PAGE: 'uipage', GUARD: 'uiguard' }`, `RouteActivationHandlerKeys = { canActivate: 'uicanactivate', canActivateChild: 'uicanactivatechild', canMatch: 'uicanmatch', canDeactivate: 'uicandeactivate' }`, `DEFAULT_INHERIT_KEYS = ['blockOperations','canActivate','canDeactivate','runGuardsAndResolvers','requires']`; `@uiroutes(props?)` stores `{ name, props }`; `@uipage(config)` records property metadata; `@uiguard(config?, inheritKeys=true, handler={})` treats a bare function or class as `{ canActivate: handler }` and records `{ props, inheritKeys }` plus one metadata key per slot; `@uicanactivate`/`@uicanactivatechild`/`@uicanmatch`/`@uicandeactivate` delegate to `uiguard(undefined, true, { slot: fn })`; readers `uiModelOf`-style route readers `uiRoutesOf`, `uiRoutePropertiesOf`, `uiRouteDecorationOf`, `uiPageOf`, `uiPagesOf`, `uiGuardOf`, `uiCanActivateOf`, `uiCanActivateChildOf`, `uiCanMatchOf`, `uiCanDeactivateOf` in `readers.ts`; existing `src/lib/engine/decoration-readers.ts` is reused unchanged | Different metadata keys or decorator signatures: breaks the for-angular decorator contract and the route-access documentation contract; duplicating the model readers in `decoration-readers.ts` duplicates R01 code |
| 3. `toReactRoutes` and `renderReactRoutes` contract | `src/lib/engine/routes.ts` exports `toReactRoutes(source: UiRouteSource, options?: IRgxRoutesOptions): IRgxRouteObject[]`, `renderReactRoutes(routes: IRgxRouteObject[]): ReactElement[]` and `absolutePath(fullPath)`; `IRgxRouteObject` carries React Router `path`/`index`/`children`/`element`, `menu`, the Decaf `data` map (`views`, `handlers`, `showMenu`, `showHeader`, `title`, `operation`, `modelId`, `modelName`, `route`, `blockOperations`, bound page inputs), top-level access keys, `guards` slot callbacks and a `resolve.modelName` loader; `views` merges `views.list`/`views.crud` with top-level `list`/`crud` shorthands (shorthand fields win, props shallow-merge shorthand wins) into one `data.views`; data precedence caller `data` < generated keys < `page` inputs; `page.model` becomes `modelName`; no page inputs when `loadComponent`/`component`/`loadChildren`/`redirectTo` is declared; `route` defaults to `absolutePath(fullPath)` with `page.route` override; `page.props` stays separate from view props; validation throws `InternalError` for a wildcard not last, a duplicate non-empty path at one level and a `model` instance; a list-only model route expands into a parent plus children `{ index: true }`, `:operation`, `:operation/:modelId` (the `''` child maps to `index: true`), a fixed `@uimodel` operation, a form-only model and `isCrud: false` stay single, `isCrud: true` forces expansion; lazy model loaders carry a `resolve.modelName` and expand conservatively; a lazy default `DecafPage` loader is attached to routable leaves, `options.pageComponent` overrides it, redirects and component-less group parents get no page element; `renderReactRoutes` emits `<Route>` elements (`path`, `index`, `element`, children) for `IonRouterOutlet`/`<Routes>` | Returning Angular `Route[]` with `loadComponent`/`data` only, or returning JSX elements directly from `toReactRoutes`: `IonRouterOutlet` consumes `<Route>` elements and declarative React Router has no `withComponentInputBinding`; plain objects keep route data inspectable and the element helper stays one function (Fork A, `evidence/PROPOSALS.md`) |
| 4. `RgxGuard` and guard evaluation | `src/lib/guards/{RgxGuard.ts,index.ts}` exports optional base `RgxGuard` with `canActivate`, `canActivateChild`, `canMatch`, `canDeactivate` taking `(context: IRgxGuardContext)` and returning `GuardOutcome = boolean \| Promise<boolean> \| string` (a string is a redirect path), all returning `true`; `IRgxGuardContext = { route: IRgxRouteObject; params: Record<string, string \| undefined>; url: string; data: Record<string, unknown>; services: RgxServices }`; library owns no access policy; class guard detected by a slot method on its prototype, instantiated with `new Guard()` per evaluation; plain functions pass through by reference; a guard boundary in the generated route element evaluates `canActivate`, ancestor `canActivateChild` and `canMatch` before rendering the page (a string renders `<Navigate replace to>`; `false` renders nothing), evaluates `canDeactivate` on a location change away and restores the previous location when denied; guards run before the model loader resolves; `@uiguard` slot decorators win over `@uipage` passthrough slot keys | A DI registry with Angular-shaped guard snapshots or an omitted `canDeactivate`: React has no `inject()` and declarative React Router has no blocker; the boundary keeps the four reference slots and the decorator contract (Fork B) |
| 5. Guard inheritance, `blockOperations` and route keys | `@uiguard` props containing `canActivate`, `canActivateChild`, `canMatch`, `canDeactivate` or `inheritKeys` throw `InternalError` naming the key; `@uiguard` props win over `@uipage` passthrough keys (`[]` included); `inheritKeys` omitted means `true`, an array adds named keys and accumulates down the branch unless an ancestor chose `true`, `false` resets the list before this route receives parent keys and starts an empty list for descendants; `true` copies every parent key except `path`, `children`, `loadComponent`, `component`, `loadChildren`, `outlet`, `resolve`, `menu`, `data`, `redirectTo`, `pathMatch`, `providers`, `canActivate`, `canActivateChild`, `canMatch`, `canDeactivate`, `matcher` (`canLoad` inherits); without `@uiguard` the declared access keys (`blockOperations`, `requires`, `roles`, `namespaces`) join the list; child values win including `[]` and `''`; `blockOperations` resolves own declaration (even `[]`) → model `@BlockOperations` (via `isOperationBlocked`, only when at least one, unregistered model logs a warning and yields none) → inherited parent → absent; the resolved value stays top-level and is copied to `data.blockOperations`; `DecafPage` filters blocked operations from list and crud globals without changing the URL operation | Deriving guard inheritance at render time or skipping the reserved-key error: breaks the decorator contract and the `route-access-doc` README assertions; `blockOperations` must reach both the app guard and the page |
| 6. `useRgxPage` and `DecafPage` | `src/lib/hooks/useRgxPage.ts` exports `useRgxPage(options)` returning `{ view, list, crud, resolvedOperation, isList, pageTitle, navigateToCreate, navigateBack, resolveState, ... }`; list view `{ tag, model, globals: { model, operations (without blocked), type: 'infinite', createButton: true, route, ...view.props } }`, crud view `{ tag, model, globals: { operation, operations (without blocked), modelId, allowClear: false, ...view.props } }`; active view is `views.crud` with an operation else `views.list`; `resolvedOperation = RgxRenderingEngine.resolveOperation(model, currentOperation) \|\| ''`; view `model` accepts registered name, class, instance or loader (loader cached per loader across reruns, stale completion discarded); route model loader resolved before rendering with stale discard; title is explicit `title` or `${locale}.${operation}` / `${locale}.title`, translated when `translatable`, stale result discarded, tab title passed to `RgxMenuService.setPageTitle` as `<app name> - <page title>` or the available value; `DecafPage` `Props`: `theme`, `className`, `uid`, `locale`, `route`, `modelName`, `model`, `modelId`, `operation`, `views`, `props`, `handlers`, `title`, `translatable`, `fullscreen` (default `false`, `undefined` → `false`), `size` (default `expand`, `onSizeChange`), `card` (default `ElementSizes.default`), `blockOperations`, `allowedOperations` (default CRUD roles), `onListen`; renders `IonContent fullscreen` → `<div data-testid="decaf-page">` (never `<main>`) → `DecafContainer` (`size`, `fullscreen`, `className`) → `DecafCard` (`card`) → `DecafCardTitle` (`content`, `translatable`, only outside fullscreen when title set) → one `DecafRenderer` (`tag`, `model`, `operation`, `modelId`, `globals`, `props`, `handlers`, `onListen`); no `providers` input | Keeping `DcfPageDirective`-only logic inside the component or nesting `<main>` inside `ion-content`: consumers need the headless hook, and BUG-08-12-2026-04 forbids a nested `main` landmark (Fork D) |
| 7. `ShellModel` and `DecafShell` contract | `ShellMenu`, `ShellHeader`, `ShellLogo`, `ShellModel` classes (all `Model` subclasses with `@prop()` fields and `ModelArg` constructors; `ShellModel` decorated `@uimodel('ngx-decaf-shell')`): `ShellMenu { when '(min-width: 1200px)', glassEffect true, fixedOnly false, collapseButtonPosition 'inline', hoverable true, borders 'all', filterHandler? }`, `ShellHeader { showSearch true, showThemeButton true, showLangButton 'icon', searchBreakpoint 'xl', mobileOnly false }`, `ShellLogo { title '', subtitle '', iconSrc?, logoSrc?, logoSrcDark?, logoWidth?, logoHeight?, iconSize?, alt? }`, `ShellModel { id 'main', inset false, menu, header, logo }`; `DecafShell` props `theme`, `model` (`ShellModel \| string`), `modelName`, `modelId`, `className`, `routes`, `menuHandlers`, `footer`, `main`, `menuTop`, `menuMain`; renders `IonSplitPane` (`contentId` `SHELL_CONTENT_ID`, `when` = `menu.when`, classes `dcf-collapsed`/`dcf-fixed`/`dcf-shell-inset`); `DecafIMenu` only when `menuService.visible`, `DecafHeader` only when `headerVisible`; header `showBackButton` = operation truthy, `showMenuButton` = `!operation \|\| (operation === 'read' && !modelId)`; logo projected into the imenu header with `collapsed`; default `IonRouterOutlet` in the content column, `main` replaces it, `menuTop`/`menuMain` pass to the imenu, `footer` renders in the menu footer; `ShellModel.menu.filterHandler` wins over `menuHandlers.filter`; model instance wins, string sets `modelName`, non-empty `modelId` reads the repository through `useRgxModel` pinned to `read`, defaults remain when nothing resolves, async writes stop after unmount; content column carries `shell` + `shellFull` when the menu is hidden + `className`; `shell.css` carries the inset frame/panel tokens (`--dcf-shell-inset-gap: 0.5rem`, `--dcf-shell-inset-radius: 0.5rem`, `--dcf-shell-inset-frame-color`, light gray-0 / dark gray-950) and menu text keeps at least 4.5:1 contrast against the frame in both palettes | Reading `provideDecafMenu`/DI config or a hidden router config: React has no DI and declarative React Router exposes no router config; explicit props keep the shell SSR safe (Fork C) |
| 8. Menu, menu list and imenu contracts | `builMenu(routes)` and `filterRoutes(routes, filter)` in `src/lib/components/menu/menu.builder.ts` (exclude `**`/`redirectTo`/segment starting with `:` or equal to a CRUD role; label `menu.label` or path; absolute URL join; menu route with menu children defaults to separator unless `separator: false`; duplicate URLs first-declared wins; separators without url retained; `icon`/`color`/`activeWhen`/`footer` copied; routes without `menu` promote their menu children; `filterRoutes` drops denied subtrees without mutating input and awaits async filters); `DecafMenu` props `theme`, `className`, `uid`, `items`, `routes`, `filterHandler`, `buildHandler`, `refreshHandler`, `collapsible` (true), `fixedOnly` (false), `breakpoint` (1200), `collapsed` (false, `onCollapsedChange`), `fixed` (false, `onFixedChange`), `refreshing`, `onRefreshingChange`, `header`, `top`, `main`, `footer` (`ReactNode` replacing `menuHeader`/`menuTop`/`menuMain`/`menuFooter`), callback `onNavigate` (`navigateEvent`); explicit items bypass the build pipeline; build pipeline filters source routes then calls `buildHandler ?? builMenu`, sequence guard drops a stale build, a failed build keeps previous items and logs once, handler changes after init refresh while `items` is unset, `refreshHandler` receives `refresh` and its teardown runs on unmount; menu registers in `RgxMenuService` under its instance id and unregisters on unmount; `toggleCollapse` runs the 3-state cycle collapsed rail → expanded unpinned → pinned → collapsed and persists through `persistMenuState` only on explicit toggle; `toggleExpanded` expands or collapses releasing the pin; `fixedOnly` keeps the menu pinned open on matching breakpoints and hides the pin button; every `collapsed` change emits one `SidebarToggle` window event with `detail.collapsed`; `matchMedia('(min-width: <breakpoint>px)')` resets both states below it; `DecafIMenu` adds `contentId` (required), `menuId`, `type` `'overlay'`, `side` `'start'`, `swipeGesture` true, `disabled` false, `autoCloseOnNavigate` true, `collapseButtonPosition` `'inline'`, `hoverable` true, `borders` `'all'`, `glassEffect` false; `borders` `all` + `inline` resolves to `bottom` only; below the breakpoint the menu is a drawer controlled through Ionic's `menuController` (leaf click and completed navigation close it when `autoCloseOnNavigate`, the header toggle calls `menuController.toggle`); at/above it the desktop pane opens in place and leaf clicks never close it; hover open/close delays are 200 ms / 1000 ms and focus/pointer rules keep the panel open while a `:focus-visible` element holds it | Using Angular `menuFooter`/`menuMain` attribute projection or a global config provider: POLICY E11 projects one named `ReactNode` prop per region and explicit props replace DI (Fork C); dropping the keyboard, footer or collapse rules drops reference behaviour |
| 9. Header, toggles and not-found contracts | `DecafHeader` props `theme`, `className`, `uid`, `title`, `showMenuButton`, `showBackButton`, `showThemeButton`, `showLangButton` (`false \| 'icon' \| 'full'`), `showSearch`, `searchBreakpoint` (`'always' \| 'lg' \| 'xl'`), `menuId`, `backButtonLink` (`string \| (() => void)`), `start`, `end`; fixed order menu toggle → back button → `start` → title `<h1>` → `end` → controls (searchbar with `showShortcutBadge`, theme toggle, lang toggle); no Ionic import; menu toggle calls `RgxMenuService.toggle(menuId)`; back invokes a function link, navigates a string link through React Router, else calls history back; search classes `dcf-header-search` with `block`/`hidden lg:block`/`hidden xl:block` and `w-full xl:w-[430px]`; aria labels `menu.collapse` and `component.crud_form.back`; `DecafLangToggleButton` props `theme`, `mode` (`'icon' \| 'full'`), `languages` (default `[{ code: 'en', label: 'English' }, { code: 'pt', label: 'Português' }]`), `borders` (false), `fill`, `size` (`'default'`), `className`, `shape` (`'round'`); composes `DecafButton`, `DecafDropdown`, `DecafDropdownItem`, `DecafIcon`; aria label `component.lang_toggle.change_language` and `aria-expanded`; selecting calls the translate service `use(code)` then persists `DCF_LANG_STORAGE_KEY` through `RgxStorage` in queued write order without delaying the language switch; re-selecting the active language closes the dropdown without writing; `DecafThemeToggleButton` props `theme`, `borders` (false), `fill`, `size` (`'default'`), `className`, `shape` (`'round'`), `lightIcon` (`'sun'`), `darkIcon` (`'moon'`); reads the media service dark state, click calls `toggleDarkMode`, aria label `component.theme_toggle.to_light` when dark else `to_dark`, icon size 20; `DecafNotFound` props `theme`, `appName` (`''`), `homeRoute` (`'/'`); translated `notFound.title`/`notFound.message`/`notFound.back`; inline 404 SVG `role="img"` `aria-label="404"` with `text-error-500`; danger `DecafButton` navigates to `homeRoute`; footer `© <currentYear> - <appName>` only when `appName` is set | Importing Ionic into the header (the reference forbids it), dropping the fixed DOM order, or omitting the dropdown composition in the language toggle: breaks the reference contract and the analog kit composition |
| 10. Registration, barrels and guards | `src/lib/components/register-defaults.ts` registers `ngx-decaf-page`, `ngx-decaf-header`, `ngx-decaf-shell`, `ngx-decaf-menu`, `ngx-decaf-menu-list`, `ngx-decaf-imenu`, `ngx-decaf-lang-toggle-button`, `ngx-decaf-theme-toggle-button` and `ngx-decaf-not-found` to their `Decaf*` components; `src/lib/components/index.ts` exports the nine components, their themes and public interfaces/types (`ShellModel`, `ShellMenu`, `ShellHeader`, `ShellLogo`, `LangToggleOption`, `IDcfMenuItem`, etc.); `src/lib/engine/index.ts` exports `./uidecorators/index.js`, `./routes.js` and `./guards`/`RgxGuard`; `src/lib/hooks/index.ts` exports `useRgxPage`; `src/lib/public-apis.ts` re-exports through the barrels; `tests/unit/surface.spec.ts` lists the new names; `tests/unit/rendering.spec.tsx` lists the nine tags | Leaving barrels/registration to R16: the components are unusable for `DecafRenderer` model selection, the menu and the shell, and the surface guard would miss the public contract |
| 11. Contracts, row specs and R15 route-handlers obligation | Port `tests/unit/engine/contract/{crud-route,page-component-selection,route-data-precedence,route-handlers,views-route,route-access-doc}.spec.tsx` with the fixed counts in `checks.md` (crud-route 4, page-component-selection 3, route-data-precedence 10, route-handlers 9, views-route 12, route-access-doc 2); add the route-expansion case to `tests/unit/engine/contract/model-support.spec.tsx`; add `tests/unit/engine/routes.spec.tsx` (13 cases), `tests/unit/engine/contract/ui-route-decorators.spec.tsx` (4), `tests/unit/guards/RgxGuard.spec.tsx` (6), `tests/unit/hooks/useRgxPage.spec.tsx` (5), `tests/unit/components/shell-contract.spec.tsx` (4) and `tests/unit/components/shell-theme-parity.spec.ts` (1) deep-equal to for-angular `ab55080e`; the R15 `route-handlers` obligation is the three generated-route list cases in `route-handlers.spec.tsx` (model `@uihandlers` list handlers reach the list node; route handlers override matching keys; an explicit list view tag receives none) | Deferring the generated-route list proof or writing a fake page/router harness outside the route pipeline: leaves the R14 obligation open and weakens handler precedence; the reference contract cases must not be dropped |
| 12. Component styling sheets and tokens | `src/lib/components/{page/page.css,structure/header/header.css,structure/shell/shell.css,menu/menu.css,imenu/imenu.css}` flatten the reference SCSS rules (`:host` blocks, the header shell pair, split-pane inset frame/panel, imenu rail/drawer rules, menu grid-rows fallback) with the React class hooks; Tailwind utilities carry every colour with `dark:` variants and `dcf-palette-dark`; the sheets carry no hex/rgb literal; sizes derive from `--dcf-control-height`; stories import their component sheet; no legacy `.css` file exists for these new folders | Copying reference SCSS as SCSS or painting colours in component CSS: for-react compiles Tailwind utilities and ports only the structural rules into plain CSS sheets (R14 pattern) |

- Nothing else in this change is hard to reverse

## Criteria

### S1: Route decorators and metadata readers (P1)

`@uiroutes`, `@uipage`, `@uiguard` and the slot decorators record the reference metadata and the route readers expose it.

**Acceptance Criteria**

1. The `src/lib/engine/uidecorators/` folder SHALL contain `constants.ts`, `decorators.ts`, `interfaces.ts`, `types.ts`, `readers.ts`, `index.ts` and `README.md`; `constants.ts` SHALL export `RouteKeys` (`REFLECT`, `ROUTES: 'uiroutes'`, `PAGE: 'uipage'`, `GUARD: 'uiguard'`), `RouteActivationHandlerKeys` (`canActivate: 'uicanactivate'`, `canActivateChild: 'uicanactivatechild'`, `canMatch: 'uicanmatch'`, `canDeactivate: 'uicandeactivate'`) and `DEFAULT_INHERIT_KEYS` with exactly the entries `blockOperations`, `canActivate`, `canDeactivate`, `runGuardsAndResolvers`, `requires`; `decorators.ts` SHALL export `@uiroutes(props?)` storing `{ name, props }`, `@uipage(config)`, `@uiguard(config?, inheritKeys=true, handler={})` and the four slot decorators `@uicanactivate`, `@uicanactivatechild`, `@uicanmatch`, `@uicandeactivate`; the existing `src/lib/engine/decoration-readers.ts` SHALL stay unchanged.
2. WHEN `@uiguard` receives a bare function or guard class THEN it SHALL record it under the `canActivate` slot key; WHEN it receives a slot object THEN each named slot SHALL be recorded under its own `RouteActivationHandlerKeys` key; WHEN `config` is omitted THEN callback metadata SHALL be recorded without guard configuration; WHEN `config` is present THEN `{ props: config, inheritKeys }` SHALL be recorded; each slot decorator SHALL delegate to `@uiguard(undefined, true, { slot: fn })`.
3. The route readers `uiRoutesOf`, `uiRoutePropertiesOf`, `uiRouteDecorationOf`, `uiPageOf`, `uiPagesOf`, `uiGuardOf`, `uiCanActivateOf`, `uiCanActivateChildOf`, `uiCanMatchOf` and `uiCanDeactivateOf` SHALL read the route metadata; `uiPagesOf` SHALL return decorated fields in declaration order with `{ prop, config, type }` where `type` is the reflected `design:type`.

### S2: `toReactRoutes` and route shape (P1)

A route source transforms into React Router route objects with the reference data map and expansion rules.

**Acceptance Criteria**

4. The `src/lib/engine/routes.ts` SHALL export `toReactRoutes(source, options?)`, `renderReactRoutes(routes)` and `absolutePath(fullPath)`; `toReactRoutes` SHALL accept a `@uiroutes()` class or a plain `IDcfUiRouteConfig[]` and SHALL throw `InternalError` when a `'**'` wildcard is not the last route at its level, a non-empty `path` repeats at one level, or `model` is a model instance; a plain route array SHALL keep its routes with the Decaf extra keys moved into `data`.
5. WHEN a `@uipage` field declares no `path` and no `matcher` THEN its route `path` SHALL default to the property name; an explicit empty `path` SHALL stay `''`; `model` SHALL resolve from the route `model` or `page.model`.
6. WHEN a config declares `views` and/or top-level `list`/`crud` shorthands THEN the output `data.views` SHALL merge them key by key with shorthand fields winning and nested `props` shallow-merged with shorthand props winning; the legacy keys `renderers`, `component`, `listProps`, `formProps` SHALL NOT exist in `data` or on the route, and `list`/`crud` SHALL NOT remain on the route.
7. Route `data` SHALL resolve in the order caller `data` < generated keys (`views`, `handlers`, `showMenu`, `showHeader`, `title`, `operation`, `modelId`, `modelName`, `blockOperations`, `route`) < `page` inputs; `page.model` SHALL become `modelName` and never `model`; `page` inputs SHALL NOT be bound when the route declares `loadComponent`, `component`, `loadChildren` or `redirectTo`; `route` SHALL default to `/<full path>` and `page.route` SHALL override it; `page.props` SHALL stay separate from view `props`.
8. WHEN a route has a model and `isCrud` resolves to true (config `isCrud` override, else a model present with no `operation` and no decorated operation and `modelSupport` absent or not form-only) THEN the output SHALL expand into a parent plus children `{ index: true }`, `:operation` and `:operation/:modelId`, each child carrying the page loader and the inherited keys, and the parent SHALL NOT carry its own `loadComponent`; a model with a fixed `@uimodel` operation, a form-only model, and `isCrud: false` SHALL stay single; a lazy `ModelLoader` SHALL carry a `resolve.modelName` returning the constructor name and SHALL expand conservatively.
9. Each generated route object SHALL carry `path`, `index` for the `''` child, `children`, `menu`, top-level access keys (`blockOperations`, `requires`, `roles`, `namespaces`), all keys of `RouteReservedKeys` copied when defined, and `@uiguard` props spread after passthrough keys so they win; `element` SHALL be the resolved page or consumer component element, a `React.lazy` element for `loadComponent`, or a `<Navigate replace to>` element for `redirectTo`; the default page loader SHALL be a lazy import of `DecafPage` for routable leaves, overridable by `options.pageComponent`, and redirects and component-less group parents SHALL get no page element.
10. `renderReactRoutes(routes)` SHALL return React Router `<Route>` elements with `path`, `index` (when true), `element` and recursive children, consumable inside `IonRouterOutlet` or `<Routes>`.

### S3: `RgxGuard`, guard inheritance and access keys (P1)

Guards, inheritance modes and `blockOperations` follow the reference contract and evaluate on the React route element.

**Acceptance Criteria**

11. The `src/lib/guards/` folder SHALL export `RgxGuard` (optional base class) and its barrel; `RgxGuard` SHALL expose `canActivate`, `canActivateChild`, `canMatch` and `canDeactivate`, each taking one `IRgxGuardContext` (`{ route, params, url, data, services }`) and returning `boolean | Promise<boolean> | string` where a string is a redirect path, and all four default implementations SHALL return `true`; the library SHALL carry no access policy.
12. WHEN a guard class is supplied to a slot THEN the route transform SHALL detect it by a slot-named method on its prototype and convert it to a function instantiating `new Guard()` per evaluation; a plain guard function SHALL pass through by reference; a slot decorator's callback SHALL win over a same-named `@uipage` passthrough slot; the slot decorator SHALL call `canActivate` for a bare class passed to `@uiguard`.
13. WHEN `@uiguard` props contain `canActivate`, `canActivateChild`, `canMatch`, `canDeactivate` or `inheritKeys` THEN `toReactRoutes` SHALL throw `InternalError` naming the invalid key; `@uiguard` props SHALL win over `@uipage` passthrough keys including `[]`.
14. WHEN `inheritKeys` is omitted THEN it SHALL mean `true` (every parent key except `path`, `children`, `loadComponent`, `component`, `loadChildren`, `outlet`, `resolve`, `menu`, `data`, `redirectTo`, `pathMatch`, `providers`, `canActivate`, `canActivateChild`, `canMatch`, `canDeactivate` and `matcher`, with `canLoad` inherited); an array SHALL add named keys and accumulate down the branch unless an ancestor chose `true`; `false` SHALL reset the list before the route receives parent keys and start an empty list for descendants; a route without `@uiguard` SHALL add its declared access keys to the list; values SHALL be copied by reference and a child's own value SHALL win including `[]` and `''`.
15. `blockOperations` SHALL resolve as own declaration (even `[]`) → the model's `@BlockOperations` CRUD operations via `isOperationBlocked` (written only when at least one blocked; an unregistered model name SHALL log a warning and yield none) → inherited from the parent → absent; the resolved value SHALL stay on the route top level and SHALL be copied to `data.blockOperations`; `DecafPage` SHALL remove blocked operations from list and crud globals without changing the URL operation.
16. The generated route guard boundary SHALL evaluate `canActivate`, ancestor `canActivateChild` and `canMatch` before rendering the page element; a `string` result SHALL render `<Navigate replace to>` and a `false` result SHALL render nothing; `canDeactivate` SHALL be evaluated when the location changes away from the route and a denied navigation SHALL restore the previous location; guards SHALL run before the model loader resolves and SHALL receive the `IRgxGuardContext`.
17. The `src/lib/engine/uidecorators/README.md` SHALL document `@uiguard(config?, inheritKeys?, handler?)`, a bare function or guard class as `canActivate`, the slot delegation to `@uiguard(undefined, true, { slot: fn })`, the four slot decorators, the excluded route keys `loadChildren`, `outlet`, `canActivate`, `canActivateChild`, `canMatch`, `canDeactivate`, `children`, `loadComponent`, `component`, `resolve`, `menu`, `data`, `redirectTo`, `pathMatch`, `providers`, the inheritance modes (`An array: add the named keys`, `false: reset before the route receives parent keys`, `Arrays accumulate down the current branch`), `route.data.blockOperations` and that the page hides blocked operations.

### S4: `useRgxPage` and `DecafPage` (P1)

The default page renders the active view through one renderer and resolves operations, models and titles.

**Acceptance Criteria**

18. The `src/lib/components/page/` folder SHALL contain `DecafPage.tsx`, `theme.ts`, `page.css`, `README.md` and `DecafPage.stories.tsx`; `theme.ts` SHALL export `IPageTheme` and `pageTheme` (`root: 'dcf-page min-h-full w-full'`) with only `import type` lines; the component SHALL be registered as `ngx-decaf-page`, accept door 6 props and `onListen`, expose the stories Default, ExplicitListComponent, Fullscreen, CreateOperation, PropsForwarding and ThemeOverride, and render under `StrictMode` and on the server without `window` with no `forwardRef`.
19. The `src/lib/hooks/useRgxPage.ts` SHALL export `useRgxPage` and the hooks barrel SHALL re-export it; the hook SHALL select `views.crud` when an operation is active and `views.list` otherwise, build the list globals `{ model, operations without blocked, type: 'infinite', createButton: true, route, ...view.props }` and the crud globals `{ operation, operations without blocked, modelId, allowClear: false, ...view.props }`, resolve the operation through `RgxRenderingEngine.resolveOperation` (a form-only model without an operation resolves to `create`), resolve view models from a registered name, class, instance or loader with each loader called once across reruns and a stale completion discarded, resolve the page title as explicit `title` or `${locale}.${operation}` on CRUD views and `${locale}.title` on the list view with translatable resolution discarding a stale result, pass `<app name> - <page title>` or the available value to `RgxMenuService.setPageTitle`, and expose `navigateToCreate`, `navigateBack` and `resolveState(operation, modelId)`.
20. WHEN `resolveState` receives an unknown or absent operation THEN the page SHALL clear the record and error state and show the list view; WHEN it receives a known CRUD operation THEN it SHALL set the operation and `modelId` and refresh the record; WHEN the model route loader resolves after a param-only navigation to CRUD mode THEN the stale resolution SHALL be discarded.
21. The `DecafPage` component SHALL render one `IonContent` with `fullscreen` true wrapping a `<div data-testid="decaf-page">` with the root theme class, one `DecafContainer`, one `DecafCard` and one `DecafRenderer`; a non-fullscreen page with a title SHALL render `DecafCardTitle` with `content` and `translatable`, and fullscreen SHALL hide the card title; `className` SHALL reach the container in both modes; no `<main>` element SHALL be nested inside `ion-content`; the renderer SHALL receive `tag`, `model`, `operation`, `modelId`, `globals`, `props`, `handlers` and `onListen`; the page SHALL accept a raw `views` object unchanged and a bound model instance.

### S5: Language toggle, theme toggle and not-found (P1)

The three utility components ship their themes, behaviours and accessibility labels.

**Acceptance Criteria**

22. The `src/lib/components/utils/lang-toggle/` folder SHALL contain `DecafLangToggleButton.tsx`, `theme.ts`, `README.md` and `DecafLangToggleButton.stories.tsx`; `theme.ts` SHALL export `ILangToggleTheme` and `langToggleTheme` (`full`, `icon`, `border`) with only `import type` lines; the component SHALL be registered as `ngx-decaf-lang-toggle-button`, accept door 9 props and `LangToggleOption`, compose `DecafButton`, `DecafDropdown`, `DecafDropdownItem` and `DecafIcon`, expose the stories Default, Icon, Full, InHeader, DarkMode and ThemeOverride, and render under `StrictMode` and on the server without `window` with no `forwardRef`.
23. WHEN the language toggle renders THEN the default mode SHALL be `icon`, the default language list SHALL be English (`en`) and Português (`pt`), the trigger SHALL carry `aria-label` `component.lang_toggle.change_language` and `aria-expanded`; clicking it SHALL open and close the dropdown; selecting another language SHALL call the translate service `use(code)`, mark the active entry with the `check` icon and persist `DCF_LANG_STORAGE_KEY` through `RgxStorage` in queued write order without delaying the language switch; re-selecting the active language SHALL close the dropdown without writing; `full` mode SHALL show the active language label and chevron-down; `borders` SHALL add the border class only when true, and the default fill SHALL be `outline` with a border and `clear` without one; a `theme` override SHALL replace every slot.
24. The `src/lib/components/utils/theme-toggle/` folder SHALL contain `DecafThemeToggleButton.tsx`, `theme.ts`, `README.md` and `DecafThemeToggleButton.stories.tsx`; `theme.ts` SHALL export `IThemeToggleTheme` and `themeToggleTheme` (`base`, `border`) with only `import type` lines; the component SHALL be registered as `ngx-decaf-theme-toggle-button`, accept door 9 props with defaults `lightIcon: 'sun'` and `darkIcon: 'moon'`, expose the stories Default, WithBorder, ThemeReactionShowcase, DarkMode and ThemeOverride, and render under `StrictMode` and on the server without `window` with no `forwardRef`; clicking SHALL call the media service `toggleDarkMode`; the `aria-label` SHALL be `component.theme_toggle.to_light` when dark and `to_dark` otherwise; the icon SHALL be `darkIcon` when dark and `lightIcon` otherwise at size 20; `borders`, `fill` and the theme override SHALL behave as door 9.
25. The `src/lib/components/utils/not-found/` folder SHALL contain `DecafNotFound.tsx`, `theme.ts`, `README.md` and `DecafNotFound.stories.tsx`; `theme.ts` SHALL export `INotFoundTheme` and `notFoundTheme` (`base`) with only `import type` lines; the component SHALL be registered as `ngx-decaf-not-found`, accept `theme`, `appName` (default `''`) and `homeRoute` (default `'/'`), render the translated `notFound.title`, `notFound.message` and `notFound.back`, an inline 404 SVG with `role="img"` and `aria-label="404"` in `text-error-500`, and a danger `DecafButton` that navigates to `homeRoute`; the footer `© <currentYear> - <appName>` SHALL render only when `appName` is set; the stories Default, WithAppName, DarkMode and ThemeOverride SHALL exist and the component SHALL render under `StrictMode` and on the server without `window` with no `forwardRef`.

### S6: Menu, menu list and builder (P1)

The route-driven menu builds, filters, collapses, navigates and renders its tree with the reference accessibility.

**Acceptance Criteria**

26. The `src/lib/components/menu/menu.builder.ts` SHALL export `builMenu(routes)` and `filterRoutes(routes, filter)`: an item label SHALL be `menu.label` or the route path; routes without `menu` SHALL promote their menu children to the parent level; URLs SHALL be the absolute join of non-empty ancestor segments; the paths `**`, redirects, segments starting with `:` and segments equal to a CRUD operation key SHALL be excluded; a menu route with menu children SHALL default to `separator: true` unless `menu.separator: false`; no-menu children SHALL be omitted; `icon`, `color`, `activeWhen` and `footer` SHALL be copied; duplicate URLs SHALL keep the first declared item while separators without a URL SHALL all survive; `filterRoutes` SHALL drop a denied route and its subtree without mutating the input and SHALL await an async filter.
27. The `src/lib/components/menu/` folder SHALL contain `DecafMenu.tsx`, `DecafMenuList.tsx`, `menu.builder.ts`, `theme.ts`, `menu.css`, `README.md` and `DecafMenu.stories.tsx`; `theme.ts` SHALL export `IMenuTheme` and `menuTheme` (30 slots: `panel`, `header`, `headerBrand`, `collapseButton`, `collapseLabel`, `nav`, `top`, `footer`, `list`, `itemsInset`, `separatorSection`, `separatorCollapsedMarker`, `separatorButton`, `separatorLabel`, `separatorHeading`, `dropdownSection`, `dropdownButton`, `dropdownLabel`, `leafLabel`, `leafLink`, `nestedList`, `railItem`, `childGroup`, `itemIcon`, `railIcon`, `topIcon`, `chevron`, `separatorChevron`, `iconState`, `chevronState`) plus `MENU_FALLBACK_ICON = 'ti-file'` with only `import type` lines and the `ab55080e` separator sizing; `DecafMenu` SHALL be registered as `ngx-decaf-menu` and `DecafMenuList` as `ngx-decaf-menu-list` (internal, not exported from the components barrel), accept door 8 props and `onNavigate`, expose the stories Default, Collapsed, WithFilter, ActiveRoute, Fixed, Empty, WithFooterItems, WithProjectedFooter, NarrowViewport, DarkMode, MenuMain and MenuTop, and render under `StrictMode` and on the server without `window` with no `forwardRef`.
28. WHEN explicit `items` are supplied THEN they SHALL bypass the build pipeline; otherwise the menu SHALL filter its `routes` source with `filterHandler ?? pass-through`, then build with `buildHandler ?? builMenu`; a sequence guard SHALL drop a stale asynchronous build; a failed build or filter SHALL keep the previous items and log one error; changing handlers after initialization SHALL refresh while `items` is unset; `refreshHandler` SHALL receive a `refresh` callback whose teardown runs on unmount; the menu SHALL register in `RgxMenuService` under its instance id and unregister on unmount; `toggleCollapse` SHALL run collapsed rail → expanded unpinned → pinned → collapsed and persist through `persistMenuState` only on explicit toggle; `toggleExpanded` SHALL expand a collapsed rail or collapse an expanded unpinned rail releasing the pin and never pins; `fixedOnly` on a matching breakpoint SHALL keep the menu pinned open and hide the collapse button; `matchMedia('(min-width: <breakpoint>px)')` SHALL start at 1200 and reset `collapsed` and `fixed` false below the breakpoint; every `collapsed` change SHALL emit one `SidebarToggle` window event with `detail.collapsed`.
29. WHEN the menu renders THEN it SHALL render a `<nav>` with `aria-label` `component.menu.main_navigation`, leaves as anchors to the item URL with `aria-current="page"` when active, separator buttons/headings with `aria-expanded` and `aria-controls` where applicable, independent dropdowns, the active leaf resolved by exact URL match (query/hash stripped) then `activeWhen` first-segment prefix, ancestors expanded, depth-0 groups in the collapsed rail as a dots marker with the translated label in `title`, the fallback icon `ti-file` only in the collapsed rail, keyboard ArrowDown/ArrowUp/Home/End across visible items, ArrowRight opening and focusing the first child, ArrowLeft and Escape closing and focusing the parent toggle, footer items split from main items with nested footer items lifted and empty groups dropped, projected footer content replacing fallback items with conditional absence falling back, no footer area when empty, and a `theme` override replacing every slot.

### S7: Header, imenu and shell (P1)

The shell hosts the Ionic split pane, the route-driven menu, the header and the outlet with the reference contracts.

**Acceptance Criteria**

30. The `src/lib/components/structure/header/` folder SHALL contain `DecafHeader.tsx`, `theme.ts`, `header.css`, `README.md` and `DecafHeader.stories.tsx`; `theme.ts` SHALL export `IHeaderTheme` and `headerTheme` (6 slots) with only `import type` lines; the component SHALL be registered as `ngx-decaf-header`, accept door 9 props with defaults `showMenuButton: true`, `showBackButton: false`, `showThemeButton: true`, `showLangButton: 'icon'`, `showSearch: true` and `searchBreakpoint: 'xl'`, expose the stories Default, BackButton, WithSearch, Bare, Slots, DarkMode and ThemeOverride, and render under `StrictMode` and on the server without `window` with no `forwardRef`; it SHALL import no Ionic component; the DOM order SHALL be menu toggle, back button, `start`, title `<h1>`, `end`, controls (searchbar with `showShortcutBadge`, theme toggle, language toggle); the menu toggle SHALL call `RgxMenuService.toggle(menuId)` and carry `aria-label` `menu.collapse`; the back button SHALL carry `aria-label` `component.crud_form.back` and SHALL invoke a function link, navigate a string link, or restore the previous history entry when unset; the search wrapper SHALL carry `dcf-header-search`, the breakpoint visibility class (`block`, `hidden lg:block` or `hidden xl:block`) and `w-full xl:w-[430px]`.
31. The `src/lib/components/imenu/` folder SHALL contain `DecafIMenu.tsx`, `theme.ts`, `imenu.css`, `README.md` and `DecafIMenu.stories.tsx`; `theme.ts` SHALL export `IMENU_HOVER_OPEN_DELAY = 200`, `IMENU_HOVER_CLOSE_DELAY = 1000`, `CollapseButtonPosition` and `MenuBorders` with only `import type` lines; the component SHALL be registered as `ngx-decaf-imenu`, expose the 20 reference stories, and render an `IonMenu` bound to `contentId` (required), `menuId`, `type` (`'overlay'`), `side` (`'start'`), `swipeGesture` (true) and `disabled` (false) with classes `dcf-imenu`, `dcf-imenu-glass` (when `glassEffect`), `dcf-collapsed`, `dcf-fixed` and `dcf-imenu-no-hover` (when `hoverable` is false); it SHALL accept `autoCloseOnNavigate` (true), `collapseButtonPosition` (`'inline'`), `hoverable` (true), `borders` (`'all'`) and `glassEffect` (false); `borders: 'all'` with an inline collapse button SHALL resolve to the bottom border only and an explicit `top` SHALL be respected.
32. WHEN the imenu breakpoint does not match THEN the menu SHALL behave as a drawer: the header toggle SHALL call Ionic's menu controller toggle, a leaf click and a completed navigation SHALL close the drawer through the menu controller only when `autoCloseOnNavigate` is true, and the desktop pane rules SHALL NOT apply; at or above the breakpoint the pane SHALL open in place and a leaf click SHALL emit without closing; hovering the unpinned collapsed rail SHALL expand it after 200 ms, leaving to another element SHALL collapse it after 1000 ms while leaving the window keeps it open, focus-in SHALL expand immediately and focus-out SHALL collapse unless a `:focus-visible` element inside or the pointer holds the panel; `hoverable: false` SHALL offer only open (pinned) and closed (rail) states, start open unless a saved choice says closed, and restore the saved choice after a reload.
33. The `ShellModel.ts` module SHALL export the `ShellMenu`, `ShellHeader`, `ShellLogo` and `ShellModel` model classes with the door 7 defaults, `@prop()` fields and `ModelArg` constructors; `ShellModel` SHALL carry `@uimodel('ngx-decaf-shell')`, `id` default `'main'` and `inset` default `false`; a `ShellModel` record SHALL round-trip `inset` through its constructor arguments and rebuild with `inset: false` for a record saved without the option.
34. The `src/lib/components/structure/shell/` folder SHALL contain `DecafShell.tsx`, `ShellModel.ts`, `theme.ts`, `shell.css`, `README.md` and `DecafShell.stories.tsx`; `theme.ts` SHALL export `IShellTheme`, `shellTheme` (4 slots) and `SHELL_CONTENT_ID = 'dcf-shell-main'` with only `import type` lines; the component SHALL be registered as `ngx-decaf-shell`, accept door 7 props, expose the 12 reference stories, and render `IonSplitPane` with `contentId`, `when` and the collapse/fixed/inset classes; the imenu SHALL render only while `RgxMenuService.visible()` is true and the header only while `headerVisible()` is true; the header back button SHALL show when an operation is active and the menu button SHALL show when no operation is active or the operation is `read` without a model id; logo values SHALL reach the imenu header with `collapsed`; the content column SHALL carry `shell`, `shellFull` when the menu is hidden and `className`; the default `IonRouterOutlet`, `main`, `menuTop`, `menuMain` and `footer` content places SHALL render as door 7; `ShellModel.menu.filterHandler` SHALL win over `menuHandlers.filter`; a model instance SHALL win, a string SHALL set `modelName`, a non-empty `modelId` SHALL read the repository through `useRgxModel` pinned to `read` and replace the record, unresolved sources SHALL keep the defaults and async writes SHALL stop after unmount; `ShellModel.inset: true` SHALL add `dcf-shell-inset` and the inset sheet SHALL keep menu text at a contrast ratio of at least 4.5:1 against the frame colour in both palettes.

### S8: integration, contracts and row gates (P1)

The nine tags register, the contracts close (including the R15 route-handlers obligation) and every row gate passes.

**Acceptance Criteria**

35. WHEN `registerDefaultComponents()` runs THEN `ngx-decaf-page`, `ngx-decaf-header`, `ngx-decaf-shell`, `ngx-decaf-menu`, `ngx-decaf-menu-list`, `ngx-decaf-imenu`, `ngx-decaf-lang-toggle-button`, `ngx-decaf-theme-toggle-button` and `ngx-decaf-not-found` SHALL resolve to the `Decaf*` components; `src/lib/components/index.ts`, `src/lib/engine/index.ts`, `src/lib/hooks/index.ts` and `src/lib/public-apis.ts` SHALL export the components, themes, `ShellModel` and its nested models, `toReactRoutes`, `renderReactRoutes`, `absolutePath`, the route decorators and readers, `RgxGuard` and `useRgxPage`; `tests/unit/surface.spec.ts` SHALL list the new names; `tests/unit/rendering.spec.tsx` SHALL list the nine tags.
36. The `tests/unit/components/shell-contract.spec.tsx` SHALL prove the R15 surface and tags, each component folder with README/story/spec, `StrictMode` and server rendering without `window`, no `forwardRef`, and type-only theme modules; `tests/unit/components/shell-theme-parity.spec.ts` SHALL deep-equal `pageTheme`, `headerTheme`, `shellTheme`, `menuTheme`, `langToggleTheme`, `themeToggleTheme` and `notFoundTheme` to for-angular `ab55080e`.
37. The six contract specs SHALL close their reference cases: `crud-route.spec.tsx` (4 cases), `page-component-selection.spec.tsx` (3), `route-data-precedence.spec.tsx` (10), `route-handlers.spec.tsx` (9), `views-route.spec.tsx` (12) and `route-access-doc.spec.tsx` (2); `tests/unit/engine/contract/model-support.spec.tsx` SHALL add the route-expansion case proving `toReactRoutes` expands a list-only model to CRUD routes and keeps a fixed-operation model and a form-only model single.
38. The R15 `route-handlers` obligation recorded by R14 SHALL close in `tests/unit/engine/contract/route-handlers.spec.tsx` with three generated-route list cases: a generated model route passes model `@uihandlers` list handlers to the rendered list node; route `handlers` override matching model `@uihandlers` keys on that list node; an explicit list view `tag` on a generated route receives no model handlers.
39. WHEN the row is delivered THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`, `npm run build-storybook` and `npm run build:demo` SHALL each exit 0; the five POLICY S2 specs SHALL stay green; the Storybook visual check SHALL open the new stories in light and dark at 375 px and 1280 px and its result SHALL be recorded in `REPORT.md` with no committed screenshots; the R13/R14 working-tree changes SHALL be preserved and W3 shared files SHALL land in the last commit of the row.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rebuilding the demo on the new shell, routes and menu | R33 owns the demo rebuild; R15 adds no demo caller and leaves `demo/` routes on `BrowserRouter` |
| Removing the seven legacy `Rgx*Directive` classes (including `RgxPageDirective`, `RgxModelPageDirective`) and `DynamicModule` | R16 (`lib-close`) owns them |
| `provideDecafMenu`, `provideDecafRoutes` and DI-token equivalents | React has no DI; the row uses explicit `routes`, `menuHandlers` and `footer` props (Fork C) and `RgxServicesProvider` is R02's file |
| `DcfGuard` injection resolution, `@uipage` `matcher` emission and the Angular `providers` page input | React has no `inject()`, React Router has no `matcher` Route field and React components need no injector (Fork D) |
| `visibleWhen` access rules and the route-access skill guidance for React | `visible-when` is R08's component; the route-access skill stays a for-angular reference and the React README contract is documented in door 2 |
| `src/diagrams/**`, `src/agent/**`, the other `src/<entry>/` folders | Out of the program (AD-010, W8) or other rows |
| Adding or upgrading dependencies | None needed: `@ionic/react` 9.1.2, `@ionic/react-router` 9.1.2, `react-router` 7.18.6 and `react-router-dom` 7.18.6 are installed peers (R05) |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` | The task allows only this row's spec folder; the reference delta is recorded in `evidence/reference-delta.md` and no inventory entry changes (no new for-angular source) |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Route output and Ionic wiring | `toReactRoutes` returns `IRgxRouteObject[]` with a Decaf `data` map, `element` and `guards`; `renderReactRoutes` returns `<Route>` elements for `IonRouterOutlet`/`<Routes>` | `IonRouterOutlet` 9.1 consumes `<Route>` elements and declarative `BrowserRouter` has no `withComponentInputBinding` (`evidence/PLAN.md`, Fork A) | n - flagged for review |
| Guard runtime shape | `RgxGuard` class or plain functions receive `IRgxGuardContext`; a route guard boundary evaluates the four slots, instantiating class guards with `new Guard()` | React has no `inject()`; the boundary keeps the four reference slots on declarative React Router (Fork B) | n - flagged for review |
| Wrapper boundary for `canMatch` and `canDeactivate` | `canMatch` false renders nothing and `canDeactivate` restores the previous location on a denied location change | Declarative React Router has no route matcher hook or navigation blocker; the reference slots stay functional | n - flagged for review |
| Routes and menu configuration channel | Explicit `routes`, `menuHandlers` and `footer` props with `ShellModel.menu.filterHandler` precedence | Declarative React Router exposes no router config; `RgxServicesProvider` is outside R15 ownership (Fork C) | n - flagged for review |
| Projection adaptation | `header`, `top`, `main`, `footer` (`ReactNode`) replace `menuHeader`/`menuTop`/`menuMain`/`menuFooter`; `start`/`end` replace the header `slot` attributes | POLICY E11: one named `ReactNode` prop per projected region | y - POLICY E11 |
| Page composition | `useRgxPage` carries page rules; `DecafPage` renders the reference markup with `IonContent`, `DecafContainer`, `DecafCard`, `DecafCardTitle`, `DecafRenderer`; `providers` input omitted | The roadmap names `useRgxPage`; the reference splits the headless directive from the component (Fork D) | n - flagged for review |
| Menu list implementation | Composition through a shared menu hook/controller module under `menu/` instead of Angular inheritance | React function components cannot inherit; `menu-list` stays internal | y - PATTERN R14 (`useTable`) |
| Ionic elements | `IonContent` (page), `IonMenu` (imenu), `IonSplitPane` and `IonRouterOutlet` (shell) from `@ionic/react`/`@ionic/react-router`; no Ionic in header, menu, toggles or not-found | POLICY I3 and C12 (AD-014); the reference uses the same set | y - POLICY I3 |
| Style sheets | Structural reference SCSS flattened into per-component `.css` sheets imported by the stories; colours stay Tailwind utilities with `dark:` | R14 pattern for component sizing sheets; C4 keeps Tailwind utilities and palette tokens | y - R14 pattern |
| Storage and services | Language persists `DCF_LANG_STORAGE_KEY` through `RgxStorage`; title/tab title through `RgxMenuService.setPageTitle`; theme through `RgxMediaService.toggleDarkMode`; navigation through React Router with the `RgxRouterService` fallback for imperative calls | The R02 services are the React analogs already supplied through `RgxServicesProvider` | y - R02 |
| Reference commit | Reference for this row is `ab55080e`; only `menu`/`imenu` READMEs, `menu/theme.ts` and `menu.component.spec.ts` changed on the R15 paths from `b618a724` | Branch moved; planner compared the R15 paths (`evidence/reference-delta.md`) | y - evidence |
| Test runner and spec location | Jest + React Testing Library at `tests/unit/components/<name>.spec.tsx` and `tests/unit/engine/contract/<name>.spec.tsx` with `MemoryRouter`/`Routes`; `vitest` is reference only | AGENTS.md collects only `tests/`; the program keeps Jest | y - POLICY/AGENTS.md |
| Inventory file | `inventory.md` stays unedited by R15 | Task allows only this row's spec folder; the delta has no inventory impact (`evidence/reference-delta.md`) | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules, the task authorization and the assumptions above.

## Differences from the source

- `toReactRoutes` returns probe-able `IRgxRouteObject[]` and `renderReactRoutes` emits `<Route>` elements; the `''`
  CRUD child maps to `index: true`, `redirectTo` maps to a `<Navigate replace>` element and a lazy model loader keeps
  `resolve.modelName` for the guard boundary/page resolution instead of an Angular router resolver.
- Guards run in a route guard boundary around the page element (`canActivate`/`canActivateChild`/`canMatch` before
  render, `canDeactivate` on location change) and receive `IRgxGuardContext`; class guards are instantiated with
  `new Guard()` instead of `inject(Class)`.
- The menu reads its routes from an explicit `routes` prop and its handlers from explicit props or `ShellModel.menu.
  filterHandler`; `DecafShell` takes `menuHandlers` and `footer` props instead of `provideDecafMenu`/`DECAF_MENU_CONFIG`.
- Projected regions are named `ReactNode` props (`header`/`top`/`main`/`footer`, header `start`/`end`) instead of
  Angular content projection attributes.
- `DecafPage` drops the Angular `providers` input/`injectProviders`; `@uipage` `matcher` is not emitted because React
  Router has no `matcher` Route field.
- `DecafMenuList` and `DecafIMenu` are function components composing a shared menu hook/controller instead of class
  inheritance; every component is a function component with no `forwardRef` (POLICY C9).
- `ActionRoles` is not duplicated in `uidecorators/constants.ts`: the existing `src/lib/engine/constants.ts` constant is
  reused.
- The routing peers (`@ionic/react`, `@ionic/react-router`, `react-router`, `react-router-dom`) are already required
  peers from R05; no new dependency is added.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, I1-I7, S1-S2, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-001, AD-002, AD-004, AD-005, AD-006, AD-009, AD-013, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R15 (`routes-page-shell`) deliverables, contracts
  `crud-route`, `page-component-selection`, `route-data-precedence`, `route-handlers`, `views-route`,
  `route-access-doc`, the `model-support` route case and the R15 route-handlers obligation
- R14 [plan.md](../lists-and-tables/plan.md) - `R15 route-handlers` obligation (generated-route list cases)
- for-angular `ab55080e` (read-only): `src/lib/engine/routes.ts`, `src/lib/engine/uidecorators/**`,
  `src/lib/guards/**`, `src/lib/directives/page/page.directive.ts`, `src/lib/components/{page,structure,menu,imenu,utils}/**`,
  `src/lib/engine/contract/{crud-route,page-component-selection,route-data-precedence,route-handlers,views-route,route-access-doc}-contract.spec.ts`,
  `src/lib/shared/{providers,constants,interfaces,types}.ts`, `src/lib/services/menu/menu.service.ts`
- for-angular skills `decaf-angular-route-access`, `decaf-angular-pages`, `decaf-angular-providers` (reference)
- installed packages: `node_modules/@ionic/react-router/dist/types/**`, `node_modules/@ionic/react/dist/types/**`
- `workdocs/ai/specs/features/routes-page-shell/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every skill that suits the
row, collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for the nine components and their folders.
- `spec-lean` - plan, checks, proofs and slice discipline of this row.
- `typescript` - typed decorators, route objects, hooks, themes, ShellModel and barrels.
- `context7-mcp` - current React 19 (`useId`, `StrictMode`, SSR), React Router 7 (`Route`, `Navigate`, `useLocation`,
  `useNavigate`), `@ionic/react-router` 9.1 (`IonReactRouter`, `IonRouterOutlet`, `IonMenu`) and `@ionic/react`
  (`IonSplitPane`, `IonContent`) facts before writing them.
- for-angular `decaf-angular-renderer` - engine contract, route/decorator metadata, `modelSupport` (reference; Angular
  syntax does not apply).
- for-angular `decaf-angular-component` - component folder layout, `theme.ts` contract, README and naming rules (reference).
- for-angular `decaf-angular-styling` - tokens, dark variant, `--dcf-control-height` sizing and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-angular-route-access` - guard decorators, inheritance modes, `blockOperations` and docs contract (reference).
- for-angular `decaf-angular-pages` - route declarations, page types, views and handlers (reference).
- for-angular `decaf-angular-providers` - provider and menu configuration contract (reference; mapped to props).
- for-angular `decaf-code-smells` - smells to keep out of the new components and hooks.
- `frontend-design` - craft and critique pass; the analog and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for menu disclosure/keyboard, header controls, shell landmarks, toggles
  and the 404 page.
- `security-check` - HTML/URL sink review of the 404 SVG, header links, menu items and page titles (S1/S2).
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 9
- Justification: nine new React components (page, header, shell, menu, menu list, imenu, language toggle, theme toggle,
  not found) with themes, CSS sheets, READMEs, stories and specs; route decorators, readers, `toReactRoutes`, a guard
  class and a route guard boundary; a headless page hook and `ShellModel`; six ported for-angular contracts plus one
  `model-support` route case and four row contract/parity specs; registration, barrels and guard updates; 12 one-way
  doors and 39 criteria, with no data migration and no new dependency.

## Regression test

required: the existing `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/layout-contract.spec.tsx`,
`tests/unit/engine/contract/ui-decorators.spec.tsx`, `tests/unit/engine/contract/engine-selection.spec.tsx`,
`tests/unit/engine/contract/model-support.spec.tsx` (existing cases), `tests/unit/engine/contract/list-model-handlers.spec.tsx`,
`tests/unit/hooks/useRgxModel.spec.tsx`, `tests/unit/hooks/useRgxRenderable.spec.tsx`, `tests/unit/hooks/useRgxBase.spec.tsx`
and `tests/unit/services/**` guard the engine statics, the model metadata readers, the renderer and handler boundary,
the services (menu/media/translate/router), the component pattern and the public surface; the new
`tests/unit/engine/routes.spec.tsx`, `tests/unit/engine/contract/ui-route-decorators.spec.tsx`,
`tests/unit/guards/RgxGuard.spec.tsx`, `tests/unit/hooks/useRgxPage.spec.tsx`,
`tests/unit/components/{page,header,shell,menu,menu-builder,imenu,lang-toggle,theme-toggle,not-found}.spec.tsx`,
`shell-contract.spec.tsx`, `shell-theme-parity.spec.ts` and the six contract specs guard the new decorators, transform,
guard, page, components, contracts and the R15 route-handlers obligation; `npm run build:prod && npm run test:lib`,
`npm run build-storybook` and `npm run build:demo` guard the emitted package surface, the stories and the demo.
`checks.md` C34 is the added check whose proofs include those guard specs and gates.
