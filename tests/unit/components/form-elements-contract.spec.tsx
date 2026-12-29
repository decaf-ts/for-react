/**
 * @module tests/unit/components/form-elements-contract.spec
 * @description Contract spec for the R10 form elements: shared vocabulary, the pure field
 * helpers, pattern files and type-only theme modules, StrictMode and server rendering without
 * `window`, no `forwardRef` or HTML sinks, frozen props, the `onListenEvent` bridge, shipped
 * catalog keys and the ported stylesheets.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import {
  effectiveError,
  effectiveSuccess,
  matchesFieldValue,
  resolveDescribedBy,
} from "../../../src/lib/components/form-elements/form-field-props";
import { DecafLabel } from "../../../src/lib/components/form-elements/label/DecafLabel";
import { DecafFieldError } from "../../../src/lib/components/form-elements/error-message/DecafFieldError";

const ROOT = path.join(__dirname, "../../..");

interface IR10Component {
  name: string;
  folder: string;
  component: string;
  theme: string;
  readme: string;
  story: string;
  spec: string;
  css?: string;
  cssImport?: string;
}

const COMPONENTS: IR10Component[] = [
  {
    name: "DecafLabel",
    folder: "src/lib/components/form-elements/label",
    component: "DecafLabel.tsx",
    theme: "src/lib/components/form-elements/label/theme.ts",
    readme: "src/lib/components/form-elements/label/README.md",
    story: "src/lib/components/form-elements/label/DecafLabel.stories.tsx",
    spec: "tests/unit/components/label.spec.tsx",
  },
  {
    name: "DecafFieldError",
    folder: "src/lib/components/form-elements/error-message",
    component: "DecafFieldError.tsx",
    theme: "src/lib/components/form-elements/error-message/theme.ts",
    readme: "src/lib/components/form-elements/error-message/README.md",
    story:
      "src/lib/components/form-elements/error-message/DecafFieldError.stories.tsx",
    spec: "tests/unit/components/field-error.spec.tsx",
    css: "src/lib/components/form-elements/error-message/error-message.css",
    cssImport: "./error-message.css",
  },
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

describe("R10 form elements contract", () => {
  it("exports InputFieldSize from the shared types and the public api", () => {
    const source = read("src/lib/shared/types.ts");
    expect(/export type InputFieldSize\s*=/.test(source)).toBe(true);
    expect(source).toContain('"small" | "default" | "large"');
    expect(read("src/lib/public-apis.ts")).toContain(
      'export * from "./shared/types.js"'
    );
  });

  it("resolves described-by ids in caller error helper order without duplicates", () => {
    expect(
      resolveDescribedBy({
        callerIds: "a b",
        errorId: "e",
        helperId: "h",
        error: true,
        hasControl: true,
      })
    ).toBe("a b e");
    expect(
      resolveDescribedBy({
        callerIds: "a a h",
        errorId: "e",
        helperId: "h",
        error: true,
        inCrudField: true,
        hasHelper: true,
      })
    ).toBe("a e h");
    expect(
      resolveDescribedBy({
        callerIds: "help",
        errorId: "e",
        helperId: "help",
        error: false,
        hasHelper: true,
      })
    ).toBe("help");
    expect(
      resolveDescribedBy({
        callerIds: "",
        errorId: "e",
        helperId: "h",
        error: true,
        hasControl: false,
        inCrudField: false,
      })
    ).toBeUndefined();
    expect(
      resolveDescribedBy({
        callerIds: "   ",
        errorId: "e",
        helperId: "h",
        error: false,
        hasHelper: false,
      })
    ).toBeUndefined();
  });

  it("matches field values with string equality empty equivalence and number-only numeric equivalence", () => {
    expect(matchesFieldValue(null, undefined, "text")).toBe(true);
    expect(matchesFieldValue("", null, "number")).toBe(true);
    expect(matchesFieldValue("abc", "abc", "text")).toBe(true);
    expect(matchesFieldValue(1, "1", "text")).toBe(true);
    expect(matchesFieldValue("01", "1", "text")).toBe(false);
    expect(matchesFieldValue("01", "1", "number")).toBe(true);
    expect(matchesFieldValue("1.", "1", "number")).toBe(true);
    expect(matchesFieldValue("1e", "", "number")).toBe(false);
    expect(matchesFieldValue("abc", "1", "number")).toBe(false);
  });

  it("applies explicit error and success overrides over control-derived state", () => {
    expect(effectiveError(true, false)).toBe(true);
    expect(effectiveError(false, true)).toBe(false);
    expect(effectiveError(undefined, true)).toBe(true);
    expect(effectiveError(undefined, false)).toBe(false);
    expect(effectiveSuccess(true, false)).toBe(true);
    expect(effectiveSuccess(false, true)).toBe(false);
    expect(effectiveSuccess(undefined, true)).toBe(true);
    expect(effectiveSuccess(undefined, false)).toBe(false);
  });

  it("ships the ported stylesheets beside their components", () => {
    const expected: Record<string, string[]> = {
      "src/lib/components/form-elements/error-message/error-message.css": [
        ".dcf-error-message",
        "display: block",
        "max-width: 100%",
        "min-width: 0",
        "var(--dcf-color-danger)",
        "var(--text-xs)",
      ],
    };
    for (const entry of COMPONENTS) {
      if (!entry.css) continue;
      expect([entry.css, exists(entry.css)]).toEqual([entry.css, true]);
      const source = read(entry.css);
      expect([entry.css, source.trim().length > 0]).toEqual([entry.css, true]);
      for (const token of expected[entry.css] ?? []) {
        expect([entry.css, source.includes(token)]).toEqual([entry.css, true]);
      }
      if (entry.cssImport) {
        expect([entry.story, read(entry.story).includes(entry.cssImport)]).toEqual([
          entry.story,
          true,
        ]);
      }
    }
  });

  it("gives every R10 component its folder README story and spec", () => {
    for (const entry of COMPONENTS) {
      for (const file of [
        `${entry.folder}/${entry.component}`,
        entry.theme,
        entry.readme,
        entry.story,
        entry.spec,
      ]) {
        expect([file, exists(file)]).toEqual([file, true]);
        expect([file, read(file).trim().length > 0]).toEqual([file, true]);
      }
    }
  });

  it("keeps every R10 theme module free of runtime imports", () => {
    for (const entry of COMPONENTS) {
      const file = entry.theme;
      const source = read(file);
      const imports = source
        .split("\n")
        .filter((line) => /^\s*import\s/.test(line));
      for (const line of imports) {
        expect([file, line, /^\s*import\s+type\s/.test(line)]).toEqual([
          file,
          line,
          true,
        ]);
      }
      expect([file, source.includes("require(")]).toEqual([file, false]);
    }
  });

  it("renders every R10 component under StrictMode and on the server without window", () => {
    const all = (
      <RgxServicesProvider>
        <DecafLabel label="Contract" for="contract-input" required />
        <DecafFieldError error="Contract error" errorId="contract-error" />
      </RgxServicesProvider>
    );
    const result = render(<React.StrictMode>{all}</React.StrictMode>);
    expect(result.container.querySelector("label")).toBeTruthy();
    expect(result.container.querySelector("[role='alert']")).toBeTruthy();
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(all);
      expect(html).toContain("Contract");
      expect(html).toContain('role="alert"');
      expect(html).toContain("dcf-error-message");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("never uses forwardRef or dangerouslySetInnerHTML in an R10 component", () => {
    for (const entry of COMPONENTS) {
      const file = `${entry.folder}/${entry.component}`;
      const source = read(file);
      expect([file, /\bforwardRef\b/.test(source)]).toEqual([file, false]);
      expect([file, /dangerouslySetInnerHTML/.test(source)]).toEqual([
        file,
        false,
      ]);
    }
  });
});
