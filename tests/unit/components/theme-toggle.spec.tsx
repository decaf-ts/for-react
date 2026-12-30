/**
 * @module tests/unit/components/theme-toggle.spec
 * @description Proves the `DecafThemeToggleButton` contract: folder, theme parity, story and
 * override, light/dark icon names with translated aria label, click toggling the media service
 * theme, borders/fill/theme override and `--dcf-control-height` sizing.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafThemeToggleButton,
  type DecafThemeToggleButtonProps,
} from "../../../src/lib/components/utils/theme-toggle/DecafThemeToggleButton";
import { themeToggleTheme } from "../../../src/lib/components/utils/theme-toggle/theme";
import { buttonTheme } from "../../../src/lib/components/button/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "ab55080e";
const originalCache = I18nLoader.cache;

function loadReference(relativePath: string): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  ).replace(/^import\s+.*;\s*$/gm, "");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const exportsObj: Record<string, unknown> = {};
  const moduleObj = { exports: exportsObj };
  new Function("exports", "require", "module", js)(
    exportsObj,
    () => ({}),
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function localStorageDriver() {
  return {
    get: async (key: string) => localStorage.getItem(key),
    set: async (key: string, value: string) => {
      localStorage.setItem(key, value);
    },
    remove: async (key: string) => {
      localStorage.removeItem(key);
    },
    clear: async () => {
      localStorage.clear();
    },
  };
}

function renderToggle(
  props: DecafThemeToggleButtonProps = {},
  media = new RgxMediaService(),
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafThemeToggleButtonProps) => (
    <RgxServicesProvider translateService={translate} mediaService={media}>
      <DecafThemeToggleButton {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafThemeToggleButtonProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, media, translate };
}

describe("DecafThemeToggleButton", () => {
  beforeEach(async () => {
    localStorage.clear();
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.theme_toggle.to_light": "Switch to light mode",
        "component.theme_toggle.to_dark": "Switch to dark mode",
      },
      pt: {
        "component.theme_toggle.to_light": "Mudar para modo claro",
        "component.theme_toggle.to_dark": "Mudar para modo escuro",
      },
    };
    await RgxStorage.initialize({ driver: localStorageDriver() });
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the configured light and dark icon names for each theme and the translated aria label", async () => {
    const media = new RgxMediaService();
    await act(async () => {
      await media.setColorScheme("light");
    });
    const { container, rerender } = renderToggle(
      { lightIcon: "sun", darkIcon: "moon" },
      media
    );
    const trigger = () =>
      container.querySelector("button[aria-label]") as HTMLButtonElement;
    expect(trigger().getAttribute("aria-label")).toBe("Switch to dark mode");
    expect(container.querySelector("svg.tabler-icon-sun")).toBeTruthy();

    await act(async () => {
      await media.setColorScheme("dark");
    });
    rerender({ lightIcon: "sun", darkIcon: "moon" });
    expect(trigger().getAttribute("aria-label")).toBe("Switch to light mode");
    expect(container.querySelector("svg.tabler-icon-moon")).toBeTruthy();

    rerender({ lightIcon: "moon", darkIcon: "sun" });
    expect(container.querySelector("svg.tabler-icon-sun")).toBeTruthy();
  });

  it("toggles the media service theme when clicked", async () => {
    const media = new RgxMediaService();
    await act(async () => {
      await media.setColorScheme("light");
    });
    const toggleSpy = jest.spyOn(media, "toggleDarkMode");
    const { container } = renderToggle({}, media);
    const trigger = container.querySelector(
      "button[aria-label]"
    ) as HTMLButtonElement;
    expect(media.getColorScheme()).toBe("light");

    await act(async () => {
      fireEvent.click(trigger);
    });
    expect(toggleSpy).toHaveBeenCalledTimes(1);
    expect(media.getColorScheme()).toBe("dark");
    expect(trigger.getAttribute("aria-label")).toBe("Switch to light mode");
  });

  it("applies borders fill and theme overrides and sizes from --dcf-control-height", async () => {
    for (const file of [
      "src/lib/components/utils/theme-toggle/DecafThemeToggleButton.tsx",
      "src/lib/components/utils/theme-toggle/theme.ts",
      "src/lib/components/utils/theme-toggle/README.md",
      "src/lib/components/utils/theme-toggle/DecafThemeToggleButton.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/utils/theme-toggle/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeToggleTheme).toEqual(
      loadReference("src/lib/components/utils/theme-toggle/theme.ts")[
        "themeToggleTheme"
      ]
    );
    const story = read(
      "src/lib/components/utils/theme-toggle/DecafThemeToggleButton.stories.tsx"
    );
    for (const name of [
      "Default",
      "WithBorder",
      "ThemeReactionShowcase",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read(
      "src/lib/components/utils/theme-toggle/DecafThemeToggleButton.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    expect(themeToggleTheme.base).not.toMatch(/(^|\s)!?[wh]-10(\s|$)/);

    const media = new RgxMediaService();
    await act(async () => {
      await media.setColorScheme("light");
    });
    const { container, rerender } = renderToggle({}, media);
    const trigger = () =>
      container.querySelector("button[aria-label]") as HTMLButtonElement;
    expect(trigger().classList.contains("w-(--dcf-control-height)")).toBe(true);
    expect(trigger().classList.contains("h-(--dcf-control-height)")).toBe(true);
    expect(trigger().classList.contains("border")).toBe(false);

    const solidUnique = buttonTheme.color.dark.solid
      .split(/\s+/)
      .find(
        (token) => !buttonTheme.color.dark.clear.split(/\s+/).includes(token)
      ) as string;

    rerender({ borders: true });
    for (const token of themeToggleTheme.border.split(/\s+/)) {
      expect(trigger().classList.contains(token)).toBe(true);
    }
    rerender({ borders: true, fill: "solid" });
    expect(trigger().classList.contains(solidUnique)).toBe(true);

    expectThemeOverrideRendered({
      theme: themeToggleTheme,
      container,
      rerender: (theme) => rerender({ borders: true, theme }),
    });
  });
});
