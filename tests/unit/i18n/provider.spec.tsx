import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import {
  RgxI18nProvider,
  useI18nLoaded,
  useTranslate,
} from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { DCF_LANG_STORAGE_KEY } from "../../../src/lib/utils/constants";

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

function Probe(): React.ReactElement {
  const loaded = useI18nLoaded();
  const t = useTranslate();
  return (
    <span data-testid="probe">
      {loaded ? "loaded" : "loading"}:{t("greeting")}
    </span>
  );
}

function loaderFor(loaded: string[]): I18nLoader {
  return {
    getTranslation: jest.fn(async (lang: string) => {
      loaded.push(lang);
      return { greeting: lang === "pt" ? "Olá" : "Hello" };
    }),
  } as unknown as I18nLoader;
}

describe("RgxI18nProvider", () => {
  let entries: Map<string, string>;

  beforeEach(async () => {
    entries = new Map();
    I18nLoader.enabled = true;
    I18nLoader.cache = {};
    await RgxStorage.initialize({ driver: memoryDriver(entries) });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("waits for the stored language before loading without selecting the default first", async () => {
    entries.set(DCF_LANG_STORAGE_KEY, "pt");
    const loaded: string[] = [];
    const loader = loaderFor(loaded);
    const service = new RgxTranslateService("en", "en");

    render(
      <RgxI18nProvider lang="en" service={service} loader={loader}>
        <Probe />
      </RgxI18nProvider>
    );

    await waitFor(() =>
      expect(screen.getByTestId("probe")).toHaveTextContent("loaded:Olá")
    );
    expect(loaded).toEqual(["pt"]);
    expect(service.getCurrentLang()).toBe("pt");
    expect(service.instant("greeting")).toBe("Olá");
  });

  it("keeps the stored language selected when its catalog fails", async () => {
    entries.set(DCF_LANG_STORAGE_KEY, "pt");
    const loaded: string[] = [];
    const loader = {
      getTranslation: jest.fn(async (lang: string) => {
        loaded.push(lang);
        throw new Error("Catalog unavailable");
      }),
    } as unknown as I18nLoader;
    const service = new RgxTranslateService("en", "en");

    render(
      <RgxI18nProvider lang="en" service={service} loader={loader}>
        <Probe />
      </RgxI18nProvider>
    );

    await waitFor(() =>
      expect(screen.getByTestId("probe")).toHaveTextContent("loaded:")
    );
    expect(loaded).toEqual(["pt"]);
    expect(service.getCurrentLang()).toBe("pt");
  });

  it.each(["missing", "unavailable"])(
    "uses the configured language when storage is %s",
    async (condition) => {
      if (condition === "unavailable") {
        jest
          .spyOn(RgxStorage, "get")
          .mockRejectedValue(new Error("Storage unavailable"));
      }
      const loaded: string[] = [];
      const loader = loaderFor(loaded);
      const service = new RgxTranslateService("pt", "en");

      render(
        <RgxI18nProvider lang="en" service={service} loader={loader}>
          <Probe />
        </RgxI18nProvider>
      );

      await waitFor(() =>
        expect(screen.getByTestId("probe")).toHaveTextContent("loaded:Hello")
      );
      expect(loaded).toEqual(["en"]);
      expect(service.getCurrentLang()).toBe("en");
    }
  );
});
