/**
 * @module tests/unit/components/offcanvas.spec
 * @description Proves the `DecafOffcanvas` contract: pattern files, defaults, theme slots per
 * side and state, header/title/close variants, body content and renderer hops, lifecycle
 * outputs, scroll lock, focus move/restore/containment, Escape, outside-click rules and the
 * Popover API fullscreen top layer.
 */
import React, { act } from "react";
import fs from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { model as modelDecorator, Model, required } from "@decaf-ts/decorator-validation";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafOffcanvas,
  type DecafOffcanvasHandle,
  type DecafOffcanvasProps,
} from "../../../src/lib/components/offcanvas/DecafOffcanvas";
import {
  offcanvasTheme,
  type OffcanvasSide,
  type OffcanvasState,
} from "../../../src/lib/components/offcanvas/theme";
import * as modelResolution from "../../../src/lib/engine/model-resolution";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import type { KeyValue } from "../../../src/lib/engine/types";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

const modelProbe = jest.fn();
const tagProbe = jest.fn();

function OffcanvasModelProbe(props: Record<string, unknown>): React.ReactElement {
  modelProbe(props);
  return <div id="model-probe">Model content</div>;
}

function OffcanvasTagProbe(props: Record<string, unknown>): React.ReactElement {
  tagProbe(props);
  return <div id="tag-probe">Tag content</div>;
}

@modelDecorator()
class OffcanvasProbeModel extends Model {
  @required()
  name!: string;

  constructor(args?: Record<string, unknown>) {
    super(args as never);
  }
}

function AutofocusField(): React.ReactElement {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    ref.current?.setAttribute("autofocus", "");
  }, []);
  return <input ref={ref} id="autofocus-field" type="search" />;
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

function renderOffcanvas(
  props: DecafOffcanvasProps = {},
  services: { translate?: RgxTranslateService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const handleRef = React.createRef<DecafOffcanvasHandle>();
  const current: DecafOffcanvasProps = { ...props };
  const ui = (p: DecafOffcanvasProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafOffcanvas ref={handleRef} {...p} />
    </RgxServicesProvider>
  );
  const result = render(ui(current));
  const rerender = (next: DecafOffcanvasProps = {}) => {
    Object.assign(current, next);
    result.rerender(ui(current));
  };
  return { ...result, rerender, handleRef, translate };
}

describe("DecafOffcanvas", () => {
  const popoverCalls: string[] = [];
  const originalShowPopover = HTMLElement.prototype.showPopover;
  const originalHidePopover = HTMLElement.prototype.hidePopover;

  function installPopoverStub(): void {
    Object.defineProperty(HTMLElement.prototype, "showPopover", {
      configurable: true,
      writable: true,
      value: function (this: HTMLElement): void {
        popoverCalls.push(`show:${this.getAttribute("popover") ?? ""}`);
      },
    });
    Object.defineProperty(HTMLElement.prototype, "hidePopover", {
      configurable: true,
      writable: true,
      value: function (this: HTMLElement): void {
        popoverCalls.push("hide");
      },
    });
  }

  function restorePopoverStub(): void {
    if (originalShowPopover === undefined) {
      delete (HTMLElement.prototype as { showPopover?: unknown })
        .showPopover;
    } else {
      HTMLElement.prototype.showPopover = originalShowPopover;
    }
    if (originalHidePopover === undefined) {
      delete (HTMLElement.prototype as { hidePopover?: unknown }).hidePopover;
    } else {
      HTMLElement.prototype.hidePopover = originalHidePopover;
    }
  }

  function dispatchTransitionEnd(element: Element): void {
    const event = new Event("transitionend", { bubbles: true });
    Object.defineProperty(event, "propertyName", { value: "transform" });
    element.dispatchEvent(event);
  }

  function outsideSequence(target: HTMLElement, withClick = true): void {
    target.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    target.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    if (withClick) {
      target.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true })
      );
    }
  }

  beforeAll(() => {
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-offcanvas-spec-model",
      OffcanvasModelProbe,
      { kind: "display" }
    );
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-offcanvas-spec-tag",
      OffcanvasTagProbe,
      { kind: "display" }
    );
  });

  beforeEach(() => {
    installPopoverStub();
    modelProbe.mockReset();
    tagProbe.mockReset();
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.offcanvas.close": "Close",
        "component.offcanvas.label": "Panel",
        "component.offcanvas.empty": "No content yet",
        "component.offcanvas.test.title": "Translated Filters",
        "component.offcanvas.test.heading": "Filters",
      },
      pt: {
        "component.offcanvas.close": "Fechar",
        "component.offcanvas.label": "Painel",
        "component.offcanvas.empty": "Ainda sem conteúdo",
        "component.offcanvas.test.title": "Filtros traduzidos",
      },
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
    cleanup();
    document.body.style.overflow = "";
    popoverCalls.length = 0;
    restorePopoverStub();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships the ported offcanvas stylesheet without a host selector or palette", () => {
    const source = fs.readFileSync(
      path.join(ROOT, "src/lib/components/offcanvas/offcanvas.css"),
      "utf8"
    );
    expect(source).toContain(".dcf-offcanvas-panel");
    expect(source).toContain("max-width: 100vw");
    expect(source).not.toContain(":host");
    expect(source).not.toContain(":root");
    expect(source).not.toMatch(/--color-[\w-]+\s*:/);
  });

  it("has the documented defaults and renders an inert closed panel", () => {
    const { container, handleRef } = renderOffcanvas({
      uid: "offcanvas-defaults",
    });
    const root = container.querySelector(".dcf-offcanvas") as HTMLElement;
    const panel = container.querySelector(".dcf-offcanvas-panel") as HTMLElement;
    expect(root).toBeTruthy();
    expectSlotRendered(container, offcanvasTheme.rootPosition.right);
    expectSlotRendered(container, offcanvasTheme.panelTransform.right.closed);
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(panel.hasAttribute("inert")).toBe(true);
    expect(panel.getAttribute("aria-hidden")).toBe("true");
    expect(panel.getAttribute("aria-modal")).toBeNull();
    expect(panel.style.width).toBe("290px");
    expect(root.style.width).toBe("");
    expect(container.querySelector(".dcf-offcanvas-mask")).toBeNull();
    expect(container.querySelector(".dcf-offcanvas-close")).toBeTruthy();
    expect(root.getAttribute("popover")).toBeNull();
    expect(typeof handleRef.current?.open).toBe("function");
    expect(typeof handleRef.current?.close).toBe("function");
    expect(typeof handleRef.current?.toggle).toBe("function");
  });

  it("applies maxHeight and offsetTop to the panel and ignores them in fullscreen", () => {
    const panelStyle = (container: HTMLElement): HTMLElement =>
      container.querySelector(".dcf-offcanvas-panel") as HTMLElement;
    const plain = renderOffcanvas({ uid: "offcanvas-size-plain" });
    expect(panelStyle(plain.container).style.marginTop).toBe("");
    expect(panelStyle(plain.container).style.maxHeight).toBe("");

    const maxOnly = renderOffcanvas({
      uid: "offcanvas-size-max",
      isOpen: true,
      maxHeight: "70vh",
    });
    expect(panelStyle(maxOnly.container).style.maxHeight).toBe("70vh");
    expect(panelStyle(maxOnly.container).style.marginTop).toBe("");

    const offsetOnly = renderOffcanvas({
      uid: "offcanvas-size-offset",
      isOpen: true,
      offsetTop: "2rem",
    });
    expect(panelStyle(offsetOnly.container).style.marginTop).toBe("2rem");
    expect(panelStyle(offsetOnly.container).style.maxHeight).toBe(
      "calc(100% - 2rem)"
    );

    const both = renderOffcanvas({
      uid: "offcanvas-size-both",
      isOpen: true,
      maxHeight: "70vh",
      offsetTop: "2rem",
    });
    expect(panelStyle(both.container).style.marginTop).toBe("2rem");
    expect(panelStyle(both.container).style.maxHeight).toBe(
      "min(70vh, calc(100% - 2rem))"
    );

    const empty = renderOffcanvas({
      uid: "offcanvas-size-empty",
      isOpen: true,
      maxHeight: "",
      offsetTop: "",
    });
    expect(panelStyle(empty.container).style.marginTop).toBe("");
    expect(panelStyle(empty.container).style.maxHeight).toBe("");

    const full = renderOffcanvas({
      uid: "offcanvas-size-full",
      isOpen: true,
      fullscreen: true,
      maxHeight: "70vh",
      offsetTop: "2rem",
    });
    expect(panelStyle(full.container).style.marginTop).toBe("");
    expect(panelStyle(full.container).style.maxHeight).toBe("");
    expect(panelStyle(plain.container).classList.contains("invisible")).toBe(
      true
    );
    expect(
      panelStyle(plain.container).classList.contains(
        "transition-[translate,transform,visibility]"
      )
    ).toBe(true);
  });

  it("renders no Ionic elements and renders on the server without window", () => {
    const { container } = renderOffcanvas({
      uid: "offcanvas-no-ionic",
      isOpen: true,
      title: "Filters",
      overlay: true,
    });
    expect(container.querySelector("ion-modal, ion-menu, ion-popover")).toBeNull();
    const html = renderToStaticMarkup(
      <DecafOffcanvas uid="offcanvas-ssr" title="SSR" mode="slide" />
    );
    expect(html).toContain('class="dcf-offcanvas');
    expect(html).toContain("dcf-offcanvas-panel");
    expect(html).not.toContain("<ion-");
  });

  it("keeps the panel in flow in push mode and renders no mask", async () => {
    const { container, handleRef, rerender } = renderOffcanvas({
      uid: "offcanvas-push",
      mode: "push",
      overlay: true,
      isOpen: true,
    });
    expect(container.querySelector(".dcf-offcanvas-mask")).toBeNull();
    for (const side of ["left", "right"] as OffcanvasSide[]) {
      rerender({ side });
      expectSlotRendered(container, offcanvasTheme.rootPush[side]);
      expectSlotRendered(container, offcanvasTheme.panelPush);
      expect(
        (container.querySelector(".dcf-offcanvas") as HTMLElement).style.width
      ).toBe("290px");
      await act(async () => handleRef.current?.close());
      expect(
        (container.querySelector(".dcf-offcanvas") as HTMLElement).style.width
      ).toBe("0px");
      await act(async () => handleRef.current?.open());
    }
  });

  it("renders every theme slot for each side and open state", async () => {
    const { container, handleRef, rerender } = renderOffcanvas({
      uid: "offcanvas-slots",
      title: "component.offcanvas.test.heading",
      overlay: true,
      fullscreen: true,
      closeButton: "icon",
      footer: <button type="button">Apply</button>,
    });
    expectSlotRendered(container, offcanvasTheme.root);
    expectSlotRendered(container, offcanvasTheme.header);
    expectSlotRendered(container, offcanvasTheme.headerContent);
    expectSlotRendered(container, offcanvasTheme.title);
    expectSlotRendered(container, offcanvasTheme.actions);
    expectSlotRendered(container, offcanvasTheme.closeButton);
    expectSlotRendered(container, offcanvasTheme.body);
    expectSlotRendered(container, offcanvasTheme.footer);
    expectSlotRendered(container, offcanvasTheme.empty);

    const sides: OffcanvasSide[] = ["left", "right"];
    const states: Array<[OffcanvasState, boolean]> = [
      ["closed", false],
      ["open", true],
    ];
    for (const side of sides) {
      rerender({ side });
      expectSlotRendered(container, offcanvasTheme.rootPosition[side]);
      expectSlotRendered(container, offcanvasTheme.rootFullscreen[side]);
      expectSlotRendered(container, offcanvasTheme.panelPosition[side]);
      for (const [state, open] of states) {
        await act(async () => {
          if (open) handleRef.current?.open();
          else handleRef.current?.close();
        });
        expectSlotRendered(container, offcanvasTheme.rootState[state]);
        expectSlotRendered(container, offcanvasTheme.panelTransform[side][state]);
        expectSlotRendered(container, offcanvasTheme.panelState[state]);
        expectSlotRendered(container, offcanvasTheme.mask);
        expectSlotRendered(container, offcanvasTheme.maskState[state]);
      }
    }
  });

  it("paints the panel shadow only while open", async () => {
    const { container, handleRef } = renderOffcanvas({
      uid: "offcanvas-shadow",
    });
    const panel = container.querySelector(".dcf-offcanvas-panel") as HTMLElement;
    expect(panel.classList.contains("shadow-xl")).toBe(false);
    expect(panel.classList.contains("shadow-none")).toBe(true);
    await act(async () => handleRef.current?.open());
    expect(panel.classList.contains("shadow-xl")).toBe(true);
    expect(panel.classList.contains("shadow-none")).toBe(false);
    await act(async () => handleRef.current?.close());
    expect(panel.classList.contains("shadow-xl")).toBe(false);
  });

  it("renders the mask and its states only with the overlay", async () => {
    const { container, handleRef, rerender } = renderOffcanvas({
      uid: "offcanvas-mask",
    });
    expect(container.querySelector(".dcf-offcanvas-mask")).toBeNull();
    rerender({ overlay: true });
    expectSlotRendered(container, offcanvasTheme.mask);
    expectSlotRendered(container, offcanvasTheme.maskState.closed);
    await act(async () => handleRef.current?.open());
    expectSlotRendered(container, offcanvasTheme.maskState.open);
    expect(
      (container.querySelector(".dcf-offcanvas-panel") as HTMLElement).getAttribute(
        "aria-modal"
      )
    ).toBe("true");
  });

  it("renders the title as translated text with the close action and empty message", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, translate: service } = renderOffcanvas(
      {
        uid: "offcanvas-title",
        title: "component.offcanvas.test.title",
        isOpen: true,
      },
      { translate }
    );
    const heading = container.querySelector(
      'h2[id="offcanvas-title-title"]'
    ) as HTMLElement;
    expect(heading.textContent).toBe("Translated Filters");
    const panel = container.querySelector(".dcf-offcanvas-panel") as HTMLElement;
    expect(panel.getAttribute("aria-labelledby")).toBe("offcanvas-title-title");
    expect(panel.hasAttribute("aria-label")).toBe(false);
    const close = container.querySelector(
      ".dcf-offcanvas-close"
    ) as HTMLButtonElement;
    expect(close.getAttribute("aria-label")).toBe("Close");
    const empty = container.querySelector(".dcf-offcanvas-empty") as HTMLElement;
    expect(empty.textContent).toBe("No content yet");

    act(() => {
      service.use("pt");
    });
    expect(heading.textContent).toBe("Filtros traduzidos");
    expect(close.getAttribute("aria-label")).toBe("Fechar");
    expect(empty.textContent).toBe("Ainda sem conteúdo");

    fireEvent.click(close);
    expect(panel.hasAttribute("inert")).toBe(true);
  });

  it("renders the title as text never as HTML", () => {
    const { container } = renderOffcanvas({
      uid: "offcanvas-hostile",
      title: "<b>Bold</b> & Title <img src=x>",
      translatable: false,
    });
    const heading = container.querySelector(
      'h2[id="offcanvas-hostile-title"]'
    ) as HTMLElement;
    expect(heading).toBeTruthy();
    expect(heading.textContent).toBe("<b>Bold</b> & Title <img src=x>");
    expect(heading.querySelector("*")).toBeNull();
  });

  it("renders the icon button and none close variants and override props", () => {
    const { container, rerender } = renderOffcanvas({
      uid: "offcanvas-close",
      title: "component.offcanvas.test.heading",
      isOpen: true,
    });
    let button = container.querySelector(
      ".dcf-offcanvas-close"
    ) as HTMLButtonElement;
    expect(button.getAttribute("aria-label")).toBe("Close");
    expect(button.querySelector("svg")).toBeTruthy();
    expect(button.textContent?.trim()).toBe("");

    rerender({ closeButton: "button" });
    button = container.querySelector(
      ".dcf-offcanvas-close"
    ) as HTMLButtonElement;
    expect(button.querySelector("svg")).toBeNull();
    expect(button.textContent?.trim()).toBe("Close");
    expect(button.hasAttribute("aria-label")).toBe(false);

    rerender({ closeButton: "none" });
    expect(container.querySelector(".dcf-offcanvas-close")).toBeNull();

    rerender({
      closeButton: "icon",
      closeButtonProps: {
        fill: "solid",
        color: "primary",
        size: "default",
        icon: "ti-plus",
        text: "Fechar",
        ariaLabel: "Custom close",
        className: "hook-class",
      },
    });
    button = container.querySelector(
      ".dcf-offcanvas-close"
    ) as HTMLButtonElement;
    expect(button.getAttribute("aria-label")).toBe("Custom close");
    expect(button.textContent?.trim()).toBe("Fechar");
    expect(button.classList.contains("hook-class")).toBe(true);
    expect(button.querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-plus"
    );
  });

  it("hides the whole header when none is set with no title and no header prop", () => {
    const { container, rerender } = renderOffcanvas({
      uid: "offcanvas-no-header",
      closeButton: "none",
    });
    const header = container.querySelector(
      ".dcf-offcanvas-header"
    ) as HTMLElement;
    expect(header.hasAttribute("hidden")).toBe(true);
    expect(container.querySelector('[id$="-title"]')).toBeNull();

    rerender({ title: "No close" });
    expect(container.querySelector('[id$="-title"]')).toBeTruthy();
    expect(header.hasAttribute("hidden")).toBe(false);
  });

  it("renders content by children and by renderer model or tag", async () => {
    const { container, rerender } = renderOffcanvas({
      uid: "offcanvas-content",
      title: "Content",
      header: <span id="header-slot">Header slot</span>,
      footer: <button id="apply" type="button">Apply</button>,
    });
    expect(container.querySelector("#header-slot")).toBeTruthy();
    expect(container.querySelector("#apply")).toBeTruthy();
    expect(
      (container.querySelector(".dcf-offcanvas-footer") as HTMLElement).hasAttribute(
        "hidden"
      )
    ).toBe(false);

    rerender({
      children: <p id="projected-body">Projected body</p>,
    });
    expect(container.querySelector("#projected-body")).toBeTruthy();
    expect(container.querySelector(".dcf-offcanvas-empty")).toBeNull();

    rerender({
      children: undefined,
      tag: "ngx-decaf-offcanvas-spec-tag",
      globals: { operation: "read" },
    });
    await waitFor(() => expect(container.querySelector("#tag-probe")).toBeTruthy());
    expect(tagProbe).toHaveBeenCalledTimes(1);
    const received = tagProbe.mock.calls[0][0] as KeyValue;
    expect(received["operation"]).toBe("read");

    const resolveSpy = jest
      .spyOn(modelResolution, "resolveModelComponent")
      .mockReturnValue("ngx-decaf-offcanvas-spec-model");
    rerender({
      model: new OffcanvasProbeModel({ name: "offcanvas-model" }),
      tag: "ngx-decaf-offcanvas-spec-tag",
      globals: { operation: "update" },
    });
    await waitFor(() => expect(container.querySelector("#model-probe")).toBeTruthy());
    expect(resolveSpy).toHaveBeenCalledTimes(1);
    expect(container.querySelector("#tag-probe")).toBeNull();
    const modelProps = modelProbe.mock.calls[0][0] as KeyValue;
    expect(modelProps["operation"]).toBe("update");

    resolveSpy.mockReturnValue(undefined);
    rerender({
      model: new OffcanvasProbeModel({ name: "offcanvas-unresolved" }),
    });
    await act(async () => undefined);
    expect(container.querySelector("#model-probe")).toBeNull();
    expect(container.querySelector("#tag-probe")).toBeNull();
  });

  it("opens closes and toggles through the handle and emits the lifecycle outputs in order", async () => {
    const events: string[] = [];
    const { container, handleRef } = renderOffcanvas({
      uid: "offcanvas-lifecycle",
      onWillOpen: () => events.push("will-open"),
      onOpen: () => events.push("open"),
      onWillClose: () => events.push("will-close"),
      onClose: () => events.push("close"),
      onIsOpenChange: (open) => events.push(open ? "is-open:true" : "is-open:false"),
    });
    expect(events).toEqual([]);
    await act(async () => handleRef.current?.open());
    expect(events).toEqual(["will-open", "is-open:true", "open"]);
    await act(async () => handleRef.current?.close());
    expect(events).toEqual([
      "will-open",
      "is-open:true",
      "open",
      "will-close",
      "is-open:false",
      "close",
    ]);
    expect(
      (container.querySelector(".dcf-offcanvas-panel") as HTMLElement).hasAttribute(
        "inert"
      )
    ).toBe(true);

    await act(async () => handleRef.current?.toggle());
    expect(events[events.length - 1]).toBe("open");
    await act(async () => handleRef.current?.toggle());
    expect(events[events.length - 1]).toBe("close");
  });

  it("locks page scroll while the overlay is open and restores it on close", async () => {
    document.body.style.overflow = "scroll";
    const { handleRef, rerender } = renderOffcanvas({
      uid: "offcanvas-scroll",
      overlay: true,
    });
    await act(async () => handleRef.current?.open());
    expect(document.body.style.overflow).toBe("hidden");
    await act(async () => handleRef.current?.close());
    expect(document.body.style.overflow).toBe("scroll");

    document.body.style.overflow = "auto";
    rerender({ overlay: false });
    await act(async () => handleRef.current?.open());
    expect(document.body.style.overflow).toBe("auto");
  });

  it("moves focus into the panel on open and restores it on close", async () => {
    const opener = document.createElement("button");
    opener.id = "opener";
    document.body.appendChild(opener);
    opener.focus();
    const { handleRef } = renderOffcanvas({
      uid: "offcanvas-focus",
      children: <AutofocusField />,
    });
    await act(async () => handleRef.current?.open());
    await waitFor(() =>
      expect(document.activeElement?.id).toBe("autofocus-field")
    );
    await act(async () => handleRef.current?.close());
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it("leaves focus outside when the user closed the panel from an outside control", async () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const { handleRef } = renderOffcanvas({
      uid: "offcanvas-focus-outside",
      children: <AutofocusField />,
    });
    await act(async () => handleRef.current?.open());
    await waitFor(() =>
      expect(document.activeElement?.id).toBe("autofocus-field")
    );
    const outsideInput = document.createElement("input");
    document.body.appendChild(outsideInput);
    outsideInput.focus();
    await act(async () => handleRef.current?.close());
    expect(document.activeElement).toBe(outsideInput);
    outsideInput.remove();
    opener.remove();
  });

  it("closes on Escape unless escClose is false and honours defaultPrevented", async () => {
    const { container, handleRef, rerender } = renderOffcanvas({
      uid: "offcanvas-escape",
      title: "Escape",
    });
    await act(async () => handleRef.current?.open());
    const panel = container.querySelector(
      ".dcf-offcanvas-panel"
    ) as HTMLElement;
    const veto = (event: Event): void => event.preventDefault();
    panel.addEventListener("keydown", veto);
    panel.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      })
    );
    expect(panel.hasAttribute("inert")).toBe(false);

    panel.removeEventListener("keydown", veto);
    await act(async () => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    });
    await waitFor(() => expect(panel.hasAttribute("inert")).toBe(true));

    await act(async () => handleRef.current?.open());
    rerender({ escClose: false });
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    expect(panel.hasAttribute("inert")).toBe(false);
  });

  it("wraps the overlay Tab focus from the last focusable element to the first and back", async () => {
    const { handleRef } = renderOffcanvas({
      uid: "offcanvas-tab",
      overlay: true,
      closeButton: "none",
      children: (
        <>
          <button id="first-field" type="button">
            First
          </button>
          <button id="last-field" type="button">
            Last
          </button>
        </>
      ),
    });
    await act(async () => handleRef.current?.open());
    const first = document.getElementById("first-field") as HTMLButtonElement;
    const last = document.getElementById("last-field") as HTMLButtonElement;
    await waitFor(() => expect(document.activeElement).toBe(first));

    last.focus();
    const forward = document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        bubbles: true,
        cancelable: true,
      })
    );
    expect(forward).toBe(false);
    expect(document.activeElement).toBe(first);

    first.focus();
    const backward = document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      })
    );
    expect(backward).toBe(false);
    expect(document.activeElement).toBe(last);
  });

  it("keeps focus on the overlay panel when it has no focusable element", async () => {
    const { container, handleRef } = renderOffcanvas({
      uid: "offcanvas-tab-empty",
      overlay: true,
      closeButton: "none",
      children: <p>Only text</p>,
    });
    await act(async () => handleRef.current?.open());
    const panel = container.querySelector(
      ".dcf-offcanvas-panel"
    ) as HTMLElement;
    panel.focus();
    expect(document.activeElement).toBe(panel);
    const dispatched = document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        bubbles: true,
        cancelable: true,
      })
    );
    expect(dispatched).toBe(false);
    expect(document.activeElement).toBe(panel);
  });

  it("pulls focus back into the overlay panel when focus lands outside", async () => {
    const { handleRef } = renderOffcanvas({
      uid: "offcanvas-contain",
      overlay: true,
      closeButton: "none",
      children: (
        <button id="first-field" type="button">
          First
        </button>
      ),
    });
    await act(async () => handleRef.current?.open());
    const first = document.getElementById("first-field") as HTMLButtonElement;
    await waitFor(() => expect(document.activeElement).toBe(first));
    const outsideInput = document.createElement("input");
    document.body.appendChild(outsideInput);
    outsideInput.focus();
    outsideInput.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(document.activeElement).toBe(first);
    outsideInput.remove();
  });

  it("does not contain focus without the overlay", async () => {
    const { handleRef } = renderOffcanvas({
      uid: "offcanvas-no-contain",
      children: (
        <button id="first-field" type="button">
          First
        </button>
      ),
    });
    await act(async () => handleRef.current?.open());
    const outsideButton = document.createElement("button");
    document.body.appendChild(outsideButton);
    outsideButton.focus();
    const dispatched = document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        bubbles: true,
        cancelable: true,
      })
    );
    expect(dispatched).toBe(true);
    expect(document.activeElement).toBe(outsideButton);
    outsideButton.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(document.activeElement).toBe(outsideButton);
    outsideButton.remove();
  });

  it("closes on an outside click but not on a drag or a lone pointerup", async () => {
    const { container, handleRef } = renderOffcanvas({
      uid: "offcanvas-outside",
    });
    await act(async () => handleRef.current?.open());
    const panel = container.querySelector(
      ".dcf-offcanvas-panel"
    ) as HTMLElement;
    const outside = document.createElement("div");
    document.body.appendChild(outside);
    const containerEl = document.createElement("div");
    const dragStart = document.createElement("div");
    const dragEnd = document.createElement("div");
    containerEl.append(dragStart, dragEnd);
    document.body.appendChild(containerEl);

    outsideSequence(outside, false);
    expect(panel.hasAttribute("inert")).toBe(false);

    dragStart.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    dragEnd.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    containerEl.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true })
    );
    expect(panel.hasAttribute("inert")).toBe(false);

    outsideSequence(outside, true);
    await waitFor(() => expect(panel.hasAttribute("inert")).toBe(true));

    outside.remove();
    containerEl.remove();
  });

  it("does not close when the confirming click is default-prevented", async () => {
    const { container, handleRef } = renderOffcanvas({
      uid: "offcanvas-prevented",
    });
    await act(async () => handleRef.current?.open());
    const panel = container.querySelector(
      ".dcf-offcanvas-panel"
    ) as HTMLElement;
    const outside = document.createElement("div");
    document.body.appendChild(outside);
    const veto = (event: Event): void => event.preventDefault();
    outside.addEventListener("click", veto);
    outsideSequence(outside, true);
    expect(panel.hasAttribute("inert")).toBe(false);
    outside.removeEventListener("click", veto);
    outside.remove();
  });

  it("does not close on outside clicks when bgClose is false", async () => {
    const { container, handleRef } = renderOffcanvas({
      uid: "offcanvas-bgclose",
      bgClose: false,
    });
    await act(async () => handleRef.current?.open());
    const panel = container.querySelector(
      ".dcf-offcanvas-panel"
    ) as HTMLElement;
    const outside = document.createElement("div");
    document.body.appendChild(outside);
    outsideSequence(outside, true);
    expect(panel.hasAttribute("inert")).toBe(false);
    outside.remove();
  });

  it("lets the clicked toggle control close the panel instead of being flipped back open", async () => {
    function ToggleHost(): React.ReactElement {
      const [open, setOpen] = React.useState(true);
      return (
        <RgxServicesProvider>
          <button id="toggle" type="button" onClick={() => setOpen(!open)}>
            Toggle
          </button>
          <DecafOffcanvas
            uid="offcanvas-toggle"
            title="Toggle"
            isOpen={open}
            onIsOpenChange={setOpen}
          >
            <p>Body</p>
          </DecafOffcanvas>
        </RgxServicesProvider>
      );
    }
    const { container } = render(<ToggleHost />);
    const toggle = document.getElementById("toggle") as HTMLButtonElement;
    const panel = container.querySelector(
      ".dcf-offcanvas-panel"
    ) as HTMLElement;
    expect(panel.hasAttribute("inert")).toBe(false);
    outsideSequence(toggle, true);
    await waitFor(() => expect(panel.hasAttribute("inert")).toBe(true));
    outsideSequence(toggle, true);
    await waitFor(() => expect(panel.hasAttribute("inert")).toBe(false));
  });

  it("never closes on an outside click in push mode but Escape still closes", async () => {
    const { container, handleRef } = renderOffcanvas({
      uid: "offcanvas-push-outside",
      mode: "push",
    });
    await act(async () => handleRef.current?.open());
    const panel = container.querySelector(
      ".dcf-offcanvas-panel"
    ) as HTMLElement;
    const outside = document.createElement("div");
    document.body.appendChild(outside);
    outsideSequence(outside, true);
    expect(panel.hasAttribute("inert")).toBe(false);
    await act(async () => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    });
    await waitFor(() => expect(panel.hasAttribute("inert")).toBe(true));
    outside.remove();
  });

  it("releases the document listeners and the scroll lock on destroy", async () => {
    document.body.style.overflow = "scroll";
    const removeSpy = jest.spyOn(document, "removeEventListener");
    const { unmount } = renderOffcanvas({
      uid: "offcanvas-destroy",
      overlay: true,
      isOpen: true,
    });
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("scroll");
    expect(removeSpy).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("pointerdown", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("click", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("focusin", expect.any(Function));
  });

  describe("fullscreen (top layer through the Popover API)", () => {
    const rootEl = (container: HTMLElement): HTMLElement =>
      container.querySelector(".dcf-offcanvas") as HTMLElement;

    it("never touches the popover layer by default and keeps the closed panel out of it", () => {
      const { container, rerender } = renderOffcanvas({
        uid: "offcanvas-popover-default",
        isOpen: true,
      });
      expect(rootEl(container).getAttribute("popover")).toBeNull();
      expect(popoverCalls).toEqual([]);

      rerender({
        uid: "offcanvas-popover-closed",
        isOpen: false,
        fullscreen: true,
      });
      expect(rootEl(container).getAttribute("popover")).toBeNull();
      expect(popoverCalls).toEqual([]);
    });

    it("escapes into the top layer while open when fullscreen is on", () => {
      const { container } = renderOffcanvas({
        uid: "offcanvas-popover-show",
        fullscreen: true,
        isOpen: true,
      });
      expect(rootEl(container).getAttribute("popover")).toBe("manual");
      expect(popoverCalls).toEqual(["show:manual"]);
    });

    it("applies the UA-neutralizing fullscreen root classes", () => {
      const { container, rerender } = renderOffcanvas({
        uid: "offcanvas-popover-classes",
        fullscreen: true,
      });
      expectSlotRendered(container, offcanvasTheme.rootFullscreen.right);
      rerender({ side: "left" });
      expectSlotRendered(container, offcanvasTheme.rootFullscreen.left);
    });

    it("returns to the page only after the slide-out transition ends", async () => {
      const { container, handleRef } = renderOffcanvas({
        uid: "offcanvas-popover-exit",
        fullscreen: true,
      });
      await act(async () => handleRef.current?.open());
      await act(async () => handleRef.current?.close());
      expect(rootEl(container).getAttribute("popover")).toBe("manual");
      expect(popoverCalls).toEqual(["show:manual"]);
      const panel = container.querySelector(
        ".dcf-offcanvas-panel"
      ) as HTMLElement;
      dispatchTransitionEnd(panel);
      expect(rootEl(container).getAttribute("popover")).toBeNull();
      expect(popoverCalls).toEqual(["show:manual", "hide"]);
    });

    it("falls back to the hide timer when no transitionend fires", async () => {
      const { container, handleRef } = renderOffcanvas({
        uid: "offcanvas-popover-timer",
        fullscreen: true,
      });
      await act(async () => handleRef.current?.open());
      await act(async () => handleRef.current?.close());
      expect(rootEl(container).getAttribute("popover")).toBe("manual");
      await waitFor(
        () => expect(rootEl(container).getAttribute("popover")).toBeNull(),
        { timeout: 1500 }
      );
      expect(popoverCalls).toEqual(["show:manual", "hide"]);
    });

    it("re-shows after a close that is still sliding out", async () => {
      const { container, handleRef } = renderOffcanvas({
        uid: "offcanvas-popover-reshow",
        fullscreen: true,
      });
      await act(async () => handleRef.current?.open());
      await act(async () => handleRef.current?.close());
      await act(async () => handleRef.current?.open());
      expect(rootEl(container).getAttribute("popover")).toBe("manual");
      expect(popoverCalls).toEqual(["show:manual", "show:manual"]);
      const panel = container.querySelector(
        ".dcf-offcanvas-panel"
      ) as HTMLElement;
      dispatchTransitionEnd(panel);
      expect(rootEl(container).getAttribute("popover")).toBe("manual");
      expect(popoverCalls).toEqual(["show:manual", "show:manual"]);
    });

    it("toggles the top layer while the panel stays open", async () => {
      const { container, handleRef, rerender } = renderOffcanvas({
        uid: "offcanvas-popover-toggle",
      });
      await act(async () => handleRef.current?.open());
      expect(rootEl(container).getAttribute("popover")).toBeNull();
      rerender({ fullscreen: true });
      expect(rootEl(container).getAttribute("popover")).toBe("manual");
      expect(popoverCalls).toEqual(["show:manual"]);
      rerender({ fullscreen: false });
      expect(rootEl(container).getAttribute("popover")).toBeNull();
      expect(
        (container.querySelector(".dcf-offcanvas-panel") as HTMLElement).hasAttribute(
          "inert"
        )
      ).toBe(false);
      expect(popoverCalls).toEqual(["show:manual", "hide"]);
    });

    it("has no effect in push mode the panel never leaves the flow", () => {
      const { container } = renderOffcanvas({
        uid: "offcanvas-popover-push",
        mode: "push",
        fullscreen: true,
        isOpen: true,
      });
      expect(rootEl(container).getAttribute("popover")).toBeNull();
      expect(popoverCalls).toEqual([]);
    });

    it("cancels the deferred exit on destroy no stray hide lands later", async () => {
      const { handleRef, unmount } = renderOffcanvas({
        uid: "offcanvas-popover-destroy",
        fullscreen: true,
      });
      await act(async () => handleRef.current?.open());
      await act(async () => handleRef.current?.close());
      expect(popoverCalls).toEqual(["show:manual"]);
      unmount();
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(popoverCalls).toEqual(["show:manual"]);
    });
  });

  it("overrides every offcanvas theme slot through the theme prop", async () => {
    const slide = renderOffcanvas({
      uid: "offcanvas-theme-slide",
      title: "Theme",
      isOpen: true,
      overlay: true,
      fullscreen: true,
      footer: <button type="button">Apply</button>,
      children: <p>Body</p>,
    });
    await act(async () => undefined);
    expectThemeOverrideRendered({
      theme: offcanvasTheme,
      rerender: (override) => slide.rerender({ theme: override }),
      container: slide.container,
    });
    slide.unmount();

    const push = renderOffcanvas({
      uid: "offcanvas-theme-push",
      title: "Theme",
      isOpen: true,
      mode: "push",
      children: <p>Body</p>,
    });
    await act(async () => undefined);
    expectThemeOverrideRendered({
      theme: offcanvasTheme,
      rerender: (override) => push.rerender({ theme: override }),
      container: push.container,
    });
    push.unmount();
  });
});
