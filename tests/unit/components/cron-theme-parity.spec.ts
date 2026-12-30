/**
 * @module tests/unit/components/cron-theme-parity.spec
 * @description Proves the cron builder and cron selector field theme constants deep-equal the
 * for-angular reference theme entries at `../for-angular` commit `80bb2db4`.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { cronBuilderTheme } from "../../../src/cron/components/cron-builder/theme";
import { cronSelectorFieldTheme } from "../../../src/cron/components/cron-selector-field/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "80bb2db4";
const BUILDER_THEME_PATH = "src/cron/components/cron-builder/theme.ts";
const SELECTOR_THEME_PATH = "src/cron/components/cron-selector-field/theme.ts";

function loadReferenceTheme(sourcePath: string): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${sourcePath}`],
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
  new Function("exports", "require", "module", js)(exportsObj, () => ({}), moduleObj);
  return moduleObj.exports as Record<string, unknown>;
}

describe("R25 cron theme parity with for-angular", () => {
  it("matches cronBuilderTheme and cronSelectorFieldTheme to the for-angular reference", () => {
    const builderReference = loadReferenceTheme(BUILDER_THEME_PATH);
    const selectorReference = loadReferenceTheme(SELECTOR_THEME_PATH);
    expect(cronBuilderTheme).toEqual(builderReference["cronBuilderTheme"]);
    expect(cronSelectorFieldTheme).toEqual(selectorReference["cronSelectorFieldTheme"]);
  });
});
