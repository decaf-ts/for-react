# REPORT - R15 routes-page-shell

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for every shape fork (`evidence/PROPOSALS.md`).

- Fork A chose P2: `toReactRoutes` returns pure `IRgxRouteObject[]` keeping the reference `data` map, access keys,
  `menu`, `guards` and an `element` per routable route; `renderReactRoutes(routes)` emits the React Router `<Route>`
  elements consumed by `IonReactOutlet`/`<Routes>`. P1 (Angular-shaped objects + a `useRoutes` wrapper) lost because
  `IonRouterOutlet` 9.1 consumes `<Route>` elements and declarative `BrowserRouter` has no `withComponentInputBinding`;
  P3 (JSX elements directly from `toReactRoutes`) lost because the route-data-precedence contract and the menu builder
  need inspectable route data.
- Fork B chose P2: `RgxGuard` is an optional base class whose four slot methods take one `IRgxGuardContext` and return
  `boolean | Promise<boolean> | string`; `toReactRoutes` keeps guard metadata/inheritance/`blockOperations` at build
  time, class guards are detected by a slot method on the prototype and instantiated with `new Guard()`, and a route
  guard boundary evaluates the slots (redirect string renders `<Navigate replace>`, `false` renders nothing,
  `canDeactivate` restores the previous location). P1 (DI-style guard resolution + data-router loaders) lost because
  Ionic uses declarative `BrowserRouter` (no loaders) and React has no `inject()`; P3 (hooks only) lost because the
  reference contract and `decaf-angular-route-access` require class guards and the four slot names.
- Fork C chose P2: explicit `routes`, `menuHandlers` and `footer` props on `DecafShell`/`DecafMenu`/`DecafIMenu` with
  `ShellModel.menu.filterHandler` winning over `menuHandlers.filter`, plus `items` for explicit menus. P1 (reading a
  router config) lost because declarative React Router exposes none; P3 (a new `RgxRoutesProvider` context) lost
  because `RgxServicesProvider` is R02's file, outside R15 ownership, and a context over one consumer adds indirection.
- Fork D chose P2: `useRgxPage` carries the page rules (views, operation, loader cache/stale guards, titles, navigation,
  `resolveState`) and `DecafPage` renders the reference markup. P1 (component only) lost because consumers need the
  headless hook and the roadmap names `useRgxPage`; P3 (router-owned page) lost because `ngx-decaf-page` is a public
  component the route transform points at.

DECISION FLAGGED FOR REVIEW: `toReactRoutes` returns `IRgxRouteObject[]` plus `renderReactRoutes(routes)` returning
`<Route>` elements vs `toReactRoutes` returning JSX elements directly - plain objects keep route data, menu building
and contract assertions inspectable while the element helper fits `IonRouterOutlet`.

DECISION FLAGGED FOR REVIEW: `RgxGuard` class guards are instantiated with `new Guard()` and receive an
`IRgxGuardContext` (including `services`) vs an injection registry - React has no `inject()`; the context carries the
services a guard needs.

DECISION FLAGGED FOR REVIEW: guard runtime boundary (`canMatch` false renders nothing; `canDeactivate` restores the
previous location on a denied location change) vs omitting those slots - declarative React Router has no route matcher
hook or blocker; the boundary keeps all four reference guard slots functional.

DECISION FLAGGED FOR REVIEW: explicit `routes`, `menuHandlers` and `footer` props on the shell/menu vs a
`provideDecafMenu`/router-config analog - declarative React Router exposes no router config and `RgxServicesProvider`
is outside R15 ownership; no global mutable store.

DECISION FLAGGED FOR REVIEW: React `DecafPage` drops the Angular `providers` input/`injectProviders` and the
`@uipage` `matcher` route key is not emitted - React components need no Angular injector and React Router has no
`matcher` Route field.

DECISION FLAGGED FOR REVIEW: `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` is not edited by
this planning run vs the roadmap sentence that the planner updates the inventory - the task allows only this row's
spec folder; no for-angular source path was added or removed on the R15 paths (`evidence/reference-delta.md`), so the
inventory content stays true.

## Throughput

- **Blocking first steps:** Lane A (route decorators/readers, `toReactRoutes`/`renderReactRoutes`, `RgxGuard` and the
  guard boundary) must land first because the page, shell and contracts consume the route types, metadata readers and
  guard keys; inside Lane A the order is S1 decorators -> S2 routes -> S3 guard. Lane B (S4 `useRgxPage` + `DecafPage`)
  starts after Lane A. Lane C (S5 toggles/not-found, S6 menu/builder, S7 header/imenu/shell) starts after Lane A for
  the route types its menu reads and runs concurrently with Lane B once S5 lands (the header composes the toggles).
- **Independent workstreams:** after Lane A, Lane B (`page/` + `hooks/useRgxPage.ts`) and Lane C
  (`structure/`, `menu/`, `imenu/`, `utils/lang-toggle`, `utils/theme-toggle`, `utils/not-found`) touch disjoint
  folders; Lane C has a single writer for `shell.css`/`menu.css` and no shared file with Lane B. Integration slice S8
  runs once, after all three lanes.
- **Shared mutable state:** W3 shared files (`src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`,
  `src/lib/public-apis.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`) and the engine/hooks
  barrels (`src/lib/engine/index.ts`, `src/lib/hooks/index.ts`) are edited only in S8 on top of the branch tip; the
  six contracts, `model-support.spec.tsx` route case, `shell-contract.spec.tsx` and `shell-theme-parity.spec.ts` land
  in S8.
- **Smallest safe decomposition:** one implementer, eight slices across three lanes plus the serialized integration
  slice; the test counts are fixed in `checks.md` (decorators 4, routes 13, guard 6, page-hook 5, page 8, lang-toggle
  4, theme-toggle 3, not-found 3, menu-builder 5, menu 11, imenu 8, header 8, shell 10, shell-contract 4, parity 1,
  precedence 10, doc 2, crud-route 4, selection 3, views-route 12, handlers 9, model-support +1 case).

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
`checks.md` C33 is the added check whose proofs include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the approved R13 and R14 implementations in
the working tree (preserved, uncommitted); details in `evidence/baseline-gates.md`.

- `npm run lint` - exit 0
- `npx tsc --noEmit -p tsconfig.json` - exit 0
- Scoped Jest (engine contract, renderer, surface, rendering, services) - 29 suites / 259 tests passed (13.79 s)
- `npm run test:all` - 294 suites / 3693 tests passed (201.662 s)
- `npm run test:circular` - exit 0 (`no circular dependency was found in your project.`)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`)
- Build-only gates (`build:prod`, `test:lib`, `build-storybook`, `build:demo`) were not re-run by the planner because
  they write generated output outside the allowed R15 planning folder; the R14 completion report records all of them
  green on this same working tree.

No gate is red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/`
absent; codegraph answered `not indexed`) exist in this checkout. Reference for-angular moved to `ab55080e`; only
`menu`/`imenu` READMEs, `menu/theme.ts` and `menu.component.spec.ts` changed on the R15 paths from `b618a724`
(`evidence/reference-delta.md`).

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/routes-page-shell/`:

- `plan.md` - 39 EARS criteria in 8 slices, 12 one-way doors, Shape with path/drawing/Data: none, Surface `None`,
  Assumptions (6 flagged decisions), Differences from the source, Sources, Skills, Complexity (9) and Regression test
  (`required`).
- `checks.md` - 33 checks in 8 slices, fixed test counts and names, Coverage join (21 sets including the 39 acceptance
  criteria), Swept (9 dimensions), Handoff. `validate_checks.py`: 0 errors, 5 warnings (lone command proofs for the
  lint/tsc/build/grep gates, same class as R14's 4 warnings).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md` - both dispatch prompts with the feature playbook steps copied as
  written, the `## Code map` (no Graphify/CodeGraph index: `First query: no index - use the paths below.`), the task's
  skills by path in read order, and the `## Files to change` list in the implementer prompt.

Planner validators: `validate_plan.py` exit 0 (0 errors, 0 warnings); `validate_checks.py` exit 0 (0 errors, 5
warnings). No code change, no commit, no push, no dependency install, no worktree, no other agent; R13/R14 preserved
(working-tree changes and unrelated files were not altered). Documented symbols: none (planning artifacts only; the
implementer will document the new decorators, readers, `toReactRoutes`/`renderReactRoutes`, `RgxGuard`, `useRgxPage`,
the nine components, `ShellModel` and the contracts).

R15 route-handlers obligation recorded for the route-handler dependency: R14 proved the four `list-model-handlers`
cases at the `DecafRenderer` `handlers` boundary, and R15's `route-handlers` contract adds the generated-route list
cases (model `@uihandlers` list, route handlers override, explicit list tag) - `plan.md` AC38, door 11, `checks.md`
C31 and the three fixed test names in `route-handlers.spec.tsx`.

Reference commit: `ab55080e` (`DECAF-26_newForAngular` HEAD). Visual check scope: the report records the Storybook
visual check of the new stories in light and dark at 375 px and 1280 px, with no committed screenshots.

STATUS: DONE

## Implementer completion

Implemented R15 slice S8 in place on `DECAF-895_newForReact` (no commit, push, install, worktree or
delegation). Evidence: `evidence/R15-INTEGRATION.md` plus lane evidence `R15-ROUTES.md`,
`R15-PAGE.md`, `R15-SHELL.md`.

- **What was built:** registered the nine route shell tags in `register-defaults.ts`; exported the
  R15 components, themes, components barrel, engine barrel (`uidecorators`, `routes`, `guards`) and
  hooks barrel (`useRgxPage`); updated `surface.spec.ts` and `rendering.spec.tsx`; added
  `shell-contract.spec.tsx` (4), `shell-theme-parity.spec.ts` (1), the six route contracts
  `route-data-precedence` (10), `route-access-doc` (2, already landed in S3 and verified),
  `crud-route` (4), `page-component-selection` (3), `views-route` (12), `route-handlers` (9,
  including the three R15 obligation C31 cases) and the `model-support` route case; closed the R14
  route-handler obligation.
- **Data shape:** no new persisted data model; `toReactRoutes` returns inspectable
  `IRgxRouteObject[]` consumed by `renderReactRoutes` and the menu builder, and `ShellModel`
  remains the lane C configuration model.
- **Deviations:** `src/lib/public-apis.ts` needed no edit because it wildcard re-exports the changed
  barrels; `route-access-doc.spec.tsx` was already present from S3; three integration fixes landed
  outside the S8 file list (flagged below).
- **Flagged decisions (outside the S8 File list):**
  DECISION FLAGGED FOR REVIEW: `src/lib/hooks/useRgxRepository.ts` now re-resolves the repository
  when `model`, `modelName` or `modelId` changes after mount (same `Model` constructor treated as
  unchanged) — required for the `views-route` list-to-CRUD renderer switch and covered by the new
  regression case in `tests/unit/hooks/useRgxRepository.spec.tsx`.
  DECISION FLAGGED FOR REVIEW: `src/lib/components/structure/shell/ShellModel.ts` uses non-exported
  decorated classes with a bottom named export list — fixes the Storybook `react-docgen` Babel error
  `Decorators must be placed *after* the 'export' keyword`.
  DECISION FLAGGED FOR REVIEW: `src/lib/components/page/DecafPage.stories.tsx` adds a `100vh` story
  decorator — fixes blank Page stories caused by zero-height `ion-content`.
- **Scenario result:** S8 contracts 9 suites / 49 tests passed, surface guard 4 suites / 30 tests
  passed, POLICY S2 5 suites / 44 tests passed, full suite 315 suites / 3828 tests passed.
- **Storybook visual check:** 72 new stories captured in light and dark at 375 px and 1280 px
  (288 captures, 288 `ok`, 0 failures — no page errors, blank roots, horizontal overflow; dark class
  applied). Page stories were re-captured green after the story viewport decorator fix. Screenshots
  stayed outside the repository; no committed screenshots.
- **Row gates:** `npm run lint` exit 0; `npx tsc --noEmit -p tsconfig.json` exit 0;
  `npm run test:all` exit 0 (`Test Suites: 315 passed, 315 total`, `Tests: 3828 passed, 3828 total`,
  108.481 s); `npm run build:prod && npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50
  declared targets verified`); `npm run test:circular` exit 0 (`no circular dependency was found`);
  `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`); `npm run build-storybook` exit 0
  (`Storybook build completed successfully`); `npm run build:demo` exit 0 (`built in 20.58s`).
- **Preservation:** R13/R14 preserved — the approved uncommitted R13/R14 changes and unrelated files
  were not reverted, amended, reset or staged. No commit or push performed per prompt.
- **Tokens:** implementer: not available (harness exposes no token report for this run).
- **Documented symbols:** listed in `evidence/R15-INTEGRATION.md` and the lane evidence files
  (`R15-ROUTES.md`, `R15-PAGE.md`, `R15-SHELL.md`).

STATUS: DONE
