/**
 * @module tests/unit/components/shell-theme-parity.spec
 * @description Theme parity spec for the R15 routes/pages/shell components: every theme constant
 * deep-equals the for-angular entries at the pinned reference checkout (`ab55080e`).
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { pageTheme } from "../../../src/lib/components/page/theme";
import { headerTheme } from "../../../src/lib/components/structure/header/theme";
import { shellTheme } from "../../../src/lib/components/structure/shell/theme";
import { menuTheme } from "../../../src/lib/components/menu/theme";
import { langToggleTheme } from "../../../src/lib/components/utils/lang-toggle/theme";
import { themeToggleTheme } from "../../../src/lib/components/utils/theme-toggle/theme";
import { notFoundTheme } from "../../../src/lib/components/utils/not-found/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "ab55080e";

/**
 * Transpiles and evaluates a for-angular theme module, eliding its import statements so the
 * pure class-string constants can be compared without loading the Angular reference tree.
 */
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

describe("R15 route shell theme parity", () => {
  it("matches every route shell theme constant to the for-angular reference", () => {
    const entries: Array<[string, string, unknown]> = [
      ["page/theme.ts", "pageTheme", pageTheme],
      ["structure/header/theme.ts", "headerTheme", headerTheme],
      ["structure/shell/theme.ts", "shellTheme", shellTheme],
      ["menu/theme.ts", "menuTheme", menuTheme],
      ["utils/lang-toggle/theme.ts", "langToggleTheme", langToggleTheme],
      ["utils/theme-toggle/theme.ts", "themeToggleTheme", themeToggleTheme],
      ["utils/not-found/theme.ts", "notFoundTheme", notFoundTheme],
    ];
    for (const [relative, name, actual] of entries) {
      const reference = loadReference(`src/lib/components/${relative}`)[name];
      expect(actual).toEqual(reference);
    }
  });
});
