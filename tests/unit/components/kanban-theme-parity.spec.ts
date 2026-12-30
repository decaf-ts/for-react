/**
 * @module tests/unit/components/kanban-theme-parity.spec
 * @description Proves the three kanban theme maps deep-equal the for-angular reference theme
 * modules at `../for-angular` commit `80bb2db4`.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { kanbanBoardTheme } from "../../../src/kanban/components/kanban-board/theme";
import { kanbanCardTheme } from "../../../src/kanban/components/kanban-card/theme";
import { kanbanColumnTheme } from "../../../src/kanban/components/kanban-column/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "80bb2db4";

function loadReferenceTheme(relativePath: string): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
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

describe("R26 kanban theme parity with for-angular", () => {
  it("matches kanbanBoardTheme kanbanCardTheme and kanbanColumnTheme to the for-angular reference", () => {
    const board = loadReferenceTheme(
      "src/kanban/components/kanban-board/theme.ts"
    );
    const card = loadReferenceTheme(
      "src/kanban/components/kanban-card/theme.ts"
    );
    const column = loadReferenceTheme(
      "src/kanban/components/kanban-column/theme.ts"
    );
    expect(kanbanBoardTheme).toEqual(board["kanbanBoardTheme"]);
    expect(kanbanCardTheme).toEqual(card["kanbanCardTheme"]);
    expect(kanbanColumnTheme).toEqual(column["kanbanColumnTheme"]);
  });
});
