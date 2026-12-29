/**
 * @module tests/unit/components/responsive-image.spec
 * @description Proves the `DecafResponsiveImage` contract: the fixed asset renders inside the
 * `responsiveImageTheme` slots and the theme override helper reaches every slot.
 */
import React from "react";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafResponsiveImage,
  type DecafResponsiveImageProps,
} from "../../../src/lib/components/image/responsive-image/DecafResponsiveImage";
import {
  responsiveImageTheme,
  type IResponsiveImageTheme,
} from "../../../src/lib/components/image/responsive-image/theme";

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

describe("DecafResponsiveImage", () => {
  it("renders the fixed responsive image with its theme slots", () => {
    const { container } = render(<DecafResponsiveImage />);
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute("src")).toBe("/assets/images/grid-image/image-01.svg");
    expect(img.getAttribute("alt")).toBe("Cover");
    expectSlotRendered(container, responsiveImageTheme.wrap);
    expectSlotRendered(container, responsiveImageTheme.frame);
    expectSlotRendered(container, responsiveImageTheme.image);
    expect(container.querySelector(".dcf-palette-dark")).toBeNull();
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafResponsiveImage />);
    const rerender = (theme?: DecafResponsiveImageProps["theme"]) => {
      result.rerender(<DecafResponsiveImage theme={theme} />);
    };
    expectThemeOverrideRendered<IResponsiveImageTheme>({
      theme: responsiveImageTheme,
      rerender,
      container: result.container,
    });
  });
});
