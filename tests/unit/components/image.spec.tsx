/**
 * @module tests/unit/components/image.spec
 * @description Proves the `DecafImage` contract: safe src, alt and className, wrapper and img
 * theme slots, fluid vs explicit width, the caption figure contract, unsafe source rejection
 * and the theme override helper.
 */
import React from "react";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafImage,
  type DecafImageProps,
} from "../../../src/lib/components/image/DecafImage";
import {
  imageTheme,
  type IImageTheme,
} from "../../../src/lib/components/image/theme";

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

function renderImage(props: DecafImageProps = { src: "https://example.com/image.jpg" }) {
  const result = render(<DecafImage {...props} />);
  const rerender = (next: DecafImageProps) =>
    result.rerender(<DecafImage {...next} />);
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

describe("DecafImage", () => {
  it("renders img with the safe src alt and className", () => {
    const { container } = renderImage({
      src: "https://example.com/image.jpg",
      alt: "Test alt",
      className: "extra-class",
    });
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute("src")).toBe("https://example.com/image.jpg");
    expect(img.getAttribute("alt")).toBe("Test alt");
    for (const token of classTokens("extra-class")) {
      expect(img.classList.contains(token)).toBe(true);
    }
  });

  it("renders the wrapper slot and fluid fallback and base rounding without width", () => {
    const { container } = renderImage();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.tagName).toBe("DIV");
    for (const token of classTokens(imageTheme.wrap)) {
      expect(wrapper.classList.contains(token)).toBe(true);
    }
    expectSlotRendered(container, `${imageTheme.imageFluid} ${imageTheme.imageBase}`);
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img.hasAttribute("width")).toBe(false);
  });

  it("renders the base rounding when an explicit width is set without the fluid class", () => {
    const { container } = renderImage({
      src: "https://example.com/image.jpg",
      width: 320,
    });
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("width")).toBe("320");
    for (const token of classTokens(imageTheme.imageBase)) {
      expect(img.classList.contains(token)).toBe(true);
    }
    for (const token of classTokens(imageTheme.imageFluid)) {
      expect(img.classList.contains(token)).toBe(false);
    }
  });

  it("renders no figure or figcaption without a caption", () => {
    const { container } = renderImage();
    expect(container.querySelector("figure")).toBeNull();
    expect(container.querySelector("figcaption")).toBeNull();
  });

  it("renders the figure and figcaption slots when a caption is set", () => {
    const { container } = renderImage({
      src: "https://example.com/image.jpg",
      alt: "Test alt",
      caption: "A caption",
    });
    const figure = container.querySelector("figure") as HTMLElement;
    expect(figure).toBeTruthy();
    for (const token of classTokens(imageTheme.figure)) {
      expect(figure.classList.contains(token)).toBe(true);
    }
    const wrapper = figure.querySelector("div") as HTMLElement;
    for (const token of classTokens(imageTheme.wrap)) {
      expect(wrapper.classList.contains(token)).toBe(true);
    }
    const figcaption = figure.querySelector("figcaption") as HTMLElement;
    expect(figcaption.textContent).toBe("A caption");
    for (const token of classTokens(imageTheme.figcaption)) {
      expect(figcaption.classList.contains(token)).toBe(true);
    }
    const img = figure.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("alt")).toBe("Test alt");
    expect(img.getAttribute("src")).toBe("https://example.com/image.jpg");
  });

  it("rejects unsafe image sources through safeImageSrc", () => {
    for (const src of [
      "javascript:alert(1)",
      "vbscript:msgbox(1)",
      "data:text/html,<script>alert(1)</script>",
    ]) {
      const { container, unmount } = renderImage({ src });
      const img = container.querySelector("img") as HTMLImageElement;
      expect(img.hasAttribute("src")).toBe(false);
      expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("vbscript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
      unmount();
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <DecafImage src="https://example.com/image.jpg" caption="Caption" />
    );
    const rerender = (theme?: DecafImageProps["theme"]) => {
      result.rerender(
        <DecafImage
          src="https://example.com/image.jpg"
          caption="Caption"
          theme={theme}
        />
      );
    };
    expectThemeOverrideRendered<IImageTheme>({
      theme: imageTheme,
      rerender,
      container: result.container,
    });
  });

  it("defaults the native loading attribute to lazy and forwards eager", () => {
    const lazy = renderImage({ src: "https://example.com/image.jpg" });
    expect(lazy.container.querySelector("img")?.getAttribute("loading")).toBe("lazy");
    const eager = renderImage({ src: "https://example.com/image.jpg", loading: "eager" });
    expect(eager.container.querySelector("img")?.getAttribute("loading")).toBe("eager");
  });
});
