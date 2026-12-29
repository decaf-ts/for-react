# Review head proofs - R05 styling-foundation

Reviewer runs at head `0be840c` on `DECAF-895_newForReact`, 2026-12-29, from the repository root, one
heavy command at a time. Base `5c5a704ac9ddc3ae2f2804eb5f4a14637ddff952`.

## Run peers

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/package-peers.spec.ts
```

Printed:

```
PASS tests/unit/styling/package-peers.spec.ts
  styling foundation package contract
    ✓ declares Ionic 9.1 and React Router 7 peers as required
    ✓ declares Tailwind Storybook and icons tooling in the planned ranges
    ✓ wires the styling build icons drift and storybook scripts
    ✓ maps the assets export to the emitted library folder
```

## Run theme-drift

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/theme-drift.spec.ts
```

Printed:

```
PASS tests/unit/styling/theme-drift.spec.ts
  check-theme-drift
    ✓ reports matching copied themes with ok lines and exit 0
    ✓ reports drift when a copied file differs and exits 1
    ✓ reports missing target and source files with exit codes
```

## Run icons

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/icons-sprite.spec.ts
```

Printed:

```
PASS tests/unit/styling/icons-sprite.spec.ts
  icons sprite
    ✓ committed sprite carries the tabler symbol defs
    ✓ build script writes the sprite from the package into the requested path
```

## Run tailwind

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/tailwind-foundation.spec.ts
```

Printed:

```
PASS tests/unit/styling/tailwind-foundation.spec.ts
  tailwind foundation
    ✓ exposes the copied theme tokens
    ✓ declares the dark variant inline and narrows the source scan
    ✓ compiles the dark variant to the palette class and never to prefers-color-scheme
    ✓ compiles the library entry into core css and the ionic overrides into css
    ✓ keeps compiled core css free of placeholder values and carries the theme
```

## Run styles-bundle

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/styles-bundle.spec.ts
```

Printed:

```
PASS tests/unit/styling/styles-bundle.spec.ts
  bundle-styles
    ✓ copies the icons sprite into the library assets
    ✓ orders compiled core theme and legacy styles
    ✓ fails without the compiled inputs
```

## Run ionic-base

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/ionic-base.spec.ts
```

Printed:

```
PASS tests/unit/styling/ionic-base.spec.ts
  ionic base
    ✓ does not call setupIonicReact on import
    ✓ calls setupIonicReact with the supplied config and tolerates repeated calls
    ✓ exports setupDecafIonic from the root and keeps theme-testing internal
```

## Run theme-testing

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/theme-testing.spec.tsx
```

Printed:

```
PASS tests/unit/styling/theme-testing.spec.tsx
  theme-testing
    ✓ passes for a component that renders merged theme classes and restores defaults
    ✓ throws when an active theme slot does not reach the DOM
    ✓ skips inactive and duplicate slots and requires a proven leaf
    ✓ inspects the supplied container and defaults to document.body
    ✓ imports neither a test runner nor React
```

## Run storybook

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/storybook-config.spec.ts
```

Printed:

```
PASS tests/unit/styling/storybook-config.spec.ts
  storybook foundation
    ✓ configures the React Vite framework addons assets and Tailwind plugin
    ✓ preview imports the theme dark toolbar and Ionic setup
    ✓ ships a smoke story for the theme tokens
```

Combined styling run (`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/`):
`Test Suites: 8 passed, 8 total`, `Tests: 28 passed, 28 total`.

## Run drift-cli

```
node scripts/check-theme-drift.mjs
```

Printed:

```
ok src/tailwind.theme.css
ok src/assets/theme/breakpoints.scss
ok src/assets/theme/variables.scss
ok src/assets/theme/overrides/ionic.scss
exit=0
```

Byte comparison against `../for-angular` at `dade79394ce1abcf4edcb0c17399b630f8a09f9b`:

```
same src/tailwind.theme.css
same src/assets/theme/breakpoints.scss
same src/assets/theme/variables.scss
same src/assets/theme/overrides/ionic.scss
```

## Run legacy

```
NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/surface.spec.ts \
  tests/unit/engine/core/exports.spec.ts tests/unit/services.spec.ts
```

Printed:

```
PASS tests/unit/surface.spec.ts
PASS tests/unit/engine/core/exports.spec.ts
PASS tests/unit/services.spec.ts
Test Suites: 3 passed, 3 total
Tests:       23 passed, 23 total
```

## Build: lint, tsc, build:prod, test:lib

- `npm run lint` -> exit 0, `eslint .` clean (also exit 0 after `npm run build-storybook`,
  with `storybook-static/` present).
- `npx tsc --noEmit -p tsconfig.json` -> exit 0.
- `npm run build:prod` -> exit 0:

```
[fix-declaration-specifiers] repaired 1404 specifier(s) across 476 of 682 declaration file(s); all relative specifiers resolve
[copy-json-assets] copied 2 json file(s) to lib/cjs
[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css
[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets and 9 component stylesheets
[bundle-styles] copied lib/assets/icons-sprites.svg
[bundle-styles] wrote lib/gantt/styles.css from 1 stylesheets
[bundle-styles] wrote lib/diagrams/styles.css from 1 stylesheets
[bundle-styles] wrote lib/cron/styles.css from 3 stylesheets
[bundle-styles] wrote lib/calendar/styles.css from 1 stylesheets
[bundle-styles] wrote lib/kanban/styles.css from 1 stylesheets
[bundle-styles] wrote lib/scrum/styles.css from 1 stylesheets
[bundle-styles] wrote lib/storyboard/styles.css from 1 stylesheets
[bundle-styles] wrote lib/charts/styles.css from 1 stylesheets
[bundle-styles] wrote lib/agent/styles.css from 1 stylesheets
```

`git status --porcelain` after the build showed no modified tracked file (the compiled outputs stayed
identical).

- `npm run test:lib` -> exit 0:

```
PASS  root styles.css carries compiled theme
PASS  assets/icons-sprites.svg emitted
PASS  esm and cjs subpath parity
test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
```

## Run full

```
npm run test:all
```

Printed:

```
Test Suites: 193 passed, 193 total
Tests:       2735 passed, 2735 total
Time:        57.688 s
```

Proof lines observed in the full run: `PASS tests/unit/surface.spec.ts`,
`PASS tests/unit/engine/core/exports.spec.ts`, `PASS tests/unit/services.spec.ts`,
`PASS tests/integration/calendar-packaging.spec.ts` (plus the other `*-packaging.spec.ts` files).

## Storybook build (C20)

```
npm run build-storybook
```

Printed:

```
Vite ✓ built in 5.04s
◇  Output directory:
│  /home/demerson/development/pdm/decaf/decaf-ts/for-react/storybook-static
└  Storybook build completed successfully
```

- `rg -o 'foundation-theme--tokens' storybook-static/index.json` -> `foundation-theme--tokens`.
- `git check-ignore storybook-static` -> `storybook-static`; `git status --porcelain` shows no
  `storybook-static` entry.

## Fresh compile comparison

Compiled to a temp directory with the same binaries (`node_modules/.bin/tailwindcss -i
src/tailwind.lib.css -o <tmp>/core.css --minify` and `node_modules/.bin/sass
src/assets/theme/overrides/ionic.scss <tmp>/ionic.css --no-source-map`):

```
core.css identical
ionic.css identical
```

## Sprite and lockfile

- `cmp src/assets/icons-sprites.svg node_modules/@tabler/icons-sprite/dist/tabler-sprite.svg` ->
  identical.
- `package-lock.json` root `dependencies`/`devDependencies`/`peerDependencies` match `package.json`
  (no mismatch printed); lockfileVersion 3; resolved versions `@ionic/react` 9.1.2, `tailwindcss`
  4.3.5, `storybook` 10.6.11, `sass` 1.109.0, `@tabler/icons-sprite` 3.63.0.

## Run circular and check-program

```
npm run test:circular
```

Printed: `Congratulations, no circular dependency was found in your project.` (exit 0).

```
node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
```

Printed: `ok: 34 rows, 357 for-angular sources, 25 contracts` (exit 0).
