#!/usr/bin/env node
/**
 * @file Demo theme-stack compiler.
 * @description Compiles the mirrored for-angular global style stack with Sass into the CSS
 * folder the Vite demo imports, in reference order: `main.scss` (which uses `core.css` from
 * `build:lib-css`, `main.no-core.scss`, `theme/utils/*.scss` and `variables.scss`), `app.scss`,
 * `variables.scss`, `overrides/ionic.scss`, `overrides/apexcharts.scss` and `global.scss`.
 * @summary CLI: `node scripts/build-theme-stack.mjs [--out <dir>] [--check]`.
 * `--out` defaults to `demo/theme-stack`; `--check` compiles into a temp directory and compares
 * the committed CSS byte-for-byte without writing it. Exits 0 on success, 1 when Sass fails or
 * the CSS is stale, and 2 for usage errors. `src/assets/core.css` must exist first
 * (`npm run build:lib-css`).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COMPILE_TARGETS, readOption } from "./theme-stack-manifest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const DEFAULT_OUT = path.join(ROOT, "demo", "theme-stack");

if (argv.includes("--help") || argv.includes("-h")) {
  console.log(
    [
      "Usage: node scripts/build-theme-stack.mjs [--out <dir>] [--check]",
      "",
      "Compile the mirrored for-angular style stack into the demo CSS files:",
      ...COMPILE_TARGETS.map(
        ({ source, output }) => `  ${source} -> ${output}`
      ),
      "",
      "Requires src/assets/core.css from `npm run build:lib-css`.",
    ].join("\n")
  );
  process.exit(0);
}

function binary(name) {
  return path.join(
    ROOT,
    "node_modules",
    ".bin",
    process.platform === "win32" ? `${name}.cmd` : name
  );
}

const outArg = readOption(argv, "--out");
const outDir = outArg ? path.resolve(ROOT, outArg) : DEFAULT_OUT;
const check = argv.includes("--check");

if (!fs.existsSync(path.join(ROOT, "src", "assets", "core.css"))) {
  console.error(
    "[build-theme-stack] missing src/assets/core.css; run `npm run build:lib-css` first"
  );
  process.exit(2);
}

if (!fs.existsSync(binary("sass"))) {
  console.error(
    "[build-theme-stack] sass binary not found; run `npm run do-install`"
  );
  process.exit(2);
}

const missingSources = COMPILE_TARGETS.filter(
  ({ source }) => !fs.existsSync(path.join(ROOT, source))
).map(({ source }) => source);
if (missingSources.length) {
  console.error(
    `[build-theme-stack] missing style source(s): ${missingSources.join(", ")}; run \`npm run sync:theme-stack\` first`
  );
  process.exit(2);
}

const targetDir = check
  ? fs.mkdtempSync(path.join(os.tmpdir(), "dcf-theme-stack-"))
  : outDir;
fs.mkdirSync(targetDir, { recursive: true });

try {
  for (const { source, output } of COMPILE_TARGETS) {
    execFileSync(
      binary("sass"),
      [path.join(ROOT, source), path.join(targetDir, output), "--no-source-map"],
      { cwd: ROOT, stdio: check ? "pipe" : "inherit" }
    );
  }

  const display = (file) => {
    const relative = path.relative(ROOT, file);
    return relative.startsWith("..") ? file : relative.split(path.sep).join("/");
  };

  if (!check) {
    for (const { output } of COMPILE_TARGETS) {
      console.log(`[build-theme-stack] wrote ${display(path.join(outDir, output))}`);
    }
  } else {
    const stale = [];
    for (const { output } of COMPILE_TARGETS) {
      const committedPath = path.join(outDir, output);
      const freshPath = path.join(targetDir, output);
      if (!fs.existsSync(committedPath)) {
        console.log(`MISSING ${display(committedPath)}`);
        stale.push(output);
      } else if (!fs.readFileSync(committedPath).equals(fs.readFileSync(freshPath))) {
        console.log(`STALE ${display(committedPath)}`);
        stale.push(output);
      } else {
        console.log(`ok ${display(committedPath)}`);
      }
    }
    if (stale.length) {
      console.error(
        `[build-theme-stack] stale demo CSS: ${stale.join(", ")}; run \`npm run build:theme-stack\``
      );
      process.exitCode = 1;
    }
  }
} finally {
  if (check) fs.rmSync(targetDir, { recursive: true, force: true });
}
