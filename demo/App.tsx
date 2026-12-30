import React from "react";
import { IonApp, IonRouterOutlet } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import {
  DecafShell,
  ShellLogo,
  ShellMenu,
  ShellModel,
  renderReactRoutes,
  toReactRoutes,
} from "../src/lib";
import { AppRoutes } from "./AppRoutes";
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
 * @description Shell configuration: full-bleed desktop layout with a two-state
 * (open/closed) menu and the demo brand block.
 */
const shellModel = new ShellModel({
  menu: new ShellMenu({ hoverable: false }),
  logo: new ShellLogo({ title: "Decaf", subtitle: "for-react demo" }),
});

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
          routes={routes}
          main={<IonRouterOutlet>{renderReactRoutes(routes)}</IonRouterOutlet>}
        />
      </IonApp>
    </IonReactRouter>
  );
}
