#!/usr/bin/env node
/**
 * @file Theme stack drift detector.
 * @description Full-stack companion of `scripts/check-theme-drift.mjs`: compares every mirrored
 * for-angular style source against the reference checkout, byte-for-byte for the verbatim files
 * and against the expected adapted output for `src/tailwind.css` and `src/app.scss`.
 * @summary CLI: `node scripts/check-theme-stack.mjs [--source <dir>] [--target <dir>]`. Prints
 * `ok <path>`, `DRIFT <path>` or `MISSING <path>`. Exits 0 when every file matches, 1 on drift or
 * a missing target file, and 2 when the source tree or a source file is absent.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ADAPTED_PATHS,
  DEFAULT_SOURCE,
  readOption,
  VERBATIM_PATHS,
} from "./theme-stack-manifest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);

if (argv.includes("--help") || argv.includes("-h")) {
  console.log(
    [
      "Usage: node scripts/check-theme-stack.mjs [--source <dir>] [--target <dir>]",
      "",
      "Compare the mirrored style stack with the for-angular reference:",
      ...VERBATIM_PATHS.map((file) => `  verbatim ${file}`),
      ...ADAPTED_PATHS.map((entry) => `  adapted  ${entry.path} (${entry.description})`),
      "",
      "Use `node scripts/check-theme-drift.mjs` for the original four theme-drift pairs.",
    ].join("\n")
  );
  process.exit(0);
}

const sourceRoot = path.resolve(ROOT, readOption(argv, "--source") ?? DEFAULT_SOURCE);
const targetRoot = path.resolve(ROOT, readOption(argv, "--target") ?? ".");

let exitCode = 0;
const entries = [
  ...VERBATIM_PATHS.map((relativePath) => ({ relativePath, adapt: undefined })),
  ...ADAPTED_PATHS.map(({ path: relativePath, adapt }) => ({ relativePath, adapt })),
];

for (const { relativePath, adapt } of entries) {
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

  let expected;
  try {
    const raw = fs.readFileSync(sourceFile, "utf8");
    expected = adapt ? adapt(raw) : raw;
  } catch (error) {
    console.error(`ERROR ${relativePath}: ${error.message}`);
    if (exitCode === 0) exitCode = 1;
    continue;
  }

  if (adapt) {
    if (fs.readFileSync(targetFile, "utf8") === expected) {
      console.log(`ok ${relativePath}`);
    } else {
      console.log(`DRIFT ${relativePath}`);
      if (exitCode === 0) exitCode = 1;
    }
  } else if (fs.readFileSync(sourceFile).equals(fs.readFileSync(targetFile))) {
    console.log(`ok ${relativePath}`);
  } else {
    console.log(`DRIFT ${relativePath}`);
    if (exitCode === 0) exitCode = 1;
  }
}

process.exit(exitCode);
