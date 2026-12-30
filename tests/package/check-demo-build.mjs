#!/usr/bin/env node
// Verifies the compiled demo CSS carries the shared Tailwind theme tokens and the
// shell and subpath marker classes. Run after `npm run build:demo`.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const assetsDir = join(root, "dist-demo", "assets");
const markers = ["--dcf-control-height", ".rounded-lg", ".dcf-cron", ".dcf-gantt", ".dcf-shell"];

if (!existsSync(assetsDir)) {
  console.error(`demo build check failed: missing ${assetsDir}; run npm run build:demo first`);
  process.exit(1);
}

const cssFiles = readdirSync(assetsDir).filter((name) => name.endsWith(".css"));
if (cssFiles.length === 0) {
  console.error(`demo build check failed: no CSS files under ${assetsDir}`);
  process.exit(1);
}

const css = cssFiles.map((name) => readFileSync(join(assetsDir, name), "utf8")).join("\n");
const missing = markers.filter((marker) => !css.includes(marker));

if (missing.length > 0) {
  console.error(`demo build check failed: missing markers ${missing.join(", ")} in ${cssFiles.join(", ")}`);
  process.exit(1);
}

console.log("demo build check OK");
