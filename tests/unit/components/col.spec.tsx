/**
 * @module tests/unit/components/col.spec
 * @description Proves the `DecafCol` contract: width aliases and named breakpoints, the empty
 * width case, first, hidden and caller classes, the ref attachment, the theme override and the
 * ported `visibility.css` utilities.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafCol,
  type DecafColProps,
} from "../../../src/lib/components/layout/col/DecafCol";
import {
  ColBreakPointSuffix,
  colTheme,
  type IColTheme,
} from "../../../src/lib/components/layout/col/theme";

function renderCol(props: DecafColProps = {}) {
  const result = render(<DecafCol {...props} />);
  const rerender = (next: DecafColProps = {}) =>
    result.rerender(<DecafCol {...next} />);
  return { ...result, rerender };
}

describe("DecafCol", () => {
  it("maps width aliases and named breakpoints from the theme map", () => {
    const { container, rerender } = renderCol({ width: "half" });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("dcf-width-1-2@m")).toBe(true);

    rerender({ width: "full" });
    expect((container.firstElementChild as HTMLElement).classList.contains("dcf-width-1-1@m")).toBe(true);

    rerender({ width: "3-6" });
    expect((container.firstElementChild as HTMLElement).classList.contains("dcf-width-3-6@m")).toBe(true);

    for (const [breakpoint, suffix] of Object.entries(ColBreakPointSuffix)) {
      rerender({ width: "half", breakpoint });
      const col = container.firstElementChild as HTMLElement;
      expect([breakpoint, col.classList.contains(`dcf-width-1-2@${suffix}`)]).toEqual([
        breakpoint,
        true,
      ]);
    }

    rerender({ width: "half", breakpoint: "custom" });
    expect((container.firstElementChild as HTMLElement).classList.contains("dcf-width-1-2@custom")).toBe(true);
  });

  it("emits no width class without a width", () => {
    const { container } = renderCol({ width: "" });
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe(`${colTheme.base} dcf-col`.trim());
    expect(root.classList.contains("dcf-width-1-2@m")).toBe(false);
    expect(Array.from(root.classList).some((name) => name.startsWith("dcf-width-"))).toBe(false);
  });

  it("applies first and hidden classes and caller classes", () => {
    const { container } = renderCol({
      width: "half",
      first: true,
      hidden: true,
      className: "extra-class",
    });
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("dcf-first-column")).toBe(true);
    expect(root.classList.contains("dcf-hidden")).toBe(true);
    expect(root.classList.contains("extra-class")).toBe(true);
    expect(Array.from(root.classList).slice(-1)[0]).toBe("extra-class");
  });

  it("attaches the ref to the root", () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = renderCol({ width: "half", ref });
    expect(ref.current).toBe(container.firstElementChild);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafCol width="half" />);
    const rerender = (theme?: DecafColProps["theme"]) => {
      result.rerender(<DecafCol width="half" theme={theme} />);
    };
    expectThemeOverrideRendered<IColTheme>({
      theme: colTheme,
      rerender,
      container: result.container,
    });
  });

  it("ships the ported visibility utilities without a palette declaration", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/assets/theme/utils/visibility.scss"),
      "utf8"
    );
    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toMatch(/--dcf-color|--dcf-palette/);
    expect(css).toMatch(/\.dcf-hidden[\s\S]*display: none !important/);
    expect(css).toContain(".dcf-invisible");
    expect(css).toContain("@include hiddenOn($dcf-width-xs)");
    expect(css).toContain("@include visibleOn($dcf-width-2xl)");
  });
});
