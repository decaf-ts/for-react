/**
 * @module tests/unit/components/card-meta.spec
 * @description Proves the `DecafCardMeta` contract: the span render with base and caller
 * classes and the theme override helper.
 */
import React from "react";
import { render } from "@testing-library/react";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafCardMeta,
  type DecafCardMetaProps,
} from "../../../src/lib/components/card/DecafCardMeta";
import {
  cardMetaTheme,
  type ICardMetaTheme,
} from "../../../src/lib/components/card/theme";

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

describe("DecafCardMeta", () => {
  it("renders a span with the base classes and caller classes", () => {
    const { container } = render(
      <DecafCardMeta className="extra">Task</DecafCardMeta>
    );
    const span = container.querySelector("span") as HTMLSpanElement;
    expect(span).toBeTruthy();
    expect(span.textContent).toBe("Task");
    for (const token of [
      ...classTokens(cardMetaTheme.base),
      ...classTokens("extra"),
    ]) {
      expect(span.classList.contains(token)).toBe(true);
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(<DecafCardMeta>Task</DecafCardMeta>);
    const rerender = (theme?: DecafCardMetaProps["theme"]) => {
      result.rerender(<DecafCardMeta theme={theme}>Task</DecafCardMeta>);
    };
    expectThemeOverrideRendered<ICardMetaTheme>({
      theme: cardMetaTheme,
      rerender,
      container: result.container,
    });
  });
});
