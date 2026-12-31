/**
 * @module lib/engine/uidecorators/interfaces
 * @description React-narrowed interfaces for route decorator metadata.
 * @summary Narrows the wide `@decaf-ts/ui-decorators` route guard slots to the React
 * `RgxGuard` callback and class types this library accepts, and adds the React route keys
 * (`title`, `component`, `loadChildren`, `redirectTo`, `isCrud`, `data`) to the package page
 * configuration. `IUiRoutesMetadata`, `IUiPageEntry`, `IDcfUiRouteView` and the guard slot
 * interface are the package's own.
 */
import type {
  IUiPageConfig as PackageIUiPageConfig,
  IDcfUiRouteView,
} from "@decaf-ts/ui-decorators";
import type {
  GuardOutcome,
  IRgxGuardContext,
  RgxGuard,
} from "../../guards/RgxGuard.js";
import type { UiPageProps } from "./types.js";

export type {
  IDcfUiRouteView,
  IUiPageEntry,
  IUiRoutesMetadata,
} from "@decaf-ts/ui-decorators";

/**
 * @description Functional guard accepted by a route guard slot.
 * @summary Receives one {@link IRgxGuardContext} and returns whether the route
 * may proceed; a string is a redirect path and resolves asynchronously when
 * returned as a promise.
 * @typeDef UiGuardFunction
 * @memberOf module:lib/engine/uidecorators/interfaces
 */
export type UiGuardFunction = (context: IRgxGuardContext) => GuardOutcome;

/**
 * @description Guard class accepted by a route guard slot.
 * @summary A class exposing the slot method on its prototype; it is
 * instantiated with `new Guard()` per evaluation.
 * @template K - Guard slot name.
 * @typeDef UiGuardClass
 * @memberOf module:lib/engine/uidecorators/interfaces
 */
export type UiGuardClass<K extends keyof IUiGuardSlots> = new () => Pick<
  RgxGuard,
  K
>;

/**
 * @description Guard callbacks accepted by the third `@uiguard` argument.
 * @summary Each optional property selects the matching route slot; a bare
 * function or guard class passed to `@uiguard` is shorthand for `canActivate`.
 * A guard class needs only the matching slot method with a compatible
 * signature.
 * @interface IUiGuardSlots
 * @memberOf module:lib/engine/uidecorators/interfaces
 */
export interface IUiGuardSlots {
  /** @description Callback or guard class recorded for the `canActivate` slot. */
  canActivate?: UiGuardFunction | UiGuardClass<"canActivate">;
  /** @description Callback or guard class recorded for the `canActivateChild` slot. */
  canActivateChild?: UiGuardFunction | UiGuardClass<"canActivateChild">;
  /** @description Callback or guard class recorded for the `canMatch` slot. */
  canMatch?: UiGuardFunction | UiGuardClass<"canMatch">;
  /** @description Callback or guard class recorded for the `canDeactivate` slot. */
  canDeactivate?: UiGuardFunction | UiGuardClass<"canDeactivate">;
}

/**
 * @description Configuration accepted by the `@uipage` decorator.
 * @summary Extends the `@decaf-ts/ui-decorators` page configuration with the React page input map
 * and the React route keys (a direct page component, lazy children loader, tab title, redirect
 * target, CRUD expansion switch and caller route data). The route keys and the access keys are
 * copied to the route; any other unknown key is accepted by the type but dropped.
 * @template P - Page component shape used to type the page input map.
 * @interface IUiPageConfig
 * @memberOf module:lib/engine/uidecorators/interfaces
 */
export interface IUiPageConfig<P = Record<string, unknown>>
  extends PackageIUiPageConfig<P> {
  /** @description Optional page component inputs and model configuration. */
  page?: UiPageProps<P>;
  /** @description List and CRUD renderer configurations for the model route. */
  views?: IDcfUiRouteView;
  /** @description List view shorthand merged over `views.list` when both are declared. */
  list?: IDcfUiRouteView;
  /** @description CRUD view shorthand merged over `views.crud` when both are declared. */
  crud?: IDcfUiRouteView;
  /** @description Page title declared for the route. */
  title?: string;
  /** @description Direct page component rendered for the route. */
  component?: unknown;
  /** @description Lazy child route loader forwarded to the host router. */
  loadChildren?: unknown;
  /** @description Redirect target for the route. */
  redirectTo?: string;
  /** @description Whether the route is expanded into CRUD children (`true`) or stays single (`false`). */
  isCrud?: boolean;
  /** @description Caller-provided route data merged underneath generated keys. */
  data?: Record<string, unknown>;
}
