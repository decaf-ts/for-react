#!/usr/bin/env node
/**
 * @module for-react/scripts/copy-json-assets
 * @summary Mirrors JSON modules emitted into `lib/esm` into `lib/cjs`.
 * @description `build-scripts` converts the esm output to cjs by transpiling
 * only `.js` files, so JSON modules resolved through `resolveJsonModule` are
 * absent from `lib/cjs` and every cjs require of the i18n loader fails with
 * `Cannot find module './data/en.json'`.
 *
 * This post-build step (Node built-ins only) copies every JSON file under
 * `lib/esm` to the same relative path under `lib/cjs` and fails when the esm
 * tree or its JSON files are missing.
 */
import fs from "node:fs";
import path from "node:path";

/** Absolute repository root the script is invoked from (`process.cwd()`). */
const root = process.cwd();
/** Absolute path to the emitted esm tree (`lib/esm`). */
const esmRoot = path.join(root, "lib", "esm");
/** Absolute path to the emitted cjs tree (`lib/cjs`). */
const cjsRoot = path.join(root, "lib", "cjs");

/**
 * @description Recursively collects JSON files beneath `dir`.
 * @param {string} dir - Absolute directory to descend into.
 * @returns {string[]} Absolute paths of every `.json` file found.
 */
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    if (entry.isFile() && entry.name.endsWith(".json")) return [full];
    return [];
  });
}

if (!fs.existsSync(esmRoot)) {
  console.error(
    "[copy-json-assets] missing lib/esm; run build-scripts first"
  );
  process.exit(1);
}

const files = walk(esmRoot);
if (!files.length) {
  console.error("[copy-json-assets] no json files found in lib/esm");
  process.exit(1);
}

for (const file of files) {
  const target = path.join(cjsRoot, path.relative(esmRoot, file));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(file, target);
}

console.log(
  `[copy-json-assets] copied ${files.length} json file(s) to lib/cjs`
);
