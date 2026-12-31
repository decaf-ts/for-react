/**
 * @module tests/unit/components/tab.spec
 * @description Proves the `DecafTab` contract: uid-derived ids and default prefix, dark palette
 * class, root classes, the ARIA tablist/tab/panel contract, disabled fallback selection, both
 * panel modes, selection callbacks, click and keyboard behaviour, translated titles, hidden
 * icons, every position × mode theme slot and the theme override.
 */
import React, { useState } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { DecafTab, type DecafTabProps } from "../../../src/lib/components/tab/DecafTab";
import {
  tabTheme,
  type ITabItem,
  type ITabTheme,
  type TabMode,
  type TabPosition,
} from "../../../src/lib/components/tab/theme";

const originalCache = I18nLoader.cache;
const POSITIONS: TabPosition[] = ["top", "left"];
const MODES: TabMode[] = ["default", "toggle", "button"];

const ITEMS: ITabItem[] = [
  { title: "Overview" },
  { title: "Disabled", disabled: true },
  { title: "Details", icon: "info-circle", value: "details", url: "/details" },
];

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

function renderTab(
  props: DecafTabProps = {},
  services: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafTabProps) => (
    <RgxServicesProvider translateService={translate} mediaService={services.media}>
      <DecafTab {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafTabProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function tabsOf(root: ParentNode): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll('[role="tab"]')) as HTMLButtonElement[];
}

function panelsOf(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll('[role="tabpanel"]')) as HTMLElement[];
}

function elementWithClasses(root: Element, classes: string): HTMLElement | null {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const all = Array.from(root.querySelectorAll("*")) as HTMLElement[];
  return (
    all.find((element) => tokens.every((token) => element.classList.contains(token))) ?? null
  );
}

describe("DecafTab", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "tab.overview": "Translated overview", "tab.details": "Translated details" },
      pt: { "tab.overview": "Visão geral", "tab.details": "Detalhes" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("derives the tab and panel ids from uid and a stable default prefix", () => {
    const first = render(<DecafTab uid="custom" items={ITEMS} />);
    const tabs = tabsOf(first.container);
    expect(tabs[0].id).toBe("custom-tab-0");
    expect(tabs[0].getAttribute("aria-controls")).toBe("custom-panel-0");
    const panels = panelsOf(first.container);
    expect(panels[0].id).toBe("custom-panel-0");
    expect(panels[0].getAttribute("aria-labelledby")).toBe("custom-tab-0");
    first.rerender(<DecafTab uid="custom" items={ITEMS} />);
    expect(tabsOf(first.container)[0].id).toBe("custom-tab-0");
    first.unmount();

    const firstDefault = render(<DecafTab items={ITEMS} />);
    const secondDefault = render(<DecafTab items={ITEMS} />);
    const firstId = tabsOf(firstDefault.container)[0].id;
    const secondId = tabsOf(secondDefault.container)[0].id;
    expect(firstId).not.toBe(secondId);
    expect(firstId.endsWith("-tab-0")).toBe(true);
    expect(tabsOf(firstDefault.container)[0].getAttribute("aria-controls")).toBe(
      firstId.replace("-tab-0", "-panel-0")
    );
    firstDefault.rerender(<DecafTab items={ITEMS} />);
    expect(tabsOf(firstDefault.container)[0].id).toBe(firstId);
    firstDefault.unmount();
    secondDefault.unmount();
  });

  it("adds the dark palette class on the root", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container } = renderTab({ items: ITEMS }, { media });
      const root = () => container.firstElementChild as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
      expect(panelsOf(container)[0].className).toContain("dark:text-gray-100");
      await act(async () => {
        await media.setColorScheme("light");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);
    } finally {
      media.dispose();
    }
  });

  it("appends caller classes to the root class", () => {
    const { container } = renderTab({ items: ITEMS, className: "extra-class" });
    const root = container.firstElementChild as HTMLElement;
    for (const token of tabTheme.root("top").split(" ").filter(Boolean)) {
      expect(root.classList.contains(token)).toBe(true);
    }
    expect(root.classList.contains("extra-class")).toBe(true);
  });

  it("renders the translated ariaLabel on the tablist only when set", () => {
    const translate = new RgxTranslateService("en", "en");
    const view = renderTab({ items: [{ title: "One" }], ariaLabel: "settings.tabs" }, { translate });
    expect(
      view.container.querySelector('[role="tablist"]')?.getAttribute("aria-label")
    ).toBe("settings.tabs");
    view.rerender({ items: [{ title: "One" }] });
    expect(
      view.container.querySelector('[role="tablist"]')?.hasAttribute("aria-label")
    ).toBe(false);
  });

  it("renders the ARIA tablist tab and panel contract", () => {
    const { container } = renderTab({ items: ITEMS });
    const tabList = container.querySelector('[role="tablist"]') as HTMLElement;
    const tabs = tabsOf(container);
    const panels = panelsOf(container);
    expect(tabList.getAttribute("aria-orientation")).toBe("horizontal");
    expect(tabs).toHaveLength(3);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    expect(tabs.map((tab) => tab.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
    expect(tabs[1].getAttribute("aria-disabled")).toBe("true");
    expect(tabs[0].hasAttribute("aria-disabled")).toBe(false);
    expect(tabs[1].disabled).toBe(true);
    expect(panels).toHaveLength(3);
    panels.forEach((panel, index) => {
      expect(panel.id).toBe(tabs[index].getAttribute("aria-controls"));
      expect(panel.getAttribute("aria-labelledby")).toBe(tabs[index].id);
    });
    const ids = new Set(
      Array.from(container.querySelectorAll("[id]")).map((element) => element.id)
    );
    tabs.forEach((tab) => expect(ids.has(tab.getAttribute("aria-controls") ?? "")).toBe(true));
    panels.forEach((panel) => expect(ids.has(panel.getAttribute("aria-labelledby") ?? "")).toBe(true));
  });

  it("selects the first enabled tab when activeIndex targets a disabled item", () => {
    const items: ITabItem[] = [
      { title: "Disabled first", disabled: true },
      { title: "Enabled" },
      { title: "Also enabled" },
    ];
    const { container } = renderTab({ items, activeIndex: 0 });
    const tabs = tabsOf(container);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);
    const activePanel = panelsOf(container).find((panel) => !panel.hidden) as HTMLElement;
    expect(activePanel.id).toBe(tabs[1].getAttribute("aria-controls"));
  });

  it("renders a panel per item from renderPanel and hides inactive ones", () => {
    const { container } = renderTab({
      items: [{ title: "One" }, { title: "Two" }],
      renderPanel: (item, index) => `${index}: ${item.title}`,
    });
    const panels = panelsOf(container);
    expect(panels).toHaveLength(2);
    expect(panels[0].textContent).toBe("0: One");
    expect(panels[1].textContent).toBe("1: Two");
    expect(panels[0].hidden).toBe(false);
    expect(panels[1].hidden).toBe(true);
  });

  it("keeps projected content visible after switching tabs", () => {
    function Harness(): React.ReactElement {
      const [active, setActive] = useState(0);
      return (
        <DecafTab
          items={[{ title: "One" }, { title: "Two" }]}
          activeIndex={active}
          onActiveIndexChange={setActive}
        >
          <span>Projected stable content</span>
        </DecafTab>
      );
    }
    const { container } = render(<Harness />);
    fireEvent.click(tabsOf(container)[1]);
    expect(tabsOf(container)[1].getAttribute("aria-selected")).toBe("true");
    expect(tabsOf(container)[0].getAttribute("aria-selected")).toBe("false");
    const activeTab = container.querySelector('[aria-selected="true"]') as HTMLElement;
    const activePanel = panelsOf(container).find((panel) => !panel.hidden) as HTMLElement;
    expect(activePanel.id).toBe(activeTab.getAttribute("aria-controls"));
    expect(activePanel.getAttribute("aria-labelledby")).toBe(activeTab.id);
    expect(activePanel.textContent).toContain("Projected stable content");
  });

  it("selects a clicked enabled tab emits tabChange and calls the handler", () => {
    const calls: unknown[] = [];
    const handler = jest.fn((index: number, item: ITabItem) => {
      calls.push(["handler", index, item]);
    });
    const onTabChange = jest.fn((event: { index: number; item: ITabItem }) => {
      calls.push(["tabChange", event.index, event.item]);
    });
    function Harness(): React.ReactElement {
      const [active, setActive] = useState(0);
      return (
        <DecafTab
          items={ITEMS}
          activeIndex={active}
          onActiveIndexChange={(index) => {
            calls.push(["activeIndex", index]);
            setActive(index);
          }}
          onTabChange={onTabChange}
          handler={handler}
        />
      );
    }
    const { container } = render(<Harness />);
    const tabs = tabsOf(container);
    fireEvent.click(tabs[2]);
    expect(tabs[2].getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs[2]);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(calls).toEqual([
      ["activeIndex", 2],
      ["tabChange", 2, ITEMS[2]],
      ["handler", 2, ITEMS[2]],
    ]);
  });

  it("ignores clicks on the selected tab and on disabled tabs", () => {
    const handler = jest.fn();
    const onTabChange = jest.fn();
    const onActiveIndexChange = jest.fn();
    const { container } = renderTab({
      items: ITEMS,
      handler,
      onTabChange,
      onActiveIndexChange,
    });
    const tabs = tabsOf(container);
    fireEvent.click(tabs[0]);
    fireEvent.click(tabs[1]);
    expect(handler).not.toHaveBeenCalled();
    expect(onTabChange).not.toHaveBeenCalled();
    expect(onActiveIndexChange).not.toHaveBeenCalled();
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
  });

  it("wraps arrow navigation over enabled tabs and skips disabled ones", () => {
    const { container } = renderTab({ items: ITEMS });
    const tabs = tabsOf(container);
    act(() => {
      tabs[0].focus();
    });
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(tabs[2]);
    expect(tabs.map((tab) => tab.getAttribute("tabindex"))).toEqual(["-1", "-1", "0"]);
    expect(tabs[2].getAttribute("aria-selected")).toBe("false");
    fireEvent.keyDown(tabs[2], { key: "ArrowRight" });
    expect(document.activeElement).toBe(tabs[0]);
    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(tabs[2]);
  });

  it("moves focus to the enabled boundaries with Home and End", () => {
    const { container } = renderTab({ items: ITEMS });
    const tabs = tabsOf(container);
    act(() => {
      tabs[0].focus();
    });
    fireEvent.keyDown(tabs[0], { key: "End" });
    expect(document.activeElement).toBe(tabs[2]);
    fireEvent.keyDown(tabs[2], { key: "Home" });
    expect(document.activeElement).toBe(tabs[0]);
  });

  it("activates the focused tab with Enter and Space", () => {
    const events: Array<{ index: number; item: ITabItem }> = [];
    const handler = jest.fn();
    function Harness(): React.ReactElement {
      const [active, setActive] = useState(0);
      return (
        <DecafTab
          items={ITEMS}
          activeIndex={active}
          onActiveIndexChange={setActive}
          onTabChange={(event) => events.push(event)}
          handler={handler}
        />
      );
    }
    const { container } = render(<Harness />);
    const tabs = tabsOf(container);
    act(() => {
      tabs[2].focus();
    });
    fireEvent.keyDown(tabs[2], { key: "Enter" });
    expect(tabs[2].getAttribute("aria-selected")).toBe("true");
    act(() => {
      tabs[0].focus();
    });
    fireEvent.keyDown(tabs[0], { key: " " });
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(events).toEqual([
      { index: 2, item: ITEMS[2] },
      { index: 0, item: ITEMS[0] },
    ]);
    expect(handler).toHaveBeenNthCalledWith(1, 2, ITEMS[2]);
    expect(handler).toHaveBeenNthCalledWith(2, 0, ITEMS[0]);
  });

  it("follows the left position with vertical arrows and aria orientation", () => {
    const { container } = renderTab({ items: ITEMS, position: "left" });
    const tabs = tabsOf(container);
    expect(
      (container.querySelector('[role="tablist"]') as HTMLElement).getAttribute("aria-orientation")
    ).toBe("vertical");
    act(() => {
      tabs[0].focus();
    });
    fireEvent.keyDown(tabs[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(tabs[2]);
    fireEvent.keyDown(tabs[2], { key: "ArrowUp" });
    expect(document.activeElement).toBe(tabs[0]);
  });

  it("translates tab title keys and follows language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderTab(
      { items: [{ title: "tab.overview" }] },
      { translate }
    );
    expect(container.querySelector('[role="tab"] span')?.textContent).toBe("Translated overview");
    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector('[role="tab"] span')?.textContent).toBe("Visão geral");
  });

  it("renders an item icon hidden from assistive technology", () => {
    const { container } = renderTab({ items: ITEMS });
    const tabs = tabsOf(container);
    const icon = tabs[2].querySelector('[aria-hidden="true"]');
    expect(icon).toBeTruthy();
    expect(icon?.querySelector("svg") ?? icon).toBeTruthy();
    expect(tabs[2].querySelector('[aria-label]')).toBeNull();
  });

  it("walks every position and mode through the theme slot functions", () => {
    const { container, rerender } = renderTab({ items: ITEMS });
    for (const position of POSITIONS) {
      for (const mode of MODES) {
        rerender({ items: ITEMS, position, mode });
        expect(elementWithClasses(container, tabTheme.root(position))).toBeTruthy();
        expect(elementWithClasses(container, tabTheme.tabList(position, mode))).toBeTruthy();
        expect(
          elementWithClasses(container, `${tabTheme.tab(position, mode)} ${tabTheme.active(position, mode)}`)
        ).toBeTruthy();
        expect(
          elementWithClasses(container, `${tabTheme.tab(position, mode)} ${tabTheme.inactive(position, mode)}`)
        ).toBeTruthy();
        expect(elementWithClasses(container, tabTheme.panel)).toBeTruthy();
        const tabs = tabsOf(container);
        for (const token of `${tabTheme.tab(position, mode)} ${tabTheme.active(position, mode)}`
          .split(" ")
          .filter(Boolean)) {
          expect([mode, position, token, tabs[0].classList.contains(token)]).toEqual([
            mode,
            position,
            token,
            true,
          ]);
        }
        for (const token of `${tabTheme.tab(position, mode)} ${tabTheme.disabled}`
          .split(" ")
          .filter(Boolean)) {
          expect([mode, position, token, tabs[1].classList.contains(token)]).toEqual([
            mode,
            position,
            token,
            true,
          ]);
        }
        for (const token of `${tabTheme.tab(position, mode)} ${tabTheme.inactive(position, mode)}`
          .split(" ")
          .filter(Boolean)) {
          expect([mode, position, token, tabs[2].classList.contains(token)]).toEqual([
            mode,
            position,
            token,
            true,
          ]);
        }
      }
    }
  });

  it("overrides every theme function and string slot through the theme prop", () => {
    const { container, rerender } = renderTab({ items: ITEMS });
    for (const position of POSITIONS) {
      for (const mode of MODES) {
        const suffix = `${position}-${mode}`;
        const override: ITabTheme = {
          root: () => `probe-root-${suffix}`,
          tabList: () => `probe-tablist-${suffix}`,
          tab: () => `probe-tab-${suffix}`,
          active: () => `probe-active-${suffix}`,
          inactive: () => `probe-inactive-${suffix}`,
          disabled: `probe-disabled-${suffix}`,
          panel: `probe-panel-${suffix}`,
        };
        rerender({ items: ITEMS, position, mode, theme: override });
        const root = container.firstElementChild as HTMLElement;
        expect(root.classList.contains(`probe-root-${suffix}`)).toBe(true);
        expect(elementWithClasses(container, `probe-tablist-${suffix}`)).toBeTruthy();
        const tabs = tabsOf(container);
        expect(tabs[0].classList.contains(`probe-tab-${suffix}`)).toBe(true);
        expect(tabs[0].classList.contains(`probe-active-${suffix}`)).toBe(true);
        expect(tabs[1].classList.contains(`probe-disabled-${suffix}`)).toBe(true);
        expect(tabs[2].classList.contains(`probe-inactive-${suffix}`)).toBe(true);
        expect(elementWithClasses(container, `probe-panel-${suffix}`)).toBeTruthy();
      }
    }

    const result = render(<DecafTab items={ITEMS} />);
    const rerenderPlain = (theme?: DecafTabProps["theme"]) => {
      result.rerender(<DecafTab items={ITEMS} theme={theme} />);
    };
    expectThemeOverrideRendered<ITabTheme>({
      theme: tabTheme,
      rerender: rerenderPlain,
      container: result.container,
    });
  });
});
