/**
 * @module tests/unit/components/modal.spec
 * @description Proves the `DecafModal` contract: pattern files, host classes and options,
 * panel/header/body layout, inline-content security channels, renderer hops, event routing,
 * lifecycle methods, imperative controller, theme slots and theme overrides.
 */
import React, { StrictMode } from "react";
import fs from "node:fs";
import path from "node:path";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { model as modelDecorator, Model, required } from "@decaf-ts/decorator-validation";
import { Metadata } from "@decaf-ts/decoration";
import { UIKeys, uimodel } from "@decaf-ts/ui-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafModal,
  extractRenderableImages,
  type DecafModalHandle,
  type DecafModalProps,
} from "../../../src/lib/components/modal/DecafModal";
import { modalTheme } from "../../../src/lib/components/modal/theme";
import * as modelResolution from "../../../src/lib/engine/model-resolution";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import type { KeyValue } from "../../../src/lib/engine/types";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

const modelProbe = jest.fn();
const tagProbe = jest.fn();

function ModalModelProbe(props: Record<string, unknown>): React.ReactElement {
  modelProbe(props);
  return <div id="model-probe">Model content</div>;
}

function ModalTagProbe(props: Record<string, unknown>): React.ReactElement {
  tagProbe(props);
  return <div id="tag-probe">Tag content</div>;
}

@uimodel("ngx-decaf-modal-model")
@modelDecorator()
class ModalProbeModel extends Model {
  @required()
  name!: string;

  constructor(args?: Record<string, unknown>) {
    super(args as never);
  }
}

@modelDecorator()
class ModalFunctionHandlerModel extends Model {
  @required()
  name!: string;

  constructor(args?: Record<string, unknown>) {
    super(args as never);
  }
}

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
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

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    Object.values(value as Record<string, unknown>).forEach((child) =>
      deepFreeze(child)
    );
  }
  return value;
}

function renderModal(
  props: DecafModalProps = {},
  services: {
    translate?: RgxTranslateService;
    media?: RgxMediaService;
  } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const handleRef = React.createRef<DecafModalHandle>();
  const ui = (current: DecafModalProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafModal handleRef={handleRef} {...current} />
    </RgxServicesProvider>
  );
  const result = render(ui(props));
  const rerender = (next: DecafModalProps = {}) =>
    result.rerender(ui({ ...props, ...next }));
  const ion = () =>
    document.querySelector("ion-modal") as HTMLElement & {
      dismiss: (data?: unknown, role?: string) => Promise<boolean>;
      backdropDismiss?: boolean;
      showBackdrop?: boolean;
      animated?: boolean;
      canDismiss?: boolean;
      isOpen?: boolean;
    };
  const mountBody = async () => {
    const el = ion();
    if (el) {
      await act(async () => {
        el.dispatchEvent(new CustomEvent("ionMount"));
      });
    }
    await waitFor(() =>
      expect(document.querySelector(".dcf-modal-panel")).toBeTruthy()
    );
  };
  return { ...result, rerender, handleRef, ion, mountBody, translate };
}

describe("DecafModal", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-modal-model",
      ModalModelProbe,
      { kind: "display" }
    );
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-modal-tag",
      ModalTagProbe,
      { kind: "display" }
    );
  });

  beforeEach(() => {
    modelProbe.mockReset();
    tagProbe.mockReset();
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.modal.test.title": "Translated Modal Title",
        "component.modal.buttons.close": "Close",
        "component.modal.buttons.expand": "Toggle Fullscreen",
        "component.modal.buttons.collapse": "Collapse fullscreen",
        "component.modal.hostile.title":
          '<b>Safe</b><img src=x onerror="window.__titlePwned=true">',
      },
      pt: {
        "component.modal.test.title": "Título Traduzido",
        "component.modal.buttons.close": "Fechar",
        "component.modal.buttons.expand": "Alternar ecrã inteiro",
        "component.modal.buttons.collapse": "Reduzir ecrã inteiro",
      },
    };
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    cleanup();
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    document
      .querySelectorAll("ion-modal")
      .forEach((element) => element.remove());
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships the ported modal stylesheet without a palette declaration", () => {
    const source = fs.readFileSync(
      path.join(ROOT, "src/lib/components/modal/modal.css"),
      "utf8"
    );
    expect(source).toContain("dcf-modal-component");
    expect(source).toContain("dcf-modal-panel-transparent");
    expect(source).toContain("dcf-modal-body-center");
    expect(source).not.toContain(":root");
    expect(source).not.toContain(":host");
    expect(source).not.toMatch(/--color-[\w-]+\s*:/);
  });

  it("declares the for-angular prop defaults", () => {
    const { ion } = renderModal({});
    const el = ion();
    expect(el.classList.contains(modalTheme.host)).toBe(true);
    expect(el.classList.contains("dcf-modal-no-title")).toBe(true);
    expect(el.classList.contains("dcf-modal-fullscreen")).toBe(false);
    expect(el.classList.contains("dcf-modal-no-borders")).toBe(false);
    expect(el.classList.contains("dcf-modal-expand")).toBe(false);
    expect(el.classList.contains("dcf-modal-lightbox")).toBe(false);
    expect(el.classList.contains("dcf-modal-blank")).toBe(false);
    expect(el.classList.contains("dcf-modal-header-transparent")).toBe(false);
    expect(el.classList.contains("dcf-modal-no-header")).toBe(false);
    expect(el.classList.contains("dcf-palette-dark")).toBe(false);
    expect(el.backdropDismiss).toBe(false);
    expect(el.showBackdrop).toBe(true);
    expect(el.animated).toBe(true);
    expect(el.canDismiss).toBe(true);
    expect(el.isOpen).toBe(false);
  });

  it("renders one IonModal with the host classes variants and resolved options", () => {
    const { ion } = renderModal({
      className: "caller-class",
      fullscreen: true,
      borders: false,
      lightBox: true,
      expandable: true,
      showHeader: false,
      headerTransparent: true,
      title: "",
      options: {
        backdropDismiss: true,
        showBackdrop: false,
        animated: false,
        canDismiss: false,
      },
    });
    expect(document.querySelectorAll("ion-modal").length).toBe(1);
    const el = ion();
    for (const token of classTokens(modalTheme.host)) {
      expect(el.classList.contains(token)).toBe(true);
    }
    for (const token of [
      "caller-class",
      "dcf-modal-fullscreen",
      "dcf-modal-no-borders",
      "dcf-modal-lightbox",
      "dcf-modal-expand",
      "dcf-modal-no-header",
      "dcf-modal-header-transparent",
      "dcf-modal-no-title",
    ]) {
      expect(el.classList.contains(token)).toBe(true);
    }
    expect(el.backdropDismiss).toBe(true);
    expect(el.showBackdrop).toBe(false);
    expect(el.animated).toBe(false);
    expect(el.canDismiss).toBe(false);
  });

  it("adds the dark palette class and forwards the ref to the IonModal element", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const ref = React.createRef<HTMLElement>();
      const { ion, rerender } = renderModal(
        { title: "Dark check", ref },
        { media }
      );
      const el = ion();
      expect(ref.current).toBe(el);
      expect(el.classList.contains("dcf-palette-dark")).toBe(false);

      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(ion().classList.contains("dcf-palette-dark")).toBe(true);

      rerender({ title: "Dark check", ref, enableDarkMode: false });
      expect(ion().classList.contains("dcf-palette-dark")).toBe(false);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("renders the centered panel dialog with the header title and floating variants", async () => {
    const { mountBody, rerender } = renderModal({
      uid: "modal-head",
      title: "My title",
    });
    await mountBody();
    expectSlotRendered(document.body, modalTheme.center);
    const panel = document.querySelector('section[role="dialog"]') as HTMLElement;
    expect(panel).toBeTruthy();
    for (const token of classTokens(modalTheme.panel)) {
      expect(panel.classList.contains(token)).toBe(true);
    }
    expect(panel.getAttribute("aria-modal")).toBe("true");
    expect(panel.getAttribute("aria-labelledby")).toBe("modal-head-title");
    const header = elementWithClasses(document.body, modalTheme.panelHeader) as HTMLElement;
    expect(header).toBeTruthy();
    expect(header.classList.contains("dcf-modal-header-borderless")).toBe(false);
    const title = document.querySelector("h3#modal-head-title") as HTMLElement;
    expect(title.textContent).toBe("My title");
    for (const token of classTokens(modalTheme.panelTitle)) {
      expect(title.classList.contains(token)).toBe(true);
    }

    rerender({
      uid: "modal-head",
      title: "My title",
      lightBox: true,
      headerTransparent: true,
      headerBackground: "primary",
    });
    const floatingHeader = elementWithClasses(document.body, modalTheme.panelHeader) as HTMLElement;
    expect(floatingHeader.classList.contains("dcf-modal-header-borderless")).toBe(true);
    expect(floatingHeader.classList.contains("dcf-modal-header-solid")).toBe(true);
    for (const token of [
      "absolute",
      "z-10",
      "border-0!",
      "bg-transparent!",
    ]) {
      expect(floatingHeader.classList.contains(token)).toBe(true);
    }
    expect(floatingHeader.getAttribute("style")).toContain(
      "var(--ion-color-primary)"
    );
    const floatingTitle = document.querySelector("h3#modal-head-title") as HTMLElement;
    for (const token of ["rounded-lg", "bg-gray-200", "px-3", "py-1.5"]) {
      expect(floatingTitle.classList.contains(token)).toBe(true);
    }
    expect(
      document
        .querySelector('section[role="dialog"]')
        ?.classList.contains("dcf-modal-panel-transparent")
    ).toBe(true);

    rerender({
      uid: "modal-head",
      title: "My title",
      headerTransparent: true,
    });
    expect(
      (elementWithClasses(document.body, modalTheme.panelHeader) as HTMLElement).getAttribute(
        "style"
      )
    ).toContain("transparent");

    rerender({ uid: "modal-head", title: "" });
    expect(document.querySelector("h3")).toBeNull();
    expect(
      document
        .querySelector('section[role="dialog"]')
        ?.hasAttribute("aria-labelledby")
    ).toBe(false);
  });

  it("translates the title and follows language changes", async () => {
    const { mountBody, rerender, translate } = renderModal({
      uid: "modal-title",
      title: "component.modal.test.title",
    });
    await mountBody();
    expect(document.querySelector("h3#modal-title-title")?.textContent).toBe(
      "Translated Modal Title"
    );
    act(() => {
      translate.use("pt");
    });
    expect(document.querySelector("h3#modal-title-title")?.textContent).toBe(
      "Título Traduzido"
    );
    rerender({
      uid: "modal-title",
      title: "component.modal.test.title",
      translatable: false,
    });
    expect(document.querySelector("h3#modal-title-title")?.textContent).toBe(
      "component.modal.test.title"
    );
  });

  it("sanitizes the translated title through the HTML sink", async () => {
    const { mountBody } = renderModal({
      uid: "modal-hostile",
      title: "component.modal.hostile.title",
    });
    await mountBody();
    const title = document.querySelector("h3#modal-hostile-title") as HTMLElement;
    expect(title.innerHTML).toContain("<b>Safe</b>");
    expect(title.innerHTML).not.toContain("onerror");
    expect(title.innerHTML).not.toContain("script");
    expect((window as unknown as { __titlePwned?: boolean }).__titlePwned).toBeUndefined();
  });

  it("renders the expand toggle and flips the expanded state and labels", async () => {
    const { mountBody, rerender, ion } = renderModal({
      uid: "modal-expand",
      title: "Expand",
      expandable: true,
    });
    await mountBody();
    expect(ion().classList.contains("dcf-modal-expand")).toBe(true);
    const toggle = document.querySelector(
      ".dcf-button-expand"
    ) as HTMLButtonElement;
    expect(toggle).toBeTruthy();
    expect(toggle.getAttribute("aria-label")).toBe("Toggle Fullscreen");
    expect(toggle.querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-maximize"
    );
    fireEvent.click(toggle);
    expect(ion().classList.contains("dcf-fullscreen-expanded")).toBe(true);
    expect(toggle.getAttribute("aria-label")).toBe("Collapse fullscreen");
    expect(toggle.querySelector("svg")?.getAttribute("class")).toContain(
      "maximize-off"
    );
    fireEvent.click(toggle);
    expect(ion().classList.contains("dcf-fullscreen-expanded")).toBe(false);
    expect(toggle.getAttribute("aria-label")).toBe("Toggle Fullscreen");

    rerender({
      uid: "modal-expand",
      title: "Expand",
      expandable: true,
      fullscreen: true,
    });
    expect(document.querySelector(".dcf-button-expand")).toBeNull();
    expect(ion().classList.contains("dcf-modal-fullscreen")).toBe(true);
  });

  it("renders the close button and cancels the modal", async () => {
    const onWillDismiss = jest.fn();
    const onIsOpenChange = jest.fn();
    const { mountBody, ion } = renderModal({
      uid: "modal-close",
      title: "Close",
      isOpen: true,
      onWillDismiss,
      onIsOpenChange,
    });
    await mountBody();
    const close = document.querySelector(
      ".dcf-button-close"
    ) as HTMLButtonElement;
    expect(close).toBeTruthy();
    expect(close.getAttribute("aria-label")).toBe("Close");
    const dismissSpy = jest.fn().mockResolvedValue(false);
    ion().dismiss = dismissSpy;
    await act(async () => {
      fireEvent.click(close);
    });
    expect(dismissSpy).toHaveBeenCalledWith(undefined, "cancel");
    expect(onWillDismiss).toHaveBeenCalledWith({
      data: undefined,
      role: "cancel",
    });
    expect(onIsOpenChange).toHaveBeenCalledWith(false);
    expect(ion().isOpen).toBe(false);
  });

  it("derives the icon color from the header background transparency and lightbox", async () => {
    const { mountBody, rerender } = renderModal({
      uid: "modal-icon",
      title: "Icon color",
      expandable: true,
      headerBackground: "primary",
    });
    await mountBody();
    const iconStyle = () =>
      document.querySelector(".dcf-button-expand svg")?.getAttribute("style") ??
      "";
    expect(iconStyle()).toContain("--dcf-color-light");

    for (const background of ["secondary", "tertiary", "danger", "medium", "dark"]) {
      rerender({
        uid: "modal-icon",
        title: "Icon color",
        expandable: true,
        headerBackground: background,
      });
      expect([background, iconStyle().includes("--dcf-color-light")]).toEqual([
        background,
        true,
      ]);
    }
    for (const background of ["transparent", "light"]) {
      rerender({
        uid: "modal-icon",
        title: "Icon color",
        expandable: true,
        headerBackground: background,
      });
      expect([background, iconStyle().includes("--dcf-color-dark")]).toEqual([
        background,
        true,
      ]);
    }
    rerender({
      uid: "modal-icon",
      title: "Icon color",
      expandable: true,
      headerBackground: "transparent",
      headerTransparent: true,
    });
    expect(iconStyle()).toContain("--dcf-color-light");
    rerender({
      uid: "modal-icon",
      title: "Icon color",
      expandable: true,
      headerBackground: "transparent",
      lightBox: true,
    });
    expect(iconStyle()).toContain("--dcf-color-light");
  });

  it("renders the panel body and loading spinner when no content source is set", async () => {
    const { mountBody, rerender } = renderModal({ uid: "modal-loading" });
    await mountBody();
    const body = elementWithClasses(document.body, modalTheme.body) as HTMLElement;
    expect(body).toBeTruthy();
    expect(body.classList.contains("dcf-has-title")).toBe(false);
    expect(body.querySelector(".dcf-loading-container")).toBeTruthy();
    expect(document.querySelector(".dcf-loading-container [role='status']")).toBeTruthy();
    const panelBody = elementWithClasses(
      document.body,
      modalTheme.panelBody
    ) as HTMLElement;
    expect(panelBody).toBeTruthy();

    rerender({ uid: "modal-loading", title: "Loading" });
    expect(
      (elementWithClasses(document.body, modalTheme.body) as HTMLElement).classList.contains(
        "dcf-has-title"
      )
    ).toBe(true);
    rerender({ uid: "modal-loading", title: "Loading", lightBox: true });
    expect(
      (elementWithClasses(document.body, modalTheme.panelBody) as HTMLElement).classList.contains(
        "p-0!"
      )
    ).toBe(true);
    expect(
      (elementWithClasses(document.body, modalTheme.body) as HTMLElement).classList.contains(
        "dcf-modal-body-center"
      )
    ).toBe(true);
    rerender({
      uid: "modal-loading",
      title: "Loading",
      headerTransparent: true,
    });
    expect(
      (elementWithClasses(document.body, modalTheme.panelBody) as HTMLElement).classList.contains(
        "pt-10!"
      )
    ).toBe(true);
    rerender({ uid: "modal-loading", title: "", headerTransparent: true });
    expect(
      (elementWithClasses(document.body, modalTheme.panelBody) as HTMLElement).classList.contains(
        "p-0!"
      )
    ).toBe(true);
  });

  it("renders the blank panel mode without surface, border, cap or padding", async () => {
    const { ion, mountBody, rerender } = renderModal({
      uid: "modal-blank",
      title: "Blank",
      inlineContent: "Blank body",
      showCloseButton: true,
      expandable: true,
    });
    await mountBody();
    const host = () => ion();
    const panel = () =>
      document.querySelector('[role="dialog"]') as HTMLElement;
    const panelBody = () =>
      elementWithClasses(document.body, modalTheme.panelBodyBlank) as HTMLElement;

    expect(host().classList.contains("dcf-modal-blank")).toBe(false);
    rerender({
      uid: "modal-blank",
      title: "Blank",
      inlineContent: "Blank body",
      showCloseButton: true,
      expandable: true,
      blank: true,
    });
    expect(host().classList.contains("dcf-modal-blank")).toBe(true);
    expect(
      elementWithClasses(document.body, modalTheme.centerBlank)
    ).toBeTruthy();
    expect(panel()).toBeTruthy();
    for (const token of classTokens(modalTheme.panelBlank)) {
      expect(panel().classList.contains(token)).toBe(true);
    }
    expect(panel().classList.contains("bg-white")).toBe(false);
    expect(panel().classList.contains("rounded-lg")).toBe(false);
    expect(panel().classList.contains("max-h-[85vh]")).toBe(false);
    expect(panelBody()).toBeTruthy();
    expect(panelBody().classList.contains("p-6")).toBe(false);
    for (const selector of [
      '[role="dialog"]',
      '[role="dialog"] .dcf-modal-header-borderless',
      '[role="dialog"] .dcf-modal-body-center',
    ]) {
      expect(document.body.querySelector(selector)).toBeTruthy();
    }
    const header = document.body.querySelector(
      ".dcf-modal-panel-header"
    ) as HTMLElement;
    expect(header.className).toContain("absolute");
    expect(header.className).toContain("top-2");
    expect(header.className).toContain("right-2");
    const title = document.body.querySelector(
      `#modal-blank-title`
    ) as HTMLElement;
    expect(title.className).toContain("rounded-lg");
    expect(title.className).toContain("px-3");
    const close = document.body.querySelector(
      ".dcf-button-close"
    ) as HTMLElement;
    expect(close.className).toContain("shadow-theme-xs!");
    const expandIcon = document.body.querySelector(
      ".dcf-button-expand svg"
    );
    expect(expandIcon?.getAttribute("style") ?? "").toContain(
      "--dcf-color-light"
    );

    rerender({
      uid: "modal-blank",
      title: "Blank",
      inlineContent: "Blank body",
      showCloseButton: true,
      expandable: true,
      blank: false,
    });
    expect(host().classList.contains("dcf-modal-blank")).toBe(false);
    expect(panel().classList.contains("bg-white")).toBe(true);
    expect(panel().classList.contains("rounded-lg")).toBe(true);
    expect(panel().classList.contains("max-h-[85vh]")).toBe(true);
  });

  it("renders inline content before or after the main content and children after", async () => {
    const { mountBody, rerender } = renderModal({
      uid: "modal-inline-place",
      tag: "ngx-decaf-modal-tag",
      globals: { operation: "read" },
      inlineContent: "<span>inline</span>",
      inlineContentPosition: "top",
      children: <span data-testid="modal-child">Child</span>,
    });
    await mountBody();
    const body = elementWithClasses(document.body, modalTheme.body) as HTMLElement;
    expect(body.querySelector(".dcf-loading-container")).toBeNull();
    expect(body.firstElementChild?.id).toBe("dcf-modal-content");
    const renderer = body.querySelector("#tag-probe") as HTMLElement;
    const child = body.querySelector('[data-testid="modal-child"]') as HTMLElement;
    expect(renderer).toBeTruthy();
    expect(child).toBeTruthy();
    expect(
      !!(
        renderer.compareDocumentPosition(child) &
        Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true);

    rerender({
      uid: "modal-inline-place",
      tag: "ngx-decaf-modal-tag",
      globals: { operation: "read" },
      inlineContent: "<span>inline</span>",
      inlineContentPosition: "bottom",
      children: <span data-testid="modal-child">Child</span>,
    });
    const updatedBody = elementWithClasses(
      document.body,
      modalTheme.body
    ) as HTMLElement;
    expect(updatedBody.firstElementChild?.id).not.toBe("dcf-modal-content");
    expect(updatedBody.lastElementChild?.id).toBe("dcf-modal-content");
    expect(updatedBody.querySelector('[data-testid="modal-child"]')).toBeTruthy();
  });

  it("sanitizes a hostile string inlineContent", async () => {
    const { mountBody } = renderModal({
      uid: "modal-xss",
      inlineContent:
        '<img src=x onerror="window.__modalPwned=true"><script>window.__modalPwned=true</script><b>safe</b>',
    });
    await mountBody();
    const content = document.querySelector("#dcf-modal-content") as HTMLElement;
    expect(content.innerHTML).not.toContain("onerror");
    expect(content.querySelector("script")).toBeNull();
    expect(content.innerHTML).toContain("<b>safe</b>");
    expect((window as unknown as { __modalPwned?: boolean }).__modalPwned).toBeUndefined();
  });

  it("rebuilds an HTMLElement inlineContent images-only skipping non-image content", async () => {
    const wrapper = document.createElement("div");
    wrapper.innerHTML =
      '<svg width="280" height="140" viewBox="0 0 280 140"><rect width="280" height="140" fill="#fff"></rect></svg>' +
      '<p onclick="void(0)">not an image</p>';
    const { mountBody, rerender } = renderModal({
      uid: "modal-element",
      inlineContent: wrapper,
    });
    await mountBody();
    await waitFor(() =>
      expect(document.querySelector("#dcf-modal-content img")).toBeTruthy()
    );
    const content = document.querySelector("#dcf-modal-content") as HTMLElement;
    const img = content.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("src")).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(img.width).toBe(280);
    expect(img.height).toBe(140);
    expect(content.contains(wrapper)).toBe(false);
    expect(content.querySelector("p")).toBeNull();
    expect(content.querySelector("svg")).toBeNull();
    expect(content.querySelectorAll("img").length).toBe(1);

    const hostile = document.createElement("div");
    hostile.innerHTML =
      '<img id="hostile" src="https://example.com/photo.png" alt="photo" onerror="void(0)" onclick="void(0)" style="position: fixed">';
    rerender({ uid: "modal-element", inlineContent: hostile });
    await waitFor(() =>
      expect(
        (document.querySelector("#dcf-modal-content img") as HTMLImageElement)?.getAttribute(
          "src"
        )
      ).toBe("https://example.com/photo.png")
    );
    const rebuilt = document.querySelector("#dcf-modal-content img") as HTMLImageElement;
    expect(rebuilt.getAttribute("alt")).toBe("photo");
    expect(rebuilt.hasAttribute("onerror")).toBe(false);
    expect(rebuilt.hasAttribute("onclick")).toBe(false);
    expect(rebuilt.getAttribute("style")).toBeNull();
    expect(document.querySelector("#hostile")).toBeNull();

    const span = document.createElement("span");
    span.className = "text-content";
    span.textContent = "just text";
    rerender({ uid: "modal-element", inlineContent: span });
    await waitFor(() =>
      expect(document.querySelector("#dcf-modal-content img")).toBeNull()
    );
    expect(document.querySelector(".text-content")).toBeNull();
    expect(extractRenderableImages(span)).toEqual([]);
  });

  it("attaches HTMLElement images once per element and resets on swap", async () => {
    const serializerSpy = jest.spyOn(
      XMLSerializer.prototype,
      "serializeToString"
    );
    const makeSvg = () => {
      const wrapper = document.createElement("div");
      wrapper.innerHTML =
        '<svg width="10" height="10" viewBox="0 0 10 10"><rect width="10" height="10"></rect></svg>';
      return wrapper;
    };
    const first = makeSvg();
    const { mountBody, rerender } = renderModal({
      uid: "modal-attach",
      inlineContent: first,
    });
    await mountBody();
    await waitFor(() =>
      expect(document.querySelector("#dcf-modal-content img")).toBeTruthy()
    );
    expect(serializerSpy).toHaveBeenCalledTimes(1);

    rerender({ uid: "modal-attach", inlineContent: first });
    await act(async () => undefined);
    expect(serializerSpy).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll("#dcf-modal-content img").length).toBe(1);

    const second = makeSvg();
    rerender({ uid: "modal-attach", inlineContent: second });
    await waitFor(() => expect(serializerSpy).toHaveBeenCalledTimes(2));
    expect(document.querySelectorAll("#dcf-modal-content img").length).toBe(1);
  });

  it("renders a ReactNode inlineContent as a trusted child", async () => {
    const onClick = jest.fn();
    const { mountBody } = renderModal({
      uid: "modal-react-node",
      inlineContent: (
        <span data-testid="trusted-inline" onClick={onClick}>
          Trusted inline
        </span>
      ),
    });
    await mountBody();
    const trusted = document.querySelector(
      '[data-testid="trusted-inline"]'
    ) as HTMLElement;
    expect(trusted).toBeTruthy();
    expect(trusted.textContent).toBe("Trusted inline");
    fireEvent.click(trusted);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders the model hop through DecafRenderer and prefers it over tag", async () => {
    const resolveSpy = jest
      .spyOn(modelResolution, "resolveModelComponent")
      .mockReturnValue("ngx-decaf-modal-model");
    const { mountBody } = renderModal({
      uid: "modal-model",
      model: new ModalProbeModel({ name: "m1" }),
      tag: "ngx-decaf-modal-tag",
      globals: { operation: "read" },
    });
    await mountBody();
    await waitFor(() =>
      expect(document.querySelector("#model-probe")).toBeTruthy()
    );
    expect(resolveSpy).toHaveBeenCalled();
    expect(document.querySelector("#tag-probe")).toBeNull();
    expect(modelProbe).toHaveBeenCalledTimes(1);
    expect(tagProbe).not.toHaveBeenCalled();
    const received = modelProbe.mock.calls[0][0] as KeyValue;
    expect(received["isModalChild"]).toBe(true);
    expect(typeof received["onListenEvent"]).toBe("function");
    expect(received["operation"]).toBe("read");
  });

  it("renders the tag hop only with globals and renders nothing for an unresolvable model", async () => {
    const { mountBody, rerender } = renderModal({
      uid: "modal-tag",
      tag: "ngx-decaf-modal-tag",
    });
    await mountBody();
    expect(document.querySelector("#tag-probe")).toBeNull();
    expect(document.querySelector(".dcf-loading-container")).toBeNull();
    expect(tagProbe).not.toHaveBeenCalled();

    rerender({
      uid: "modal-tag",
      tag: "ngx-decaf-modal-tag",
      globals: { operation: "read" },
    });
    await waitFor(() =>
      expect(document.querySelector("#tag-probe")).toBeTruthy()
    );
    expect(tagProbe).toHaveBeenCalledTimes(1);
    const received = tagProbe.mock.calls[0][0] as KeyValue;
    expect(received["isModalChild"]).toBe(true);
    expect(typeof received["onListenEvent"]).toBe("function");

    jest
      .spyOn(modelResolution, "resolveModelComponent")
      .mockReturnValue(undefined);
    rerender({
      uid: "modal-tag",
      model: new ModalProbeModel({ name: "m2" }),
      tag: "ngx-decaf-modal-tag",
      globals: { operation: "read" },
    });
    await act(async () => undefined);
    expect(document.querySelector("#model-probe")).toBeNull();
    expect(document.querySelector("#tag-probe")).toBeNull();
    expect(document.querySelector(".dcf-loading-container")).toBeNull();
  });

  it("ignores field events and confirms or cancels on child emissions", async () => {
    jest
      .spyOn(modelResolution, "resolveModelComponent")
      .mockReturnValue("ngx-decaf-modal-model");
    const { mountBody, ion } = renderModal({
      uid: "modal-events",
      model: new ModalProbeModel({ name: "m3" }),
      globals: { operation: "read" },
    });
    await mountBody();
    await waitFor(() =>
      expect(document.querySelector("#model-probe")).toBeTruthy()
    );
    const received = modelProbe.mock.calls[0][0] as KeyValue;
    const emit = received["onListenEvent"] as (event: unknown) => Promise<void>;
    expect(typeof emit).toBe("function");
    const dismissSpy = jest.fn().mockResolvedValue(true);
    ion().dismiss = dismissSpy;

    await act(async () => {
      for (const name of [
        "focusEvent",
        "blurEvent",
        "inputEvent",
        "changeEvent",
        "clickEvent",
        "codeChangeEvent",
        "pageEvent",
      ]) {
        await emit({ name, data: "payload" });
      }
      await emit({
        page: 1,
        total: 2,
        data: { name: "Ada Lovelace" },
        completed: true,
        direction: "next",
      });
    });
    expect(dismissSpy).not.toHaveBeenCalled();

    await act(async () => {
      await emit({ name: "child", data: { answer: 42 } });
    });
    expect(dismissSpy).toHaveBeenCalledWith({ answer: 42 }, "confirm");
    dismissSpy.mockClear();
    await act(async () => {
      await emit({ name: "child" });
    });
    expect(dismissSpy).toHaveBeenCalledWith(undefined, "cancel");
  });

  it("routes submit outcomes with data to confirm and without data to cancel", async () => {
    const { mountBody, handleRef, ion } = renderModal({
      uid: "modal-submit",
      title: "Submit",
    });
    await mountBody();
    const dismissSpy = jest.fn().mockResolvedValue(true);
    ion().dismiss = dismissSpy;
    await act(async () => {
      await handleRef.current!.handleEvent({
        name: "SubmitEvent",
        data: { id: 7 },
      });
    });
    expect(dismissSpy).toHaveBeenCalledWith({ id: 7 }, "confirm");
    dismissSpy.mockClear();
    await act(async () => {
      await handleRef.current!.handleEvent({ name: "SubmitEvent" });
    });
    expect(dismissSpy).toHaveBeenCalledWith(undefined, "cancel");
  });

  it("merges options three layers in prepare and binds handlers onto the model", async () => {
    const handler = (): void => undefined;
    const model = new ModalProbeModel({ name: "prepare" });
    const { ion, handleRef } = renderModal({
      uid: "modal-prepare",
      model,
      options: { backdropDismiss: true },
      handlers: { submit: handler },
      globals: { operation: "read", props: { existing: true } },
    });
    await act(async () => {
      await handleRef.current!.prepare({ animated: false });
    });
    const snapshot = handleRef.current!.getSnapshot();
    expect(snapshot.options).toEqual({
      component: "",
      showBackdrop: true,
      backdropDismiss: true,
      animated: false,
      canDismiss: true,
      showBackdropTapClose: true,
      focusTrap: true,
    });
    expect(snapshot.globals["isModalChild"]).toBe(true);
    expect((snapshot.globals["props"] as KeyValue)["isModalChild"]).toBe(true);
    expect((snapshot.globals["props"] as KeyValue)["existing"]).toBe(true);
    expect(ion().backdropDismiss).toBe(true);
    expect(ion().animated).toBe(false);
    const registry = Metadata.get(
      model.constructor as never,
      Metadata.key(UIKeys.REFLECT, UIKeys.HANDLERS)
    ) as { handlers?: Record<string, unknown> } | undefined;
    expect(registry?.handlers?.["submit"]).toBe(handler);

    const fnHandler = (): void => undefined;
    const fnModel = new ModalFunctionHandlerModel({ name: "fn" });
    const second = renderModal({
      uid: "modal-prepare-fn",
      model: fnModel,
      handlers: fnHandler,
    });
    await act(async () => {
      await second.handleRef.current!.prepare();
    });
    const fnRegistry = Metadata.get(
      fnModel.constructor as never,
      Metadata.key(UIKeys.REFLECT, UIKeys.HANDLERS)
    ) as { handlers?: Record<string, unknown> } | undefined;
    expect(fnRegistry?.handlers?.["confirm"]).toBe(fnHandler);
  });

  it("still presents and mounts its content under StrictMode after the effect cleanup", async () => {
    const translate = new RgxTranslateService("en", "en");
    const handleRef = React.createRef<DecafModalHandle>();
    render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafModal
            handleRef={handleRef}
            uid="modal-strict"
            title="Strict modal"
            inlineContent={<div data-testid="strict-modal-content">Strict body</div>}
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    const el = document.querySelector("ion-modal") as HTMLElement & {
      isOpen?: boolean;
      present?: unknown;
    };
    expect(el).toBeTruthy();
    // StrictMode runs the mount effect cleanup before the second mount; the
    // cleanup must not overwrite Ionic's `present` method on the live element.
    expect(Object.prototype.hasOwnProperty.call(el, "present")).toBe(false);

    await act(async () => {
      await handleRef.current!.present();
    });
    expect(handleRef.current!.getSnapshot().isOpen).toBe(true);
    expect(el.isOpen).toBe(true);
    await act(async () => {
      el.dispatchEvent(new CustomEvent("ionMount"));
    });
    await waitFor(() =>
      expect(document.querySelector('[data-testid="strict-modal-content"]')?.textContent).toBe(
        "Strict body"
      )
    );
    expect(document.querySelector("h3#modal-strict-title")?.textContent).toBe(
      "Strict modal"
    );
  });

  it("presents with removeFocusTrap and cancels on browser popstate once", async () => {
    const focusTarget = document.createElement("input");
    document.body.appendChild(focusTarget);
    focusTarget.focus();
    const blurSpy = jest.spyOn(focusTarget, "blur");
    const addSpy = jest.spyOn(window, "addEventListener");
    const { handleRef, ion } = renderModal({
      uid: "modal-popstate",
      title: "Popstate",
    });
    await act(async () => {
      await handleRef.current!.create({ title: "created" });
    });
    expect(blurSpy).toHaveBeenCalled();
    expect(handleRef.current!.getSnapshot().isOpen).toBe(true);
    expect(
      addSpy.mock.calls.filter(([type]) => type === "popstate").length
    ).toBe(1);

    const dismissSpy = jest.fn().mockResolvedValue(false);
    ion().dismiss = dismissSpy;
    await act(async () => {
      await handleRef.current!.create({ title: "recreated" });
    });
    expect(
      addSpy.mock.calls.filter(([type]) => type === "popstate").length
    ).toBe(1);
    const cancelSpy = jest.spyOn(handleRef.current!, "cancel");
    await act(async () => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(dismissSpy).toHaveBeenCalledWith(undefined, "cancel");
    focusTarget.remove();
  });

  it("dismisses through IonModal with cancel and confirm roles and emits pending details", async () => {
    const onWillDismiss = jest.fn();
    const onIsOpenChange = jest.fn();
    const { mountBody, handleRef, ion } = renderModal({
      uid: "modal-dismiss",
      title: "Dismiss",
      isOpen: true,
      onWillDismiss,
      onIsOpenChange,
    });
    await mountBody();
    const dismissSpy = jest.fn().mockResolvedValue(true);
    ion().dismiss = dismissSpy;
    await act(async () => {
      await handleRef.current!.cancel();
    });
    expect(dismissSpy).toHaveBeenCalledWith(undefined, "cancel");
    dismissSpy.mockClear();
    await act(async () => {
      await handleRef.current!.confirm({ data: { accepted: true } });
    });
    expect(dismissSpy).toHaveBeenCalledWith({ accepted: true }, "confirm");

    dismissSpy.mockResolvedValue(false);
    await act(async () => {
      await handleRef.current!.confirm({ data: { accepted: false } });
    });
    expect(onWillDismiss).toHaveBeenCalledWith({
      data: { accepted: false },
      role: "confirm",
    });
    expect(onIsOpenChange).toHaveBeenCalledWith(false);
    expect(handleRef.current!.getSnapshot().isOpen).toBe(false);

    await act(async () => {
      await handleRef.current!.present();
    });
    await act(async () => {
      await handleRef.current!.cancel();
    });
    expect(onWillDismiss).toHaveBeenCalledWith({
      data: undefined,
      role: "cancel",
    });
  });

  it("emits the dismissal detail data or event on willDismiss", async () => {
    const onWillDismiss = jest.fn();
    const { mountBody, handleRef } = renderModal({
      uid: "modal-will-dismiss",
      title: "Will dismiss",
      isOpen: true,
      onWillDismiss,
    });
    await mountBody();
    await act(async () => {
      await handleRef.current!.handleWillDismiss({
        detail: { data: "payload" },
      });
    });
    expect(onWillDismiss).toHaveBeenLastCalledWith("payload");
    const event = { detail: {} };
    await act(async () => {
      await handleRef.current!.handleWillDismiss(event);
    });
    expect(onWillDismiss).toHaveBeenLastCalledWith(event);
    expect(handleRef.current!.getSnapshot().isOpen).toBe(false);

    await act(async () => {
      await handleRef.current!.present();
    });
    expect(handleRef.current!.getSnapshot().isOpen).toBe(true);
    await act(async () => {
      await handleRef.current!.handleWillDismiss(event);
    });
    expect(handleRef.current!.getSnapshot().isOpen).toBe(false);
  });

  it("accepts deep-frozen options and globals without mutation", async () => {
    const options = deepFreeze({ backdropDismiss: true, focusTrap: false });
    const globals = deepFreeze({
      operation: "read",
      props: { foo: "bar" },
    });
    const { handleRef } = renderModal({
      uid: "modal-frozen",
      options,
      globals,
      title: "Frozen",
    });
    await act(async () => {
      await handleRef.current!.prepare(deepFreeze({ animated: false }));
    });
    const snapshot = handleRef.current!.getSnapshot();
    expect(snapshot.options["backdropDismiss"]).toBe(true);
    expect(snapshot.options["animated"]).toBe(false);
    expect(snapshot.globals["isModalChild"]).toBe(true);
    expect((snapshot.globals["props"] as KeyValue)["isModalChild"]).toBe(true);
    expect(globals).toEqual({ operation: "read", props: { foo: "bar" } });
    expect(options).toEqual({ backdropDismiss: true, focusTrap: false });
  });

  it("overrides every modal theme slot through the theme prop", async () => {
    const first = renderModal({
      uid: "modal-theme",
      title: "Theme",
      expandable: true,
      inlineContent: "<span>inline</span>",
    });
    await first.mountBody();
    expectThemeOverrideRendered({
      theme: modalTheme,
      rerender: (override) => first.rerender({ theme: override }),
      container: document.body,
    });
    first.unmount();

    const second = renderModal({ uid: "modal-theme-loading", title: "Theme" });
    await second.mountBody();
    expectThemeOverrideRendered({
      theme: modalTheme,
      rerender: (override) => second.rerender({ theme: override }),
      container: document.body,
    });
  });

  it("renders every modal theme slot from the constant", async () => {
    const withContent = renderModal({
      uid: "modal-slots",
      title: "Slots",
      expandable: true,
      inlineContent: "<span>inline</span>",
    });
    await withContent.mountBody();
    for (const slot of [
      modalTheme.host,
      modalTheme.center,
      modalTheme.panel,
      modalTheme.panelHeader,
      modalTheme.panelTitle,
      modalTheme.panelActions,
      modalTheme.panelBody,
      modalTheme.expandButton,
      modalTheme.closeButton,
      modalTheme.body,
      modalTheme.content,
    ]) {
      expectSlotRendered(document.body, slot);
    }
    withContent.unmount();

    const withLoading = renderModal({ uid: "modal-slots-loading" });
    await withLoading.mountBody();
    expectSlotRendered(document.body, modalTheme.loadingContainer);
  });
});
