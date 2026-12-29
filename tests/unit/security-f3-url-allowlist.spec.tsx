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
import { RgxEmptyState } from "../../src/lib/components/empty-state/RgxEmptyState";
import { DecafButton } from "../../src/lib/components/button/DecafButton";
import { DecafLink } from "../../src/lib/link/DecafLink";
import { DecafLogo } from "../../src/lib/components/utils/logo/DecafLogo";

describe("[SAA-2140 F3] RgxEmptyState buttonLink allowlist", () => {
  let openSpy: jest.SpyInstance;

  beforeEach(() => {
    openSpy = jest.spyOn(window, "open").mockImplementation(() => null);
  });

  afterEach(() => {
    openSpy.mockRestore();
  });

  function clickButton(buttonLink: string): void {
    render(
      <RgxEmptyState title="Empty" buttonText="Go" buttonLink={buttonLink} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
  }

  it.each(["https://example.test/next", "/relative-path", "docs/page"])(
    "opens the allowed target %s unchanged",
    (buttonLink) => {
      clickButton(buttonLink);
      expect(openSpy).toHaveBeenCalledWith(buttonLink, "_self");
    }
  );

  it.each([
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
  ])("does not open the blocked target %s", (buttonLink) => {
    clickButton(buttonLink);
    expect(openSpy).not.toHaveBeenCalled();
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
