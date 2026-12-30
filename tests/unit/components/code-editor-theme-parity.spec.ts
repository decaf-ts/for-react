/**
 * @module tests/unit/components/code-editor-theme-parity.spec
 * @description Proves the code editor theme constants deep-equal the for-angular reference
 * theme entry at `../for-angular` commit `80bb2db4`.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import {
  codeEditorSyntaxTokens,
  codeEditorTheme,
} from "../../../src/code-editor/components/code-editor/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "80bb2db4";
const THEME_PATH = "src/code-editor/components/code-editor/theme.ts";

function loadReferenceTheme(): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${THEME_PATH}`],
    { encoding: "utf8" }
  );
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

describe("R21 code editor theme parity with for-angular", () => {
  it("matches codeEditorTheme and codeEditorSyntaxTokens to the for-angular reference", () => {
    const reference = loadReferenceTheme();
    expect(codeEditorTheme).toEqual(reference["codeEditorTheme"]);
    expect(codeEditorSyntaxTokens).toEqual(reference["codeEditorSyntaxTokens"]);
  });
});
