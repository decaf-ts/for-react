/**
 * @module demo/components/RouteSync
 * @description Demo-side bridge from the React Router location to the shared menu service.
 * @summary Watches `useLocation` inside `IonReactRouter`, matches the active route branch from
 * the generated route objects and pushes its `data`/`params` to
 * `RgxMenuService.setRouteSnapshot`, then publishes the translated `data.title` through
 * `RgxMenuService.setPageTitle`. The login route's `showMenu: false`/`showHeader: false`
 * flags therefore hide the shell chrome and restoring any other route brings it back.
 */
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { IRgxRouteObject } from "../../src/lib";
import { useRgxServices } from "../../src/lib";

/**
 * @description Matches one route pattern against the active pathname.
 * @summary Supports static segments, `:param` captures and the `*`/`**` wildcards.
 * @param {string} pattern - Full route path (leading slash optional).
 * @param {string} pathname - Active location pathname.
 * @return {Record<string, string> | null} Captured params, or `null` when no match.
 * @function matchRoutePath
 * @memberOf module:demo/components/RouteSync
 */
function matchRoutePath(
  pattern: string,
  pathname: string,
  prefixOnly = false
): Record<string, string> | null {
  if (pattern === "**" || pattern === "*") return {};
  const patternParts = pattern.split("/").filter(Boolean);
  const pathParts = pathname.split("/").filter(Boolean);
  if (
    prefixOnly
      ? pathParts.length < patternParts.length
      : patternParts.length !== pathParts.length
  ) {
    return null;
  }
  const params: Record<string, string> = {};
  for (let index = 0; index < patternParts.length; index += 1) {
    const expected = patternParts[index];
    const actual = pathParts[index];
    if (expected.startsWith(":")) {
      params[expected.slice(1)] = decodeURIComponent(actual);
    } else if (expected !== actual) {
      return null;
    }
  }
  return params;
}

/** @description Matched branch of the active route. */
interface IRouteBranch {
  route: IRgxRouteObject;
  params: Record<string, string>;
  chain: IRgxRouteObject[];
}

/**
 * @description Joins a parent route path with a child path segment.
 * @param {string} parent - Parent full path.
 * @param {string | undefined} child - Child path segment.
 * @return {string} The joined path.
 * @function joinRoutePath
 * @memberOf module:demo/components/RouteSync
 */
function joinRoutePath(parent: string, child: string | undefined): string {
  if (!child) return parent;
  return parent ? `${parent}/${child}` : child;
}

/**
 * @description Finds the active route branch among the generated route objects.
 * @summary Walks routes in declaration order; a wildcard route matches only when no earlier
 * route matched, and nested routes recurse into their children.
 * @param {IRgxRouteObject[]} routes - Route objects to search.
 * @param {string} pathname - Active location pathname.
 * @param {IRgxRouteObject[]} [ancestors] - Ancestor chain collected so far.
 * @param {string} [parentPath] - Full path of the parent route.
 * @return {IRouteBranch | undefined} The matched branch, or `undefined`.
 * @function findRouteBranch
 * @memberOf module:demo/components/RouteSync
 */
function findRouteBranch(
  routes: IRgxRouteObject[],
  pathname: string,
  ancestors: IRgxRouteObject[] = [],
  parentPath = ""
): IRouteBranch | undefined {
  for (const route of routes) {
    const fullPath = joinRoutePath(parentPath, route.path);
    if (
      (route.path === "**" || route.path === "*") &&
      !route.children?.length
    ) {
      return { route, params: {}, chain: [...ancestors, route] };
    }
    if (route.children?.length) {
      const prefixParams = matchRoutePath(fullPath, pathname, true);
      if (!prefixParams) continue;
      const child = findRouteBranch(
        route.children,
        pathname,
        [...ancestors, route],
        fullPath
      );
      if (child) return { ...child, params: { ...prefixParams, ...child.params } };
      const ownParams = matchRoutePath(fullPath, pathname);
      if (route.element !== undefined && ownParams) {
        return { route, params: ownParams, chain: [...ancestors, route] };
      }
      continue;
    }
    const params = matchRoutePath(fullPath, pathname);
    if (!params) continue;
    return { route, params, chain: [...ancestors, route] };
  }
  return undefined;
}

/**
 * @description Builds the menu-service snapshot for a matched branch.
 * @summary Walks root to leaf so the service's later-defined-wins rule keeps the leaf flags.
 * @param {IRouteBranch} branch - Matched route branch.
 * @return {object} The root snapshot node.
 * @function toRouteSnapshot
 * @memberOf module:demo/components/RouteSync
 */
function toRouteSnapshot(branch: IRouteBranch): {
  data?: Record<string, unknown>;
  params?: Record<string, unknown>;
  children?: Array<ReturnType<typeof toRouteSnapshot>>;
} {
  const nodes = branch.chain.map((route, index) => ({
    data: route.data,
    params: index === branch.chain.length - 1 ? branch.params : {},
    children: [] as Array<ReturnType<typeof toRouteSnapshot>>,
  }));
  for (let index = nodes.length - 2; index >= 0; index -= 1) {
    nodes[index].children = [nodes[index + 1]];
  }
  return nodes[0];
}

/**
 * @description Route snapshot synchronizer rendered inside the app router.
 * @summary Renders nothing; on mount and on every location change it resolves the active route
 * branch and calls `RgxMenuService.setRouteSnapshot` with the root-to-leaf branch and
 * `RgxMenuService.setPageTitle` with the translated `data.title`. A location that matches no
 * route resets the snapshot so the shell chrome defaults back to visible.
 * @param {{ routes: IRgxRouteObject[] }} props - Route objects produced by `toReactRoutes`.
 * @return {null} Always null.
 * @function RouteSync
 * @memberOf module:demo/components/RouteSync
 * @example
 * ```tsx
 * <RouteSync routes={routes} />
 * ```
 */
export function RouteSync({
  routes,
}: {
  routes: IRgxRouteObject[];
}): null {
  const location = useLocation();
  const navigate = useNavigate();
  const { menu, translate } = useRgxServices();
  const locationKey = `${location.pathname}${location.search}${location.hash}`;

  useEffect(() => {
    if (location.pathname.length > 1 && location.pathname.endsWith("/")) {
      navigate(
        `${location.pathname.replace(/\/+$/, "")}${location.search}${location.hash}`,
        { replace: true }
      );
    }
  }, [location.pathname, location.search, location.hash, navigate]);

  useEffect(() => {
    const branch = findRouteBranch(routes, location.pathname);
    menu.setRouteSnapshot(
      branch ? toRouteSnapshot(branch) : { data: undefined, params: {}, children: [] }
    );
    const titleKey = String(branch?.route.data?.title ?? "");
    menu.setPageTitle(translate.instant(titleKey));
  }, [locationKey, location.pathname, routes, menu, translate]);

  return null;
}
