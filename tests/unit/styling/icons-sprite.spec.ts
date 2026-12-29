/**
 * @module tests/unit/styling/icons-sprite.spec
 * @description Proves the committed Tabler sprite carries the shared symbols
 * and that the icons build script copies the package sprite to the requested
 * path idempotently.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

jest.setTimeout(30000);

const ROOT = path.resolve(__dirname, "../../..");
const SCRIPT = path.join(ROOT, "scripts", "build-icons-sprites.mjs");
const COMMITTED = path.join(ROOT, "src/assets/icons-sprites.svg");
const PACKAGE_SPRITE = path.join(
  ROOT,
  "node_modules/@tabler/icons-sprite/dist/tabler-sprite.svg"
);

const tempDirs: string[] = [];

afterAll(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("icons sprite", () => {
  it("committed sprite carries the tabler symbol defs", () => {
    const sprite = fs.readFileSync(COMMITTED, "utf8");
    for (const symbol of ["tabler-home", "tabler-check", "tabler-x"]) {
      expect(sprite).toContain(`id="${symbol}"`);
    }
  });

  it("build script writes the sprite from the package into the requested path", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dcf-icons-sprite-"));
    tempDirs.push(dir);
    const out = path.join(dir, "nested", "icons-sprites.svg");

    const first = spawnSync(process.execPath, [SCRIPT, "--out", out], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(first.status).toBe(0);
    const firstBytes = fs.readFileSync(out);

    const second = spawnSync(process.execPath, [SCRIPT, "--out", out], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(second.status).toBe(0);
    const secondBytes = fs.readFileSync(out);

    expect(firstBytes.equals(secondBytes)).toBe(true);
    expect(firstBytes.equals(fs.readFileSync(PACKAGE_SPRITE))).toBe(true);
  });
});
