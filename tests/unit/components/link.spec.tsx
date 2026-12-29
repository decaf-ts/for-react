/**
 * @module tests/unit/components/link.spec
 * @description Proves the `DecafLink` contract: text and none modes, every color and size
 * slot, button mode delegation and size mapping, rel hardening, safeHref allowlisting,
 * disabled state semantics, dark palette class and theme overrides.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { DecafLink, type DecafLinkProps } from "../../../src/lib/link/DecafLink";
import { linkTheme, type LinkColor } from "../../../src/lib/link/theme";
import type { TextSize } from "../../../src/lib/text/theme";
import { buttonTheme } from "../../../src/lib/components/button/theme";

const COLORS: LinkColor[] = [
  "primary",
  "success",
  "error",
  "warning",
  "info",
  "light",
  "dark",
];
const SIZES: TextSize[] = ["none", "small", "medium", "large"];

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

function renderLink(props: DecafLinkProps = {}, media?: RgxMediaService) {
  const result = render(
    <RgxServicesProvider mediaService={media}>
      <DecafLink {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafLinkProps = {}) =>
    result.rerender(
      <RgxServicesProvider mediaService={media}>
        <DecafLink {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender };
}

describe("DecafLink", () => {
  it("renders text mode with the base underline color size state and className", () => {
    const { container } = renderLink({
      href: "/docs",
      color: "primary",
      size: "medium",
      className: "caller-x",
      children: "Docs",
    });
    const anchor = container.querySelector("a") as HTMLAnchorElement;
    expect(anchor).toBeTruthy();
    expect(anchor.getAttribute("href")).toBe("/docs");
    expect(anchor.textContent).toBe("Docs");
    const expected = [
      ...classTokens(linkTheme.base),
      ...classTokens(linkTheme.mode.text),
      ...classTokens(linkTheme.color.primary),
      ...classTokens(linkTheme.size.medium),
      ...classTokens(linkTheme.state.enabled),
      "caller-x",
    ];
    for (const token of expected) {
      expect(anchor.classList.contains(token)).toBe(true);
    }
    expect(Array.from(anchor.classList).slice(-1)[0]).toBe("caller-x");
  });

  it("renders none mode without visual color or underline classes", () => {
    const { container } = renderLink({
      mode: "none",
      color: "error",
      size: "large",
      className: "caller-x",
      href: "/docs",
      children: "Bare",
    });
    const anchor = container.querySelector("a") as HTMLAnchorElement;
    const expected = [
      ...classTokens(linkTheme.base),
      ...classTokens(linkTheme.mode.none),
      ...classTokens(linkTheme.state.enabled),
      "caller-x",
    ];
    for (const token of expected) {
      expect(anchor.classList.contains(token)).toBe(true);
    }
    for (const color of COLORS) {
      for (const token of classTokens(linkTheme.color[color])) {
        expect(anchor.classList.contains(token)).toBe(false);
      }
    }
    for (const size of SIZES) {
      for (const token of classTokens(linkTheme.size[size])) {
        expect(anchor.classList.contains(token)).toBe(false);
      }
    }
    expect(anchor.classList.contains(linkTheme.mode.text)).toBe(false);
    expect(anchor.classList.contains("underline")).toBe(false);
  });

  it("renders every LinkColor and TextSize slot from the link theme", () => {
    const { container, rerender } = renderLink({ href: "/docs", children: "Docs" });
    const anchor = () => container.querySelector("a") as HTMLAnchorElement;
    const baseTokens = classTokens(linkTheme.base);
    for (const token of [...baseTokens, ...classTokens(linkTheme.mode.text)]) {
      expect(anchor().classList.contains(token)).toBe(true);
    }
    for (const color of COLORS) {
      rerender({ href: "/docs", color, children: "Docs" });
      for (const token of classTokens(linkTheme.color[color])) {
        expect(anchor().classList.contains(token)).toBe(true);
      }
    }
    for (const size of SIZES) {
      rerender({ href: "/docs", size, children: "Docs" });
      for (const token of classTokens(linkTheme.size[size])) {
        expect(anchor().classList.contains(token)).toBe(true);
      }
    }
  });

  it("delegates button mode to DecafButton with the mapped size and rel", () => {
    const { container, rerender } = renderLink({
      mode: "button",
      href: "/docs",
      color: "success",
      target: "_blank",
      rel: "external",
      size: "small",
      children: "Docs",
    });
    expect(container.querySelector("button")).toBeNull();
    let anchor = () => container.querySelector("a") as HTMLAnchorElement;
    expect(anchor().getAttribute("href")).toBe("/docs");
    expect(anchor().getAttribute("target")).toBe("_blank");
    const rel = (anchor().getAttribute("rel") ?? "").split(/\s+/);
    expect(rel).toContain("external");
    expect(rel).toContain("noopener");
    expect(rel).toContain("noreferrer");
    for (const token of classTokens(buttonTheme.size.small)) {
      expect(anchor().classList.contains(token)).toBe(true);
    }
    for (const token of classTokens(buttonTheme.color.success.solid)) {
      expect(anchor().classList.contains(token)).toBe(true);
    }

    rerender({
      mode: "button",
      href: "/docs",
      color: "success",
      size: "large",
      children: "Docs",
    });
    for (const token of classTokens(buttonTheme.size.large)) {
      expect(anchor().classList.contains(token)).toBe(true);
    }

    for (const size of ["medium", "none"] as TextSize[]) {
      rerender({ mode: "button", href: "/docs", size, children: "Docs" });
      for (const token of classTokens(buttonTheme.size.default)) {
        expect(anchor().classList.contains(token)).toBe(true);
      }
      for (const token of classTokens(buttonTheme.size.small)) {
        expect(anchor().classList.contains(token)).toBe(false);
      }
      for (const token of classTokens(buttonTheme.size.large)) {
        expect(anchor().classList.contains(token)).toBe(false);
      }
    }

    rerender({ mode: "button", href: "/docs", disabled: true, children: "Docs" });
    expect(anchor().hasAttribute("href")).toBe(false);
    expect(anchor().getAttribute("aria-disabled")).toBe("true");
    expect(anchor().getAttribute("tabindex")).toBe("-1");
  });

  it("keeps rel safe for target _blank without duplicates and drops unsafe href schemes", () => {
    const { container, rerender } = renderLink({
      href: "https://example.com",
      target: "_blank",
      rel: "noopener custom",
      children: "Docs",
    });
    const anchor = () => container.querySelector("a") as HTMLAnchorElement;
    const rel = (anchor().getAttribute("rel") ?? "").split(/\s+/);
    expect(rel).toContain("noopener");
    expect(rel).toContain("noreferrer");
    expect(rel).toContain("custom");
    expect(new Set(rel).size).toBe(rel.length);

    for (const unsafe of [
      "javascript:alert(1)",
      "vbscript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
    ]) {
      rerender({ href: unsafe, children: "Docs" });
      expect(anchor().hasAttribute("href")).toBe(false);
      expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("vbscript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
    }

    rerender({ href: "/safe-path", target: "_blank", rel: undefined, children: "Docs" });
    expect(anchor().getAttribute("href")).toBe("/safe-path");
  });

  it("keeps disabled and enabled states accessible with href dropped and Enter prevented", () => {
    const { container, rerender } = renderLink({
      href: "/next",
      children: "Next",
    });
    let anchor = () => container.querySelector("a") as HTMLAnchorElement;
    expect(anchor().classList.contains(linkTheme.state.enabled)).toBe(true);
    expect(anchor().classList.contains("cursor-pointer")).toBe(true);
    expect(anchor().hasAttribute("aria-disabled")).toBe(false);
    expect(anchor().getAttribute("href")).toBe("/next");
    for (const token of classTokens(linkTheme.base)) {
      expect(anchor().classList.contains(token)).toBe(true);
    }
    expect(linkTheme.base).toContain("focus-visible:ring");

    rerender({ href: "/next", disabled: true, children: "Next" });
    anchor = () => container.querySelector("a") as HTMLAnchorElement;
    expect(anchor().hasAttribute("href")).toBe(false);
    expect(anchor().getAttribute("aria-disabled")).toBe("true");
    expect(anchor().getAttribute("tabindex")).toBe("-1");
    for (const token of classTokens(linkTheme.state.disabled)) {
      expect(anchor().classList.contains(token)).toBe(true);
    }
    expect(fireEvent.click(anchor())).toBe(false);
    expect(fireEvent.keyDown(anchor(), { key: "Enter" })).toBe(false);
  });

  it("adds the dark palette class on the root when the scheme is dark", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container } = renderLink({ href: "/docs", children: "Docs" }, media);
      const anchor = () => container.querySelector("a") as HTMLAnchorElement;
      expect(anchor().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(anchor().classList.contains("dcf-palette-dark")).toBe(true);
      await act(async () => {
        await media.setColorScheme("light");
      });
      expect(anchor().classList.contains("dcf-palette-dark")).toBe(false);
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
        <DecafLink href="/docs" size="medium">
          Docs
        </DecafLink>
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafLinkProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafLink href="/docs" size="medium" theme={theme}>
            Docs
          </DecafLink>
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered({
      theme: linkTheme,
      rerender,
      container: result.container,
    });
  });
});
