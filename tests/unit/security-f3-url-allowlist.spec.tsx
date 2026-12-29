/**
 * SAA-2140 F3 — URL scheme allowlist regression (for-react).
 *
 * Parent SAA-2139 routed navigation/image inputs through `safeHref` /
 * `safeImageSrc`: `http:`/`https:` and relative URLs pass unchanged, while
 * `javascript:`, non-image `data:` and other schemes are dropped before they
 * reach `window.open`, an anchor `href`, or an image `src`.
 */
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { DecafEmptyState } from "../../src/lib/components/empty-state/DecafEmptyState";
import { DecafCard } from "../../src/lib/components/card/DecafCard";
import { DecafImage } from "../../src/lib/components/image/DecafImage";
import { DecafButton } from "../../src/lib/components/button/DecafButton";
import { DecafLink } from "../../src/lib/link/DecafLink";
import { DecafLogo } from "../../src/lib/components/utils/logo/DecafLogo";
import { RgxServicesProvider } from "../../src/lib/services/RgxContext";
import { RgxRouterService } from "../../src/lib/services/RgxRouterService";

describe("[SAA-2140 F3] DecafEmptyState buttonLink allowlist", () => {
  function renderEmptyState(buttonLink: string) {
    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const result = render(
      <RgxServicesProvider routerService={router}>
        <DecafEmptyState title="Empty" buttonText="Go" buttonLink={buttonLink} />
      </RgxServicesProvider>
    );
    return { ...result, navigate };
  }

  it("allows safe DecafEmptyState buttonLink targets and blocks dangerous ones", () => {
    for (const buttonLink of [
      "https://example.test/next",
      "/relative-path",
      "docs/page",
    ]) {
      const { navigate, unmount } = renderEmptyState(buttonLink);
      fireEvent.click(screen.getByRole("button", { name: "Go" }));
      expect(navigate).toHaveBeenCalledWith(buttonLink);
      unmount();
    }
    for (const buttonLink of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
    ]) {
      const { navigate, unmount } = renderEmptyState(buttonLink);
      fireEvent.click(screen.getByRole("button", { name: "Go" }));
      expect(navigate).not.toHaveBeenCalled();
      unmount();
    }
  });
});

describe("[SAA-2140 F3] DecafCard href and image source allowlist", () => {
  it("binds allowed DecafCard href and image sources and drops unsafe ones", () => {
    for (const href of ["https://example.test/next", "/relative-path", "docs/page"]) {
      const { container, unmount } = render(<DecafCard href={href} title="T" />);
      expect(container.querySelector("a")?.getAttribute("href")).toBe(href);
      unmount();
    }
    for (const href of [
      "javascript:alert(document.domain)",
      "vbscript:alert(document.domain)",
      "data:text/html,<script>alert(document.domain)</script>",
    ]) {
      const { container, unmount } = render(<DecafCard href={href} title="T" />);
      expect(container.querySelector("a")?.hasAttribute("href")).toBe(false);
      expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("vbscript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
      unmount();
    }
    for (const image of [
      "https://example.test/pic.png",
      "/assets/pic.png",
      "data:image/png;base64,AAAA",
    ]) {
      const { container, unmount } = render(<DecafCard image={image} title="T" />);
      expect(container.querySelector("img")?.getAttribute("src")).toBe(image);
      unmount();
    }
    for (const image of [
      "javascript:alert(document.domain)",
      "data:text/html,<script>alert(document.domain)</script>",
    ]) {
      const { container, unmount } = render(<DecafCard image={image} title="T" />);
      expect(container.querySelector("img")).toBeNull();
      expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
      unmount();
    }
  });
});

describe("[SAA-2140 F3] DecafImage source allowlist", () => {
  it("binds allowed DecafImage sources and omits unsafe ones", () => {
    for (const src of [
      "https://example.test/pic.png",
      "/assets/pic.png",
      "data:image/png;base64,AAAA",
    ]) {
      const { container, unmount } = render(<DecafImage src={src} alt="Pic" />);
      expect(container.querySelector("img")?.getAttribute("src")).toBe(src);
      unmount();
    }
    for (const src of [
      "javascript:alert(document.domain)",
      "vbscript:alert(document.domain)",
      "data:text/html,<script>alert(document.domain)</script>",
    ]) {
      const { container, unmount } = render(<DecafImage src={src} alt="Pic" />);
      expect(container.querySelector("img")?.hasAttribute("src")).toBe(false);
      expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("vbscript:");
      expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
      unmount();
    }
  });
});

describe("[SAA-2140 F3] DecafButton href allowlist", () => {
  it.each([
    "https://example.test/next",
    "/relative-path",
    "docs/page",
  ])("binds the allowed href %s unchanged", (href) => {
    const { container } = render(<DecafButton href={href}>Go</DecafButton>);
    expect(container.querySelector("a")?.getAttribute("href")).toBe(href);
  });

  it.each([
    "javascript:alert(document.domain)",
    "vbscript:alert(document.domain)",
    "data:text/html,<script>alert(document.domain)</script>",
  ])("does not bind a dangerous href for %s", (href) => {
    const { container } = render(<DecafButton href={href}>Go</DecafButton>);
    expect(container.querySelector("a")?.hasAttribute("href")).toBe(false);
    expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("vbscript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
  });
});

describe("[SAA-2140 F3] DecafLink href allowlist", () => {
  it.each(["https://example.test/next", "/relative-path", "docs/page"])(
    "binds the allowed href %s unchanged",
    (href) => {
      const { container } = render(
        <DecafLink href={href}>Go</DecafLink>
      );
      expect(container.querySelector("a")?.getAttribute("href")).toBe(href);
    }
  );

  it.each([
    "javascript:alert(document.domain)",
    "vbscript:alert(document.domain)",
    "data:text/html,<script>alert(document.domain)</script>",
  ])("does not bind a dangerous href for %s", (href) => {
    const { container } = render(<DecafLink href={href}>Go</DecafLink>);
    expect(container.querySelector("a")?.hasAttribute("href")).toBe(false);
    expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("vbscript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
  });
});

describe("[SAA-2140 F3] DecafLogo image source allowlist", () => {
  it("binds the allowed image sources unchanged", () => {
    const { container } = render(
      <DecafLogo
        iconSrc="assets/images/custom-icon.svg"
        logoSrc="https://example.test/logo.svg"
        logoSrcDark="/assets/logo-dark.svg"
      />
    );
    expect(
      Array.from(container.querySelectorAll("img")).map((image) =>
        image.getAttribute("src")
      )
    ).toEqual([
      "assets/images/custom-icon.svg",
      "https://example.test/logo.svg",
      "/assets/logo-dark.svg",
    ]);
  });

  it.each([
    "javascript:alert(document.domain)",
    "vbscript:alert(document.domain)",
    "data:text/html,<script>alert(document.domain)</script>",
  ])("falls back to the built-in asset for an unsafe source %s", (src) => {
    const { container } = render(
      <DecafLogo iconSrc={src} logoSrc={src} logoSrcDark={src} />
    );
    expect(
      Array.from(container.querySelectorAll("img")).map((image) =>
        image.getAttribute("src")
      )
    ).toEqual([
      "assets/images/decaf-logo-icon.svg",
      "assets/images/decaf-logo.svg",
      "assets/images/decaf-logo-white.svg",
    ]);
    expect(container.innerHTML.toLowerCase()).not.toContain("javascript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("vbscript:");
    expect(container.innerHTML.toLowerCase()).not.toContain("data:text/html");
  });
});
