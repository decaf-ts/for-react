/**
 * @module tests/unit/components/badge.spec
 * @description Proves the `DecafBadge` contract: default and variant classes, `aria-live`,
 * content precedence, icon slots through `DecafIcon` and the sanitizer, theme walks and the
 * theme override helper.
 */
import React from "react";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import type { ElementFill } from "../../../src/lib/shared/types";
import { DecafBadge, type DecafBadgeProps } from "../../../src/lib/components/badge/DecafBadge";
import {
  badgeTheme,
  type BadgeColor,
  type BadgeShape,
  type BadgeSize,
  type IBadgeTheme,
} from "../../../src/lib/components/badge/theme";

const FILLS: ElementFill[] = ["clear", "outline", "light", "solid"];
const COLORS: BadgeColor[] = [
  "primary",
  "success",
  "error",
  "warning",
  "info",
  "light",
  "dark",
];
const SIZES: BadgeSize[] = ["small", "default", "large"];
const SHAPES: BadgeShape[] = ["circled", "rounded"];

function renderBadge(props: DecafBadgeProps = {}) {
  const result = render(<DecafBadge {...props} />);
  const rerender = (next: DecafBadgeProps = {}) => result.rerender(<DecafBadge {...next} />);
  return { ...result, rerender };
}

describe("DecafBadge", () => {
  it("renders a className wrapper around the badge span with the light primary default classes", () => {
    const { container } = renderBadge({ className: "shrink-0 tabular-nums", children: "Active" });
    const wrapper = container.firstElementChild as HTMLDivElement;
    const spans = container.querySelectorAll("span");
    const badge = container.querySelector("span") as HTMLSpanElement;
    expect(wrapper.tagName).toBe("DIV");
    expect(wrapper.className).toBe("shrink-0 tabular-nums");
    expect(spans).toHaveLength(1);
    expect(badge.parentElement).toBe(wrapper);
    expect(badge.textContent).toBe("Active");
    for (const token of [
      ...badgeTheme.base.split(/\s+/).filter(Boolean),
      ...badgeTheme.shape.circled.split(/\s+/).filter(Boolean),
      ...badgeTheme.size.default.split(/\s+/).filter(Boolean),
      ...badgeTheme.color.light.primary.split(/\s+/).filter(Boolean),
    ]) {
      expect(badge.classList.contains(token)).toBe(true);
    }
    expect(badge.classList.contains("shrink-0")).toBe(false);
  });

  it("omits aria-live unless ariaLive is set", () => {
    const { container, rerender } = renderBadge({ children: "Status" });
    const badge = container.querySelector("span") as HTMLSpanElement;
    expect(badge.hasAttribute("aria-live")).toBe(false);

    rerender({ ariaLive: "polite", children: "Status" });
    expect(container.querySelector("span")?.getAttribute("aria-live")).toBe("polite");
  });

  it("renders content instead of children", () => {
    const { container, rerender } = renderBadge({ children: "Child label" });
    expect(container.querySelector("span")?.textContent).toBe("Child label");

    rerender({ content: "Content label", children: "Child label" });
    expect(container.querySelector("span")?.textContent).toBe("Content label");
  });

  it("walks every fill and color pair from the badge theme", () => {
    const { container, rerender } = renderBadge({ children: "Label" });
    for (const fill of FILLS) {
      for (const color of COLORS) {
        rerender({ fill, color, children: "Label" });
        const badge = container.querySelector("span") as HTMLElement;
        for (const token of badgeTheme.color[fill][color].split(/\s+/).filter(Boolean)) {
          expect(badge.classList.contains(token)).toBe(true);
        }
      }
    }
  });

  it("renders every size and shape key from the theme", () => {
    const { container, rerender } = renderBadge({ children: "Label" });
    for (const size of SIZES) {
      rerender({ size, children: "Label" });
      const badge = container.querySelector("span") as HTMLElement;
      expect(badge.className).toContain(badgeTheme.size[size]);
    }
    for (const shape of SHAPES) {
      rerender({ shape, children: "Label" });
      const badge = container.querySelector("span") as HTMLElement;
      for (const token of badgeTheme.shape[shape].split(/\s+/).filter(Boolean)) {
        expect(badge.classList.contains(token)).toBe(true);
      }
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafBadge>Label</DecafBadge>);
    const rerender = (theme?: Partial<IBadgeTheme>) => {
      result.rerender(<DecafBadge theme={theme as never}>Label</DecafBadge>);
    };
    expectThemeOverrideRendered({
      theme: badgeTheme,
      rerender,
      container: result.container,
    });
  });

  it("renders a Tabler icon name through DecafIcon and inline svg through the sanitizer", () => {
    const { container, rerender } = renderBadge({
      startIcon: "check",
      endIcon: 'ti-close',
      children: "Done",
    });
    const badge = container.querySelector("span") as HTMLElement;
    const uses = Array.from(badge.querySelectorAll("use"));
    expect(uses).toHaveLength(2);
    expect(uses[0].getAttribute("href")).toBe("assets/icons-sprites.svg#tabler-check");
    expect(uses[1].getAttribute("href")).toBe("assets/icons-sprites.svg#tabler-close");
    for (const svg of Array.from(badge.querySelectorAll("svg"))) {
      expect(svg.getAttribute("width")).toBe("18");
    }

    const inlineSvg =
      '<svg class="inline-badge-icon" viewBox="0 0 24 24"><script>window.__badgeExecuted=true</script><circle cx="1" cy="1" r="1"/></svg>';
    rerender({
      startIcon: inlineSvg,
      endIcon: '<svg class="end-badge-icon" onerror="window.__badgeExecuted=true"><rect width="1" height="1"/></svg>',
      children: "Done",
    });
    const updated = container.querySelector("span") as HTMLElement;
    expect(updated.querySelector(".inline-badge-icon")).toBeTruthy();
    expect(updated.querySelector(".end-badge-icon")).toBeTruthy();
    expect(updated.querySelector("script")).toBeNull();
    expect(updated.innerHTML).not.toContain("onerror");
    expect(updated.innerHTML).not.toContain("__badgeExecuted");
  });

  describe("for-angular spec parity", () => {
    it("applies every fill and color and keeps the AA dark text pairing", () => {
      const { container, rerender } = renderBadge({ fill: "solid", children: "Label" });
      expect(container.querySelector("span")?.className).toContain("bg-primary-500");
      rerender({ fill: "outline", children: "Label" });
      expect(container.querySelector("span")?.className).toContain("border-primary-500");
      expect(container.querySelector("span")?.className).toContain("bg-transparent");
      rerender({ color: "success", children: "Label" });
      expect(container.querySelector("span")?.className).toContain("text-success-700");
      rerender({ size: "small", children: "Label" });
      expect(container.querySelector("span")?.className).toContain("text-theme-xs");
      rerender({ shape: "rounded", children: "Label" });
      const badge = container.querySelector("span") as HTMLElement;
      expect(badge.className).toContain("rounded-lg");
      expect(badge.className).not.toContain("rounded-full");

      const darkText: Partial<Record<BadgeColor, string>> = {
        primary: "dark:text-primary-300",
        success: "dark:text-success-600",
        error: "dark:text-error-400",
        warning: "dark:text-warning-600",
        info: "dark:text-secondary-light-400",
      };
      for (const fill of ["clear", "outline"] as const) {
        for (const [color, token] of Object.entries(darkText) as [BadgeColor, string][]) {
          expect(badgeTheme.color[fill][color].split(/\s+/)).toContain(token);
          rerender({ fill, color, children: "Label" });
          expect((container.querySelector("span") as HTMLElement).classList.contains(token)).toBe(
            true
          );
        }
      }
    });

    it("uses WCAG 2.2 AA contrast tokens for the light and solid variants", () => {
      const expectedTokens: Array<["light" | "solid", BadgeColor, string[]]> = [
        ["light", "success", ["bg-success-50", "text-success-700", "dark:bg-success-500/15", "dark:text-success-500"]],
        ["light", "warning", ["bg-warning-50", "text-warning-700", "dark:bg-warning-500/15", "dark:text-warning-400"]],
        ["solid", "success", ["bg-success-700", "text-white", "dark:text-white"]],
        ["solid", "error", ["bg-error-600", "text-white", "dark:text-white"]],
        ["solid", "warning", ["bg-warning-500", "text-gray-900", "dark:text-gray-900"]],
        ["solid", "light", ["bg-gray-200", "text-gray-800", "dark:bg-white/10", "dark:text-white"]],
      ];
      const { container, rerender } = renderBadge({ children: "Label" });
      for (const [fill, color, tokens] of expectedTokens) {
        rerender({ fill, color, children: "Label" });
        const badge = container.querySelector("span") as HTMLElement;
        for (const token of tokens) {
          expect(badge.classList.contains(token)).toBe(true);
        }
      }
    });

    it("accepts the contract-only handlers and events registries without changing the output", () => {
      const { container, rerender } = renderBadge({ children: "Label" });
      const plain = container.innerHTML;
      rerender({
        children: "Label",
        handlers: { click: () => undefined },
        events: { change: () => undefined },
      });
      expect(container.innerHTML).toBe(plain);
    });

    it("keeps the primary light fill on the passing dark text and adds no extra token when empty", () => {
      expect(badgeTheme.color.clear.primary).toBe(
        "bg-transparent text-primary-500 dark:text-primary-300"
      );
      expect(badgeTheme.color.light.primary.split(/\s+/)).toContain("dark:text-primary-300");
      expect(badgeTheme.color.light.primary.split(/\s+/)).not.toContain("dark:text-primary-400");
      const { container } = renderBadge({ children: "Label" });
      const badge = container.querySelector("span") as HTMLElement;
      const expected = `${badgeTheme.base} ${badgeTheme.shape.circled} ${badgeTheme.size.default} ${badgeTheme.color.light.primary}`;
      expect(badge.classList.length).toBe(expected.split(/\s+/).filter(Boolean).length);
      expect(badge.classList.contains("dark:text-primary-300")).toBe(true);
    });
  });
});
