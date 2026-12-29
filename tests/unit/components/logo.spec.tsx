/**
 * @module tests/unit/components/logo.spec
 * @description Proves the `DecafLogo` contract: stage CSS custom properties and fallbacks,
 * shared stage sizing, image dimensions, collapsed and expanded states, visibility-based
 * accessibility, title/subtitle rendering, alt resolution, `window.ENV.logo` source
 * resolution and safeImageSrc rejection, every theme slot, light/dark image swap, dark
 * palette class and theme overrides.
 */
import React from "react";
import { act, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafLogo,
  type DecafLogoProps,
} from "../../../src/lib/components/utils/logo/DecafLogo";
import { logoTheme } from "../../../src/lib/components/utils/logo/theme";

const DEFAULTS = [
  "assets/images/decaf-logo-icon.svg",
  "assets/images/decaf-logo.svg",
  "assets/images/decaf-logo-white.svg",
];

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

function renderLogo(props: DecafLogoProps = {}, media?: RgxMediaService) {
  const result = render(
    <RgxServicesProvider mediaService={media}>
      <DecafLogo {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafLogoProps = {}) =>
    result.rerender(
      <RgxServicesProvider mediaService={media}>
        <DecafLogo {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender };
}

describe("DecafLogo", () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).ENV;
  });

  const root = (container: HTMLElement): HTMLElement =>
    container.firstElementChild as HTMLElement;
  const icon = (container: HTMLElement): HTMLImageElement =>
    container.querySelector("img.dcf-logo-icon") as HTMLImageElement;
  const fullLogo = (container: HTMLElement): HTMLElement =>
    container.querySelector(".dcf-logo-full") as HTMLElement;
  const stack = (container: HTMLElement): HTMLElement =>
    fullLogo(container).parentElement as HTMLElement;
  const textBlock = (container: HTMLElement): HTMLElement =>
    container.querySelector(".dcf-logo-text") as HTMLElement;
  const images = (container: HTMLElement): HTMLImageElement[] =>
    Array.from(container.querySelectorAll("img"));
  const sources = (container: HTMLElement): Array<string | null> =>
    images(container).map((image) => image.getAttribute("src"));
  const exposed = (element: HTMLElement): boolean =>
    !element.classList.contains("invisible");
  const expectSlotRendered = (container: HTMLElement, classes: string): void => {
    const tokens = classTokens(classes);
    const elements = Array.from(container.querySelectorAll("*")) as HTMLElement[];
    const rendered = elements.find((element) =>
      tokens.every((token) => element.classList.contains(token))
    );
    expect([`slot not rendered: ${classes}`, !!rendered]).toEqual([
      `slot not rendered: ${classes}`,
      true,
    ]);
  };

  it("renders the root stage widths through CSS custom properties with the utility fallbacks", () => {
    const { container, rerender } = renderLogo();
    expect(root(container).style.getPropertyValue("--dcf-logo-icon-w")).toBe(
      "calc(var(--dcf-control-height) * 2 / 3)"
    );
    expect(root(container).style.getPropertyValue("--dcf-logo-logo-w")).toBe(
      "calc(var(--dcf-control-height) * 7 / 3)"
    );
    expect(root(container).classList.contains("relative")).toBe(true);
    expect(root(container).classList.contains("w-full")).toBe(true);

    rerender({ iconSize: "3rem", logoWidth: 150 });
    expect(root(container).style.getPropertyValue("--dcf-logo-icon-w")).toBe("3rem");
    expect(root(container).style.getPropertyValue("--dcf-logo-logo-w")).toBe("150px");
  });

  it("shares one stage sized by the collapsed and expanded slots", () => {
    const { container, rerender } = renderLogo({ collapsed: true });
    expect(stack(container)).toBeTruthy();
    expect(stack(container).classList.contains("w-(--dcf-logo-icon-w)")).toBe(true);
    expect(stack(container).classList.contains("group-hover:w-(--dcf-logo-logo-w)")).toBe(true);
    expect(
      stack(container).classList.contains("group-focus-within:w-(--dcf-logo-logo-w)")
    ).toBe(true);

    rerender({ collapsed: false });
    expect(stack(container).classList.contains("w-(--dcf-logo-logo-w)")).toBe(true);
    expect(stack(container).classList.contains("w-(--dcf-logo-icon-w)")).toBe(false);
  });

  it("applies CSS length and pixel dimensions to the images and custom properties", () => {
    const { container, rerender } = renderLogo();
    const [light, dark] = fullLogo(container).querySelectorAll("img");
    for (const image of [light, dark]) {
      expect(image.classList.contains("h-[calc(var(--dcf-control-height)*2/3)]")).toBe(true);
      expect(image.classList.contains("w-[calc(var(--dcf-control-height)*7/3)]")).toBe(true);
    }
    expect(
      icon(container).classList.contains("size-[calc(var(--dcf-control-height)*2/3)]")
    ).toBe(true);

    rerender({ logoWidth: 150, logoHeight: 69, iconSize: "2rem" });
    const [lightSized, darkSized] = fullLogo(container).querySelectorAll("img");
    for (const image of [lightSized, darkSized]) {
      expect(image.style.width).toBe("150px");
      expect(image.style.height).toBe("69px");
      expect(image.classList.contains("max-w-none")).toBe(true);
      expect(image.classList.contains("shrink-0")).toBe(true);
      expect(image.classList.contains("max-w-full")).toBe(false);
    }
    expect(icon(container).style.width).toBe("2rem");
    expect(icon(container).style.height).toBe("2rem");
    expect(root(container).style.getPropertyValue("--dcf-logo-icon-w")).toBe("2rem");
    expect(root(container).style.getPropertyValue("--dcf-logo-logo-w")).toBe("150px");
  });

  it("shows the centered icon while collapsed with the group reveal classes", () => {
    const { container } = renderLogo({
      collapsed: true,
      title: "Decaf App",
      subtitle: "v1.0.0",
    });
    expect(icon(container)).toBeTruthy();
    expect(icon(container).getAttribute("src")).toBe(DEFAULTS[0]);
    for (const token of [
      "visible",
      "opacity-100",
      "left-1/2",
      "-translate-x-1/2",
      "top-1/2",
      "-translate-y-1/2",
    ]) {
      expect(icon(container).classList.contains(token)).toBe(true);
    }
    expect(icon(container).classList.contains("invisible")).toBe(false);
    expect(icon(container).classList.contains("group-hover:invisible")).toBe(true);
    expect(icon(container).classList.contains("group-hover:opacity-0")).toBe(true);
    expect(icon(container).classList.contains("group-focus-within:invisible")).toBe(true);
    expect(icon(container).classList.contains("transition-[opacity,visibility]")).toBe(true);

    for (const element of [fullLogo(container), textBlock(container)]) {
      expect(element.classList.contains("invisible")).toBe(true);
      expect(element.classList.contains("opacity-0")).toBe(true);
      expect(element.classList.contains("[clip-path:inset(0_100%_0_0)]")).toBe(true);
      expect(element.classList.contains("group-hover:visible")).toBe(true);
      expect(element.classList.contains("group-hover:opacity-100")).toBe(true);
      expect(element.classList.contains("group-hover:[clip-path:inset(0_0_0_0)]")).toBe(true);
      expect(element.classList.contains("group-hover:delay-200")).toBe(true);
      expect(element.classList.contains("group-focus-within:visible")).toBe(true);
      expect(element.classList.contains("group-focus-within:[clip-path:inset(0_0_0_0)]")).toBe(
        true
      );
      expect(element.classList.contains("group-focus-within:delay-200")).toBe(true);
      expect(element.classList.contains("transition-[opacity,visibility,clip-path]")).toBe(true);
      expect(element.classList.contains("duration-150")).toBe(true);
      expect(element.classList.contains("ease-in-out")).toBe(true);
      expect(element.classList.contains("hidden")).toBe(false);
      expect(element.classList.contains("group-hover:flex")).toBe(false);
    }
    expect(textBlock(container).classList.contains("group-hover:ml-3")).toBe(true);
    expect(
      textBlock(container).classList.contains(
        "ml-[calc(var(--dcf-logo-logo-w)_-_var(--dcf-logo-icon-w)_+_0.75rem)]"
      )
    ).toBe(true);
  });

  it("swaps to the full logo and text block when expanded", () => {
    const { container } = renderLogo({ collapsed: false });
    for (const token of ["invisible", "opacity-0", "left-0", "top-1/2", "-translate-y-1/2"]) {
      expect(icon(container).classList.contains(token)).toBe(true);
    }
    expect(icon(container).classList.contains("visible")).toBe(false);
    expect(icon(container).classList.contains("group-hover:invisible")).toBe(false);
    expect(icon(container).classList.contains("transition-[opacity,visibility]")).toBe(true);

    for (const element of [fullLogo(container), textBlock(container)]) {
      expect(element.classList.contains("visible")).toBe(true);
      expect(element.classList.contains("opacity-100")).toBe(true);
      expect(element.classList.contains("[clip-path:inset(0_0_0_0)]")).toBe(true);
      expect(element.classList.contains("invisible")).toBe(false);
      expect(element.classList.contains("transition-[opacity,visibility,clip-path]")).toBe(true);
      expect(element.classList.contains("duration-150")).toBe(true);
      expect(element.classList.contains("ease-in-out")).toBe(true);
      expect(element.classList.contains("group-hover:invisible")).toBe(false);
    }
    expect(textBlock(container).classList.contains("ml-3")).toBe(true);
  });

  it("keeps one accessible image per state through visibility", () => {
    const { container, rerender } = renderLogo({ collapsed: true, title: "Decaf App" });
    expect(exposed(icon(container))).toBe(true);
    expect(exposed(fullLogo(container))).toBe(false);
    expect(exposed(textBlock(container))).toBe(false);

    rerender({ collapsed: false, title: "Decaf App" });
    expect(exposed(icon(container))).toBe(false);
    expect(exposed(fullLogo(container))).toBe(true);
    expect(exposed(textBlock(container))).toBe(true);

    const pair = fullLogo(container).querySelectorAll("img");
    expect(pair).toHaveLength(2);
    expect(pair[0].classList.contains("dark:hidden")).toBe(true);
    expect(pair[0].classList.contains("hidden")).toBe(false);
    expect(pair[1].classList.contains("hidden")).toBe(true);
    expect(pair[1].classList.contains("dark:block")).toBe(true);
  });

  it("renders the title and optional subtitle only when non-empty", () => {
    const { container, rerender } = renderLogo({ title: "Decaf App", subtitle: "v1.0.0" });
    expect(textBlock(container).textContent).toContain("Decaf App");
    expect(textBlock(container).textContent).toContain("v1.0.0");
    expect(textBlock(container).querySelectorAll("span")).toHaveLength(2);

    rerender({ title: "Decaf App" });
    expect(textBlock(container).querySelectorAll("span")).toHaveLength(1);
    expect(textBlock(container).textContent).toContain("Decaf App");

    rerender({ subtitle: "v1.0.0" });
    expect(textBlock(container).querySelectorAll("span")).toHaveLength(1);
    expect(textBlock(container).textContent).toContain("v1.0.0");

    rerender({});
    expect(textBlock(container).querySelectorAll("span")).toHaveLength(0);
  });

  it("uses the explicit alt independently from the title and preserves an empty alt", () => {
    const { container, rerender } = renderLogo({ title: "Brand name", alt: "Company logo" });
    expect(icon(container).getAttribute("alt")).toBe("Company logo");
    expect(
      Array.from(fullLogo(container).querySelectorAll("img")).map((image) =>
        image.getAttribute("alt")
      )
    ).toEqual(["Company logo", "Company logo"]);
    expect(textBlock(container).textContent).toContain("Brand name");

    rerender({ title: "Brand name", alt: "" });
    expect(icon(container).getAttribute("alt")).toBe("");
  });

  it("falls back to the title and then Logo for image alt text", () => {
    const { container, rerender } = renderLogo({ title: "Decaf App" });
    expect(icon(container).getAttribute("alt")).toBe("Decaf App");
    for (const image of images(container)) {
      expect(image.getAttribute("alt")).toBe("Decaf App");
    }

    rerender({ title: "" });
    expect(icon(container).getAttribute("alt")).toBe("Logo");
    for (const image of images(container)) {
      expect(image.getAttribute("alt")).toBe("Logo");
    }
  });

  it("prefers each input over the window ENV logo and falls back from srcDark to src", () => {
    (window as unknown as Record<string, unknown>).ENV = {
      logo: { icon: "env-icon.svg", src: "env-light.svg", srcDark: "env-dark.svg" },
    };
    const { container, rerender } = renderLogo();
    expect(sources(container)).toEqual(["env-icon.svg", "env-light.svg", "env-dark.svg"]);

    rerender({
      iconSrc: "in-icon.svg",
      logoSrc: "in-light.svg",
      logoSrcDark: "in-dark.svg",
    });
    expect(sources(container)).toEqual(["in-icon.svg", "in-light.svg", "in-dark.svg"]);

    rerender({ iconSrc: undefined, logoSrc: undefined, logoSrcDark: undefined });
    expect(sources(container)).toEqual(["env-icon.svg", "env-light.svg", "env-dark.svg"]);

    (window as unknown as Record<string, unknown>).ENV = {
      logo: { icon: "env-icon.svg", src: "env-light.svg" },
    };
    rerender({});
    expect(sources(container)).toEqual(["env-icon.svg", "env-light.svg", "env-light.svg"]);

    (window as unknown as Record<string, unknown>).ENV = { logo: { icon: "env-icon.svg" } };
    rerender({});
    expect(sources(container)).toEqual(["env-icon.svg", DEFAULTS[1], DEFAULTS[2]]);
  });

  it("ignores empty strings in the window ENV logo", () => {
    (window as unknown as Record<string, unknown>).ENV = {
      logo: { icon: "", src: "", srcDark: "" },
    };
    const { container } = renderLogo();
    expect(sources(container)).toEqual(DEFAULTS);
  });

  it("keeps the built-in paths without a window ENV logo", () => {
    const { container } = renderLogo();
    expect(sources(container)).toEqual(DEFAULTS);
  });

  it("rejects unsafe image URLs with safeImageSrc and falls back to the built-in asset", () => {
    (window as unknown as Record<string, unknown>).ENV = {
      logo: { icon: "javascript:alert(1)", src: "vbscript:alert(1)" },
    };
    const { container, rerender } = renderLogo({
      iconSrc: "javascript:alert(1)",
      logoSrc: "vbscript:alert(1)",
      logoSrcDark: "data:text/html,<script>alert(1)</script>",
    });
    expect(sources(container)).toEqual(DEFAULTS);
    expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("vbscript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");

    rerender({
      iconSrc: "assets/images/custom-icon.svg",
      logoSrc: "/custom-light.svg",
    });
    expect(sources(container)).toEqual([
      "assets/images/custom-icon.svg",
      "/custom-light.svg",
      DEFAULTS[2],
    ]);
  });

  it("renders every logo theme slot and the light and dark image swap", () => {
    const { container, rerender } = renderLogo({ title: "Brand", subtitle: "Tagline" });
    for (const customSize of [false, true]) {
      rerender({
        title: "Brand",
        subtitle: "Tagline",
        logoWidth: customSize ? 150 : undefined,
        logoHeight: customSize ? 69 : undefined,
      });
      for (const collapsed of [true, false]) {
        rerender({
          title: "Brand",
          subtitle: "Tagline",
          collapsed,
          logoWidth: customSize ? 150 : undefined,
          logoHeight: customSize ? 69 : undefined,
        });
        const stateSlots = collapsed
          ? [
              logoTheme.iconCollapsed,
              logoTheme.stackCollapsed,
              logoTheme.fullCollapsed,
              logoTheme.textCollapsed,
            ]
          : [
              logoTheme.iconExpanded,
              logoTheme.stackExpanded,
              logoTheme.fullExpanded,
              logoTheme.textExpanded,
            ];
        const imageSlots = customSize
          ? [logoTheme.logoLightSized, logoTheme.logoDarkSized]
          : [logoTheme.logoLight, logoTheme.logoDark];
        for (const classes of [
          logoTheme.root,
          ...imageSlots,
          logoTheme.title,
          logoTheme.subtitle,
          ...stateSlots,
        ]) {
          expectSlotRendered(container, classes);
        }
      }
    }

    rerender({ title: "Brand" });
    const pair = fullLogo(container).querySelectorAll("img");
    expect(pair).toHaveLength(2);
    expect(pair[0].getAttribute("src")).toBe(DEFAULTS[1]);
    expect(pair[0].classList.contains("dark:hidden")).toBe(true);
    expect(pair[1].getAttribute("src")).toBe(DEFAULTS[2]);
    expect(pair[1].classList.contains("hidden")).toBe(true);
    expect(pair[1].classList.contains("dark:block")).toBe(true);
  });

  it("adds the dark palette class on the root when the scheme is dark", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container } = renderLogo({ title: "Brand" }, media);
      expect(root(container).classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root(container).classList.contains("dcf-palette-dark")).toBe(true);
      await act(async () => {
        await media.setColorScheme("light");
      });
      expect(root(container).classList.contains("dcf-palette-dark")).toBe(false);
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
        <DecafLogo title="Brand" subtitle="Tagline" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafLogoProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafLogo title="Brand" subtitle="Tagline" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered({
      theme: logoTheme,
      rerender,
      container: result.container,
    });
  });
});
