/**
 * @module tests/unit/components/grid.spec
 * @description Proves the `DecafGrid` contract: one root element with the base, gap, match,
 * divider, bordered, childWidth and caller classes, the ref attachment, every gap value from the
 * shared vocabulary, the theme override and the ported `grid.css` utilities.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { LayoutGridGaps } from "@decaf-ts/ui-decorators";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafGrid,
  type DecafGridProps,
} from "../../../src/lib/components/layout/grid/DecafGrid";
import {
  gridTheme,
  type IGridTheme,
} from "../../../src/lib/components/layout/grid/theme";

function renderGrid(props: DecafGridProps = {}) {
  const result = render(<DecafGrid {...props} />);
  const rerender = (next: DecafGridProps = {}) =>
    result.rerender(<DecafGrid {...next} />);
  return { ...result, rerender };
}

const GAPS = Object.values(LayoutGridGaps);

describe("DecafGrid", () => {
  it("renders a single root with the base and default gap classes", () => {
    const { container } = renderGrid({ children: <span>Cell</span> });
    expect(container.children).toHaveLength(1);
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains(gridTheme.base)).toBe(true);
    expect(root.classList.contains("dcf-grid-small")).toBe(true);
    expect(Array.from(root.classList)).toEqual(["dcf-grid", "dcf-grid-small"]);
  });

  it("walks every gap value from the grid theme", () => {
    const { container, rerender } = renderGrid();
    for (const gap of GAPS) {
      rerender({ gap });
      const root = container.firstElementChild as HTMLElement;
      const gapClasses = Array.from(root.classList).filter((name) =>
        name.startsWith("dcf-grid-") && !["dcf-grid-match", "dcf-grid-divider", "dcf-grid-bordered"].includes(name)
      );
      expect([gap, gapClasses]).toEqual([gap, gap ? [`dcf-grid-${gap}`] : []]);
    }
  });

  it("applies the match divider bordered and childWidth modifiers", () => {
    const { container } = renderGrid({
      match: true,
      divider: true,
      bordered: true,
      childWidth: "1-3",
    });
    const root = container.firstElementChild as HTMLElement;
    for (const token of [
      "dcf-grid-match",
      "dcf-grid-divider",
      "dcf-grid-bordered",
      "dcf-child-width-1-3",
    ]) {
      expect(root.classList.contains(token)).toBe(true);
    }
  });

  it("drops the gap modifier when gap is empty", () => {
    const { container } = renderGrid({ gap: "" });
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe("dcf-grid");
    expect(root.className).not.toMatch(/dcf-grid-(small|medium|large|collapse)/);
  });

  it("appends caller classes and attaches the ref to the root", () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = renderGrid({ className: "extra-class", ref });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("extra-class")).toBe(true);
    expect(Array.from(root.classList).slice(-1)[0]).toBe("extra-class");
    expect(ref.current).toBe(root);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafGrid />);
    const rerender = (theme?: DecafGridProps["theme"]) => {
      result.rerender(<DecafGrid theme={theme} />);
    };
    expectThemeOverrideRendered<IGridTheme>({
      theme: gridTheme,
      rerender,
      container: result.container,
    });
  });

  it("ships the ported grid utilities without a palette declaration", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/assets/theme/utils/grid.scss"),
      "utf8"
    );
    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toMatch(/--dcf-color|--dcf-palette/);
    expect(css).toContain(".dcf-grid-margin");
    expect(css).toContain(".dcf-first-column");
    expect(css).toContain(".dcf-grid-match");
    expect(css).toContain(".dcf-grid-divider");
    expect(css).toContain("@media (min-width: $dcf-media-xl)");
    expect(css).toContain("$dcf-spacement-medium");
    expect(css).toContain("$dcf-spacement-small");
    expect(css).toContain("$dcf-spacement-large");
  });
});
