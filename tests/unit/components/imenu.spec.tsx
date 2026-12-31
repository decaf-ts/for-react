/**
 * @module tests/unit/components/imenu.spec
 * @description Proves the `DecafIMenu` contract: folder/theme parity/stories/registration and
 * theme override, IonMenu shell binding, below-breakpoint drawer auto-close, desktop pane
 * behavior, border resolution, debounced hover expansion/collapse, focus-visible holding and
 * the hoverable false two-state mode with saved-choice restore.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { menuController } from "@ionic/react";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMenuService } from "../../../src/lib/services/RgxMenuService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafIMenu,
  type DecafIMenuProps,
} from "../../../src/lib/components/imenu/DecafIMenu";
import {
  IMENU_HOVER_CLOSE_DELAY,
  IMENU_HOVER_OPEN_DELAY,
} from "../../../src/lib/components/imenu/theme";
import type { IDcfMenuItem } from "../../../src/lib/components/menu/menu.builder";
import { menuTheme } from "../../../src/lib/components/menu/theme";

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

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

function installMatchMedia(initial: boolean) {
  const listeners = new Set<{
    query: string;
    callback: (event: MediaQueryListEvent) => void;
  }>();
  const state = { matches: initial, queries: [] as string[] };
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
        entry.callback({ matches: next, media: entry.query } as MediaQueryListEvent);
      }
    },
    restore() {
      (window as unknown as { matchMedia: unknown }).matchMedia =
        originalMatchMedia;
    },
  };
}

function renderIMenu(
  props: DecafIMenuProps = { contentId: "test-content" },
  options: { router?: string[]; menuService?: RgxMenuService } = {}
) {
  const content = (next: DecafIMenuProps) => {
    const inner = (
      <RgxServicesProvider menuService={options.menuService}>
        <DecafIMenu {...next} />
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
    rerender(next: DecafIMenuProps = { contentId: "test-content" }) {
      result.rerender(content(next));
    },
  };
}

const items: IDcfMenuItem[] = [
  { label: "nav.dashboard", url: "/dashboard", icon: "ti-dashboard" },
  {
    label: "nav.catalogue",
    icon: "ti-box",
    separator: true,
    children: [
      { label: "nav.products", url: "/products", icon: "ti-tag" },
    ],
  },
  { label: "nav.help", url: "/help", icon: "ti-help", footer: true },
];

describe("DecafIMenu", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.menu.main_navigation": "Main navigation",
        "menu.fixed": "Pin sidebar",
        "menu.collapse": "Collapse menu",
        "menu.expand": "Expand menu",
        "nav.dashboard": "Dashboard",
        "nav.catalogue": "Catalogue",
        "nav.products": "Products",
        "nav.help": "Help",
      },
    };
  });

  afterEach(() => {
    jest.useRealTimers();
    (window as unknown as { matchMedia: unknown }).matchMedia =
      originalMatchMedia;
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", () => {
    for (const file of [
      "src/lib/components/imenu/DecafIMenu.tsx",
      "src/lib/components/imenu/theme.ts",
      "src/lib/components/imenu/imenu.css",
      "src/lib/components/imenu/README.md",
      "src/lib/components/imenu/DecafIMenu.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/imenu/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    const reference = loadReference("src/lib/components/imenu/theme.ts");
    expect(IMENU_HOVER_OPEN_DELAY).toBe(200);
    expect(IMENU_HOVER_CLOSE_DELAY).toBe(1000);
    expect(IMENU_HOVER_OPEN_DELAY).toBe(reference["IMENU_HOVER_OPEN_DELAY"]);
    expect(IMENU_HOVER_CLOSE_DELAY).toBe(reference["IMENU_HOVER_CLOSE_DELAY"]);
    expect(themeSource).toContain("export type CollapseButtonPosition");
    expect(themeSource).toContain("export type MenuBorders");

    const story = read("src/lib/components/imenu/DecafIMenu.stories.tsx");
    for (const name of [
      "Default",
      "CollapsedRail",
      "Pinned",
      "GlassOff",
      "Drawer",
      "InteractiveStates",
      "ExpandedUnpinned",
      "RailSeparatorMarkers",
      "CollapseButtonInline",
      "CollapseButtonBelow",
      "BordersNone",
      "BordersTop",
      "BordersBottom",
      "BordersAllBelow",
      "HoverableFalse",
      "RailFallbackIcon",
      "DarkMode",
      "MenuMain",
      "MenuTop",
      "TokenOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    expect(story).toContain("imenu.css");
    const stylesheet = read("src/lib/components/imenu/imenu.css");
    expect(stylesheet).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(stylesheet).toContain("--dcf-shell-header-height");
    expect(stylesheet).toContain("dcf-imenu-glass");
    expect(stylesheet).toContain("ion-split-pane.dcf-shell-inset");

    const componentSource = read("src/lib/components/imenu/DecafIMenu.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(componentSource).toContain("ngx-decaf-imenu");

    const media = installMatchMedia(true);
    const themeItems: IDcfMenuItem[] = [
      { label: "nav.dashboard", separator: true },
      {
        label: "nav.catalogue",
        separator: true,
        children: [{ label: "nav.products", url: "/products", icon: "ti-tag" }],
      },
      {
        label: "nav.fixedgroup",
        icon: "ti-settings",
        expanded: true,
        children: [{ label: "leaf.a", url: "/a", icon: "ti-user" }],
      },
      { label: "leaf.b", url: "/b", icon: "ti-box" },
      { label: "nav.help", url: "/help", icon: "ti-help", footer: true },
    ];
    const first = renderIMenu({
      contentId: "theme-content",
      items: themeItems,
      fixed: true,
    });
    expectThemeOverrideRendered({
      theme: menuTheme,
      container: first.container,
      rerender: (theme) =>
        first.rerender({ contentId: "theme-content", items: themeItems, fixed: true, theme }),
    });
    first.unmount();

    const second = renderIMenu({
      contentId: "theme-content",
      items: themeItems,
      collapsed: true,
    });
    expectThemeOverrideRendered({
      theme: menuTheme,
      container: second.container,
      rerender: (theme) =>
        second.rerender({
          contentId: "theme-content",
          items: themeItems,
          collapsed: true,
          theme,
        }),
    });
    second.unmount();
    media.restore();
  });

  it("ships React structural geometry for desktop rail hover and mobile drawer", () => {
    const css = read("src/lib/components/imenu/imenu.css").replace(
      /\/\*[\s\S]*?\*\//g,
      ""
    );
    expect(css).not.toContain("ngx-decaf-imenu");
    expect(css).not.toContain("ngx-decaf-icon");
    expect(css).not.toContain(".split-pane-main");
    for (const fragment of [
      "ion-menu.dcf-imenu",
      "ion-menu.dcf-imenu.dcf-collapsed",
      "ion-menu.dcf-imenu.dcf-fixed",
      "ion-menu.dcf-imenu.dcf-imenu-no-hover",
      "position: relative",
      "inset: auto",
      "--dcf-sidebar-width-expanded",
      "width: var(--dcf-sidebar-width);",
      "--dcf-sidebar-width-mobile",
      "@media (min-width: 1200px)",
      "@media (max-width: 1199.98px)",
    ]) {
      expect([fragment, css.includes(fragment)]).toEqual([fragment, true]);
    }
    expect(css).toContain("width: 100%;");
    expect(css).toContain("max-width: 100%;");
    const shellCss = read("src/lib/components/structure/shell/shell.css");
    expect(shellCss).toContain("ion-menu.dcf-imenu-no-hover");
    expect(shellCss).toContain("margin-left: 0;");
    expect(shellCss).toContain("margin-left: var(--dcf-sidebar-width);");
  });

  it("binds the IonMenu shell to content id menu id type side swipe and disabled", () => {
    const media = installMatchMedia(false);
    const { container } = renderIMenu({
      contentId: "app-content",
      menuId: "main-sidebar",
      uid: "custom-uid",
      items,
      type: "push",
      side: "end",
      swipeGesture: false,
      disabled: true,
      glassEffect: true,
      hoverable: false,
    });
    const shell = container.querySelector("ion-menu") as HTMLElement & Record<string, unknown>;
    expect(shell).toBeTruthy();
    expect(shell.contentId).toBe("custom-uid");
    expect(shell.menuId).toBe("main-sidebar");
    expect(shell.type).toBe("push");
    expect(shell.side).toBe("end");
    expect(shell.swipeGesture).toBe(false);
    expect(shell.disabled).toBe(true);
    expect(shell.className).toContain("dcf-imenu");
    expect(shell.className).toContain("dcf-imenu-glass");
    expect(shell.className).toContain("dcf-imenu-no-hover");
    media.restore();
  });

  it("closes the drawer below the breakpoint on leaf navigation only when autoCloseOnNavigate is true", () => {
    const media = installMatchMedia(false);
    const closeSpy = jest.spyOn(menuController, "close").mockResolvedValue(true);
    const onNavigate = jest.fn();
    const first = renderIMenu({
      contentId: "app-content",
      menuId: "drawer-menu",
      items,
      onNavigate,
    });
    closeSpy.mockClear();
    const leaf = first.container.querySelector("a[href='/dashboard']") as HTMLAnchorElement;
    fireEvent.click(leaf);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(closeSpy).toHaveBeenCalledWith("drawer-menu");
    first.unmount();

    closeSpy.mockClear();
    onNavigate.mockClear();
    const noClose = renderIMenu({
      contentId: "app-content",
      uid: "instance-drawer",
      items,
      autoCloseOnNavigate: false,
      onNavigate,
    });
    closeSpy.mockClear();
    const leaf2 = noClose.container.querySelector(
      "a[href='/dashboard']"
    ) as HTMLAnchorElement;
    fireEvent.click(leaf2);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(closeSpy).not.toHaveBeenCalled();
    noClose.unmount();

    closeSpy.mockClear();
    const defaultId = renderIMenu({
      contentId: "app-content",
      uid: "instance-drawer",
      items,
    });
    closeSpy.mockClear();
    fireEvent.click(
      defaultId.container.querySelector("a[href='/dashboard']") as HTMLAnchorElement
    );
    expect(closeSpy).toHaveBeenCalledWith("instance-drawer");
    defaultId.unmount();
    media.restore();
  });

  it("never closes the desktop pane on a leaf click and opens it in place", async () => {
    const media = installMatchMedia(false);
    const closeSpy = jest.spyOn(menuController, "close").mockResolvedValue(true);
    const onNavigate = jest.fn();
    const { container } = renderIMenu({
      contentId: "app-content",
      menuId: "desktop-menu",
      items,
      onNavigate,
    });
    const shell = container.querySelector("ion-menu") as HTMLElement & {
      open?: (animated?: boolean) => Promise<boolean>;
    };
    expect(shell).toBeTruthy();
    const openSpy = jest.fn().mockResolvedValue(true);
    Object.defineProperty(shell, "open", {
      configurable: true,
      writable: true,
      value: openSpy,
    });
    closeSpy.mockClear();
    act(() => {
      media.setMatches(true);
    });
    await waitFor(() =>
      expect(openSpy).toHaveBeenCalledWith(false)
    );
    expect(closeSpy).not.toHaveBeenCalled();

    fireEvent.click(container.querySelector("a[href='/dashboard']") as HTMLAnchorElement);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(closeSpy).not.toHaveBeenCalled();
    media.restore();
  });

  it("resolves borders all inline to bottom only and keeps an explicit top border", () => {
    const media = installMatchMedia(false);
    const headerNoTop = (container: HTMLElement) =>
      container
        .querySelector(".dcf-menu-header")
        ?.classList.contains("dcf-imenu-no-top-border");
    const footerHasBottom = (container: HTMLElement) =>
      !container
        .querySelector(".dcf-menu-footer")
        ?.classList.contains("dcf-imenu-no-bottom-border");

    const inlineAll = renderIMenu({ contentId: "c", items, borders: "all" });
    expect(headerNoTop(inlineAll.container)).toBe(true);
    expect(footerHasBottom(inlineAll.container)).toBe(true);
    inlineAll.unmount();

    const explicitTop = renderIMenu({
      contentId: "c",
      items,
      borders: "top",
      collapseButtonPosition: "inline",
    });
    expect(headerNoTop(explicitTop.container)).toBe(false);
    expect(footerHasBottom(explicitTop.container)).toBe(false);
    explicitTop.unmount();

    const belowAll = renderIMenu({
      contentId: "c",
      items,
      borders: "all",
      collapseButtonPosition: "below",
    });
    expect(headerNoTop(belowAll.container)).toBe(false);
    expect(footerHasBottom(belowAll.container)).toBe(true);
    belowAll.unmount();

    const none = renderIMenu({ contentId: "c", items, borders: "none" });
    expect(headerNoTop(none.container)).toBe(true);
    expect(footerHasBottom(none.container)).toBe(false);
    none.unmount();
    media.restore();
  });

  it("debounce expands on mouse enter and collapses on mouse leave to another element", () => {
    const media = installMatchMedia(true);
    jest.useFakeTimers();
    const { container } = renderIMenu({ contentId: "c", items });
    const aside = () => container.querySelector("aside") as HTMLElement;
    const collapsed = () =>
      aside().classList.contains("w-[var(--dcf-sidebar-width)]");
    expect(collapsed()).toBe(true);

    fireEvent.mouseEnter(aside());
    act(() => {
      jest.advanceTimersByTime(IMENU_HOVER_OPEN_DELAY - 40);
    });
    expect(collapsed()).toBe(true);
    act(() => {
      jest.advanceTimersByTime(80);
    });
    expect(collapsed()).toBe(false);

    fireEvent.mouseLeave(aside(), { relatedTarget: null });
    act(() => {
      jest.advanceTimersByTime(IMENU_HOVER_CLOSE_DELAY + 100);
    });
    expect(collapsed()).toBe(false);

    fireEvent.mouseLeave(aside(), { relatedTarget: document.body });
    act(() => {
      jest.advanceTimersByTime(IMENU_HOVER_CLOSE_DELAY - 200);
    });
    expect(collapsed()).toBe(false);
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(collapsed()).toBe(true);
    media.restore();
  });

  it("keeps the panel open while focus visible content holds it and collapses after focus leaves", () => {
    const media = installMatchMedia(true);
    jest.useFakeTimers();
    const { container } = renderIMenu({ contentId: "c", items });
    const aside = container.querySelector("aside") as HTMLElement;
    const collapsed = () =>
      aside.classList.contains("w-[var(--dcf-sidebar-width)]");
    fireEvent.mouseEnter(aside);
    act(() => {
      jest.advanceTimersByTime(IMENU_HOVER_OPEN_DELAY + 60);
    });
    expect(collapsed()).toBe(false);

    const input = document.createElement("input");
    aside.appendChild(input);
    Object.defineProperty(input, "matches", {
      configurable: true,
      value: (selector: string): boolean =>
        selector === ":focus-visible"
          ? true
          : Element.prototype.matches.call(input, selector),
    });
    input.focus();
    expect(document.activeElement).toBe(input);
    fireEvent.mouseLeave(aside, { relatedTarget: document.body });
    act(() => {
      jest.advanceTimersByTime(IMENU_HOVER_CLOSE_DELAY + 100);
    });
    expect(collapsed()).toBe(false);

    const outside = document.createElement("button");
    document.body.appendChild(outside);
    fireEvent.focusOut(input, { relatedTarget: outside });
    outside.remove();
    expect(collapsed()).toBe(true);
    media.restore();
  });

  it("supports hoverable false two states and restores the saved choice", async () => {
    const media = installMatchMedia(true);
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const service = new RgxMenuService();
    const first = renderIMenu(
      { contentId: "c", items, hoverable: false, onCollapsedChange: undefined },
      { menuService: service }
    );
    const aside = () => first.container.querySelector("aside") as HTMLElement;
    const collapsed = () =>
      aside().classList.contains("w-[var(--dcf-sidebar-width)]");
    const button = () =>
      first.container.querySelector(
        ".dcf-menu-collapse-button"
      ) as HTMLButtonElement;
    await waitFor(() => expect(collapsed()).toBe(false));
    expect(button().getAttribute("aria-pressed")).toBe("true");
    expect(button().getAttribute("aria-label")).toBe("Collapse menu");

    fireEvent.mouseEnter(aside());
    fireEvent.focusIn(aside());
    await act(async () => {
      await new Promise((resolve) =>
        setTimeout(resolve, IMENU_HOVER_OPEN_DELAY + 50)
      );
    });
    expect(collapsed()).toBe(false);

    fireEvent.click(button());
    await waitFor(() => expect(collapsed()).toBe(true));
    expect(button().getAttribute("aria-pressed")).toBe("false");
    expect(button().getAttribute("aria-label")).toBe("Expand menu");

    fireEvent.mouseEnter(aside());
    fireEvent.focusIn(aside());
    await act(async () => {
      await new Promise((resolve) =>
        setTimeout(resolve, IMENU_HOVER_OPEN_DELAY + 50)
      );
    });
    expect(collapsed()).toBe(true);

    fireEvent.click(button());
    await waitFor(() => expect(collapsed()).toBe(false));
    expect(button().getAttribute("aria-pressed")).toBe("true");
    first.unmount();

    service.persistMenuState(true, false);
    const restoredService = new RgxMenuService();
    restoredService.persistMenuState(true, false);
    const restored = renderIMenu(
      { contentId: "c", items, hoverable: false },
      { menuService: restoredService }
    );
    await waitFor(() =>
      expect(
        (restored.container.querySelector("aside") as HTMLElement).classList.contains(
          "w-[var(--dcf-sidebar-width)]"
        )
      ).toBe(true)
    );
    expect(
      restored.container
        .querySelector(".dcf-menu-collapse-button")
        ?.getAttribute("aria-label")
    ).toBe("Expand menu");
    restored.unmount();
    media.restore();
  });
});
