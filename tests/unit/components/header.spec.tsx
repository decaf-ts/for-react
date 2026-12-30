/**
 * @module tests/unit/components/header.spec
 * @description Proves the `DecafHeader` contract: folder/theme parity/stories/registration and
 * theme override, fixed DOM order and conditional buttons, menu service delegation, back
 * navigation modes, title placement between slots, search visibility classes and shortcut
 * badge, independent theme/language controls, and no Ionic import with className on the root.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { fireEvent, render } from "@testing-library/react";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMenuService } from "../../../src/lib/services/RgxMenuService";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafHeader,
  type DecafHeaderProps,
} from "../../../src/lib/components/structure/header/DecafHeader";
import { headerTheme } from "../../../src/lib/components/structure/header/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "ab55080e";
const originalCache = I18nLoader.cache;

function loadReference(relativePath: string): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  ).replace(/^import\s+.*;\s*$/gm, "");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const exportsObj: Record<string, unknown> = {};
  const moduleObj = { exports: exportsObj };
  new Function("exports", "require", "module", js)(
    exportsObj,
    () => ({}),
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function renderHeader(
  props: DecafHeaderProps = {},
  options: { menuService?: RgxMenuService; routerService?: RgxRouterService } = {}
) {
  const content = (next: DecafHeaderProps) => (
    <RgxServicesProvider
      menuService={options.menuService}
      routerService={options.routerService}
    >
      <DecafHeader {...next} />
    </RgxServicesProvider>
  );
  const result = render(content(props));
  return {
    ...result,
    rerender(next: DecafHeaderProps = {}) {
      result.rerender(content(next));
    },
  };
}

describe("DecafHeader", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "menu.collapse": "Toggle navigation",
        "component.crud_form.back": "Back",
        "component.theme_toggle.to_light": "Switch to light",
        "component.theme_toggle.to_dark": "Switch to dark",
        "component.lang_toggle.change_language": "Change language",
      },
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", () => {
    for (const file of [
      "src/lib/components/structure/header/DecafHeader.tsx",
      "src/lib/components/structure/header/theme.ts",
      "src/lib/components/structure/header/header.css",
      "src/lib/components/structure/header/README.md",
      "src/lib/components/structure/header/DecafHeader.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/structure/header/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeSource).toContain("export interface IHeaderTheme");
    expect(themeSource).toContain("as const satisfies IHeaderTheme");
    const reference = loadReference(
      "src/lib/components/structure/header/theme.ts"
    );
    expect(headerTheme).toEqual(reference["headerTheme"]);
    expect(Object.keys(headerTheme)).toHaveLength(6);

    const story = read(
      "src/lib/components/structure/header/DecafHeader.stories.tsx"
    );
    for (const name of [
      "Default",
      "BackButton",
      "WithSearch",
      "Bare",
      "Slots",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    expect(story).toContain("header.css");
    const stylesheet = read(
      "src/lib/components/structure/header/header.css"
    );
    expect(stylesheet).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(stylesheet).toContain("--dcf-shell-header-height");
    expect(stylesheet).toContain("dcf-header-search");
    expect(stylesheet).toContain("dcf-header-menu-toggle");

    const componentSource = read(
      "src/lib/components/structure/header/DecafHeader.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(componentSource).toContain("ngx-decaf-header");

    const { container, rerender } = renderHeader({
      title: "Page",
      showBackButton: true,
    });
    expectThemeOverrideRendered({
      theme: headerTheme,
      container,
      rerender: (theme) =>
        rerender({ title: "Page", showBackButton: true, theme }),
    });
  });

  it("renders the built in order and hides the menu toggle and back button when switched off", () => {
    const { container, rerender } = renderHeader({
      title: "Dashboard",
      showBackButton: true,
      start: <span data-testid="start">Start</span>,
      end: <span data-testid="end">End</span>,
    });
    const header = container.querySelector("header") as HTMLElement;
    const children = Array.from(header.children);
    const menuToggle = container.querySelector(".dcf-header-menu-toggle") as HTMLElement;
    const backButton = container.querySelector(".dcf-header-back-button") as HTMLElement;
    const start = container.querySelector("[data-testid='start']") as HTMLElement;
    const title = container.querySelector("h1") as HTMLElement;
    const end = container.querySelector("[data-testid='end']") as HTMLElement;
    const controls = container.querySelector(".dcf-header-controls") as HTMLElement;
    const order = [menuToggle, backButton, start, title, end, controls].map(
      (element) => children.indexOf(element)
    );
    expect(order).toEqual([0, 1, 2, 3, 4, 5]);
    expect(order.every((index) => index >= 0)).toBe(true);

    rerender({
      title: "Dashboard",
      showMenuButton: false,
      showBackButton: false,
    });
    expect(container.querySelector(".dcf-header-menu-toggle")).toBeNull();
    expect(container.querySelector(".dcf-header-back-button")).toBeNull();
  });

  it("delegates the menu toggle to the menu service with the menu id", () => {
    const menuService = new RgxMenuService();
    const toggleSpy = jest.spyOn(menuService, "toggle");
    const { container, rerender } = renderHeader(
      { menuId: "main-menu", showSearch: false },
      { menuService }
    );
    fireEvent.click(
      container.querySelector(".dcf-header-menu-toggle") as HTMLButtonElement
    );
    expect(toggleSpy).toHaveBeenCalledWith("main-menu");

    rerender({ showSearch: false });
    fireEvent.click(
      container.querySelector(".dcf-header-menu-toggle") as HTMLButtonElement
    );
    expect(toggleSpy).toHaveBeenLastCalledWith(undefined);
    expect(toggleSpy).toHaveBeenCalledTimes(2);
  });

  it("navigates back by function route string and history when backButtonLink is set or unset", () => {
    const routerService = new RgxRouterService();
    const navigateSpy = jest
      .spyOn(routerService, "navigate")
      .mockResolvedValue(true);
    const backSpy = jest
      .spyOn(routerService, "backToLastPage")
      .mockImplementation(() => undefined);
    const link = jest.fn();
    const { container, rerender } = renderHeader(
      { showBackButton: true, backButtonLink: link, showSearch: false },
      { routerService }
    );
    const backButton = () =>
      container.querySelector(".dcf-header-back-button") as HTMLButtonElement;
    fireEvent.click(backButton());
    expect(link).toHaveBeenCalledTimes(1);
    expect(navigateSpy).not.toHaveBeenCalled();
    expect(backSpy).not.toHaveBeenCalled();

    rerender({
      showBackButton: true,
      backButtonLink: "/previous",
      showSearch: false,
    });
    fireEvent.click(backButton());
    expect(navigateSpy).toHaveBeenCalledWith("/previous");
    expect(link).toHaveBeenCalledTimes(1);
    expect(backSpy).not.toHaveBeenCalled();

    rerender({ showBackButton: true, showSearch: false });
    fireEvent.click(backButton());
    expect(backSpy).toHaveBeenCalledTimes(1);
  });

  it("renders the title between the start and end slots", () => {
    const { container } = renderHeader({
      title: "Dashboard",
      start: <span data-testid="start">Start</span>,
      end: <span data-testid="end">End</span>,
      showSearch: false,
    });
    const header = container.querySelector("header") as HTMLElement;
    const children = Array.from(header.children);
    const start = container.querySelector("[data-testid='start']") as HTMLElement;
    const title = container.querySelector("h1") as HTMLElement;
    const end = container.querySelector("[data-testid='end']") as HTMLElement;
    expect(title.textContent).toBe("Dashboard");
    expect(title.className).toContain("dcf-header-title");
    expect(children.indexOf(start)).toBeLessThan(children.indexOf(title));
    expect(children.indexOf(title)).toBeLessThan(children.indexOf(end));
  });

  it("switches the search box visibility classes by breakpoint and enables the shortcut badge", () => {
    const { container, rerender } = renderHeader({ title: "Page" });
    const search = () =>
      container.querySelector(".dcf-header-search") as HTMLElement | null;
    expect(search()).toBeTruthy();
    expect(search()!.className).toContain("dcf-header-search");
    expect(search()!.classList.contains("hidden")).toBe(true);
    expect(search()!.classList.contains("xl:block")).toBe(true);
    expect(search()!.classList.contains("block")).toBe(false);
    expect(search()!.classList.contains("w-full")).toBe(true);
    expect(search()!.classList.contains("xl:w-[430px]")).toBe(true);
    expect(search()!.textContent).toContain("⌘");
    expect(search()!.textContent).toContain("K");

    rerender({ title: "Page", searchBreakpoint: "always" });
    expect(search()!.classList.contains("block")).toBe(true);
    expect(search()!.classList.contains("hidden")).toBe(false);
    expect(search()!.classList.contains("xl:w-[430px]")).toBe(true);

    rerender({ title: "Page", searchBreakpoint: "lg" });
    expect(search()!.classList.contains("hidden")).toBe(true);
    expect(search()!.classList.contains("lg:block")).toBe(true);
    expect(search()!.classList.contains("w-full")).toBe(true);

    rerender({ title: "Page", showSearch: false });
    expect(search()).toBeNull();
  });

  it("toggles the theme and language controls independently", () => {
    const themeButton = (root: HTMLElement) =>
      root.querySelector(
        "button[aria-label='Switch to dark'], button[aria-label='Switch to light']"
      );
    const langButton = (root: HTMLElement) =>
      root.querySelector("button[aria-label='Change language']");
    const { container, rerender } = renderHeader({ title: "Page" });
    expect(themeButton(container)).toBeTruthy();
    expect(langButton(container)).toBeTruthy();

    rerender({ title: "Page", showThemeButton: false });
    expect(themeButton(container)).toBeNull();
    expect(langButton(container)).toBeTruthy();

    rerender({ title: "Page", showThemeButton: true, showLangButton: "full" });
    expect(themeButton(container)).toBeTruthy();
    expect(langButton(container)?.textContent).toContain("English");

    rerender({ title: "Page", showLangButton: false });
    expect(themeButton(container)).toBeTruthy();
    expect(langButton(container)).toBeNull();
  });

  it("imports no Ionic element and passes className to the header root", () => {
    const source = read(
      "src/lib/components/structure/header/DecafHeader.tsx"
    );
    expect(source).not.toMatch(/from\s+["']@ionic/);
    expect(source).not.toMatch(/<Ion[A-Z]/);
    expect(source).not.toContain("ion-menu");
    expect(source).not.toContain("ion-button");

    const { container } = renderHeader({
      className: "custom-header",
      uid: "header-root",
      showSearch: false,
    });
    const root = container.querySelector("header.ngx-decaf-header") as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.id).toBe("header-root");
    expect(root.classList.contains("dcf-header")).toBe(true);
    expect(root.classList.contains("ngx-decaf-header")).toBe(true);
    expect(root.classList.contains("custom-header")).toBe(true);
  });
});
