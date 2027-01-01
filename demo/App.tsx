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
 * @description One demo menu entry: its router path, translation key and icon.
 * @interface IDemoMenuItem
 * @memberOf module:demo/App
 */
export interface IDemoMenuItem {
  /** @description Route path opened by the entry. Existing for-react pages keep their router path; entries without a page in for-react keep the for-angular route. */
  readonly path: string;
  /** @description Translation key of the visible label. */
  readonly label: string;
  /** @description Optional Tabler icon name (with or without the `ti-` prefix). */
  readonly icon?: string;
}

/**
 * @description One demo menu group: label key, group icon and its child entries.
 * @interface IDemoMenuGroup
 * @memberOf module:demo/App
 */
export interface IDemoMenuGroup {
  /** @description Translation key of the group heading. */
  readonly label: string;
  /** @description Tabler icon name of the group heading. */
  readonly icon: string;
  /** @description Whether the for-angular route metadata marks the group as a separator section. */
  readonly separator?: boolean;
  /** @description Child entries in for-angular order. */
  readonly children: ReadonlyArray<IDemoMenuItem>;
}

/**
 * @description Demo menu catalog mirroring the for-angular `AppRoutes.ts` metadata.
 * @summary Same entries, order, grouping, label keys and icons as
 * `../for-angular/src/app/AppRoutes.ts`: Dashboard first, then the Features (19), Builders
 * (2), Demos (8), Layouts (2) and Handlers (5) groups. Entries whose for-react page exists
 * keep the existing for-react router path; entries with no for-react page keep the
 * for-angular route verbatim.
 */
export const DEMO_MENU_GROUPS: ReadonlyArray<IDemoMenuGroup> = [
  {
    label: "menu.features.label",
    icon: "components",
    children: [
      { path: "scrum", label: "menu.features.scrum", icon: "ti-layout-kanban" },
      { path: "kanban", label: "menu.features.kanban", icon: "ti-layout-board" },
      { path: "math", label: "menu.features.math", icon: "ti-math" },
      {
        path: "storyboard",
        label: "menu.features.storyboard",
        icon: "ti-help-circle",
      },
      {
        path: "barcode",
        label: "menu.features.barcode",
        icon: "ti-file-barcode",
      },
      {
        path: "gantt",
        label: "menu.features.gantt",
        icon: "ti-chart-arrows",
      },
      { path: "calendar", label: "menu.calendar", icon: "ti-calendar" },
      { path: "charts", label: "menu.features.charts", icon: "ti-chart-bar" },
      {
        path: "code-editor",
        label: "menu.features.codeEditor",
        icon: "ti-code",
      },
      {
        path: "features/graph",
        label: "menu.features.graph",
        icon: "ti-hierarchy-3",
      },
      {
        path: "features/diagrams",
        label: "menu.features.diagrams",
        icon: "ti-hierarchy-3",
      },
      {
        path: "features/workflows",
        label: "menu.features.workflows",
        icon: "ti-list-details",
      },
      {
        path: "cron",
        label: "menu.features.cronSelector",
        icon: "ti-clock-cog",
      },
      {
        path: "features/medication-schedule",
        label: "menu.features.medicationSchedule",
        icon: "ti-pill",
      },
      {
        path: "steps-form",
        label: "menu.features.stepsForm",
        icon: "ti-list-numbers",
      },
      {
        path: "features/user-request",
        label: "menu.features.userRequest",
        icon: "ti-user-question",
      },
      {
        path: "features/feature-flags",
        label: "menu.features.featureFlags",
        icon: "ti-flag",
      },
      {
        path: "features/form-elements",
        label: "menu.features.formElements",
        icon: "ti-list-numbers",
      },
      {
        path: "features/ascii",
        label: "menu.features.ascii",
        icon: "ti-terminal-2",
      },
    ],
  },
  {
    label: "menu.builders.label",
    icon: "layers-union",
    children: [
      {
        path: "dashboard-builder",
        label: "menu.builder",
        icon: "ti-layout-grid",
      },
      {
        path: "builders/model",
        label: "menu.model_builder",
        icon: "ti-box-model",
      },
    ],
  },
  {
    label: "menu.demos.label",
    icon: "color-swatch",
    separator: true,
    children: [
      { path: "demos/categories", label: "menu.demos.categories" },
      { path: "demos/categoriesLazy", label: "menu.demos.categoriesLazy" },
      { path: "demos/listOnly", label: "menu.demos.listOnly" },
      { path: "demos/fieldset", label: "menu.demos.fieldset" },
      { path: "demos/overrides", label: "menu.demos.overrides" },
      { path: "demos/fieldsetCrud", label: "menu.demos.fieldsetCrud" },
      { path: "demos/noOperation", label: "menu.demos.noOperation" },
      {
        path: "demos/handlerForms",
        label: "menu.demos.handlerForms",
        icon: "ti-hand-click",
      },
    ],
  },
  {
    label: "menu.layouts.label",
    icon: "layout",
    separator: true,
    children: [
      { path: "layouts/grid", label: "menu.layouts.grid" },
      { path: "layouts/flex", label: "menu.layouts.flex" },
    ],
  },
  {
    label: "menu.handlers.label",
    icon: "ease-in-out-control-points",
    separator: true,
    children: [
      {
        path: "handlers/classes",
        label: "menu.handlers.classes",
        icon: "ti-bug",
      },
      {
        path: "handlers/property",
        label: "menu.handlers.property",
        icon: "ti-bug",
      },
      {
        path: "handlers/route",
        label: "menu.handlers.route",
        icon: "ti-route",
      },
      {
        path: "handlers/children",
        label: "menu.handlers.children",
        icon: "ti-bug",
      },
      {
        path: "handlers/visibility",
        label: "menu.handlers.visibility",
        icon: "ti-eye",
      },
    ],
  },
];

/**
 * @description Builds the grouped shell menu route table from the router routes and catalog.
 * @summary Dashboard first, then each {@link DEMO_MENU_GROUPS} section as a pathless parent.
 * Existing router routes are reused so their leaf links keep working and highlight on the
 * active URL; catalog entries without a router route in for-react produce menu-only routes
 * with the for-angular path (their navigation lands on the wildcard not-found page). Labels
 * and icons always come from the catalog, keeping the rendered menu identical to for-angular.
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
  const dashboardEntry: IDcfRouteOptions = {
    path: "dashboard",
    menu: { label: "menu.dashboard", icon: "ti-layout-dashboard" },
  };
  const dashboard = byPath.get("dashboard");
  const groups = DEMO_MENU_GROUPS.map((group) => ({
    path: "",
    menu: {
      label: group.label,
      icon: group.icon,
      ...(group.separator ? { separator: true } : {}),
    },
    children: group.children.map((item) => {
      const routePath = normalize(item.path);
      const menu = {
        label: item.label,
        ...(item.icon ? { icon: item.icon } : {}),
      };
      const route = byPath.get(routePath);
      return route
        ? { ...route, menu }
        : { path: routePath, menu };
    }),
  }));
  return [
    ...(dashboard ? [{ ...dashboard, menu: dashboardEntry.menu }] : [dashboardEntry]),
    ...groups,
  ] as IDcfRouteOptions[];
}

/** @description Grouped menu route table shared by the shell and its menu builder. */
const menuRoutes = buildDemoMenuRoutes(routes);

/**
 * @description Wraps every routed page element in the shared {@link PageShell} page frame.
 * @summary Routes keep their paths, data and children; only the rendered `element` is
 * projected inside the frame. Redirects, the login route, the custom `/model` page and the
 * default-page model routes (lazy model loaders that render the library `DecafPage`, which
 * carries its own Ionic page and card frame) keep their own chrome and stay unwrapped.
 * @param {IRgxRouteObject[]} source - Generated route objects.
 * @return {IRgxRouteObject[]} Route objects whose page elements render inside the frame.
 * @function withPageShell
 * @memberOf module:demo/App
 */
function withPageShell(source: IRgxRouteObject[]): IRgxRouteObject[] {
  return source.map((route) => {
    const children = route.children ? withPageShell(route.children) : undefined;
    const customPath = (route.path ?? "").replace(/^\/+/, "");
    const custom =
      customPath === "login" ||
      customPath === "model" ||
      customPath.startsWith("model/") ||
      customPath === "features/graph" ||
      customPath.startsWith("features/graph/") ||
      customPath === "*" ||
      customPath === "**";
    const usesDefaultPage =
      typeof route.resolve?.["modelName"] === "function";
    const wrap =
      route.element !== undefined &&
      route.redirectTo === undefined &&
      !custom &&
      !usesDefaultPage;
    return {
      ...route,
      element: wrap ? (
        <PageShell card="default">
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
 * @description Flattens nested route children for the Ionic router outlet.
 * @summary `IonRouterOutlet` only renders top-level `<Route>` children, so the CRUD group
 * routes produced by `toReactRoutes` (a pathless parent carrying `index`, `:operation` and
 * `:operation/:modelId` children) are flattened into absolute top-level routes for the outlet;
 * the shell menu and `RouteSync` keep using the nested tree.
 * @param {IRgxRouteObject[]} source - Route objects produced by `withPageShell`.
 * @param {string} [parentPath] - Accumulated parent path.
 * @return {IRgxRouteObject[]} Flat routes for the outlet.
 * @function flattenOutletRoutes
 * @memberOf module:demo/App
 */
function flattenOutletRoutes(
  source: IRgxRouteObject[],
  parentPath = ""
): IRgxRouteObject[] {
  return source.flatMap((route) => {
    const ownPath = (route.path ?? "").replace(/^\/+/, "");
    const joined = route.index
      ? parentPath
      : [parentPath.replace(/^\/+/, ""), ownPath].filter(Boolean).join("/");
    const fullPath = joined ? `/${joined}` : "/";
    if (route.path === "*" || route.path === "**") {
      const { children: _children, index: _index, ...rest } = route;
      void _children;
      void _index;
      return [{ ...rest, path: "*" }];
    }
    if (route.children?.length) {
      const children = flattenOutletRoutes(route.children, fullPath);
      return route.element !== undefined
        ? [{ ...route, path: fullPath, children: undefined }, ...children]
        : children;
    }
    const { children: _children, index: _index, ...rest } = route;
    void _children;
    void _index;
    return [{ ...rest, path: fullPath }];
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
              {renderReactRoutes(flattenOutletRoutes(withPageShell(routes)))}
            </IonRouterOutlet>
          }
        />
      </IonApp>
    </IonReactRouter>
  );
}
