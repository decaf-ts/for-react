/**
 * @module tests/unit/components/skeleton.spec
 * @description Proves the `DecafSkeleton` contract: status wrapper and hidden shapes, the three
 * shapes and line clamping, dimension normalization, animation toggle, translated label and
 * override, theme override, registration and theme parity with for-angular.
 */
import React from "react";
import { act, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { DecafSkeleton, type DecafSkeletonProps } from "../../../src/lib/components/skeleton/DecafSkeleton";
import { skeletonLoadingKey, skeletonTheme } from "../../../src/lib/components/skeleton/theme";
import {
  skeletonLoadingKey as referenceSkeletonLoadingKey,
  skeletonTheme as referenceSkeletonTheme,
} from "../../../../for-angular/src/lib/components/skeleton/theme";

const originalCache = I18nLoader.cache;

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

function renderSkeleton(
  props: DecafSkeletonProps = {},
  media?: RgxMediaService
) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafSkeletonProps) => (
    <RgxServicesProvider translateService={translate} mediaService={media}>
      <DecafSkeleton {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafSkeletonProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

describe("DecafSkeleton", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = { en: { "component.skeleton.loading": "Loading..." } };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("matches the for-angular skeleton theme and loading key", () => {
    expect(skeletonTheme).toEqual(referenceSkeletonTheme);
    expect(skeletonLoadingKey).toEqual(referenceSkeletonLoadingKey);
    expect(skeletonLoadingKey).toBe("component.skeleton.loading");
  });

  it("renders a status wrapper with one hidden text bar and translated announcement", () => {
    const { container } = renderSkeleton();
    const wrapper = container.querySelector('[role="status"]') as HTMLElement;
    expect(wrapper).toBeTruthy();
    expect(wrapper.getAttribute("aria-live")).toBe("polite");
    expect(wrapper.getAttribute("aria-busy")).toBe("true");
    expect(wrapper.className).toContain("flex flex-col gap-2");
    const bars = wrapper.querySelectorAll("span[aria-hidden='true']");
    expect(bars).toHaveLength(1);
    expect(bars[0].className).toContain("bg-gray-200");
    expect(bars[0].className).toContain("animate-pulse");
    expect(bars[0].className).toContain("motion-reduce:animate-none");
    expect(wrapper.querySelector(".sr-only")?.textContent).toBe("Loading...");
  });

  it("renders one bar per text line", () => {
    const { container } = renderSkeleton({ lines: 3 });
    expect(container.querySelectorAll("span[aria-hidden='true']")).toHaveLength(3);
  });

  it("clamps invalid lines for the text shape", () => {
    for (const lines of [0, -2, 1.9, Number.NaN]) {
      const { container, unmount } = renderSkeleton({ lines });
      const expected = Number.isFinite(lines) ? Math.max(1, Math.floor(lines)) : 1;
      expect(container.querySelectorAll("span[aria-hidden='true']")).toHaveLength(expected);
      unmount();
    }
  });

  it("renders a single shape for rect and circle and falls back to text on unknown shapes", () => {
    const rect = renderSkeleton({ shape: "rect", lines: 4 });
    expect(rect.container.querySelectorAll("span[aria-hidden='true']")).toHaveLength(1);
    expect(
      rect.container.querySelector("span[aria-hidden='true']")?.className
    ).toContain("rounded-md");

    const circle = renderSkeleton({ shape: "circle", lines: 4 });
    expect(circle.container.querySelectorAll("span[aria-hidden='true']")).toHaveLength(1);
    expect(
      circle.container.querySelector("span[aria-hidden='true']")?.className
    ).toContain("rounded-full");

    const unknown = renderSkeleton({ shape: "weird" as never });
    expect(
      unknown.container.querySelector("span[aria-hidden='true']")?.className
    ).toContain("w-full");
  });

  it("forwards aria-hidden to the status wrapper", () => {
    const { container } = renderSkeleton({ "aria-hidden": "true" });
    const wrapper = container.querySelector('[role="status"]') as HTMLElement;
    expect(wrapper.getAttribute("aria-hidden")).toBe("true");
    const plain = renderSkeleton();
    expect(
      plain.container.querySelector('[role="status"]')?.getAttribute("aria-hidden")
    ).toBeNull();
  });

  it("normalizes numeric and string dimensions and drops blank values", () => {
    const { container } = renderSkeleton({ width: 120, height: "3rem" });
    const bar = container.querySelector("span[aria-hidden='true']") as HTMLElement;
    expect(bar.style.width).toBe("120px");
    expect(bar.style.height).toBe("3rem");

    const blank = renderSkeleton({ width: "  ", height: Number.NaN });
    const blankBar = blank.container.querySelector("span[aria-hidden='true']") as HTMLElement;
    expect(blankBar.style.width).toBe("");
    expect(blankBar.style.height).toBe("");
  });

  it("drops the animation classes when animated is false", () => {
    const { container } = renderSkeleton({ animated: false });
    const bar = container.querySelector("span[aria-hidden='true']") as HTMLElement;
    expect(bar.className).not.toContain("animate-pulse");
    expect(bar.className).not.toContain("motion-reduce:animate-none");
  });

  it("uses the explicit label over the translated catalog key", () => {
    const { container } = renderSkeleton({ label: "Fetching..." });
    expect(container.querySelector(".sr-only")?.textContent).toBe("Fetching...");
  });

  it("applies the dark palette class and className on the wrapper", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderSkeleton({ className: "w-64" }, media);
      const wrapper = () => container.querySelector('[role="status"]') as HTMLElement;
      expect(wrapper().className).toContain("w-64");
      expect(wrapper().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ className: "w-64", enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(wrapper().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ className: "w-64", enableDarkMode: true });
      expect(wrapper().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("renders a theme override", () => {
    const base: DecafSkeletonProps = {};
    const view = renderSkeleton(base);
    expectThemeOverrideRendered({
      theme: skeletonTheme,
      container: view.container,
      rerender: (theme) => view.rerender({ theme }),
    });
  });
});
