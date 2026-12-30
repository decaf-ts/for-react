/**
 * @module tests/unit/scanner-theme-parity.spec
 * @description Theme parity spec for the R31 scanner: `scannerTheme` deep-equals the for-angular reference theme
 * at commit `74f36f56` (`DECAF-26_newForAngular`), and every colour utility carries a `dark:` counterpart.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import {
  DEFAULT_SCANNER_FORMATS,
  SCANNER_FORMATS,
  SCANNER_MANUAL_MAX_LENGTH,
  SCANNER_PAUSE_AFTER_SCAN,
  scannerTheme,
} from "../../src/scanner/components/scanner/theme";

const REFERENCE = path.join(__dirname, "../../../for-angular");
const PINNED_COMMIT = "74f36f56";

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

describe("R31 scanner theme parity", () => {
  it("matches scannerTheme to the for-angular reference at 74f36f56", () => {
    const reference = loadReference("src/scanner/scanner/theme.ts");
    expect(scannerTheme).toEqual(reference["scannerTheme"]);
    expect(Object.keys(scannerTheme)).toHaveLength(20);
    expect(SCANNER_FORMATS).toEqual([
      "qr_code",
      "data_matrix",
      "code_128",
      "code_39",
      "ean_13",
      "ean_8",
      "upc_a",
      "upc_e",
    ]);
    expect(DEFAULT_SCANNER_FORMATS).toEqual([
      "data_matrix",
      "code_128",
      "qr_code",
    ]);
    expect(SCANNER_PAUSE_AFTER_SCAN).toBe(2000);
    expect(SCANNER_MANUAL_MAX_LENGTH).toBe(256);
  });

  it("scanner theme uses a dark class for every colour it sets", () => {
    const colour =
      /^(text|bg|border|ring|fill|stroke|outline|shadow)-(black|white|transparent|\[.*(rgb|#|var).*\]|(gray|primary|error|red|green|blue)-\d)/;
    for (const [slot, classes] of Object.entries(scannerTheme)) {
      const tokens = classes.split(" ").filter(Boolean);
      for (const token of tokens.filter((t) => !t.startsWith("dark:"))) {
        const parts = token.split(":");
        const utility = parts.pop()!;
        if (!colour.test(utility)) continue;
        const expected = ["dark", ...parts, utility.split("-")[0] + "-"]
          .join(":")
          .replace(/:([a-z]+-)$/, ":$1");
        expect({
          slot,
          token,
          dark: tokens.some((t) => t.startsWith(expected)),
          expected,
        }).toEqual({ slot, token, dark: true, expected });
      }
    }
  });
});
