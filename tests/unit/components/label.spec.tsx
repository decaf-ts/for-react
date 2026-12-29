/**
 * @module tests/unit/components/label.spec
 * @description Proves the `DecafLabel` contract: translated label text rendered as text,
 * `text` fallback, `for`/`htmlFor` handling, the required marker and theme slot, caller
 * classes, projected children, theme override, dark palette class and the R06 pattern files.
 */
import React from "react";
import { act, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafLabel,
  type DecafLabelProps,
} from "../../../src/lib/components/form-elements/label/DecafLabel";
import {
  labelTheme,
  type ILabelTheme,
} from "../../../src/lib/components/form-elements/label/theme";

const DEFAULT_LABEL_CLASSES =
  "mb-1.5 flex items-center text-sm font-medium text-gray-700 dark:text-gray-400";

function renderLabel(
  props: DecafLabelProps = {},
  services: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafLabelProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafLabel {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafLabelProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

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

describe("DecafLabel", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
  });

  it("renders label text from label or text as text never as markup", () => {
    const previousCache = I18nLoader.cache;
    I18nLoader.cache = {
      ...previousCache,
      en: {
        ...(previousCache.en ?? {}),
        "form.project_name": "Project name",
      },
    };
    try {
      const translate = new RgxTranslateService("en", "en");
      const { container, rerender } = renderLabel(
        { label: "<em>Project name</em>" },
        { translate }
      );
      const labelEl = container.querySelector("label") as HTMLLabelElement;
      expect(labelEl.textContent).toContain("<em>Project name</em>");
      expect(labelEl.querySelector("em")).toBeNull();

      rerender({ label: "form.project_name" });
      expect(labelEl.textContent).toContain("Project name");

      rerender({ text: "Fallback Label" });
      expect(labelEl.textContent).toContain("Fallback Label");
    } finally {
      I18nLoader.cache = previousCache;
    }
  });

  it("sets the htmlFor attribute when for is provided and omits it when empty", () => {
    const { container, rerender } = renderLabel({ for: "username-field" });
    const labelEl = container.querySelector("label") as HTMLLabelElement;
    expect(labelEl.getAttribute("for")).toBe("username-field");

    rerender({ for: "" });
    expect(labelEl.getAttribute("for")).toBeNull();
  });

  it("renders the required asterisk with the theme requiredMark slot and aria-hidden when required", () => {
    const { container, rerender } = renderLabel({ label: "Password" });
    const marker = () => container.querySelector("label span[aria-hidden='true']");
    expect(marker()).toBeNull();

    rerender({ label: "Password", required: true });
    const asterisk = marker() as HTMLElement;
    expect(asterisk).toBeTruthy();
    expect(asterisk.textContent).toBe("*");
    for (const token of labelTheme.requiredMark.split(" ")) {
      expect(asterisk.classList.contains(token)).toBe(true);
    }
  });

  it("applies className to the label element with the default classes", () => {
    const { container } = renderLabel({
      className: "custom-label-class",
      label: "Username",
    });
    const labelEl = container.querySelector("label") as HTMLLabelElement;
    for (const token of DEFAULT_LABEL_CLASSES.split(" ")) {
      expect(labelEl.classList.contains(token)).toBe(true);
    }
    expect(labelEl.classList.contains("custom-label-class")).toBe(true);
  });

  it("renders children beside the display label span", () => {
    const { container } = renderLabel(
      { label: "Project" },
      {}
    );
    expect(container.querySelector("label > span")?.textContent).toBe("Project");

    const projected = renderLabel({
      label: "Project",
      children: <span data-testid="projected">Projected Text</span>,
    });
    const labelEl = projected.container.querySelector("label") as HTMLElement;
    expect(labelEl.querySelector("[data-testid='projected']")?.textContent).toBe(
      "Projected Text"
    );
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafLabel label="Password" required />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<ILabelTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafLabel label="Password" required theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ILabelTheme>({
      theme: labelTheme,
      rerender,
      container: result.container,
    });
  });

  it("appends the dark palette class while the scheme is dark and enableDarkMode is true", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderLabel({ label: "Username" }, { media });
      const labelEl = () => container.querySelector("label") as HTMLElement;
      expect(labelEl().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ label: "Username", enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(labelEl().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ label: "Username", enableDarkMode: true });
      expect(labelEl().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });
});
