/**
 * @module lib/engine/routes
 * @description Route transformation helpers for the React rendering engine.
 * @summary Converts decorated or plain Decaf route declarations into React
 * Router route objects, merging list/CRUD view shorthands, expanding CRUD
 * children, applying guard metadata and inheritance, and attaching the lazy
 * default `DecafPage` (or a consumer component) element.
 */
import {
  createElement,
  lazy,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ContextType,
  type ReactElement,
} from "react";
import {
  Navigate,
  Route,
  UNSAFE_LocationContext,
  UNSAFE_RouteContext,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { isOperationBlocked } from "@decaf-ts/core";
import { InternalError } from "@decaf-ts/db-decorators";
import { Constructor } from "@decaf-ts/decoration";
import { Model } from "@decaf-ts/decorator-validation";
import { getLogger } from "../for-react-common.js";
import { RgxServices, useRgxServices } from "../services/RgxContext.js";
import { CrudOperationRoles } from "../utils/constants.js";
import { RgxRenderingEngine } from "./RgxRenderingEngine.js";
import { isModelLoader } from "./decorators.js";
import type {
  IDcfUiRouteView,
  IUiGuardSlots,
  IUiPageConfig,
} from "@decaf-ts/ui-decorators";
import {
  DEFAULT_INHERIT_KEYS,
  uiCanActivateChildOf,
  uiCanActivateOf,
  uiCanDeactivateOf,
  uiCanMatchOf,
  uiGuardOf,
  uiPagesOf,
  uiRoutesOf,
} from "@decaf-ts/ui-decorators";
import type { KeyValue, ModelLoader } from "./types.js";
import type { GuardOutcome, IRgxGuardContext, RgxGuardFn } from "../guards/RgxGuard.js";

/**
 * @description Route configuration accepted by {@link toReactRoutes}.
 * @summary Mirrors the reference route declaration: model identity, page inputs,
 * views and list/CRUD shorthands, CRUD expansion switches, access keys and
 * reserved route keys. Unknown keys are accepted by the type and dropped.
 * @interface IDcfUiRouteConfig
 * @memberOf module:lib/engine/routes
 */
export interface IDcfUiRouteConfig extends IUiPageConfig<Record<string, unknown>> {
  /** @description Direct React page component rendered for this route. */
  component?: ComponentType<KeyValue> | unknown;
}

/**
 * @description Source accepted by {@link toReactRoutes}.
 * @summary Either a class decorated with `@uiroutes()` whose fields carry
 * `@uipage` or a plain route array.
 * @typeDef UiRouteSource
 * @memberOf module:lib/engine/routes
 */
export type UiRouteSource = Constructor<unknown> | IDcfUiRouteConfig[];

/**
 * @description Options accepted by {@link toReactRoutes}.
 * @summary `pageComponent` overrides the lazy default `DecafPage` element for
 * routable leaves without an explicit component.
 * @interface IRgxRoutesOptions
 * @memberOf module:lib/engine/routes
 */
export interface IRgxRoutesOptions {
  /** @description React component used as the default page. */
  pageComponent?: ComponentType<Record<string, unknown>>;
}

/**
 * @description Resolved guard slot callbacks attached to a route object.
 * @summary Each slot is a functional guard ready for the route guard boundary;
 * class guards are already wrapped so every invocation instantiates the class.
 * @interface IRgxRouteGuards
 * @memberOf module:lib/engine/routes
 */
export interface IRgxRouteGuards {
  /** @description Guard run before the route renders. */
  canActivate?: RgxGuardFn;
  /** @description Guard run before the route's children render. */
  canActivateChild?: RgxGuardFn;
  /** @description Guard run before the route renders, matching the target URL. */
  canMatch?: RgxGuardFn;
  /** @description Guard run when the location leaves the route. */
  canDeactivate?: RgxGuardFn;
}

/**
 * @description Generated React route object.
 * @summary Carries React Router `path`, `index`, `children` and `element`, the
 * Decaf `data` map, `menu`, `guards` slot callbacks and the lazy model loader
 * `resolve.modelName` resolver. Reserved route keys and access keys are copied
 * at the top level.
 * @interface IRgxRouteObject
 * @memberOf module:lib/engine/routes
 */
export interface IRgxRouteObject {
  /** @description Route path segment (absent on index children). */
  path?: string;
  /** @description Whether the route is the index child of its parent. */
  index?: boolean;
  /** @description Nested route objects. */
  children?: IRgxRouteObject[];
  /** @description Element rendered for the route. */
  element?: ReactElement | null;
  /** @description Menu metadata forwarded from the declaration. */
  menu?: Record<string, unknown>;
  /** @description Decaf route data map consumed by the page and guard boundary. */
  data?: Record<string, unknown>;
  /** @description Guard slot callbacks evaluated by the route guard boundary. */
  guards?: IRgxRouteGuards;
  /** @description Route resolvers; a lazy model loader carries `modelName`. */
  resolve?: Record<string, unknown>;
  /** @description Additional reserved route keys copied from the declaration. */
  [key: string]: unknown;
}

/** @description Route config enriched with the page component, guard metadata and slot callbacks. */
interface ResolvedUiRouteConfig extends IDcfUiRouteConfig {
  pageType?: ComponentType<KeyValue>;
  guard?: ReturnType<typeof uiGuardOf>;
  canActivate?: unknown;
  canActivateChild?: unknown;
  canMatch?: unknown;
  canDeactivate?: unknown;
}

/** @description Guard slot names accepted by a route. */
type GuardSlot = keyof IUiGuardSlots;

/** @description The four guard slot names in evaluation order. */
const GUARD_SLOTS: GuardSlot[] = [
  "canActivate",
  "canActivateChild",
  "canMatch",
  "canDeactivate",
];

/**
 * @description Route fields that are never copied from a parent by `inheritKeys: true`.
 * @summary These keys describe route structure, route-local data or route
 * behavior and must stay attached to the route where they were declared.
 * @memberOf module:lib/engine/routes
 */
const NEVER_INHERIT_KEYS = new Set([
  "path",
  "children",
  "loadComponent",
  "component",
  "loadChildren",
  "outlet",
  "resolve",
  "menu",
  "data",
  "redirectTo",
  "pathMatch",
  "providers",
  "canActivate",
  "canActivateChild",
  "canMatch",
  "canDeactivate",
  "matcher",
]);

/**
 * @description Guard prop names reserved for route guards and inheritance configuration.
 * @summary A guard cannot assign these through `props`; guards come from slot
 * decorators and inheritance is selected through the second `@uiguard`
 * argument.
 * @memberOf module:lib/engine/routes
 */
const RESERVED_GUARD_PROPS = [
  "canActivate",
  "canActivateChild",
  "canMatch",
  "canDeactivate",
  "inheritKeys",
] as const;

/** @description Effective route-key inheritance policy after applying the current guard setting. */
type InheritPolicy = ReadonlyArray<string> | true;

/**
 * @description Library access keys a route may declare in `@uipage`.
 * @summary Declared without `@uiguard`, they also join the inheritance policy of
 * the route, so the children receive them.
 * @memberOf module:lib/engine/routes
 */
const ACCESS_KEYS = [
  "blockOperations",
  "requires",
  "roles",
  "namespaces",
] as const;

/**
 * @description Route keys forwarded verbatim by the transformation.
 * @summary Reserved route fields plus the library access keys (`blockOperations`,
 * `requires`, `roles`, `namespaces`) are copied from the declaration onto the
 * output route when defined; the `@uiguard` props are applied afterwards and win.
 * Any other unconsumed key is dropped. `matcher` is read to suppress the
 * property-name path default but is never emitted (React Router has no matcher
 * field).
 * @memberOf module:lib/engine/routes
 */
const RouteReservedKeys = [
  "redirectTo",
  "pathMatch",
  "outlet",
  "canActivate",
  "canActivateChild",
  "canDeactivate",
  "canMatch",
  "canLoad",
  "resolve",
  "providers",
  "runGuardsAndResolvers",
  "title",
  "loadComponent",
  "component",
  "loadChildren",
  ...ACCESS_KEYS,
] as const;

/**
 * @description Builds the Decaf route `data` map consumed by the default page.
 * @summary Starts with caller-provided `data`, normalizes `views` and list/CRUD
 * shorthands, copies Decaf page inputs, and adds model and operation metadata.
 * Page inputs are added only when this route uses the default page; page
 * inputs win over caller data and generated keys.
 * @param {ResolvedUiRouteConfig} config - Resolved route declaration.
 * @param {string | Constructor<Model> | ModelLoader} model - Model declared on the route or its page config.
 * @param {string} fullPath - Full path used as the default page `route` input.
 * @param {string} [decoratedOperation] - Operation supplied by the model's UI decoration.
 * @return {Record<string, unknown>} Route data for the page component.
 * @function toPageProps
 * @memberOf module:lib/engine/routes
 */
function toPageProps(
  config: ResolvedUiRouteConfig,
  model: IDcfUiRouteConfig["model"],
  fullPath: string,
  decoratedOperation?: string
): Record<string, unknown> {
  const data: Record<string, unknown> = { ...(config.data ?? {}) };
  const list = config.list
    ? mergeRouteView(config.views?.list, config.list)
    : config.views?.list;
  const crud = config.crud
    ? mergeRouteView(config.views?.crud, config.crud)
    : config.views?.crud;
  const views =
    config.views !== undefined || list !== undefined || crud !== undefined
      ? { list, crud }
      : undefined;
  if (views !== undefined) data["views"] = views;
  if (config.handlers) {
    data["handlers"] = config.handlers;
  }
  if (config.showMenu !== undefined) {
    data["showMenu"] = config.showMenu;
  }
  if (config.showHeader !== undefined) {
    data["showHeader"] = config.showHeader;
  }
  if (config.title !== undefined) {
    data["title"] = config.title;
  }
  const fixedOperation = config.operation ?? decoratedOperation;
  if (fixedOperation) {
    data["operation"] = fixedOperation;
  }
  if (config.modelId !== undefined) {
    data["modelId"] = config.modelId;
  }
  if (model) {
    if (!isModelLoader(model)) {
      const modelName = RgxRenderingEngine.modelNameOf(
        model as Constructor<Model> | Model | string
      );
      if (modelName !== undefined) data["modelName"] = modelName;
    }
  }
  const usesDefaultPage =
    config.loadComponent === undefined &&
    config.component === undefined &&
    config.loadChildren === undefined &&
    config.redirectTo === undefined;
  if (usesDefaultPage) {
    // `page` props (title, size, fullscreen, route...) become same-named page
    // props; the declared path is the default `route` and `page.route` may
    // override it. `page.model` already became `modelName`.
    const pageInputs: Record<string, unknown> = { ...(config.page ?? {}) };
    delete pageInputs["model"];
    Object.assign(data, { route: absolutePath(fullPath) }, pageInputs);
  }
  return data;
}

/**
 * @description Transforms `@uiroutes`/`@uipage`/`@uiguard` metadata (or a plain
 * route array) into React route objects.
 * @summary Applies the full transformation contract: plain routes are kept with
 * the Decaf extra keys moved into `data`; decorated `@uipage` fields without a
 * `path` use their property name unless they declare a `matcher`, while an
 * explicit empty path remains empty; lazy route model loaders resolve
 * `modelName` through `resolve.modelName`; CRUD routes expand into a
 * component-less parent plus `{ index: true }`, `:operation` and
 * `:operation/:modelId` children; fixed-operation model routes stay single;
 * `views` and top-level `list`/`crud` shorthands become one merged `views` data
 * key; routes without a component get the lazy default `DecafPage` element
 * (except redirects and group parents); `@uiguard` props are spread on the
 * declaring route, its second argument selects child inheritance, and its
 * third argument or a slot decorator supplies guard callbacks. Child routes
 * copy parent values allowed by `DEFAULT_INHERIT_KEYS` and the effective
 * `inheritKeys` mode.
 * @param {UiRouteSource} source - Class decorated with `@uiroutes()` and `@uipage` fields, or a plain route array.
 * @param {IRgxRoutesOptions} [options] - Options; `pageComponent` overrides the default page.
 * @return {IRgxRouteObject[]} Expanded React route objects.
 * @throws {InternalError} When the source class is not decorated with
 * `@uiroutes()`, a `'**'` wildcard is not last at its level, a non-empty `path`
 * is duplicated at the same level, `model` is given as an instance, or
 * guard-only keys appear in `@uiguard` props.
 * @function toReactRoutes
 * @memberOf module:lib/engine/routes
 */
export function toReactRoutes(
  source: UiRouteSource,
  options: IRgxRoutesOptions = {}
): IRgxRouteObject[] {
  const configs = Array.isArray(source) ? source : uiPageConfigs(source);
  return expandLevel(configs, "", options, DEFAULT_INHERIT_KEYS);
}

/**
 * @description Copies each listed key from `from` onto `route` when `route` has no own value.
 * @summary Values are copied by reference (no clone, no array merge); `undefined`
 * counts as no value, so a child's own declaration (including `[]`) always wins.
 * @param {IRgxRouteObject} route - Route receiving inherited keys.
 * @param {IRgxRouteObject | undefined} from - Parent route object (already final).
 * @param {InheritPolicy} keys - Effective inheritance policy.
 * @function inheritRouteKeys
 * @memberOf module:lib/engine/routes
 */
function inheritRouteKeys(
  route: IRgxRouteObject,
  from: IRgxRouteObject | undefined,
  keys: InheritPolicy
): void {
  if (!from) return;
  const entries =
    keys === true
      ? Object.keys(from).filter((key) => !NEVER_INHERIT_KEYS.has(key))
      : keys;
  for (const key of entries) {
    const value = from[key];
    if (value !== undefined && route[key] === undefined) route[key] = value;
  }
}

/**
 * @description Converts a guard class into a functional guard, leaving plain
 * functions unchanged.
 * @summary A guard class is detected by a slot-named method on its prototype
 * (`typeof guard.prototype[slot] === 'function'`, true for classes and false
 * for arrow functions, async arrows and function declarations). The returned
 * function instantiates `new Guard()` per evaluation and calls its slot method
 * with the guard context. Plain guard functions pass through unchanged (same
 * reference).
 * @template K - Route guard slot name.
 * @param {K} slot - Guard slot to read from a guard class.
 * @param {NonNullable<IUiGuardSlots[K]>} guard - Guard class or functional guard.
 * @return {RgxGuardFn} A functional guard ready for the route guard boundary.
 * @function toGuardFn
 * @memberOf module:lib/engine/routes
 */
function toGuardFn<K extends GuardSlot>(
  slot: K,
  guard: NonNullable<IUiGuardSlots[K]>
): RgxGuardFn {
  if (
    typeof guard === "function" &&
    typeof (guard as unknown as { prototype?: Record<string, unknown> })
      .prototype?.[slot] === "function"
  ) {
    const ctor = guard as unknown as new () => Record<
      string,
      (context: IRgxGuardContext) => GuardOutcome
    >;
    return (context: IRgxGuardContext) => {
      const instance = new ctor();
      return instance[slot](context);
    };
  }
  return guard as unknown as RgxGuardFn;
}

/**
 * @description Reads the `@uipage` (and `@uiguard`) fields of a `@uiroutes()` class as route configs.
 * @summary Uses the `uidecorators` readers (decoration metadata, declaration
 * order). A field whose `design:type` is a React component becomes the route's
 * page; `Object` (type-only import) or no type falls back to `loadComponent` or
 * the default lazy page. Guard callbacks recorded as classes are converted to
 * functional guards through {@link toGuardFn}.
 * @param {Constructor<unknown>} source - Class decorated with `@uiroutes()`.
 * @return {ResolvedUiRouteConfig[]} One config per decorated field.
 * @throws {InternalError} When the class is not decorated with `@uiroutes()`.
 * @function uiPageConfigs
 * @memberOf module:lib/engine/routes
 */
function uiPageConfigs(
  source: Constructor<unknown>
): ResolvedUiRouteConfig[] {
  if (!uiRoutesOf(source)) {
    throw new InternalError(
      `Invalid route source: ${source?.name} is not decorated with @uiroutes().`
    );
  }
  return uiPagesOf(source).map(({ prop, config, type }) => {
    const resolved = { ...config } as ResolvedUiRouteConfig;
    if (resolved.path === undefined && resolved["matcher"] === undefined)
      resolved.path = prop;
    const guard = uiGuardOf(source, prop);
    if (guard) resolved.guard = guard;
    const activate = uiCanActivateOf(source, prop);
    const activateChild = uiCanActivateChildOf(source, prop);
    const match = uiCanMatchOf(source, prop);
    const deactivate = uiCanDeactivateOf(source, prop);
    if (activate) resolved.canActivate = [toGuardFn("canActivate", activate)];
    if (activateChild)
      resolved.canActivateChild = [toGuardFn("canActivateChild", activateChild)];
    if (match) resolved.canMatch = [toGuardFn("canMatch", match)];
    if (deactivate) resolved.canDeactivate = [toGuardFn("canDeactivate", deactivate)];
    if (
      isComponentType(type) &&
      resolved.loadComponent === undefined &&
      resolved.component === undefined
    ) {
      resolved.pageType = type;
    }
    return resolved;
  });
}

/**
 * @description Tells whether a value is a React component type.
 * @summary Functions (function and class components) and React element types
 * carrying `$$typeof` (`lazy`, `memo`, `forwardRef`) count as components;
 * `Object`, primitives, model constructors and undefined do not.
 * @param {unknown} value - Candidate component value.
 * @return {boolean} `true` when the value can be rendered as a React component.
 * @function isComponentType
 * @memberOf module:lib/engine/routes
 */
function isComponentType(
  value: unknown
): value is ComponentType<KeyValue> {
  if (typeof value === "function") {
    if (value === Object) return false;
    if (value.prototype instanceof Model) return false;
    return true;
  }
  return (
    typeof value === "object" &&
    value !== null &&
    "$$typeof" in (value as Record<string, unknown>)
  );
}

/**
 * @description Expands and validates one level of route configs.
 * @summary Validates wildcard position and model shapes, and rejects duplicate
 * non-empty paths at the same level; multiple empty paths are allowed. Then
 * transforms each config.
 * @param {IDcfUiRouteConfig[]} configs - Route configs at this level.
 * @param {string} parentPath - Full path of the parent route (empty at the root).
 * @param {IRgxRoutesOptions} options - Transformation options.
 * @param {InheritPolicy} inheritKeys - Effective inheritance policy of this level.
 * @param {IRgxRouteObject} [parent] - Parent route object (final), source of inherited keys.
 * @param {RgxGuardFn[]} [ancestors] - Ancestor `canActivateChild` guards.
 * @param {Record<string, unknown>} [parentData] - Data map inherited from a component-less parent.
 * @return {IRgxRouteObject[]} Transformed routes of this level.
 * @function expandLevel
 * @memberOf module:lib/engine/routes
 */
function expandLevel(
  configs: IDcfUiRouteConfig[],
  parentPath: string,
  options: IRgxRoutesOptions,
  inheritKeys: InheritPolicy,
  parent?: IRgxRouteObject,
  ancestors: RgxGuardFn[] = [],
  parentData?: Record<string, unknown>
): IRgxRouteObject[] {
  validateLevel(configs);
  return configs.map((config) =>
    transformRoute(
      config,
      parentPath,
      options,
      inheritKeys,
      parent,
      ancestors,
      parentData
    )
  );
}

/**
 * @description Validates one level of route configs.
 * @summary Throws an `InternalError` when a `'**'` wildcard is not the last
 * route at its level, when a non-empty `path` repeats at the same level (empty
 * paths may repeat), or when `model` is given as an instance instead of a
 * registered name, constructor or lazy loader.
 * @param {IDcfUiRouteConfig[]} configs - Route configs at this level.
 * @function validateLevel
 * @memberOf module:lib/engine/routes
 */
function validateLevel(configs: IDcfUiRouteConfig[]): void {
  const seen = new Set<string>();
  configs.forEach((config, index) => {
    const path = config.path ?? "";
    if (path === "**" && index !== configs.length - 1) {
      throw new InternalError(
        `Invalid route configuration: the wildcard route '**' must be the last route at its level (found at index ${index}).`
      );
    }
    if (path !== "" && seen.has(path)) {
      throw new InternalError(
        `Invalid route configuration: duplicate path '${path}' at the same route level.`
      );
    }
    if (path !== "") seen.add(path);
    assertValidModel(config.model);
    assertValidModel(config.page?.["model"] as IDcfUiRouteConfig["model"]);
  });
}

/**
 * @description Asserts the `model` value is a registered name, constructor or lazy loader, never an instance.
 * @summary A model instance on a route config cannot be resolved later (routes
 * need a name to look the model up), so giving one is a configuration error,
 * not a runtime surprise.
 * @param {string | Constructor<Model> | ModelLoader | undefined} model - The `model` value of a route config.
 * @throws {InternalError} When `model` is neither a string nor a function.
 * @function assertValidModel
 * @memberOf module:lib/engine/routes
 */
function assertValidModel(model: IDcfUiRouteConfig["model"] | undefined): void {
  if (model !== undefined && typeof model !== "string" && typeof model !== "function") {
    throw new InternalError(
      `Invalid route configuration: 'model' must be a registered model name (string) or a model constructor, not an instance.`
    );
  }
}

/**
 * @description Transforms a single route config into an output route object.
 * @summary Generates the `data` keys from the Decaf extras, forwards the
 * reserved route fields, expands CRUD children and declared children
 * recursively, and attaches the page element (a direct component, a
 * `React.lazy` component, a `<Navigate replace>` redirect or the lazy default
 * page) to routable leaves. The `@uiguard` keys are spread at the top level of
 * this route, after passthrough keys, so they win over the same `@uipage` key.
 * Reserved guard keys are rejected. `blockOperations` resolves as: own
 * declaration (even `[]`) -> the model's `@BlockOperations` CRUD operations
 * (only when at least one is blocked) -> inherited from `parent` -> no key.
 * Then every key allowed by the effective inheritance mode that is still
 * `undefined` on the route is copied from `parent`. A route without `@uiguard`
 * adds the access keys it declares to that list.
 * @param {ResolvedUiRouteConfig} config - The route config to transform.
 * @param {string} parentPath - Full path of the parent route.
 * @param {IRgxRoutesOptions} options - Transformation options.
 * @param {InheritPolicy} inheritKeys - Effective inheritance policy of this level.
 * @param {IRgxRouteObject} [parent] - Parent route object (final), source of inherited keys.
 * @param {RgxGuardFn[]} [ancestors] - Ancestor `canActivateChild` guards.
 * @param {Record<string, unknown>} [parentData] - Data map inherited from a component-less parent.
 * @return {IRgxRouteObject} The transformed route object.
 * @function transformRoute
 * @memberOf module:lib/engine/routes
 */
function transformRoute(
  config: ResolvedUiRouteConfig,
  parentPath: string,
  options: IRgxRoutesOptions,
  inheritKeys: InheritPolicy,
  parent?: IRgxRouteObject,
  ancestors: RgxGuardFn[] = [],
  parentData?: Record<string, unknown>
): IRgxRouteObject {
  const fullPath = joinPath(parentPath, config.path ?? "");
  const model = (config.model ?? config.page?.["model"]) as IDcfUiRouteConfig["model"];
  const modelSupport = RgxRenderingEngine.modelSupport(
    model as Constructor<Model>
  );
  const decoratedOperation = RgxRenderingEngine.getDecoratedOperation(
    model as Constructor<Model>
  );
  const modelIsLoader = isModelLoader(model);
  const modelNameResolver: (() => Promise<string>) | undefined = modelIsLoader
    ? () => (model as ModelLoader)().then((constructor) => constructor.name)
    : undefined;
  const isCrud =
    config.isCrud ??
    (!!model &&
      !config.operation &&
      !decoratedOperation &&
      (modelSupport === undefined || !modelSupport.form || modelSupport.list));

  const generatedData = toPageProps(config, model, fullPath, decoratedOperation);

  const route: IRgxRouteObject = { path: config.path };
  for (const key of RouteReservedKeys) {
    const value = config[key];
    if (value !== undefined)
      (route as Record<string, unknown>)[key] = value;
  }
  if (modelNameResolver)
    route.resolve = { ...route.resolve, modelName: modelNameResolver };
  if (config.menu) {
    route.menu = config.menu;
  }
  const guardProps = (config.guard?.props ?? {}) as Record<string, unknown>;
  for (const key of RESERVED_GUARD_PROPS) {
    if (Object.prototype.hasOwnProperty.call(guardProps, key)) {
      throw new InternalError(
        `Invalid @uiguard props: '${key}' is reserved; use a slot decorator or the second inheritKeys argument.`
      );
    }
  }
  for (const [key, value] of Object.entries(guardProps)) {
    if (value !== undefined)
      (route as Record<string, unknown>)[key] = value;
  }
  if (model && route["blockOperations"] === undefined) {
    const blocked = modelBlockedOperations(model);
    if (blocked.length) route["blockOperations"] = blocked;
  }
  const guardInheritKeys = config.guard
    ? config.guard.inheritKeys
    : ACCESS_KEYS.filter((key) => config[key] !== undefined);
  const effectiveInheritKeys: InheritPolicy =
    guardInheritKeys === false
      ? []
      : guardInheritKeys === true
        ? true
        : Array.isArray(guardInheritKeys)
          ? inheritKeys === true
            ? true
            : [...new Set([...inheritKeys, ...guardInheritKeys])]
          : inheritKeys;
  inheritRouteKeys(route, parent, effectiveInheritKeys);
  const blockOperations = route["blockOperations"];
  let data = generatedData;
  if (blockOperations !== undefined) data["blockOperations"] = blockOperations;
  if (parentData) data = { ...parentData, ...data };
  if (Object.keys(data).length) {
    route.data = data;
  }
  const guards = deriveGuards(route);
  if (guards) route.guards = guards;

  const childAncestors = guards?.canActivateChild
    ? [...ancestors, guards.canActivateChild]
    : ancestors;
  const ownsComponent =
    config.component !== undefined ||
    config.loadChildren !== undefined ||
    config.redirectTo !== undefined ||
    (!isCrud && config.loadComponent !== undefined);

  const children: IRgxRouteObject[] = [];
  if (isCrud) {
    children.push(
      ...crudChildRoutes(
        config,
        options,
        route,
        effectiveInheritKeys,
        childAncestors
      )
    );
  }
  if (config.children !== undefined) {
    const childConfigs = Array.isArray(config.children)
      ? config.children
      : uiPageConfigs(config.children);
    children.push(
      ...expandLevel(
        childConfigs,
        fullPath,
        options,
        effectiveInheritKeys,
        route,
        childAncestors,
        ownsComponent ? undefined : route.data
      )
    );
  }
  if (children.length) {
    route.children = children;
    if (isCrud) delete route["loadComponent"];
  }

  const isRedirect = config.redirectTo !== undefined;
  const hasOwnComponent =
    route["loadComponent"] !== undefined ||
    route["component"] !== undefined ||
    route["loadChildren"] !== undefined;
  const isGroupParent = route.children !== undefined && !hasOwnComponent;
  if (isRedirect) {
    route.element = createElement(Navigate, {
      replace: true,
      to: config.redirectTo as string,
    });
  } else if (hasOwnComponent) {
    const component = isComponentType(route["component"])
      ? route["component"]
      : typeof route["loadComponent"] === "function"
        ? lazyComponent(route["loadComponent"] as () => unknown)
        : undefined;
    if (component) route.element = createPageElement(route, component, ancestors);
  } else if (!isGroupParent) {
    const component =
      config.pageType ??
      options.pageComponent ??
      lazyDefaultPage();
    route.element = createPageElement(route, component, ancestors);
  }
  return route;
}

/**
 * @description Derives the functional guard slots from a route's effective top-level slot keys.
 * @summary Reads `canActivate`, `canActivateChild`, `canMatch` and `canDeactivate`
 * (single function or one-element array), converting guard classes and leaving
 * plain functions by reference. Returns `undefined` when no slot is present.
 * @param {IRgxRouteObject} route - Route whose slot keys were already resolved and inherited.
 * @return {IRgxRouteGuards | undefined} Functional guard slots, when any is present.
 * @function deriveGuards
 * @memberOf module:lib/engine/routes
 */
function deriveGuards(
  route: IRgxRouteObject
): IRgxRouteGuards | undefined {
  const guards: IRgxRouteGuards = {};
  for (const slot of GUARD_SLOTS) {
    const value = route[slot];
    if (value === undefined) continue;
    const candidate = Array.isArray(value) ? value[0] : value;
    if (typeof candidate !== "function") continue;
    guards[slot] = toGuardFn(slot, candidate as NonNullable<IUiGuardSlots[typeof slot]>);
  }
  return Object.keys(guards).length ? guards : undefined;
}

/**
 * @description Merges one shorthand view over its matching `views` entry.
 * @summary Shorthand fields override matching base fields; when either view has
 * `props`, their properties are shallow-merged with shorthand props taking
 * precedence.
 * @param {IDcfUiRouteView | undefined} base - View declared under `views`.
 * @param {IDcfUiRouteView} shorthand - Top-level list or CRUD shorthand.
 * @return {IDcfUiRouteView} The merged view configuration.
 * @function mergeRouteView
 * @memberOf module:lib/engine/routes
 */
function mergeRouteView(
  base: IDcfUiRouteView | undefined,
  shorthand: IDcfUiRouteView
): IDcfUiRouteView {
  return {
    ...base,
    ...shorthand,
    ...(base?.props || shorthand.props
      ? { props: { ...base?.props, ...shorthand.props } }
      : {}),
  };
}

/**
 * @description Builds the three CRUD children of a model-driven route.
 * @summary The list child (`index: true`), `:operation` (create) and
 * `:operation/:modelId` (read/update/delete), each carrying the route's page
 * component element, the parent's data map, the CRUD parent's inherited values
 * and its model-name resolver. Other `@uiguard` keys stay on the CRUD parent only.
 * @param {ResolvedUiRouteConfig} config - The CRUD route config.
 * @param {IRgxRoutesOptions} options - Transformation options.
 * @param {IRgxRouteObject} parent - The CRUD parent route object (final).
 * @param {InheritPolicy} inheritKeys - Effective inheritance policy.
 * @param {RgxGuardFn[]} ancestors - Ancestor `canActivateChild` guards.
 * @return {IRgxRouteObject[]} The three child routes.
 * @function crudChildRoutes
 * @memberOf module:lib/engine/routes
 */
function crudChildRoutes(
  config: ResolvedUiRouteConfig,
  options: IRgxRoutesOptions,
  parent: IRgxRouteObject,
  inheritKeys: InheritPolicy,
  ancestors: RgxGuardFn[]
): IRgxRouteObject[] {
  const component =
    (isComponentType(config.component) ? config.component : undefined) ??
    (typeof config.loadComponent === "function"
      ? lazyComponent(config.loadComponent as () => unknown)
      : undefined) ??
    config.pageType ??
    options.pageComponent ??
    lazyDefaultPage();
  const segments = ["", ":operation", ":operation/:modelId"];
  return segments.map((segment) => {
    const child: IRgxRouteObject = segment
      ? { path: segment }
      : { index: true };
    inheritRouteKeys(child, parent, inheritKeys);
    if (parent.resolve !== undefined)
      child.resolve = { ...parent.resolve };
    if (parent.data !== undefined) child.data = parent.data;
    const guards = deriveGuards(child);
    if (guards) child.guards = guards;
    child.element = createPageElement(
      child,
      component,
      ancestors
    );
    return child;
  });
}

/**
 * @description Lists the CRUD operations a model blocks through `@BlockOperations`.
 * @summary Resolves a registered model name (or takes the constructor as is) and
 * keeps every CRUD operation for which `isOperationBlocked` is true. An
 * unresolvable model never throws: it logs a warning and yields no blocked
 * operation.
 * @param {NonNullable<IDcfUiRouteConfig["model"]>} model - Registered model name or constructor.
 * @return {string[]} Blocked CRUD operations, in create/read/update/delete order.
 * @function modelBlockedOperations
 * @memberOf module:lib/engine/routes
 */
function modelBlockedOperations(
  model: NonNullable<IDcfUiRouteConfig["model"]>
): string[] {
  const ctor = (
    typeof model === "string" ? Model.get(model) : model
  ) as Constructor | undefined;
  if (!ctor) {
    getLogger(modelBlockedOperations).warn(
      `Route model '${String(model)}' is not registered; its @BlockOperations were not applied to the route.`
    );
    return [];
  }
  return CrudOperationRoles.filter((operation) =>
    isOperationBlocked(ctor as Constructor<Model>, operation)
  );
}

/**
 * @description Module specifier of the lazy default `DecafPage`.
 * @summary Uses the CommonJS specifier when the running bundle is the CJS build
 * so the runtime import resolves the emitted file.
 * @memberOf module:lib/engine/routes
 */
const DEFAULT_PAGE_MODULE = "../components/page/DecafPage.js";

/** @description Runtime specifier for the lazy default `DecafPage` import. */
function defaultPageModuleSpecifier(): string {
  return typeof __filename !== "undefined" && __filename.endsWith(".cjs")
    ? DEFAULT_PAGE_MODULE.replace(/\.js$/, ".cjs")
    : DEFAULT_PAGE_MODULE;
}

/** @description Cached React.lazy component of the library default page. */
let defaultPageComponent: ComponentType<KeyValue> | undefined;

/**
 * @description Lazy component of the library's default `DecafPage`.
 * @summary Dynamic `import()` keeps the page out of the main bundle and out of
 * the engine's static import graph (no module-evaluation cycle).
 * @return {ComponentType<KeyValue>} The cached `React.lazy` page component.
 * @function lazyDefaultPage
 * @memberOf module:lib/engine/routes
 */
function lazyDefaultPage(): ComponentType<KeyValue> {
  if (!defaultPageComponent) {
    defaultPageComponent = lazy(() =>
      import(defaultPageModuleSpecifier()).then((mod) => {
        const loaded = mod as {
          DecafPage?: ComponentType<KeyValue>;
          default?: ComponentType<KeyValue>;
        };
        return { default: (loaded.DecafPage ?? loaded.default) as ComponentType<KeyValue> };
      })
    ) as unknown as ComponentType<KeyValue>;
  }
  return defaultPageComponent;
}

/**
 * @description Wraps a lazy component loader into a `React.lazy` component.
 * @summary Accepts loaders returning the component directly or a module with a
 * `default` export.
 * @param {() => unknown} loader - Lazy component loader.
 * @return {ComponentType<KeyValue>} A `React.lazy` component for the loaded page.
 * @function lazyComponent
 * @memberOf module:lib/engine/routes
 */
function lazyComponent(loader: () => unknown): ComponentType<KeyValue> {
  return lazy(() =>
    Promise.resolve(loader()).then((loaded) => {
      const value = loaded as
        | ComponentType<KeyValue>
        | { default?: ComponentType<KeyValue> };
      const component =
        typeof value === "function"
          ? value
          : (value as { default?: ComponentType<KeyValue> })?.default;
      return { default: component as ComponentType<KeyValue> };
    })
  ) as unknown as ComponentType<KeyValue>;
}

/**
 * @description Creates the element for a routable route.
 * @summary Routes with guards or a lazy model-name resolver are wrapped in the
 * route guard boundary; plain routes render the component directly with the
 * route data map as props.
 * @param {IRgxRouteObject} route - Finalized route object.
 * @param {ComponentType<KeyValue>} component - Page component to render.
 * @param {RgxGuardFn[]} ancestors - Ancestor `canActivateChild` guards.
 * @return {ReactElement} The route element.
 * @function createPageElement
 * @memberOf module:lib/engine/routes
 */
function createPageElement(
  route: IRgxRouteObject,
  component: ComponentType<KeyValue>,
  ancestors: RgxGuardFn[]
): ReactElement {
  const props = (route.data ?? {}) as KeyValue;
  const hasGuards =
    route.guards !== undefined && Object.keys(route.guards).length > 0;
  const hasResolver = typeof route.resolve?.["modelName"] === "function";
  if (!hasGuards && !hasResolver && ancestors.length === 0) {
    return createElement(component, props);
  }
  return createElement(RgxRouteGuardBoundary, {
    route,
    ancestors,
    component,
    props,
  });
}

/** @description State of the route guard boundary evaluation. */
interface IGuardBoundaryState {
  status: "pending" | "allowed" | "denied" | "redirect";
  to?: string;
  modelName?: string;
  locationKey?: string;
}

/**
 * @description Router contexts captured for the settled location.
 * @summary Keeps the rendered page bound to the location its access was
 * granted for while a later location's guards are still evaluating.
 */
interface IGuardBoundarySnapshot {
  locationContext: ContextType<typeof UNSAFE_LocationContext>;
  routeContext: ContextType<typeof UNSAFE_RouteContext>;
}

/** @description Props of the route guard boundary element. */
interface IRgxGuardBoundaryProps {
  route: IRgxRouteObject;
  ancestors?: RgxGuardFn[];
  component: ComponentType<KeyValue>;
  props: KeyValue;
}

/**
 * @description Builds the URL string of a location.
 * @param {{ pathname: string; search: string; hash: string }} location - Router location.
 * @return {string} Pathname, search and hash combined.
 * @function locationUrl
 * @memberOf module:lib/engine/routes
 */
function locationUrl(location: {
  pathname: string;
  search: string;
  hash: string;
}): string {
  return `${location.pathname}${location.search}${location.hash}`;
}

/**
 * @description Route guard boundary wrapping a generated route element.
 * @summary Evaluates `canActivate`, ancestor `canActivateChild` and `canMatch`
 * before rendering the page element (a string result renders
 * `<Navigate replace to>` and `false` renders nothing), resolves the lazy model
 * `resolve.modelName` loader after the guards pass, and evaluates
 * `canDeactivate` when the location leaves the route, restoring the previous
 * location when denied. Re-evaluating guards on a later location keeps the
 * current rendered page mounted, bound to the settled location and params,
 * until the new outcome settles.
 * @param {IRgxGuardBoundaryProps} props - Boundary props.
 * @return {ReactElement | null} The guarded page element, redirect or nothing.
 * @function RgxRouteGuardBoundary
 * @memberOf module:lib/engine/routes
 */
function RgxRouteGuardBoundary(
  props: IRgxGuardBoundaryProps
): ReactElement | null {
  const { route, ancestors = [], component, props: pageProps } = props;
  const location = useLocation();
  const params = useParams();
  const navigate = useNavigate();
  const locationContext = useContext(UNSAFE_LocationContext);
  const routeContext = useContext(UNSAFE_RouteContext);
  const services: RgxServices = useRgxServices();
  const guards = route.guards ?? {};
  const resolver = route.resolve?.["modelName"];
  const resolverFn =
    typeof resolver === "function"
      ? (resolver as () => Promise<string>)
      : undefined;
  const activationGuards: RgxGuardFn[] = [
    ...(guards.canActivate ? [guards.canActivate] : []),
    ...ancestors,
    ...(guards.canMatch ? [guards.canMatch] : []),
  ];
  const needsActivation = activationGuards.length > 0 || !!resolverFn;
  const locationKey = locationUrl(location);
  const [state, setState] = useState<IGuardBoundaryState>(() =>
    needsActivation ? { status: "pending" } : { status: "allowed", locationKey }
  );
  const settledRef = useRef<IGuardBoundarySnapshot | undefined>(undefined);

  const latestRef = useRef({ location, params, services, route });
  latestRef.current = { location, params, services, route };

  useEffect(() => {
    if (!needsActivation) return;
    let cancelled = false;
    const context: IRgxGuardContext = {
      route,
      params: params as Record<string, string | undefined>,
      url: locationKey,
      data: route.data ?? {},
      services,
    };
    (async () => {
      for (const guard of activationGuards) {
        let outcome: GuardOutcome;
        try {
          outcome = await guard(context);
        } catch (error) {
          getLogger(RgxRouteGuardBoundary).error(
            `Route guard for '${route.path ?? "index"}' failed: ${String(error)}`
          );
          outcome = false;
        }
        if (cancelled) return;
        if (typeof outcome === "string") {
          setState({ status: "redirect", to: outcome });
          return;
        }
        if (!outcome) {
          setState({ status: "denied" });
          return;
        }
      }
      let modelName: string | undefined;
      if (resolverFn) {
        try {
          modelName = await resolverFn();
        } catch (error) {
          getLogger(RgxRouteGuardBoundary).error(
            `Route model resolver for '${route.path ?? "index"}' failed: ${String(error)}`
          );
          if (cancelled) return;
          setState({ status: "denied" });
          return;
        }
        if (cancelled) return;
      }
      settledRef.current = { locationContext, routeContext };
      setState({ status: "allowed", modelName, locationKey });
    })();
    return () => {
      cancelled = true;
    };
  }, [locationKey, route]);

  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const guard = route.guards?.canDeactivate;
      if (!guard) return;
      // Deferred so a StrictMode simulated remount cancels the check; a real
      // unmount evaluates canDeactivate and restores the previous location.
      Promise.resolve().then(() => {
        if (mountedRef.current) return;
        const latest = latestRef.current;
        const context: IRgxGuardContext = {
          route,
          params: latest.params as Record<string, string | undefined>,
          url: locationUrl(latest.location),
          data: route.data ?? {},
          services: latest.services,
        };
        Promise.resolve()
          .then(() => guard(context))
          .then((outcome) => {
            if (outcome === false) {
              navigate(locationUrl(latest.location), { replace: true });
            } else if (typeof outcome === "string") {
              navigate(outcome, { replace: true });
            }
          })
          .catch((error) => {
            getLogger(RgxRouteGuardBoundary).error(
              `Route deactivation guard for '${route.path ?? "index"}' failed: ${String(error)}`
            );
          });
      });
    };
  }, []);

  if (state.status === "pending") return null;
  if (state.status === "denied") return null;
  if (state.status === "redirect") {
    return createElement(Navigate, {
      replace: true,
      to: state.to as string,
    });
  }
  const mergedProps =
    state.modelName !== undefined
      ? { ...pageProps, modelName: state.modelName }
      : pageProps;
  const stale =
    needsActivation &&
    state.status === "allowed" &&
    state.locationKey !== locationKey;
  const settled = stale ? settledRef.current : undefined;
  const page = createElement(component, mergedProps);
  const locationValue = settled ? settled.locationContext : locationContext;
  const routeValue = settled ? settled.routeContext : routeContext;
  return createElement(
    UNSAFE_LocationContext.Provider,
    { value: locationValue },
    createElement(UNSAFE_RouteContext.Provider, { value: routeValue }, page)
  );
}

/**
 * @description Renders generated route objects as React Router `<Route>` elements.
 * @summary Emits `<Route>` elements with `path`, `index` (when true), `element`
 * and recursive children, consumable inside `IonRouterOutlet` or `<Routes>`.
 * @param {IRgxRouteObject[]} routes - Route objects produced by {@link toReactRoutes}.
 * @return {ReactElement[]} React Router `<Route>` elements.
 * @function renderReactRoutes
 * @memberOf module:lib/engine/routes
 */
export function renderReactRoutes(
  routes: IRgxRouteObject[]
): ReactElement[] {
  const RouteComponent = Route as unknown as ComponentType<KeyValue>;
  return routes.map((route, index) => {
    const props: KeyValue = {
      key: route.path ?? (route.index ? `index-${index}` : `route-${index}`),
    };
    if (route.path !== undefined) props.path = route.path;
    if (route.index) props.index = true;
    if (route.element !== undefined) props.element = route.element;
    const children = route.children?.length
      ? renderReactRoutes(route.children)
      : undefined;
    return createElement(RouteComponent, props, children);
  });
}

/**
 * @description Joins a parent path segment with a child path segment.
 * @summary Empty segments are skipped so root routes and nested children both
 * resolve correctly.
 * @param {string} parent - Parent path.
 * @param {string} child - Child path segment.
 * @return {string} The joined path.
 * @function joinPath
 * @memberOf module:lib/engine/routes
 */
function joinPath(parent: string, child: string): string {
  if (!child) return parent;
  if (!parent) return child;
  return `${parent}/${child}`;
}

/**
 * @description Renders a full route path as an absolute path.
 * @summary Prefixes a leading slash, normalizing away any existing one.
 * @param {string} fullPath - Full route path (no leading slash required).
 * @return {string} The absolute path (`/Categories`).
 * @function absolutePath
 * @memberOf module:lib/engine/routes
 */
export function absolutePath(fullPath: string): string {
  return `/${fullPath.replace(/^\/+/, "")}`;
}
