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
import {
  MemoryRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { IonApp, IonRouterOutlet } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import {
  DecafNotFound,
  DecafShell,
  ShellLogo,
  ShellMenu,
  ShellModel,
  builMenu,
  getRgxRenderingEngine,
  renderReactRoutes,
  toReactRoutes,
  type IRgxRouteObject,
} from "../../src/lib";
import { RgxServicesProvider } from "../../src/lib/services/RgxContext";
import { RgxMenuService } from "../../src/lib/services/RgxMenuService";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { SHELL_CONTENT_ID } from "../../src/lib/components/structure/shell/theme";
import { App, buildDemoMenuRoutes } from "../../demo/App";
import { AppRoutes } from "../../demo/AppRoutes";
import { AppMenuFooter } from "../../demo/components/AppMenuFooter";
import { RouteSync } from "../../demo/components/RouteSync";
import { DashboardLayout } from "../../demo/layouts/Dashboard";
import * as constants from "../../demo/constants";
import enDemo from "../../public/i18n/en.json";
import ptDemo from "../../public/i18n/pt.json";

const ROOT = path.join(__dirname, "../..");
const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;
const routes = toReactRoutes(AppRoutes);

const EXPECTED_PATHS = [
  "",
  "dashboard",
  "demos/fieldset",
  "features/steps-form",
  "model/:modelName",
  "model/:modelName/:operation",
  "model/:modelName/:operation/:modelId",
  "demos/listOnly",
  "demos/categories",
  "demos/categoriesLazy",
  "demos/overrides",
  "demos/fieldsetCrud",
  "demos/noOperation",
  "demos/handlerForms",
  "builders/model",
  "builders/dashboard",
  "features/code-editor",
  "features/barcode-model",
  "features/math",
  "features/cron-selector",
  "features/gantt",
  "features/calendar",
  "features/kanban",
  "features/scrum",
  "features/storyboard",
  "features/charts",
  "features/medication-schedule",
  "features/user-request",
  "features/feature-flags",
  "features/form-elements",
  "features/ascii",
  "layouts/grid",
  "layouts/flex",
  "handlers/classes",
  "handlers/property",
  "handlers/route",
  "handlers/children",
  "handlers/visibility",
  "login",
  "login-form",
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
    expect(routes).toHaveLength(41);
    expect(routes.map((route) => route.path).sort()).toEqual(
      [...EXPECTED_PATHS].sort()
    );
    expect(routes.some((route) => route.path === "agent")).toBe(false);
    expect(routes.some((route) => route.path === "home")).toBe(false);
    expect(routeByPath("").element?.type).toBe(Navigate);
    expect(routeByPath("**").element?.type).toBe(DecafNotFound);
    const loginForm = routeByPath("login-form");
    expect(typeof loginForm.resolve?.["modelName"]).toBe("function");
    expect(loginForm.menu).toBeUndefined();
    expect(loginForm.data?.title).toBeUndefined();
    expect(loginForm.data?.views).toEqual({
      list: undefined,
      crud: { tag: "ngx-decaf-crud-form" },
    });
  });

  it("transforms the demo route table with menu title and lazy elements", () => {
    const WITHOUT_TITLE = new Set([
      "demos/fieldset",
      "demos/listOnly",
      "builders/model",
      "builders/dashboard",
    ]);
    for (const routePath of EXPECTED_PATHS.filter(
      (entry) => entry !== "" && entry !== "**"
    )) {
      const route = routeByPath(routePath);
      const modelRoute = typeof route.resolve?.["modelName"] === "function";
      const modelPageComponent = routePath.startsWith("model/:modelName");
      expect([routePath, typeof route.loadComponent]).toEqual([
        routePath,
        modelRoute ? "undefined" : "function",
      ]);
      if (modelPageComponent) {
        const elementType = route.element?.type as { $$typeof?: symbol };
        expect([routePath, elementType?.$$typeof]).toEqual([
          routePath,
          Symbol.for("react.lazy"),
        ]);
        expect(route.menu).toBeUndefined();
        continue;
      }
      if (modelRoute) {
        expect([routePath, typeof route.loadComponent]).toEqual([
          routePath,
          "undefined",
        ]);
      } else {
        const elementType = route.element?.type as { $$typeof?: symbol };
        expect([routePath, elementType?.$$typeof]).toEqual([
          routePath,
          Symbol.for("react.lazy"),
        ]);
      }
      if (routePath === "login-form") {
        expect([routePath, route.menu]).toEqual([routePath, undefined]);
        expect([routePath, route.data?.title]).toEqual([routePath, undefined]);
        continue;
      }
      expect([routePath, typeof route.menu?.label]).toEqual([
        routePath,
        "string",
      ]);
      expect([routePath, typeof route.menu?.icon]).toEqual([
        routePath,
        "string",
      ]);
      if (WITHOUT_TITLE.has(routePath)) {
        expect([routePath, route.data?.title]).toEqual([routePath, undefined]);
      } else {
        expect([routePath, typeof route.data?.title]).toEqual([
          routePath,
          "string",
        ]);
      }
    }
    const dashboard = routeByPath("dashboard");
    expect(dashboard.menu).toEqual({
      label: "menu.dashboard",
      icon: "ti-layout-dashboard",
    });
    expect(dashboard.data?.title).toBe("menu.dashboard");
    expect(routeByPath("builders/dashboard").menu).toEqual({
      label: "menu.builder",
      icon: "ti-layout-grid",
    });
    expect(routeByPath("builders/dashboard").data?.title).toBeUndefined();
    expect(routeByPath("features/gantt").menu).toEqual({
      label: "menu.features.gantt",
      icon: "ti-chart-arrows",
    });
    expect(routeByPath("features/steps-form").menu).toEqual({
      label: "menu.steps_form",
      icon: "ti-list-numbers",
    });
    expect(routeByPath("demos/fieldset").menu).toEqual({
      label: "menu.demos.fieldset",
      icon: "ti-forms",
    });
    expect(routeByPath("demos/listOnly").menu).toEqual({
      label: "menu.demos.listOnly",
      icon: "ti-list",
    });
    expect(routeByPath("demos/fieldset").data?.title).toBeUndefined();
    expect(routeByPath("demos/listOnly").data?.title).toBeUndefined();
    expect(routeByPath("builders/model").menu).toEqual({
      label: "menu.model_builder",
      icon: "ti-box-model",
    });
    expect(routeByPath("builders/model").data?.title).toBeUndefined();
    const sprite = read("src/assets/icons-sprites.svg");
    for (const route of routes) {
      const icon = route.menu?.icon as string | undefined;
      if (!icon || !icon.startsWith("ti-")) continue;
      expect([route.path, sprite.includes(`id="tabler-${icon.slice(3)}"`)]).toEqual([
        route.path,
        true,
      ]);
    }
    expect(routeByPath("login").data?.title).toBe("menu.login");
    expect(routeByPath("").element?.props).toEqual(
      expect.objectContaining({ replace: true, to: "/login" })
    );
    expect(routeByPath("**").data?.title).toBe("menu.not_found");
    expect(renderReactRoutes(routes)).toHaveLength(41);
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
        expect([route.path, route.data?.showMenu]).toEqual([route.path, undefined]);
        expect([route.path, route.data?.showHeader]).toEqual([route.path, undefined]);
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
    expect(model.logo.title).toBe("");
    expect(model.logo.subtitle).toBe("");
    expect(shell?.props.routes).toEqual(buildDemoMenuRoutes(routeSync!.props.routes));
    expect(shell?.props.footer).toEqual(<AppMenuFooter />);
    const main = shell?.props.main as ReactElement;
    expect(main.type).toBe(IonRouterOutlet);
    const routeElements = Children.toArray(main.props.children) as ReactElement[];
    expect(routeElements).toHaveLength(61);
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
          <DemoNavigator to="/dashboard" />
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

    fireEvent.click(view.getByText("go:/dashboard"));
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
      "demo/pages/CrudPage.tsx",
      "demo/pages/FieldsetPage.tsx",
      "demo/pages/ListModelPage.tsx",
      "demo/pages/ComponentsPage.tsx",
      "demo/pages/ModelBuilderPage.tsx",
      "demo/pages/DashboardPage.tsx",
      "demo/components/CardTitle.tsx",
      "demo/components/Switcher.tsx",
      "demo/components/ProductItem.tsx",
      "demo/components/ExpiryDateField.tsx",
      "demo/forms/FieldsetForm.ts",
      "demo/models/AIVendorModel.ts",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
    for (const kept of [
      "demo/layouts/Dashboard.ts",
      "demo/models/FieldSetModel.ts",
      "demo/models/ListOnlyModel.ts",
      "demo/models/ModelBuilderPageModel.ts",
      "demo/ram/seed.ts",
      "demo/handlers/LoginHandler.ts",
      "demo/models/BuilderDashboardModel.ts",
      "demo/models/ChartsPageModel.ts",
      "demo/dashboard-palette.ts",
      "demo/components/ChartFamily.tsx",
      "demo/components/ChartControls.tsx",
      "demo/components/ChartCurveControls.tsx",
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
    expect(loginSource).not.toContain("DecafLogo");
    expect(loginSource).toContain("assets/images/decaf-logo.svg");
  });

  it("keeps every Playwright and integration demo path", () => {
    const paths = new Set(routes.map((route) => route.path));
    for (const pathName of [
      "features/charts",
      "builders/dashboard",
      "features/kanban",
      "features/scrum",
      "features/storyboard",
      "features/cron-selector",
      "features/gantt",
      "features/barcode-model",
      "features/code-editor",
      "features/math",
      "features/calendar",
      "features/steps-form",
      "login-form",
      "demos/listOnly",
      "demos/fieldset",
      "builders/model",
      "features/ascii",
      "model/:modelName",
      "model/:modelName/:operation",
      "model/:modelName/:operation/:modelId",
    ]) {
      expect([pathName, paths.has(pathName)]).toEqual([pathName, true]);
    }
    for (const removedPath of [
      "crud",
      "fieldset",
      "list-model",
      "model-builder",
      "components",
      "model",
    ]) {
      expect([removedPath, paths.has(removedPath)]).toEqual([removedPath, false]);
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
    expect(read("demo/models/ListOnlyModel.ts")).toContain(
      "ngx-decaf-list-item"
    );
    expect(exists("demo/pages/ListModelPage.tsx")).toBe(false);
  });

  it("configures the Tailwind Vite plugin and loads the shared theme stack", () => {
    const viteConfig = read("vite.config.ts");
    expect(viteConfig).toContain('from "@tailwindcss/vite"');
    expect(viteConfig).toMatch(/plugins:\s*\[\s*tailwindcss\(\)/);
    expect(viteConfig).toContain("swc.vite(");
    const main = read("demo/main.tsx");
    for (const required of [
      '../src/assets/theme-stack.css',
      './styles.css',
      'setupDecafIonic',
      'provideDecafDarkMode',
      'registerDefaultComponents',
      'RgxI18nProvider',
      'TranslationGate',
    ]) {
      expect([required, main.includes(required)]).toEqual([required, true]);
    }
    for (const droppedIonic of [
      '@ionic/react/css/core.css',
      '@ionic/react/css/normalize.css',
      '@ionic/react/css/typography.css',
      './tailwind.css',
      './theme-stack/main.css',
      '../src/assets/theme/overrides/ionic.css',
    ]) {
      expect([droppedIonic, main.includes(droppedIonic)]).toEqual([
        droppedIonic,
        false,
      ]);
    }
    expect(main.indexOf("../src/assets/theme-stack.css")).toBeLessThan(
      main.indexOf("./styles.css")
    );
    expect(main.includes("./theme.css")).toBe(false);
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
      ".charts-page__",
      ".code-editor-page__",
      ".barcode-page__",
      ".math-page__",
      ".cron-page__",
      ".calendar-page__",
      ".kanban-page__",
      ".scrum-page__",
      ".storyboard-page__",
      ".dcf-storyboard-tutorial",
    ]) {
      expect([dropped, styles.includes(dropped)]).toEqual([dropped, false]);
    }
    for (const droppedLegacy of [
      "--app-bg",
      "--app-surface",
      ".app-page",
      ".app-json",
      ".dcf-model-builder",
      ".dcf-list-item",
    ]) {
      expect([droppedLegacy, styles.includes(droppedLegacy)]).toEqual([
        droppedLegacy,
        false,
      ]);
    }
    for (const kept of [
      ".dcf-model-page",
      ".dcf-model-content",
      ".dcf-login-page",
      ".dcf-ascii-grid",
    ]) {
      expect([kept, styles.includes(kept)]).toEqual([kept, true]);
    }
    expect(read("demo/models/GanttPageModel.ts")).toContain("ngx-decaf-gantt");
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

  it("orders the single compiled stack like the reference angular.json styles", () => {
    const stack = read("src/assets/theme-stack.css");
    const order = [
      "demo/theme-stack/main.css",
      "demo/theme-stack/tailwind.css",
      "demo/theme-stack/flatpickr.css",
      "demo/theme-stack/app.css",
      "demo/theme-stack/variables.css",
      "demo/theme-stack/ionic.css",
      "demo/theme-stack/apexcharts.css",
      "demo/theme-stack/react.css",
      "src/lib/components/imenu/imenu.css",
    ];
    let previous = -1;
    for (const marker of order) {
      const index = stack.indexOf(`/* ${marker} */`);
      expect([marker, index]).toEqual([marker, expect.any(Number)]);
      expect([marker, index > previous]).toEqual([marker, true]);
      previous = index;
    }
    const styles = read("demo/styles.css");
    for (const sheet of [
      "../src/lib/components/imenu/imenu.css",
      "../src/lib/components/menu/menu.css",
      "../src/lib/components/structure/shell/shell.css",
    ]) {
      expect(styles.includes(`@import "${sheet}"`)).toBe(false);
      expect(stack).toContain(`/* ${sheet.slice(3)} */`);
    }
    expect(styles).toContain(
      '@import "../src/math/components/math-input/math-input.css";'
    );
    expect(styles).not.toContain(".dcf-shell-content ion-router-outlet");
    expect(styles).not.toContain(".dcf-shell.menu-content");
  });

  it("ships the reference scrollbar and font rules", () => {
    const theme = read("demo/theme-stack/main.css");
    for (const fragment of [
      "--dcf-scrollbar-size: 0.375rem",
      "::-webkit-scrollbar",
      "ion-content::part(scroll)",
      "font-family: var(--dcf-default-dynamic-font)",
    ]) {
      expect([fragment, theme.includes(fragment)]).toEqual([fragment, true]);
    }
  });

  it("declares the reference index.html mobile metadata and favicons", () => {
    const html = read("index.html");
    for (const fragment of [
      '<base href="/" />',
      'name="color-scheme" content="light dark"',
      "viewport-fit=cover, width=device-width, initial-scale=1.0",
      'name="format-detection" content="telephone=no"',
      'name="msapplication-tap-highlight" content="no"',
      'name="mobile-web-app-capable" content="yes"',
      'name="apple-mobile-web-app-status-bar-style"',
      "favicon.svg",
      "favicon.png",
    ]) {
      expect([fragment, html.includes(fragment)]).toEqual([fragment, true]);
    }
  });

  it("ships the decaf logo icon asset and drops the demo logo text override", () => {
    expect(exists("public/assets/images/decaf-logo-icon.svg")).toBe(true);
    const app = read("demo/App.tsx");
    expect(app).not.toMatch(/logo:\s*new\s+ShellLogo/);
    expect(app).toContain("new ShellMenu({ hoverable: false })");
  });

  it("matches the reference dashboard layout gaps titles and card options", () => {
    const definition = getRgxRenderingEngine().getDecorators(
      new DashboardLayout(),
      {}
    );
    expect(definition.tag).toBe("ngx-decaf-layout");
    expect(definition.props?.["gap"]).toBe("medium");
    expect(definition.props?.["rows"]).toEqual([
      "layouts.dashboard.first_title",
      "layouts.dashboard.second_title",
      "layouts.dashboard.third_title",
    ]);
    const children = definition.children ?? [];
    expect(children.length).toBe(5);
    expect(
      children.map((item) => [item.props?.["col"], item.props?.["row"]])
    ).toEqual([
      ["full", 1],
      [3, 2],
      [1, 3],
      [1, 3],
      [1, 3],
    ]);
    const source = read("demo/layouts/Dashboard.ts");
    expect(source).toContain("First component - full width");
    expect(source).toContain("Using all layout columns");
    expect(source).toContain("Segundo componente");
    expect(source).toContain("Subtítulo do segundo componente");
    expect(source).toContain("dcf-card-default");
    expect(source).toContain("flexMode: true");
    expect(source).toContain("card: \"default\"");
    expect(source).toContain("operation: OperationKeys.CREATE");
  });

  it("redirects the root route to login and serves dashboard at /dashboard", () => {
    const root = routeByPath("");
    expect(root.element?.type).toBe(Navigate);
    expect(root.element?.props).toEqual(
      expect.objectContaining({ replace: true, to: "/login" })
    );
    const dashboard = routeByPath("dashboard");
    expect(dashboard.menu).toEqual({
      label: "menu.dashboard",
      icon: "ti-layout-dashboard",
    });
    expect(typeof dashboard.resolve?.["modelName"]).toBe("function");
    expect(dashboard.loadComponent).toBeUndefined();
    expect(routeByPath("login").data?.showMenu).toBe(false);
    expect(routeByPath("login").data?.showHeader).toBe(false);
    expect(routeByPath("**").element?.type).toBe(DecafNotFound);
    expect(routes).toHaveLength(41);
  });

  it("builds the for-angular menu catalog with the same entries order grouping labels and icons", async () => {
    const items = await builMenu(buildDemoMenuRoutes(routes));
    expect(items.map((item) => [item.label, item.icon])).toEqual([
      ["menu.dashboard", "ti-layout-dashboard"],
      ["menu.features.label", "components"],
      ["menu.builders.label", "layers-union"],
      ["menu.demos.label", "color-swatch"],
      ["menu.layouts.label", "layout"],
      ["menu.handlers.label", "ease-in-out-control-points"],
    ]);
    expect(items[0].url).toBe("/dashboard");
    const shape = (entries: typeof items[1]["children"]) =>
      entries?.map((item) => [item.label, item.url, item.icon]);
    expect(shape(items[1].children)).toEqual([
      ["menu.features.scrum", "/features/scrum", "ti-layout-kanban"],
      ["menu.features.kanban", "/features/kanban", "ti-layout-board"],
      ["menu.features.math", "/features/math", "ti-math"],
      ["menu.features.storyboard", "/features/storyboard", "ti-help-circle"],
      ["menu.features.barcode", "/features/barcode-model", "ti-file-barcode"],
      ["menu.features.gantt", "/features/gantt", "ti-chart-arrows"],
      ["menu.calendar", "/features/calendar", "ti-calendar"],
      ["menu.features.charts", "/features/charts", "ti-chart-bar"],
      ["menu.features.codeEditor", "/features/code-editor", "ti-code"],
      ["menu.features.cronSelector", "/features/cron-selector", "ti-clock-cog"],
      [
        "menu.features.medicationSchedule",
        "/features/medication-schedule",
        "ti-pill",
      ],
      ["menu.features.stepsForm", "/features/steps-form", "ti-list-numbers"],
      [
        "menu.features.userRequest",
        "/features/user-request",
        "ti-user-question",
      ],
      [
        "menu.features.featureFlags",
        "/features/feature-flags",
        "ti-flag",
      ],
      [
        "menu.features.formElements",
        "/features/form-elements",
        "ti-list-numbers",
      ],
      ["menu.features.ascii", "/features/ascii", "ti-terminal-2"],
    ]);
    expect(shape(items[2].children)).toEqual([
      ["menu.builder", "/builders/dashboard", "ti-layout-grid"],
      ["menu.model_builder", "/builders/model", "ti-box-model"],
    ]);
    expect(shape(items[3].children)).toEqual([
      ["menu.demos.categories", "/demos/categories", undefined],
      ["menu.demos.categoriesLazy", "/demos/categoriesLazy", undefined],
      ["menu.demos.listOnly", "/demos/listOnly", undefined],
      ["menu.demos.fieldset", "/demos/fieldset", undefined],
      ["menu.demos.overrides", "/demos/overrides", undefined],
      ["menu.demos.fieldsetCrud", "/demos/fieldsetCrud", undefined],
      ["menu.demos.noOperation", "/demos/noOperation", undefined],
      ["menu.demos.handlerForms", "/demos/handlerForms", "ti-hand-click"],
    ]);
    expect(shape(items[4].children)).toEqual([
      ["menu.layouts.grid", "/layouts/grid", undefined],
      ["menu.layouts.flex", "/layouts/flex", undefined],
    ]);
    expect(shape(items[5].children)).toEqual([
      ["menu.handlers.classes", "/handlers/classes", "ti-bug"],
      ["menu.handlers.property", "/handlers/property", "ti-bug"],
      ["menu.handlers.route", "/handlers/route", "ti-route"],
      ["menu.handlers.children", "/handlers/children", "ti-bug"],
      ["menu.handlers.visibility", "/handlers/visibility", "ti-eye"],
    ]);
    const en = JSON.parse(read("public/i18n/en.json")) as Record<string, any>;
    const pt = JSON.parse(read("public/i18n/pt.json")) as Record<string, any>;
    const resolveKey = (catalog: Record<string, any>, key: string) =>
      key.split(".").reduce((value, part) => value?.[part], catalog);
    const sprite = read("src/assets/icons-sprites.svg");
    const allLabels = [
      ...items.map((item) => item.label),
      ...items.flatMap((item) => (item.children ?? []).map((child) => child.label)),
    ];
    const allIcons = [
      ...items.map((item) => item.icon),
      ...items.flatMap((item) => (item.children ?? []).map((child) => child.icon)),
    ].filter((icon): icon is string => Boolean(icon));
    for (const label of allLabels) {
      expect([label, resolveKey(en, label)]).toEqual([label, expect.any(String)]);
      expect([label, resolveKey(pt, label)]).toEqual([label, expect.any(String)]);
    }
    for (const icon of allIcons) {
      expect([icon, sprite.includes(`id="tabler-${icon.replace(/^ti-/, "")}"`)]).toEqual([
        icon,
        true,
      ]);
    }
  });

  it("registers a route for every menu entry and drops the unregistered DemoModel", async () => {
    const items = await builMenu(buildDemoMenuRoutes(routes));
    const menuEntries = [
      ...items.filter((item) => Boolean(item.url)),
      ...items.flatMap((item) => item.children ?? []),
    ];
    const routePaths = new Set(routes.map((route) => route.path));
    for (const entry of menuEntries) {
      expect([entry.label, typeof entry.url]).toEqual([entry.label, "string"]);
      const pathName = String(entry.url).replace(/^\/+/, "");
      expect([entry.label, routePaths.has(pathName)]).toEqual([entry.label, true]);
    }
    expect(items[4].children?.map((item) => item.url)).toEqual([
      "/layouts/grid",
      "/layouts/flex",
    ]);
    expect(items[5].children?.map((item) => item.url)).toEqual([
      "/handlers/classes",
      "/handlers/property",
      "/handlers/route",
      "/handlers/children",
      "/handlers/visibility",
    ]);
    expect(exists("demo/models/DemoModel.ts")).toBe(false);
    expect(read("demo/models/index.ts")).not.toContain('"./DemoModel"');
    expect(routePaths.has("model/DemoModel/create")).toBe(false);
  });

  it("renders the menu footer logout that clears the logged user and navigates to login", async () => {
    function LocationProbe(): React.ReactElement {
      const location = useLocation();
      return <span data-testid="location">{location.pathname}</span>;
    }
    (window as unknown as Record<string, unknown>).loggedUser = "User";
    const menuService = new RgxMenuService();
    const view = render(
      <RgxServicesProvider menuService={menuService}>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <Routes>
            <Route
              path="*"
              element={
                <>
                  <AppMenuFooter />
                  <LocationProbe />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </RgxServicesProvider>
    );
    const logout = view.getByRole("button", { name: "Logout" });
    fireEvent.click(logout);
    await waitFor(() =>
      expect(view.getByTestId("location").textContent).toBe("/login")
    );
    expect(
      (window as unknown as Record<string, unknown>).loggedUser
    ).toBeUndefined();
    view.unmount();
  });

  it("keeps the collapsed footer logout button width token once", () => {
    const menuService = new RgxMenuService();
    menuService.setMenuState({ collapsed: true, fixed: false });
    const view = render(
      <RgxServicesProvider menuService={menuService}>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <AppMenuFooter />
        </MemoryRouter>
      </RgxServicesProvider>
    );
    const button = view.container.querySelector(
      ".dcf-app-menu-footer button"
    ) as HTMLElement;
    expect(button).toBeTruthy();
    expect(
      button.className.match(/w-\(--dcf-control-height\)/g) ?? []
    ).toHaveLength(1);
    expect(button.className).toContain("h-(--dcf-control-height)");
    expect(button.className).toContain("mx-auto flex");
    expect(button.getAttribute("aria-label")).toBe("Logout");
    expect(button.textContent).toBe("");
    view.unmount();
  });

  it("adds the reference menu chrome labels to both catalogs", () => {
    const en = JSON.parse(read("public/i18n/en.json")) as Record<string, any>;
    const pt = JSON.parse(read("public/i18n/pt.json")) as Record<string, any>;
    expect(en.menu.collapse).toBe("Collapse sidebar");
    expect(en.menu.fixed).toBe("Pin sidebar");
    expect(en.menu.expand).toBe("Expand sidebar");
    expect(en.menu.logout).toBe("Logout");
    expect(en.menu.features.label).toBe("Features");
    expect(en.menu.builders.label).toBe("Builders");
    expect(en.menu.demos.label).toBe("Demos");
    expect(pt.menu.collapse).toBe("Reduzir barra lateral");
    expect(pt.menu.fixed).toBe("Fixar menu");
    expect(pt.menu.expand).toBe("Expandir barra lateral");
    expect(pt.menu.logout).toBe("Sair");
    expect(pt.menu.features.label).toBe("Recursos");
    expect(pt.menu.builders.label).toBe("Construtores");
    expect(pt.menu.demos.label).toBe("Demos");
    expect(en.menu.features.ascii).toBe("ASCII art");
    expect(pt.menu.features.ascii).toBe("Arte ASCII");
    expect(en.menu.login).toBeTruthy();
    expect(pt.menu.login).toBeTruthy();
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
