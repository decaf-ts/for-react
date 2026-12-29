/**
 * @module tests/unit/components/two-column-image-grid.spec
 * @description Proves the `DecafTwoColumnImageGrid` contract: the two fixed assets render
 * inside the `twoColumnImageGridTheme` slots and the theme override helper reaches every slot.
 */
import React from "react";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafTwoColumnImageGrid,
  type DecafTwoColumnImageGridProps,
} from "../../../src/lib/components/image/two-column-image-grid/DecafTwoColumnImageGrid";
import {
  twoColumnImageGridTheme,
  type ITwoColumnImageGridTheme,
} from "../../../src/lib/components/image/two-column-image-grid/theme";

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

describe("DecafTwoColumnImageGrid", () => {
  it("renders the two-column grid with two fixed images and theme slots", () => {
    const { container } = render(<DecafTwoColumnImageGrid />);
    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs).toHaveLength(2);
    expect(imgs.map((img) => img.getAttribute("src"))).toEqual([
      "/assets/images/grid-image/image-02.svg",
      "/assets/images/grid-image/image-03.svg",
    ]);
    for (const img of imgs) {
      expect(img.getAttribute("alt")).toBe("");
    }
    expectSlotRendered(container, twoColumnImageGridTheme.grid);
    expectSlotRendered(container, twoColumnImageGridTheme.image);
    for (const img of imgs) {
      for (const token of classTokens(twoColumnImageGridTheme.image)) {
        expect(img.classList.contains(token)).toBe(true);
      }
    }
    expect(container.querySelector(".dcf-palette-dark")).toBeNull();
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafTwoColumnImageGrid />);
    const rerender = (theme?: DecafTwoColumnImageGridProps["theme"]) => {
      result.rerender(<DecafTwoColumnImageGrid theme={theme} />);
    };
    expectThemeOverrideRendered<ITwoColumnImageGridTheme>({
      theme: twoColumnImageGridTheme,
      rerender,
      container: result.container,
    });
  });
});
