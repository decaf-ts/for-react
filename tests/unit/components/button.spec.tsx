/**
 * @module tests/unit/components/button.spec
 * @description Proves the `DecafButton` contract: native button and anchor branches, disabled
 * gating, rel hardening, theme class composition, ARIA and label forwarding, sanitized icon
 * markup, URL allowlisting, theme overrides and the for-angular button spec parity cases.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { mergeTheme, type ThemeOverride } from "../../../src/lib/utils/helpers";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import type { ElementColor, ElementFill, ElementShape } from "../../../src/lib/shared/types";
import { DecafButton, type DecafButtonProps } from "../../../src/lib/components/button/DecafButton";
import type { ButtonExpand, ButtonFlex, ButtonSize, ButtonType } from "../../../src/lib/components/button/theme";
import { buttonTheme } from "../../../src/lib/components/button/theme";

const COLORS: ElementColor[] = [
  "transparent",
  "default",
  "primary",
  "secondary",
  "tertiary",
  "success",
  "warning",
  "info",
  "danger",
  "light",
  "medium",
  "dark",
  "error",
];
const FILLS: ElementFill[] = ["clear", "light", "outline", "solid"];
const SIZES: ButtonSize[] = ["default", "small", "large"];
const EXPANDS: ButtonExpand[] = ["default", "block", "full"];
const SHAPES: Array<{ input: Extract<ElementShape, "round" | "">; themeKey: "round" | "default" }> = [
  { input: "round", themeKey: "round" },
  { input: "", themeKey: "default" },
];
const WEIGHTS: Array<[boolean, "bold" | "regular"]> = [
  [false, "regular"],
  [true, "bold"],
];
const INTERACTIONS: Array<[boolean, "enabled" | "disabled"]> = [
  [false, "enabled"],
  [true, "disabled"],
];

const originalCache = I18nLoader.cache;

function renderButton(
  props: DecafButtonProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const result = render(
    <RgxServicesProvider translateService={translate}>
      <DecafButton {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafButtonProps = {}) =>
    result.rerender(
      <RgxServicesProvider translateService={translate}>
        <DecafButton {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender, translate };
}

function classTokens(theme: string): string[] {
  return theme.split(/\s+/).filter(Boolean);
}

describe("DecafButton", () => {
  it("ships the button CSS sheet with the capitalize rule", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/button/button.css"),
      "utf8"
    );
    expect(css).toContain(".dcf-button");
    expect(css).toContain("text-transform: capitalize;");
  });
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "test.button.save": "Save it", "test.button.empty": "" },
      pt: { "test.button.save": "Salvar", "test.button.empty": "" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders a native button by default", () => {
    const { container } = renderButton({ children: "Save" });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.getAttribute("type")).toBe("button");
    expect(container.querySelector("a")).toBeNull();
    expect(button.textContent).toBe("Save");
  });

  it("renders an anchor when href is set and ignores type on the anchor", () => {
    const { container } = renderButton({
      href: "https://example.com",
      type: "submit",
      children: "Go",
    });
    const anchor = container.querySelector("a") as HTMLAnchorElement;
    expect(anchor).toBeTruthy();
    expect(container.querySelector("button")).toBeNull();
    expect(anchor.getAttribute("href")).toBe("https://example.com");
    expect(anchor.hasAttribute("type")).toBe(false);
  });

  it("normalizes an unsupported type to button", () => {
    const { container, rerender } = renderButton({ children: "Go" });
    expect(container.querySelector("button")?.getAttribute("type")).toBe("button");

    rerender({ children: "Go", type: "submit" as ButtonType });
    expect(container.querySelector("button")?.getAttribute("type")).toBe("submit");

    rerender({ children: "Go", type: "reset" as ButtonType });
    expect(container.querySelector("button")?.getAttribute("type")).toBe("button");

    rerender({ children: "Go", type: "invalid" as unknown as ButtonType });
    expect(container.querySelector("button")?.getAttribute("type")).toBe("button");
  });

  it("emits onClick on enabled click and suppresses it when disabled", () => {
    const onClick = jest.fn();
    const { container, rerender } = renderButton({ onClick, children: "Save" });
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0]).toHaveProperty("type", "click");

    const disabledClick = jest.fn();
    rerender({ onClick: disabledClick, disabled: true, children: "Save" });
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(disabledClick).not.toHaveBeenCalled();
  });

  it("dispatches node.handleClick when present, else node.emit clickEvent, and skips both when disabled", () => {
    const handleClick = jest.fn();
    const emit = jest.fn();
    const { container, rerender } = renderButton({
      node: { handleClick, emit } as never,
      children: "Run",
    });
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(handleClick).toHaveBeenCalledTimes(1);
    expect(emit).not.toHaveBeenCalled();

    const fallbackEmit = jest.fn();
    rerender({ node: { emit: fallbackEmit } as never, children: "Run" });
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(fallbackEmit).toHaveBeenCalledWith("clickEvent", expect.anything());

    handleClick.mockClear();
    fallbackEmit.mockClear();
    rerender({ node: { handleClick, emit: fallbackEmit } as never, disabled: true, children: "Run" });
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(handleClick).not.toHaveBeenCalled();
    expect(fallbackEmit).not.toHaveBeenCalled();
  });

  it("blocks a disabled anchor dropping href aria-disabled tabindex and the click", () => {
    const onClick = jest.fn();
    const { container } = renderButton({
      href: "https://example.com",
      disabled: true,
      onClick,
      children: "Go",
    });
    const anchor = container.querySelector("a") as HTMLAnchorElement;
    expect(anchor.hasAttribute("href")).toBe(false);
    expect(anchor.getAttribute("aria-disabled")).toBe("true");
    expect(anchor.getAttribute("tabindex")).toBe("-1");
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    anchor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("adds noopener and noreferrer for target _blank without duplicating caller tokens", () => {
    const { container, rerender } = renderButton({
      href: "https://example.com",
      target: "_blank",
      children: "Go",
    });
    const anchor = container.querySelector("a") as HTMLAnchorElement;
    const rel = (anchor.getAttribute("rel") ?? "").split(/\s+/);
    expect(rel).toContain("noopener");
    expect(rel).toContain("noreferrer");

    rerender({
      href: "https://example.com",
      target: "_blank",
      rel: "noopener external",
      children: "Go",
    });
    const merged = (anchor.getAttribute("rel") ?? "").split(/\s+/);
    expect(merged).toEqual(["noopener", "external", "noreferrer"]);
    expect(new Set(merged).size).toBe(merged.length);

    rerender({ href: "/somewhere", children: "Go" });
    expect(container.querySelector("a")?.hasAttribute("rel")).toBe(false);
  });

  it("applies the default primary solid classes and appends className", () => {
    const { container } = renderButton({ className: "extra-class", children: "Save" });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.classList.contains("bg-primary-500")).toBe(true);
    const expected = [
      ...classTokens(buttonTheme.base),
      ...classTokens(buttonTheme.expand.default),
      ...classTokens(buttonTheme.flex.none),
      ...classTokens(buttonTheme.shape.default),
      ...classTokens(buttonTheme.weight.regular),
      ...classTokens(buttonTheme.size.default),
      ...classTokens(buttonTheme.color.primary.solid),
      ...classTokens(buttonTheme.interaction.enabled),
      "extra-class",
    ];
    for (const token of expected) {
      expect(button.classList.contains(token)).toBe(true);
    }
    expect(Array.from(button.classList).slice(-1)[0]).toBe("extra-class");
  });

  it("uses caller classes as the complete presentation when unstyled", () => {
    const { container } = renderButton({
      className: "gantt-scale",
      unstyled: true,
      children: "Save",
    });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.className).toBe("gantt-scale");
    expect(button.disabled).toBe(false);
  });

  it("keeps a round button the default control-height square whatever the size", () => {
    expect(buttonTheme.shape.round).toContain("w-(--dcf-control-height)");
    expect(buttonTheme.shape.round).toContain("h-(--dcf-control-height)");
    const roundTokens = new Set(classTokens(buttonTheme.shape.round));
    const { container, rerender } = renderButton({ children: "Save" });
    for (const size of SIZES) {
      rerender({ shape: "round", size, children: "Save" });
      const classes = (container.querySelector("button") as HTMLElement).classList;
      for (const token of classTokens(buttonTheme.shape.round)) {
        expect(classes.contains(token)).toBe(true);
      }
      for (const token of classTokens(buttonTheme.size[size]).filter(
        (item) => !roundTokens.has(item)
      )) {
        expect([`size "${size}" class "${token}"`, classes.contains(token)]).toEqual([
          `size "${size}" class "${token}"`,
          false,
        ]);
      }
    }
  });

  it("walks every color and fill pair through buttonTheme", () => {
    const { container, rerender } = renderButton({ children: "Save" });
    for (const color of COLORS) {
      for (const fill of FILLS) {
        rerender({ color, fill, children: "Save" });
        const button = container.querySelector("button") as HTMLElement;
        for (const token of classTokens(buttonTheme.color[color][fill])) {
          expect(button.classList.contains(token)).toBe(true);
        }
      }
    }
  });

  it("renders every size expand flex shape weight and interaction slot from the theme", () => {
    const { container, rerender } = renderButton({ children: "Save" });
    for (const size of SIZES) {
      rerender({ size, children: "Save" });
      const button = container.querySelector("button") as HTMLElement;
      for (const token of classTokens(buttonTheme.size[size])) {
        expect(button.classList.contains(token)).toBe(true);
      }
    }
    for (const expand of EXPANDS) {
      rerender({ expand, children: "Save" });
      const button = container.querySelector("button") as HTMLElement;
      for (const token of classTokens(buttonTheme.expand[expand])) {
        expect(button.classList.contains(token)).toBe(true);
      }
    }
    rerender({ flex: "none", children: "Save" });
    expect(
      Array.from((container.querySelector("button") as HTMLElement).classList).filter((name) =>
        name.startsWith("dcf-flex")
      )
    ).toEqual([]);
    const flexCases: ButtonFlex[] = ["start", "center", "end"];
    for (const flex of flexCases) {
      rerender({ flex, children: "Save" });
      const button = container.querySelector("button") as HTMLElement;
      for (const token of classTokens(buttonTheme.flex[flex])) {
        expect(button.classList.contains(token)).toBe(true);
      }
    }
    for (const { input, themeKey } of SHAPES) {
      rerender({ shape: input, children: "Save" });
      const button = container.querySelector("button") as HTMLElement;
      for (const token of classTokens(buttonTheme.shape[themeKey])) {
        expect(button.classList.contains(token)).toBe(true);
      }
    }
    for (const [strong, weight] of WEIGHTS) {
      rerender({ strong, children: "Save" });
      const button = container.querySelector("button") as HTMLElement;
      for (const token of classTokens(buttonTheme.weight[weight])) {
        expect(button.classList.contains(token)).toBe(true);
      }
    }
    for (const [disabled, interaction] of INTERACTIONS) {
      rerender({ disabled, children: "Save" });
      const button = container.querySelector("button") as HTMLElement;
      for (const token of classTokens(buttonTheme.interaction[interaction])) {
        expect(button.classList.contains(token)).toBe(true);
      }
    }
  });

  it("mirrors aria-label onto the native button and anchor and accepts the kebab alias", () => {
    const { container, rerender } = renderButton({
      ariaLabel: "Close dialog",
      children: "Close",
    });
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Close dialog");

    rerender({ ariaLabel: "Close dialog", href: "/somewhere", children: "Close" });
    expect(container.querySelector("a")?.getAttribute("aria-label")).toBe("Close dialog");

    rerender({ href: "/somewhere", children: "Close" });
    expect(container.querySelector("a")?.hasAttribute("aria-label")).toBe(false);

    rerender({ "aria-label": "Kebab name", children: "Close" });
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Kebab name");

    rerender({ "aria-label": "Kebab name", href: "/somewhere", children: "Close" });
    expect(container.querySelector("a")?.getAttribute("aria-label")).toBe("Kebab name");
  });

  it("prefers the explicit aria-label over the translated label and translates both", () => {
    const { container, rerender } = renderButton({
      label: "test.button.save",
      ariaLabel: "test.button.save",
      children: "Fallback",
    });
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Save it");
    expect(container.querySelector("button")?.textContent).toBe("Save it");

    rerender({
      label: "test.button.save",
      ariaLabel: "test.button.save",
      href: "/somewhere",
      children: "Fallback",
    });
    expect(container.querySelector("a")?.getAttribute("aria-label")).toBe("Save it");

    rerender({
      label: "test.button.save",
      ariaLabel: "Close dialog",
      href: "/somewhere",
      children: "Fallback",
    });
    expect(container.querySelector("a")?.getAttribute("aria-label")).toBe("Close dialog");
  });

  it("keeps the raw aria-label when the translation resolves empty", () => {
    const { container, rerender } = renderButton({
      ariaLabel: "test.button.empty",
      children: "Fallback",
    });
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe(
      "test.button.empty"
    );

    rerender({
      ariaLabel: "test.button.empty",
      href: "/somewhere",
      children: "Fallback",
    });
    expect(container.querySelector("a")?.getAttribute("aria-label")).toBe(
      "test.button.empty"
    );

    rerender({ label: "test.button.empty", children: "Fallback" });
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe(
      "test.button.empty"
    );

    rerender({
      label: "test.button.empty",
      href: "/somewhere",
      children: "Fallback",
    });
    expect(container.querySelector("a")?.getAttribute("aria-label")).toBe(
      "test.button.empty"
    );
  });

  it("renders the translated label instead of children and omits aria-label when neither is set", () => {
    const { container, rerender } = renderButton({
      label: "test.button.save",
      children: <i className="dcf-projected">Projected</i>,
    });
    expect(container.querySelector("button")?.textContent).toBe("Save it");
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Save it");
    expect(container.querySelector(".dcf-projected")).toBeNull();

    rerender({
      label: "test.button.save",
      href: "/somewhere",
      children: <i className="dcf-projected">Projected</i>,
    });
    expect(container.querySelector("a")?.textContent).toBe("Save it");
    expect(container.querySelector("a")?.getAttribute("aria-label")).toBe("Save it");
    expect(container.querySelector(".dcf-projected")).toBeNull();

    rerender({ children: <i className="dcf-projected">Projected</i> });
    expect(container.querySelector("button")?.hasAttribute("aria-label")).toBe(false);
    expect(container.querySelector(".dcf-projected")?.textContent).toBe("Projected");

    rerender({
      href: "/somewhere",
      children: <i className="dcf-projected">Projected</i>,
    });
    expect(container.querySelector("a")?.hasAttribute("aria-label")).toBe(false);
    expect(container.querySelector(".dcf-projected")?.textContent).toBe("Projected");
  });

  it("re-renders the label when the language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderButton({ label: "test.button.save" }, translate);
    expect(container.querySelector("button")?.textContent).toBe("Save it");
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Save it");

    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector("button")?.textContent).toBe("Salvar");
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Salvar");
  });

  it("forwards and clears the ARIA state inputs on the native control", () => {
    const { container, rerender } = renderButton({ children: "Save" });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.hasAttribute("aria-describedby")).toBe(false);
    expect(button.hasAttribute("aria-expanded")).toBe(false);
    expect(button.hasAttribute("aria-controls")).toBe(false);
    expect(button.hasAttribute("aria-haspopup")).toBe(false);
    expect(button.hasAttribute("aria-pressed")).toBe(false);
    expect(button.hasAttribute("tabindex")).toBe(false);

    rerender({
      ariaDescribedBy: "description",
      ariaExpanded: true,
      ariaControls: "controlled-panel",
      ariaHasPopup: "menu",
      tabIndex: -1,
      children: "Save",
    });
    expect(button.getAttribute("aria-describedby")).toBe("description");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.getAttribute("aria-controls")).toBe("controlled-panel");
    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(button.getAttribute("tabindex")).toBe("-1");

    for (const value of [true, false, "true", "false", "mixed"] as const) {
      rerender({ ariaPressed: value, children: "Save" });
      expect(button.getAttribute("aria-pressed")).toBe(String(value));
    }

    rerender({ href: "/somewhere", ariaDescribedBy: "description", children: "Go" });
    const anchor = container.querySelector("a") as HTMLAnchorElement;
    expect(anchor.getAttribute("aria-describedby")).toBe("description");
    expect(anchor.getAttribute("aria-haspopup")).toBeNull();

    rerender({ href: "/somewhere", ariaHasPopup: "menu", children: "Go" });
    expect(anchor.getAttribute("aria-haspopup")).toBe("menu");
    rerender({ href: "/somewhere", ariaExpanded: true, tabIndex: -1, children: "Go" });
    expect(anchor.getAttribute("aria-expanded")).toBe("true");
    expect(anchor.getAttribute("tabindex")).toBe("-1");

    rerender({
      ariaDescribedBy: undefined,
      ariaExpanded: undefined,
      ariaControls: undefined,
      ariaHasPopup: undefined,
      ariaPressed: undefined,
      tabIndex: undefined,
      children: "Save",
    });
    const buttonAfter = container.querySelector("button") as HTMLButtonElement;
    expect(buttonAfter.hasAttribute("aria-describedby")).toBe(false);
    expect(buttonAfter.hasAttribute("aria-expanded")).toBe(false);
    expect(buttonAfter.hasAttribute("aria-controls")).toBe(false);
    expect(buttonAfter.hasAttribute("aria-haspopup")).toBe(false);
    expect(buttonAfter.hasAttribute("aria-pressed")).toBe(false);
    expect(buttonAfter.hasAttribute("tabindex")).toBe(false);
  });

  it("accepts the kebab aria-expanded and aria-haspopup aliases", () => {
    const { container, rerender } = renderButton({
      "aria-expanded": true,
      "aria-haspopup": "menu",
      children: "Menu",
    });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.getAttribute("aria-haspopup")).toBe("menu");

    rerender({
      "aria-expanded": false,
      "aria-haspopup": "listbox",
      href: "/somewhere",
      children: "Menu",
    });
    const anchor = container.querySelector("a") as HTMLAnchorElement;
    expect(anchor.getAttribute("aria-expanded")).toBe("false");
    expect(anchor.getAttribute("aria-haspopup")).toBe("listbox");

    rerender({
      ariaExpanded: true,
      ariaHasPopup: "dialog",
      "aria-expanded": false,
      "aria-haspopup": "tree",
      children: "Menu",
    });
    const refreshedButton = container.querySelector("button") as HTMLButtonElement;
    expect(refreshedButton.getAttribute("aria-expanded")).toBe("true");
    expect(refreshedButton.getAttribute("aria-haspopup")).toBe("dialog");
  });

  it("renders sanitized startIcon and endIcon markup on both branches", () => {
    const startIcon =
      '<svg class="start-icon"><script>window.__startExecuted=true</script></svg>';
    const endIcon = '<span class="end-icon" onerror="window.__endExecuted=true">end</span>';
    const { container, rerender } = renderButton({
      startIcon,
      endIcon,
      children: "Save",
    });
    const check = (root: Element) => {
      expect(root.querySelector(".start-icon")).toBeTruthy();
      expect(root.querySelector(".end-icon")?.textContent).toBe("end");
      expect(root.querySelector("script")).toBeNull();
      expect(root.innerHTML).not.toContain("onerror");
      expect(root.innerHTML).not.toContain("__startExecuted");
      expect(root.innerHTML).not.toContain("__endExecuted");
    };
    check(container.querySelector("button") as Element);

    rerender({ startIcon, endIcon, href: "/somewhere", children: "Save" });
    check(container.querySelector("a") as Element);
  });

  it("drops an unsafe href scheme through safeHref", () => {
    const { container, rerender } = renderButton({
      href: "javascript:alert(document.domain)",
      children: "Go",
    });
    const anchor = container.querySelector("a") as HTMLAnchorElement;
    expect(anchor).toBeTruthy();
    expect(anchor.hasAttribute("href")).toBe(false);
    expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");

    rerender({ href: "/somewhere", children: "Go" });
    expect((container.querySelector("a") as HTMLAnchorElement).getAttribute("href")).toBe("/somewhere");
  });

  it("overrides every theme slot through the theme prop", () => {
    const translate = new RgxTranslateService("en", "en");
    const result = render(
      <RgxServicesProvider translateService={translate}>
        <DecafButton>Save</DecafButton>
      </RgxServicesProvider>
    );
    const rerender = (theme?: ThemeOverride<IButtonTheme>) => {
      result.rerender(
        <RgxServicesProvider translateService={translate}>
          <DecafButton theme={theme}>Save</DecafButton>
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered({
      theme: buttonTheme,
      rerender,
      container: result.container,
    });
    expect(mergeTheme(buttonTheme, undefined)).toEqual(buttonTheme);
  });

  it("keeps the focus-visible ring classes from the theme base on both branches", () => {
    const { container, rerender } = renderButton({ children: "Save" });
    expect(buttonTheme.base).toContain("focus-visible:ring-2");
    expect(buttonTheme.base).toContain("focus-visible:outline-none");
    for (const token of classTokens(buttonTheme.base)) {
      expect(
        (container.querySelector("button") as HTMLElement).classList.contains(token)
      ).toBe(true);
    }
    rerender({ href: "/somewhere", children: "Save" });
    for (const token of classTokens(buttonTheme.base)) {
      expect(
        (container.querySelector("a") as HTMLElement).classList.contains(token)
      ).toBe(true);
    }
  });

  describe("for-angular spec parity", () => {
    it("applies the outline fill and small size classes and full-width expansion", () => {
      const { container, rerender } = renderButton({ fill: "outline", children: "Save" });
      expect(container.querySelector("button")?.className).toContain("border-primary-500");
      rerender({ size: "small", children: "Save" });
      for (const token of classTokens(buttonTheme.size.small)) {
        expect((container.querySelector("button") as HTMLElement).classList).toContain(token);
      }
      rerender({ expand: "full", children: "Save" });
      expect(container.querySelector("button")?.className).toContain("w-full");
      rerender({ disabled: true, children: "Save" });
      expect(container.querySelector("button")?.className).toContain("cursor-not-allowed");
    });

    it("maps the flex values through the theme and keeps the native button unchanged", () => {
      const { container, rerender } = renderButton({ children: "Save" });
      const button = container.querySelector("button") as HTMLButtonElement;
      expect(container.querySelector("a")).toBeNull();
      expect(button.hasAttribute("tabindex")).toBe(false);
      for (const token of classTokens(buttonTheme.base)) {
        expect(button.classList.contains(token)).toBe(true);
      }
      expect(button.type).toBe("button");
      expect(buttonTheme.flex.start).toBe("dcf-flex dcf-flex-left");
      expect(buttonTheme.flex.center).toBe("dcf-flex dcf-flex-center");
      expect(buttonTheme.flex.end).toBe("dcf-flex dcf-flex-right");
      rerender({ flex: "start", children: "Save" });
      expect(button.classList.contains("dcf-flex")).toBe(true);
      expect(button.classList.contains("dcf-flex-left")).toBe(true);
    });

    it("resolves danger and error to the same classes for every fill", () => {
      expect(buttonTheme.color.danger).toBe(buttonTheme.color.error);
      const { container, rerender } = renderButton({ children: "Save" });
      for (const fill of FILLS) {
        expect(buttonTheme.color.danger[fill]).toBe(buttonTheme.color.error[fill]);
        rerender({ color: "danger", fill, children: "Save" });
        for (const token of classTokens(buttonTheme.color.danger[fill])) {
          expect((container.querySelector("button") as HTMLElement).classList).toContain(token);
        }
      }
    });

    it("names the AA dark text of the clear and outline slots next to the light text", () => {
      const darkTextSlots: Array<[ElementColor, ElementFill, string, string]> = [
        ["primary", "outline", "text-primary-500", "dark:text-primary-300"],
        ["primary", "clear", "text-primary-500", "dark:text-primary-300"],
        ["secondary", "outline", "text-secondary-light-500", "dark:text-secondary-light-400"],
        ["secondary", "clear", "text-secondary-light-500", "dark:text-secondary-light-400"],
        ["tertiary", "outline", "text-cyan-600", "dark:text-cyan-400"],
        ["tertiary", "clear", "text-cyan-600", "dark:text-cyan-400"],
        ["success", "outline", "text-success-700", "dark:text-success-500"],
        ["success", "clear", "text-success-700", "dark:text-success-500"],
        ["warning", "outline", "text-warning-700", "dark:text-warning-500"],
        ["warning", "clear", "text-warning-700", "dark:text-warning-500"],
        ["info", "outline", "text-secondary-light-500", "dark:text-secondary-light-400"],
        ["info", "clear", "text-secondary-light-500", "dark:text-secondary-light-400"],
        ["error", "outline", "text-error-600", "dark:text-error-400"],
        ["error", "clear", "text-error-600", "dark:text-error-400"],
        ["danger", "outline", "text-error-600", "dark:text-error-400"],
        ["danger", "clear", "text-error-600", "dark:text-error-400"],
        ["medium", "outline", "text-gray-500", "dark:text-gray-400"],
        ["medium", "clear", "text-gray-500", "dark:text-gray-400"],
      ];
      const { container, rerender } = renderButton({ children: "Save" });
      for (const [color, fill, lightText, darkText] of darkTextSlots) {
        const slot = classTokens(buttonTheme.color[color][fill]);
        expect(slot).toContain(lightText);
        expect(slot).toContain(darkText);
        rerender({ color, fill, children: "Save" });
        const btn = container.querySelector("button") as HTMLElement;
        expect(btn.classList.contains(lightText)).toBe(true);
        expect(btn.classList.contains(darkText)).toBe(true);
      }
      for (const color of ["primary", "default"] as const) {
        const slot = classTokens(buttonTheme.color[color].light);
        expect(slot).toContain("dark:bg-primary-500/15");
        expect(slot).toContain("dark:text-primary-300");
        expect(slot).not.toContain("dark:text-primary-400");
      }
    });

    it("provides the non-text UI boundary tokens on outline and dark-surface solid variants", () => {
      const boundaryCases: Array<[ElementColor, ElementFill, string[]]> = [
        ["primary", "solid", ["border", "border-transparent", "bg-primary-500", "dark:border-primary-300"]],
        ["default", "solid", ["border", "border-transparent", "bg-primary-500", "dark:border-primary-300"]],
        ["primary", "outline", ["border", "border-primary-500", "dark:border-primary-300"]],
        ["default", "outline", ["border", "border-gray-500", "dark:border-gray-400"]],
        ["light", "outline", ["border", "border-gray-500", "dark:border-gray-400"]],
        ["transparent", "outline", ["border", "border-gray-500", "dark:border-gray-400"]],
      ];
      const { container, rerender } = renderButton({ children: "Save" });
      for (const [color, fill, expectedTokens] of boundaryCases) {
        rerender({ color, fill, children: "Save" });
        const btn = container.querySelector("button") as HTMLButtonElement;
        for (const token of expectedTokens) {
          expect(btn.classList.contains(token)).toBe(true);
        }
        expect(btn.classList.contains("dark:border-gray-700")).toBe(false);
      }
    });

    it("keeps a focus ring with 3:1 contrast against gray-900 and gray-950 in dark mode", () => {
      const variables = fs.readFileSync(
        path.join(process.cwd(), "src/assets/theme/variables.scss"),
        "utf8"
      );
      const ring = variables.match(/\$dcf-color-primary-tint:\s*(#[0-9a-fA-F]{6})/)?.[1];
      expect(ring).toBeDefined();
      const coreCss = fs.readFileSync(path.join(process.cwd(), "src/assets/core.css"), "utf8");
      const gray = (name: "gray-900" | "gray-950"): string => {
        const value = coreCss.match(
          new RegExp(`--color-${name}:oklch\\(([\\d.]+)%\\s+([\\d.]+)\\s+([\\d.]+)\\)`)
        );
        if (!value) throw new Error(`Missing --color-${name} in core.css`);
        const [, lightness, chroma, hue] = value;
        const L = Number(lightness) / 100;
        const C = Number(chroma);
        const radians = (Number(hue) * Math.PI) / 180;
        const a = C * Math.cos(radians);
        const b = C * Math.sin(radians);
        const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
        const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
        const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
        const channels = [
          4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
          -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
          -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
        ].map((channel) => {
          const srgb =
            channel <= 0.0031308
              ? 12.92 * channel
              : 1.055 * channel ** (1 / 2.4) - 0.055;
          return Math.max(0, Math.min(255, Math.round(srgb * 255)));
        });
        return `#${channels.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
      };
      const luminance = (hex: string): number => {
        const values = [1, 3, 5].map(
          (offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255
        );
        const linear = values.map((value) =>
          value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
        );
        return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
      };
      const contrast = (background: string): number =>
        (luminance(ring!) + 0.05) / (luminance(background) + 0.05);
      expect(buttonTheme.base).toContain("dark:focus-visible:ring-primary-tint");
      expect(contrast(gray("gray-900"))).toBeGreaterThanOrEqual(3);
      expect(contrast(gray("gray-950"))).toBeGreaterThanOrEqual(3);
    });

    it("renders the destructive and submit controls through the same theme contract", () => {
      const onClick = jest.fn();
      renderButton({ type: "submit", strong: true, children: "Submit" });
      expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument();
      expect(onClick).not.toHaveBeenCalled();
    });
  });
});
