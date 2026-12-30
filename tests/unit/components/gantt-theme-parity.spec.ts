/**
 * @module tests/unit/components/gantt-theme-parity.spec
 * @description Proves the Gantt theme constants deep-equal the for-angular reference theme
 * entry at `../for-angular` commit `de3acd1f`.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { ganttTheme } from "../../../src/gantt/components/gantt/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "de3acd1f";
const THEME_PATH = "src/gantt/components/gantt/theme.ts";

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

describe("R28 gantt theme parity with for-angular", () => {
  it("matches ganttTheme to the for-angular reference at de3acd1f", () => {
    const reference = loadReferenceTheme();
    expect(ganttTheme).toEqual(reference["ganttTheme"]);
    expect(Object.keys(ganttTheme)).toHaveLength(35);
  });
});
