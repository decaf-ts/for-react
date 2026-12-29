/**
 * @module tests/unit/components/layout-theme-parity.spec
 * @description Theme parity spec for the R08 layout family: every theme constant deep-equals
 * its for-angular entry at the pinned reference checkout (`../for-angular`, commit `dade7939`),
 * and the tab theme function outputs are compared for every position × mode combination.
 */
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { layoutTheme } from "../../../src/lib/components/layout/theme";
import { gridTheme } from "../../../src/lib/components/layout/grid/theme";
import { flexTheme } from "../../../src/lib/components/layout/flex/theme";
import {
  ColBreakPointSuffix,
  colTheme,
} from "../../../src/lib/components/layout/col/theme";
import { dropdownTheme } from "../../../src/lib/components/dropdown/theme";
import { dropdownItemTheme } from "../../../src/lib/components/dropdown/item/theme";
import { tooltipTheme } from "../../../src/lib/directives/tooltip/config";
import {
  tabTheme,
  type TabMode,
  type TabPosition,
} from "../../../src/lib/components/tab/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");

/**
 * Transpiles and evaluates a for-angular theme module, eliding its import statements so the
 * pure class-string constants can be compared without loading the Angular reference tree.
 */
function loadReference(relativePath: string): Record<string, unknown> {
  const source = fs
    .readFileSync(path.join(REFERENCE, relativePath), "utf8")
    .replace(/^import\s+.*;\s*$/gm, "");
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

describe("R08 layout theme parity", () => {
  it("matches every R08 theme constant to the for-angular reference", () => {
    expect(layoutTheme).toEqual(
      loadReference("src/lib/components/layout/theme.ts").layoutTheme
    );
    expect(gridTheme).toEqual(
      loadReference("src/lib/components/layout/grid/theme.ts").gridTheme
    );
    expect(flexTheme).toEqual(
      loadReference("src/lib/components/layout/flex/theme.ts").flexTheme
    );
    const col = loadReference("src/lib/components/layout/col/theme.ts");
    expect(colTheme).toEqual(col.colTheme);
    expect(ColBreakPointSuffix).toEqual(col.ColBreakPointSuffix);
    expect(dropdownTheme).toEqual(
      loadReference("src/lib/components/dropdown/theme.ts").dropdownTheme
    );
    expect(dropdownItemTheme).toEqual(
      loadReference("src/lib/components/dropdown/item/theme.ts")
        .dropdownItemTheme
    );
    expect(tooltipTheme).toEqual(
      loadReference("src/lib/directives/tooltip/config.ts").tooltipTheme
    );

    const referenceTab = loadReference(
      "src/lib/components/tab/theme.ts"
    ).tabTheme as typeof tabTheme;
    const positions: TabPosition[] = ["top", "left"];
    const modes: TabMode[] = ["default", "toggle", "button"];
    expect(tabTheme.disabled).toEqual(referenceTab.disabled);
    expect(tabTheme.panel).toEqual(referenceTab.panel);
    for (const position of positions) {
      expect([position, tabTheme.root(position)]).toEqual([
        position,
        referenceTab.root(position),
      ]);
      for (const mode of modes) {
        const key = `${position}-${mode}`;
        expect([key, tabTheme.tabList(position, mode)]).toEqual([
          key,
          referenceTab.tabList(position, mode),
        ]);
        expect([key, tabTheme.tab(position, mode)]).toEqual([
          key,
          referenceTab.tab(position, mode),
        ]);
        expect([key, tabTheme.active(position, mode)]).toEqual([
          key,
          referenceTab.active(position, mode),
        ]);
        expect([key, tabTheme.inactive(position, mode)]).toEqual([
          key,
          referenceTab.inactive(position, mode),
        ]);
      }
    }
  });
});
