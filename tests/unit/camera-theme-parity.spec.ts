/**
 * @module tests/unit/camera-theme-parity.spec
 * @description Theme parity spec for the R30 camera: `cameraTheme` deep-equals the
 * for-angular reference theme at commit `80bb2db4` (`DECAF-26_newForAngular`), and every
 * colour utility carries a `dark:` counterpart.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { cameraTheme } from "../../src/camera/components/camera/theme";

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

describe("R30 camera theme parity", () => {
  it("matches cameraTheme to the for-angular reference at 80bb2db4", () => {
    const reference = loadReference("src/camera/camera/theme.ts");
    expect(cameraTheme).toEqual(reference["cameraTheme"]);
    expect(cameraTheme).toEqual({
      root: "dcf-camera relative block w-full",
      frame:
        "dcf-camera-frame relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800",
      frameFullscreen:
        "dcf-camera-frame fixed inset-0 z-[1000] bg-gray-950 dark:bg-gray-950",
      preview: "dcf-camera-preview block aspect-[4/3] w-full object-cover",
      previewFullscreen:
        "dcf-camera-preview fixed inset-0 h-full w-full object-cover",
      mirrored: "-scale-x-100",
      status:
        "dcf-camera-status absolute inset-0 flex items-center justify-center gap-2 text-sm text-gray-600 dark:text-gray-300",
      spinner: "h-8 w-8",
      error:
        "dcf-camera-error flex items-center gap-2 p-4 text-sm font-semibold text-error-600 dark:text-error-500",
      srOnly: "sr-only",
    });
  });

  it("camera theme uses a dark class for every colour it sets", () => {
    const colour = /^(text|bg|border|ring|fill|stroke|outline)-(black|white|\[|[a-z]+-\d)/;
    for (const [slot, classes] of Object.entries(cameraTheme)) {
      const tokens = classes.split(" ");
      for (const token of tokens.filter((t) => colour.test(t))) {
        const prefix = token.split("-")[0];
        expect({
          slot,
          token,
          dark: tokens.some((t) => t.startsWith(`dark:${prefix}-`)),
        }).toEqual({ slot, token, dark: true });
      }
    }
  });
});
