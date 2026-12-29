/**
 * @module tests/unit/components/card-description.spec
 * @description Proves the `DecafCardDescription` contract: projected children fallback,
 * content precedence, sanitized HTML lines, benign formatting tags, XSS stripping, translation
 * following language changes, the verbatim case and the theme override helper.
 */
import React from "react";
import { act, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafCardDescription,
  type DecafCardDescriptionProps,
} from "../../../src/lib/components/card/DecafCardDescription";
import {
  cardDescriptionTheme,
  type ICardDescriptionTheme,
} from "../../../src/lib/components/card/theme";

const originalCache = I18nLoader.cache;

function renderDescription(
  props: DecafCardDescriptionProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const result = render(
    <RgxServicesProvider translateService={translate}>
      <DecafCardDescription {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafCardDescriptionProps = {}) =>
    result.rerender(
      <RgxServicesProvider translateService={translate}>
        <DecafCardDescription {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender, translate };
}

function paragraph(container: HTMLElement): HTMLElement {
  return container.querySelector("p") as HTMLElement;
}

function lineTexts(container: HTMLElement): string[] {
  return Array.from(paragraph(container).children).map(
    (element) => element.textContent ?? ""
  );
}

describe("DecafCardDescription", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { k: "hello <b>en</b>", k1: "one", k2: "two" },
      pt: { k: "ola <b>pt</b>", k1: "um", k2: "dois" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders projected content when content is empty", () => {
    const { container } = renderDescription({
      children: "Projected description text.",
    });
    expect(paragraph(container).textContent?.trim()).toBe("Projected description text.");
    expect(paragraph(container).className).toContain("font-normal");
  });

  it("content wins over projected content", () => {
    const { container } = renderDescription({
      content: "from input",
      children: "projected",
    });
    expect(paragraph(container).textContent?.trim()).toBe("from input");
    expect(paragraph(container).textContent).not.toContain("projected");
  });

  it("parses formatting tags", () => {
    const { container } = renderDescription({
      content: 'a <b>bold</b><br>b <a href="https://x.test">l</a>',
    });
    const p = paragraph(container);
    expect(p.querySelector("b")?.textContent).toBe("bold");
    expect(p.querySelector("br")).not.toBeNull();
    expect(p.querySelector("a")?.getAttribute("href")).toBe("https://x.test");
  });

  it("strips XSS payloads from the DOM and keeps harmless text", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const { container } = renderDescription({
      content:
        'before<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">x</a>' +
        '<iframe src="https://evil.test"></iframe><b style="background:url(javascript:alert(1))">s</b>after',
    });
    const p = paragraph(container);
    expect(p.querySelector("script")).toBeNull();
    expect(p.querySelector("iframe")).toBeNull();
    expect(p.querySelector("[onerror]")).toBeNull();
    expect(p.querySelector("[style]")).toBeNull();
    p.querySelectorAll("a").forEach((a) =>
      expect(a.getAttribute("href") ?? "").not.toMatch(/^\s*javascript:/i)
    );
    expect(p.textContent).toContain("before");
    expect(p.textContent).toContain("after");
    expect(p.textContent).toContain("s");
    warn.mockRestore();
  });

  it("translatable resolves the key and follows language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderDescription(
      { content: "k", translatable: true },
      translate
    );
    expect(paragraph(container).textContent).toBe("hello en");
    expect(paragraph(container).querySelector("b")).not.toBeNull();
    act(() => {
      translate.use("pt");
    });
    expect(paragraph(container).textContent).toBe("ola pt");
  });

  it("plain string renders a single line", () => {
    const { container } = renderDescription({ content: "one" });
    expect(lineTexts(container)).toEqual(["one"]);
  });

  it("array renders one line per item in order", () => {
    const { container } = renderDescription({ content: ["a", "b <b>x</b>", "c"] });
    expect(lineTexts(container)).toEqual(["a", "b x", "c"]);
    expect(paragraph(container).querySelector("p")).toBeNull();
  });

  it("neutralizes one malicious item and keeps the others", () => {
    const { container } = renderDescription({
      content: ["first", "<img src=x onerror=alert(1)>mid", "last"],
    });
    expect(paragraph(container).querySelector("[onerror]")).toBeNull();
    expect(lineTexts(container)).toEqual(["first", "mid", "last"]);
  });

  it("skips empty items and falls back to projection when none are left", () => {
    const { container, rerender } = renderDescription({
      content: ["a", "", "  ", "b"],
      children: "projected",
    });
    expect(lineTexts(container)).toEqual(["a", "b"]);

    rerender({ content: ["", " "], children: "projected" });
    expect(paragraph(container).textContent?.trim()).toBe("projected");
  });

  it("translatable array translates each key and follows language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderDescription(
      { content: ["k1", "k2"], translatable: true },
      translate
    );
    expect(lineTexts(container)).toEqual(["one", "two"]);
    act(() => {
      translate.use("pt");
    });
    expect(lineTexts(container)).toEqual(["um", "dois"]);
  });

  it("translatable false renders the key verbatim", () => {
    const { container } = renderDescription({ content: "k" });
    expect(paragraph(container).textContent).toBe("k");
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafCardDescription content="Text" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafCardDescriptionProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafCardDescription content="Text" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ICardDescriptionTheme>({
      theme: cardDescriptionTheme,
      rerender,
      container: result.container,
    });
  });
});
