/**
 * @module tests/unit/components/math-theme-parity.spec
 * @description Theme parity spec for the R20 math input: `mathInputTheme` deep-equals the
 * for-angular reference theme at commit `80bb2db4` (`DECAF-26_newForAngular`).
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { mathInputTheme } from "../../../src/math/components/math-input/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "80bb2db4";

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
  new Function("exports", "require", "module", js)(exportsObj, () => ({}), moduleObj);
  return moduleObj.exports as Record<string, unknown>;
}

describe("R20 math theme parity", () => {
  it("matches mathInputTheme to the for-angular reference at 80bb2db4", () => {
    const reference = loadReference("src/math/components/math-input/theme.ts");
    expect(mathInputTheme).toEqual(reference["mathInputTheme"]);
  });
});
