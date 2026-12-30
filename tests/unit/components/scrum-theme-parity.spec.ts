/**
 * @module tests/unit/components/scrum-theme-parity.spec
 * @description Proves the three scrum theme maps deep-equal the for-angular reference theme
 * modules at `../for-angular` commit `ea1b604e`.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { sprintSelectorTheme } from "../../../src/scrum/components/sprint-selector/theme";
import { scrumSprintBoardTheme } from "../../../src/scrum/components/scrum-sprint-board/theme";
import { scrumBacklogTheme } from "../../../src/scrum/components/scrum-backlog/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "ea1b604e";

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

describe("R27 scrum theme parity with for-angular", () => {
  it("matches sprintSelectorTheme scrumSprintBoardTheme and scrumBacklogTheme to the for-angular reference", () => {
    const selector = loadReferenceTheme(
      "src/scrum/components/sprint-selector/theme.ts"
    );
    const sprintBoard = loadReferenceTheme(
      "src/scrum/components/scrum-sprint-board/theme.ts"
    );
    const backlog = loadReferenceTheme(
      "src/scrum/components/scrum-backlog/theme.ts"
    );
    expect(sprintSelectorTheme).toEqual(selector["sprintSelectorTheme"]);
    expect(scrumSprintBoardTheme).toEqual(
      sprintBoard["scrumSprintBoardTheme"]
    );
    expect(scrumBacklogTheme).toEqual(backlog["scrumBacklogTheme"]);
  });
});
