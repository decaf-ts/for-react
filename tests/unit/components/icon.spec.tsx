/**
 * @module tests/unit/components/icon.spec
 * @description Proves the `DecafIcon` contract: sprite `<use>` resolution, Tabler classes,
 * accessibility, sizing, stroke, color resolution, the fill/shape/color map, button mode,
 * URL allowlisting, theme overrides and the for-angular icon spec parity cases.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { fireEvent, render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import type { ElementFill } from "../../../src/lib/shared/types";
import { DecafIcon, type DecafIconProps } from "../../../src/lib/components/icon/DecafIcon";
import {
  iconTheme,
  type IconColor,
  type IconShape,
  type IIconTheme,
} from "../../../src/lib/components/icon/theme";

const FILLS: ElementFill[] = ["clear", "outline", "light", "solid"];
const COLORS: IconColor[] = [
  "primary",
  "success",
  "error",
  "warning",
  "info",
  "light",
  "dark",
];

function renderIcon(props: DecafIconProps = {}) {
  const result = render(<DecafIcon {...props} />);
  const rerender = (next: DecafIconProps = {}) => result.rerender(<DecafIcon {...next} />);
  return { ...result, rerender };
}

describe("DecafIcon", () => {
  it("keeps button.dcf-icon-root at line-height 0 after the font shorthand", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/icon/icon.css"),
      "utf8"
    );
    expect(css).toMatch(/button\.dcf-icon-root\s*\{[^}]*font:\s*inherit;[^}]*line-height:\s*0;/);
  });

  it("renders a Tabler sprite icon by name and hides it from assistive technology", () => {
    const { container } = renderIcon({ name: "home" });
    const svg = container.querySelector("svg") as SVGElement;
    const use = container.querySelector("use") as SVGUseElement;
    expect(svg).toBeTruthy();
    expect(use.getAttribute("href")).toBe("assets/icons-sprites.svg#tabler-home");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
  });

  it("strips the legacy ti- prefix and sets the tabler classes", () => {
    const { container } = renderIcon({ name: "ti-check" });
    const svg = container.querySelector("svg") as SVGElement;
    const use = container.querySelector("use") as SVGUseElement;
    expect(use.getAttribute("href")).toBe("assets/icons-sprites.svg#tabler-check");
    expect(svg.classList.contains("ti")).toBe(true);
    expect(svg.classList.contains("ti-check")).toBe(true);
    expect(svg.classList.contains("tabler-icon-check")).toBe(true);
    expect(svg.classList.contains("tabler-icon")).toBe(true);
  });

  it("marks the icon as an image when labelled", () => {
    const { container } = renderIcon({ name: "home", ariaLabel: "Home" });
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg.getAttribute("aria-label")).toBe("Home");
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.hasAttribute("aria-hidden")).toBe(false);
  });

  it("applies flipRtl and the layout utilities without legacy icon classes", () => {
    const { container } = renderIcon({ name: "home", flipRtl: true, className: "custom-icon" });
    const wrapper = container.querySelector("span") as HTMLElement;
    expect(wrapper.classList.contains("flip-rtl")).toBe(true);
    expect(wrapper.classList.contains("custom-icon")).toBe(true);
    expect(wrapper.classList.contains("dcf-icon")).toBe(false);
    expect(wrapper.classList.contains("inline-flex")).toBe(true);
    expect(wrapper.classList.contains("items-center")).toBe(true);
    expect(wrapper.classList.contains("justify-center")).toBe(true);
  });

  it("sizes the svg at 24 by default applies the small large numeric and numeric-string sizes and keeps the 1.5 stroke", () => {
    const { container, rerender } = renderIcon({ name: "home" });
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg.getAttribute("width")).toBe("24");
    expect(svg.getAttribute("height")).toBe("24");
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("stroke-width")).toBe("1.5");

    rerender({ name: "home", size: "small" });
    expect(svg.getAttribute("width")).toBe("18");
    expect(svg.getAttribute("height")).toBe("18");
    const wrapper = container.querySelector("span") as HTMLElement;
    expect(wrapper.classList.contains("icon-small")).toBe(false);

    rerender({ name: "home", size: "large" });
    expect(svg.getAttribute("width")).toBe("32");
    expect(svg.getAttribute("height")).toBe("32");
    expect(wrapper.classList.contains("icon-large")).toBe(false);

    rerender({ name: "home", size: 48 });
    expect(svg.getAttribute("width")).toBe("48");
    expect(svg.getAttribute("height")).toBe("48");
    expect(svg.style.width).toBe("48px");

    rerender({ name: "home", size: "36" });
    expect(svg.getAttribute("width")).toBe("36");
    expect(svg.getAttribute("height")).toBe("36");

    rerender({ name: "home", size: "1em" });
    expect(svg.getAttribute("width")).toBe("1em");
    expect(svg.getAttribute("height")).toBe("1em");
    expect(svg.style.width).toBe("1em");
    expect(svg.style.height).toBe("1em");

    rerender({ name: "home", size: "huge" });
    expect(svg.getAttribute("width")).toBe("huge");
    expect(svg.getAttribute("height")).toBe("huge");

    rerender({ name: "home", size: " " });
    expect(svg.getAttribute("width")).toBe("24");
    expect(svg.getAttribute("height")).toBe("24");

    rerender({ name: "home", stroke: 2.5 });
    expect(svg.getAttribute("stroke-width")).toBe("2.5");
  });

  it("resolves the palette color through the css variable with the raw value as fallback", () => {
    const { container, rerender } = renderIcon({ name: "home", color: "primary" });
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg.getAttribute("stroke")).toBe("var(--dcf-color-primary, primary)");
    expect(svg.style.color).toBe("var(--dcf-color-primary, primary)");

    rerender({ name: "home", color: "#e8590c" });
    expect(svg.getAttribute("stroke")).toBe("var(--dcf-color-#e8590c, #e8590c)");
  });

  it("walks every fill and color pair from the icon theme", () => {
    const { container, rerender } = renderIcon({ name: "home" });
    for (const fill of FILLS) {
      for (const color of COLORS) {
        rerender({ name: "home", fill, color });
        const wrapper = container.querySelector("span") as HTMLElement;
        for (const token of iconTheme.fill[fill][color].split(/\s+/).filter(Boolean)) {
          expect(wrapper.classList.contains(token)).toBe(true);
        }
        expect(wrapper.classList.contains(iconTheme.fillBase)).toBe(true);
      }
    }
  });

  it("falls back to the primary palette for a non-palette color with a fill", () => {
    const { container } = renderIcon({ name: "home", fill: "light", color: "#e8590c" });
    const wrapper = container.querySelector("span") as HTMLElement;
    for (const token of iconTheme.fill.light.primary.split(/\s+/).filter(Boolean)) {
      expect(wrapper.classList.contains(token)).toBe(true);
    }
  });

  it("resolves borders as the outline fill and prefers an explicit fill", () => {
    const { container, rerender } = renderIcon({
      name: "home",
      color: "primary",
      borders: true,
    });
    const wrapper = container.querySelector("span") as HTMLElement;
    for (const token of iconTheme.fill.outline.primary.split(/\s+/).filter(Boolean)) {
      expect(wrapper.classList.contains(token)).toBe(true);
    }
    expect(container.querySelector("svg")?.getAttribute("stroke")).toBeNull();
    const borderClasses = wrapper.className;
    expect(container.querySelector(".icon-border")?.classList.contains("border")).toBe(true);

    rerender({ name: "home", color: "primary", fill: "outline" });
    expect(wrapper.className).toBe(borderClasses);

    rerender({ name: "home", color: "primary", borders: true, fill: "light" });
    expect(wrapper.classList.contains("bg-primary-500/20")).toBe(true);
    expect(wrapper.classList.contains("border-primary-500")).toBe(false);
  });

  it("applies the circled and rounded shapes only with a fill", () => {
    const shapes: IconShape[] = ["circled", "rounded"];
    const { container, rerender } = renderIcon({ name: "home", fill: "light" });
    const wrapper = container.querySelector("span") as HTMLElement;
    for (const shape of shapes) {
      rerender({ name: "home", fill: "light", shape });
      expect(wrapper.classList.contains(iconTheme.shape[shape])).toBe(true);
    }
    rerender({ name: "home", fill: "light", shape: "rounded" });
    expect(wrapper.classList.contains(iconTheme.shape.circled)).toBe(false);

    rerender({ name: "home", shape: "circled" });
    expect(wrapper.classList.contains(iconTheme.shape.circled)).toBe(false);
    expect(wrapper.classList.contains(iconTheme.shape.rounded)).toBe(false);
  });

  it("renders no fill classes when fill is unset and keeps the plain color path", () => {
    const { container } = renderIcon({ name: "home", color: "primary" });
    const wrapper = container.querySelector("span") as HTMLElement;
    expect(wrapper.classList.contains(iconTheme.fillBase)).toBe(false);
    expect(wrapper.classList.contains("bg-primary-500/20")).toBe(false);
    expect(wrapper.classList.contains("border-primary-500")).toBe(false);
    expect(wrapper.classList.contains("rounded-full")).toBe(false);
    expect(container.querySelector("svg")?.getAttribute("stroke")).toBe(
      "var(--dcf-color-primary, primary)"
    );
  });

  it("renders a button when button is true and emits onClick", () => {
    const onClick = jest.fn();
    const { container } = renderIcon({ name: "home", button: true, onClick });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.getAttribute("type")).toBe("button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    const { container: resetContainer } = renderIcon({ name: "home", button: true });
    const resetButton = resetContainer.querySelector("button") as HTMLButtonElement;
    expect(resetButton.classList.contains("dcf-icon-button")).toBe(false);
    expect(resetButton.classList.contains("bg-transparent")).toBe(true);
    expect(resetButton.classList.contains("border-none")).toBe(true);
    expect(resetButton.classList.contains("p-0")).toBe(true);
    expect(resetButton.classList.contains("m-0")).toBe(true);
    expect(resetButton.classList.contains("cursor-pointer")).toBe(true);
    expect(resetButton.classList.contains("outline-none")).toBe(false);
  });

  it("does not emit onClick when the button is disabled", () => {
    const onClick = jest.fn();
    const { container } = renderIcon({
      name: "home",
      button: true,
      disabled: true,
      onClick,
    });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps the keyboard focus indicator on every icon button", () => {
    const { container, rerender } = renderIcon({ name: "x", button: true });
    const button = container.querySelector("button") as HTMLElement;
    expect(button.classList.contains("outline-none")).toBe(false);
    for (const token of iconTheme.buttonFocus.split(/\s+/).filter(Boolean)) {
      expect(button.classList.contains(token)).toBe(true);
    }
    expect(iconTheme.buttonFocus).toContain("focus-visible:outline-2");
    expect(iconTheme.buttonFocus).toContain("focus-visible:outline-primary-shade");
    expect(iconTheme.buttonFocus).toContain("dark:focus-visible:outline-primary-tint");

    rerender({ name: "x", button: true, fill: "solid", color: "primary" });
    const filled = container.querySelector("button") as HTMLElement;
    expect(filled.classList.contains("outline-none")).toBe(false);
    for (const token of iconTheme.buttonFocus.split(/\s+/).filter(Boolean)) {
      expect(filled.classList.contains(token)).toBe(true);
    }
  });

  it("drops the box resets on a filled button and suppresses the inline color", () => {
    const { container } = renderIcon({
      name: "home",
      button: true,
      fill: "solid",
      color: "primary",
    });
    const button = container.querySelector("button") as HTMLElement;
    const svg = container.querySelector("svg") as SVGElement;
    expect(button.classList.contains("bg-primary-500")).toBe(true);
    expect(button.classList.contains(iconTheme.fillBase)).toBe(true);
    expect(button.classList.contains("bg-transparent")).toBe(false);
    expect(button.classList.contains("border-none")).toBe(false);
    expect(button.classList.contains("p-0")).toBe(false);
    expect(button.classList.contains("m-0")).toBe(true);
    expect(button.classList.contains("cursor-pointer")).toBe(true);
    expect(svg.getAttribute("stroke")).toBeNull();
    expect(svg.style.color).toBe("");
  });

  it("drops unsafe sprite paths through safeHref", () => {
    const { container, rerender } = renderIcon({
      name: "home",
      spritePath: "javascript:alert(1)",
    });
    const use = container.querySelector("use") as SVGUseElement;
    expect(use.hasAttribute("href")).toBe(false);
    expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");

    rerender({ name: "home", spritePath: "assets/other.svg" });
    expect(use.getAttribute("href")).toBe("assets/other.svg#tabler-home");
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <DecafIcon name="home" button fill="light" shape="circled" color="primary" />
    );
    const rerender = (theme?: IIconTheme | Partial<IIconTheme>) => {
      result.rerender(
        <DecafIcon
          name="home"
          button
          fill="light"
          shape="circled"
          color="primary"
          theme={theme as never}
        />
      );
    };
    expectThemeOverrideRendered({
      theme: iconTheme,
      rerender,
      container: result.container,
    });
  });
});
