/**
 * @module tests/unit/components/three-column-image-grid.spec
 * @description Proves the `DecafThreeColumnImageGrid` contract: the three fixed assets render
 * inside the `threeColumnImageGridTheme` slots and the theme override helper reaches every slot.
 */
import React from "react";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafThreeColumnImageGrid,
  type DecafThreeColumnImageGridProps,
} from "../../../src/lib/components/image/three-column-image-grid/DecafThreeColumnImageGrid";
import {
  threeColumnImageGridTheme,
  type IThreeColumnImageGridTheme,
} from "../../../src/lib/components/image/three-column-image-grid/theme";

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

describe("DecafThreeColumnImageGrid", () => {
  it("renders the three-column grid with three fixed images and theme slots", () => {
    const { container } = render(<DecafThreeColumnImageGrid />);
    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs).toHaveLength(3);
    expect(imgs.map((img) => img.getAttribute("src"))).toEqual([
      "/assets/images/grid-image/image-04.svg",
      "/assets/images/grid-image/image-05.svg",
      "/assets/images/grid-image/image-06.svg",
    ]);
    for (const img of imgs) {
      expect(img.getAttribute("alt")).toBe("");
    }
    expectSlotRendered(container, threeColumnImageGridTheme.grid);
    expectSlotRendered(container, threeColumnImageGridTheme.image);
    for (const img of imgs) {
      for (const token of classTokens(threeColumnImageGridTheme.image)) {
        expect(img.classList.contains(token)).toBe(true);
      }
    }
    expect(container.querySelector(".dcf-palette-dark")).toBeNull();
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafThreeColumnImageGrid />);
    const rerender = (theme?: DecafThreeColumnImageGridProps["theme"]) => {
      result.rerender(<DecafThreeColumnImageGrid theme={theme} />);
    };
    expectThemeOverrideRendered<IThreeColumnImageGridTheme>({
      theme: threeColumnImageGridTheme,
      rerender,
      container: result.container,
    });
  });
});
