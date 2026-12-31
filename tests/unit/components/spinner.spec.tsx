/**
 * @module tests/unit/components/spinner.spec
 * @description Proves the `DecafSpinner` contract: status wrapper and hidden svg, translated
 * announcement and label override, every `ElementColor`, per-variant animation placement,
 * size presets and pixel sizing, stroke geometry, duration/paused styles, unknown-name
 * fallback, dark palette class and theme overrides.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import type { ElementColor } from "../../../src/lib/shared/types";
import { DecafSpinner, type DecafSpinnerProps } from "../../../src/lib/components/spinner/DecafSpinner";
import { spinnerTheme } from "../../../src/lib/components/spinner/theme";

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

function classTokens(theme: string): string[] {
  return theme.split(/\s+/).filter(Boolean);
}

function renderSpinner(
  props: DecafSpinnerProps = {},
  translate = new RgxTranslateService("en", "en"),
  media?: RgxMediaService
) {
  const result = render(
    <RgxServicesProvider translateService={translate} mediaService={media}>
      <DecafSpinner {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafSpinnerProps = {}) =>
    result.rerender(
      <RgxServicesProvider translateService={translate} mediaService={media}>
        <DecafSpinner {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender, translate };
}

describe("DecafSpinner", () => {
  it("ships the spinner CSS sheet with the svg block and dot delay rules", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/spinner/spinner.css"),
      "utf8"
    );
    expect(css).toContain(".dcf-spinner {");
    expect(css).toContain("line-height: 0;");
    expect(css).toContain(".dcf-spinner-svg");
    expect(css).toContain("display: block;");
    expect(css).toContain(".dcf-spinner-dot:nth-of-type(2)");
    expect(css).toContain("animation-delay: 150ms;");
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "component.spinner.loading": "Loading..." },
      pt: { "component.spinner.loading": "Carregando..." },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the crescent spinner inside a status wrapper with a hidden svg", () => {
    const { container } = renderSpinner();
    const wrapper = container.querySelector('div[role="status"]') as HTMLDivElement;
    const svg = container.querySelector("svg") as SVGElement;
    expect(wrapper).toBeTruthy();
    expect(wrapper.getAttribute("aria-live")).toBe("polite");
    for (const token of classTokens(spinnerTheme.base)) {
      expect(wrapper.classList.contains(token)).toBe(true);
    }
    expect(svg).toBeTruthy();
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".sr-only")?.textContent).toBe("Loading...");
  });

  it("renders every ElementColor from the spinner theme", () => {
    const { container, rerender } = renderSpinner();
    for (const color of COLORS) {
      rerender({ color });
      const wrapper = container.querySelector('div[role="status"]') as HTMLDivElement;
      for (const token of classTokens(spinnerTheme.color[color])) {
        expect([`color ${color}`, token, wrapper.classList.contains(token)]).toEqual([
          `color ${color}`,
          token,
          true,
        ]);
      }
    }
  });

  it("announces the translated catalog loading value by default and the label verbatim when set", () => {
    const { container, rerender } = renderSpinner();
    expect(container.querySelector(".sr-only")?.textContent).toBe("Loading...");

    rerender({ label: "Fetching records..." });
    expect(container.querySelector(".sr-only")?.textContent).toBe("Fetching records...");
  });

  it("follows a language change in the default announcement", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderSpinner({}, translate);
    expect(container.querySelector(".sr-only")?.textContent).toBe("Loading...");

    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector(".sr-only")?.textContent).toBe("Carregando...");
  });

  it("renders the crescent animation on the svg and a track circle with the accent arc", () => {
    const { container } = renderSpinner({ name: "crescent" });
    const svg = container.querySelector("svg") as SVGElement;
    expect((container.firstElementChild as HTMLElement).classList.contains("dcf-spinner")).toBe(true);
    expect(svg.classList.contains("dcf-spinner-svg")).toBe(true);
    expect(svg.classList.contains(spinnerTheme.variants.crescent)).toBe(true);
    expect(classTokens(spinnerTheme.svg).every((token) => svg.classList.contains(token))).toBe(true);
    expect(svg.querySelectorAll("circle")).toHaveLength(1);
    const track = svg.querySelector(".dcf-spinner-crescent-track") as SVGCircleElement;
    expect(track).toBeTruthy();
    for (const token of classTokens(spinnerTheme.crescentTrack)) {
      expect(track.classList.contains(token)).toBe(true);
    }
    expect(track.getAttribute("stroke")).toBe("currentColor");
    expect(track.getAttribute("stroke-width")).toBe("2");
    const arc = svg.querySelector("path") as SVGPathElement;
    expect(arc).toBeTruthy();
    expect(arc.getAttribute("stroke")).toBe("currentColor");
    expect(arc.getAttribute("stroke-width")).toBe("2");
    expect(arc.getAttribute("stroke-linecap")).toBe("round");
  });

  it("renders the dots animation on all three circles and the pulse animation on its circle", () => {
    const { container, rerender } = renderSpinner({ name: "dots" });
    const svg = container.querySelector("svg") as SVGElement;
    const dots = svg.querySelectorAll("circle.dcf-spinner-dot");
    expect(dots).toHaveLength(3);
    for (const dot of Array.from(dots)) {
      expect(dot.classList.contains(spinnerTheme.variants.dots)).toBe(true);
    }
    expect(svg.classList.contains(spinnerTheme.variants.dots)).toBe(false);

    rerender({ name: "pulse" });
    const pulseSvg = container.querySelector("svg") as SVGElement;
    const circle = pulseSvg.querySelector("circle") as SVGCircleElement;
    expect(circle.classList.contains(spinnerTheme.variants.pulse)).toBe(true);
    expect(pulseSvg.classList.contains(spinnerTheme.variants.pulse)).toBe(false);
  });

  it("falls back to crescent for an unknown name", () => {
    const { container } = renderSpinner({ name: "bubbles" as never });
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg.classList.contains(spinnerTheme.variants.crescent)).toBe(true);
    expect(svg.classList.contains(spinnerTheme.variants.dots)).toBe(false);
    expect(svg.classList.contains(spinnerTheme.variants.pulse)).toBe(false);
  });

  it("applies the size presets and numeric pixel sizes", () => {
    const { container, rerender } = renderSpinner();
    const wrapper = () => container.querySelector('div[role="status"]') as HTMLDivElement;
    for (const token of ["h-6", "w-6"]) expect(wrapper().classList.contains(token)).toBe(true);

    for (const size of ["small", "default", "large"] as const) {
      rerender({ size });
      for (const token of classTokens(spinnerTheme.size[size])) {
        expect(wrapper().classList.contains(token)).toBe(true);
      }
      for (const other of ["small", "default", "large"] as const) {
        if (other === size) continue;
        for (const token of classTokens(spinnerTheme.size[other])) {
          if (classTokens(spinnerTheme.size[size]).includes(token)) continue;
          expect(wrapper().classList.contains(token)).toBe(false);
        }
      }
    }

    rerender({ size: 40 });
    expect(wrapper().style.width).toBe("40px");
    expect(wrapper().style.height).toBe("40px");
    expect(Array.from(wrapper().classList).filter((token) => /^[hw]-/.test(token))).toEqual([]);
  });

  it("applies stroke to the crescent radius stroke width and dot radius", () => {
    const { container, rerender } = renderSpinner({ name: "crescent" });
    const svg = () => container.querySelector("svg") as SVGElement;
    expect(svg().querySelector(".dcf-spinner-crescent-track")?.getAttribute("stroke-width")).toBe("2");
    expect(svg().querySelector("path")?.getAttribute("stroke-width")).toBe("2");
    const defaultRadius = Number(svg().querySelector("circle")?.getAttribute("r"));
    expect(defaultRadius).toBe(10.5);

    rerender({ stroke: 4 });
    expect(svg().querySelector(".dcf-spinner-crescent-track")?.getAttribute("stroke-width")).toBe("4");
    expect(svg().querySelector("path")?.getAttribute("stroke-width")).toBe("4");
    expect(Number(svg().querySelector("circle")?.getAttribute("r"))).toBe(9.5);

    rerender({ name: "dots", stroke: 4 });
    const radii = Array.from(svg().querySelectorAll("circle")).map((circle) =>
      circle.getAttribute("r")
    );
    expect(radii).toEqual(["4", "4", "4"]);
  });

  it("applies duration and paused styles only on the animated elements", () => {
    const { container, rerender } = renderSpinner({ name: "crescent" });
    const wrapper = container.querySelector('div[role="status"]') as HTMLDivElement;
    const svg = () => container.querySelector("svg") as SVGElement;
    expect(svg().style.animationDuration).toBe("");
    expect(svg().style.animationPlayState).toBe("running");
    expect(wrapper.style.animationDuration).toBe("");
    expect(wrapper.style.animationPlayState).toBe("");
    expect((svg().querySelector("circle") as SVGElement).style.animationDuration).toBe("");

    rerender({ duration: 2500 });
    expect(svg().style.animationDuration).toBe("2500ms");
    expect((svg().querySelector("circle") as SVGElement).style.animationDuration).toBe("");

    rerender({ duration: 2500, paused: true });
    expect(svg().style.animationPlayState).toBe("paused");
    expect(wrapper.style.animationPlayState).toBe("");

    rerender({ name: "dots", duration: 2500, paused: true });
    expect(svg().style.animationDuration).toBe("");
    const dots = svg().querySelectorAll("circle.dcf-spinner-dot");
    for (const dot of Array.from(dots)) {
      expect((dot as SVGElement).style.animationDuration).toBe("2500ms");
      expect((dot as SVGElement).style.animationPlayState).toBe("paused");
    }

    rerender({ name: "pulse", paused: true });
    const circle = svg().querySelector("circle") as SVGElement;
    expect(circle.style.animationPlayState).toBe("paused");
    expect(svg().style.animationPlayState).toBe("");
  });

  it("adds the dark palette class on the root and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderSpinner({}, undefined, media);
      const wrapper = () => container.querySelector('div[role="status"]') as HTMLDivElement;
      expect(wrapper().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(wrapper().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: true });
      expect(wrapper().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const translate = new RgxTranslateService("en", "en");
    const result = render(
      <RgxServicesProvider translateService={translate}>
        <DecafSpinner />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafSpinnerProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider translateService={translate}>
          <DecafSpinner theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered({
      theme: spinnerTheme,
      rerender,
      container: result.container,
    });
  });
});
