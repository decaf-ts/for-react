/**
 * @module tests/unit/components/card-title.spec
 * @description Proves the `DecafCardTitle` contract: the ARIA heading render, aria levels,
 * content translation following language changes, the verbatim case with children and the
 * theme override helper.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafCardTitle,
  type DecafCardTitleProps,
} from "../../../src/lib/components/card/DecafCardTitle";
import {
  cardTitleTheme,
  type ICardTitleTheme,
} from "../../../src/lib/components/card/theme";

const originalCache = I18nLoader.cache;

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

function renderTitle(
  props: DecafCardTitleProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const result = render(
    <RgxServicesProvider translateService={translate}>
      <DecafCardTitle {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafCardTitleProps = {}) =>
    result.rerender(
      <RgxServicesProvider translateService={translate}>
        <DecafCardTitle {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender, translate };
}

describe("DecafCardTitle", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "card.title.key": "Weekly report" },
      pt: { "card.title.key": "Relatório semanal" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders a div role heading with the default aria level and caller classes", () => {
    const { container } = renderTitle({ content: "Weekly report", className: "extra" });
    const heading = container.querySelector("div") as HTMLDivElement;
    expect(heading).toBeTruthy();
    expect(heading.getAttribute("role")).toBe("heading");
    expect(heading.getAttribute("aria-level")).toBe("1");
    expect(heading.textContent).toBe("Weekly report");
    for (const token of [
      ...classTokens(cardTitleTheme.base),
      ...classTokens("extra"),
    ]) {
      expect(heading.classList.contains(token)).toBe(true);
    }
  });

  it("keeps its bottom margin when it is the last child of a grid cell", () => {
    const overrideCss = fs.readFileSync(
      path.join(__dirname, "../../../src/assets/theme/overrides/react.scss"),
      "utf8"
    );
    expect(overrideCss).toContain(
      ".dcf-grid > * > :last-child[role=\"heading\"]"
    );
    expect(overrideCss).toContain("margin-bottom: revert-layer;");
    const gridCss = fs.readFileSync(
      path.join(__dirname, "../../../src/assets/theme/utils/grid.scss"),
      "utf8"
    );
    expect(gridCss).toContain(".dcf-grid > * > :last-child {\n  margin-bottom: 0;\n}");
    const { container } = renderTitle({ content: "Cell title" });
    const heading = container.querySelector("div[role='heading']") as HTMLDivElement;
    expect(heading.parentElement?.classList.contains("dcf-grid")).toBe(false);
  });

  it("applies the configured aria level", () => {
    const { container, rerender } = renderTitle({ content: "Title", ariaLevel: "2" });
    expect(container.querySelector("div")?.getAttribute("aria-level")).toBe("2");
    rerender({ content: "Title", ariaLevel: "4" });
    expect(container.querySelector("div")?.getAttribute("aria-level")).toBe("4");
  });

  it("translates content when translatable and follows language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderTitle(
      { content: "card.title.key", translatable: true },
      translate
    );
    expect(container.querySelector("div")?.textContent).toBe("Weekly report");
    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector("div")?.textContent).toBe("Relatório semanal");
  });

  it("renders content verbatim when translatable is false and keeps children", () => {
    const { container } = renderTitle({
      content: "card.title.key",
      translatable: false,
      children: <span className="extra-child">child</span>,
    });
    const heading = container.querySelector("div") as HTMLDivElement;
    expect(heading.textContent).toContain("card.title.key");
    expect(heading.textContent).toContain("child");
    expect(heading.querySelector(".extra-child")?.textContent).toBe("child");
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafCardTitle content="Title" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafCardTitleProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafCardTitle content="Title" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ICardTitleTheme>({
      theme: cardTitleTheme,
      rerender,
      container: result.container,
    });
  });
});
