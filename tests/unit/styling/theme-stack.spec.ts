/**
 * @module tests/unit/styling/theme-stack.spec
 * @description Proves the theme-stack compiler guard: `--check` passes on the committed output
 * and the combined stack carries stable headers regardless of the compile directory, so the
 * committed artifact can be drift-checked.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../../..");
const SCRIPT = path.join(ROOT, "scripts", "build-theme-stack.mjs");

jest.setTimeout(120000);

describe("theme stack compiler", () => {
  it("passes --check against the committed stack and entry files", () => {
    const result = spawnSync(process.execPath, [SCRIPT, "--check"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("ok src/assets/theme-stack.css");
    expect(result.stdout).not.toContain("STALE");
  });

  it("writes stable headers in the committed stack and includes flatpickr", () => {
    const stack = fs.readFileSync(
      path.join(ROOT, "src/assets/theme-stack.css"),
      "utf8"
    );
    for (const marker of [
      "/* demo/theme-stack/main.css */",
      "/* demo/theme-stack/tailwind.css */",
      "/* demo/theme-stack/flatpickr.css */",
      "/* demo/theme-stack/app.css */",
      "/* demo/theme-stack/variables.css */",
      "/* demo/theme-stack/ionic.css */",
      "/* demo/theme-stack/apexcharts.css */",
      "/* demo/theme-stack/react.css */",
    ]) {
      expect([marker, stack.includes(marker)]).toEqual([marker, true]);
    }
    expect(stack).not.toContain("dcf-theme-stack-");
    expect(stack).not.toContain("/tmp/");
    expect(stack).toContain(".flatpickr-calendar");
  });
});
