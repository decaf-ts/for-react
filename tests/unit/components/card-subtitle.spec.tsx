/**
 * @module tests/unit/components/card-subtitle.spec
 * @description Proves the `DecafCardSubtitle` contract: the level-3 heading paragraph render
 * with base and caller classes and the theme override helper.
 */
import React from "react";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafCardSubtitle,
  type DecafCardSubtitleProps,
} from "../../../src/lib/components/card/DecafCardSubtitle";
import {
  cardSubtitleTheme,
  type ICardSubtitleTheme,
} from "../../../src/lib/components/card/theme";

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

describe("DecafCardSubtitle", () => {
  it("renders a paragraph role heading at aria level 3 with caller classes", () => {
    const { container } = render(
      <DecafCardSubtitle className="extra">Last 7 days</DecafCardSubtitle>
    );
    const paragraph = container.querySelector("p") as HTMLParagraphElement;
    expect(paragraph).toBeTruthy();
    expect(paragraph.getAttribute("role")).toBe("heading");
    expect(paragraph.getAttribute("aria-level")).toBe("3");
    expect(paragraph.textContent).toBe("Last 7 days");
    for (const token of [
      ...classTokens(cardSubtitleTheme.base),
      ...classTokens("extra"),
    ]) {
      expect(paragraph.classList.contains(token)).toBe(true);
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafCardSubtitle>Last 7 days</DecafCardSubtitle>);
    const rerender = (theme?: DecafCardSubtitleProps["theme"]) => {
      result.rerender(
        <DecafCardSubtitle theme={theme}>Last 7 days</DecafCardSubtitle>
      );
    };
    expectThemeOverrideRendered<ICardSubtitleTheme>({
      theme: cardSubtitleTheme,
      rerender,
      container: result.container,
    });
  });
});
