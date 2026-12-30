/**
 * @module lib/guards/RgxGuard
 * @description Optional base class exposing the four guard slot signatures for consumer guards.
 * @summary Consumers may extend this class and override any method, write their
 * own guard class, or keep passing plain guard functions. The library never
 * uses or requires this class and owns no access policy (no roles,
 * authentication, toasts or redirects).
 */
import type { IRgxRouteObject } from "../engine/routes.js";
import type { RgxServices } from "../services/RgxContext.js";

/**
 * @description Result of a guard evaluation.
 * @summary `true` allows the navigation, `false` denies it and a string is a
 * redirect path. A promise resolves any of those values asynchronously.
 * @typeDef GuardOutcome
 * @memberOf module:lib/guards/RgxGuard
 */
export type GuardOutcome = boolean | Promise<boolean> | string;

/**
 * @description Context passed to every guard slot evaluation.
 * @summary Carries the generated route object, the matched path parameters, the
 * current URL, the route data map and the shared React services.
 * @interface IRgxGuardContext
 * @memberOf module:lib/guards/RgxGuard
 */
export interface IRgxGuardContext {
  /** @description Generated route object being guarded. */
  route: IRgxRouteObject;
  /** @description Matched route path parameters. */
  params: Record<string, string | undefined>;
  /** @description Current URL (pathname, search and hash). */
  url: string;
  /** @description Route data map (`route.data`). */
  data: Record<string, unknown>;
  /** @description Shared translation, routing, media and menu services. */
  services: RgxServices;
}

/**
 * @description Functional guard accepted by a route guard slot.
 * @summary Receives one {@link IRgxGuardContext} and returns a {@link GuardOutcome}.
 * @typeDef RgxGuardFn
 * @memberOf module:lib/guards/RgxGuard
 */
export type RgxGuardFn = (context: IRgxGuardContext) => GuardOutcome;

/**
 * @description Optional base class with the four route guard signatures.
 * @summary Subclass it and override only the slots you need; every default method
 * allows the navigation. A guard class is detected by a slot-named method on
 * its prototype and instantiated with `new Guard()` per evaluation.
 * @example
 * ```ts
 * class AppGuard extends RgxGuard {
 *   override canActivate(context: IRgxGuardContext) {
 *     return hasAccess(context.route) ? true : "/forbidden";
 *   }
 * }
 *
 * @uiroutes()
 * class AppRoutes {
 *   @uipage({ path: "reports", model: "ReportModel" })
 *   @uicanactivate(AppGuard)
 *   reports!: unknown;
 * }
 * ```
 * @class RgxGuard
 * @memberOf module:lib/guards/RgxGuard
 */
export class RgxGuard {
  /**
   * @description Allows or blocks activation of the target route.
   * @summary Default implementation allows navigation.
   * @param {IRgxGuardContext} context - Guard context for the target route.
   * @return {GuardOutcome} `true` by default.
   * @method canActivate
   * @memberOf module:lib/guards/RgxGuard
   */
  canActivate(context: IRgxGuardContext): GuardOutcome {
    void context;
    return true;
  }

  /**
   * @description Allows or blocks activation of the target route's children.
   * @summary Default implementation allows navigation.
   * @param {IRgxGuardContext} context - Guard context for the target route.
   * @return {GuardOutcome} `true` by default.
   * @method canActivateChild
   * @memberOf module:lib/guards/RgxGuard
   */
  canActivateChild(context: IRgxGuardContext): GuardOutcome {
    void context;
    return true;
  }

  /**
   * @description Allows or blocks matching the target route against a URL.
   * @summary Default implementation allows matching.
   * @param {IRgxGuardContext} context - Guard context for the target route.
   * @return {GuardOutcome} `true` by default.
   * @method canMatch
   * @memberOf module:lib/guards/RgxGuard
   */
  canMatch(context: IRgxGuardContext): GuardOutcome {
    void context;
    return true;
  }

  /**
   * @description Allows or blocks leaving the current route.
   * @summary Default implementation allows navigation.
   * @param {IRgxGuardContext} context - Guard context for the route being left.
   * @return {GuardOutcome} `true` by default.
   * @method canDeactivate
   * @memberOf module:lib/guards/RgxGuard
   */
  canDeactivate(context: IRgxGuardContext): GuardOutcome {
    void context;
    return true;
  }
}
