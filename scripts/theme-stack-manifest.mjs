/**
 * @module for-react/scripts/theme-stack-manifest
 * @description Single source of truth for the for-angular demo style stack mirrored into this
 * repository and compiled for the Vite demo.
 * @summary Lists the source files copied byte-for-byte from `../for-angular`, the two files adapted
 * for the React host, and the Sass entry points compiled into `demo/theme-stack/`. The sync,
 * check and build scripts import this manifest so the three commands always agree on the stack.
 */

/** Default reference checkout directory relative to the repository root. */
export const DEFAULT_SOURCE = "../for-angular";

/**
 * Source files copied byte-for-byte from the reference checkout.
 * @type {readonly string[]}
 */
export const VERBATIM_PATHS = [
  "src/assets/main.scss",
  "src/assets/main.no-core.scss",
  "src/global.scss",
  "src/tailwind.theme.css",
  "src/assets/theme/breakpoints.scss",
  "src/assets/theme/variables.scss",
  "src/assets/theme/overrides/ionic.scss",
  "src/assets/theme/overrides/apexcharts.scss",
  "src/assets/theme/utils/a11y.scss",
  "src/assets/theme/utils/animation.scss",
  "src/assets/theme/utils/builder-dashboard.scss",
  "src/assets/theme/utils/flex.scss",
  "src/assets/theme/utils/grid.scss",
  "src/assets/theme/utils/math-keyboard.scss",
  "src/assets/theme/utils/tooltip.scss",
  "src/assets/theme/utils/visibility.scss",
  "src/assets/theme/utils/width.scss",
];

/**
 * @description Adapts the reference Tailwind entry to the React demo source tree.
 * @summary Keeps the reference file verbatim except for the `@source` scan globs, which also cover
 * `.tsx` files and the `demo/` folder.
 * @param {string} source - Reference `src/tailwind.css` content.
 * @return {string} The React-adapted Tailwind entry.
 * @throws {Error} When the reference source globs are missing (the reference file changed and the
 * adaptation needs review).
 */
export function adaptTailwindEntry(source) {
  const expected =
    '@source "./**/*.{html,ts}";\n@source "../src/**/*.{html,ts}";';
  const adapted =
    '@source "./**/*.{html,ts,tsx}";\n@source "../src/**/*.{html,ts,tsx}";\n@source "../demo/**/*.{ts,tsx}";\n@source "../.storybook/**/*.{ts,tsx}";';
  if (!source.includes(expected)) {
    throw new Error(
      "reference src/tailwind.css no longer matches the expected @source globs; update scripts/theme-stack-manifest.mjs"
    );
  }
  return source.replace(expected, adapted);
}

/**
 * @description Adapts the reference app stylesheet to the React repository.
 * @summary Drops the `graph-theme` header comment and use line because the React repository
 * does not ship `src/diagrams/assets/theme/graph-theme.scss`; every other rule stays
 * byte-identical.
 * @param {string} source - Reference `src/app.scss` content.
 * @return {string} The React-adapted app stylesheet.
 * @throws {Error} When the reference graph-theme block is missing.
 */
export function adaptAppScss(source) {
  const graphBlock = [
    "/*",
    " * Graph editor theme tokens (`--gx-*`, `--ngd-*`): host apps that render the graph",
    " * editor must load this file globally (see src/diagrams/assets/theme/graph-theme.scss).",
    " */",
    '@use "./diagrams/assets/theme/graph-theme";',
    "",
    "",
  ].join("\n");
  if (!source.startsWith(graphBlock)) {
    throw new Error(
      "reference src/app.scss no longer starts with the expected graph-theme block; update scripts/theme-stack-manifest.mjs"
    );
  }
  return source.slice(graphBlock.length);
}

/**
 * Reference files that require a documented host adaptation before being mirrored.
 * @type {readonly {path: string, description: string, adapt: (source: string) => string}[]}
 */
export const ADAPTED_PATHS = [
  {
    path: "src/tailwind.css",
    description: "React source globs (.tsx plus demo/)",
    adapt: adaptTailwindEntry,
  },
  {
    path: "src/app.scss",
    description: "drops the unavailable graph-theme block",
    adapt: adaptAppScss,
  },
];

/**
 * Style entry points compiled once into the theme stack folder, in reference `angular.json`
 * order (`main.scss` pulls `core.css`, `main.no-core.scss`, the theme utils and
 * `variables.scss`). `react.scss` is React-only (no Angular reference) and `global.scss` is the
 * consumer entry that re-exports `main.scss`.
 * @type {readonly {source: string, output: string, tool: "sass" | "tailwindcss" | "copy"}[]}
 */
export const COMPILE_TARGETS = [
  { source: "src/assets/main.scss", output: "main.css", tool: "sass" },
  { source: "src/tailwind.css", output: "tailwind.css", tool: "tailwindcss" },
  { source: "node_modules/flatpickr/dist/flatpickr.min.css", output: "flatpickr.css", tool: "copy" },
  { source: "src/app.scss", output: "app.css", tool: "sass" },
  { source: "src/assets/theme/variables.scss", output: "variables.css", tool: "sass" },
  { source: "src/assets/theme/overrides/ionic.scss", output: "ionic.css", tool: "sass" },
  { source: "src/assets/theme/overrides/apexcharts.scss", output: "apexcharts.css", tool: "sass" },
  { source: "src/assets/theme/overrides/react.scss", output: "react.css", tool: "sass" },
  { source: "src/global.scss", output: "global.css", tool: "sass" },
];

/**
 * Ordered global layer of the single compiled stack. Angular `styles` order first (`main`,
 * `tailwind`, `flatpickr`, `app`, `variables`, `ionic`, `apexcharts`; `gridstack` and
 * `graph-theme` omitted), then the React-only overrides.
 * @type {readonly string[]}
 */
export const STACK_GLOBAL_OUTPUTS = [
  "main.css",
  "tailwind.css",
  "flatpickr.css",
  "app.css",
  "variables.css",
  "ionic.css",
  "apexcharts.css",
  "react.css",
];

/**
 * @description Folder holding the per-entry compiled CSS, relative to the repository root.
 * @type {string}
 */
export const STACK_ENTRY_DIR = "demo/theme-stack";

/**
 * @description Compiled stack shared by the demo, Storybook and the published `lib/styles.css`.
 * @summary Concatenates the ordered global layer and every component sheet under
 * {@link LEGACY_STYLE_ROOT}, sorted by path.
 * @type {string}
 */
export const STACK_OUTPUT = "src/assets/theme-stack.css";

/**
 * @description Folder whose `**\/*.css` component sheets are appended to the stack, sorted by path.
 * @type {string}
 */
export const LEGACY_STYLE_ROOT = "src/lib";

/**
 * @description Reads a `--flag value` or `--flag=value` option from argv.
 * @param {string[]} argv - Process arguments (without node and script).
 * @param {string} flag - Option name including the leading dashes.
 * @return {string | undefined} The supplied value, or undefined.
 */
export function readOption(argv, flag) {
  const index = argv.indexOf(flag);
  if (index !== -1) return argv[index + 1];
  const inline = argv.find((arg) => arg.startsWith(`${flag}=`));
  return inline ? inline.slice(flag.length + 1) : undefined;
}
