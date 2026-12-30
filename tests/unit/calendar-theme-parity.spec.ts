/**
 * @module tests/unit/calendar-theme-parity.spec
 * @description Theme parity spec for the R24 calendar: `calendarTheme` deep-equals the
 * for-angular reference theme at commit `80bb2db4` (`DECAF-26_newForAngular`).
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { calendarTheme } from "../../src/calendar/components/calendar/theme";

const REFERENCE = path.join(__dirname, "../../../for-angular");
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
  new Function("exports", "require", "module", js)(
    exportsObj,
    () => ({}),
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

describe("R24 calendar theme parity", () => {
  it("matches calendarTheme to the for-angular reference at 80bb2db4", () => {
    const reference = loadReference(
      "src/calendar/components/calendar/theme.ts"
    );
    expect(calendarTheme).toEqual(reference["calendarTheme"]);
  });
});
