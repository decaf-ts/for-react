/**
 * @module tests/unit/demo-shell.spec
 * @description Proves the R33 demo rebuild: the `demo/AppRoutes.ts` route table (22 routes,
 * lazy page elements, redirect, not-found, no agent route), the login `showMenu`/`showHeader`
 * flags, the `App` shell composition, the `RouteSync` menu-service bridge, the removed old
 * chrome files and the kept pages/enums, the preserved Playwright and integration paths, the
 * demo Tailwind build wiring, the trimmed `demo/styles.css` selectors, the demo catalogs and
 * the accessible shell navigation/content target.
 */
import React from "react";
import { Children, isValidElement, type ReactElement } from "react";
import fs from "node:fs";
import path from "node:path";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter, Navigate, Route, useNavigate } from "react-router-dom";
import { IonApp, IonRouterOutlet } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import {
  DecafNotFound,
  DecafShell,
  ShellLogo,
  ShellMenu,
  ShellModel,
  renderReactRoutes,
  toReactRoutes,
  type IRgxRouteObject,
} from "../../src/lib";
import { RgxServicesProvider } from "../../src/lib/services/RgxContext";
import { RgxMenuService } from "../../src/lib/services/RgxMenuService";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { SHELL_CONTENT_ID } from "../../src/lib/components/structure/shell/theme";
import { App } from "../../demo/App";
import { AppRoutes } from "../../demo/AppRoutes";
import { RouteSync } from "../../demo/components/RouteSync";
import * as constants from "../../demo/constants";
import enDemo from "../../public/i18n/en.json";
import ptDemo from "../../public/i18n/pt.json";

const ROOT = path.join(__dirname, "../..");
const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;
const routes = toReactRoutes(AppRoutes);

const EXPECTED_PATHS = [
  "",
  "login",
  "crud",
  "fieldset",
  "steps-form",
  "model",
  "list-model",
  "model-builder",
  "dashboard-builder",
  "components",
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
  "home",
  "**",
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function routeByPath(routePath: string): IRgxRouteObject {
  const route = routes.find((entry) => entry.path === routePath);
  if (!route) throw new Error(`missing route '${routePath}'`);
  return route;
}

function elementsOf(node: unknown): ReactElement[] {
  if (node === null || node === undefined) return [];
  if (Array.isArray(node)) return node.flatMap((child) => elementsOf(child));
  return isValidElement(node) ? [node as ReactElement] : [];
}

function DemoNavigator({ to }: { to: string }): React.ReactElement {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(to)}>
      go:{to}
    </button>
  );
}

describe("demo shell", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(JSON.parse(JSON.stringify(enDemo)) as Record<string, unknown>),
        "component.menu.main_navigation": "Main navigation",
      },
      pt: JSON.parse(JSON.stringify(ptDemo)) as Record<string, unknown>,
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
    I18nLoader.enabled = originalEnabled;
  });

  it("declares every demo route path plus the redirect and not-found route", () => {
    expect(routes).toHaveLength(22);
    expect(routes.map((route) => route.path).sort()).toEqual(
      [...EXPECTED_PATHS].sort()
    );
    expect(routes.some((route) => route.path === "agent")).toBe(false);
    expect(routeByPath("home").element?.type).toBe(Navigate);
    expect(routeByPath("**").element?.type).toBe(DecafNotFound);
  });

  it("transforms the demo route table with menu title and lazy elements", () => {
    for (const routePath of EXPECTED_PATHS.filter(
      (entry) => entry !== "home" && entry !== "**"
    )) {
      const route = routeByPath(routePath);
      expect([routePath, typeof route.loadComponent]).toEqual([
        routePath,
        "function",
      ]);
      const elementType = route.element?.type as { $$typeof?: symbol };
      expect([routePath, elementType?.$$typeof]).toEqual([
        routePath,
        Symbol.for("react.lazy"),
      ]);
      expect([routePath, route.menu?.label]).toEqual([
        routePath,
        expect.any(String),
      ]);
      expect([routePath, route.menu?.icon]).toEqual([
        routePath,
        expect.any(String),
      ]);
      expect([routePath, route.data?.title]).toEqual([
        routePath,
        expect.any(String),
      ]);
    }
    const dashboard = routeByPath("");
    expect(dashboard.menu).toEqual({
      label: "menu.dashboard",
      icon: "ti-layout-dashboard",
    });
    expect(dashboard.data?.title).toBe("menu.dashboard");
    expect(routeByPath("dashboard-builder").menu).toEqual({
      label: "dashboard-builder.title",
      icon: "ti-layout-grid",
    });
    expect(routeByPath("dashboard-builder").data?.title).toBe(
      "dashboard-builder.title"
    );
    expect(routeByPath("gantt").menu).toEqual({
      label: "menu.gantt",
      icon: "ti-chart-bar",
    });
    expect(routeByPath("login").data?.title).toBe("menu.login");
    expect(routeByPath("home").element?.props).toEqual(
      expect.objectContaining({ replace: true, to: "/" })
    );
    expect(routeByPath("**").data?.title).toBe("menu.not_found");
    expect(renderReactRoutes(routes)).toHaveLength(22);
    expect(
      renderReactRoutes(routes).every((element) => element.type === Route)
    ).toBe(true);
  });

  it("marks only the login route showMenu false and showHeader false", () => {
    for (const route of routes) {
      if (route.path === "login") {
        expect(route.data?.showMenu).toBe(false);
        expect(route.data?.showHeader).toBe(false);
      } else {
        expect([route.path, route.data?.showMenu]).toEqual([
          route.path,
          undefined,
        ]);
        expect([route.path, route.data?.showHeader]).toEqual([
          route.path,
          undefined,
        ]);
      }
    }
  });

  it("composes IonReactRouter DecafShell and IonRouterOutlet with rendered routes", () => {
    const source = read("demo/App.tsx");
    expect(source).toContain("IonReactRouter");
    expect(source).toContain("IonApp");
    expect(source).toContain("DecafShell");
    expect(source).toContain("IonRouterOutlet");
    expect(source).not.toContain("BrowserRouter");
    expect(source).not.toContain("app-shell");

    const tree = App();
    expect(tree.type).toBe(IonReactRouter);
    const appChildren = elementsOf(tree.props.children);
    expect(appChildren).toHaveLength(1);
    expect(appChildren[0].type).toBe(IonApp);
    const ionAppChildren = elementsOf(appChildren[0].props.children);
    const routeSync = ionAppChildren.find(
      (element) => element.type === RouteSync
    );
    const shell = ionAppChildren.find(
      (element) => element.type === DecafShell
    );
    expect(routeSync).toBeDefined();
    const outletPath = (pathName: string | undefined) =>
      pathName === ""
        ? "/"
        : pathName === "**"
          ? "*"
          : pathName
            ? `/${pathName}`
            : pathName;
    expect(
      (routeSync?.props.routes as IRgxRouteObject[]).map((route) => route.path)
    ).toEqual(routes.map((route) => outletPath(route.path)));
    expect(shell).toBeDefined();
    const model = shell?.props.model as ShellModel;
    expect(model).toBeInstanceOf(ShellModel);
    expect(model.menu).toBeInstanceOf(ShellMenu);
    expect(model.menu.hoverable).toBe(false);
    expect(model.logo).toBeInstanceOf(ShellLogo);
    expect(model.logo.title).toBe("Decaf");
    expect(model.logo.subtitle).toBe("for-react demo");
    expect(shell?.props.routes).toBe(routeSync?.props.routes);
    const main = shell?.props.main as ReactElement;
    expect(main.type).toBe(IonRouterOutlet);
    const routeElements = Children.toArray(main.props.children) as ReactElement[];
    expect(routeElements).toHaveLength(22);
    expect(routeElements.every((element) => element.type === Route)).toBe(true);
  });

  it("syncs the active route snapshot and hides the shell on login", async () => {
    const menuService = new RgxMenuService();
    const snapshotSpy = jest.spyOn(menuService, "setRouteSnapshot");
    const titleSpy = jest.spyOn(menuService, "setPageTitle");
    const model = new ShellModel({
      menu: new ShellMenu({ hoverable: false }),
      logo: new ShellLogo({ title: "Decaf", subtitle: "for-react demo" }),
    });
    const view = render(
      <RgxServicesProvider menuService={menuService}>
        <MemoryRouter initialEntries={["/login"]}>
          <RouteSync routes={routes} />
          <DemoNavigator to="/" />
          <DecafShell model={model} routes={routes} main={<div>outlet</div>} />
        </MemoryRouter>
      </RgxServicesProvider>
    );

    await waitFor(() =>
      expect(menuService.getSnapshot().visible).toBe(false)
    );
    expect(menuService.getSnapshot().headerVisible).toBe(false);
    expect(view.container.querySelector(".dcf-imenu")).toBeNull();
    expect(view.container.querySelector(".dcf-header")).toBeNull();
    expect(snapshotSpy).toHaveBeenCalled();
    const firstSnapshot = snapshotSpy.mock.calls[0][0];
    expect(firstSnapshot.data).toEqual(routeByPath("login").data);
    expect(firstSnapshot.params).toEqual({});
    expect(titleSpy).toHaveBeenLastCalledWith("Login");
    expect(document.title).toBe("Login");

    fireEvent.click(view.getByText("go:/"));
    await waitFor(() =>
      expect(menuService.getSnapshot().visible).toBe(true)
    );
    expect(menuService.getSnapshot().headerVisible).toBe(true);
    await waitFor(() =>
      expect(view.container.querySelector(".dcf-header")).not.toBeNull()
    );
    expect(view.container.querySelector(".dcf-imenu")).not.toBeNull();
    expect(titleSpy).toHaveBeenLastCalledWith("Dashboard");
    expect(document.title).toBe("Dashboard");
    view.unmount();
  });

  it("removes the old demo chrome and keeps the kept pages and enums", () => {
    for (const removed of [
      "demo/components/Header.tsx",
      "demo/components/BackButton.tsx",
      "demo/components/Logo.tsx",
      "demo/pages/NotFoundPage.tsx",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
    for (const kept of [
      "demo/layouts/Dashboard.ts",
      "demo/pages/ModelBuilderPage.tsx",
      "demo/pages/DashboardBuilderPage.tsx",
      "demo/pages/dashboard-builder/demo-components.tsx",
    ]) {
      expect([kept, exists(kept)]).toEqual([kept, true]);
    }
    const constantsSource = read("demo/constants.ts");
    expect(constantsSource).not.toContain("AppMenu");
    expect(constantsSource).not.toContain("IMenuItem");
    expect(constants).not.toHaveProperty("AppMenu");
    expect(constants.AIVendors.GOOGLE).toBe("google");
    expect(constants.AIFeatures.CHAT).toBe("chat");
    const loginSource = read("demo/pages/LoginPage.tsx");
    expect(loginSource).not.toContain("components/Logo");
    expect(loginSource).toContain("DecafLogo");
  });

  it("keeps every Playwright and integration demo path", () => {
    const paths = new Set(routes.map((route) => route.path));
    for (const pathName of [
      "charts",
      "dashboard-builder",
      "kanban",
      "scrum",
      "storyboard",
      "cron",
      "gantt",
      "barcode",
      "code-editor",
      "list-model",
    ]) {
      expect([pathName, paths.has(pathName)]).toEqual([pathName, true]);
    }
    expect(paths.has("agent")).toBe(false);
    for (const spec of [
      "tests/integration/cron-demo.spec.tsx",
      "tests/integration/gantt-demo.spec.tsx",
      "tests/integration/barcode-demo.spec.tsx",
      "tests/integration/code-editor-demo.spec.tsx",
      "tests/integration/dashboard-builder-demo.spec.tsx",
      "tests/unit/components/list.spec.tsx",
    ]) {
      expect([spec, exists(spec)]).toEqual([spec, true]);
    }
    expect(read("tests/unit/components/list.spec.tsx")).toContain(
      "ListModelPage"
    );
  });

  it("configures the Tailwind Vite plugin and the demo Tailwind entry", () => {
    const viteConfig = read("vite.config.ts");
    expect(viteConfig).toContain('from "@tailwindcss/vite"');
    expect(viteConfig).toMatch(/plugins:\s*\[\s*tailwindcss\(\)/);
    expect(viteConfig).toContain("swc.vite(");
    expect(read("demo/tailwind.css")).toBe(
      '@import "../src/tailwind.css";\n@source "./**/*.{ts,tsx}";\n'
    );
    const main = read("demo/main.tsx");
    for (const required of [
      '@ionic/react/css/core.css',
      '@ionic/react/css/normalize.css',
      '@ionic/react/css/typography.css',
      '../src/assets/theme/overrides/ionic.css',
      './tailwind.css',
      './styles.css',
      'setupDecafIonic',
      'registerDefaultComponents',
      'RgxI18nProvider',
      'TranslationGate',
    ]) {
      expect([required, main.includes(required)]).toEqual([required, true]);
    }
    expect(main.indexOf("./tailwind.css")).toBeLessThan(
      main.indexOf("./styles.css")
    );
    for (const dropped of [
      "@decaf-ts/styles",
      "dashboard.component.css",
      "charts.css",
      "agent.css",
      "BrowserRouter",
      "setupIonicReact",
    ]) {
      expect([dropped, main.includes(dropped)]).toEqual([dropped, false]);
    }
  });

  it("trims the old shell styles and keeps the page selectors", () => {
    const styles = read("demo/styles.css");
    for (const dropped of [
      ".app-shell",
      ".skip-link",
      ".app-sidebar",
      ".app-menu",
      ".app-main-column",
      ".app-header",
      ".app-language-select",
      ".app-theme-toggle",
      ".app-back-button",
      ".app-content",
      ".app-loading",
      ":root.has-dark-mode",
    ]) {
      expect([dropped, styles.includes(dropped)]).toEqual([dropped, false]);
    }
    for (const kept of [
      "--app-bg",
      "--app-surface",
      ".app-page",
      ".app-json",
      ".barcode-page__",
      ".charts-page__",
      ".cron-page__",
      ".storyboard-page__",
    ]) {
      expect([kept, styles.includes(kept)]).toEqual([kept, true]);
    }
    expect(read("demo/pages/GanttPage.tsx")).toContain("gantt-page__");
  });

  it("updates the cron copy and the menu keys in both catalogs", () => {
    const en = JSON.parse(read("public/i18n/en.json")) as Record<
      string,
      Record<string, string>
    >;
    const pt = JSON.parse(read("public/i18n/pt.json")) as Record<
      string,
      Record<string, string>
    >;
    for (const catalog of [en, pt]) {
      expect(catalog.menu.gantt).toBeTruthy();
      for (const route of routes) {
        const label = route.menu?.label as string | undefined;
        if (!label) continue;
        const value = label.split(".").reduce<unknown>((acc, part) => {
          return acc && typeof acc === "object"
            ? (acc as Record<string, unknown>)[part]
            : undefined;
        }, catalog);
        expect([label, typeof value]).toEqual([label, "string"]);
      }
      expect(catalog.cron.intro).not.toMatch(/CronSelector|CronBuilder/);
      expect(catalog.cron.note).not.toMatch(/CronSelector|CronBuilder/);
      expect(catalog.cron.intro).not.toMatch(/Ionic React/);
      expect(catalog.cron.note).not.toMatch(/Ionic React|Ionic React só/);
    }
    expect(en["dashboard-builder"].title).toBeTruthy();
    expect(pt["dashboard-builder"].title).toBeTruthy();
  });

  it("names the shell navigation and exposes the content target", async () => {
    const menuService = new RgxMenuService();
    const view = render(
      <RgxServicesProvider menuService={menuService}>
        <MemoryRouter initialEntries={["/"]}>
          <DecafShell />
        </MemoryRouter>
      </RgxServicesProvider>
    );
    await waitFor(() => expect(view.container.querySelector("nav")).not.toBeNull());
    const nav = view.container.querySelector("nav");
    expect(nav?.getAttribute("aria-label")).toBe("Main navigation");
    const content = view.container.querySelector(`#${SHELL_CONTENT_ID}`);
    expect(content).not.toBeNull();
    expect(content?.id).toBe("dcf-shell-main");
    expect(view.container.querySelector(".skip-link")).toBeNull();
    expect(read("demo/styles.css")).not.toContain(".skip-link");
    view.unmount();
  });
});
