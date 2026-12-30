# Shape proposals - R15 routes-page-shell

Three lenses for each shape fork, written before judging. Lens P1 = smallest port of the reference; P2 = the boundary
fit for React Router 7 + Ionic React Router 9.1 in declarative mode; P3 = the most idiomatic React rewrite.

## Fork A - what `toReactRoutes` returns and how it reaches `IonRouterOutlet`

- **P1 (reference parity):** return Angular-like route objects with `data` and `loadComponent`, and a thin `useRoutes`
  wrapper. Rejected: `IonRouterOutlet` consumes `<Route>` elements (`extractRouteChildren`), not a data-router graph;
  `useRoutes` inside the outlet breaks Ionic's view stack, and `loadComponent` has no meaning in React Router.
- **P2 (chosen, boundary fit):** `toReactRoutes(source, options)` returns pure `IRgxRouteObject[]` keeping the
  reference `data` map, access keys, `menu` and a `guards` record, with an `element` per routable route (generated
  page element receiving the data map as props; `React.lazy` for `loadComponent` and for the default page so the
  page stays out of the engine's static import graph). A second export `renderReactRoutes(routes)` turns the objects
  into `<Route>` elements (`path`, `index`, `element`, children) consumed by `IonRouterOutlet` or `<Routes>`.
  Contract specs inspect the plain objects (route data precedence) and drive navigation through
  `MemoryRouter`/`Routes`/`IonReactMemoryRouter`. Keeps one transform, no duplicate rendering path.
- **P3 (idiomatic React):** return JSX `<Route>` elements directly from `toReactRoutes` and drop the plain objects.
  Rejected: route-data precedence contract needs inspectable route data (`route.data.views`, `handlers`, `modelName`),
  and the menu builder reads route objects; element props alone hide the data map.

## Fork B - guard runtime and `RgxGuard` shape

- **P1 (Angular port):** class guards resolved through an injector-like registry, `canActivate` etc. running in a
  data-router `loader`. Rejected: Ionic uses declarative `BrowserRouter`; route `loader`s do not run there, and React
  has no `inject()`; a fake DI registry adds machinery with one consumer.
- **P2 (chosen, boundary fit):** `RgxGuard` is an optional base class with the four slot methods receiving one
  `IRgxGuardContext` (`route`, `params`, `url`, `data`, `services`) and returning `boolean | Promise<boolean> |
  string` (string = redirect path). `toReactRoutes` keeps guard resolution at build time (metadata, inheritance,
  `blockOperations`; class guards detected by a slot method on the prototype and instantiated with `new Guard()`;
  plain functions pass through by reference). A generated route element wraps the page in a guard boundary that
  evaluates `canActivate` + ancestor `canActivateChild` + `canMatch` before rendering, renders `<Navigate replace>`
  on a string result or nothing on `false`, and evaluates `canDeactivate` on location change away, restoring the
  previous location when denied. Guards run before model loader resolution. Same metadata keys and decorator
  contract as the reference, so `@uiguard` config and inheritance rules stay identical.
- **P3 (hooks only):** accept only functional guards with React Router shaped args. Rejected: the reference contract
  and `decaf-angular-route-access` source require class guards (`DcfGuard` subclasses) and the four slot names;
  `@uicanactivate(AppGuard)` must keep working.

## Fork C - where the menu and shell read routes and menu handlers

- **P1 (router config):** read the Angular `Router.config` analog from React Router. Rejected: declarative React
  Router exposes no router-wide config; reading `UNSAFE_RouteContext` internals would be fragile.
- **P2 (chosen, boundary fit):** explicit `routes?: IRgxRouteObject[]` prop on `DecafMenu`/`DecafIMenu`/`DecafShell`
  (plus existing `items` for explicit menus), and explicit `menuHandlers?: { build?, filter?, refresh? }` + `footer?`
  props on `DecafShell` instead of the Angular `provideDecafMenu`/`DECAF_MENU_CONFIG` DI token. `ShellModel.menu.
  filterHandler` keeps precedence over `menuHandlers.filter`. The app computes `const routes = toReactRoutes(AppRoutes)`
  once and passes it to the shell/menu and to the outlet. No global mutable route store, SSR safe.
- **P3 (React context):** a new `RgxRoutesProvider` context that publishes routes and menu config from
  `RgxServicesProvider`. Rejected: `RgxServicesProvider` is R02's file (not W3, outside R15 ownership); a new context
  with one consumer adds files and indirection overprops.

## Fork D - `DecafPage` / custom page composition

- **P1 (component only):** implement everything inside `DecafPage`. Rejected: the reference splits `DcfPageDirective`
  (headless) from `DcfPageComponent`; consumers and stores need the headless logic, and `useRgxPage` is the roadmap
  target name.
- **P2 (chosen):** `useRgxPage` carries the page rules (view selection, operation resolution, loader resolution with
  cache and stale guard, title and tab title, navigation helpers, resolveState) and `DecafPage` renders the reference
  markup (`IonContent`, `DecafContainer`, `DecafCard`, `DecafCardTitle`, `DecafRenderer`). Angular-only pieces
  (`providers` input / `injectProviders`, `AfterContentChecked`-style hooks) are dropped.
- **P3 (router-owned page):** render views directly from route elements without `DecafPage`. Rejected: the default
  page is a public component (`ngx-decaf-page`), the reference route transform points routes at it lazily, and
  `page-component-selection`/`crud-route` contracts prove the page + renderer path.

## Judgement

Chosen lens: **P2 (at the boundary)** for all four forks.

DECISION FLAGGED FOR REVIEW: `toReactRoutes` returns `IRgxRouteObject[]` plus `renderReactRoutes(routes)` returning
`<Route>` elements vs `toReactRoutes` returning JSX elements directly - plain objects keep route data, menu building
and contract assertions inspectable while the element helper fits `IonRouterOutlet`.

DECISION FLAGGED FOR REVIEW: `RgxGuard` guard class instantiated with `new Guard()` and given an `IRgxGuardContext`
(including `services`) vs an injection registry - React has no `inject()`; the context carries what services the
guard needs.

DECISION FLAGGED FOR REVIEW: explicit `routes`, `menuHandlers` and `footer` props on the shell/menu vs a
`provideDecafMenu`/router-config analog - declarative React Router exposes no router config and `RgxServicesProvider` is
outside R15 ownership; no global mutable store.

DECISION FLAGGED FOR REVIEW: `canDeactivate` evaluated by a route guard boundary on location change (restoring the
previous location when denied) vs omitted - declarative React Router has no blocker; the boundary keeps all four
reference guard slots functional.

DECISION FLAGGED FOR REVIEW: React `DecafPage` drops the Angular `providers` input/`injectProviders` and the
`@uipage` `matcher` route key is not emitted - React components need no Angular injector, and React Router has no
`matcher` Route field.
