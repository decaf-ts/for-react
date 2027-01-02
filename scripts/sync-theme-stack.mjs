#!/usr/bin/env node
/**
 * @file Theme stack sync.
 * @description Mirrors the for-angular demo global style stack into this repository: copies the
 * shared Sass/PostCSS sources byte-for-byte and applies the two documented React host adaptations
 * (`tailwind.css` source globs, `app.scss` graph-theme block). The generated CSS stays owned by
 * `scripts/build-theme-stack.mjs`.
 * @summary CLI: `node scripts/sync-theme-stack.mjs [--source <dir>] [--target <dir>] [--dry-run]`.
 * `--source` defaults to `../for-angular`, `--target` to the repository root. Exits 0 on success,
 * 1 when an adaptation fails, and 2 when the reference tree or a source file is missing.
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
      "Usage: node scripts/sync-theme-stack.mjs [--source <dir>] [--target <dir>] [--dry-run]",
      "",
      "Copy the for-angular demo style stack into the repository mirror:",
      ...VERBATIM_PATHS.map((file) => `  copy  ${file}`),
      ...ADAPTED_PATHS.map((entry) => `  adapt ${entry.path} (${entry.description})`),
      "",
      "Run scripts/build-theme-stack.mjs afterwards to regenerate demo/theme-stack/*.css.",
    ].join("\n")
  );
  process.exit(0);
}

const sourceRoot = path.resolve(ROOT, readOption(argv, "--source") ?? DEFAULT_SOURCE);
const targetRoot = path.resolve(ROOT, readOption(argv, "--target") ?? ".");
const dryRun = argv.includes("--dry-run");

if (!fs.existsSync(sourceRoot)) {
  console.error(`Reference source tree not found: ${sourceRoot}`);
  process.exit(2);
}

const entries = [
  ...VERBATIM_PATHS.map((relativePath) => ({ relativePath, adapt: undefined })),
  ...ADAPTED_PATHS.map(({ path: relativePath, adapt }) => ({ relativePath, adapt })),
];

let exitCode = 0;
for (const { relativePath, adapt } of entries) {
  const sourceFile = path.join(sourceRoot, relativePath);
  const targetFile = path.join(targetRoot, relativePath);
  if (!fs.existsSync(sourceFile)) {
    console.log(`MISSING ${relativePath}`);
    exitCode = 2;
    continue;
  }
  let content;
  try {
    const raw = fs.readFileSync(sourceFile, "utf8");
    content = adapt ? adapt(raw) : raw;
  } catch (error) {
    console.error(`ERROR ${relativePath}: ${error.message}`);
    exitCode = 1;
    continue;
  }
  if (dryRun) {
    console.log(`would sync ${relativePath}`);
    continue;
  }
  fs.mkdirSync(path.dirname(targetFile), { recursive: true });
  fs.writeFileSync(targetFile, content);
  console.log(`sync ${relativePath}`);
}

process.exit(exitCode);
