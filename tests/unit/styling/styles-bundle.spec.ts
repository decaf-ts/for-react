/**
 * @module tests/unit/styling/styles-bundle.spec
 * @description Proves the built styles bundle copies the icons sprite and the fixed grid images
 * into `lib/assets`, orders the compiled core CSS, compiled Ionic overrides and legacy component
 * CSS in the root `lib/styles.css`, and fails without the compiled inputs.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../../..");
const SCRIPT = path.join(ROOT, "scripts", "bundle-styles.mjs");
const SPRITE_MARKUP = "<svg><symbol id=\"tabler-probe\"></symbol></svg>\n";
const GRID_IMAGE_MARKUP = "<svg><symbol id=\"grid-probe\"></symbol></svg>\n";
const ENTRIES = [
  "gantt",
  "diagrams",
  "cron",
  "calendar",
  "kanban",
  "scrum",
  "storyboard",
  "charts",
  "agent",
];

const tempDirs: string[] = [];

function writeFile(root: string, relativePath: string, contents: string): void {
  const file = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents, "utf8");
}

function createWorkspace(options: { core?: boolean; ionic?: boolean } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dcf-styles-bundle-"));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, "lib"), { recursive: true });
  if (options.core !== false) {
    writeFile(dir, "src/assets/core.css", "/* core */\n.core-marker{}\n");
  }
  if (options.ionic !== false) {
    writeFile(
      dir,
      "src/assets/theme/overrides/ionic.css",
      "/* theme */\n.theme-marker{}\n"
    );
  }
  writeFile(dir, "src/assets/icons-sprites.svg", SPRITE_MARKUP);
  writeFile(
    dir,
    "src/assets/images/grid-image/image-01.svg",
    GRID_IMAGE_MARKUP
  );
  writeFile(dir, "src/lib/zeta.css", ".legacy-zeta{}\n");
  writeFile(dir, "src/lib/alpha.css", ".legacy-alpha{}\n");
  for (const entry of ENTRIES) {
    fs.mkdirSync(path.join(dir, "src", entry), { recursive: true });
  }
  return dir;
}

function runBundle(cwd: string) {
  return spawnSync(process.execPath, [SCRIPT], {
    cwd,
    encoding: "utf8",
  });
}

afterAll(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("bundle-styles", () => {
  it("copies the icons sprite into the library assets", () => {
    const dir = createWorkspace();
    const result = runBundle(dir);

    expect(result.status).toBe(0);
    const emitted = path.join(dir, "lib/assets/icons-sprites.svg");
    expect(fs.existsSync(emitted)).toBe(true);
    expect(fs.readFileSync(emitted, "utf8")).toBe(SPRITE_MARKUP);
  });

  it("copies the fixed grid images into the library assets", () => {
    const dir = createWorkspace();
    const result = runBundle(dir);

    expect(result.status).toBe(0);
    const emitted = path.join(dir, "lib/assets/images/grid-image/image-01.svg");
    expect(fs.existsSync(emitted)).toBe(true);
    expect(fs.readFileSync(emitted, "utf8")).toBe(GRID_IMAGE_MARKUP);
  });

  it("orders compiled core theme and legacy styles", () => {
    const dir = createWorkspace();
    const result = runBundle(dir);

    expect(result.status).toBe(0);
    const styles = fs.readFileSync(path.join(dir, "lib/styles.css"), "utf8");
    const coreIndex = styles.indexOf(".core-marker");
    const themeIndex = styles.indexOf(".theme-marker");
    const alphaIndex = styles.indexOf(".legacy-alpha");
    const zetaIndex = styles.indexOf(".legacy-zeta");

    expect(coreIndex).toBeGreaterThanOrEqual(0);
    expect(themeIndex).toBeGreaterThan(coreIndex);
    expect(alphaIndex).toBeGreaterThan(themeIndex);
    expect(zetaIndex).toBeGreaterThan(alphaIndex);
  });

  it("fails without the compiled inputs", () => {
    const missingCore = createWorkspace({ core: false });
    const coreResult = runBundle(missingCore);
    expect(coreResult.status).toBe(1);
    expect(fs.existsSync(path.join(missingCore, "lib/styles.css"))).toBe(false);

    const missingTheme = createWorkspace({ ionic: false });
    const themeResult = runBundle(missingTheme);
    expect(themeResult.status).toBe(1);
    expect(fs.existsSync(path.join(missingTheme, "lib/styles.css"))).toBe(false);
  });
});
