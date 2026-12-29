import React from "react";
import { act, render, screen } from "@testing-library/react";
import { translate, useTranslated } from "../../../src/lib/pipes/translate";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";

describe("translate pipe", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        greeting: "Hello {name}",
      },
    };
  });

  afterEach(() => {
    I18nLoader.enabled = true;
  });

  it("translate returns raw values when empty or disabled and delegates with params", () => {
    expect(translate("greeting", { name: "Ada" })).toBe("Hello Ada");
    expect(translate("missing")).toBe("missing");
    expect(translate("")).toBe("");
    expect(translate(null as unknown as string)).toBeNull();

    I18nLoader.enabled = false;
    expect(translate("greeting", { name: "Ada" })).toBe("greeting");
  });

  it("re-renders on a language change and delegates useTranslated", () => {
    I18nLoader.cache = {
      en: { greeting: "Hello {name}" },
      pt: { greeting: "Olá {name}" },
    };
    const service = new RgxTranslateService("en", "en");
    const Label = () => <span data-testid="label">{useTranslated("greeting", { name: "Ada" })}</span>;

    render(
      <RgxServicesProvider translateService={service}>
        <Label />
      </RgxServicesProvider>
    );

    expect(screen.getByTestId("label")).toHaveTextContent("Hello Ada");

    act(() => {
      service.use("pt");
    });

    expect(screen.getByTestId("label")).toHaveTextContent("Olá Ada");
  });
});
