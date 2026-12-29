/**
 * @module tests/unit/components/card.spec
 * @description Proves the `DecafCard` contract: static, button and anchor branches, disabled
 * gating, internal router navigation, rel hardening, class composition, the surface/border/
 * divider matrix, image placement and safe sources, dark palette class, title translation,
 * theme sweeps, the theme override helper, the engine-materialized node contract and the
 * for-angular card spec parity cases.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uielement, uilayout, uilayoutprop } from "@decaf-ts/ui-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import type { ElementBoxShadow, ElementColor } from "../../../src/lib/shared/types";
import { DecafCard, type DecafCardProps } from "../../../src/lib/components/card/DecafCard";
import {
  CARD_BORDER_SHADES,
  CARD_COLOR_CLASSES,
  cardTheme,
  type CardSize,
  type ICardTheme,
} from "../../../src/lib/components/card/theme";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../src/lib/engine/RgxNodeView";
import { useRenderTree } from "../../../src/lib/hooks/useRenderTree";
import type { IRgxRenderResult } from "../../../src/lib/engine/interfaces";

const COLORS: ElementColor[] = [
  "primary",
  "secondary",
  "tertiary",
  "success",
  "warning",
  "info",
  "danger",
  "error",
  "light",
  "medium",
  "dark",
  "transparent",
  "default",
];
const BORDER_SHADES: ElementColor[] = COLORS;
const SIZES: CardSize[] = ["blank", "small", "default", "medium", "large"];
const SHADOWS: ElementBoxShadow[] = ["none", "small", "default", "medium", "large"];

const originalCache = I18nLoader.cache;

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

function renderCard(
  props: DecafCardProps = {},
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
      <DecafCard {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafCardProps = {}) =>
    result.rerender(
      <RgxServicesProvider
        translateService={translate}
        routerService={services.router}
        mediaService={services.media}
      >
        <DecafCard {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender, translate };
}

function elementWithClasses(root: Element, classes: string): HTMLElement | null {
  const tokens = classTokens(classes);
  const all = Array.from(root.querySelectorAll("*")) as HTMLElement[];
  return (
    all.find((element) =>
      tokens.every((token) => element.classList.contains(token))
    ) ?? null
  );
}

function expectSlotRendered(root: Element, classes: string): void {
  expect([
    `slot not rendered: "${classes}"`,
    !!elementWithClasses(root, classes),
  ]).toEqual([`slot not rendered: "${classes}"`, true]);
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

describe("DecafCard", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "card.title": "Invoice" },
      pt: { "card.title": "Fatura" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders a static surface by default", () => {
    const { container } = renderCard();
    const root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root).toBeTruthy();
    expect(container.querySelector("a.dcf-card")).toBeNull();
    expect(container.querySelector("button.dcf-card")).toBeNull();
  });

  it("applies the default neutral surface classes", () => {
    const { container } = renderCard();
    const root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("bg-white")).toBe(true);
    expect(root.classList.contains("rounded-lg")).toBe(true);
  });

  it("renders an anchor when href is set and forwards target rel and download", () => {
    const { container } = renderCard({
      href: "https://example.com",
      target: "_blank",
      rel: "external",
      download: "file.txt",
    });
    const anchor = container.querySelector("a.dcf-card") as HTMLAnchorElement;
    expect(anchor).toBeTruthy();
    expect(container.querySelector("button")).toBeNull();
    expect(anchor.getAttribute("href")).toBe("https://example.com");
    expect(anchor.getAttribute("target")).toBe("_blank");
    expect(anchor.getAttribute("download")).toBe("file.txt");
    const rel = (anchor.getAttribute("rel") ?? "").split(/\s+/);
    expect(rel).toEqual(["external", "noopener", "noreferrer"]);
  });

  it("renders a button element and forwards the native type", () => {
    const { container, rerender } = renderCard({ button: true });
    const button = container.querySelector("button.dcf-card") as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.getAttribute("type")).toBe("button");

    rerender({ button: true, type: "submit" });
    expect(
      container.querySelector("button.dcf-card")?.getAttribute("type")
    ).toBe("submit");
  });

  it("drops the destination when disabled and blocks the click", () => {
    const onClick = jest.fn();
    const { container } = renderCard({
      href: "https://example.com",
      disabled: true,
      onClick,
    });
    const anchor = container.querySelector("a.dcf-card") as HTMLAnchorElement;
    expect(anchor.hasAttribute("href")).toBe(false);
    expect(anchor.getAttribute("aria-disabled")).toBe("true");
    expect(anchor.getAttribute("tabindex")).toBe("-1");
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    anchor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("calls onClick on enabled click and suppresses it when disabled", () => {
    const onClick = jest.fn();
    const { container } = renderCard({ button: true, onClick });
    const button = container.querySelector("button.dcf-card") as HTMLButtonElement;
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0]).toHaveProperty("type", "click");

    const disabledClick = jest.fn();
    renderCard({ button: true, disabled: true, onClick: disabledClick });
    const disabledButton = document.querySelector(
      "button.dcf-card[disabled]"
    ) as HTMLButtonElement;
    expect(disabledButton).toBeTruthy();
    fireEvent.click(disabledButton);
    expect(disabledClick).not.toHaveBeenCalled();
  });

  it("navigates internal hrefs through the router with the configured direction", () => {
    const router = new RgxRouterService();
    const navigate = jest
      .spyOn(router, "navigate")
      .mockResolvedValue(true);
    const { container } = renderCard(
      { href: "/invoices/1", routerDirection: "root" },
      { router }
    );
    const anchor = container.querySelector("a.dcf-card") as HTMLAnchorElement;
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    anchor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(navigate).toHaveBeenCalledWith("/invoices/1", undefined, {
      state: { navigationDirection: "root" },
    });
  });

  it("keeps external hrefs as native anchors", () => {
    const router = new RgxRouterService();
    const navigate = jest
      .spyOn(router, "navigate")
      .mockResolvedValue(true);
    const onClick = jest.fn();
    const { container } = renderCard(
      { href: "https://example.com", onClick },
      { router }
    );
    const anchor = container.querySelector("a.dcf-card") as HTMLAnchorElement;
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    anchor.dispatchEvent(event);
    expect(navigate).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("keeps target anchors away from the router", () => {
    const router = new RgxRouterService();
    const navigate = jest
      .spyOn(router, "navigate")
      .mockResolvedValue(true);
    const { container } = renderCard(
      { href: "/invoices/1", target: "_blank" },
      { router }
    );
    const anchor = container.querySelector("a.dcf-card") as HTMLAnchorElement;
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    anchor.dispatchEvent(event);
    expect(navigate).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it("adds noopener and noreferrer for target _blank without duplicates", () => {
    const { container, rerender } = renderCard({
      href: "https://example.com",
      target: "_blank",
    });
    let rel = (container.querySelector("a.dcf-card")?.getAttribute("rel") ?? "").split(/\s+/);
    expect(rel).toEqual(["noopener", "noreferrer"]);

    rerender({
      href: "https://example.com",
      target: "_blank",
      rel: "noopener external",
    });
    rel = (container.querySelector("a.dcf-card")?.getAttribute("rel") ?? "").split(/\s+/);
    expect(rel).toEqual(["noopener", "external", "noreferrer"]);
    expect(new Set(rel).size).toBe(rel.length);

    rerender({ href: "/somewhere" });
    expect(container.querySelector("a.dcf-card")?.hasAttribute("rel")).toBe(false);
  });

  it("walks every card color surface and border shade from the theme", () => {
    const { container, rerender } = renderCard();
    for (const color of COLORS) {
      rerender({ color });
      const root = container.querySelector("div.dcf-card") as HTMLElement;
      for (const token of classTokens(CARD_COLOR_CLASSES[color])) {
        expect(root.classList.contains(token)).toBe(true);
      }
    }
    for (const color of BORDER_SHADES) {
      rerender({ color, title: "T", borders: true });
      const header = container.querySelector(".border-b") as HTMLElement;
      expect(header).toBeTruthy();
      const expected =
        color === "default" || color === "transparent"
          ? "border-gray-100"
          : color === "light"
            ? "border-gray-200"
            : CARD_BORDER_SHADES[color];
      expect(header.classList.contains(expected)).toBe(true);
    }
  });

  it("renders every body size slot", () => {
    const { container, rerender } = renderCard();
    for (const size of SIZES) {
      rerender({ size });
      expectSlotRendered(container, cardTheme.bodyWrap(size));
    }
    for (const shadow of SHADOWS) {
      rerender({ boxShadow: shadow });
      expectSlotRendered(container, cardTheme.shadow[shadow]);
    }
  });

  it("renders the card theme slots on the static anchor and button branches", () => {
    const branches: DecafCardProps[] = [
      {},
      { href: "https://example.com" },
      { button: true },
    ];
    for (const branch of branches) {
      const { container, unmount } = renderCard({
        ...branch,
        title: "Card Title",
        description: "Card description.",
        image: "/img.png",
      });
      expectSlotRendered(container, cardTheme.titleWrap);
      expectSlotRendered(container, `${cardTheme.titleWrap} ${cardTheme.titleDivider}`);
      expectSlotRendered(container, cardTheme.bodyWrap("default"));
      expectSlotRendered(container, cardTheme.bodyContent);
      expectSlotRendered(container, cardTheme.imageFull);
      unmount();
    }
  });

  it("switches to a row layout for left and right images", () => {
    const { container, rerender } = renderCard({
      image: "/img.png",
      imagePosition: "left",
    });
    let root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("flex")).toBe(true);
    expect(root.classList.contains("flex-row")).toBe(true);
    expect(root.classList.contains("items-stretch")).toBe(true);
    expect(root.classList.contains("flex-col")).toBe(false);
    expect(root.querySelector(".flex-col.flex-1")).toBeTruthy();
    expectSlotRendered(container, cardTheme.imageSide);

    rerender({ image: "/img.png", imagePosition: "right" });
    root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("flex-row")).toBe(true);
    expectSlotRendered(container, cardTheme.imageSide);
  });

  it("renders title and description when provided", () => {
    const { container } = renderCard({
      title: "Card Title",
      description: "Card description.",
    });
    const heading = container.querySelector("h3") as HTMLElement;
    const paragraph = container.querySelector("p") as HTMLElement;
    expect(heading.textContent).toContain("Card Title");
    expect(paragraph.textContent).toContain("Card description.");
  });

  it("renders a literal non-key title unchanged", () => {
    const { container } = renderCard({ title: "Card Title" });
    expect(container.querySelector("h3")?.textContent).toBe("Card Title");
  });

  it("translates the inherited title key by default and follows language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderCard({ title: "card.title" }, { translate });
    expect(container.querySelector("h3")?.textContent).toBe("Invoice");

    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector("h3")?.textContent).toBe("Fatura");
  });

  it("renders the key verbatim when translatable is false", () => {
    const { container } = renderCard({
      title: "card.title",
      translatable: false,
    });
    expect(container.querySelector("h3")?.textContent).toBe("card.title");
  });

  it("does not render the header block without a title", () => {
    const { container } = renderCard({ description: "Orphan description." });
    expect(container.querySelector("h3")).toBeNull();
    expect(container.querySelector(".border-b")).toBeNull();
  });

  it("does not render a divider for projected content without a title", () => {
    const { container } = renderCard({
      children: <span>Projected content</span>,
    });
    expect(container.querySelector(".border-b")).toBeNull();
    expect(container.textContent).toContain("Projected content");
  });

  it("applies the color surface classes with no outer border and no divider", () => {
    const { container } = renderCard({ color: "primary", title: "T" });
    const root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("bg-primary-500")).toBe(true);
    expect(root.classList.contains("bg-white")).toBe(false);
    expect(root.classList.contains("border")).toBe(false);
    expect(root.classList.contains("border-primary-600")).toBe(false);
    expect(root.classList.contains("border-gray-200")).toBe(false);
    expect(container.querySelector(".border-b")).toBeNull();
  });

  it("keeps the neutral divider on the default surface", () => {
    const { container } = renderCard({ title: "T" });
    const divider = container.querySelector(".border-b") as HTMLElement;
    expect(divider).toBeTruthy();
    expect(divider.classList.contains("border-gray-100")).toBe(true);
  });

  it("uses dark text and the neutral divider on the light color surface", () => {
    const { container } = renderCard({
      color: "light",
      title: "T",
      description: "D",
    });
    const root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("border-gray-200")).toBe(true);
    const divider = container.querySelector(".border-b") as HTMLElement;
    expect(divider.classList.contains("border-gray-200")).toBe(true);
    expect(container.querySelector("h3")?.classList.contains("text-gray-900")).toBe(true);
    expect(container.querySelector("p")?.classList.contains("text-gray-500")).toBe(true);
  });

  it("uses contrast text on colored surfaces", () => {
    const { container } = renderCard({
      color: "success",
      title: "T",
      description: "D",
    });
    expect(container.querySelector("h3")?.classList.contains("text-white")).toBe(true);
    expect(container.querySelector("p")?.classList.contains("text-white/80")).toBe(true);
  });

  it("renders the surfaceless transparent card without an outer border", () => {
    const { container } = renderCard({ color: "transparent" });
    const root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("bg-transparent")).toBe(true);
    expect(root.classList.contains("border")).toBe(false);
    expect(root.classList.contains("text-gray-900")).toBe(true);
    expect(root.classList.contains("dark:text-white")).toBe(true);
  });

  it("renders the default surface over a translucent dark background", () => {
    const { container } = renderCard();
    const root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("dark:bg-white/[0.03]")).toBe(true);
  });

  it("follows the surface for the outer border and honors an explicit override", () => {
    const { container, rerender } = renderCard();
    expect(
      (container.querySelector("div.dcf-card") as HTMLElement).classList.contains("border")
    ).toBe(true);

    rerender({ borders: false });
    expect(
      (container.querySelector("div.dcf-card") as HTMLElement).classList.contains("border")
    ).toBe(false);

    rerender({ color: "primary", borders: true });
    expect(
      (container.querySelector("div.dcf-card") as HTMLElement).classList.contains("border")
    ).toBe(true);
  });

  it("drops the body divider when divider is false", () => {
    const { container } = renderCard({ divider: false, title: "T" });
    expect(container.querySelector(".border-b")).toBeNull();
  });

  it("blank cards force the transparent surface and drop the border and divider unless borders is true", () => {
    const { container, rerender } = renderCard({
      size: "blank",
      color: "primary",
      title: "T",
    });
    let root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("bg-transparent")).toBe(true);
    expect(root.classList.contains("bg-primary-500")).toBe(false);
    expect(root.classList.contains("border")).toBe(false);
    expect(container.querySelector(".border-b")).toBeNull();

    rerender({ size: "blank", color: "primary", title: "T", borders: true });
    root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.classList.contains("bg-transparent")).toBe(true);
    expect(root.classList.contains("border")).toBe(true);
  });

  it("places the image at the top by default and bottom full width", () => {
    const { container, rerender } = renderCard({ image: "/img.png", imageAlt: "Alt" });
    let image = container.querySelector("img") as HTMLImageElement;
    expect(image).toBeTruthy();
    expect(image.getAttribute("src")).toBe("/img.png");
    expect(image.getAttribute("alt")).toBe("Alt");
    for (const token of classTokens(cardTheme.imageFull)) {
      expect(image.classList.contains(token)).toBe(true);
    }
    let root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.firstElementChild).toBe(image);

    rerender({ image: "/img.png", imagePosition: "bottom" });
    image = container.querySelector("img") as HTMLImageElement;
    root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root.lastElementChild).toBe(image);
    for (const token of classTokens(cardTheme.imageFull)) {
      expect(image.classList.contains(token)).toBe(true);
    }
  });

  it("rejects unsafe image sources through safeImageSrc", () => {
    const { container } = renderCard({ image: "javascript:alert(1)" });
    expect(container.querySelector("img")).toBeNull();
    expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
  });

  it("adds the dark palette class on the root and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderCard({}, { media });
      const root = () => container.querySelector("div.dcf-card") as HTMLElement;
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
        <DecafCard title="Card title" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafCardProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafCard title="Card title" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ICardTheme>({
      theme: cardTheme,
      rerender,
      container: result.container,
    });
  });
});

/** @description Layout fixture used by the engine-materialized card contract. */
function CardContractLayout(props: Record<string, any>): React.ReactElement {
  const { children, ref } = props;
  return (
    <div data-layout="" ref={ref as React.Ref<HTMLDivElement>}>
      {children}
    </div>
  );
}

/** @description Engine contract model carrying a translated card title. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class CardContractModel extends Model {
  /** @description Card field with a translated title key. */
  @uielement("ngx-decaf-card", { title: "account.title" })
  @uilayoutprop(1)
  account!: string;

  constructor(args: ModelArg<CardContractModel> = {}) {
    super(args);
  }
}

/** @description Engine contract model carrying a verbatim card title. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class RawTitleCardContractModel extends Model {
  /** @description Card field with translatable disabled. */
  @uielement("ngx-decaf-card", { title: "account.title", translatable: false })
  @uilayoutprop(1)
  literal!: string;

  constructor(args: ModelArg<RawTitleCardContractModel> = {}) {
    super(args);
  }
}

/** @description Host rendering the model through the real render tree and node view. */
function CardContractHost({
  source,
  onTree,
}: {
  source: Model;
  onTree: (result: IRgxRenderResult) => void;
}): React.ReactElement | null {
  const result = useRenderTree({
    id: "card-contract",
    source: { kind: "model", model: source },
    operation: "create",
  });
  onTree(result);
  return result.root ? <RgxNodeView node={result.root} /> : null;
}

describe("DecafCard engine-materialized node contract", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent("ngx-decaf-layout", CardContractLayout);
    RgxRenderingEngine.registerComponent("ngx-decaf-card", DecafCard, {
      kind: "display",
      override: true,
    });
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "account.title": "Account" },
      pt: { "account.title": "Conta" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  function renderModel(source: Model, translate: RgxTranslateService) {
    let latest: IRgxRenderResult | undefined;
    const result = render(
      <RgxServicesProvider translateService={translate}>
        <CardContractHost
          source={source}
          onTree={(tree) => {
            latest = tree;
          }}
        />
      </RgxServicesProvider>
    );
    return { ...result, tree: () => latest };
  }

  it("renders an engine-materialized card node with session lookup and its root element", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, tree } = renderModel(
      new CardContractModel({ account: "acct-1" }),
      translate
    );
    const node = tree()!.root!.findComponent("account")!;
    expect(node).toBeDefined();
    expect(node.name).toBe("account");
    expect(node.props["title"]).toBe("account.title");
    expect(node.session.nodes).toContain(node);

    const root = container.querySelector("div.dcf-card") as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.querySelector("h3")?.textContent?.trim()).toBe("Account");
    expect(node.findElement("account")).toBe(root);
    expect(tree()!.root!.findElement("account")).toBe(root);
  });

  it("hydrates the inherited translatable input and follows language changes through the engine", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, tree } = renderModel(
      new CardContractModel({ account: "acct-1" }),
      translate
    );
    expect(tree()!.root!.findComponent("account")!.props["title"]).toBe(
      "account.title"
    );
    expect(container.querySelector("h3")?.textContent?.trim()).toBe("Account");

    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector("h3")?.textContent?.trim()).toBe("Conta");
  });

  it("renders the key verbatim through the engine when translatable is false", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, tree } = renderModel(
      new RawTitleCardContractModel({ literal: "value" }),
      translate
    );
    const node = tree()!.root!.findComponent("literal")!;
    expect(node.props["title"]).toBe("account.title");
    expect(node.props["translatable"]).toBe(false);
    expect(container.querySelector("h3")?.textContent?.trim()).toBe(
      "account.title"
    );
    expect(container.textContent).not.toContain("Account");
  });
});
