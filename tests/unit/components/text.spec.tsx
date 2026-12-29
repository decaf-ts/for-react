/**
 * @module tests/unit/components/text.spec
 * @description Proves the `DecafText` contract: default classes and uid id, every color, size
 * and transform union key, content precedence, dark palette class and theme overrides.
 */
import React from "react";
import { act, render } from "@testing-library/react";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { DecafText, type DecafTextProps } from "../../../src/lib/text/DecafText";
import {
  textTheme,
  type TextColor,
  type TextSize,
  type TextTransform,
} from "../../../src/lib/text/theme";

const COLORS: TextColor[] = [
  "primary",
  "success",
  "error",
  "warning",
  "info",
  "light",
  "dark",
];
const SIZES: TextSize[] = ["none", "small", "medium", "large"];
const TRANSFORMS: TextTransform[] = ["none", "lowercase", "uppercase"];

const classTokens = (value: string): string[] => value.split(/\s+/).filter(Boolean);

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

function renderText(props: DecafTextProps = {}, media?: RgxMediaService) {
  const result = render(
    <RgxServicesProvider mediaService={media}>
      <DecafText {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafTextProps = {}) =>
    result.rerender(
      <RgxServicesProvider mediaService={media}>
        <DecafText {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender };
}

describe("DecafText", () => {
  it("renders a span with the default theme classes and the uid id", () => {
    const { container, rerender } = renderText({ uid: "txt-1", children: "Hello" });
    const span = container.querySelector("span") as HTMLSpanElement;
    expect(span).toBeTruthy();
    expect(span.textContent).toBe("Hello");
    expect(span.id).toBe("txt-1");
    expect(span.classList.contains(textTheme.base)).toBe(true);
    for (const token of classTokens(textTheme.color.primary)) {
      expect(span.classList.contains(token)).toBe(true);
    }
    expect(textTheme.size.none).toBe("");
    expect(textTheme.transform.none).toBe("");
    for (const size of ["small", "medium", "large"] as TextSize[]) {
      expect(span.classList.contains(textTheme.size[size])).toBe(false);
    }
    expect(span.classList.contains("lowercase")).toBe(false);
    expect(span.classList.contains("uppercase")).toBe(false);

    rerender({ children: "Hello" });
    expect(span.hasAttribute("id")).toBe(false);
  });

  it("renders every color size and transform slot from the text theme", () => {
    const { container, rerender } = renderText({ children: "Text" });
    const span = () => container.querySelector("span") as HTMLSpanElement;
    for (const color of COLORS) {
      rerender({ color, children: "Text" });
      for (const token of classTokens(textTheme.color[color])) {
        expect(span().classList.contains(token)).toBe(true);
      }
      for (const other of COLORS.filter((candidate) => candidate !== color)) {
        const expected = classTokens(textTheme.color[color]);
        const otherTokens = classTokens(textTheme.color[other]);
        expect(otherTokens.filter((token) => !expected.includes(token))).toEqual(
          otherTokens.filter((token) => !span().classList.contains(token))
        );
      }
    }
    for (const size of SIZES) {
      rerender({ size, children: "Text" });
      for (const token of classTokens(textTheme.size[size])) {
        expect(span().classList.contains(token)).toBe(true);
      }
      for (const other of SIZES.filter((candidate) => candidate !== size)) {
        for (const token of classTokens(textTheme.size[other])) {
          if (classTokens(textTheme.size[size]).includes(token)) continue;
          expect(span().classList.contains(token)).toBe(false);
        }
      }
    }
    for (const transform of TRANSFORMS) {
      rerender({ transform, children: "Text" });
      for (const token of classTokens(textTheme.transform[transform])) {
        expect(span().classList.contains(token)).toBe(true);
      }
      if (transform === "none") {
        expect(span().classList.contains("uppercase")).toBe(false);
        expect(span().classList.contains("lowercase")).toBe(false);
      }
    }
  });

  it("renders content instead of children", () => {
    const { container, rerender } = renderText({ children: "Child label" });
    expect(container.querySelector("span")?.textContent).toBe("Child label");

    rerender({ content: "Content label", children: "Child label" });
    expect(container.querySelector("span")?.textContent).toBe("Content label");
  });

  it("adds the dark palette class on the root and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderText({ children: "Text" }, media);
      const span = () => container.querySelector("span") as HTMLSpanElement;
      expect(span().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: false, children: "Text" });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(span().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: true, children: "Text" });
      expect(span().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafText size="medium" transform="uppercase">
          Text
        </DecafText>
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafTextProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafText size="medium" transform="uppercase" theme={theme}>
            Text
          </DecafText>
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered({
      theme: textTheme,
      rerender,
      container: result.container,
    });
  });
});
