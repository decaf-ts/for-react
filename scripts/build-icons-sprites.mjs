#!/usr/bin/env node
/**
 * @file Icons sprite generator.
 * @description Copies the full Tabler outline sprite shipped by
 * `@tabler/icons-sprite` into the library assets. The full set stays on purpose:
 * downstream applications decide which icons they use, so trimming here would
 * silently break icons the library never references.
 * @summary CLI: `--out <path>` writes the sprite to a different file (used by
 * tests); the default target is `src/assets/icons-sprites.svg`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Repository root resolved from this script's location. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** Package sprite shipped by @tabler/icons-sprite. */
const SOURCE = path.join(
  ROOT,
  "node_modules",
  "@tabler",
  "icons-sprite",
  "dist",
  "tabler-sprite.svg"
);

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
const outArg = readOption(argv, "--out");
const target = outArg
  ? path.resolve(ROOT, outArg)
  : path.join(ROOT, "src", "assets", "icons-sprites.svg");

if (!fs.existsSync(SOURCE)) {
  console.error(`Source sprite not found at: ${SOURCE}`);
  process.exit(1);
}

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.copyFileSync(SOURCE, target);
console.log(
  `icons-sprites.svg synced to ${path.relative(ROOT, target).split(path.sep).join("/")} (full outline set).`
);
