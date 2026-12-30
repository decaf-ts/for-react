/**
 * @module tests/unit/components/not-found.spec
 * @description Proves the `DecafNotFound` contract: folder, theme parity, story and override,
 * translated heading/artwork/message/button, home-route navigation, footer visibility and the
 * app name/year footer.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafNotFound,
  type DecafNotFoundProps,
} from "../../../src/lib/components/utils/not-found/DecafNotFound";
import { notFoundTheme } from "../../../src/lib/components/utils/not-found/theme";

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

function renderNotFound(
  props: DecafNotFoundProps = {},
  router = new RgxRouterService(),
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafNotFoundProps) => (
    <RgxServicesProvider translateService={translate} routerService={router}>
      <DecafNotFound {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafNotFoundProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, router, translate };
}

describe("DecafNotFound", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        notFound: {
          title: "ERROR",
          message: "We can’t seem to find the page you are looking for!",
          back: "Back to Home Page",
        },
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the translated heading danger artwork message and back button", () => {
    const { container } = renderNotFound();
    expect(container.querySelector("h1")?.textContent?.trim()).toBe("ERROR");
    const svg = container.querySelector("svg");
    expect(svg).toBeTruthy();
    expect(svg?.classList.contains("text-error-500")).toBe(true);
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("aria-label")).toBe("404");
    expect(svg?.querySelector("rect[fill='currentColor']")).toBeTruthy();
    expect(container.textContent).toContain(
      "We can’t seem to find the page you are looking for!"
    );
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe("Back to Home Page");
    expect(button.className).toContain("bg-error-600");
  });

  it("navigates to the configured home route and hides the footer without an app name", () => {
    const router = new RgxRouterService();
    const navigate = jest
      .spyOn(router, "navigate")
      .mockResolvedValue(true);
    const { container, rerender } = renderNotFound({}, router);
    expect(container.textContent).not.toContain("©");

    rerender({ homeRoute: "/dashboard" });
    fireEvent.click(container.querySelector("button") as HTMLButtonElement);
    expect(navigate).toHaveBeenCalledWith("/dashboard");
  });

  it("renders the footer with the app name and year and overrides every theme slot", () => {
    for (const file of [
      "src/lib/components/utils/not-found/DecafNotFound.tsx",
      "src/lib/components/utils/not-found/theme.ts",
      "src/lib/components/utils/not-found/README.md",
      "src/lib/components/utils/not-found/DecafNotFound.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/utils/not-found/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(notFoundTheme).toEqual(
      loadReference("src/lib/components/utils/not-found/theme.ts")[
        "notFoundTheme"
      ]
    );
    const story = read(
      "src/lib/components/utils/not-found/DecafNotFound.stories.tsx"
    );
    for (const name of [
      "Default",
      "WithAppName",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read(
      "src/lib/components/utils/not-found/DecafNotFound.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    const { container, rerender } = renderNotFound();
    const year = new Date().getFullYear();
    rerender({ appName: "SaasKit" });
    expect(container.textContent).toContain(`© ${year} - SaasKit`);

    expectThemeOverrideRendered({
      theme: notFoundTheme,
      container,
      rerender: (theme) => rerender({ appName: "SaasKit", theme }),
    });
  });
});
