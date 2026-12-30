# Planner trace - R15 routes-page-shell

## Classification and route

- Route: **spec** (`plan.md` + `checks.md`) because the task is a feature row of the program roadmap touching more
  than 10 files (route decorators and readers, route transformation, guard, page hook and nine component folders with
  theme/README/story/spec, six contract ports, registration/barrels/guards). No data migration and no completed spec
  exists for R15.
- Playbook: **feature** (new/changed behaviour built from a named data shape, proven on the real surface).
- R13 (`crud`) and R14 (`lists-and-tables`) are approved in the working tree but uncommitted; their files are
  preserved and not touched by this planning run. R15 consumes `DecafRenderer`, `DecafList`, `DecafCrudForm`,
  `DecafCrudField`, `DecafFieldset`, `DecafTable`, `DecafSearchbar`, `DecafButton`, `DecafIcon`, `DecafDropdown`,
  `DecafDropdownItem`, `DecafContainer`, `DecafCard`, `DecafCardTitle` and `DecafLogo`.

## Trace: what exists today

- Engine: `src/lib/engine/RgxRenderingEngine.tsx` has the R01 statics `modelSupport` (`:118`),
  `getDecoratedOperation` (`:88`), `modelNameOf` (`:105`), `resolveOperation` (`:138`) and `resolveModelComponent`
  (`:218`); `isModelLoader` at `src/lib/engine/decorators.ts:38`; model metadata readers at
  `src/lib/engine/decoration-readers.ts` (`uiModelOf`, `uiListModelOf`, `uiPropertiesOf`, `uiDecorationOf`).
- No `src/lib/engine/uidecorators/` folder exists: no route decorators (`@uiroutes`, `@uipage`, `@uiguard`,
  `@uicanactivate`, `@uicanactivatechild`, `@uicanmatch`, `@uicandeactivate`), no route readers, no
  `src/lib/engine/routes.ts`, no `src/lib/guards/`, no `toAngularRoutes`/`toReactRoutes`, no route contract specs
  (`tests/unit/engine/contract/` has 19 files, none of them route contracts).
- Old engine pieces that stay until R16: `src/lib/engine/RgxPageDirective.ts` (only pagination metadata
  `page`/`pages`/`activePage`) and `src/lib/engine/RgxModelPageDirective.ts` - not route decorators, not referenced by
  R15.
- Components: no `src/lib/components/page/`, `structure/`, `menu/`, `imenu/`; `src/lib/components/utils/` holds only
  the R06 `logo/` folder (owned by R06 - R15 adds sibling folders `lang-toggle/`, `theme-toggle/`, `not-found/`).
  `src/lib/components/register-defaults.ts` registers the R06-R14 tags, none of the nine R15 tags; no `DecafPage`,
  `DecafHeader`, `DecafShell`, `DecafMenu`, `DecafMenuList`, `DecafIMenu`, `DecafLangToggleButton`,
  `DecafThemeToggleButton` or `DecafNotFound` symbol exists.
- Services and hooks available: `RgxServicesProvider`/`useRgxBase` (`src/lib/services/RgxContext.tsx`,
  `src/lib/hooks/useRgxBase.ts:74`), `RgxMenuService` (`setPageTitle`, `persistMenuState`, `applyChosenMenuState`,
  `setRouteSnapshot`, `register`, `unregister`, `toggle`), `RgxMediaService` (`toggleDarkMode`), `RgxTranslateService`
  (`use`), `RgxRouterService` (`navigate`, `backToLastPage`), `RgxStorage`, `useRgxModel`, `useRgxRenderable`,
  `windowEventEmitter` (`src/lib/utils/helpers.ts:114`), `mergeTheme`, `DCF_LANG_STORAGE_KEY`.
- Router peers installed (R05): `@ionic/react` 9.1.2, `@ionic/react-router` 9.1.2, `react-router` 7.18.6,
  `react-router-dom` 7.18.6. No `react-router` import exists in `src/lib` yet; the demo uses `BrowserRouter` from
  `react-router-dom`.
- `IonReactRouter` 9.1 wraps `BrowserRouter` from `react-router-dom`; `IonRouterOutlet` extracts `<Route>`/`<IonRoute>`
  element children (including a `<Routes>` wrapper) from its children - it consumes React Router `<Route>` elements,
  not a data-router object graph.
- i18n catalogs already carry every R15 key (`component.menu.main_navigation`, `component.lang_toggle.*`,
  `component.theme_toggle.*`, `component.crud_form.back`, `menu.collapse`, `menu.expand`, `menu.fixed`, `notFound.*`).
- Legacy callers/guards: none reference a removed symbol (R15 removes nothing). W3 shared files
  (`src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`, `src/lib/public-apis.ts`,
  `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`) and the engine barrel `src/lib/engine/index.ts`
  (R01-owned but not in W3) are updated in the last commit of the row.

## Data shape named first

- Route config (`IDcfUiRouteConfig`): `path`, `model` (name, constructor or `ModelLoader`), `page` (page inputs,
  `page.model` → `modelName`), `operation`, `modelId`, `handlers`, `showMenu`, `showHeader`, `menu`, `views`
  (`{ list?, crud? }` with `tag`, `model`, `props`), `list`/`crud` shorthands, `children`, `loadComponent`,
  `component`, `redirectTo`, `isCrud`, access keys (`blockOperations`, `requires`, `roles`, `namespaces`),
  `title`, `data`.
- Generated route object (`IRgxRouteObject`): React Router `RouteObject` superset with `path`, `index`, `children`,
  `element`, `menu` and the Decaf `data` map (`views`, `handlers`, `showMenu`, `showHeader`, `title`, `operation`,
  `modelId`, `modelName`, `route`, `blockOperations`, page inputs), top-level access keys, and a `guards` record of
  the four slot callbacks; lazy model loader routes carry a `modelName` resolver.
- `views` envelope: `{ list?: { tag?, model?, props? }, crud?: { tag?, model?, props? } }`; view `model` accepts
  registered name, class, instance or loader.
- Page globals: list `{ model, operations (without blocked), type: 'infinite', createButton: true, route,
  ...view.props }`; crud `{ operation, operations (without blocked), modelId, allowClear: false, ...view.props }`.
- `ShellModel`: `{ id, inset, menu: ShellMenu, header: ShellHeader, logo: ShellLogo }` with the reference defaults.
- Menu items (`IDcfMenuItem`): `{ label, url?, separator?, children?, icon?, color?, activeWhen?, footer?, expanded? }`.

## R14/R15 route-handler dependency (obligation)

R14 ported the four `list-model-handlers` cases at the `DecafRenderer` `handlers` boundary and recorded the
obligation: **R15's `route-handlers` contract must add the generated-route list case (model `@uihandlers` list,
route handlers override, explicit list tag) before R15 closes.** R15 fulfills it explicitly:

- `checks.md` C32 and AC37 / door 12 require three generated-route list cases in
  `tests/unit/engine/contract/route-handlers.spec.tsx`: a generated model route passes model `@uihandlers` list
  handlers to the list node; route `handlers` override matching model handler keys on that list node; an explicit
  list view `tag` on a generated route receives no model handlers.
- `plan.md` AC37 names the obligation verbatim and the contract check cites it; `REPORT.md` repeats it.

## Router adaptation facts (read from the installed packages)

- `IonReactRouter` (9.1.2) renders `BrowserRouter`; `IonRouterOutlet` walks its children for `Route`/`IonRoute`
  elements (`getRoutesChildren`/`extractRouteChildren` in `node_modules/@ionic/react-router/dist/index.js`).
  Declarative mode has no route `loader`/`data` binding and no router-wide config object.
- `IonRoute` accepts `{ path?, index?, caseSensitive?, show?, element }`; React Router v7 `Route` accepts `path`,
  `index`, `element`, `children`.
- Consequence: `toReactRoutes` produces plain `IRgxRouteObject[]` (kept testable and parity with the Angular route
  data map), and `renderReactRoutes(routes)` turns them into `<Route>` elements consumed by `IonRouterOutlet` or
  `<Routes>`. Generated page elements receive the data map as props directly (no `withComponentInputBinding`).

## Baseline and reference

- Baseline gates: all green (`evidence/baseline-gates.md`).
- Reference: for-angular `ab55080e`; only `menu`/`imenu` READMEs, `menu/theme.ts` and `menu.component.spec.ts`
  changed on the R15 paths from the roadmap pin `b618a724` (`evidence/reference-delta.md`).
- Base commit `d42839210fd30e6b0f590e90489b445699e421cd`; R13/R14 changes remain uncommitted in the working tree.
