# R15 route base — lane A (S1-S3) implementation evidence

Date: 2026-12-30
Task: R15 lane A slices S1-S3 per
`workdocs/ai/specs/features/routes-page-shell/{plan.md,checks.md,IMPLEMENTER-PROMPT.md}`.
Base: `d42839210fd30e6b0f590e90489b445699e421cd` with the uncommitted R13/R14 work preserved.

Code index: not used: no `.codegraph/` or `graphify-out/` index exists in this checkout; the prompt's
code map (`First query: no index - use the paths below.`) was followed.

## What changed

Created (no shared barrels/registration, no REPORT.md, no other slices, no commits/push):

- `src/lib/engine/uidecorators/{constants.ts,decorators.ts,interfaces.ts,types.ts,readers.ts,index.ts,README.md}`
  — `RouteKeys`, `RouteActivationHandlerKeys`, `DEFAULT_INHERIT_KEYS` (same entries as the reference; `ActionRoles`
  not duplicated), `@uiroutes`, `@uipage`, `@uiguard`, `@uicanactivate`, `@uicanactivatechild`, `@uicanmatch`,
  `@uicandeactivate`, and the route readers (`uiRoutesOf`, `uiRoutePropertiesOf`, `uiRouteDecorationOf`, `uiPageOf`,
  `uiPagesOf`, `uiGuardOf`, `uiCanActivateOf`, `uiCanActivateChildOf`, `uiCanMatchOf`, `uiCanDeactivateOf`) reusing
  `src/lib/engine/decoration-readers.ts` unchanged.
- `src/lib/engine/routes.ts` — `toReactRoutes`, `renderReactRoutes`, `absolutePath`, `IRgxRouteObject`,
  `IRgxRoutesOptions`, `IDcfUiRouteConfig`, `UiRouteSource`, `IRgxRouteGuards`, plus the route guard boundary
  (`RgxRouteGuardBoundary`) that evaluates `canActivate`, ancestor `canActivateChild` and `canMatch` before rendering,
  renders `<Navigate replace>` on a string or nothing on `false`, resolves `resolve.modelName` after the guards, and
  evaluates `canDeactivate` on unmount (deferred microtask, StrictMode-remount safe) restoring the previous location
  when denied.
- `src/lib/guards/{RgxGuard.ts,index.ts}` — `RgxGuard` base class, `IRgxGuardContext`, `GuardOutcome`, `RgxGuardFn`.
- `tests/unit/engine/contract/ui-route-decorators.spec.tsx` (4 cases C1-C2),
  `tests/unit/engine/routes.spec.tsx` (13 cases C3, C4, C6, C7, C9),
  `tests/unit/guards/RgxGuard.spec.tsx` (6 cases C8),
  `tests/unit/engine/contract/route-access-doc.spec.tsx` (2 cases C10).

## Flagged decisions

- DECISION FLAGGED FOR REVIEW: CRUD children and component-less declared children receive the parent route's
  `data` map (and CRUD children also receive the parent's `resolve` so `resolve.modelName` runs for lazy model
  loaders), vs leaving children data-less as in the Angular reference — declarative React Router has no
  `withComponentInputBinding`/parent-data inheritance, so the generated page element on an index child would otherwise
  receive no `modelName`/`views`/`route` props and a lazy loader route would never resolve its model name.
- DECISION FLAGGED FOR REVIEW: the lazy default `DecafPage` import uses a runtime module specifier
  (`../components/page/DecafPage.js`, CJS suffix handled) instead of a static literal dynamic import — Lane B
  (`src/lib/components/page/DecafPage.tsx`) does not exist yet in lane A, so a static specifier fails `tsc` now; the
  runtime specifier matches the existing `RgxRenderingEngine.getModal` pattern and resolves once lane B lands.
- DECISION FLAGGED FOR REVIEW: `IRgxRoutesOptions.pageComponent` is a React `ComponentType` (a component) rather than
  a promise-returning loader function as in the Angular reference — React `lazy` wrapping is owned internally by the
  transform; consumers passing a component directly get deterministic element type assertions.
- DECISION FLAGGED FOR REVIEW: `matcher` remains read (it suppresses the property-name path default) but is not
  emitted on the route object, matching the plan's flagged React decision ("`@uipage` `matcher` route key is not
  emitted").
- DECISION FLAGGED FOR REVIEW: `@uicandeactivate` and `uiCanDeactivateOf` drop the reference's unused generic `<T>`
  parameter — `IRgxGuardContext` carries no Angular component argument.
- DECISION FLAGGED FOR REVIEW: activation guard failures (thrown error) and lazy model resolver failures deny the
  route and log through `getLogger`, vs letting the error propagate to the router.

## Proofs

Command: `npm run lint` — exit 0 (no output beyond the npm script header).
Command: `npx tsc --noEmit -p tsconfig.json` — exit 0 (no output).

Command:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/contract/ui-route-decorators.spec.tsx tests/unit/engine/routes.spec.tsx tests/unit/guards/RgxGuard.spec.tsx tests/unit/engine/contract/route-access-doc.spec.tsx`

Observed (verbatim test names and summary):

```
PASS tests/unit/engine/routes.spec.tsx
  toReactRoutes
    ✓ keeps a plain route array with Decaf keys moved into data
    ✓ rejects a wildcard that is not last and duplicate non-empty paths at one level
    ✓ rejects a model instance on a route configuration
    ✓ merges views list and crud shorthands into one data views key with nested props merged
    ✓ defaults decorated field paths to the property name unless a matcher is declared
    ✓ expands a list-only model into index and operation children and keeps fixed-operation and form-only models single
    ✓ resolves lazy model loaders with a modelName resolver and expands conservative CRUD children
    ✓ passes route reserved keys access keys and menu through to the generated route object
    ✓ renders React Router Route elements with lazy and direct components and navigate redirects
    ✓ uses a lazy default page for routable leaves and none for redirects or group parents
    ✓ throws on reserved uiguard props and applies uiguard props over uipage keys
    ✓ inherits omitted true arrays accumulate false resets and access keys join the list
    ✓ resolves blockOperations own model blocked parent and warns for an unregistered model
PASS tests/unit/guards/RgxGuard.spec.tsx
  RgxGuard
    ✓ allows every slot by default
    ✓ runs a function guard and redirects on a returned route string
    ✓ detects a guard class by its slot method and instantiates it per evaluation
    ✓ evaluates canActivate and ancestor canActivateChild before rendering the route element
    ✓ blocks a location change when canDeactivate denies and restores the previous location
    ✓ renders nothing when canMatch denies and runs guards before the model loader resolves
PASS tests/unit/engine/contract/ui-route-decorators.spec.tsx
  ui route decorators contract
    ✓ records uiroutes name and props and lists uipage fields in declaration order with their reflected type
    ✓ records uiguard props and inheritKeys defaulting omitted inheritKeys to true
    ✓ accepts a bare function or guard class as canActivate and delegates each slot decorator to uiguard
    ✓ reads guard slot callbacks and page configuration through the route readers
PASS tests/unit/engine/contract/route-access-doc.spec.tsx
  route access documentation contract
    ✓ documents the uiguard declaration contract slot decorators inheritance modes and blockOperations rules in the uidecorators README
    ✓ keeps the route access guidance aligned when a route access skill exists and records its absence otherwise

Test Suites: 4 passed, 4 total
Tests:       25 passed, 25 total
```

Counts: decorators 4, routes 13, guard 6, doc 2 (fixed counts respected).

Command:
`NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/engine/contract/model-support.spec.tsx tests/unit/engine/contract/engine-selection.spec.tsx tests/unit/engine/contract/ui-decorators.spec.tsx tests/unit/engine/contract/list-model-handlers.spec.tsx tests/unit/services tests/unit/surface.spec.ts`

Observed:

```
Test Suites: 11 passed, 11 total
Tests:       124 passed, 124 total
```

Command: `npm run test:circular` — exit 0:

```
✔ [231/231] Analyze done!
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.
```

Command: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`:

```
ok: 34 rows, 357 for-angular sources, 25 contracts
```

Full `test:all`, `build:prod && test:lib`, `build-storybook` and `build:demo` were not run in this lane run
(integration S8 owns the row gates; lane A has no shared barrels/registration changes and no component stories).

## Documented symbols

- Decorators/readers: `uiroutes`, `uipage`, `uiguard`, `uicanactivate`, `uicanactivatechild`, `uicanmatch`,
  `uicandeactivate`, `uiRoutesOf`, `uiRoutePropertiesOf`, `uiRouteDecorationOf`, `uiPageOf`, `uiPagesOf`,
  `uiGuardOf`, `uiCanActivateOf`, `uiCanActivateChildOf`, `uiCanMatchOf`, `uiCanDeactivateOf` (JSDoc on each,
  module headers on every file, README contract in `src/lib/engine/uidecorators/README.md`).
- Routes: `toReactRoutes`, `renderReactRoutes`, `absolutePath`, `IRgxRouteObject`, `IRgxRouteGuards`,
  `IRgxRoutesOptions`, `IDcfUiRouteConfig`, `UiRouteSource` (JSDoc on each exported symbol and helper).
- Guards: `RgxGuard` (`canActivate`, `canActivateChild`, `canMatch`, `canDeactivate`), `IRgxGuardContext`,
  `GuardOutcome`, `RgxGuardFn`.

## Tokens

- implementer: not available (harness exposes no token report for this run)

STATUS: DONE
