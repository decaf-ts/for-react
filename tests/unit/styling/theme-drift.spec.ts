/**
 * @module tests/unit/styling/theme-drift.spec
 * @description Proves the theme drift detector reports equal pairs with `ok`
 * and exit 0, differences with `DRIFT` and exit 1, and missing files with
 * `MISSING` and the matching exit code.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../../..");
const SCRIPT = path.join(ROOT, "scripts", "check-theme-drift.mjs");
const THEME_PATHS = [
  "src/tailwind.theme.css",
  "src/assets/theme/breakpoints.scss",
  "src/assets/theme/variables.scss",
  "src/assets/theme/overrides/ionic.scss",
];

interface TempTrees {
  dir: string;
  source: string;
  target: string;
}

const tempDirs: string[] = [];

function createTrees(): TempTrees {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dcf-theme-drift-"));
  tempDirs.push(dir);
  const source = path.join(dir, "source");
  const target = path.join(dir, "target");
  for (const relativePath of THEME_PATHS) {
    const sourceFile = path.join(source, relativePath);
    const targetFile = path.join(target, relativePath);
    fs.mkdirSync(path.dirname(sourceFile), { recursive: true });
    fs.mkdirSync(path.dirname(targetFile), { recursive: true });
    fs.copyFileSync(path.join(ROOT, relativePath), sourceFile);
    fs.copyFileSync(path.join(ROOT, relativePath), targetFile);
  }
  return { dir, source, target };
}

function runDrift(args: string[]) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });
}

afterAll(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("check-theme-drift", () => {
  it("reports matching copied themes with ok lines and exit 0", () => {
    const trees = createTrees();
    const result = runDrift(["--source", trees.source, "--target", trees.target]);

    expect(result.status).toBe(0);
    for (const relativePath of THEME_PATHS) {
      expect(result.stdout).toContain(`ok ${relativePath}`);
    }
  });

  it("reports drift when a copied file differs and exits 1", () => {
    const trees = createTrees();
    const drifted = path.join(trees.target, "src/tailwind.theme.css");
    fs.appendFileSync(drifted, "\n/* drift */\n");

    const result = runDrift(["--source", trees.source, "--target", trees.target]);

    expect(result.status).toBe(1);
    expect(result.stdout).toContain("DRIFT src/tailwind.theme.css");
    expect(result.stdout).toContain("ok src/assets/theme/variables.scss");
  });

  it("reports missing target and source files with exit codes", () => {
    const trees = createTrees();
    fs.rmSync(path.join(trees.target, "src/assets/theme/breakpoints.scss"));

    const missingTarget = runDrift([
      "--source",
      trees.source,
      "--target",
      trees.target,
    ]);
    expect(missingTarget.status).toBe(1);
    expect(missingTarget.stdout).toContain(
      "MISSING src/assets/theme/breakpoints.scss"
    );

    const missingSource = runDrift([
      "--source",
      path.join(trees.dir, "absent-source"),
      "--target",
      trees.target,
    ]);
    expect(missingSource.status).toBe(2);
    expect(missingSource.stdout).toContain("MISSING src/tailwind.theme.css");
  });
});
