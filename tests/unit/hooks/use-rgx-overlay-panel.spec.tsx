/**
 * @module tests/unit/hooks/use-rgx-overlay-panel.spec
 * @description Proves `openOverlayPanel` and the `useRgxOverlayPanel` hook: the Popover API
 * no-op, below/flip/clamp/constrain placement, auto CSS placement/align/gap, colour inheritance,
 * `onPlace`, reposition on resize and composed ancestor scrolls, panel scroll ignored, cleanup,
 * matchWidth, open toggling and server rendering without `window`.
 */
import React from "react";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { useRgxOverlayPanel } from "../../../src/lib/hooks/useRgxOverlayPanel";
import type {
  OverlayPanelAlign,
  OverlayPlacement,
} from "../../../src/lib/directives/overlay-panel/overlay-panel.helpers";

interface PanelHostProps {
  open: boolean;
  align?: OverlayPanelAlign;
  placement?: OverlayPlacement;
  matchWidth?: boolean;
  gap?: number;
  inheritColor?: boolean;
  constrain?: boolean;
  onPlace?: (side: "top" | "bottom", left: number, anchorRect: DOMRect) => void;
  panelStyle?: React.CSSProperties;
  rendered?: boolean;
}

function PanelHost({
  open,
  align,
  placement,
  matchWidth,
  gap,
  inheritColor,
  constrain,
  onPlace,
  panelStyle,
  rendered = true,
}: PanelHostProps): React.ReactElement {
  const trigger = React.useRef<HTMLButtonElement>(null);
  const panelRef = useRgxOverlayPanel({
    open,
    anchor: trigger,
    align,
    placement,
    matchWidth,
    gap,
    inheritColor,
    constrain,
    onPlace,
  });
  return (
    <div id="scroller">
      <button type="button" ref={trigger}>
        Trigger
      </button>
      {rendered ? (
        <div id="panel" data-testid="panel" ref={panelRef} style={panelStyle}>
          <span id="inner">Panel</span>
        </div>
      ) : null}
    </div>
  );
}

function ElementPanel({
  anchor,
  open,
}: {
  anchor: HTMLElement | null;
  open: boolean;
}): React.ReactElement {
  const panelRef = useRgxOverlayPanel({ open, anchor });
  return (
    <div id="panel" data-testid="panel" ref={panelRef}>
      Panel
    </div>
  );
}

const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
  }) as DOMRect;

const prototype = HTMLElement.prototype as unknown as Record<string, unknown>;
const size = { offsetWidth: 200, offsetHeight: 100, clientHeight: 100, scrollHeight: 100 };

describe("useRgxOverlayPanel / openOverlayPanel", () => {
  let anchorRect: DOMRect;
  let panelCssRect: DOMRect;
  let showPopover: jest.Mock;
  let hidePopover: jest.Mock;

  function installApi(): void {
    showPopover = jest.fn();
    hidePopover = jest.fn();
    prototype["showPopover"] = showPopover;
    prototype["hidePopover"] = hidePopover;
  }

  function panelOf(container: HTMLElement): HTMLElement {
    return container.querySelector("#panel") as HTMLElement;
  }

  beforeEach(() => {
    anchorRect = rect(100, 100, 120, 40);
    panelCssRect = rect(0, 0, 0, 0);
    Object.entries(size).forEach(([key, value]) =>
      Object.defineProperty(HTMLElement.prototype, key, {
        configurable: true,
        get: () => value,
      })
    );
    jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        return this.tagName === "BUTTON" ? anchorRect : panelCssRect;
      });
    jest.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
    jest.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Object.keys(size).forEach((key) => delete prototype[key]);
    delete prototype["showPopover"];
    delete prototype["hidePopover"];
    document.body.innerHTML = "";
  });

  it("does nothing without the Popover API", () => {
    const { container } = render(<PanelHost open />);
    const panel = panelOf(container);
    expect(panel.hasAttribute("popover")).toBe(false);
    expect(panel.getAttribute("style")).toBeNull();
  });

  it("shows the panel below the anchor at its left edge at least as wide", () => {
    installApi();
    const { container } = render(<PanelHost open />);
    const panel = panelOf(container);
    expect(showPopover).toHaveBeenCalled();
    expect(panel.getAttribute("popover")).toBe("manual");
    expect(panel.style.position).toBe("fixed");
    expect(panel.style.left).toBe("100px");
    expect(panel.style.top).toBe("144px");
    expect(panel.style.minWidth).toBe("120px");
    expect(panel.style.maxHeight).toBe("");
  });

  it("leaves the width alone when matchWidth is false", () => {
    installApi();
    const { container } = render(<PanelHost open matchWidth={false} />);
    expect(panelOf(container).style.minWidth).toBe("");
  });

  it("closes when open becomes false and reopens when it becomes true", () => {
    installApi();
    const { container, rerender } = render(<PanelHost open />);
    expect(panelOf(container).getAttribute("popover")).toBe("manual");
    rerender(<PanelHost open={false} />);
    expect(hidePopover).toHaveBeenCalled();
    expect(panelOf(container).hasAttribute("popover")).toBe(false);
    expect(panelOf(container).getAttribute("style")).toBeNull();
    rerender(<PanelHost open />);
    expect(panelOf(container).getAttribute("popover")).toBe("manual");
    expect(showPopover).toHaveBeenCalledTimes(2);
  });

  it("flips above when there is no room below and more room above", () => {
    installApi();
    anchorRect = rect(100, 700, 120, 40);
    const { container } = render(<PanelHost open />);
    expect(panelOf(container).style.top).toBe("596px");
  });

  it("clamps horizontally inside the viewport", () => {
    installApi();
    anchorRect = rect(950, 100, 40, 40);
    const { container } = render(<PanelHost open />);
    expect(panelOf(container).style.left).toBe("800px");
    anchorRect = rect(-30, 100, 40, 40);
    window.dispatchEvent(new Event("resize"));
    expect(panelOf(container).style.left).toBe("0px");
  });

  it("constrains the height and scrolls when neither side fits", () => {
    installApi();
    jest.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(200);
    anchorRect = rect(100, 40, 120, 40);
    const { container } = render(<PanelHost open />);
    expect(panelOf(container).style.maxHeight).toBe("");
    anchorRect = rect(100, 80, 120, 40);
    window.dispatchEvent(new Event("resize"));
    expect(panelOf(container).style.maxHeight).toBe("76px");
    expect(panelOf(container).style.overflowY).toBe("auto");
  });

  it("reads placement alignment and gap from the panel CSS when auto", () => {
    installApi();
    anchorRect = rect(500, 400, 120, 40);
    panelCssRect = rect(420, 292, 200, 100);
    const { container } = render(<PanelHost open align="auto" placement="auto" />);
    const panel = panelOf(container);
    expect(panel.style.left).toBe("420px");
    expect(panel.style.top).toBe("292px");
  });

  it("omits the inherited colour when inheritColor is false", () => {
    installApi();
    const { container, rerender } = render(<PanelHost open inheritColor={false} />);
    expect(panelOf(container).style.color).toBe("");
    rerender(<PanelHost open inheritColor />);
    expect(panelOf(container).style.color).toBe("inherit");
  });

  it("reports the used side left and anchor rect through onPlace", () => {
    installApi();
    const onPlace = jest.fn();
    render(<PanelHost open onPlace={onPlace} />);
    expect(onPlace).toHaveBeenCalled();
    const lastCall = onPlace.mock.calls[onPlace.mock.calls.length - 1];
    expect(lastCall[0]).toBe("bottom");
    expect(lastCall[1]).toBe(100);
    expect(lastCall[2]).toBe(anchorRect);
  });

  it("repositions on window resize and on scroll of composed ancestors", () => {
    installApi();
    const shadowHost = document.createElement("div");
    document.body.appendChild(shadowHost);
    const shadow = shadowHost.attachShadow({ mode: "open" });
    const scroller = document.createElement("div");
    shadow.appendChild(scroller);
    const anchor = document.createElement("button");
    scroller.appendChild(anchor);
    anchorRect = rect(100, 100, 120, 40);
    const { container } = render(<ElementPanel anchor={anchor} open />);
    expect(panelOf(container).style.top).toBe("144px");

    anchorRect = rect(100, 60, 120, 40);
    window.dispatchEvent(new Event("resize"));
    expect(panelOf(container).style.top).toBe("104px");

    anchorRect = rect(100, 80, 120, 40);
    scroller.dispatchEvent(new Event("scroll", { bubbles: true }));
    expect(panelOf(container).style.top).toBe("124px");
  });

  it("ignores scrolls inside the panel", () => {
    installApi();
    const { container } = render(<PanelHost open />);
    const panel = panelOf(container);
    anchorRect = rect(100, 60, 120, 40);
    panel.querySelector("#inner")!.dispatchEvent(new Event("scroll", { bubbles: true }));
    expect(panel.style.top).toBe("144px");
    container.querySelector("#scroller")!.dispatchEvent(new Event("scroll"));
    expect(panel.style.top).toBe("104px");
  });

  it("cleans up listeners observers and the popover style on close and unmount", () => {
    installApi();
    const remove = jest.spyOn(window, "removeEventListener");
    const disconnect = jest.spyOn(ResizeObserver.prototype, "disconnect");
    const { container, rerender, unmount } = render(
      <PanelHost open={false} panelStyle={{ color: "red" }} />
    );
    const panel = panelOf(container);
    const previousStyle = panel.getAttribute("style");
    expect(previousStyle).toContain("color: red");
    rerender(<PanelHost open panelStyle={{ color: "red" }} />);
    expect(panel.getAttribute("popover")).toBe("manual");
    expect(panel.getAttribute("style")).not.toBe(previousStyle);
    rerender(<PanelHost open={false} panelStyle={{ color: "red" }} />);
    expect(hidePopover).toHaveBeenCalled();
    expect(panel.hasAttribute("popover")).toBe(false);
    expect(panel.getAttribute("style")).toBe(previousStyle);
    expect(remove.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(["scroll", "resize"])
    );
    expect(disconnect).toHaveBeenCalled();

    rerender(<PanelHost open panelStyle={{ color: "red" }} />);
    expect(panel.getAttribute("popover")).toBe("manual");
    unmount();
    expect(hidePopover.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(panel.hasAttribute("popover")).toBe(false);
  });

  it("does nothing on the server without window", () => {
    const win = (globalThis as unknown as { window?: unknown }).window;
    const doc = (globalThis as unknown as { document?: unknown }).document;
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      const html = renderToStaticMarkup(<PanelHost open />);
      expect(html).toContain('data-testid="panel"');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
      (globalThis as unknown as { document?: unknown }).document = doc;
    }
  });

});
