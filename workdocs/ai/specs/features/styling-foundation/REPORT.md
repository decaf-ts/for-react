# REPORT - R05 styling-foundation

**Base commit:** 5c5a704ac9ddc3ae2f2804eb5f4a14637ddff952

## Playbook

feature

## Throughput

- **Blocking first steps:** the dependency edit and `npm run do-install` land first because Tailwind, Sass, Storybook,
  Ionic 9.1 and React Router 7 are not installed at baseline; every later slice compiles or imports them. The copied
  theme sources (S1) also block the Tailwind/compiled outputs (S2) and Storybook (S3).
- **Independent workstreams:** the drift script, sprite script, Ionic helper and theme-testing helper touch disjoint
  files; the task page requires a single thread and no subagents, so the implementer runs the slices in order.
- **Shared mutable state:** `package.json`, `package-lock.json`, `src/lib/public-apis.ts`, `scripts/test-lib.mjs`,
  `scripts/bundle-styles.mjs` and `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` are shared
  (W3) and are edited in the last commit of the row on top of the branch tip; no concurrent writer.
- **Smallest safe decomposition:** one implementer, four slices matching `checks.md` (S1 dependency contract, copied
  theme sources and sprite; S2 Tailwind theme, dark variant and compiled styles; S3 Ionic base and theme-override
  helper; S4 Storybook, packaging, compatibility and gates), each with its own spec files and commits.

## Decision

Chosen lens: **P1 - copied sources plus a two-stage compile** (`evidence/PROPOSALS.md`). P2 (React-native translation
without copied SCSS) loses because AD-006 requires the themes and tokens copied from for-angular and the roadmap asks
for the drift script; P3 (publish sources and let consumers compile) loses because the roadmap asks for a compiled
`styles.css` and consumers must not need Tailwind or Sass. The change admits more than one valid shape, so the
proposals were written before judging.

DECISION FLAGGED FOR REVIEW: `lib/styles.css` keeps the existing legacy `src/lib/**/*.css` sheets after the compiled
Tailwind core and compiled theme/Ionic overrides vs replacing `lib/styles.css` with compiled Tailwind only — W5 keeps
the legacy components styled and the branch green until each component row deletes its own CSS; the export path and
its additive layers stay compatible.

DECISION FLAGGED FOR REVIEW: the library Tailwind entry is `src/tailwind.lib.css` (for-react `src` root) vs the
for-angular path `src/lib/tailwind.lib.css` — `src/lib/tailwind.lib.css` is outside the R05 `scopes.json` target while
`src/tailwind*` is inside it; the `@source "./lib/**/*.{ts,tsx}"` scan still covers the library sources.

DECISION FLAGGED FOR REVIEW: `src/assets/icons-sprites.svg` is copied to `lib/assets/icons-sprites.svg` by
`scripts/bundle-styles.mjs` and `package.json` gains `"./assets/*": "./lib/assets/*"` vs leaving the sprite only in
`src/assets` for Storybook — consumers need one shipped path for `assets/icons-sprites.svg`, matching the existing
`./styles.css` -> `./lib/styles.css` convention.

DECISION FLAGGED FOR REVIEW: `setupDecafIonic(config?: IonicConfig): void` wraps Ionic React's `setupIonicReact(config)`
and is exported from the root vs re-exporting `setupIonicReact` directly — the wrapper gives the library one documented
boot call, stays side-effect free at import time (C9/I6), and Storybook/later rows call it.

DECISION FLAGGED FOR REVIEW: `expectThemeOverrideRendered` takes `{ theme, rerender, container? }` and throws plain
errors vs porting the Angular `ComponentFixture`/`setInput` helper or importing a test runner — React has no fixture
signal API and the helper ships inside `src/lib/shared`, where importing `jest`/`vitest` or React would leak a test
dependency into the published build.

DECISION FLAGGED FOR REVIEW: Storybook ships a minimal `.storybook/stories/theme.stories.tsx` smoke story instead of
deferring Storybook to R06 — Storybook needs at least one story to prove the builder, Tailwind Vite plugin and
light/dark toolbar; R06 adds the first component story and one-story-per-component coverage (AD-008).

## Complexity

- Score: 6
- Justification: dependency and peer contract change plus install, four copied theme sources with a drift script,
  two Tailwind entries and a two-stage Sass/Tailwind compile into a consumer stylesheet, icons sprite generation and
  packaging, an Ionic boot helper, a React theme-testing helper and Storybook foundation across ~30 files and build
  scripts; cross-cutting build/packaging risk without runtime component logic.

## Regression test

required: the new `tests/unit/styling/` specs guard the peer/dependency contract, drift script, sprite output,
Tailwind dark-variant compile, compiled `core.css`/`ionic.css`, styles bundle ordering, `setupDecafIonic`, the theme
override helper and Storybook configuration; the existing `tests/unit/surface.spec.ts`,
`tests/unit/engine/core/exports.spec.ts`, `tests/unit/services.spec.ts` and `tests/integration/*-packaging.spec.ts`
guard the package exports and entry stylesheet bundles this row extends; `npm run build:prod && npm run test:lib`
guards the emitted `lib/styles.css` and `lib/assets/icons-sprites.svg`.

## Baseline gates

Recorded in `evidence/baseline-gates.md` at base commit `5c5a704`: `npm run lint` exit 0, `npx tsc --noEmit -p
tsconfig.json` exit 0, `npm run test:all` exit 0 (185 suites, 2707 tests, 52.774 s), `npm run build:prod` exit 0,
`npm run test:lib` exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`), `npm run test:circular`
exit 0, `check-program.mjs` exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`). No gate was red before the
change. No Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index exists in this checkout.

## Tokens

planner: not available
implementer: not available

## Implementer progress - S1 and S2

Code index: no index - use the paths below. -> no Graphify index (`graphify-out/` absent) and no CodeGraph
index (`.codegraph/` absent); the files and symbols were located from the task's code map and the reference
checkout at for-angular `dade7939`.

### S1 - dependency contract, copied theme sources and icons sprite (commit `3f00c47`)

- `package.json`: `@ionic/react` and `@ionic/react-router` at `>=9.1 <10`, `react-router` and
  `react-router-dom` at `>=7.15 <8` as required peers (removed `@ionic/react` from
  `peerDependenciesMeta`); devDependencies `@ionic/react` and `@ionic/react-router` `^9.1.2`,
  `react-router` `^7.18.6`, `react-router-dom` `^7.18.6`, `tailwindcss`/`@tailwindcss/cli`/
  `@tailwindcss/vite` `^4.3.5`, `sass` `^1.97.3`, `storybook`/`@storybook/react-vite`/
  `@storybook/addon-a11y`/`@storybook/addon-docs`/`eslint-plugin-storybook` `^10.6.9`;
  dependency `@tabler/icons-sprite` `^3.47.0`; scripts `build:icons`, `build:lib-css`,
  `check:theme-drift`, `storybook`, `build-storybook` and `build:prod` running
  `node scripts/build-lib-css.mjs` before `node scripts/bundle-styles.mjs`; export
  `"./assets/*": "./lib/assets/*"`. `npm run do-install` updated `package-lock.json`.
- Copied byte for byte from for-angular `dade7939`: `src/tailwind.theme.css`,
  `src/assets/theme/breakpoints.scss`, `src/assets/theme/variables.scss`,
  `src/assets/theme/overrides/ionic.scss`.
- `scripts/check-theme-drift.mjs` (`--source`, `--target`, `ok`/`DRIFT`/`MISSING`, exit 0/1/2) and
  `scripts/build-icons-sprites.mjs` (`--out`, default `src/assets/icons-sprites.svg`); the committed
  sprite was generated by `npm run build:icons`.
- Specs: `tests/unit/styling/package-peers.spec.ts`, `theme-drift.spec.ts`, `icons-sprite.spec.ts`.

### S2 - Tailwind 4 theme, dark variant and compiled styles (commit `9559623`)

- `src/tailwind.lib.css` (scans `./lib/**/*.{ts,tsx}`) and `src/tailwind.css` (scans
  `../src/**/*.{ts,tsx}`): both import `tailwindcss` and `./tailwind.theme.css`, inline
  `@custom-variant dark (&:where(.dcf-palette-dark, .dcf-palette-dark *));` and exclude stories,
  tests, demo, workdocs and scripts with `@source not`.
- Deviation: both theme imports use the Tailwind 4 import modifier `theme(static)`
  (`@import "./tailwind.theme.css" theme(static);`). Without it Tailwind 4.3 tree-shakes every
  theme variable no utility references yet, and the committed `src/assets/core.css` would not
  carry `--color-primary: #5b2ecc` as AC 11 requires; `theme(static)` emits the full theme block
  from the copied theme source without duplicating a token in the entries. No scope, API or
  behaviour change beyond the compiled stylesheet content AC 11 names.
- `scripts/build-lib-css.mjs`: Tailwind CLI `-i src/tailwind.lib.css -o src/assets/core.css
  --minify` and Sass `src/assets/theme/overrides/ionic.scss -> ionic.css` with `--no-source-map`
  (checked flags added so Sass does not emit an unlisted `ionic.css.map`); outputs
  `src/assets/core.css` and `src/assets/theme/overrides/ionic.css` committed.
- `scripts/bundle-styles.mjs`: root `lib/styles.css` concatenates `src/assets/core.css`,
  `src/assets/theme/overrides/ionic.css`, then sorted `src/lib/**/*.css`; exits 1 without writing
  when either compiled input is missing; copies `src/assets/icons-sprites.svg` to
  `lib/assets/icons-sprites.svg`; entry bundles unchanged.
- `scripts/test-lib.mjs`: added the `root styles.css carries compiled theme` and
  `assets/icons-sprites.svg emitted` checks.
- Specs: `tests/unit/styling/tailwind-foundation.spec.ts`, `styles-bundle.spec.ts`.

### Proofs (S1 and S2)

- `node scripts/check-theme-drift.mjs` -> exit 0:
  `ok src/tailwind.theme.css`, `ok src/assets/theme/breakpoints.scss`,
  `ok src/assets/theme/variables.scss`, `ok src/assets/theme/overrides/ionic.scss`
- run peers -> `PASS tests/unit/styling/package-peers.spec.ts` (4 tests: `✓ declares Ionic 9.1 and React Router 7 peers as required`, `✓ declares Tailwind Storybook and icons tooling in the planned ranges`, `✓ wires the styling build icons drift and storybook scripts`, `✓ maps the assets export to the emitted library folder`)
- run theme-drift -> `PASS tests/unit/styling/theme-drift.spec.ts` (3 tests: `✓ reports matching copied themes with ok lines and exit 0`, `✓ reports drift when a copied file differs and exits 1`, `✓ reports missing target and source files with exit codes`)
- run icons -> `PASS tests/unit/styling/icons-sprite.spec.ts` (2 tests: `✓ committed sprite carries the tabler symbol defs`, `✓ build script writes the sprite from the package into the requested path`)
- run tailwind -> `PASS tests/unit/styling/tailwind-foundation.spec.ts` (5 tests: `✓ exposes the copied theme tokens`, `✓ declares the dark variant inline and narrows the source scan`, `✓ compiles the dark variant to the palette class and never to prefers-color-scheme`, `✓ compiles the library entry into core css and the ionic overrides into css`, `✓ keeps compiled core css free of placeholder values and carries the theme`)
- run styles-bundle -> `PASS tests/unit/styling/styles-bundle.spec.ts` (3 tests: `✓ copies the icons sprite into the library assets`, `✓ orders compiled core theme and legacy styles`, `✓ fails without the compiled inputs`)
- run legacy -> `PASS tests/unit/surface.spec.ts`, `PASS tests/unit/engine/core/exports.spec.ts`, `PASS tests/unit/services.spec.ts` (3 suites, 23 tests)
- `npm run lint` -> exit 0
- `npx tsc --noEmit -p tsconfig.json` -> exit 0
- `npm run build:prod` -> exit 0 (`[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets and 9 component stylesheets`, `[bundle-styles] copied lib/assets/icons-sprites.svg`)
- `npm run test:lib` -> exit 0 (`PASS  root styles.css carries compiled theme`, `PASS  assets/icons-sprites.svg emitted`, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`)
- `npm run test:all` -> exit 0 (`Test Suites: 190 passed, 190 total; Tests: 2724 passed, 2724 total`)
- `npm run test:circular` -> exit 0 (`Congratulations, no circular dependency`)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` -> exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`)

Flagged decisions: none new (planner decisions kept). S3 and S4 remain for the next run.

## Implementer progress - S3 and S4

Code index: no index - use the paths below. -> no Graphify index (`graphify-out/` absent) and no CodeGraph
index (`.codegraph/` absent); the files and symbols were located from the task's code map and the reference
checkout at for-angular `dade7939`.

### S3 - Ionic base and React theme-override helper (commit `dd082aa`)

- `src/lib/shared/ionic.ts`: exports `IonicConfig` (derived as
  `Parameters<typeof setupIonicReact>[0]` so no transitive `@ionic/core` import is needed) and
  `setupDecafIonic(config?: IonicConfig): void`, which forwards to Ionic React's
  `setupIonicReact(config)` only at invocation time and tolerates repeated calls.
- `src/lib/shared/theme-testing.ts`: exports `IThemeOverrideTarget<T extends object>`
  (`theme`, `rerender`, optional `container`) and `expectThemeOverrideRendered(target)`; walks every
  string leaf, applies the `theme-probe-slot` sentinel through `rerender`, throws `slot <path>
  default classes were rendered but the theme override did not reach the DOM` for an active unproven
  slot, skips inactive slots, leaves without a unique token and duplicate default values, restores
  `undefined`, rejects a remaining sentinel and throws when no leaf was proven; reads the supplied
  container or `document.body`; imports only the `ThemeOverride` type (no test runner, no React).
- `src/lib/public-apis.ts`: adds `export * from "./shared/ionic.js";`; the theme-testing helper stays
  internal (not exported from the root).
- Specs: `tests/unit/styling/ionic-base.spec.ts`, `tests/unit/styling/theme-testing.spec.tsx`.

### S4 - Storybook, packaging, compatibility and gates (commits `6948abd`, `461d1fe`)

- `.storybook/main.ts`: `@storybook/react-vite` framework, stories
  `../src/**/*.stories.@(ts|tsx)` and `./stories/**/*.stories.@(ts|tsx)`, addons
  `@storybook/addon-docs` and `@storybook/addon-a11y`, `staticDirs` `../src/assets` -> `/assets`,
  and `viteFinal` merging the `tailwindcss()` plugin from `@tailwindcss/vite`.
- `.storybook/preview.ts`: imports `../src/tailwind.css` then
  `../src/assets/theme/overrides/ionic.css`, calls `setupDecafIonic()`, declares the `colorScheme`
  toolbar (`light`/`dark`) and toggles `dcf-palette-dark` on `document.documentElement` while writing
  `localStorage.setItem("dcf-color-scheme", theme)`.
- `.storybook/stories/theme.stories.tsx`: one smoke story (`Foundation/Theme`, `Tokens`) rendering
  sample Tailwind token classes. `.storybook/storybook.lock` is committed as the Storybook CLI
  directs.
- Specs: `tests/unit/styling/storybook-config.spec.ts`. No root-surface spec change was needed:
  `setupDecafIonic` is additive and `expectThemeOverrideRendered` stays internal.
- Files outside the `## Files to change` list (flagged below): `.gitignore`, `eslint.config.js`,
  `.storybook/storybook.lock`.

DECISION FLAGGED FOR REVIEW: added `/storybook-static` to `.gitignore` vs leaving Storybook build
output untracked-but-visible — C20 states `storybook-static` is ignored by git and the existing
`.gitignore` did not list it; without the entry every `npm run build-storybook` leaves an untracked
tree.

DECISION FLAGGED FOR REVIEW: added `"storybook-static"` to the ESLint ignores in `eslint.config.js`
vs deleting the build output before lint — `npm run lint` lints the generated Storybook bundle
(4681 errors across 16 files) after `npm run build-storybook`; ignoring the build output keeps lint
green whenever a developer builds Storybook.

DECISION FLAGGED FOR REVIEW: committed `.storybook/storybook.lock` vs ignoring it — the generated
file tells the developer to commit it and records which Storybook CLI commands ran.

### Proofs (S3 and S4)

- run ionic-base -> `PASS tests/unit/styling/ionic-base.spec.ts` (3 tests:
  `✓ does not call setupIonicReact on import`, `✓ calls setupIonicReact with the supplied config and
  tolerates repeated calls`, `✓ exports setupDecafIonic from the root and keeps theme-testing internal`)
- run theme-testing -> `PASS tests/unit/styling/theme-testing.spec.tsx` (5 tests:
  `✓ passes for a component that renders merged theme classes and restores defaults`,
  `✓ throws when an active theme slot does not reach the DOM`,
  `✓ skips inactive and duplicate slots and requires a proven leaf`,
  `✓ inspects the supplied container and defaults to document.body`,
  `✓ imports neither a test runner nor React`)
- run storybook -> `PASS tests/unit/styling/storybook-config.spec.ts` (3 tests:
  `✓ configures the React Vite framework addons assets and Tailwind plugin`,
  `✓ preview imports the theme dark toolbar and Ionic setup`,
  `✓ ships a smoke story for the theme tokens`)
- `npm run build-storybook` -> exit 0 (`Storybook build completed successfully`, emits
  `storybook-static`, `foundation-theme--tokens` in `storybook-static/index.json`)
- run peers -> `PASS tests/unit/styling/package-peers.spec.ts` (4 tests)
- run theme-drift -> `PASS tests/unit/styling/theme-drift.spec.ts` (3 tests)
- run icons -> `PASS tests/unit/styling/icons-sprite.spec.ts` (2 tests)
- run tailwind -> `PASS tests/unit/styling/tailwind-foundation.spec.ts` (5 tests)
- run styles-bundle -> `PASS tests/unit/styling/styles-bundle.spec.ts` (3 tests)
- run drift-cli -> exit 0: `ok src/tailwind.theme.css`, `ok src/assets/theme/breakpoints.scss`,
  `ok src/assets/theme/variables.scss`, `ok src/assets/theme/overrides/ionic.scss`
- run legacy -> `PASS tests/unit/surface.spec.ts`, `PASS tests/unit/engine/core/exports.spec.ts`,
  `PASS tests/unit/services.spec.ts` (3 suites, 23 tests)
- `npm run lint` -> exit 0
- `npx tsc --noEmit -p tsconfig.json` -> exit 0
- `npm run build:prod` -> exit 0 (`[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets
  and 9 component stylesheets`, `[bundle-styles] copied lib/assets/icons-sprites.svg`)
- `npm run test:lib` -> exit 0 (`PASS  root styles.css carries compiled theme`, `PASS
  assets/icons-sprites.svg emitted`, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`)
- `npm run test:all` -> exit 0 (`Test Suites: 193 passed, 193 total; Tests: 2735 passed, 2735 total`)
- `npm run test:circular` -> exit 0 (`Congratulations, no circular dependency was found in your project.`)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` -> exit 0
  (`ok: 34 rows, 357 for-angular sources, 25 contracts`)
