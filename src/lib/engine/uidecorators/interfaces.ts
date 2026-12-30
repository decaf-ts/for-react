/**
 * @module lib/engine/uidecorators/interfaces
 * @description Framework-agnostic interfaces for route decorator metadata.
 * @summary Defines page configuration, route collection metadata, guard callback
 * slots, and the resolved page entry shape consumed by the route readers.
 * @module lib/engine/uidecorators/interfaces
 */
import type { Constructor } from "@decaf-ts/decoration";
import type {
  GuardOutcome,
  IRgxGuardContext,
  RgxGuard,
} from "../../guards/RgxGuard.js";
import type { ModelLoader } from "../types.js";
import type { UiPageProps } from "./types.js";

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
 * @summary Describes route metadata consumed by the library. The route keys
 * and the access keys are copied to the route; any other unknown key is
 * accepted by the type but dropped.
 * @template P - Page component shape used to type the page input map.
 * @interface IUiPageConfig
 * @memberOf module:lib/engine/uidecorators/interfaces
 */
export interface IUiPageConfig<P = Record<string, unknown>> {
  /** @description Route path associated with the decorated page. */
  path?: string;
  /** @description Model constructor, registered model name, or lazy model loader for CRUD. */
  model?: string | Constructor<unknown> | ModelLoader;
  /** @description Optional page component inputs and model configuration. */
  page?: UiPageProps<P>;
  /** @description CRUD operation selected for the page route. */
  operation?: string;
  /** @description Model identifier read from the route when resolving the record. */
  modelId?: string;
  /** @description Event handlers keyed by the event names consumed by the page. */
  handlers?: Record<string, unknown>;
  /** @description Whether the generated route displays the shell menu; deepest defined route value wins. */
  showMenu?: boolean;
  /** @description Whether the generated route displays the shell header, independent of `showMenu`; defaults to true and deepest defined route value wins. */
  showHeader?: boolean;
  /** @description Page title declared for the route. */
  title?: string;
  /** @description Menu metadata passed through to the generated route. */
  menu?: Record<string, unknown>;
  /**
   * @description List and CRUD renderer configurations for the model route.
   * @summary Either `views.list`/`views.crud` or top-level `list`/`crud` shorthands
   * may be used. When both forms configure one view, shorthand fields override
   * matching nested fields and nested props merge key by key.
   */
  views?: IDcfUiRouteView;
  /** @description List view shorthand merged over `views.list` when both are declared. */
  list?: IDcfUiRouteView;
  /** @description CRUD view shorthand merged over `views.crud` when both are declared. */
  crud?: IDcfUiRouteView;
  /** @description Child route configurations or a child route component constructor. */
  children?: IUiPageConfig[] | Constructor<unknown>;
  /** @description Optional lazy component loader forwarded to the host router. */
  loadComponent?: () => unknown;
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
  /**
   * @description CRUD operations the route blocks.
   * @summary Tolerated here; `@uiguard` is the recommended place for access rules
   * and wins over this value.
   */
  blockOperations?: unknown;
  /** @description Access requirement read by the app guard; prefer `@uiguard`, which wins. */
  requires?: unknown;
  /** @description Roles read by the app guard; prefer `@uiguard`, which wins. */
  roles?: unknown;
  /** @description Namespaces read by the app guard; prefer `@uiguard`, which wins. */
  namespaces?: unknown;
  /** @description Additional keys; only the reserved route keys are copied to the route. */
  [key: string]: unknown;
}

/**
 * @description View configuration for list or CRUD rendering on a route.
 * @summary Selects the renderer tag, model source and renderer props/globals.
 * @interface IDcfUiRouteView
 * @memberOf module:lib/engine/uidecorators/interfaces
 */
export interface IDcfUiRouteView {
  /** @description Renderer tag used to materialize the route view, when explicitly selected. */
  tag?: string;
  /** @description Model source accepted in route configuration. */
  model?: string | Constructor<unknown> | unknown;
  /** @description Properties passed to the selected renderer. */
  props?: Record<string, unknown>;
  /** @description Global input values for the selected renderer. */
  globals?: Record<string, unknown>;
  /** @description Renderer configuration used for list operations. */
  list?: IDcfUiRouteView;
  /** @description Renderer configuration used for CRUD operations. */
  crud?: IDcfUiRouteView;
}

/**
 * @description Metadata recorded by the `@uiroutes()` decorator.
 * @summary Identifies the decorated route collection and optional properties used
 * to configure it.
 * @interface IUiRoutesMetadata
 * @memberOf module:lib/engine/uidecorators/interfaces
 */
export interface IUiRoutesMetadata {
  /** @description Name identifying the route collection. */
  name: string;
  /** @description Optional properties associated with the route collection. */
  props?: Record<string, unknown>;
}

/**
 * @description Resolved metadata for one decorated page field.
 * @summary Preserves the declaration-order field name, decorator configuration
 * and reflected design type so the route reader can build page definitions.
 * @interface IUiPageEntry
 * @memberOf module:lib/engine/uidecorators/interfaces
 */
export interface IUiPageEntry {
  /** @description Decorated field name on the owning class. */
  prop: string;
  /** @description Configuration captured from the field's page decorator. */
  config: IUiPageConfig;
  /** @description Field `design:type`: the page class, `Object` for type-only imports, or undefined. */
  type: unknown;
}
