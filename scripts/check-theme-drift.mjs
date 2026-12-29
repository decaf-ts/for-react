#!/usr/bin/env node
/**
 * @file Theme drift detector for the copied for-angular theme sources.
 * @description Compares the four theme sources copied byte for byte from
 * `@decaf-ts/for-angular` against the reference checkout and reports each pair.
 * Prints `ok <path>` per equal pair, `DRIFT <path>` per differing file and
 * `MISSING <path>` when a source or target file is absent.
 * @summary CLI: `--source <dir>` (default `../for-angular`), `--target <dir>`
 * (default repository root). Exits 0 when every pair matches, 1 on drift or a
 * missing target file, and 2 when the source tree or a source file is absent.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Repository root resolved from this script's location. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Relative paths of the theme sources copied from for-angular. */
const THEME_PATHS = [
  "src/tailwind.theme.css",
  "src/assets/theme/breakpoints.scss",
  "src/assets/theme/variables.scss",
  "src/assets/theme/overrides/ionic.scss",
];

/**
 * @description Reads a `--flag value` or `--flag=value` option from argv.
 * @param {string[]} argv - Process arguments (without node and script).
 * @param {string} flag - Option name including the leading dashes.
 * @returns {string | undefined} The supplied value, or undefined.
 */
function readOption(argv, flag) {
  const index = argv.indexOf(flag);
  if (index !== -1) return argv[index + 1];
  const inline = argv.find((arg) => arg.startsWith(`${flag}=`));
  return inline ? inline.slice(flag.length + 1) : undefined;
}

const argv = process.argv.slice(2);
const sourceArg = readOption(argv, "--source");
const targetArg = readOption(argv, "--target");
const sourceRoot = path.resolve(ROOT, sourceArg ?? "../for-angular");
const targetRoot = path.resolve(ROOT, targetArg ?? ".");

let exitCode = 0;

for (const relativePath of THEME_PATHS) {
  const sourceFile = path.join(sourceRoot, relativePath);
  const targetFile = path.join(targetRoot, relativePath);

  if (!fs.existsSync(sourceFile)) {
    console.log(`MISSING ${relativePath}`);
    exitCode = 2;
    continue;
  }

  if (!fs.existsSync(targetFile)) {
    console.log(`MISSING ${relativePath}`);
    if (exitCode === 0) exitCode = 1;
    continue;
  }

  const matches = fs.readFileSync(sourceFile).equals(fs.readFileSync(targetFile));
  if (matches) {
    console.log(`ok ${relativePath}`);
  } else {
    console.log(`DRIFT ${relativePath}`);
    if (exitCode === 0) exitCode = 1;
  }
}

process.exit(exitCode);
