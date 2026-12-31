/**
 * @module lib/engine/uidecorators/types
 * @description Type aliases used by route decorator metadata.
 * @summary Keeps the React-typed `UiPageProps` for this library's pages and
 * re-exports the framework-neutral guard and model loader aliases from `@decaf-ts/ui-decorators`.
 */
import type { Constructor } from "@decaf-ts/decoration";
import type { ModelLoader } from "@decaf-ts/ui-decorators";

export type {
  UiGuardHandler,
  UiGuardInheritance,
  UiGuardMetadata,
} from "@decaf-ts/ui-decorators";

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
