/**
 * @module lib/engine/uidecorators/types
 * @description Type aliases used by route decorator metadata.
 * @summary Defines page input properties, guard inheritance modes and recorded
 * guard metadata. Interface declarations live in `interfaces.ts`.
 */
import type { Constructor } from "@decaf-ts/decoration";
import type { ModelLoader } from "../types.js";

/**
 * @description Input properties accepted by a decorated page route.
 * @summary Allows page-specific keys while retaining the model value used to
 * configure CRUD rendering; property names are derived from `P`, but values
 * remain open for route bindings.
 * @template P - Page component shape whose property names may be configured.
 * @typeDef UiPageProps
 * @memberOf module:lib/engine/uidecorators/types
 */
export type UiPageProps<P = Record<string, unknown>> = Partial<P> & {
  model?: string | Constructor<unknown> | ModelLoader;
  [key: string]: unknown;
};

/**
 * @description Inheritance mode selected by the second `@uiguard` argument.
 * @summary Omitted means `true`; `true` inherits every eligible parent key. An
 * array adds named keys to the effective list and accumulates down the branch
 * unless an ancestor selected `true`. `false` resets the list before the route
 * receives parent keys and starts an empty list for descendants.
 * @typeDef UiGuardInheritance
 * @memberOf module:lib/engine/uidecorators/types
 */
export type UiGuardInheritance = boolean | string[];

/**
 * @description Metadata recorded for a configured route guard.
 * @summary Stores application keys in `props` with the selected inheritance
 * policy. Callback metadata is stored separately under keys from
 * `RouteActivationHandlerKeys`.
 * @typeDef UiGuardMetadata
 * @memberOf module:lib/engine/uidecorators/types
 */
export type UiGuardMetadata = Record<"props", Record<string, unknown>> & {
  inheritKeys: UiGuardInheritance;
};
