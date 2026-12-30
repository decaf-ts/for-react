/**
 * @module tests/unit/components/lists-theme-parity.spec
 * @description Proves every R14 list theme constant is byte-for-byte equal to the pinned
 * for-angular reference theme module at commit `60d5fd9b`.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { paginationTheme } from "../../../src/lib/components/pagination/theme";
import { searchbarTheme } from "../../../src/lib/components/searchbar/theme";
import { filterTheme } from "../../../src/lib/components/filter/theme";
import { listItemTheme } from "../../../src/lib/components/list-item/theme";
import {
  ListComponentClass,
  listTheme,
} from "../../../src/lib/components/list/theme";
import { tableTheme } from "../../../src/lib/components/table/theme";
import { editableTableTheme } from "../../../src/lib/components/editable-table/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "60d5fd9b";

/** @description Transpiles and evaluates a for-angular module at the pinned reference commit. */
function loadReference(
  relativePath: string,
  cache: Record<string, Record<string, unknown>> = {}
): Record<string, unknown> {
  if (cache[relativePath]) return cache[relativePath];
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  ).replace(/^import\s+type\s+.*;\s*$/gm, "");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const exportsObj: Record<string, unknown> = {};
  cache[relativePath] = exportsObj;
  const moduleObj = { exports: exportsObj };
  const resolveImport = (specifier: string): Record<string, unknown> => {
    if (!specifier.startsWith(".")) return {};
    const resolved = path.posix.normalize(
      path.posix.join(path.posix.dirname(relativePath), `${specifier}.ts`)
    );
    return loadReference(resolved, cache);
  };
  new Function("exports", "require", "module", js)(
    exportsObj,
    resolveImport,
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

describe("R14 lists theme parity", () => {
  it("matches every list theme constant to the for-angular reference", () => {
    const checks: Array<{
      name: string;
      referencePath: string;
      referenceExport: string;
      actual: unknown;
    }> = [
      {
        name: "paginationTheme",
        referencePath: "src/lib/components/pagination/theme.ts",
        referenceExport: "paginationTheme",
        actual: paginationTheme,
      },
      {
        name: "searchbarTheme",
        referencePath: "src/lib/components/searchbar/theme.ts",
        referenceExport: "searchbarTheme",
        actual: searchbarTheme,
      },
      {
        name: "filterTheme",
        referencePath: "src/lib/components/filter/theme.ts",
        referenceExport: "filterTheme",
        actual: filterTheme,
      },
      {
        name: "listItemTheme",
        referencePath: "src/lib/components/list/list-item/theme.ts",
        referenceExport: "listItemTheme",
        actual: listItemTheme,
      },
      {
        name: "listTheme",
        referencePath: "src/lib/components/list/theme.ts",
        referenceExport: "listTheme",
        actual: listTheme,
      },
      {
        name: "ListComponentClass",
        referencePath: "src/lib/components/list/theme.ts",
        referenceExport: "ListComponentClass",
        actual: ListComponentClass,
      },
      {
        name: "tableTheme",
        referencePath: "src/lib/components/table/theme.ts",
        referenceExport: "tableTheme",
        actual: tableTheme,
      },
      {
        name: "editableTableTheme",
        referencePath: "src/lib/components/editable-table/theme.ts",
        referenceExport: "editableTableTheme",
        actual: editableTableTheme,
      },
    ];
    for (const check of checks) {
      const reference = loadReference(check.referencePath)[
        check.referenceExport
      ];
      expect([check.name, check.actual]).toEqual([check.name, reference]);
    }
  });
});
