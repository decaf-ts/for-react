/**
 * @module tests/unit/components/math-contract.spec
 * @description Contract spec for the R20 math entry: component folder/README/story/stylesheets
 * and type-only theme, public exports and removed legacy aliases, StrictMode and server
 * rendering without `window`, and idempotent `ngx-decaf-math-input` field registration.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import * as mathEntry from "../../../src/math";
import { DecafMathInput, mathInputTheme, registerMathComponents } from "../../../src/math";

const ROOT = path.join(__dirname, "../../..");
const FOLDER = "src/math/components/math-input";
const LEGACY_ALIASES = ["Math" + "InputComponent", "Rgx" + "MathInput"];

jest.mock("mathlive", () => ({}));

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function walk(dir: string): string[] {
  return fs
    .readdirSync(path.join(ROOT, dir), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const relative = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(relative);
      return entry.isFile() ? [relative] : [];
    });
}

describe("R20 math contract", () => {
  it("ships the component folder README story stylesheets and type-only theme", () => {
    const files = [
      `${FOLDER}/DecafMathInput.tsx`,
      `${FOLDER}/theme.ts`,
      `${FOLDER}/virtual-keyboard.ts`,
      `${FOLDER}/math-input.css`,
      `${FOLDER}/math-keyboard.css`,
      `${FOLDER}/README.md`,
      `${FOLDER}/DecafMathInput.stories.tsx`,
      "src/math/register-math.ts",
      "src/math/public-api.ts",
      "src/math/index.ts",
      "src/math/README.md",
    ];
    for (const file of files) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    expect(exists(`${FOLDER}/MathInput.tsx`)).toBe(false);

    const themeSource = read(`${FOLDER}/theme.ts`);
    for (const line of themeSource.split("\n").filter((line) => /^\s*import\s/.test(line))) {
      expect(/^\s*import\s+type\s/.test(line)).toBe(true);
    }
    expect(themeSource).not.toContain("require(");
    for (const name of ["IMathInputTheme", "mathInputTheme", "IMathfieldElementLike"]) {
      expect(themeSource).toContain(name);
    }
    expect(Object.keys(mathInputTheme).sort()).toEqual(["field", "size"]);

    const storySource = read(`${FOLDER}/DecafMathInput.stories.tsx`);
    expect(storySource).toContain('"./math-input.css"');
    expect(storySource).toContain('"./math-keyboard.css"');

    const componentReadme = read(`${FOLDER}/README.md`);
    const entryReadme = read("src/math/README.md");
    for (const doc of [componentReadme, entryReadme]) {
      for (const term of [
        "DecafMathInput",
        "registerMathComponents",
        "onValueChange",
        "keyboard_close",
        "mathlive",
        "virtual keyboard",
      ]) {
        expect(doc).toContain(term);
      }
    }
    expect(entryReadme).toContain("@decaf-ts/for-react/math/styles.css");
    expect(entryReadme).toContain("optional peer");

    const inputCss = read(`${FOLDER}/math-input.css`);
    const keyboardCss = read(`${FOLDER}/math-keyboard.css`);
    expect(inputCss).toContain("var(--dcf-color-primary)");
    expect(inputCss).toContain("var(--dcf-color-gray-5)");
    expect(inputCss).toContain("var(--dcf-color-gray-4)");
    expect(inputCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(keyboardCss).toContain(".dcf-math-keyboard-close");
    expect(keyboardCss).toContain("var(--dcf-color-primary)");
    expect(keyboardCss).toContain("var(--dcf-color-contrast-white)");
    expect(keyboardCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);

    const componentSources = walk("src/math").filter((file) => /\.tsx?$/.test(file));
    for (const file of componentSources) {
      expect([file, read(file).includes("forwardRef")]).toEqual([file, false]);
    }
  });

  it("exports DecafMathInput mathInputTheme and registerMathComponents and drops legacy aliases and callers", () => {
    expect(Object.keys(mathEntry).sort()).toEqual([
      "DecafMathInput",
      "mathInputTheme",
      "registerMathComponents",
    ]);
    expect(mathEntry.DecafMathInput).toBe(DecafMathInput);
    expect(mathEntry.mathInputTheme).toBe(mathInputTheme);
    expect(mathEntry.registerMathComponents).toBe(registerMathComponents);

    const publicApi = read("src/math/public-api.ts");
    for (const name of [
      "DecafMathInput",
      "DecafMathInputProps",
      "mathInputTheme",
      "IMathInputTheme",
      "IMathfieldElementLike",
      "registerMathComponents",
    ]) {
      expect(publicApi).toContain(name);
    }
    expect(publicApi).not.toMatch(/from\s+["']mathlive["']/);
    expect(read(`${FOLDER}/DecafMathInput.tsx`)).not.toMatch(/import\s+type\s+.*from\s+["']mathlive["']/);

    const entryRecord = mathEntry as Record<string, unknown>;
    for (const legacy of ["MathInput", ...LEGACY_ALIASES]) {
      expect([legacy, entryRecord[legacy]]).toEqual([legacy, undefined]);
      expect([legacy, new RegExp(`\\b${legacy}\\b`).test(publicApi)]).toEqual([legacy, false]);
    }
    for (const file of walk("src/math")) {
      const source = read(file);
      for (const legacy of ["MathInput", ...LEGACY_ALIASES]) {
        expect([legacy, file, new RegExp(`\\b${legacy}\\b`).test(source)]).toEqual([
          legacy,
          file,
          false,
        ]);
      }
    }

    const scanned = [...walk("src/math"), ...walk("tests")].filter(
      (file) => /\.(ts|tsx|css|md)$/.test(file)
    );
    for (const legacy of LEGACY_ALIASES) {
      for (const file of scanned) {
        const source = read(file);
        expect([legacy, file, source.includes(legacy)]).toEqual([legacy, file, false]);
      }
    }
  });

  it("renders under StrictMode and on the server without window and registers the field tag idempotently", async () => {
    registerMathComponents();
    registerMathComponents();
    const entry = RgxRenderingEngine.components("ngx-decaf-math-input");
    expect(entry.tag).toBe("ngx-decaf-math-input");
    expect(entry.component).toBe(DecafMathInput);
    expect(entry.kind).toBe("field");

    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafMathInput
            name="formula"
            label="Formula"
            placeholder="Type here"
            value="x^{2}"
          />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    const field = strict.container.querySelector("math-field") as HTMLElement & {
      placeholder: string;
    };
    expect(field).toBeTruthy();
    await waitFor(() => expect(field.placeholder).toBe("Type here"));
    fireEvent.input(field);
    expect(strict.container.querySelector("label")?.textContent).toContain("Formula");

    const html = renderToStaticMarkup(
      <DecafMathInput name="ssr" label="SSR" value="x" placeholder="y" />
    );
    expect(html).toContain("<math-field");
    expect(html).toMatch(/<math-field[^>]*><\/math-field>/);
    expect(html).toContain("SSR");
  });
});
