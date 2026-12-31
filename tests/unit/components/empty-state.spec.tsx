/**
 * @module tests/unit/components/empty-state.spec
 * @description Proves the `DecafEmptyState` contract: prop defaults, ordered content projection
 * into an input-empty card, the mounted status region with the skeleton, subtitle
 * interpolation and sanitization, action button visibility and click paths, the action button
 * theme slots per size, the dark palette class and the theme override helper.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafEmptyState,
  type DecafEmptyStateProps,
} from "../../../src/lib/components/empty-state/DecafEmptyState";
import {
  emptyStateTheme,
  type IEmptyStateTheme,
} from "../../../src/lib/components/empty-state/theme";
import { DecafCard } from "../../../src/lib/components/card/DecafCard";
import { DecafCardTitle } from "../../../src/lib/components/card/DecafCardTitle";
import { DecafCardSubtitle } from "../../../src/lib/components/card/DecafCardSubtitle";
import { DecafIcon } from "../../../src/lib/components/icon/DecafIcon";

const originalCache = I18nLoader.cache;

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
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

function renderEmptyState(
  props: DecafEmptyStateProps = {},
  services: {
    translate?: RgxTranslateService;
    router?: RgxRouterService;
    media?: RgxMediaService;
  } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const result = render(
    <RgxServicesProvider
      translateService={translate}
      routerService={services.router}
      mediaService={services.media}
    >
      <DecafEmptyState {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafEmptyStateProps = {}) =>
    result.rerender(
      <RgxServicesProvider
        translateService={translate}
        routerService={services.router}
        mediaService={services.media}
      >
        <DecafEmptyState {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender, translate };
}

describe("DecafEmptyState", () => {
  it("keeps the empty-state card flex layout free of the host display override", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/empty-state/empty-state.css"),
      "utf8"
    );
    expect(css).not.toMatch(/\.dcf-empty-state\s*\{[^}]*display:\s*block/);
  });
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.loading.loading": "Loading...",
        "component.empty_state.button_create": "Create",
        "component.empty_state.search_subtitle":
          'No results for {0} <b onclick="steal()">bold</b>',
        "empty.title": "Nothing here",
        "empty.subtitle": "Create the first record",
        "empty.button": "Start",
      },
      pt: {
        "component.loading.loading": "A carregar...",
        "component.empty_state.button_create": "Criar",
        "component.empty_state.search_subtitle": "Sem resultados para {0}",
        "empty.title": "Nada aqui",
        "empty.subtitle": "Crie o primeiro registo",
        "empty.button": "Iniciar",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("declares the empty-state prop defaults", () => {
    const { container } = renderEmptyState();
    expect(container.querySelector(".dcf-card")).toBeTruthy();
    const status = container.querySelector('[role="status"]') as HTMLElement;
    expect(status.getAttribute("aria-busy")).toBe("false");
    expect(status.getAttribute("aria-label")).toBe("Loading...");
    const icon = container.querySelector("svg.tabler-icon") as SVGElement;
    expect(icon).toBeTruthy();
    expect(icon.classList.contains("tabler-icon-folder-open")).toBe(true);
    expect(icon.getAttribute("width")).toBe("32");
    expect(container.querySelector("button")).toBeNull();
    expect(container.querySelector('[role="heading"]')).toBeNull();
    expect(container.textContent).not.toContain("Loading");
  });

  it("projects ordered empty-state content into an input-empty card", () => {
    const { container } = renderEmptyState({
      title: "Nothing here",
      subtitle: "Create the first record",
      icon: "folder-open",
      className: "x",
    });
    const card = container.querySelector(".dcf-card") as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.classList.contains("x")).toBe(true);
    expect(card.classList.contains("text-center")).toBe(true);
    expect(card.querySelector("h3")).toBeNull();
    expect(card.querySelector("p.mb-3")).toBeNull();
    const ordered = Array.from(
      card.querySelectorAll(
        "svg.tabler-icon, [role='heading']"
      )
    ).map((element) => element.tagName);
    expect(ordered).toEqual(["svg", "DIV", "P"]);
    expect(card.querySelector("h3")).toBeNull();
    const headings = Array.from(card.querySelectorAll("[role='heading']"));
    expect(headings[0].textContent).toBe("Nothing here");
    expect(headings[1].textContent).toBe("Create the first record");
    const icon = card.querySelector("svg.tabler-icon") as SVGElement;
    const iconWrapper = icon.closest("span.mb-4.opacity-75") as HTMLElement;
    expect(iconWrapper).toBeTruthy();
    expect(DecafCard).toBeDefined();
    expect(DecafCardTitle).toBeDefined();
    expect(DecafCardSubtitle).toBeDefined();
    expect(DecafIcon).toBeDefined();
  });

  it("displays the spinner only while refreshing and emits one button action", () => {
    const onButton = jest.fn();
    const { container, rerender } = renderEmptyState({
      refreshing: true,
      onButton,
    });
    const status = container.querySelector(
      '[role="status"][aria-busy="true"]'
    ) as HTMLElement;
    expect(status).not.toBeNull();
    expect(status.getAttribute("aria-label")).toBeTruthy();
    expect(status.className).toContain("dcf-spinner-container");
    const skeleton = status.querySelector('[role="status"]') as HTMLElement;
    expect(skeleton).not.toBeNull();
    expect(skeleton.className).toContain("w-full");
    expect(skeleton.className).toContain("max-w-xs");
    expect(skeleton.getAttribute("aria-hidden")).toBe("true");
    expect(skeleton.querySelectorAll("span.animate-pulse")).toHaveLength(2);
    const exposedStatuses = Array.from(
      container.querySelectorAll('[role="status"]')
    ).filter((element) => element.closest('[aria-hidden="true"]') === null);
    expect(exposedStatuses).toEqual([status]);
    expect(container.querySelector(".dcf-card")).toBeNull();

    rerender({ refreshing: false, buttonText: "Continue", onButton });
    expect(
      container.querySelector('[role="status"]')?.getAttribute("aria-busy")
    ).toBe("false");
    expect(container.querySelector("span.animate-pulse")).toBeNull();
    expect(container.querySelector(".dcf-card")).toBeTruthy();
    fireEvent.click(
      container.querySelector("button") as HTMLButtonElement
    );
    expect(onButton).toHaveBeenCalledTimes(1);
  });

  it("keeps the status region mounted with a translated loading label", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, rerender } = renderEmptyState({}, { translate });
    const label = () =>
      container.querySelector('[role="status"]')?.getAttribute("aria-label");
    expect(label()).toBe("Loading...");
    act(() => {
      translate.use("pt");
    });
    expect(label()).toBe("A carregar...");

    I18nLoader.cache = { en: {} };
    rerender({ title: "Nothing here" });
    expect(label()).toBe("Loading");
  });

  it("renders the spinner container slot while refreshing and while the card shows", () => {
    const { container, rerender } = renderEmptyState({ refreshing: true });
    const status = container.querySelector('[role="status"]') as HTMLElement;
    for (const token of classTokens(emptyStateTheme.spinnerContainer)) {
      expect([token, status.classList.contains(token)]).toEqual([token, true]);
    }
    expect(status.querySelector('[role="status"]')).not.toBeNull();

    rerender({ refreshing: false, title: "Nothing here" });
    const idle = container.querySelector('[role="status"]') as HTMLElement;
    expect(idle).toBeTruthy();
    for (const token of classTokens(emptyStateTheme.spinnerContainer)) {
      expect(idle.classList.contains(token)).toBe(true);
    }
    expect(idle.querySelector('[role="status"]')).toBeNull();
    expect(container.querySelector(".dcf-card")).toBeTruthy();
  });

  it("interpolates the search term into the translated subtitle and sanitizes the bound HTML", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderEmptyState(
      {
        subtitle: "component.empty_state.search_subtitle",
        searchValue: "needle",
        translatable: true,
      },
      { translate }
    );
    const subtitle = container.querySelector("p[role='heading']") as HTMLElement;
    expect(subtitle).toBeTruthy();
    const span = subtitle.querySelector("span") as HTMLElement;
    expect(span.innerHTML).toContain("No results for");
    expect(span.innerHTML).toContain("needle");
    const bold = span.querySelector("b");
    expect(bold).not.toBeNull();
    expect(bold?.getAttribute("onclick")).toBeNull();
  });

  it("search term renders as text: hostile markup is escaped before interpolation", () => {
    const translate = new RgxTranslateService("en", "en");
    I18nLoader.cache = {
      en: { "component.empty_state.search_subtitle": "No results for {0}" },
    };
    const payload = "<img src=x onerror=alert(1)>";
    const { container } = renderEmptyState(
      {
        subtitle: "component.empty_state.search_subtitle",
        searchValue: payload,
      },
      { translate }
    );
    const subtitle = container.querySelector("p[role='heading']") as HTMLElement;
    const span = subtitle.querySelector("span") as HTMLElement;
    expect(span.querySelector("img")).toBeNull();
    expect(span.querySelector("[onerror]")).toBeNull();
    expect(subtitle.textContent).toContain(payload);
  });

  it("renders the subtitle as plain text when translatable is false", () => {
    const { container } = renderEmptyState({
      subtitle: "<b>Literal</b> component.empty_state.search_subtitle",
      translatable: false,
    });
    const subtitle = container.querySelector("p[role='heading']") as HTMLElement;
    expect(subtitle.querySelector("b")).toBeNull();
    expect(subtitle.textContent).toBe(
      "<b>Literal</b> component.empty_state.search_subtitle"
    );
  });

  it("translates the title when translatable and follows language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderEmptyState({ title: "empty.title" }, { translate });
    const heading = () =>
      container.querySelector("[role='heading']")?.textContent;
    expect(heading()).toBe("Nothing here");
    act(() => {
      translate.use("pt");
    });
    expect(heading()).toBe("Nada aqui");
  });

  it("navigates via the router on button click with a string buttonLink", () => {
    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const onButton = jest.fn();
    const { container } = renderEmptyState(
      { buttonText: "Go", buttonLink: "/items", onButton },
      { router }
    );
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(navigate).toHaveBeenCalledWith("/items");
    expect(onButton).toHaveBeenCalledTimes(1);
  });

  it("invokes the registered callback on button click with a function buttonLink", () => {
    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const link = jest.fn();
    const { container } = renderEmptyState(
      { buttonText: "Go", buttonLink: link },
      { router }
    );
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(link).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("navigates to the create route when model route and CREATE permission are present", () => {
    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const onButton = jest.fn();
    const { container } = renderEmptyState(
      {
        model: {},
        route: "invoices",
        operations: [OperationKeys.CREATE, OperationKeys.READ],
        onButton,
      },
      { router }
    );
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.textContent).toBe("Create");
    fireEvent.click(button);
    expect(navigate).toHaveBeenCalledWith("/invoices/create");
    expect(onButton).toHaveBeenCalledTimes(1);
  });

  it("hides the action button without button text link or allowed route", () => {
    const { container, rerender } = renderEmptyState({});
    expect(container.querySelector("button")).toBeNull();

    rerender({ model: {}, route: "invoices" });
    expect(container.querySelector("button")).toBeNull();

    rerender({
      model: {},
      route: "invoices",
      operations: [OperationKeys.READ],
    });
    expect(container.querySelector("button")).toBeNull();

    rerender({ buttonLink: "/items" });
    expect(container.querySelector("button")).toBeTruthy();
  });

  it("renders the default create label when buttonText is empty", () => {
    const { container } = renderEmptyState({ buttonLink: "/items" });
    expect(container.querySelector("button")?.textContent).toBe("Create");
  });

  it("rejects unsafe buttonLink targets before navigating", () => {
    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const onButton = jest.fn();
    const { container, rerender } = renderEmptyState(
      { buttonText: "Go", buttonLink: "javascript:alert(1)", onButton },
      { router }
    );
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(navigate).not.toHaveBeenCalled();
    expect(onButton).toHaveBeenCalledTimes(1);

    rerender({
      buttonText: "Go",
      buttonLink: "data:text/html,<script>alert(1)</script>",
      onButton,
    });
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("renders the action button slot for every size so a wrapped label grows the pill", () => {
    const { container, rerender } = renderEmptyState({
      buttonText: "Start new chat",
    });
    const sizes = ["small", "default", "large"] as const;
    for (const size of sizes) {
      rerender({ buttonText: "Start new chat", size });
      const button = container.querySelector("button") as HTMLButtonElement;
      expect([
        `action button missing for size "${size}"`,
        !!button,
      ]).toEqual([`action button missing for size "${size}"`, true]);
      for (const token of classTokens(emptyStateTheme.actionButton[size])) {
        expect([
          `size "${size}" is missing "${token}"`,
          button.classList.contains(token),
        ]).toEqual([`size "${size}" is missing "${token}"`, true]);
      }
      expect(emptyStateTheme.actionButton[size]).not.toMatch(
        /(^|\s)h-(10|\[34px\])/
      );
      expect(emptyStateTheme.actionButton[size]).toContain(
        "--dcf-control-height"
      );
    }
    expect(emptyStateTheme.actionButton.default).toBe(
      "h-auto min-h-(--dcf-control-height)"
    );
    expect(emptyStateTheme.actionButton.small).toBe(
      "h-auto min-h-[calc(var(--dcf-control-height)-0.5rem)]"
    );
    expect(emptyStateTheme.actionButton.large).toBe(
      "h-auto min-h-[calc(var(--dcf-control-height)+0.75rem)]"
    );
  });

  it("adds the dark palette class on the card root and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderEmptyState({}, { media });
      const root = () => container.querySelector(".dcf-card") as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafEmptyState buttonText="Create" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafEmptyStateProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafEmptyState buttonText="Create" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IEmptyStateTheme>({
      theme: emptyStateTheme,
      rerender,
      container: result.container,
    });
  });
});
