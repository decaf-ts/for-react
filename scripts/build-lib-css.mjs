#!/usr/bin/env node
/**
 * @file Library CSS compiler.
 * @description Compiles the two shipped stylesheets from the copied theme
 * sources: Tailwind 4 over `src/tailwind.lib.css` into `src/assets/core.css`
 * with `--minify`, and Sass over `src/assets/theme/overrides/ionic.scss` into
 * `src/assets/theme/overrides/ionic.css`. Both outputs are committed and
 * consumed by `scripts/bundle-styles.mjs`.
 * @summary Run from the repository root: `npm run build:lib-css`.
 * @throws {Error} When the Tailwind CLI or Sass compile fails.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Repository root resolved from this script's location. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * @description Resolves a local dependency CLI binary for the current platform.
 * @param {string} name - Binary name installed under `node_modules/.bin`.
 * @returns {string} Absolute path to the binary.
 */
function binary(name) {
  return path.join(
    ROOT,
    "node_modules",
    ".bin",
    process.platform === "win32" ? `${name}.cmd` : name
  );
}

const IONIC_SCSS = path.join(
  ROOT,
  "src",
  "assets",
  "theme",
  "overrides",
  "ionic.scss"
);
const IONIC_CSS = path.join(
  ROOT,
  "src",
  "assets",
  "theme",
  "overrides",
  "ionic.css"
);

fs.mkdirSync(path.dirname(IONIC_CSS), { recursive: true });

execFileSync(
  binary("tailwindcss"),
  ["-i", "src/tailwind.lib.css", "-o", "src/assets/core.css", "--minify"],
  { cwd: ROOT, stdio: "inherit" }
);

execFileSync(binary("sass"), [IONIC_SCSS, IONIC_CSS, "--no-source-map"], {
  cwd: ROOT,
  stdio: "inherit",
});

console.log(
  "[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css"
);
