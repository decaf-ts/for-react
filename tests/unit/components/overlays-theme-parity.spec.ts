/**
 * @module tests/unit/components/overlays-theme-parity.spec
 * @description Theme parity spec for the R09 overlays: every theme constant deep-equals the
 * for-angular entry at the pinned reference checkout (`../for-angular`, commit `dade7939`, or
 * `74649d34` where the reference theme was revised after the pin).
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { modalConfirmTheme, modalTheme } from "../../../src/lib/components/modal/theme";
import { offcanvasTheme } from "../../../src/lib/components/offcanvas/theme";
import { toastTheme } from "../../../src/lib/components/toast/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "dade7939";
const REVISED_COMMIT = "74649d34";

/**
 * Transpiles and evaluates a for-angular theme module, eliding its import statements so the
 * pure class-string constants can be compared without loading the Angular reference tree.
 */
function loadReference(relativePath: string, commit: string = PINNED_COMMIT): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${commit}:${relativePath}`],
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

describe("R09 overlays theme parity", () => {
  it("matches every R09 theme constant to the for-angular reference", () => {
    const modal = loadReference(
      "src/lib/components/modal/theme.ts",
      REVISED_COMMIT
    );
    expect(modalTheme).toEqual(modal["modalTheme"]);
    expect(modalConfirmTheme).toEqual(modal["modalConfirmTheme"]);

    const offcanvas = loadReference(
      "src/lib/components/offcanvas/theme.ts",
      REVISED_COMMIT
    );
    expect(offcanvasTheme).toEqual(offcanvas["offcanvasTheme"]);

    const toast = loadReference("src/lib/components/toast/theme.ts");
    expect(toastTheme).toEqual(toast["toastTheme"]);
  });
});
