/**
 * @module tests/unit/styling/tailwind-foundation.spec
 * @description Proves the R05 Tailwind 4 foundation: the copied theme tokens,
 * both entries' dark variant and source scan, the dark-variant compile and the
 * committed core CSS and compiled Ionic overrides.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

jest.setTimeout(30000);

const ROOT = path.resolve(__dirname, "../../..");
const TAILWIND_BIN = path.join(
  ROOT,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tailwindcss.cmd" : "tailwindcss"
);

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

const tempDirs: string[] = [];

afterAll(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("tailwind foundation", () => {
  it("exposes the copied theme tokens", () => {
    const theme = read("src/tailwind.theme.css");
    for (const token of [
      "--color-primary: #5b2ecc",
      "--color-primary-500: var(--dcf-color-primary, #5b2ecc)",
      "--color-error-500",
      "--shadow-theme-xs",
      "--shadow-theme-sm",
      "--shadow-focus-ring",
      "--animate-slide-top",
      "@utility menu-item",
      "@utility menu-item-active",
      "@utility menu-item-child-active",
      "@utility menu-item-child-inactive",
    ]) {
      expect(theme).toContain(token);
    }
  });

  it("declares the dark variant inline and narrows the source scan", () => {
    const libEntry = read("src/tailwind.lib.css");
    const appEntry = read("src/tailwind.css");

    for (const entry of [libEntry, appEntry]) {
      expect(entry).toContain('@import "tailwindcss"');
      expect(entry).toMatch(/@import "\.\/tailwind\.theme\.css"/);
      expect(entry).toContain(
        "@custom-variant dark (&:where(.dcf-palette-dark, .dcf-palette-dark *));"
      );
    }

    // The shipped utilities entry disables automatic project scanning and lists its sources.
    expect(libEntry).toContain('@import "tailwindcss" source(none);');
    expect(libEntry).toContain('@source "./**/*.{ts,tsx}";');
    expect(libEntry).toContain('@source "./lib/**/*.{ts,tsx}";');
    for (const excluded of [
      "../**/*.stories.*",
      "../tests",
      "../demo",
      "../workdocs",
      "../scripts",
    ]) {
      expect(libEntry).toContain(`@source not "${excluded}";`);
    }
    // The mirrored app entry carries the adapted globs; the build injects `source(none)` when
    // compiling the shared stack so repository docs never leak class candidates.
    expect(appEntry).toContain('@source "../src/**/*.{html,ts,tsx}";');
    expect(appEntry).toContain('@source "../demo/**/*.{ts,tsx}";');
    expect(read("scripts/build-theme-stack.mjs")).toContain("source(none)");
  });

  it("compiles the dark variant to the palette class and never to prefers-color-scheme", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dcf-tw-probe-"));
    tempDirs.push(dir);
    fs.copyFileSync(
      path.join(ROOT, "src/tailwind.theme.css"),
      path.join(dir, "tailwind.theme.css")
    );
    fs.writeFileSync(
      path.join(dir, "probe.html"),
      '<div class="dark:bg-primary-500"></div>',
      "utf8"
    );
    const tailwindCss = path
      .join(ROOT, "node_modules/tailwindcss/index.css")
      .split(path.sep)
      .join("/");
    const probeCss = [
      `@import "${tailwindCss}";`,
      '@import "./tailwind.theme.css";',
      "@custom-variant dark (&:where(.dcf-palette-dark, .dcf-palette-dark *));",
      '@source "./probe.html";',
    ].join("\n");
    const input = path.join(dir, "probe.css");
    const output = path.join(dir, "out.css");
    fs.writeFileSync(input, probeCss, "utf8");

    const result = spawnSync(TAILWIND_BIN, ["-i", input, "-o", output], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(result.status).toBe(0);

    const compiled = fs.readFileSync(output, "utf8");
    expect(compiled).toContain(".dcf-palette-dark");
    expect(compiled).not.toContain("prefers-color-scheme");
  });

  it("compiles the library entry into core css and the ionic overrides into css", () => {
    const script = read("scripts/build-lib-css.mjs");
    for (const marker of [
      "src/tailwind.lib.css",
      "src/assets/core.css",
      "--minify",
      "ionic.scss",
      "ionic.css",
    ]) {
      expect(script).toContain(marker);
    }

    const core = read("src/assets/core.css");
    expect(core).toContain("tailwindcss v4");
    expect(core).toMatch(/--color-primary:\s*#5b2ecc/i);

    const ionic = read("src/assets/theme/overrides/ionic.css");
    for (const marker of [
      "--dcf-control-height: 2.25rem",
      "--dcf-size-touch: 42px",
      "--text-xs:",
      "--ion-color-primary: var(--dcf-color-primary)",
      ".dcf-palette-dark",
    ]) {
      expect(ionic).toContain(marker);
    }
  });

  it("keeps compiled core css free of placeholder values and carries the theme", () => {
    const core = read("src/assets/core.css");
    expect(core).not.toMatch(/#\.\.\./);
    expect(core).not.toMatch(/:\s*#[^0-9a-fA-F;{},)\s]/);
    expect(core).toMatch(/--color-primary:\s*#5b2ecc/i);
  });
});
