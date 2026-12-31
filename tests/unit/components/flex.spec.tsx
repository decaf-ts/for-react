/**
 * @module tests/unit/components/flex.spec
 * @description Proves the `DecafFlex` contract: the base class alone by default, one modifier
 * class per configured input for every union key, the gap and caller classes, the theme
 * override and the ported `flex.css` utilities.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafFlex,
  type DecafFlexProps,
  type FlexAlign,
  type FlexDirection,
  type FlexJustify,
  type FlexWrap,
} from "../../../src/lib/components/layout/flex/DecafFlex";
import {
  flexTheme,
  type IFlexTheme,
} from "../../../src/lib/components/layout/flex/theme";

const JUSTIFY: FlexJustify[] = ["left", "center", "right", "between", "around"];
const ALIGN: FlexAlign[] = ["stretch", "top", "middle", "bottom"];
const DIRECTION: FlexDirection[] = ["row", "row-reverse", "column", "column-reverse"];
const WRAP: FlexWrap[] = ["wrap", "nowrap", "wrap-reverse"];

function renderFlex(props: DecafFlexProps = {}) {
  const result = render(<DecafFlex {...props} />);
  const rerender = (next: DecafFlexProps = {}) =>
    result.rerender(<DecafFlex {...next} />);
  return { ...result, rerender };
}

describe("DecafFlex", () => {
  it("renders only the base class by default", () => {
    const { container } = renderFlex();
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe(flexTheme.base);
  });

  it("applies only configured flex modifier classes for every union key", () => {
    const { container, rerender } = renderFlex();
    const modifiers = (root: HTMLElement): string[] =>
      Array.from(root.classList).filter(
        (name) => name !== flexTheme.base && !name.startsWith("dcf-grid-")
      );

    for (const justify of JUSTIFY) {
      rerender({ justify });
      const root = container.firstElementChild as HTMLElement;
      expect(modifiers(root)).toEqual([`dcf-flex-${justify}`]);
    }
    rerender({});
    for (const align of ALIGN) {
      rerender({ align });
      const root = container.firstElementChild as HTMLElement;
      expect(modifiers(root)).toEqual([`dcf-flex-${align}`]);
    }
    rerender({});
    for (const direction of DIRECTION) {
      rerender({ direction });
      const root = container.firstElementChild as HTMLElement;
      expect(modifiers(root)).toEqual([`dcf-flex-${direction}`]);
    }
    rerender({});
    for (const wrap of WRAP) {
      rerender({ wrap });
      const root = container.firstElementChild as HTMLElement;
      expect(modifiers(root)).toEqual([`dcf-flex-${wrap}`]);
    }
    rerender({});
    expect(modifiers(container.firstElementChild as HTMLElement)).toEqual([]);
  });

  it("emits the grid gap class for gap and caller classes", () => {
    const { container } = renderFlex({ gap: "medium", className: "extra-class" });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("dcf-grid-medium")).toBe(true);
    expect(root.classList.contains("extra-class")).toBe(true);
    expect(Array.from(root.classList).slice(-1)[0]).toBe("extra-class");
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafFlex />);
    const rerender = (theme?: DecafFlexProps["theme"]) => {
      result.rerender(<DecafFlex theme={theme} />);
    };
    expectThemeOverrideRendered<IFlexTheme>({
      theme: flexTheme,
      rerender,
      container: result.container,
    });
  });

  it("ships the ported flex utilities without a palette declaration", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/assets/theme/utils/flex.scss"),
      "utf8"
    );
    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toMatch(/--dcf-color|--dcf-palette/);
    expect(css).toContain(".dcf-flex {");
    expect(css).toContain(".dcf-flex-between");
    expect(css).toContain("justify-content: space-between");
    expect(css).toContain(".dcf-flex-middle");
    expect(css).toContain("@media (min-width: $dcf-width-xs)");
    expect(css).toContain("@media (min-width: $dcf-width-2xl)");
  });
});
