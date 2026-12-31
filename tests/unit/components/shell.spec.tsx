/**
 * @module tests/unit/components/shell.spec
 * @description Proves the `DecafShell` contract: ShellModel defaults and uimodel tag, folder
 * theme parity/stories/registration and theme override, split-pane layout with imenu/header/
 * logo/outlet, hosted input rerenders and menu option forwarding, model string and repository
 * resolution with defaults fallback, visibility bridges, header button rules, collapsed/fixed
 * state bridge, inset mode tokens and contrast, and projected main/top/footer content places.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, render, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import { uiModelOf } from "../../../src/lib/engine/decoration-readers";
import type { DecafRepository } from "../../../src/lib/engine/types";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMenuService } from "../../../src/lib/services/RgxMenuService";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafShell,
  type DecafShellProps,
} from "../../../src/lib/components/structure/shell/DecafShell";
import {
  ShellHeader,
  ShellLogo,
  ShellMenu,
  ShellModel,
} from "../../../src/lib/components/structure/shell/ShellModel";
import {
  SHELL_CONTENT_ID,
  shellTheme,
} from "../../../src/lib/components/structure/shell/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "ab55080e";
const originalCache = I18nLoader.cache;
const originalMatchMedia = window.matchMedia;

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

function installMatchMedia(initial: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const state = { matches: initial };
  const matchMedia = (query: string): MediaQueryList => {
    const mql = {
      get matches() {
        return state.matches;
      },
      media: query,
      onchange: null,
      addListener: (callback: (event: MediaQueryListEvent) => void) => {
        listeners.add(callback);
      },
      removeListener: (callback: (event: MediaQueryListEvent) => void) => {
        listeners.delete(callback);
      },
      addEventListener: (
        _type: string,
        callback: (event: MediaQueryListEvent) => void
      ) => {
        listeners.add(callback);
      },
      removeEventListener: (
        _type: string,
        callback: (event: MediaQueryListEvent) => void
      ) => {
        listeners.delete(callback);
      },
      dispatchEvent: () => false,
    };
    return mql as unknown as MediaQueryList;
  };
  (window as unknown as { matchMedia: unknown }).matchMedia = matchMedia;
  return {
    setMatches(next: boolean) {
      state.matches = next;
      for (const callback of Array.from(listeners)) {
        callback({ matches: next } as MediaQueryListEvent);
      }
    },
    restore() {
      (window as unknown as { matchMedia: unknown }).matchMedia =
        originalMatchMedia;
    },
  };
}

function renderShell(
  props: DecafShellProps = {},
  options: { menuService?: RgxMenuService } = {}
) {
  const content = (next: DecafShellProps) => (
    <RgxServicesProvider menuService={options.menuService}>
      <DecafShell {...next} />
    </RgxServicesProvider>
  );
  const result = render(content(props));
  return {
    ...result,
    rerender(next: DecafShellProps = {}) {
      result.rerender(content(next));
    },
  };
}

describe("DecafShell", () => {
  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "shell-spec",
    });
    const meta = getModelAndRepository("ShellModel");
    expect(meta).toBeTruthy();
    const repository = meta!.repository as DecafRepository<ShellModel>;
    let existing: ShellModel | undefined;
    try {
      existing = await repository.read("custom");
    } catch {
      existing = undefined;
    }
    if (!existing) {
      await repository.create(
        new ShellModel({
          id: "custom",
          inset: true,
          menu: new ShellMenu({
            glassEffect: false,
            borders: "top",
          }),
          header: new ShellHeader({ showSearch: false }),
          logo: new ShellLogo({ title: "Repo Brand" }),
        })
      );
    }
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "menu.collapse": "Toggle navigation",
        "menu.fixed": "Pin sidebar",
        "menu.expand": "Expand menu",
        "component.menu.main_navigation": "Main navigation",
        "component.crud_form.back": "Back",
        "component.theme_toggle.to_light": "Switch to light",
        "component.theme_toggle.to_dark": "Switch to dark",
        "component.lang_toggle.change_language": "Change language",
      },
    };
  });

  afterEach(() => {
    (window as unknown as { matchMedia: unknown }).matchMedia =
      originalMatchMedia;
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("defines ShellModel ShellMenu ShellHeader and ShellLogo defaults and the shell uimodel tag", () => {
    const shell = new ShellModel();
    expect(shell.id).toBe("main");
    expect(shell.inset).toBe(false);
    expect(shell.menu).toBeInstanceOf(ShellMenu);
    expect(shell.header).toBeInstanceOf(ShellHeader);
    expect(shell.logo).toBeInstanceOf(ShellLogo);

    expect(shell.menu.when).toBe("(min-width: 1200px)");
    expect(shell.menu.glassEffect).toBe(true);
    expect(shell.menu.fixedOnly).toBe(false);
    expect(shell.menu.collapseButtonPosition).toBe("inline");
    expect(shell.menu.hoverable).toBe(true);
    expect(shell.menu.borders).toBe("all");
    expect(shell.menu.filterHandler).toBeUndefined();

    expect(shell.header.showSearch).toBe(true);
    expect(shell.header.showThemeButton).toBe(true);
    expect(shell.header.showLangButton).toBe("icon");
    expect(shell.header.searchBreakpoint).toBe("xl");
    expect(shell.header.mobileOnly).toBe(false);

    expect(shell.logo.title).toBe("");
    expect(shell.logo.subtitle).toBe("");
    expect(shell.logo.iconSrc).toBeUndefined();
    expect(shell.logo.logoSrc).toBeUndefined();
    expect(shell.logo.logoSrcDark).toBeUndefined();
    expect(shell.logo.logoWidth).toBeUndefined();
    expect(shell.logo.logoHeight).toBeUndefined();
    expect(shell.logo.iconSize).toBeUndefined();
    expect(shell.logo.alt).toBeUndefined();

    expect(uiModelOf(ShellModel)?.tag).toBe("ngx-decaf-shell");

    const insetShell = new ShellModel({ inset: true });
    expect(insetShell.inset).toBe(true);
    expect(uiModelOf(ShellMenu)).toBeUndefined();
    expect(uiModelOf(ShellHeader)).toBeUndefined();
    expect(uiModelOf(ShellLogo)).toBeUndefined();
  });

  it("ships its folder theme parity stories registration and overrides every slot", () => {
    for (const file of [
      "src/lib/components/structure/shell/DecafShell.tsx",
      "src/lib/components/structure/shell/ShellModel.ts",
      "src/lib/components/structure/shell/theme.ts",
      "src/lib/components/structure/shell/shell.css",
      "src/lib/components/structure/shell/README.md",
      "src/lib/components/structure/shell/DecafShell.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read(
      "src/lib/components/structure/shell/theme.ts"
    );
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeSource).toContain("export interface IShellTheme");
    expect(themeSource).toContain("as const satisfies IShellTheme");
    const reference = loadReference(
      "src/lib/components/structure/shell/theme.ts"
    );
    expect(shellTheme).toEqual(reference["shellTheme"]);
    expect(SHELL_CONTENT_ID).toBe("dcf-shell-main");
    expect(SHELL_CONTENT_ID).toBe(reference["SHELL_CONTENT_ID"]);
    expect(Object.keys(shellTheme)).toHaveLength(4);

    const story = read(
      "src/lib/components/structure/shell/DecafShell.stories.tsx"
    );
    for (const name of [
      "Default",
      "CustomModel",
      "MenuOptions",
      "FooterItems",
      "CustomFooterComponent",
      "InsetPinned",
      "InsetCollapsed",
      "InsetPinnedDark",
      "InsetCollapsedDark",
      "MenuMain",
      "MenuTop",
      "MainContent",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    expect(story).toContain("shell.css");

    const stylesheet = read(
      "src/lib/components/structure/shell/shell.css"
    );
    expect(stylesheet).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(stylesheet).toContain(".dcf-shell");
    expect(stylesheet).toContain(".dcf-shell-content");

    const componentSource = read(
      "src/lib/components/structure/shell/DecafShell.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(componentSource).toContain("dcf-shell-pane");

    const menuService = new RgxMenuService();
    menuService.setRouteSnapshot({ data: { showMenu: false } });
    const { container, rerender } = renderShell({}, { menuService });
    expect(container.querySelector(".dcf-shell-full")).toBeTruthy();
    expectThemeOverrideRendered({
      theme: shellTheme,
      container,
      rerender: (theme) => rerender({ theme }),
    });
  });

  it("renders split pane with imenu header logo and outlet from ShellModel defaults", async () => {
    const { container } = renderShell();
    const pane = container.querySelector(
      "ion-split-pane"
    ) as HTMLElement & { contentId?: string; when?: string };
    expect(pane).toBeTruthy();
    expect(pane.contentId).toBe(SHELL_CONTENT_ID);
    expect(pane.when).toBe("(min-width: 1200px)");
    expect(pane.classList.contains("dcf-collapsed")).toBe(false);
    expect(pane.classList.contains("dcf-fixed")).toBe(false);
    expect(pane.classList.contains("dcf-shell-inset")).toBe(false);

    const ionMenu = container.querySelector("ion-menu") as HTMLElement;
    expect(ionMenu).toBeTruthy();
    expect(ionMenu.className).toContain("dcf-imenu");
    expect(ionMenu.className).toContain("dcf-imenu-glass");

    const logoHost = container.querySelector(
      ".dcf-menu-header .dcf-menu-header-brand > div"
    ) as HTMLElement;
    expect(logoHost).toBeTruthy();
    expect(logoHost.classList.contains("min-w-0")).toBe(true);
    const logo = logoHost.firstElementChild as HTMLElement;
    expect(logo.className).toContain("relative flex w-full items-center min-w-0");
    expect(logo.querySelectorAll("img").length).toBeGreaterThanOrEqual(1);

    const header = container.querySelector(
      "header.dcf-header"
    ) as HTMLElement;
    expect(header).toBeTruthy();
    expect(header.classList.contains("dcf-shell-header")).toBe(true);

    const column = container.querySelector(
      `#${SHELL_CONTENT_ID}`
    ) as HTMLElement;
    expect(column.classList.contains("dcf-shell")).toBe(true);
    const content = column.querySelector(".dcf-shell-content") as HTMLElement;
    expect(content).toBeTruthy();
    await waitFor(() =>
      expect(content.querySelector("ion-router-outlet")).toBeTruthy()
    );
  });

  it("re renders hosted inputs when the model changes and forwards menu options", async () => {
    const routes = [
      { path: "/a", menu: { label: "Visible A" } },
      { path: "/hidden", menu: { label: "Hidden B" } },
      { path: "/help", menu: { label: "Help", footer: true } },
    ];
    const modelFilter = jest.fn((route: { path?: string }) => route.path !== "/hidden");
    const fallbackFilter = jest.fn(() => true);
    const buildHandler = jest.fn((filtered: { path?: string }[]) =>
      filtered.map((route) => ({
        label:
          route.path === "/a"
            ? "Visible A"
            : route.path === "/help"
              ? "Help"
              : "Hidden B",
        url: route.path,
        footer: route.path === "/help",
      }))
    );
    const firstModel = new ShellModel({
      menu: new ShellMenu({
        glassEffect: false,
        fixedOnly: true,
        collapseButtonPosition: "below",
        hoverable: false,
        borders: "top",
        filterHandler: modelFilter,
      }),
      header: new ShellHeader({
        showSearch: false,
        showThemeButton: false,
        showLangButton: "full",
        searchBreakpoint: "lg",
      }),
      logo: new ShellLogo({ title: "Before" }),
    });
    const { container, rerender } = renderShell({
      model: firstModel,
      routes,
      menuHandlers: { filter: fallbackFilter, build: buildHandler },
    });
    await waitFor(() => expect(modelFilter).toHaveBeenCalled());
    expect(fallbackFilter).not.toHaveBeenCalled();
    await waitFor(() => expect(container.textContent).toContain("Before"));
    await waitFor(() => expect(container.textContent).toContain("Visible A"));
    expect(container.textContent).not.toContain("Hidden B");
    const ionMenu = () => container.querySelector("ion-menu") as HTMLElement;
    expect(ionMenu().className).not.toContain("dcf-imenu-glass");
    expect(ionMenu().className).toContain("dcf-imenu-no-hover");
    expect(
      (container.querySelector(".dcf-menu-header") as HTMLElement).classList.contains(
        "dcf-imenu-no-top-border"
      )
    ).toBe(false);
    expect(
      (container.querySelector(".dcf-menu-header") as HTMLElement).classList.contains(
        "dcf-menu-header-inline"
      )
    ).toBe(false);
    expect(
      (container.querySelector(".dcf-menu-footer") as HTMLElement).classList.contains(
        "dcf-imenu-no-bottom-border"
      )
    ).toBe(true);
    expect(container.querySelector(".dcf-header-search")).toBeNull();
    expect(
      container.querySelector("button[aria-label='Switch to dark']")
    ).toBeNull();
    expect(container.textContent).toContain("English");
    expect(container.querySelector(".dcf-menu-collapse-button")).toBeNull();

    const secondModel = new ShellModel({
      inset: true,
      menu: new ShellMenu({
        when: "(min-width: 900px)",
        glassEffect: true,
        borders: "none",
      }),
      header: new ShellHeader({
        showSearch: true,
        showThemeButton: true,
        showLangButton: false,
        searchBreakpoint: "always",
      }),
      logo: new ShellLogo({ title: "After" }),
    });
    const buildCalls = buildHandler.mock.calls.length;
    rerender({
      model: secondModel,
      routes,
      menuHandlers: { filter: fallbackFilter, build: buildHandler },
    });
    await waitFor(() => expect(container.textContent).toContain("After"));
    expect(container.textContent).not.toContain("Before");
    await waitFor(() => expect(fallbackFilter).toHaveBeenCalled());
    expect(buildHandler.mock.calls.length).toBeGreaterThan(buildCalls);
    await waitFor(() =>
      expect(ionMenu().className).toContain("dcf-imenu-glass")
    );
    const pane = container.querySelector(
      "ion-split-pane"
    ) as HTMLElement & { when?: string };
    expect(pane.classList.contains("dcf-shell-inset")).toBe(true);
    expect(pane.when).toBe("(min-width: 900px)");
    expect(
      (container.querySelector(".dcf-menu-header") as HTMLElement).classList.contains(
        "dcf-imenu-no-top-border"
      )
    ).toBe(true);
    expect(
      (container.querySelector(".dcf-menu-footer") as HTMLElement).classList.contains(
        "dcf-imenu-no-bottom-border"
      )
    ).toBe(true);
    expect(container.querySelector(".dcf-header-search")).toBeTruthy();
    expect(
      container.querySelector(
        "button[aria-label='Switch to dark'], button[aria-label='Switch to light']"
      )
    ).toBeTruthy();
    expect(container.querySelector("button[aria-label='Change language']")).toBeNull();
  });

  it("reads model string and repository record by modelId and falls back to defaults", async () => {
    const loaded = renderShell({ model: "ShellModel", modelId: "custom" });
    await waitFor(() =>
      expect(
        (loaded.container.querySelector("ion-split-pane") as HTMLElement).classList.contains(
          "dcf-shell-inset"
        )
      ).toBe(true)
    );
    await waitFor(() =>
      expect(loaded.container.textContent).toContain("Repo Brand")
    );
    expect(loaded.container.querySelector(".dcf-header-search")).toBeNull();
    expect(
      (loaded.container.querySelector("ion-menu") as HTMLElement).className
    ).not.toContain("dcf-imenu-glass");
    expect(
      (loaded.container.querySelector(".dcf-menu-header") as HTMLElement).classList.contains(
        "dcf-imenu-no-top-border"
      )
    ).toBe(false);
    loaded.unmount();

    const instance = new ShellModel({
      logo: new ShellLogo({ title: "Instance Wins" }),
    });
    const instanceRendered = renderShell({
      model: instance,
      modelId: "custom",
    });
    expect(instanceRendered.container.textContent).toContain("Instance Wins");
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(instanceRendered.container.textContent).toContain("Instance Wins");
    expect(instanceRendered.container.textContent).not.toContain("Repo Brand");
    expect(
      (instanceRendered.container.querySelector("ion-split-pane") as HTMLElement).classList.contains(
        "dcf-shell-inset"
      )
    ).toBe(false);
    instanceRendered.unmount();

    const fallback = renderShell({ model: "ShellModel", modelId: "missing-id" });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    const fallbackPane = fallback.container.querySelector(
      "ion-split-pane"
    ) as HTMLElement & { when?: string };
    expect(fallbackPane.classList.contains("dcf-shell-inset")).toBe(false);
    expect(fallbackPane.when).toBe("(min-width: 1200px)");
    expect(
      (fallback.container.querySelector("ion-menu") as HTMLElement).className
    ).toContain("dcf-imenu-glass");
    expect(fallback.container.querySelector(".dcf-header-search")).toBeTruthy();
    expect(fallback.container.querySelector(".dcf-logo-title")).toBeNull();
  });

  it("removes imenu when visible false and header when headerVisible false", async () => {
    const menuService = new RgxMenuService();
    const { container } = renderShell({}, { menuService });
    expect(container.querySelector("ion-menu")).toBeTruthy();
    expect(container.querySelector(".dcf-header")).toBeTruthy();

    act(() => {
      menuService.setRouteSnapshot({ data: { showMenu: false } });
    });
    await waitFor(() => expect(container.querySelector("ion-menu")).toBeNull());
    const column = () =>
      container.querySelector(`#${SHELL_CONTENT_ID}`) as HTMLElement;
    expect(column().classList.contains("dcf-shell-full")).toBe(true);
    expect(container.querySelector(".dcf-header")).toBeTruthy();

    act(() => {
      menuService.setRouteSnapshot({
        data: { showMenu: true, showHeader: false },
      });
    });
    await waitFor(() => expect(container.querySelector("ion-menu")).toBeTruthy());
    expect(container.querySelector(".dcf-header")).toBeNull();
    expect(column().classList.contains("dcf-shell-full")).toBe(false);
  });

  it("binds header back and menu buttons to operation and model id", async () => {
    const menuService = new RgxMenuService();
    const { container } = renderShell({}, { menuService });
    const menuButton = () =>
      container.querySelector(".dcf-header .dcf-header-menu-toggle");
    const backButton = () =>
      container.querySelector(".dcf-header .dcf-header-back-button");
    expect(menuButton()).toBeTruthy();
    expect(backButton()).toBeNull();

    act(() => {
      menuService.setRouteSnapshot({ data: { operation: "read" } });
    });
    await waitFor(() => expect(backButton()).toBeTruthy());
    expect(menuButton()).toBeTruthy();

    act(() => {
      menuService.setRouteSnapshot({
        data: { operation: "read" },
        params: { modelId: "7" },
      });
    });
    await waitFor(() => expect(menuButton()).toBeNull());
    expect(backButton()).toBeTruthy();

    act(() => {
      menuService.setRouteSnapshot({
        data: { operation: "update" },
        params: { modelId: "7" },
      });
    });
    await waitFor(() => expect(menuButton()).toBeNull());
    expect(backButton()).toBeTruthy();

    act(() => {
      menuService.setRouteSnapshot({ data: { operation: "create" } });
    });
    await waitFor(() => expect(menuButton()).toBeNull());
    expect(backButton()).toBeTruthy();
  });

  it("bridges collapsed and fixed state onto split pane and content width classes", async () => {
    const media = installMatchMedia(true);
    const menuService = new RgxMenuService();
    const { container } = renderShell({ className: "spec-shell" }, { menuService });
    const pane = () =>
      container.querySelector("ion-split-pane") as HTMLElement;
    const ionMenu = () =>
      container.querySelector("ion-menu") as HTMLElement;
    await waitFor(() =>
      expect(pane().classList.contains("dcf-collapsed")).toBe(true)
    );
    expect(ionMenu().classList.contains("dcf-collapsed")).toBe(true);
    expect(pane().classList.contains("dcf-fixed")).toBe(false);

    const pin = () =>
      container.querySelector(
        ".dcf-menu-collapse-button"
      ) as HTMLButtonElement;
    await waitFor(() => expect(pin()).toBeTruthy());
    await act(async () => {
      (pin() as HTMLButtonElement).click();
    });
    await waitFor(() =>
      expect(pane().classList.contains("dcf-collapsed")).toBe(false)
    );
    expect(pane().classList.contains("dcf-fixed")).toBe(false);

    await act(async () => {
      (pin() as HTMLButtonElement).click();
    });
    await waitFor(() =>
      expect(pane().classList.contains("dcf-fixed")).toBe(true)
    );
    expect(pane().classList.contains("dcf-collapsed")).toBe(false);
    expect(ionMenu().classList.contains("dcf-fixed")).toBe(true);

    await act(async () => {
      (pin() as HTMLButtonElement).click();
    });
    await waitFor(() =>
      expect(pane().classList.contains("dcf-collapsed")).toBe(true)
    );
    expect(pane().classList.contains("dcf-fixed")).toBe(false);

    act(() => {
      menuService.setMenuState({ collapsed: false, fixed: true });
    });
    await waitFor(() => {
      expect(pane().classList.contains("dcf-fixed")).toBe(true);
      expect(pane().classList.contains("dcf-collapsed")).toBe(false);
    });
    expect(ionMenu().classList.contains("dcf-fixed")).toBe(true);
    const column = container.querySelector(
      `#${SHELL_CONTENT_ID}`
    ) as HTMLElement;
    expect(column.classList.contains("dcf-shell")).toBe(true);
    expect(column.classList.contains("spec-shell")).toBe(true);
    media.restore();
  });

  it("marks inset mode on the split pane and keeps inset tokens and contrast", () => {
    const inset = renderShell({ model: new ShellModel({ inset: true }) });
    expect(
      inset.container.querySelector("ion-split-pane")?.classList.contains(
        "dcf-shell-inset"
      )
    ).toBe(true);
    inset.unmount();

    const normal = renderShell();
    expect(
      normal.container.querySelector("ion-split-pane")?.classList.contains(
        "dcf-shell-inset"
      )
    ).toBe(false);
    normal.unmount();

    const stylesheet = read("src/lib/components/structure/shell/shell.css");
    expect(stylesheet).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(stylesheet).toContain("--dcf-shell-inset-gap: 0.5rem");
    expect(stylesheet).toContain("--dcf-shell-inset-radius: 0.5rem");
    expect(stylesheet).toMatch(
      /:root\s*\{[\s\S]*?--dcf-shell-inset-frame-color: var\(--dcf-color-gray-0\)/
    );
    expect(stylesheet).toMatch(
      /\.dcf-palette-dark\s*\{[\s\S]*?--dcf-shell-inset-frame-color: var\(--dcf-color-gray-10\)/
    );
    expect(stylesheet).toMatch(
      /ion-split-pane\.dcf-shell-inset\.split-pane-visible \.dcf-shell\s*\{[^}]*margin-left: calc\(var\(--dcf-sidebar-width\) \+ var\(--dcf-shell-inset-gap\)\)/
    );
    expect(stylesheet).toMatch(
      /ion-split-pane\.dcf-shell-inset\.split-pane-visible\.dcf-fixed \.dcf-shell,[\s\S]*?\{[^}]*margin-left: var\(--dcf-shell-inset-gap\)/
    );
    expect(stylesheet).toMatch(
      /ion-split-pane\.dcf-shell-inset\.split-pane-visible:has\(ion-menu\.dcf-imenu-no-hover\) \.dcf-shell,[\s\S]*?\{[^}]*margin-left: var\(--dcf-shell-inset-gap\)/
    );
    expect(stylesheet).toMatch(
      /ion-split-pane\.dcf-shell-inset\.split-pane-visible \.dcf-shell-full\s*\{[^}]*margin-left: var\(--dcf-shell-inset-gap\)/
    );

    const luminance = (hex: string): number => {
      const value = hex.replace("#", "");
      const channels = [0, 2, 4].map((offset) => {
        const raw = parseInt(value.slice(offset, offset + 2), 16) / 255;
        return raw <= 0.03928
          ? raw / 12.92
          : Math.pow((raw + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    };
    const contrast = (foreground: string, background: string): number => {
      const a = luminance(foreground);
      const b = luminance(background);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const mix = (foreground: string, background: string, weight: number): string => {
      const channel = (offset: number): number =>
        Math.round(
          parseInt(foreground.slice(offset, offset + 2), 16) * weight +
            parseInt(background.slice(offset, offset + 2), 16) * (1 - weight)
        );
      return [0, 2, 4]
        .map((offset) => channel(offset).toString(16).padStart(2, "0"))
        .join("");
    };
    // Frame colours: light one step below white (gray-0 -> gray-50), dark one step
    // below the panel (gray-10 -> gray-950).
    const lightFrame = "f9fafb";
    const darkFrame = "030712";
    const lightText = "101828";
    const darkText = "ffffff";
    expect(contrast(lightText, lightFrame)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(mix(lightText, lightFrame, 0.72), lightFrame)
    ).toBeGreaterThanOrEqual(4.5);
    expect(contrast(darkText, darkFrame)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(mix(darkText, darkFrame, 0.72), darkFrame)
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("replaces outlet with main prop and forwards menuTop menuMain and footer", async () => {
    const { container } = renderShell({
      main: <span data-testid="shell-main">Custom main</span>,
      menuTop: <span data-testid="shell-top">Custom top</span>,
      menuMain: <span data-testid="shell-panel">Custom panel</span>,
      footer: <span data-testid="shell-footer">Custom footer</span>,
    });
    const content = container.querySelector(".dcf-shell-content") as HTMLElement;
    expect(content.querySelector("[data-testid='shell-main']")).toBeTruthy();
    expect(container.querySelector("ion-router-outlet")).toBeNull();
    expect(
      container.querySelector("[data-menu-top] [data-testid='shell-top']")
    ).toBeTruthy();
    expect(
      container.querySelector("nav [data-testid='shell-panel']")
    ).toBeTruthy();
    expect(container.querySelector(".dcf-menu-main-items")).toBeNull();
    expect(
      container.querySelector(".dcf-menu-footer [data-testid='shell-footer']")
    ).toBeTruthy();
    expect(container.querySelector(".dcf-menu-footer-items")).toBeNull();
    container.parentElement?.removeChild(container);

    const fallbackFooter = renderShell({
      routes: [
        { path: "/home", menu: { label: "Home", icon: "ti-home" } },
        {
          path: "/help",
          menu: { label: "Footer Help", icon: "ti-help", footer: true },
        },
      ],
    });
    await waitFor(() => {
      const footerItems = fallbackFooter.container.querySelector(
        ".dcf-menu-footer-items"
      );
      expect(footerItems).toBeTruthy();
      expect(footerItems?.textContent).toContain("Footer Help");
      expect(footerItems?.textContent).not.toContain("Home");
    });
  });
});
