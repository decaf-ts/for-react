import globals from "globals";
import pluginJs from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";

export default [
  { files: ["**/*.{js,mjs,cjs,ts}"] },
  {
    ignores: [
      "lib",
      "bin",
      "dist",
      "dist-demo",
      "storybook-static",
      "docs",
      "gulpfile.js",
      "workdocs",
      "!src/**/*",
      "!tests/**/*",
      "tests/bundling/**/*",
      "tests/web/**/*",
    ],
  },
  { languageOptions: { globals: globals.browser } },
  {
    files: ["**/*.cjs"],
    languageOptions: { globals: globals.node, sourceType: "commonjs" },
  },
  {
    files: ["**/*.mjs"],
    languageOptions: { globals: globals.node, sourceType: "module" },
  },
  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  eslintConfigPrettier,
  {
    rules: {
      // '@typescript-eslint/interface-name-prefix': 'off',
      // '@typescript-eslint/explicit-function-return-type': 'off',
      // '@typescript-eslint/explicit-module-boundary-types': 'off',
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  // The ascii entries vendor the bas3line/ascii source (MIT) at a pinned commit with only import and
  // type-config adaptations. Its compact comma-expression style and control-character regexes are
  // part of the parity baseline, so the rules below stay off for the ported files only; the React
  // components under src/ascii/components keep the full library rule set.
  {
    files: ["src/ascii/**/*.ts", "src/ascii-core/**/*.ts", "src/ascii-kit/**/*.ts"],
    ignores: ["src/ascii/components/**"],
    rules: {
      "@typescript-eslint/ban-types": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "no-control-regex": "off",
      "prefer-const": "off",
    },
  },
  // The ascii-kit specs are mechanical Jest ports of the vendored upstream kit tests (same
  // pinned commit as the ascii entries); keep the upstream test style intact.
  {
    files: ["tests/unit/ascii-kit/**/*.ts"],
    rules: {
      "@typescript-eslint/ban-types": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "no-sparse-arrays": "off",
      "no-control-regex": "off",
      "prefer-const": "off",
    },
  },
];
