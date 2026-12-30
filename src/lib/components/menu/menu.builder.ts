/**
 * @module lib/components/menu/menu.builder
 * @description Route table transformation logic for navigation menus.
 * @summary Converts Decaf route tables into nested {@link IDcfMenuItem} trees,
 * omitting routes that cannot produce menu items, generating absolute URLs and
 * eliminating duplicate route destinations.
 */
import { CrudOperationRoles } from "../../utils/constants.js";

/**
 * @description Menu metadata declared on a route configuration.
 * @interface IDcfRouteOptionsMenu
 * @memberOf module:lib/components/menu/menu.builder
 */
export interface IDcfRouteOptionsMenu {
  /** @description Visible item label; defaults to the route path. */
  label?: string;
  /** @description Optional icon identifier displayed beside the label. */
  icon?: string;
  /** @description Optional semantic color assigned to the item. */
  color?: string;
  /** @description Route segment prefixes that mark the item active. */
  activeWhen?: string[];
  /** @description Whether the item renders inside the menu footer area. */
  footer?: boolean;
  /** @description Whether the item renders as a non-navigable separator group. */
  separator?: boolean;
}

/**
 * @description Route entry accepted by {@link builMenu} and {@link filterRoutes}.
 * @summary Carries the path, optional redirect, nested children and menu metadata; extra
 * keys such as `component`, `data` or generated route fields are accepted and ignored.
 * @interface IDcfRouteOptions
 * @memberOf module:lib/components/menu/menu.builder
 */
export interface IDcfRouteOptions {
  /** @description Route path segment (or absolute path). */
  path?: string;
  /** @description Redirect target; a route with a redirect never yields a menu item. */
  redirectTo?: unknown;
  /** @description Nested child routes. */
  children?: IDcfRouteOptions[];
  /** @description Menu metadata for this route. */
  menu?: IDcfRouteOptionsMenu;
  /** @description Additional route keys. */
  [key: string]: unknown;
}

/**
 * @description Navigation menu item built from a route or supplied explicitly.
 * @summary Rendered by `DecafMenuList` as a leaf link, dropdown button or separator.
 * @interface IDcfMenuItem
 * @memberOf module:lib/components/menu/menu.builder
 */
export interface IDcfMenuItem {
  /** @description Visible text or translation key for the menu item. */
  label: string;
  /** @description Optional accessible title or tooltip text. */
  title?: string;
  /** @description Optional navigation URL opened by the menu item. */
  url?: string;
  /** @description Optional icon identifier displayed beside the label. */
  icon?: string;
  /** @description Optional semantic color assigned to the item. */
  color?: string;
  /** @description Optional nested menu entries. */
  children?: IDcfMenuItem[];
  /** @description Whether the item is rendered as a section separator. */
  separator?: boolean;
  /** @description Route segment prefixes that mark the item active. */
  activeWhen?: string[];
  /** @description Whether nested menu entries are initially expanded. */
  expanded?: boolean;
  /** @description Whether the item renders inside the menu footer area. */
  footer?: boolean;
}

/**
 * @description Predicate deciding whether a route enters the menu.
 * @summary Receives each route in pre-order; returning `false` removes the route and its
 * whole subtree. May return a promise.
 * @typedef {function(IDcfRouteOptions): (boolean | Promise<boolean>)} MenuFilterHandler
 * @memberOf module:lib/components/menu/menu.builder
 */
export type MenuFilterHandler = (
  route: IDcfRouteOptions
) => boolean | Promise<boolean>;

/**
 * @description Transforms already-filtered routes into a menu tree.
 * @summary Replaces the default {@link builMenu} builder. May return a promise.
 * @typedef {function(IDcfRouteOptions[]): (IDcfMenuItem[] | Promise<IDcfMenuItem[]>)} MenuBuildHandler
 * @memberOf module:lib/components/menu/menu.builder
 */
export type MenuBuildHandler = (
  routes: IDcfRouteOptions[]
) => IDcfMenuItem[] | Promise<IDcfMenuItem[]>;

/**
 * @description Subscription hook invoked when the menu mounts or the handler changes.
 * @summary Receives the menu's `refresh` callback and may return a teardown function invoked
 * on unmount.
 * @typedef {function(function(): Promise<void>): (void | (() => void))} MenuRefreshHandler
 * @memberOf module:lib/components/menu/menu.builder
 */
export type MenuRefreshHandler = (
  refresh: () => Promise<void>
) => void | (() => void);

/**
 * @description Filters routes recursively without mutating the router configuration.
 * @summary A denied route and its whole subtree are removed. Allowed routes are shallow
 * copies with filtered children when children were present.
 * @param {IDcfRouteOptions[]} routes - Routes to filter.
 * @param {MenuFilterHandler} filter - Predicate evaluated for each route.
 * @return {Promise<IDcfRouteOptions[]>} Filtered routes.
 * @function filterRoutes
 * @memberOf module:lib/components/menu/menu.builder
 */
export async function filterRoutes(
  routes: IDcfRouteOptions[],
  filter: MenuFilterHandler
): Promise<IDcfRouteOptions[]> {
  const filtered: IDcfRouteOptions[] = [];
  for (const route of routes) {
    if (!(await filter(route))) {
      continue;
    }
    const copy: IDcfRouteOptions = { ...route };
    if (route.children) {
      copy.children = await filterRoutes(route.children, filter);
    }
    filtered.push(copy);
  }
  return filtered;
}

/**
 * @description Checks whether a route is excluded from the menu.
 * @summary Excludes wildcard routes (`**`), redirect routes (`redirectTo`) and any route
 * whose path segments start with `:` (route parameters) or match a standard CRUD
 * operation key.
 * @param {IDcfRouteOptions} route - Route to evaluate.
 * @return {boolean} `true` when the route must be omitted from navigation.
 * @function isRouteExcluded
 * @memberOf module:lib/components/menu/menu.builder
 */
function isRouteExcluded(route: IDcfRouteOptions): boolean {
  if (route.path === "**" || route.redirectTo !== undefined) {
    return true;
  }
  if (!route.path) {
    return false;
  }
  const segments = route.path.split("/").filter(Boolean);
  return segments.some(
    (segment) =>
      segment.startsWith(":") ||
      (CrudOperationRoles as readonly string[]).includes(segment)
  );
}

/**
 * @description Builds a nested menu item tree from a route configuration.
 * @summary Recursively walks a pre-filtered route array, omitting routes that cannot
 * produce menu items, resolving absolute URL paths, handling transparent routing parents
 * and producing a hierarchical item array ready for rendering. Routes without `menu`
 * promote their menu children to the parent level; a menu route with menu children
 * defaults to a separator unless `menu.separator` is `false`; duplicate URLs keep the
 * first declared item while separators without a URL all survive.
 * @param {IDcfRouteOptions[]} routes - Routes to transform.
 * @return {Promise<IDcfMenuItem[]>} Hierarchical menu items.
 * @function builMenu
 * @memberOf module:lib/components/menu/menu.builder
 * @example
 * ```typescript
 * const routes = await filterRoutes(table, (route) => route.path !== "admin");
 * const items = await builMenu(routes);
 * ```
 */
export async function builMenu(
  routes: IDcfRouteOptions[]
): Promise<IDcfMenuItem[]> {
  const seenUrls = new Set<string>();

  async function processRoutes(
    routeList: IDcfRouteOptions[],
    ancestorSegments: string[]
  ): Promise<IDcfMenuItem[]> {
    const items: IDcfMenuItem[] = [];

    for (const route of routeList) {
      if (isRouteExcluded(route)) {
        continue;
      }

      const currentSegments = route.path
        ? route.path.split("/").filter(Boolean)
        : [];
      const allSegments = [...ancestorSegments, ...currentSegments];

      if (route.menu) {
        const label = route.menu.label ?? route.path ?? "";

        let children: IDcfMenuItem[] | undefined;
        if (route.children && route.children.length > 0) {
          const processedChildren = await processRoutes(
            route.children,
            allSegments
          );
          if (processedChildren.length > 0) {
            children = processedChildren;
          }
        }

        const isSeparator = route.menu.separator ?? Boolean(children?.length);
        const isLeaf = !isSeparator && (!children || children.length === 0);
        let url: string | undefined;

        if (isLeaf) {
          url = allSegments.length > 0 ? "/" + allSegments.join("/") : "/";
          if (seenUrls.has(url)) {
            continue;
          }
          seenUrls.add(url);
        }

        const item: IDcfMenuItem = { label };
        if (url !== undefined) item.url = url;
        if (isSeparator) item.separator = true;
        if (children) item.children = children;
        if (route.menu.icon !== undefined) item.icon = route.menu.icon;
        if (route.menu.color !== undefined) item.color = route.menu.color;
        if (route.menu.activeWhen !== undefined)
          item.activeWhen = route.menu.activeWhen;
        if (route.menu.footer !== undefined) item.footer = route.menu.footer;

        items.push(item);
      } else if (route.children && route.children.length > 0) {
        const children = await processRoutes(route.children, allSegments);
        items.push(...children);
      }
    }

    return items;
  }

  return processRoutes(routes, []);
}
