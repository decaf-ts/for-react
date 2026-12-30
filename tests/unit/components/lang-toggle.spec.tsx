/**
 * @module tests/unit/components/lang-toggle.spec
 * @description Proves the `DecafLangToggleButton` contract: folder, theme parity, story and
 * override, icon/full modes, dropdown open/close with `aria-expanded`, language switching with
 * queued ordered persistence and re-selection no-op, borders/fill/thème override and
 * `--dcf-control-height` sizing.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafLangToggleButton,
  type DecafLangToggleButtonProps,
} from "../../../src/lib/components/utils/lang-toggle/DecafLangToggleButton";
import { langToggleTheme } from "../../../src/lib/components/utils/lang-toggle/theme";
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

function renderToggle(
  props: DecafLangToggleButtonProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafLangToggleButtonProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafLangToggleButton {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafLangToggleButtonProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

describe("DecafLangToggleButton", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "component.lang_toggle.change_language": "Change language" },
      pt: { "component.lang_toggle.change_language": "Alterar idioma" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the icon-only mode by default and the label in full mode", () => {
    const { container, rerender } = renderToggle();
    const trigger = () =>
      container.querySelector("button[aria-expanded]") as HTMLButtonElement;
    expect(trigger().getAttribute("aria-label")).toBe("Change language");
    expect(trigger().textContent).not.toContain("English");
    expect(
      container.querySelector("svg.tabler-icon-language")
    ).toBeTruthy();

    rerender({ mode: "full" });
    expect(trigger().textContent).toContain("English");
    expect(container.querySelector("svg.tabler-icon-chevron-down")).toBeTruthy();
  });

  it("opens and closes the dropdown and reflects aria-expanded", () => {
    const { container } = renderToggle();
    const trigger = container.querySelector(
      "button[aria-expanded]"
    ) as HTMLButtonElement;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector("[role='menu']")).toBeNull();

    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const menu = container.querySelector("[role='menu']");
    expect(menu).toBeTruthy();
    expect(menu?.querySelectorAll("[role='menuitem']")).toHaveLength(2);

    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector("[role='menu']")).toBeNull();
  });

  it("switches the active language persists the choice in order and ignores re-selecting it", async () => {
    let releaseFirstWrite: () => void = () => undefined;
    const firstWrite = new Promise<void>((resolve) => {
      releaseFirstWrite = resolve;
    });
    let stored: string | null = null;
    const writes: string[] = [];
    await RgxStorage.initialize({
      driver: {
        get: async () => stored,
        set: async (_key: string, value: string) => {
          writes.push(value);
          if (writes.length === 1) await firstWrite;
          stored = value;
        },
        remove: async () => undefined,
        clear: async () => undefined,
      },
    });

    const { container, translate } = renderToggle();
    const trigger = container.querySelector(
      "button[aria-expanded]"
    ) as HTMLButtonElement;
    const openMenu = () => {
      if (!container.querySelector("[role='menu']")) fireEvent.click(trigger);
    };

    openMenu();
    const items = () =>
      Array.from(container.querySelectorAll("[role='menuitem']")) as HTMLButtonElement[];
    expect(items()[0].className).toContain("font-medium");
    expect(items()[0].querySelector("svg.tabler-icon-check")).toBeTruthy();

    fireEvent.click(items()[1]);
    expect(translate.getCurrentLang()).toBe("pt");
    expect(container.querySelector("[role='menu']")).toBeNull();

    openMenu();
    fireEvent.click(items()[0]);
    expect(translate.getCurrentLang()).toBe("en");

    // The language switches synchronously while writes wait in queued order.
    await act(async () => {
      await Promise.resolve();
    });
    expect(writes).toEqual(["pt"]);
    releaseFirstWrite();
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(stored).toBe("en");
    expect(writes).toEqual(["pt", "en"]);

    // Re-selecting the active language closes the dropdown without writing.
    openMenu();
    fireEvent.click(items()[0]);
    expect(container.querySelector("[role='menu']")).toBeNull();
    expect(writes).toEqual(["pt", "en"]);
  });

  it("applies borders fill and theme overrides and sizes from --dcf-control-height", async () => {
    for (const file of [
      "src/lib/components/utils/lang-toggle/DecafLangToggleButton.tsx",
      "src/lib/components/utils/lang-toggle/theme.ts",
      "src/lib/components/utils/lang-toggle/README.md",
      "src/lib/components/utils/lang-toggle/DecafLangToggleButton.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/utils/lang-toggle/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(langToggleTheme).toEqual(
      loadReference("src/lib/components/utils/lang-toggle/theme.ts")[
        "langToggleTheme"
      ]
    );
    const story = read(
      "src/lib/components/utils/lang-toggle/DecafLangToggleButton.stories.tsx"
    );
    for (const name of [
      "Default",
      "Icon",
      "Full",
      "InHeader",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read(
      "src/lib/components/utils/lang-toggle/DecafLangToggleButton.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    expect(langToggleTheme.icon).not.toMatch(/(^|\s)!?[wh]-10(\s|$)/);
    expect(langToggleTheme.full).toContain("h-(--dcf-control-height)");

    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const { container, rerender } = renderToggle();
    const trigger = () =>
      container.querySelector("button[aria-expanded]") as HTMLButtonElement;
    expect(trigger().classList.contains("w-(--dcf-control-height)")).toBe(true);
    expect(trigger().classList.contains("h-(--dcf-control-height)")).toBe(true);
    expect(trigger().classList.contains("border")).toBe(false);

    const solidUnique = buttonTheme.color.dark.solid
      .split(/\s+/)
      .find(
        (token) => !buttonTheme.color.dark.clear.split(/\s+/).includes(token)
      ) as string;

    rerender({ borders: true, fill: "solid" });
    const borderTokens = langToggleTheme.border.split(/\s+/);
    for (const token of borderTokens) {
      expect(trigger().classList.contains(token)).toBe(true);
    }
    expect(trigger().classList.contains(solidUnique)).toBe(true);

    rerender({ mode: "full", borders: true });
    expect(trigger().classList.contains("h-(--dcf-control-height)")).toBe(true);

    expectThemeOverrideRendered({
      theme: langToggleTheme,
      container,
      rerender: (theme) =>
        rerender({ mode: "full", borders: true, theme }),
    });

    rerender({ mode: "icon", borders: true, theme: { icon: "custom-icon-slot" } });
    expect(trigger().classList.contains("custom-icon-slot")).toBe(true);
  });
});
