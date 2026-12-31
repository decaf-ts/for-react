/**
 * @module tests/unit/components/menu.spec
 * @description Proves the `DecafMenu` contract: folder/theme parity/stories/registration and
 * theme override, the route build pipeline with filters, sequence guard and error logging,
 * menu service registration, SidebarToggle events and collapse cycle, breakpoint and fixedOnly,
 * markup/aria wiring, independent dropdowns and active-route resolution, collapsed rail markers
 * and depth indents, footer splitting with projected content and ARIA keyboard navigation.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import * as common from "../../../src/lib/for-react-common";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMenuService } from "../../../src/lib/services/RgxMenuService";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafMenu,
  type DecafMenuProps,
} from "../../../src/lib/components/menu/DecafMenu";
import type {
  IDcfMenuItem,
  IDcfRouteOptions,
} from "../../../src/lib/components/menu/menu.builder";
import { menuTheme, MENU_FALLBACK_ICON } from "../../../src/lib/components/menu/theme";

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
  const listeners = new Set<{
    query: string;
    callback: (event: MediaQueryListEvent) => void;
  }>();
  const state = {
    matches: initial,
    queries: [] as string[],
  };
  const matchMedia = (query: string): MediaQueryList => {
    state.queries.push(query);
    const mql = {
      get matches() {
        return state.matches;
      },
      media: query,
      onchange: null,
      addListener: (callback: (event: MediaQueryListEvent) => void) => {
        listeners.add({ query, callback });
      },
      removeListener: (callback: (event: MediaQueryListEvent) => void) => {
        for (const entry of Array.from(listeners)) {
          if (entry.callback === callback) listeners.delete(entry);
        }
      },
      addEventListener: (
        _type: string,
        callback: (event: MediaQueryListEvent) => void
      ) => {
        listeners.add({ query, callback });
      },
      removeEventListener: (
        _type: string,
        callback: (event: MediaQueryListEvent) => void
      ) => {
        for (const entry of Array.from(listeners)) {
          if (entry.callback === callback) listeners.delete(entry);
        }
      },
      dispatchEvent: () => false,
    };
    return mql as unknown as MediaQueryList;
  };
  (window as unknown as { matchMedia: unknown }).matchMedia = matchMedia;
  return {
    queries: state.queries,
    setMatches(next: boolean) {
      state.matches = next;
      for (const entry of Array.from(listeners)) {
        entry.callback({
          matches: next,
          media: entry.query,
        } as MediaQueryListEvent);
      }
    },
    restore() {
      (window as unknown as { matchMedia: unknown }).matchMedia =
        originalMatchMedia;
    },
  };
}

function renderMenu(
  props: DecafMenuProps = {},
  options: {
    router?: string[];
    menuService?: RgxMenuService;
  } = {}
) {
  const content = (next: DecafMenuProps) => {
    const inner = (
      <RgxServicesProvider menuService={options.menuService}>
        <DecafMenu {...next} />
      </RgxServicesProvider>
    );
    return options.router ? (
      <MemoryRouter initialEntries={options.router}>{inner}</MemoryRouter>
    ) : (
      inner
    );
  };
  const result = render(content(props));
  return {
    ...result,
    rerender(next: DecafMenuProps = {}) {
      result.rerender(content(next));
    },
  };
}

const baseItems: IDcfMenuItem[] = [
  { label: "nav.home", url: "/home", icon: "ti-home" },
  {
    label: "nav.catalogue",
    icon: "ti-box",
    separator: true,
    children: [
      { label: "nav.products", url: "/products", icon: "ti-tag" },
      { label: "nav.categories", url: "/categories", icon: "ti-list" },
    ],
  },
  {
    label: "nav.settings",
    icon: "ti-settings",
    children: [{ label: "nav.profile", url: "/profile", icon: "ti-user" }],
  },
  { label: "nav.help", url: "/help", icon: "ti-help", footer: true },
];

describe("DecafMenu", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.menu.main_navigation": "Main navigation",
        "menu.fixed": "Pin sidebar",
        "nav.home": "Home",
        "nav.catalogue": "Catalogue",
        "nav.products": "Products",
        "nav.categories": "Categories",
        "nav.settings": "Settings",
        "nav.profile": "Profile",
        "nav.help": "Help",
        "group.sep": "Section",
        "leaf.a": "Leaf A",
        "leaf.b": "Leaf B",
        "leaf.c": "Leaf C",
        "footer.leaf": "Footer leaf",
        "dropdown.plain": "Dropdown",
        "heading.plain": "Heading",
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

  it("ships its folder theme parity stories registration and overrides every slot", () => {
    for (const file of [
      "src/lib/components/menu/DecafMenu.tsx",
      "src/lib/components/menu/DecafMenuList.tsx",
      "src/lib/components/menu/menu.builder.ts",
      "src/lib/components/menu/theme.ts",
      "src/lib/components/menu/menu.css",
      "src/lib/components/menu/README.md",
      "src/lib/components/menu/DecafMenu.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/menu/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    const reference = loadReference("src/lib/components/menu/theme.ts");
    expect(menuTheme).toEqual(reference["menuTheme"]);
    expect(MENU_FALLBACK_ICON).toBe("ti-file");
    expect(MENU_FALLBACK_ICON).toBe(reference["MENU_FALLBACK_ICON"]);
    expect(Object.keys(menuTheme)).toHaveLength(30);
    expect(menuTheme.separatorButton).toContain(
      "h-[calc(var(--dcf-control-height)*8/9)]"
    );

    const story = read("src/lib/components/menu/DecafMenu.stories.tsx");
    for (const name of [
      "Default",
      "Collapsed",
      "WithFilter",
      "ActiveRoute",
      "Fixed",
      "Empty",
      "WithFooterItems",
      "WithProjectedFooter",
      "NarrowViewport",
      "DarkMode",
      "MenuMain",
      "MenuTop",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    expect(story).toContain("menu.css");
    const stylesheet = read("src/lib/components/menu/menu.css");
    expect(stylesheet).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(stylesheet).toContain("dcf-menu-panel");
    expect(stylesheet).not.toMatch(/\.dcf-menu-panel\s*\{[^}]*display:\s*block/);
    expect(stylesheet).toContain("grid-rows-");

    const componentSource = read("src/lib/components/menu/DecafMenu.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(componentSource).toContain("dcf-menu");
    expect(componentSource).not.toMatch(/@ionic\/react/);
    expect(read("src/lib/components/menu/DecafMenuList.tsx")).toContain(
      "ngx-decaf-menu-list"
    );

    const media = installMatchMedia(true);
    const themeItems: IDcfMenuItem[] = [
      { label: "heading.plain", separator: true },
      {
        label: "group.sep",
        separator: true,
        children: [{ label: "leaf.a", url: "/a", icon: "ti-home" }],
      },
      {
        label: "dropdown.plain",
        icon: "ti-settings",
        expanded: true,
        children: [{ label: "leaf.b", url: "/b", icon: "ti-user" }],
      },
      { label: "leaf.c", url: "/c", icon: "ti-box" },
      { label: "footer.leaf", url: "/help", icon: "ti-help", footer: true },
    ];
    const first = renderMenu({ items: themeItems, fixed: true });
    expectThemeOverrideRendered({
      theme: menuTheme,
      container: first.container,
      rerender: (theme) =>
        first.rerender({ items: themeItems, fixed: true, theme }),
    });
    first.unmount();

    const second = renderMenu({ items: themeItems, collapsed: true });
    expectThemeOverrideRendered({
      theme: menuTheme,
      container: second.container,
      rerender: (theme) =>
        second.rerender({ items: themeItems, collapsed: true, theme }),
    });
    media.restore();
  });

  it("renders explicit items without building and fills the menu from routes through the builder", async () => {
    const buildHandler = jest.fn(() => [{ label: "nav.home", url: "/home" }]);
    const first = renderMenu({ items: baseItems, buildHandler });
    await act(async () => {
      await Promise.resolve();
    });
    expect(buildHandler).not.toHaveBeenCalled();
    expect(first.container.querySelector("nav")?.textContent).toContain("Home");
    first.unmount();

    const routes: IDcfRouteOptions[] = [
      { path: "/dashboard", menu: { label: "nav.home", icon: "ti-home" } },
    ];
    const defaultBuilt = renderMenu({ routes });
    await waitFor(() =>
      expect(defaultBuilt.container.querySelector("nav")?.textContent).toContain(
        "Home"
      )
    );
    expect(
      defaultBuilt.container.querySelector("a[href='/dashboard']")
    ).toBeTruthy();
    defaultBuilt.unmount();

    const customBuild = jest.fn(() => [{ label: "leaf.a", url: "/custom" }]);
    const custom = renderMenu({
      routes,
      buildHandler: customBuild,
    });
    await waitFor(() => expect(customBuild).toHaveBeenCalledTimes(1));
    expect(customBuild.mock.calls[0][0]).toEqual(routes);
    await waitFor(() =>
      expect(custom.container.querySelector("a[href='/custom']")).toBeTruthy()
    );
  });

  it("applies the filter before the build handler and rebuilds when handlers change", async () => {
    const order: string[] = [];
    const routes: IDcfRouteOptions[] = [
      { path: "/one", menu: { label: "nav.home" } },
      { path: "/two", menu: { label: "nav.help" } },
    ];
    const filterOne = jest.fn((route: IDcfRouteOptions) => {
      order.push(`filter1:${route.path}`);
      return true;
    });
    const build = jest.fn((filtered: IDcfRouteOptions[]) => {
      order.push(`build:${filtered.map((r) => r.path).join(",")}`);
      return filtered.map((r) => ({
        label: r.menu?.label ?? "",
        url: r.path,
      }));
    });
    const { rerender } = renderMenu({
      routes,
      filterHandler: filterOne,
      buildHandler: build,
    });
    await waitFor(() => expect(build).toHaveBeenCalledTimes(1));
    expect(order).toEqual([
      "filter1:/one",
      "filter1:/two",
      "build:/one,/two",
    ]);

    order.length = 0;
    const filterTwo = jest.fn(async (route: IDcfRouteOptions) => {
      order.push(`filter2:${route.path}`);
      await Promise.resolve();
      return route.path !== "/two";
    });
    rerender({
      routes,
      filterHandler: filterTwo,
      buildHandler: build,
    });
    await waitFor(() => expect(build).toHaveBeenCalledTimes(2));
    expect(order).toEqual(["filter2:/one", "filter2:/two", "build:/one"]);
    expect(build.mock.calls[1][0]).toEqual([routes[0]]);
  });

  it("guards async builds against stale results and logs one error keeping previous items", async () => {
    const errorLogger = jest.fn();
    const getLoggerSpy = jest
      .spyOn(common, "getLogger")
      .mockReturnValue({ error: errorLogger } as never);
    let releaseFirst: (value: IDcfMenuItem[]) => void = () => undefined;
    let releaseSecond: (value: IDcfMenuItem[]) => void = () => undefined;
    const firstBuild = new Promise<IDcfMenuItem[]>((resolve) => {
      releaseFirst = resolve;
    });
    const secondBuild = new Promise<IDcfMenuItem[]>((resolve) => {
      releaseSecond = resolve;
    });
    const buildHandler = jest.fn((filtered: IDcfRouteOptions[]) =>
      filtered[0]?.path === "/first" ? firstBuild : secondBuild
    );
    const { rerender, container } = renderMenu({
      routes: [{ path: "/first", menu: { label: "nav.home" } }],
      buildHandler,
    });
    await waitFor(() => expect(buildHandler).toHaveBeenCalledTimes(1));

    rerender({
      routes: [{ path: "/second", menu: { label: "nav.help" } }],
      buildHandler,
    });
    await waitFor(() => expect(buildHandler).toHaveBeenCalledTimes(2));

    await act(async () => {
      releaseFirst([{ label: "leaf.a", url: "/stale" }]);
      await Promise.resolve();
    });
    expect(container.querySelector("a[href='/stale']")).toBeNull();

    await act(async () => {
      releaseSecond([{ label: "leaf.b", url: "/fresh" }]);
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(container.querySelector("a[href='/fresh']")).toBeTruthy()
    );
    expect(container.querySelector("a[href='/stale']")).toBeNull();

    const failingBuild = jest.fn(() => Promise.reject(new Error("boom")));
    rerender({
      routes: [{ path: "/fail", menu: { label: "nav.home" } }],
      buildHandler: failingBuild,
    });
    await waitFor(() => expect(failingBuild).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(errorLogger).toHaveBeenCalledTimes(1));
    expect(errorLogger).toHaveBeenCalledWith(expect.any(Error));
    expect(container.querySelector("a[href='/fresh']")).toBeTruthy();
    getLoggerSpy.mockRestore();
  });

  it("registers in the menu service emits SidebarToggle and applies the three state collapse cycle", async () => {
    const media = installMatchMedia(true);
    const service = new RgxMenuService();
    const persistSpy = jest.spyOn(service, "persistMenuState");
    const events: boolean[] = [];
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ collapsed: boolean }>).detail;
      events.push(detail.collapsed);
    };
    window.addEventListener("SidebarToggle", listener);
    const { container } = renderMenu(
      { uid: "main-menu", items: baseItems, collapsible: true },
      { menuService: service }
    );

    const aside = () => container.querySelector("aside") as HTMLElement;
    const collapseButton = () =>
      container.querySelector(
        `button[aria-label="Pin sidebar"]`
      ) as HTMLButtonElement;
    expect(media.queries).toContain("(min-width: 1200px)");
    await waitFor(() =>
      expect(aside().classList.contains("w-[90px]")).toBe(true)
    );
    events.length = 0;
    expect(collapseButton().getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(collapseButton());
    expect(aside().classList.contains("w-[var(--dcf-sidebar-width-expanded)]")).toBe(
      true
    );
    expect(collapseButton().getAttribute("aria-pressed")).toBe("false");
    expect(persistSpy).toHaveBeenLastCalledWith(false, false);
    expect(events).toEqual([false]);

    fireEvent.click(collapseButton());
    expect(collapseButton().getAttribute("aria-pressed")).toBe("true");
    expect(persistSpy).toHaveBeenLastCalledWith(false, true);
    expect(events).toEqual([false]);

    fireEvent.click(collapseButton());
    expect(aside().classList.contains("w-[90px]")).toBe(true);
    expect(collapseButton().getAttribute("aria-pressed")).toBe("false");
    expect(persistSpy).toHaveBeenLastCalledWith(true, false);
    expect(events).toEqual([false, true]);

    // Menu service registration: toggling through the service expands the rail.
    act(() => {
      service.toggle("main-menu");
    });
    expect(aside().classList.contains("w-[var(--dcf-sidebar-width-expanded)]")).toBe(
      true
    );
    window.removeEventListener("SidebarToggle", listener);
    media.restore();
  });

  it("runs matchMedia at the breakpoint resets state below it and keeps fixedOnly pinned", async () => {
    const media = installMatchMedia(false);
    const service = new RgxMenuService();
    const first = renderMenu(
      { uid: "bp-menu", items: baseItems, breakpoint: 900 },
      { menuService: service }
    );
    expect(media.queries).toContain("(min-width: 900px)");
    const aside = () => first.container.querySelector("aside") as HTMLElement;
    expect(aside().classList.contains("w-[90px]")).toBe(false);

    act(() => {
      media.setMatches(true);
    });
    await waitFor(() =>
      expect(aside().classList.contains("w-[90px]")).toBe(true)
    );

    const button = () =>
      first.container.querySelector(
        "button[aria-label='Pin sidebar']"
      ) as HTMLButtonElement;
    fireEvent.click(button());
    fireEvent.click(button());
    expect(button().getAttribute("aria-pressed")).toBe("true");

    act(() => {
      media.setMatches(false);
    });
    await waitFor(() => {
      expect(button()).toBeNull();
      expect(aside().classList.contains("w-[var(--dcf-sidebar-width-expanded)]")).toBe(
        true
      );
      expect(aside().classList.contains("w-[90px]")).toBe(false);
    });
    act(() => {
      media.setMatches(true);
    });
    await waitFor(() =>
      expect(aside().classList.contains("w-[90px]")).toBe(true)
    );
    expect(button().getAttribute("aria-pressed")).toBe("false");
    first.unmount();

    const pinned = renderMenu(
      { uid: "pinned-menu", items: baseItems, fixedOnly: true },
      { menuService: new RgxMenuService() }
    );
    await waitFor(() =>
      expect(
        (pinned.container.querySelector("aside") as HTMLElement).classList.contains(
          "w-[var(--dcf-sidebar-width-expanded)]"
        )
      ).toBe(true)
    );
    expect(
      pinned.container.querySelector("button[aria-label='Pin sidebar']")
    ).toBeNull();
    act(() => {
      pinned.unmount();
    });
    media.restore();
  });

  it("renders nav leaves separators and dropdown buttons with translated labels and aria wiring", async () => {
    const { container } = renderMenu({ items: baseItems }, { router: ["/home"] });
    const nav = container.querySelector("nav") as HTMLElement;
    expect(nav.getAttribute("aria-label")).toBe("Main navigation");
    expect(nav.textContent).toContain("Home");
    expect(nav.textContent).toContain("Catalogue");
    expect(nav.textContent).toContain("Settings");
    expect(nav.textContent).not.toContain("nav.home");

    const home = container.querySelector("a[href='/home']") as HTMLAnchorElement;
    expect(home).toBeTruthy();
    expect(home.getAttribute("aria-current")).toBe("page");

    const separatorButton = container.querySelector(
      "button[aria-controls]"
    ) as HTMLButtonElement;
    const controls = separatorButton.getAttribute("aria-controls") as string;
    expect(separatorButton.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector(`[id="${controls}"]`)).toBeTruthy();
    expect(separatorButton.textContent).toContain("Catalogue");
    fireEvent.click(separatorButton);
    expect(separatorButton.getAttribute("aria-expanded")).toBe("false");

    const settingsButton = Array.from(
      container.querySelectorAll("button[aria-expanded]")
    ).find((button) => button.textContent?.includes("Settings")) as HTMLButtonElement;
    expect(settingsButton).toBeTruthy();
    expect(settingsButton.getAttribute("aria-expanded")).toBe("false");
    expect(
      settingsButton.querySelector("svg.tabler-icon-settings")
    ).toBeTruthy();
    await waitFor(() =>
      expect(
        container.querySelector("a[href='/profile']")
      ).toBeTruthy()
    );
  });

  it("keeps dropdowns independent and tracks the active leaf by exact url then activeWhen", async () => {
    const items: IDcfMenuItem[] = [
      {
        label: "nav.catalogue",
        icon: "ti-box",
        children: [
          { label: "nav.products", url: "/products", icon: "ti-tag" },
        ],
      },
      {
        label: "nav.settings",
        icon: "ti-settings",
        children: [
          { label: "nav.profile", url: "/profile", icon: "ti-user" },
          // activeWhen on a leaf inside the second dropdown
        ],
      },
      { label: "nav.help", url: "/orders", icon: "ti-help", activeWhen: ["orders"] },
    ];
    const first = renderMenu({ items }, { router: ["/products?sort=asc#top"] });
    const getButtons = (root: HTMLElement) =>
      Array.from(root.querySelectorAll("button[aria-expanded]")) as HTMLButtonElement[];
    await waitFor(() => {
      const leaf = first.container.querySelector("a[href='/products']");
      expect(leaf?.getAttribute("aria-current")).toBe("page");
    });
    const [catalogue, settings] = getButtons(first.container);
    expect(catalogue.getAttribute("aria-expanded")).toBe("true");
    expect(settings.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(settings);
    expect(catalogue.getAttribute("aria-expanded")).toBe("true");
    expect(settings.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(settings);
    expect(settings.getAttribute("aria-expanded")).toBe("false");
    expect(catalogue.getAttribute("aria-expanded")).toBe("true");
    first.unmount();

    const second = renderMenu({ items }, { router: ["/orders/42"] });
    await waitFor(() =>
      expect(
        second.container.querySelector("a[href='/orders']")?.getAttribute("aria-current")
      ).toBe("page")
    );
    expect(second.container.querySelector("a[href='/products']")).toBeTruthy();
    expect(
      second.container.querySelector("a[href='/products']")?.getAttribute("aria-current")
    ).toBeNull();

    // Exact match wins over an activeWhen prefix match of another leaf.
    const exactFirst = renderMenu(
      {
        items: [
          { label: "leaf.a", url: "/orders", activeWhen: ["orders"] },
          { label: "leaf.b", url: "/orders/special" },
        ],
      },
      { router: ["/orders/special"] }
    );
    await waitFor(() => {
      const exact = exactFirst.container.querySelector("a[href='/orders/special']");
      const prefix = exactFirst.container.querySelector("a[href='/orders']");
      expect(exact?.getAttribute("aria-current")).toBe("page");
      expect(prefix?.getAttribute("aria-current")).toBeNull();
    });
  });

  it("renders dots markers fallback icons and depth indents in the collapsed rail", async () => {
    const items: IDcfMenuItem[] = [
      {
        label: "nav.catalogue",
        icon: "ti-box",
        separator: true,
        expanded: true,
        children: [
          { label: "nav.products", url: "/products", icon: "ti-tag" },
        ],
      },
      { label: "nav.home", url: "/home" },
    ];
    const media = installMatchMedia(true);
    const collapsed = renderMenu({ items, collapsed: true });
    const marker = collapsed.container.querySelector(
      ".dcf-menu-separator-collapsed"
    );
    expect(marker).toBeTruthy();
    expect(marker?.getAttribute("title")).toBe("Catalogue");
    expect(marker?.querySelector("svg.tabler-icon-dots")).toBeTruthy();
    const fallbackLeaf = collapsed.container.querySelector(
      "a[href='/home']"
    ) as HTMLElement;
    expect(fallbackLeaf.querySelector("svg.tabler-icon-file")).toBeTruthy();
    expect(fallbackLeaf.className).toContain("group-hover:justify-start");
    collapsed.unmount();

    media.restore();
    const expanded = renderMenu({ items });
    await waitFor(() => {
      const nested = expanded.container.querySelector(
        ".dcf-menu-child-group ul"
      ) as HTMLElement;
      expect(nested).toBeTruthy();
      expect(nested.className).toContain("ml-4");
      expect(nested.className).toContain(menuTheme.nestedList.split(/\s+/)[0]);
    });
    // Items with their own icon keep it expanded (fallback is rail-only).
    expect(
      expanded.container.querySelector("a[href='/home'] svg.tabler-icon-file")
    ).toBeNull();
  });

  it("splits footer items moves nested ones drops empty groups and honors projected footer and main content", async () => {
    const items: IDcfMenuItem[] = [
      { label: "nav.home", url: "/home", icon: "ti-home" },
      { label: "nav.help", url: "/help", icon: "ti-help", footer: true },
      {
        label: "nav.settings",
        icon: "ti-settings",
        children: [
          { label: "nav.profile", url: "/profile", icon: "ti-user" },
          { label: "footer.leaf", url: "/billing", icon: "ti-credit-card", footer: true },
        ],
      },
      {
        label: "group.sep",
        separator: true,
        children: [
          { label: "leaf.c", url: "/logout", icon: "ti-logout", footer: true },
        ],
      },
    ];
    const { container } = renderMenu({
      items,
      top: <span data-testid="projected-top">Top content</span>,
    });
    const mainArea = container.querySelector(".dcf-menu-main-items") as HTMLElement;
    const footerArea = container.querySelector(".dcf-menu-footer") as HTMLElement;
    expect(mainArea.textContent).toContain("Home");
    expect(mainArea.textContent).toContain("Settings");
    expect(mainArea.textContent).toContain("Profile");
    expect(mainArea.textContent).not.toContain("Help");
    expect(mainArea.textContent).not.toContain("Footer leaf");
    expect(mainArea.textContent).not.toContain("Leaf C");
    expect(mainArea.textContent).not.toContain("Section");
    expect(footerArea.textContent).toContain("Help");
    expect(footerArea.textContent).toContain("Footer leaf");
    expect(footerArea.textContent).toContain("Leaf C");
    expect(footerArea.textContent).not.toContain("Profile");
    expect(footerArea.hidden).toBe(false);
    expect(
      container.querySelector("[data-menu-top]")?.textContent
    ).toContain("Top content");

    const projected = renderMenu({
      items,
      footer: <span data-testid="projected-footer">Custom footer</span>,
      main: <span data-testid="projected-main">Custom main</span>,
    });
    expect(
      projected.container.querySelector("[data-testid='projected-footer']")
    ).toBeTruthy();
    expect(
      projected.container.querySelector("[data-testid='projected-main']")
    ).toBeTruthy();
    expect(projected.container.querySelector(".dcf-menu-main-items")).toBeNull();
    expect(projected.container.querySelector(".dcf-menu-footer-items")).toBeNull();
    projected.unmount();

    const noFooter = renderMenu({
      items: [{ label: "nav.home", url: "/home", icon: "ti-home" }],
    });
    const emptyFooter = noFooter.container.querySelector(
      ".dcf-menu-footer"
    ) as HTMLElement | null;
    expect(emptyFooter).toBeNull();
  });

  it("moves focus with arrow home end and escape keys across visible items", async () => {
    const kbItems: IDcfMenuItem[] = [
      { label: "nav.home", url: "/home" },
      {
        label: "nav.settings",
        icon: "ti-settings",
        children: [{ label: "nav.profile", url: "/profile" }],
      },
      { label: "nav.help", url: "/help" },
    ];
    const { container } = renderMenu({ items: kbItems });
    const home = container.querySelector("a[href='/home']") as HTMLAnchorElement;
    const settings = container.querySelector(
      "button[aria-controls]"
    ) as HTMLButtonElement;
    const help = container.querySelector("a[href='/help']") as HTMLAnchorElement;
    const profile = container.querySelector(
      "a[href='/profile']"
    ) as HTMLAnchorElement;

    home.focus();
    fireEvent.keyDown(home, { key: "ArrowDown" });
    expect(document.activeElement).toBe(settings);
    fireEvent.keyDown(settings, { key: "ArrowDown" });
    expect(document.activeElement).toBe(help);
    fireEvent.keyDown(help, { key: "ArrowUp" });
    expect(document.activeElement).toBe(settings);
    fireEvent.keyDown(settings, { key: "Home" });
    expect(document.activeElement).toBe(home);
    fireEvent.keyDown(home, { key: "End" });
    expect(document.activeElement).toBe(help);

    // ArrowLeft from a child leaf focuses its parent toggle.
    help.focus();
    fireEvent.keyDown(help, { key: "ArrowUp" });
    settings.focus();
    expect(settings.getAttribute("aria-expanded")).toBe("false");
    fireEvent.keyDown(settings, { key: "ArrowRight" });
    expect(settings.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(settings, { key: "ArrowRight" });
    await waitFor(() => expect(document.activeElement).toBe(profile));
    fireEvent.keyDown(profile, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(settings);

    // Re-open and move to the child again; Escape on the child closes the
    // group and focuses the parent toggle.
    fireEvent.keyDown(settings, { key: "ArrowRight" });
    fireEvent.keyDown(settings, { key: "ArrowRight" });
    await waitFor(() => expect(document.activeElement).toBe(profile));
    fireEvent.keyDown(profile, { key: "Escape" });
    await waitFor(() =>
      expect(settings.getAttribute("aria-expanded")).toBe("false")
    );
    expect(document.activeElement).toBe(settings);

    // Escape on an expanded toggle closes it.
    fireEvent.keyDown(settings, { key: "ArrowRight" });
    expect(settings.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(settings, { key: "Escape" });
    expect(settings.getAttribute("aria-expanded")).toBe("false");
  });
});
