#!/usr/bin/env node
/**
 * @file Built stylesheet bundler.
 * @description Writes the published stylesheets after the package build. The
 * root `lib/styles.css` concatenates the compiled Tailwind core
 * (`src/assets/core.css`), the compiled Ionic overrides
 * (`src/assets/theme/overrides/ionic.css`) and the legacy `src/lib/**\/*.css`
 * component sheets sorted by path; the script also copies
 * `src/assets/icons-sprites.svg` to `lib/assets/icons-sprites.svg` and
 * `src/assets/images/grid-image/` to `lib/assets/images/grid-image/`. Entry
 * bundles (`lib/<entry>/styles.css`) keep their legacy component sheets.
 * Exits 1 when the build directory, either compiled stylesheet or the icons
 * sprite is missing, without writing the affected output.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

const COMPILED_CORE = path.join(root, "src", "assets", "core.css");
const COMPILED_THEME = path.join(
  root,
  "src",
  "assets",
  "theme",
  "overrides",
  "ionic.css"
);
const ICONS_SPRITE_SOURCE = path.join(root, "src", "assets", "icons-sprites.svg");
const ICONS_SPRITE_OUTPUT = path.join(root, "lib", "assets", "icons-sprites.svg");
const GRID_IMAGE_SOURCE = path.join(root, "src", "assets", "images", "grid-image");
const GRID_IMAGE_OUTPUT = path.join(root, "lib", "assets", "images", "grid-image");

function walk(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(full);
      if (entry.isFile() && entry.name.endsWith(".css")) return [full];
      return [];
    });
}

function filePart(file) {
  const relative = path.relative(root, file).split(path.sep).join("/");
  return `\n/* ${relative} */\n${fs.readFileSync(file, "utf8").trim()}\n`;
}

function bundle(sourceRoot, outFile, header) {
  if (!fs.existsSync(sourceRoot)) {
    console.error(`[bundle-styles] missing source directory: ${sourceRoot}`);
    process.exit(1);
  }

  const files = walk(sourceRoot);
  const parts = [`/* ${header} (generated) */`, ...files.map(filePart)];

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, `${parts.join("\n")}\n`, "utf8");
  console.log(
    `[bundle-styles] wrote ${path.relative(root, outFile)} from ${files.length} stylesheets`
  );
}

function bundleRootStyles(outFile, header) {
  const missing = [COMPILED_CORE, COMPILED_THEME].filter(
    (file) => !fs.existsSync(file)
  );
  if (missing.length) {
    console.error(
      `[bundle-styles] missing compiled stylesheet(s): ${missing
        .map((file) => path.relative(root, file).split(path.sep).join("/"))
        .join(", ")}; run build:lib-css first`
    );
    process.exit(1);
  }

  const legacyRoot = path.join(root, "src", "lib");
  if (!fs.existsSync(legacyRoot)) {
    console.error(`[bundle-styles] missing source directory: ${legacyRoot}`);
    process.exit(1);
  }
  const legacy = walk(legacyRoot);
  const parts = [
    `/* ${header} (generated) */`,
    filePart(COMPILED_CORE),
    filePart(COMPILED_THEME),
    ...legacy.map(filePart),
  ];

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, `${parts.join("\n")}\n`, "utf8");
  console.log(
    `[bundle-styles] wrote ${path.relative(root, outFile)} from 2 compiled stylesheets and ${legacy.length} component stylesheets`
  );
}

function copyIconsSprite() {
  if (!fs.existsSync(ICONS_SPRITE_SOURCE)) {
    console.error(
      `[bundle-styles] missing icons sprite: ${path.relative(root, ICONS_SPRITE_SOURCE).split(path.sep).join("/")}; run build:icons first`
    );
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(ICONS_SPRITE_OUTPUT), { recursive: true });
  fs.copyFileSync(ICONS_SPRITE_SOURCE, ICONS_SPRITE_OUTPUT);
  console.log(
    `[bundle-styles] copied ${path.relative(root, ICONS_SPRITE_OUTPUT).split(path.sep).join("/")}`
  );
}

function copyGridImages() {
  if (!fs.existsSync(GRID_IMAGE_SOURCE)) {
    console.error(
      `[bundle-styles] missing grid image directory: ${path.relative(root, GRID_IMAGE_SOURCE).split(path.sep).join("/")}`
    );
    process.exit(1);
  }
  fs.mkdirSync(GRID_IMAGE_OUTPUT, { recursive: true });
  const files = fs
    .readdirSync(GRID_IMAGE_SOURCE, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of files) {
    fs.copyFileSync(
      path.join(GRID_IMAGE_SOURCE, entry.name),
      path.join(GRID_IMAGE_OUTPUT, entry.name)
    );
  }
  console.log(
    `[bundle-styles] copied ${files.length} grid images to ${path.relative(root, GRID_IMAGE_OUTPUT).split(path.sep).join("/")}`
  );
}

if (!fs.existsSync(path.join(root, "lib"))) {
  console.error("[bundle-styles] missing lib directory; run build-scripts first");
  process.exit(1);
}

bundleRootStyles(
  path.join(root, "lib", "styles.css"),
  "@decaf-ts/for-react component styles"
);

copyIconsSprite();
copyGridImages();

bundle(
  path.join(root, "src", "gantt"),
  path.join(root, "lib", "gantt", "styles.css"),
  "@decaf-ts/for-react/gantt adapter styles"
);

bundle(
  path.join(root, "src", "diagrams"),
  path.join(root, "lib", "diagrams", "styles.css"),
  "@decaf-ts/for-react/diagrams adapter styles"
);

bundle(
  path.join(root, "src", "cron"),
  path.join(root, "lib", "cron", "styles.css"),
  "@decaf-ts/for-react/cron adapter styles"
);

bundle(
  path.join(root, "src", "calendar"),
  path.join(root, "lib", "calendar", "styles.css"),
  "@decaf-ts/for-react/calendar component styles"
);

bundle(
  path.join(root, "src", "kanban"),
  path.join(root, "lib", "kanban", "styles.css"),
  "@decaf-ts/for-react/kanban component styles"
);

bundle(
  path.join(root, "src", "scrum"),
  path.join(root, "lib", "scrum", "styles.css"),
  "@decaf-ts/for-react/scrum component styles"
);

bundle(
  path.join(root, "src", "storyboard"),
  path.join(root, "lib", "storyboard", "styles.css"),
  "@decaf-ts/for-react/storyboard component styles"
);

bundle(
  path.join(root, "src", "charts"),
  path.join(root, "lib", "charts", "styles.css"),
  "@decaf-ts/for-react/charts component styles"
);

bundle(
  path.join(root, "src", "agent"),
  path.join(root, "lib", "agent", "styles.css"),
  "@decaf-ts/for-react/agent component styles"
);
