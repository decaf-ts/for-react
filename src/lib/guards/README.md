# UI route decorators

The route decorator surface is consumed directly from `@decaf-ts/ui-decorators`, which owns the
route metadata keys (`RouteKeys`, `RouteActivationHandlerKeys`, `DEFAULT_INHERIT_KEYS`), the
`@uiroutes`/`@uipage`/`@uiguard` decorators, the route readers and the route interfaces; there is
no local decorator wrapper layer. The only React-only typing kept is the guard callback types
(`UiGuardFunction`, `UiGuardClass`) in `RgxGuard.ts`, because the package handler type is
framework-agnostic and does not carry the React `IRgxGuardContext`. Decorators are lowercase
(`uiroutes`, `uipage`, `uiguard`, `uicanactivate`, `uicanactivatechild`, `uicanmatch`,
`uicandeactivate`); keys live in `RouteKeys` and `RouteActivationHandlerKeys` (re-exported from
the package).

## Usage

```ts
@uiroutes()
class AppRoutes {
  @uipage({ path: 'categories', model: 'CategoryModel' })
  @uiguard({ roles: ['admin'], requires: 'categories.manage' }, ['roles'])
  @uicanactivate(appGuard)
  categories!: unknown;
}
```

`@uiroutes()` marks a class as a route table (`toReactRoutes` throws `InternalError` for a class
without it). Each `@uipage(config)` marks one route property. The property's `design:type` selects
a React component page when it is a component class; `Object` or an unknown type uses explicit
`loadComponent`, `component` or the default lazy `DecafPage`.

## Keys accepted by `@uipage`

- Consumed by the transformation: `path`, `model`, `page`, `views`, `list`, `crud`, `operation`,
  `modelId`, `handlers`, `showMenu`, `showHeader`, `title`, `menu`, `data`, `children`, `isCrud`.
- Reserved route keys, copied to the route: `redirectTo`, `pathMatch`, `outlet`, `canActivate`,
  `canActivateChild`, `canDeactivate`, `canMatch`, `canLoad`, `resolve`, `providers`,
  `runGuardsAndResolvers`, `title`, `loadComponent`, `component`, `loadChildren`.
  `matcher` is read only to suppress the property-name path default and is never emitted (React
  Router has no matcher route field).
  A `canLoad` declared in `@uipage` stays on its own route only: children do not receive it,
  unless the route also has `@uiguard`, whose `inheritKeys` mode then applies to it like any
  other key.
- Access keys, copied to the route: `blockOperations`, `requires`, `roles`, `namespaces`. Children
  receive them; on a route that also has `@uiguard`, its `inheritKeys` mode decides.
- Any other key is accepted by the type and dropped. Put application keys in `@uiguard`.

`@uiguard` is the recommended form for access rules: it is the decorator meant for them and keeps
access in one place. `@uipage` accepts the access keys only as a tolerance. When both decorators
give the same key, `@uiguard` wins, `[]` included. `page.blockOperations` is a page input only
(not on the route, not inherited by children) and yields to a route-level `blockOperations`.

## `@uiguard(config?, inheritKeys?, handler?)` — application keys and callbacks

`@uiguard` stores application access keys, such as `roles`, `namespaces`, `requires`,
`blockOperations`, and app-specific keys. These keys stay at the top level of the declaring route
for the app guard. The resolved `blockOperations` value is also copied to `route.data.blockOperations`
for page input binding. Roles remain the app's responsibility; the library does not interpret them.
The optional third argument accepts a bare function or guard class (recorded as `canActivate`) or an
`IUiGuardSlots` object with one or more guard callbacks or guard classes. A bare function or guard class as `canActivate` is
shorthand for `{ canActivate: handler }`. A guard class needs the matching slot method (`canActivate`,
`canActivateChild`, `canMatch` or `canDeactivate`) with a compatible signature; extending `RgxGuard`
is optional but gives all four defaults. The interfaces are declared in
`@decaf-ts/ui-decorators` (`IUiGuardSlots`, `IUiPageConfig`, `UiGuardHandler`).

The `inheritKeys` argument controls build-time inheritance:

- Omitted: `true`; inherit every eligible defined key from the parent route.
- An array: add the named keys to that list. Arrays accumulate down the current branch.
- `true`: inherit every eligible defined key from the parent route.
- `false`: reset before the route receives parent keys, then start an empty list for descendants.
  A lower route may choose an array or `true` to begin inheritance again.

For each generated CRUD child or declared child, each effective key absent from the child is copied
from its already-resolved parent. A child's own value wins, including `[]` and `''`. Default keys
are `blockOperations`, `canActivate`, `canDeactivate`, `runGuardsAndResolvers`, and `requires`.
The inheritance mode itself is never written to the route object.

In `true` mode, inherited keys exclude route structure and guard slots:
`path`, `children`, `loadComponent`, `component`, `loadChildren`, `outlet`, `resolve`, `menu`,
`data`, `redirectTo`, `pathMatch`, `providers`, `canActivate`, `canActivateChild`, `canMatch`,
`canDeactivate`, and `matcher`.

Props containing `canActivate`, `canActivateChild`, `canMatch`, `canDeactivate`, or `inheritKeys`
throw `InternalError` during route construction. Use a slot decorator or the second `inheritKeys`
argument. No deprecated mixed-object overload is supported.

## Guard callbacks — one decorator per slot

Use a named decorator to choose each guard slot. Every callback becomes a one-element array;
each slot decorator delegates to `@uiguard(undefined, true, { slot: fn })`. The slot decorator wins
over that same property in `@uipage` passthrough.

```ts
@uipage({ path: 'reports', model: 'ReportModel' })
@uiguard({ requires: 'reports.view' }, ['requires'])
@uicanactivate(appGuard)
reports!: unknown;

@uipage({ path: 'report/:id' })
@uicandeactivate(unsavedChangesGuard)
report!: unknown;

@uipage({ path: 'admin' })
@uicanactivatechild(adminGuard)
admin!: unknown;

@uipage({ path: 'experimental' })
@uicanmatch(featureGuard)
experimental!: unknown;
```

`@uicanactivate(fn)` writes `canActivate: [fn]`; `@uicanactivatechild(fn)` writes
`canActivateChild: [fn]`; `@uicanmatch(fn)` writes `canMatch: [fn]`; and `@uicandeactivate(fn)`
writes `canDeactivate: [fn]`. Keep authorization policy in the app guard.

Every slot decorator (and `@uiguard`'s third argument) also accepts a guard class instead of a
function:

```ts
class AppGuard extends RgxGuard {
  override canActivate(context: IRgxGuardContext) {
    return hasAccess(context.route);
  }
}

@uipage({ path: 'reports' })
@uicanactivate(AppGuard)
reports!: unknown;
```

At route construction `toGuardFn(slot, guard)` (in `src/lib/engine/routes.ts`) detects a class by
its prototype slot method (`typeof guard.prototype[slot] === 'function'`) and wraps it as
`(context) => new Guard()[slot](context)`; plain functions pass through unchanged by reference.
Each evaluation instantiates `new Guard()`.

### Guard evaluation and `blockOperations`

The generated route element is wrapped by a route guard boundary that evaluates `canActivate`,
ancestor `canActivateChild` and `canMatch` before rendering the page element. A string result renders
`<Navigate replace to>`; `false` renders nothing. `canDeactivate` is evaluated when the location
leaves the route and a denied navigation restores the previous location. Every slot receives one
`IRgxGuardContext` (`{ route, params, url, data, services }`). Guards run before the lazy model
`resolve.modelName` loader resolves.

1. An explicit route value wins, including `[]` (which allows every operation). `@uiguard` wins
   over `@uipage`.
2. Otherwise, a model route gets the CRUD operations its model blocks (`@BlockOperations`, checked
   with `isOperationBlocked`); the key is written only if at least one operation is blocked.
   An unregistered model name logs a warning and is skipped.
3. Otherwise the key may inherit from the parent according to `inheritKeys`.
4. With no value anywhere, no key is emitted and the app guard allows everything.

The resolved value stays on the route for the app guard and is also copied to
`route.data.blockOperations`. The page reads it and removes those operations from the list and CRUD
UI; the app guard still owns URL blocking, and the page hides blocked operations from the UI.
Hiding an operation in the UI does not block direct navigation by itself. All CRUD routes are still
generated.

## App-owned access rules and route-access guidance

The app guard reads `context.route` and `context.params`; the library carries no access policy.
Menu filtering is also app-owned. There is no `decaf-react-route-access` skill in this repository;
the for-angular `decaf-angular-route-access` skill is a reference only, and this README records the
React route-access contract (`toReactRoutes` + `RgxGuard` slots).

## Metadata keys and accumulation

- Class: `ui.uiroutes` stores `{ name, props }`.
- Property: `ui.properties.<property>.uipage` stores its route config.
- Property: `ui.properties.<property>.uiguard` stores `{ props, inheritKeys }` beside `uipage`.
- Guard slots: `ui.properties.<property>.uicanactivate`, `.uicanactivatechild`, `.uicanmatch`, and
  `.uicandeactivate` store their callback separately.
- Type: `properties.<property>` stores TypeScript `design:type` metadata.

Property decorators write separate leaves beneath `ui.properties.<property>`; decorations
accumulate without replacing each other (`uiRouteDecorationOf(cls, property, key)`).

## Files

`@decaf-ts/ui-decorators` owns `RouteKeys`, `RouteActivationHandlerKeys`, `DEFAULT_INHERIT_KEYS`,
`ActionRoles`, the decorators, the route readers and the route interfaces. `src/lib/engine/index.ts`
re-exports the package decorators, readers, constants and types directly. `src/lib/guards/RgxGuard.ts`
defines the React-only guard callback types `UiGuardFunction` and `UiGuardClass<K>` over
`IRgxGuardContext` and re-exports them through the guards barrel.
`src/lib/engine/constants.ts` re-exports the package `ActionRoles`, and
`src/lib/engine/callback-registry.ts` wraps the package `resolveHandler`/`resolveEvent` with the
non-function guard and the destroyed-session check. `src/lib/engine/routes.ts` consumes the
metadata to produce `IRgxRouteObject[]`; `tests/unit/engine/contract/ui-route-decorators.spec.tsx`,
`tests/unit/engine/contract/uidecorators-package-adoption-contract.spec.tsx` and
`tests/unit/engine/routes.spec.tsx` verify metadata and generated route objects.
