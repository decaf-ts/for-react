/**
 * @module tests/unit/components/image-grid.spec
 * @description Proves the `DecafImageGrid` contract: image count, 1/2/3 responsive column
 * classes with the 2-column fallback, the image/figure/figcaption slots, captionless,
 * captioned and mixed cells, stable `src` keys, unsafe source rejection and the theme override
 * helper.
 */
import React from "react";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafImageGrid,
  type DecafImageGridProps,
} from "../../../src/lib/components/image/DecafImageGrid";
import {
  imageGridTheme,
  type IImageGridTheme,
} from "../../../src/lib/components/image/theme";

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

const images = [
  { src: "https://example.com/a.jpg", alt: "A" },
  { src: "https://example.com/b.jpg", alt: "B" },
];

function renderGrid(props: DecafImageGridProps = { images }) {
  const result = render(<DecafImageGrid {...props} />);
  const rerender = (next: DecafImageGridProps) =>
    result.rerender(<DecafImageGrid {...next} />);
  return { ...result, rerender };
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

describe("DecafImageGrid", () => {
  it("renders all images", () => {
    const { container } = renderGrid();
    expect(container.querySelectorAll("img")).toHaveLength(2);
  });

  it("applies 1 2 and 3 column grid classes and falls back to 2 for an unknown column", () => {
    const { container, rerender } = renderGrid({ images });
    const grid = container.firstElementChild as HTMLElement;
    const expected: Record<1 | 2 | 3, string> = {
      1: "grid-cols-1",
      2: "grid-cols-1 sm:grid-cols-2",
      3: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3",
    };
    for (const columns of [1, 2, 3] as const) {
      rerender({ images, columns });
      const wrapper = container.firstElementChild as HTMLElement;
      expect(wrapper.classList.contains("grid")).toBe(true);
      expect(wrapper.classList.contains("gap-5")).toBe(true);
      for (const token of classTokens(expected[columns])) {
        expect(wrapper.classList.contains(token)).toBe(true);
      }
    }
    rerender({ images, columns: 9 as unknown as 2 });
    for (const token of classTokens(expected[2])) {
      expect(container.firstElementChild?.classList.contains(token)).toBe(true);
    }
    rerender({ images, columns: 2, className: "extra-grid" });
    expect(container.firstElementChild?.classList.contains("extra-grid")).toBe(true);
    expect(grid).toBeDefined();
  });

  it("renders the image slot on every grid image", () => {
    const { container } = renderGrid();
    expectSlotRendered(container, imageGridTheme.image);
    for (const img of Array.from(container.querySelectorAll("img"))) {
      for (const token of classTokens(imageGridTheme.image)) {
        expect(img.classList.contains(token)).toBe(true);
      }
    }
  });

  it("renders the figure and figcaption slots on a captioned cell", () => {
    const { container } = renderGrid({
      images: [
        { src: "https://example.com/a.jpg", alt: "A", caption: "Cap A" },
      ],
    });
    expectSlotRendered(container, imageGridTheme.figure);
    expectSlotRendered(container, imageGridTheme.figcaption);
  });

  it("keeps a captionless cell as the plain div and img", () => {
    const { container } = renderGrid();
    expect(container.querySelector("figure")).toBeNull();
    const img = container.querySelector("img") as HTMLImageElement;
    const cell = img.parentElement as HTMLElement;
    expect(cell.tagName).toBe("DIV");
    expect(cell.children.length).toBe(1);
    expect(cell.parentElement?.children.length).toBe(2);
  });

  it("wraps a captioned cell as figure with DecafImage and figcaption", () => {
    const { container } = renderGrid({
      images: [
        { src: "https://example.com/a.jpg", alt: "A", caption: "Cap A" },
      ],
    });
    const figure = container.querySelector("figure") as HTMLElement;
    expect(figure).toBeTruthy();
    const figcaption = figure.querySelector("figcaption") as HTMLElement;
    expect(figcaption.textContent).toBe("Cap A");
    const img = figure.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("alt")).toBe("A");
    expect(img.getAttribute("src")).toBe("https://example.com/a.jpg");
    for (const token of classTokens(imageGridTheme.image)) {
      expect(img.classList.contains(token)).toBe(true);
    }
    expect(img.parentElement?.parentElement).toBe(figure);
  });

  it("renders a mixed grid with a figure only for the captioned entry", () => {
    const { container } = renderGrid({
      images: [
        { src: "https://example.com/a.jpg", alt: "A", caption: "Cap A" },
        { src: "https://example.com/b.jpg", alt: "B" },
      ],
    });
    expect(container.querySelectorAll("figure")).toHaveLength(1);
    expect(container.querySelectorAll("img")).toHaveLength(2);
    const plainCell = container.querySelectorAll("div > div")[1] as HTMLElement;
    expect(plainCell.firstElementChild?.tagName).toBe("IMG");
  });

  it("tracks cells by image.src so a caption change keeps the same img element", () => {
    const { container, rerender } = renderGrid();
    const before = container.querySelectorAll("img")[1] as HTMLImageElement;
    rerender({
      images: [
        { src: "https://example.com/a.jpg", alt: "A", caption: "Now captioned" },
        { src: "https://example.com/b.jpg", alt: "B" },
      ],
    });
    const after = container.querySelectorAll("img")[1] as HTMLImageElement;
    expect(after).toBe(before);
  });

  it("rejects unsafe image sources through safeImageSrc", () => {
    const { container } = renderGrid({
      images: [
        { src: "javascript:alert(1)", alt: "bad" },
        { src: "data:text/html,<script>alert(1)</script>", caption: "bad" },
        { src: "https://example.com/a.jpg", alt: "good" },
      ],
    });
    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs).toHaveLength(3);
    expect(imgs[0].hasAttribute("src")).toBe(false);
    expect(imgs[1].hasAttribute("src")).toBe(false);
    expect(imgs[2].getAttribute("src")).toBe("https://example.com/a.jpg");
    expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
  });

  it("overrides every theme slot through the theme prop", () => {
    const gridImages = [
      { src: "https://example.com/a.jpg", alt: "A", caption: "Cap A" },
      { src: "https://example.com/b.jpg", alt: "B" },
    ];
    const result = render(<DecafImageGrid images={gridImages} />);
    const rerender = (theme?: DecafImageGridProps["theme"]) => {
      result.rerender(<DecafImageGrid images={gridImages} theme={theme} />);
    };
    expectThemeOverrideRendered<IImageGridTheme>({
      theme: imageGridTheme,
      rerender,
      container: result.container,
    });
  });

  it("defaults the loading attribute to lazy on captioned and plain cells and forwards eager", () => {
    const gridImages = [
      { src: "https://example.com/a.jpg", alt: "A", caption: "Cap A" },
      { src: "https://example.com/b.jpg", alt: "B" },
    ];
    const lazy = renderGrid({ images: gridImages });
    for (const img of Array.from(lazy.container.querySelectorAll("img"))) {
      expect(img.getAttribute("loading")).toBe("lazy");
    }
    const eager = renderGrid({ images: gridImages, loading: "eager" });
    for (const img of Array.from(eager.container.querySelectorAll("img"))) {
      expect(img.getAttribute("loading")).toBe("eager");
    }
  });
});
