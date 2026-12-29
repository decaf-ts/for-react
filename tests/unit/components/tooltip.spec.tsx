/**
 * @module tests/unit/components/tooltip.spec
 * @description Proves the `DecafTooltip` contract: ported stylesheet, cloned child host, option
 * resolution and defaults, markup stripping, length gating, truncation, bubble theme classes
 * and unique ids, overlay positioning, reveal and dismissal rules, host naming and
 * `aria-describedby` semantics, `announce: false`, cleanup, every color and server rendering.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafTooltip,
  type DecafTooltipProps,
} from "../../../src/lib/directives/tooltip/DecafTooltip";
import {
  tooltipTheme,
  type ITooltipTheme,
} from "../../../src/lib/directives/tooltip/config";
import type { TooltipColor } from "../../../src/lib/shared/types";

const prototype = HTMLElement.prototype as unknown as Record<string, unknown>;
const TEXT = "Configured long tooltip exceeding thirty characters";

function renderTooltip(
  props: DecafTooltipProps = {},
  child?: React.ReactNode
) {
  const tree = (next: DecafTooltipProps, nextChild = child) => (
    <DecafTooltip {...next}>{nextChild}</DecafTooltip>
  );
  const result = render(tree(props, child));
  const rerender = (next: DecafTooltipProps, nextChild = child) =>
    result.rerender(tree(next, nextChild));
  return { ...result, rerender };
}

function reveal(host: HTMLElement): void {
  host.dispatchEvent(new MouseEvent("mouseenter"));
}

function leave(host: HTMLElement): void {
  host.dispatchEvent(new MouseEvent("mouseleave"));
}

function focusIn(host: HTMLElement): void {
  host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
}

function focusOut(host: HTMLElement): void {
  host.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
}

function expectTokens(element: Element, classes: string): void {
  for (const token of classes.split(" ").filter(Boolean)) {
    expect([token, element.classList.contains(token)]).toEqual([token, true]);
  }
}

describe("DecafTooltip", () => {
  let showPopover: jest.Mock;
  let hidePopover: jest.Mock;

  beforeEach(() => {
    showPopover = jest.fn();
    hidePopover = jest.fn();
    prototype["showPopover"] = showPopover;
    prototype["hidePopover"] = hidePopover;
  });

  afterEach(() => {
    delete prototype["showPopover"];
    delete prototype["hidePopover"];
    jest.restoreAllMocks();
  });

  it("ships the ported tooltip stylesheet without a palette declaration", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/lib/directives/tooltip/tooltip.css"),
      "utf8"
    );
    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toContain("$dcf-");
    for (const marker of [
      ".dcf-tooltip-parent",
      ".dcf-tooltip {",
      "@starting-style",
      ".dcf-tooltip:not([popover]).dcf-tooltip-top",
      ".dcf-tooltip:not([popover]).dcf-tooltip-bottom",
      ".dcf-tooltip::after",
      "var(--dcf-tooltip-arrow, 50%)",
      ".dcf-tooltip-top::after",
      ".dcf-tooltip-bottom::after",
    ]) {
      expect([marker, css.includes(marker)]).toEqual([marker, true]);
    }
  });

  it("prefers a cloned child element as the host and appends the bubble inside it", () => {
    const ref = React.createRef<HTMLElement>();
    const { container } = renderTooltip(
      { options: { text: TEXT, limit: 0 }, className: "host-extra", ref },
      <button type="button">Details</button>
    );
    expect(container.children).toHaveLength(1);
    const host = container.firstElementChild as HTMLElement;
    expect(host.tagName).toBe("BUTTON");
    expect(host.classList.contains("host-extra")).toBe(true);
    expect(ref.current).toBe(host);
    reveal(host);
    const bubble = host.querySelector(".dcf-tooltip") as HTMLElement;
    expect(bubble).toBeTruthy();
    expect(bubble.parentElement).toBe(host);
    expect(bubble.textContent).toBe(TEXT);
  });

  it("overrides every theme slot through the theme prop", () => {
    const { container, rerender } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>?</span>
    );
    const host = container.firstElementChild as HTMLElement;
    reveal(host);
    const rerenderTheme = (theme?: DecafTooltipProps["theme"]) => {
      rerender({ options: { text: TEXT, limit: 0 }, theme });
    };
    expectThemeOverrideRendered<ITooltipTheme>({
      theme: tooltipTheme,
      rerender: rerenderTheme,
      container,
    });
  });

  it("resolves string and object options with the for-angular defaults", () => {
    const stringRender = renderTooltip(
      { options: TEXT },
      <span tabIndex={0}>S</span>
    );
    const stringHost = stringRender.container.firstElementChild as HTMLElement;
    reveal(stringHost);
    const stringBubble = stringHost.querySelector(".dcf-tooltip") as HTMLElement;
    expect(stringBubble.classList.contains("dcf-tooltip-bottom")).toBe(true);
    expectTokens(stringBubble, tooltipTheme.color.dark);
    expect(stringHost.getAttribute("aria-describedby")).toBe(stringBubble.id);
    stringRender.unmount();

    const objectRender = renderTooltip(
      { options: { text: TEXT } },
      <span tabIndex={0}>O</span>
    );
    const objectHost = objectRender.container.firstElementChild as HTMLElement;
    reveal(objectHost);
    expect(
      objectHost.querySelector(".dcf-tooltip")?.classList.contains("dcf-tooltip-top")
    ).toBe(true);
    objectRender.unmount();

    const overRender = renderTooltip(
      { options: { text: TEXT, position: "over" } },
      <span tabIndex={0}>V</span>
    );
    const overHost = overRender.container.firstElementChild as HTMLElement;
    reveal(overHost);
    expect(
      overHost.querySelector(".dcf-tooltip")?.classList.contains("dcf-tooltip-top")
    ).toBe(true);
    overRender.unmount();

    for (const [text, bubbles] of [
      ["x".repeat(30), false],
      ["x".repeat(31), true],
    ] as const) {
      const limitRender = renderTooltip(
        { options: { text } },
        <span tabIndex={0}>L</span>
      );
      const host = limitRender.container.firstElementChild as HTMLElement;
      reveal(host);
      expect([text.length, !!host.querySelector(".dcf-tooltip")]).toEqual([
        text.length,
        bubbles,
      ]);
      limitRender.unmount();
    }

    const truncateDefault = renderTooltip(
      { options: { text: TEXT } },
      <span tabIndex={0}>Original content</span>
    );
    expect(truncateDefault.container.textContent).toBe("Original content");
    truncateDefault.unmount();
  });

  it("strips markup from the tooltip text", () => {
    const { container } = renderTooltip(
      {
        options: {
          text: "<b>Hello</b><img src=x onerror=alert(1)> this text is definitely long enough",
          limit: 0,
        },
      },
      <span tabIndex={0}>?</span>
    );
    const host = container.firstElementChild as HTMLElement;
    reveal(host);
    const bubble = host.querySelector(".dcf-tooltip") as HTMLElement;
    expect(bubble.textContent).toBe("Hello this text is definitely long enough");
    expect(bubble.children).toHaveLength(0);
    expect(host.querySelector("img")).toBeNull();
    expect(host.querySelector("[onerror]")).toBeNull();
    expect(bubble.textContent).not.toContain("<");
  });

  it("keeps short or empty tooltips inactive without touching the host", () => {
    for (const options of [
      { text: "short", limit: 30 },
      { text: "   " },
      { text: "<b></b>" },
    ]) {
      const { container, unmount } = renderTooltip(
        { options },
        <span tabIndex={0}>Short</span>
      );
      const host = container.firstElementChild as HTMLElement;
      reveal(host);
      expect(!!host.querySelector(".dcf-tooltip")).toBe(false);
      expect(host.classList.contains("dcf-tooltip-parent")).toBe(false);
      expect(host.hasAttribute("role")).toBe(false);
      expect(host.hasAttribute("aria-label")).toBe(false);
      expect(host.hasAttribute("aria-describedby")).toBe(false);
      unmount();
    }
  });

  it("renders a bubble only when the text exceeds the limit and limit zero always shows it", () => {
    for (const [options, shown, text] of [
      [{ text: "short", limit: 5 }, false, ""],
      [{ text: "short!", limit: 5 }, true, "short!"],
      [{ text: "Hi", limit: 0 }, true, "Hi"],
    ] as const) {
      const { container, unmount } = renderTooltip(
        { options },
        <span tabIndex={0}>Limit</span>
      );
      const host = container.firstElementChild as HTMLElement;
      reveal(host);
      const bubble = host.querySelector(".dcf-tooltip");
      expect([JSON.stringify(options), !!bubble]).toEqual([
        JSON.stringify(options),
        shown,
      ]);
      if (shown) expect(bubble?.textContent).toBe(text);
      unmount();
    }
  });

  it("truncates the host visible content when requested", () => {
    const childRender = renderTooltip(
      {
        options: {
          text: "Very long text requiring truncation in the host container element",
          truncate: true,
          limit: 15,
          trail: "...",
        },
      },
      <span tabIndex={0}>Long original content to be truncated</span>
    );
    expect(childRender.container.textContent).toBe("Very long text ...");
    const childHost = childRender.container.firstElementChild as HTMLElement;
    reveal(childHost);
    expect(
      childHost.querySelector(".dcf-tooltip")?.textContent
    ).toBe("Very long text requiring truncation in the host container element");
    childRender.unmount();

    const spanRender = renderTooltip({
      options: { text: "abcdefghij", truncate: true, limit: 4, trail: "…" },
    });
    expect(spanRender.container.textContent).toBe("abcd…");
  });

  it("renders the bubble inside the host with its theme color and unique id", () => {
    const first = renderTooltip(
      { options: { text: TEXT, limit: 0, color: "info" } },
      <span tabIndex={0}>One</span>
    );
    const second = renderTooltip(
      { options: { text: TEXT, limit: 0, color: "success" } },
      <span tabIndex={0}>Two</span>
    );
    const firstHost = first.container.firstElementChild as HTMLElement;
    const secondHost = second.container.firstElementChild as HTMLElement;
    reveal(firstHost);
    reveal(secondHost);
    const firstBubble = firstHost.querySelector(".dcf-tooltip") as HTMLElement;
    const secondBubble = secondHost.querySelector(".dcf-tooltip") as HTMLElement;
    expectTokens(firstBubble, tooltipTheme.base);
    expectTokens(firstBubble, tooltipTheme.color.info);
    expectTokens(secondBubble, tooltipTheme.color.success);
    expect(firstBubble.id).toMatch(/^dcf-tooltip-\d+$/);
    expect(secondBubble.id).toMatch(/^dcf-tooltip-\d+$/);
    expect(Number(secondBubble.id.split("-")[2])).toBeGreaterThan(
      Number(firstBubble.id.split("-")[2])
    );
    expect(firstBubble.getAttribute("aria-hidden")).toBe("true");
    expect(firstBubble.textContent).toBe(TEXT);
  });

  it("positions the bubble through the overlay panel helper and updates the side and arrow", () => {
    const { container } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>Positioned</span>
    );
    const host = container.firstElementChild as HTMLElement;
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
        toJSON: () => ({}),
      }) as DOMRect;
    jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        return this === host ? rect(100, 10, 50, 20) : rect(0, 0, 0, 0);
      });
    const offsetHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "offsetHeight"
    );
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      get: () => 100,
    });
    try {
      reveal(host);
      const bubble = host.querySelector(".dcf-tooltip") as HTMLElement;
      expect(bubble).toBeTruthy();
      expect(bubble.getAttribute("popover")).toBe("manual");
      expect(showPopover).toHaveBeenCalled();
      // preferred top lacks room above the host near the viewport top, so it flips below
      expect(bubble.classList.contains("dcf-tooltip-bottom")).toBe(true);
      expect(bubble.classList.contains("dcf-tooltip-top")).toBe(false);
      expect(bubble.style.getPropertyValue("--dcf-tooltip-arrow")).toBeTruthy();
      leave(host);
      expect(host.querySelector(".dcf-tooltip")).toBeNull();
      expect(hidePopover).toHaveBeenCalled();
    } finally {
      if (offsetHeight) {
        Object.defineProperty(HTMLElement.prototype, "offsetHeight", offsetHeight);
      } else {
        delete prototype["offsetHeight"];
      }
    }
  });

  it("renders nothing of the bubble at rest and renders on the server without window", () => {
    const { container, unmount } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>Rest</span>
    );
    const host = container.firstElementChild as HTMLElement;
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
    expect(host.hasAttribute("aria-describedby")).toBe(false);
    expect(showPopover).not.toHaveBeenCalled();
    unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafTooltip options={{ text: TEXT, limit: 0 }}>
          <span>Server host</span>
        </DecafTooltip>
      );
      expect(html).toContain("Server host");
      expect(html).not.toContain("dcf-tooltip");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("shows the bubble on pointer hover and hides it on leave", () => {
    const { container } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>Hover</span>
    );
    const host = container.firstElementChild as HTMLElement;
    reveal(host);
    expect(host.querySelector(".dcf-tooltip")).toBeTruthy();
    expect(host.getAttribute("aria-describedby")).toMatch(/^dcf-tooltip-\d+$/);
    leave(host);
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
    expect(host.hasAttribute("aria-describedby")).toBe(false);
  });

  it("shows the bubble on keyboard focus and ignores pointer origin focus", () => {
    const { container } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>Focus</span>
    );
    const host = container.firstElementChild as HTMLElement;
    document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    focusIn(host);
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
    focusOut(host);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    focusIn(host);
    expect(host.querySelector(".dcf-tooltip")).toBeTruthy();
    focusOut(host);
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
  });

  it("dismisses with Escape until pointer and keyboard focus leave", () => {
    const { container } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>Escape</span>
    );
    const host = container.firstElementChild as HTMLElement;
    focusIn(host);
    expect(host.querySelector(".dcf-tooltip")).toBeTruthy();
    host.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
    reveal(host);
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
    focusOut(host);
    leave(host);
    expect(host.querySelector(".dcf-tooltip")).toBeNull();

    reveal(host);
    expect(host.querySelector(".dcf-tooltip")).toBeTruthy();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
    leave(host);
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
  });

  it("clears a pointer-held dismissal on re-entry while keyboard dismissal persists", () => {
    const pointer = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>Pointer</span>
    );
    const pointerHost = pointer.container.firstElementChild as HTMLElement;
    document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    focusIn(pointerHost);
    reveal(pointerHost);
    expect(pointerHost.querySelector(".dcf-tooltip")).toBeTruthy();
    pointerHost.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(pointerHost.querySelector(".dcf-tooltip")).toBeNull();
    leave(pointerHost);
    reveal(pointerHost);
    expect(pointerHost.querySelector(".dcf-tooltip")).toBeTruthy();
    pointer.unmount();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    const keyboard = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>Keyboard</span>
    );
    const keyboardHost = keyboard.container.firstElementChild as HTMLElement;
    focusIn(keyboardHost);
    expect(keyboardHost.querySelector(".dcf-tooltip")).toBeTruthy();
    keyboardHost.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(keyboardHost.querySelector(".dcf-tooltip")).toBeNull();
    reveal(keyboardHost);
    leave(keyboardHost);
    reveal(keyboardHost);
    expect(keyboardHost.querySelector(".dcf-tooltip")).toBeNull();
  });

  it("adds and restores aria-describedby on the host", () => {
    const existing = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0} aria-describedby="own-description">
        Own
      </span>
    );
    const existingHost = existing.container.firstElementChild as HTMLElement;
    reveal(existingHost);
    expect(existingHost.getAttribute("aria-describedby")).toMatch(
      /^own-description dcf-tooltip-\d+$/
    );
    leave(existingHost);
    expect(existingHost.getAttribute("aria-describedby")).toBe("own-description");
    existing.unmount();

    const plain = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>Plain</span>
    );
    const plainHost = plain.container.firstElementChild as HTMLElement;
    reveal(plainHost);
    const bubbleId = plainHost.querySelector(".dcf-tooltip")?.id;
    expect(plainHost.getAttribute("aria-describedby")).toBe(bubbleId);
    leave(plainHost);
    expect(plainHost.hasAttribute("aria-describedby")).toBe(false);
  });

  it("names a plain nameless host with role img and aria-label", () => {
    const { container } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>?</span>
    );
    const host = container.firstElementChild as HTMLElement;
    expect(host.getAttribute("role")).toBe("img");
    expect(host.getAttribute("aria-label")).toBe(TEXT);
    reveal(host);
    const describedBy = host.getAttribute("aria-describedby") as string;
    expect(container.querySelector(`#${describedBy}`)?.textContent).toBe(TEXT);
  });

  it("skips naming a host with interactive or custom descendants", () => {
    const interactive = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span tabIndex={0}>
        <button type="button">Wrapped action</button>
      </span>
    );
    const interactiveHost = interactive.container.firstElementChild as HTMLElement;
    const inner = interactiveHost.querySelector("button") as HTMLButtonElement;
    expect(interactiveHost.hasAttribute("role")).toBe(false);
    expect(interactiveHost.hasAttribute("aria-label")).toBe(false);
    expect(inner.hasAttribute("role")).toBe(false);
    expect(inner.hasAttribute("aria-label")).toBe(false);
    expect(inner.textContent).toBe("Wrapped action");
    reveal(interactiveHost);
    expect(interactiveHost.querySelector(".dcf-tooltip")).toBeTruthy();
    interactive.unmount();

    const custom = renderTooltip(
      { options: { text: "Delete" } },
      <span tabIndex={0}>
        <x-marker>
          <span aria-label="named" />
        </x-marker>
      </span>
    );
    const customHost = custom.container.firstElementChild as HTMLElement;
    expect(customHost.hasAttribute("role")).toBe(false);
    expect(customHost.hasAttribute("aria-label")).toBe(false);
  });

  it("keeps an authored role or name on the host", () => {
    const { container } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span
        tabIndex={0}
        role="note"
        aria-label="Own name"
        aria-describedby="own-description"
      >
        Own
      </span>
    );
    const host = container.firstElementChild as HTMLElement;
    expect(host.getAttribute("role")).toBe("note");
    expect(host.getAttribute("aria-label")).toBe("Own name");
    reveal(host);
    const describedBy = host.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toMatch(/^own-description dcf-tooltip-\d+$/);
    const bubbleId = describedBy.split(" ")[1];
    expect(container.querySelector(`#${bubbleId}`)?.textContent).toBe(TEXT);
  });

  it("labels nameless native controls without changing their role", () => {
    const short = { text: "Delete" };
    const { container } = render(
      <>
        <DecafTooltip options={short}>
          <button id="icon-button" type="button">
            <svg aria-hidden="true" />
          </button>
        </DecafTooltip>
        <DecafTooltip options={short}>
          <a id="icon-link" href="#icon-link">
            <svg aria-hidden="true" />
          </a>
        </DecafTooltip>
        <DecafTooltip options={short}>
          <input id="bare-input" />
        </DecafTooltip>
        <DecafTooltip options={short}>
          <select id="bare-select">
            <option>Option</option>
          </select>
        </DecafTooltip>
        <DecafTooltip options={short}>
          <textarea id="bare-textarea" defaultValue="text" />
        </DecafTooltip>
      </>
    );
    for (const id of [
      "icon-button",
      "icon-link",
      "bare-input",
      "bare-select",
      "bare-textarea",
    ]) {
      const element = container.querySelector(`#${id}`) as HTMLElement;
      expect([id, element.getAttribute("aria-label")]).toEqual([id, "Delete"]);
      expect([id, element.getAttribute("role")]).toEqual([id, null]);
    }
  });

  it("labels form controls with labels placeholders and input values", () => {
    const short = { text: "Delete" };
    const { container } = render(
      <>
        <label htmlFor="labelled-input">Email</label>
        <DecafTooltip options={short}>
          <input id="labelled-input" />
        </DecafTooltip>
        <label>
          Wrapped
          <DecafTooltip options={short}>
            <input id="wrapped-input" />
          </DecafTooltip>
        </label>
        <DecafTooltip options={short}>
          <input id="placeholder-input" placeholder="Search" />
        </DecafTooltip>
        <DecafTooltip options={short}>
          <input id="submit-input" type="submit" value="Send" />
        </DecafTooltip>
        <DecafTooltip options={short}>
          <input id="image-input" type="image" alt="Go" />
        </DecafTooltip>
      </>
    );
    for (const id of [
      "labelled-input",
      "wrapped-input",
      "placeholder-input",
      "submit-input",
      "image-input",
    ]) {
      const element = container.querySelector(`#${id}`) as HTMLElement;
      expect([id, element.getAttribute("aria-label")]).toEqual([id, null]);
      expect([id, element.getAttribute("role")]).toEqual([id, null]);
    }
  });

  it("gives an icon-only decaf button and a wrapper around an unnamed control role group", () => {
    const short = { text: "Delete" };
    const decafButton = React.createElement(
      "ngx-decaf-button",
      { id: "decaf-icon-button" },
      React.createElement("ngx-decaf-icon", { name: "help" })
    );
    const { container } = render(
      <>
        <DecafTooltip options={short}>{decafButton}</DecafTooltip>
        <DecafTooltip options={short}>
          <span id="unnamed-wrapper">
            <button id="unnamed-wrapped-button" type="button">
              <svg aria-hidden="true" />
            </button>
          </span>
        </DecafTooltip>
      </>
    );
    const decafHost = container.querySelector("#decaf-icon-button") as HTMLElement;
    expect(decafHost.getAttribute("role")).toBe("group");
    expect(decafHost.getAttribute("aria-label")).toBe("Delete");

    const wrapper = container.querySelector("#unnamed-wrapper") as HTMLElement;
    expect(wrapper.getAttribute("role")).toBe("group");
    expect(wrapper.getAttribute("aria-label")).toBe("Delete");
    const inner = container.querySelector("#unnamed-wrapped-button") as HTMLElement;
    expect(inner.hasAttribute("role")).toBe(false);
    expect(inner.hasAttribute("aria-label")).toBe(false);
  });

  it("labels icon-only ion elements without a role change", () => {
    const short = { text: "Delete" };
    const ionButton = React.createElement(
      "ion-button",
      { id: "ion-icon-button" },
      React.createElement("ion-icon", { name: "help" })
    );
    const ionChip = React.createElement(
      "ion-chip",
      { id: "bare-chip" },
      React.createElement("ion-icon", { name: "help" })
    );
    const ionLabelled = React.createElement("ion-button", {
      id: "ion-labelled",
      label: "Own label",
    });
    const { container } = render(
      <>
        <DecafTooltip options={short}>{ionButton}</DecafTooltip>
        <DecafTooltip options={short}>{ionChip}</DecafTooltip>
        <DecafTooltip options={short}>{ionLabelled}</DecafTooltip>
      </>
    );
    for (const id of ["ion-icon-button", "bare-chip"]) {
      const element = container.querySelector(`#${id}`) as HTMLElement;
      expect([id, element.getAttribute("aria-label")]).toEqual([id, "Delete"]);
      expect([id, element.getAttribute("role")]).toEqual([id, null]);
    }
    const labelled = container.querySelector("#ion-labelled") as HTMLElement;
    expect(labelled.hasAttribute("aria-label")).toBe(false);
    expect(labelled.hasAttribute("role")).toBe(false);
  });

  it("leaves table cells named hosts and explicit roles untouched", () => {
    const short = { text: "Delete" };
    const { container } = render(
      <>
        <table>
          <thead>
            <tr>
              <DecafTooltip options={short}>
                <th id="head-cell">Head</th>
              </DecafTooltip>
            </tr>
          </thead>
          <tbody>
            <tr>
              <DecafTooltip options={short}>
                <td id="table-cell">Cell</td>
              </DecafTooltip>
            </tr>
          </tbody>
        </table>
        <DecafTooltip options={short}>
          <summary id="summary-cell">Summary</summary>
        </DecafTooltip>
        <DecafTooltip options={short}>
          <div id="generic-host" role="generic" />
        </DecafTooltip>
        <DecafTooltip options={short}>
          <img id="decorative-img" alt="" />
        </DecafTooltip>
        <DecafTooltip options={short}>
          <button id="named-button" type="button" aria-label="Own action">
            <svg aria-hidden="true" />
          </button>
        </DecafTooltip>
        <DecafTooltip options={short}>
          <button id="text-button" type="button">
            Text action
          </button>
        </DecafTooltip>
        <DecafTooltip options={short}>
          <span id="named-wrapper">
            <button type="button" aria-label="Wrapped action">
              <svg aria-hidden="true" />
            </button>
          </span>
        </DecafTooltip>
      </>
    );
    const named = container.querySelector("#named-button") as HTMLElement;
    expect(named.getAttribute("aria-label")).toBe("Own action");
    expect(named.getAttribute("role")).toBeNull();
    const generic = container.querySelector("#generic-host") as HTMLElement;
    expect(generic.getAttribute("role")).toBe("generic");
    expect(generic.hasAttribute("aria-label")).toBe(false);
    for (const id of [
      "head-cell",
      "table-cell",
      "summary-cell",
      "decorative-img",
      "text-button",
      "named-wrapper",
    ]) {
      const element = container.querySelector(`#${id}`) as HTMLElement;
      expect([id, element.getAttribute("aria-label")]).toEqual([id, null]);
      expect([id, element.getAttribute("role")]).toEqual([id, null]);
    }
  });

  it("writes nothing when announce is false", () => {
    const { container } = render(
      <>
        <DecafTooltip options={{ text: TEXT, limit: 0, announce: false }}>
          <button id="silent-button" type="button">
            Silent action
          </button>
        </DecafTooltip>
        <DecafTooltip options={{ text: TEXT, limit: 0, announce: false }}>
          <span id="silent-host" tabIndex={0} />
        </DecafTooltip>
      </>
    );
    for (const id of ["silent-button", "silent-host"]) {
      const host = container.querySelector(`#${id}`) as HTMLElement;
      expect([id, host.hasAttribute("role")]).toEqual([id, false]);
      expect([id, host.hasAttribute("aria-label")]).toEqual([id, false]);
      expect([id, host.hasAttribute("aria-describedby")]).toEqual([id, false]);
      expect([id, host.classList.contains("dcf-tooltip-parent")]).toEqual([id, true]);
      reveal(host);
      const bubble = host.querySelector(".dcf-tooltip") as HTMLElement;
      expect(bubble).toBeTruthy();
      expect(bubble.getAttribute("aria-hidden")).toBe("true");
      expect(host.hasAttribute("aria-describedby")).toBe(false);
      leave(host);
    }
  });

  it("cleans up written attributes and the parent class on unmount", () => {
    const { container, unmount } = renderTooltip(
      { options: { text: TEXT, limit: 0 } },
      <span id="cleanup-host" tabIndex={0} />
    );
    const host = container.querySelector("#cleanup-host") as HTMLElement;
    expect(host.getAttribute("role")).toBe("img");
    expect(host.getAttribute("aria-label")).toBe(TEXT);
    expect(host.classList.contains("dcf-tooltip-parent")).toBe(true);
    reveal(host);
    expect(host.getAttribute("aria-describedby")).toMatch(/^dcf-tooltip-\d+$/);
    unmount();
    expect(host.hasAttribute("role")).toBe(false);
    expect(host.hasAttribute("aria-label")).toBe(false);
    expect(host.hasAttribute("aria-describedby")).toBe(false);
    expect(host.classList.contains("dcf-tooltip-parent")).toBe(false);
    expect(host.querySelector(".dcf-tooltip")).toBeNull();
    expect(hidePopover).toHaveBeenCalled();
  });

  it("walks every tooltip color through the DOM from the theme constant", () => {
    const colors = Object.keys(tooltipTheme.color) as TooltipColor[];
    expect(colors.length).toBeGreaterThan(0);
    for (const color of colors) {
      const { container, unmount } = renderTooltip(
        { options: { text: TEXT, limit: 0, color } },
        <span tabIndex={0}>{color}</span>
      );
      const host = container.firstElementChild as HTMLElement;
      reveal(host);
      const bubble = host.querySelector(".dcf-tooltip") as HTMLElement;
      expect([color, !!bubble]).toEqual([color, true]);
      expectTokens(bubble, tooltipTheme.base);
      expectTokens(bubble, tooltipTheme.color[color]);
      unmount();
    }
  });
});
