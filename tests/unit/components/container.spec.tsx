/**
 * @module tests/unit/components/container.spec
 * @description Proves the `DecafContainer` contract: one container div with the base, size,
 * padding, flex, fullscreen and caller classes, every `ContainerSizes` slot, the theme override
 * helper and the ported `container.css` utilities.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafContainer,
  type DecafContainerProps,
} from "../../../src/lib/components/container/DecafContainer";
import {
  ContainerSizeClasses,
  ContainerVerticalPaddingClass,
  ContainerVerticalPaddingClasses,
  containerTheme,
  type ContainerSizes,
  type IContainerTheme,
} from "../../../src/lib/components/container/theme";

const SIZES: ContainerSizes[] = ["xsmall", "small", "large", "xlarge", "expand"];

function renderContainer(props: DecafContainerProps = {}) {
  const result = render(<DecafContainer {...props} />);
  const rerender = (next: DecafContainerProps = {}) =>
    result.rerender(<DecafContainer {...next} />);
  return { ...result, rerender };
}

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

describe("DecafContainer", () => {
  it("renders a single container div with the base and default classes", () => {
    const { container } = renderContainer();
    const divs = container.querySelectorAll("div");
    expect(divs).toHaveLength(1);
    const root = divs[0] as HTMLElement;
    expect(root.tagName).toBe("DIV");
    for (const token of [
      "dcf-container",
      "dcf-container-expand",
      "py-7.5",
      "dcf-flex",
      "dcf-flex-center",
    ]) {
      expect(root.classList.contains(token)).toBe(true);
    }
  });

  it("drops flex classes when flex is false", () => {
    const { container } = renderContainer({ flex: false });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("dcf-flex")).toBe(false);
    expect(
      Array.from(root.classList).some((name) => name.startsWith("dcf-flex-"))
    ).toBe(false);
  });

  it("applies another flex position", () => {
    const { container } = renderContainer({ position: "between" });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("dcf-flex")).toBe(true);
    expect(root.classList.contains("dcf-flex-between")).toBe(true);
  });

  it("applies the fullscreen utility when fullscreen is true", () => {
    const { container } = renderContainer({ fullscreen: true });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("min-h-screen")).toBe(true);
  });

  it("appends caller-supplied classes", () => {
    const { container } = renderContainer({ className: "my-custom-class" });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("my-custom-class")).toBe(true);
    expect(Array.from(root.classList).slice(-1)[0]).toBe("my-custom-class");
  });

  it("projects content inside the container", () => {
    renderContainer({
      children: <span data-testid="projected">Projected content</span>,
    });
    expect(screen.getByTestId("projected").textContent).toBe("Projected content");
    expect(screen.getByTestId("projected").parentElement?.classList.contains("dcf-container")).toBe(
      true
    );
  });

  it("walks every ContainerSizes size modifier and vertical padding slot from the theme", () => {
    const { container, rerender } = renderContainer();
    for (const size of SIZES) {
      rerender({ size });
      const root = container.firstElementChild as HTMLElement;
      expect(ContainerSizeClasses[size]).toBeDefined();
      for (const token of classTokens(ContainerSizeClasses[size] as string)) {
        expect(root.classList.contains(token)).toBe(true);
      }
    }
    for (const size of SIZES) {
      rerender({ verticalPadding: size });
      const root = container.firstElementChild as HTMLElement;
      for (const token of classTokens(ContainerVerticalPaddingClasses[size])) {
        expect(root.classList.contains(token)).toBe(true);
      }
    }
  });

  it("applies the selected size modifier", () => {
    const { container } = renderContainer({ size: "small" });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("dcf-container-small")).toBe(true);
    expect(root.classList.contains("dcf-container-expand")).toBe(false);
  });

  it("keeps the default max-width for sizes without a dedicated modifier", () => {
    const { container } = renderContainer({
      size: "medium" as unknown as ContainerSizes,
    });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("dcf-container")).toBe(true);
    expect(root.className).toContain("dcf-container ");
    expect(root.className).not.toContain("dcf-container-medium");
  });

  it("applies each vertical padding mode", () => {
    const { container, rerender } = renderContainer({ verticalPadding: true });
    let root = container.firstElementChild as HTMLElement;
    for (const token of classTokens(ContainerVerticalPaddingClass)) {
      expect(root.classList.contains(token)).toBe(true);
    }

    rerender({ verticalPadding: false });
    root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("py-3.75")).toBe(false);
    expect(
      Array.from(root.classList).some((name) => name.startsWith("py-"))
    ).toBe(false);

    rerender({ verticalPadding: "large" });
    root = container.firstElementChild as HTMLElement;
    for (const token of classTokens(ContainerVerticalPaddingClasses.large)) {
      expect(root.classList.contains(token)).toBe(true);
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafContainer />);
    const rerender = (theme?: DecafContainerProps["theme"]) => {
      result.rerender(<DecafContainer theme={theme} />);
    };
    expectThemeOverrideRendered<IContainerTheme>({
      theme: containerTheme,
      rerender,
      container: result.container,
    });
  });

  it("ships the for-angular container utilities without a palette declaration", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/container/container.css"),
      "utf8"
    );
    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toContain("--dcf-color-primary");
    expect(css).toContain(".dcf-container:not(.flex):not(.dcf-flex)");
    expect(css).toContain("display: flow-root");
    expect(css).toContain("box-sizing: content-box");
    expect(css).toContain("max-width: 1200px");
    expect(css).toContain("max-width: 750px");
    expect(css).toContain("max-width: 900px");
    expect(css).toContain("max-width: 1400px");
    expect(css).toContain("max-width: 1600px");
    expect(css).toContain("max-width: none");
    expect(css).toContain("@media (min-width: 640px)");
    expect(css).toContain("@media (min-width: 992px)");
    expect(css).not.toContain("$dcf-width");

    const story = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/container/DecafContainer.stories.tsx"),
      "utf8"
    );
    expect(story).toContain('import "./container.css"');
  });
});
