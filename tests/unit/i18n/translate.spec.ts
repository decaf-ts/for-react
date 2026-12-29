import { translateFallback } from "../../../src/lib/i18n/agent-translate-fallback";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";

describe("RgxTranslateService", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        greeting: "Hello {name}",
        "component.pagination.page": "Page {0}",
        nested: { key: "Nested value" },
        tag: "Tag {0}",
      },
    };
  });

  it("resolves instant translate phrase and get with interpolation and key fallback", async () => {
    const service = new RgxTranslateService("en", "en");

    expect(service.instant("greeting", { name: "Alice" })).toBe("Hello Alice");
    expect(service.instant("nested.key")).toBe("Nested value");
    expect(service.instant("missing.key")).toBe("missing.key");

    await expect(service.translate("greeting", { name: "Bob" })).resolves.toBe(
      "Hello Bob"
    );
    await expect(service.translate("missing.key")).resolves.toBe(
      "missing.key"
    );
    await expect(service.phrase("greeting", { name: "Cara" })).resolves.toBe(
      "Hello Cara"
    );
    await expect(service.phrase("missing.key")).resolves.toBe("missing.key");
    await expect(service.get("greeting", { name: "Dan" })).resolves.toBe(
      "Hello Dan"
    );
    await expect(service.get(["greeting"])).resolves.toEqual({
      greeting: "Hello {name}",
    });
  });

  it("normalizes a string parameter and strips the literal undefined", () => {
    I18nLoader.cache["en"] = {
      ...I18nLoader.cache["en"],
      cursor: "Row undefined here",
    };
    const service = new RgxTranslateService("en", "en");

    expect(service.instant("component.pagination.page", "2")).toBe("Page 2");
    expect(service.instant("tag", { "0": undefined })).toBe("Tag ");
    expect(service.instant("cursor")).toBe("Row  here");
  });

  it("bumps the snapshot and notifies each subscriber once per change", () => {
    const service = new RgxTranslateService("en", "en");
    const first = jest.fn();
    const second = jest.fn();
    service.subscribe(first);
    service.subscribe(second);
    const initial = service.getSnapshot();

    service.use("pt");
    expect(service.getSnapshot()).toBe(initial + 1);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    service.use("pt");
    expect(service.getSnapshot()).toBe(initial + 1);

    service.setFallbackLang("fr");
    expect(service.getSnapshot()).toBe(initial + 2);
    expect(first).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledTimes(2);

    service.setCache("pt", { greeting: "Olá {name}" });
    expect(service.getSnapshot()).toBe(initial + 3);
    expect(first).toHaveBeenCalledTimes(3);
    expect(second).toHaveBeenCalledTimes(3);
  });

  it("resolves a missing key through the fallback language and english and reads the language cache", () => {
    I18nLoader.cache = {
      en: { onlyEn: "English value", shared: "English shared" },
      pt: { shared: "Português" },
      fr: { shared: "Français" },
    };
    const service = new RgxTranslateService("pt", "fr");

    expect(service.getCurrentLang()).toBe("pt");
    expect(service.instant("shared")).toBe("Português");
    expect(service.instant("onlyEn")).toBe("English value");
    expect(service.getOnCache()).toEqual({ shared: "Português" });
    expect(service.getOnCache("fr")).toEqual({ shared: "Français" });

    service.use("xx");
    expect(service.instant("shared")).toBe("Français");
  });
});

describe("translateFallback", () => {
  it("resolves the key through the translate service and falls back when missing", () => {
    const translate = {
      instant: jest.fn((key: string) =>
        key === "agent.title" ? "Translated title" : key
      ),
    };

    expect(translateFallback("agent.title", "Terminal", translate)).toBe(
      "Translated title"
    );
    expect(translateFallback("agent.missing", "Terminal", translate)).toBe(
      "Terminal"
    );
    expect(translateFallback("", "Terminal", translate)).toBe("Terminal");
    expect(translateFallback("agent.title", "Terminal")).toBe("Terminal");
  });

  it("returns the fallback for an undefined key without consulting the service", () => {
    const instant = jest.fn();
    expect(translateFallback(undefined, "Terminal", { instant })).toBe(
      "Terminal"
    );
    expect(instant).not.toHaveBeenCalled();
  });
});
