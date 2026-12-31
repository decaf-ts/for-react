import React from "react";
import { IonApp, IonRouterOutlet } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import {
  DecafShell,
  ShellMenu,
  ShellModel,
  renderReactRoutes,
  toReactRoutes,
  type IDcfRouteOptions,
  type IRgxRouteObject,
} from "../src/lib";
import { AppRoutes } from "./AppRoutes";
import { AppMenuFooter } from "./components/AppMenuFooter";
import { PageShell } from "./components/PageShell";
import { RouteSync } from "./components/RouteSync";

/**
 * @description Demo route objects transformed once from {@link AppRoutes} and shared by the
 * shell menu and the router outlet.
 * @summary Ionic 9.1's `IonRouterOutlet` matches absolute React Router paths, while
 * `toReactRoutes` keeps the declared relative segments; leading slashes are added before
 * rendering and the `**` not-found pattern becomes React Router's `*` wildcard.
 */
const routes = toReactRoutes(AppRoutes).map((route) => ({
  ...route,
  path:
    route.path === ""
      ? "/"
      : route.path === "**"
        ? "*"
        : route.path
          ? `/${route.path}`
          : route.path,
}));

/**
 * @description Shell configuration matching the for-angular demo defaults: full-bleed
 * desktop layout with a two-state (open/closed) menu and the default logo block.
 */
const shellModel = new ShellModel({
  menu: new ShellMenu({ hoverable: false }),
});

/**
 * @description Reference menu group catalog for the existing flat demo routes.
 * @summary Mirrors the for-angular `AppRoutes.ts` group labels, icons and child order
 * (`menu.features.label`, `menu.builders.label`, `menu.demos.label`) while keeping the
 * router paths of the existing for-react pages unchanged.
 */
export const DEMO_MENU_GROUPS: ReadonlyArray<{
  label: string;
  icon: string;
  paths: ReadonlyArray<string>;
}> = [
  {
    label: "menu.features.label",
    icon: "components",
    paths: [
      "steps-form",
      "code-editor",
      "barcode",
      "math",
      "cron",
      "gantt",
      "calendar",
      "kanban",
      "scrum",
      "storyboard",
      "charts",
    ],
  },
  {
    label: "menu.builders.label",
    icon: "layers-union",
    paths: ["model-builder", "dashboard-builder"],
  },
  {
    label: "menu.demos.label",
    icon: "color-swatch",
    paths: ["crud", "fieldset", "list-model", "components"],
  },
];

/**
 * @description Builds the grouped shell menu route table from the flat router routes.
 * @summary Keeps the router paths flat (existing page URLs stay unchanged) while the menu
 * renders the Dashboard entry first followed by the Features, Builders and Demos groups in
 * the reference order. Group parents are pathless so each child keeps its own absolute URL;
 * routes without a menu role (`model`, `login`, redirects and the wildcard) are omitted.
 * @param {IRgxRouteObject[]} source - Flat route objects produced by `toReactRoutes`.
 * @return {IDcfRouteOptions[]} Grouped route table consumed by the shell menu builder.
 * @function buildDemoMenuRoutes
 * @memberOf module:demo/App
 */
export function buildDemoMenuRoutes(
  source: IRgxRouteObject[]
): IDcfRouteOptions[] {
  const normalize = (routePath: string | undefined): string =>
    (routePath ?? "").replace(/^\/+/, "");
  const byPath = new Map(
    source.map((route) => [normalize(route.path), route])
  );
  const dashboard = byPath.get("dashboard");
  const groups = DEMO_MENU_GROUPS.map((group) => ({
    path: "",
    menu: { label: group.label, icon: group.icon },
    children: group.paths
      .map((routePath) => byPath.get(routePath))
      .filter((route): route is IRgxRouteObject => Boolean(route)),
  }));
  return [...(dashboard ? [dashboard] : []), ...groups] as IDcfRouteOptions[];
}

/** @description Grouped menu route table shared by the shell and its menu builder. */
const menuRoutes = buildDemoMenuRoutes(routes);

/**
 * @description Wraps every routed page element in the shared {@link PageShell} page frame.
 * @summary Routes keep their paths, data and children; only the rendered `element` is
 * projected inside the frame. Redirects, the login route and the custom `/model` page keep
 * their own chrome and stay unwrapped.
 * @param {IRgxRouteObject[]} source - Generated route objects.
 * @return {IRgxRouteObject[]} Route objects whose page elements render inside the frame.
 * @function withPageShell
 * @memberOf module:demo/App
 */
function withPageShell(source: IRgxRouteObject[]): IRgxRouteObject[] {
  return source.map((route) => {
    const children = route.children ? withPageShell(route.children) : undefined;
    const custom =
      route.path === "login" ||
      route.path === "/login" ||
      route.path === "model" ||
      route.path === "/model";
    const wrap =
      route.element !== undefined &&
      route.redirectTo === undefined &&
      !custom;
    const blankCard = route.path === "dashboard" || route.path === "/dashboard";
    return {
      ...route,
      element: wrap ? (
        <PageShell card={blankCard ? "blank" : "default"}>
          {route.element}
        </PageShell>
      ) : (
        route.element
      ),
      ...(children ? { children } : {}),
    };
  });
}

/**
 * @description Demo application root.
 * @summary Composes the shipped Decaf shell inside `IonReactRouter`: `RouteSync` pushes the
 * active route branch to the menu service, `DecafShell` receives the shell model and route
 * table for its menu, and its `main` slot renders the generated routes into `IonRouterOutlet`.
 * @return {React.ReactElement} The rendered demo application.
 * @function App
 * @memberOf module:demo/App
 * @example
 * ```tsx
 * import { App } from "./App";
 *
 * root.render(<App />);
 * ```
 */
export function App(): React.ReactElement {
  return (
    <IonReactRouter>
      <IonApp>
        <RouteSync routes={routes} />
        <DecafShell
          model={shellModel}
          routes={menuRoutes}
          footer={<AppMenuFooter />}
          main={
            <IonRouterOutlet>
              {renderReactRoutes(withPageShell(routes))}
            </IonRouterOutlet>
          }
        />
      </IonApp>
    </IonReactRouter>
  );
}
