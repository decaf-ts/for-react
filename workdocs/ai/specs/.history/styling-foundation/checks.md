# Styling foundation checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npm run build:prod`; `npm run test:lib`
Run peers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/package-peers.spec.ts`
Run theme-drift: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/theme-drift.spec.ts`
Run icons: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/icons-sprite.spec.ts`
Run tailwind: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/tailwind-foundation.spec.ts`
Run styles-bundle: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/styles-bundle.spec.ts`
Run ionic-base: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/ionic-base.spec.ts`
Run theme-testing: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/theme-testing.spec.tsx`
Run storybook: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/styling/storybook-config.spec.ts`
Run drift-cli: `node scripts/check-theme-drift.mjs`
Run lib: `npm run test:lib`
Run legacy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/engine/core/exports.spec.ts tests/unit/services.spec.ts`
Run full: `npm run test:all`
Plan: `workdocs/ai/specs/features/styling-foundation/plan.md`

22 checks in 4 slices · 5 one-way doors · 0 open, of which 0 block

The specs live at `tests/unit/styling/package-peers.spec.ts`, `theme-drift.spec.ts`, `icons-sprite.spec.ts`,
`tailwind-foundation.spec.ts`, `styles-bundle.spec.ts`, `ionic-base.spec.ts`, `theme-testing.spec.tsx` and
`storybook-config.spec.ts`. Test names in the proofs below are the names the specs use; the implementer keeps them as
written. The icons sprite test may use `jest.setTimeout(30000)` because the sprite is ~2 MB.

## Checks

### S1 - dependency contract, copied theme sources and icons sprite

**C1** - The package declares the four required peers at the POLICY I1 ranges and drops the optional Ionic marker (AC 1)
Proof: run peers | ✓ declares Ionic 9.1 and React Router 7 peers as required

**C2** - The package declares the Tailwind, Sass, Storybook and Tabler tooling ranges and the styling scripts and assets export (AC 2, AC 3)
Proof: run peers | ✓ declares Tailwind Storybook and icons tooling in the planned ranges
Proof: run peers | ✓ wires the styling build icons drift and storybook scripts
Proof: run peers | ✓ maps the assets export to the emitted library folder

**C3** - Every copied theme source matches for-angular at `dade7939` (AC 4)
Proof: run drift-cli | ok src/tailwind.theme.css
Proof: run drift-cli | ok src/assets/theme/breakpoints.scss
Proof: run drift-cli | ok src/assets/theme/variables.scss
Proof: run drift-cli | ok src/assets/theme/overrides/ionic.scss

**C4** - The drift script reports equal pairs, drift and missing source or target files with exit codes 0, 1 and 2 (AC 5)
Proof: run theme-drift | ✓ reports matching copied themes with ok lines and exit 0
Proof: run theme-drift | ✓ reports drift when a copied file differs and exits 1
Proof: run theme-drift | ✓ reports missing target and source files with exit codes

**C5** - The sprite build script copies the package sprite, the committed sprite carries the Tabler symbols and a second run writes identical bytes (AC 6)
Proof: run icons | ✓ committed sprite carries the tabler symbol defs
Proof: run icons | ✓ build script writes the sprite from the package into the requested path

**C6** - The styles bundle copies the sprite into the emitted library assets and `test:lib` sees the emitted file (AC 7)
Proof: run styles-bundle | ✓ copies the icons sprite into the library assets
Proof: run lib | PASS  assets/icons-sprites.svg emitted

### S2 - Tailwind 4 theme, dark variant and compiled styles

**C7** - The copied theme exposes the for-angular colour, shadow, animation and menu-item tokens (AC 8)
Proof: run tailwind | ✓ exposes the copied theme tokens

**C8** - Both Tailwind entries import the theme, inline the dark variant and narrow the source scan (AC 9)
Proof: run tailwind | ✓ declares the dark variant inline and narrows the source scan

**C9** - The dark variant compiles to `.dcf-palette-dark` and never to `prefers-color-scheme` (AC 10)
Proof: run tailwind | ✓ compiles the dark variant to the palette class and never to prefers-color-scheme

**C10** - The build script produces the committed core CSS and compiled Ionic overrides with the expected tokens and no placeholder hash (AC 11)
Proof: run tailwind | ✓ compiles the library entry into core css and the ionic overrides into css
Proof: run tailwind | ✓ keeps compiled core css free of placeholder values and carries the theme

**C11** - The root styles bundle concatenates core CSS, theme overrides and legacy CSS in order and fails without the compiled inputs (AC 12)
Proof: run styles-bundle | ✓ orders compiled core theme and legacy styles
Proof: run styles-bundle | ✓ fails without the compiled inputs

**C12** - The emitted `lib/styles.css` carries the compiled Tailwind core, Decaf tokens, Ionic tokens and dark selectors while entry bundles stay intact (AC 12)
Proof: run lib | PASS  root styles.css carries compiled theme

### S3 - Ionic base and React theme-override helper

**C13** - `setupDecafIonic` calls Ionic's `setupIonicReact` with the supplied config when invoked, tolerates repeated calls and does not run at import time (AC 13)
Proof: run ionic-base | ✓ calls setupIonicReact with the supplied config and tolerates repeated calls
Proof: run ionic-base | ✓ does not call setupIonicReact on import

**C14** - The root entry exports `setupDecafIonic` and does not export the theme-testing helper (AC 13, AC 14)
Proof: run ionic-base | ✓ exports setupDecafIonic from the root and keeps theme-testing internal

**C15** - The theme helper walks every string leaf, proves at least one leaf and restores the defaults on a merging fixture (AC 14, AC 15)
Proof: run theme-testing | ✓ passes for a component that renders merged theme classes and restores defaults

**C16** - The theme helper throws for an active unproven slot, skips inactive or duplicate slots and requires a proven leaf (AC 15, AC 16)
Proof: run theme-testing | ✓ throws when an active theme slot does not reach the DOM
Proof: run theme-testing | ✓ skips inactive and duplicate slots and requires a proven leaf

**C17** - The theme helper reads the supplied container or falls back to `document.body`, and imports neither a test runner nor React (AC 14, AC 17)
Proof: run theme-testing | ✓ inspects the supplied container and defaults to document.body
Proof: run theme-testing | ✓ imports neither a test runner nor React

### S4 - Storybook, packaging, compatibility and gates

**C18** - Storybook main uses the React Vite framework, the docs and a11y addons, the asset static dir and the Tailwind Vite plugin (AC 18)
Proof: run storybook | ✓ configures the React Vite framework addons assets and Tailwind plugin

**C19** - Storybook preview imports the theme entries, calls `setupDecafIonic` and toggles the dark class and storage key from the `colorScheme` toolbar (AC 19)
Proof: run storybook | ✓ preview imports the theme dark toolbar and Ionic setup

**C20** - The theme smoke story exists and `npm run build-storybook` emits it with exit 0 (AC 20)
Proof: run storybook | ✓ ships a smoke story for the theme tokens
Proof: `npm run build-storybook`

**C21** - The root surface, engine exports, services and packaging integration specs pass (AC 21)
Proof: run legacy | PASS tests/unit/surface.spec.ts
Proof: run legacy | PASS tests/unit/engine/core/exports.spec.ts
Proof: run legacy | PASS tests/unit/services.spec.ts
Proof: run full | PASS tests/integration/calendar-packaging.spec.ts

**C22** - The row gates lint, tsc, test:all, build:prod with test:lib, test:circular, check-program and the drift CLI pass (AC 22)
Proof: run full | Tests: passed,
Proof: `npm run test:circular`
Proof: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| required peers (4) | `@ionic/react` C1 · `@ionic/react-router` C1 · `react-router` C1 · `react-router-dom` C1 | - |
| tool dependencies (10) | `tailwindcss` C2 · `@tailwindcss/cli` C2 · `@tailwindcss/vite` C2 · `sass` C2 · `storybook` C2 · `@storybook/react-vite` C2 · `@storybook/addon-a11y` C2 · `@storybook/addon-docs` C2 · `eslint-plugin-storybook` C2 · `@tabler/icons-sprite` C2 | - |
| styling scripts (5) | `build:icons` C2 · `build:lib-css` C2 · `check:theme-drift` C2 · `storybook` C2 · `build-storybook` C2 | - |
| package surface changes (2) | `build:prod` chain C2 · `./assets/*` export C2 | - |
| copied theme files (4) | `src/tailwind.theme.css` C3 · `src/assets/theme/breakpoints.scss` C3 · `src/assets/theme/variables.scss` C3 · `src/assets/theme/overrides/ionic.scss` C3 | - |
| drift outcomes (3) | equal C4 · drift C4 · missing source or target C4 | - |
| sprite outputs (3) | committed sprite symbols C5 · script output C5 · emitted library asset C6 | - |
| theme token groups (5) | base colors C7 · scales C7 · shadows C7 · animation C7 · menu utilities C7 | - |
| Tailwind entries (2) | `src/tailwind.lib.css` C8 · `src/tailwind.css` C8 | - |
| compiled outputs (2) | `src/assets/core.css` C10 · `src/assets/theme/overrides/ionic.css` C10 | - |
| styles bundle parts (3) | compiled core CSS C11 · compiled theme overrides C11 · legacy component CSS C11 | - |
| emitted styles markers (4) | `tailwindcss v4` C12 · `--dcf-control-height` C12 · `--ion-color-primary` C12 · `.dcf-palette-dark` C12 | - |
| Ionic boot API (2) | `setupDecafIonic` invocation C13 · root export C14 | - |
| theme helper API (3) | `IThemeOverrideTarget` C15 · `expectThemeOverrideRendered` C15 · internal-only export C14 | - |
| theme helper behaviours (5) | walk and restore C15 · unproven slot throw C16 · inactive and duplicate guards C16 · proven leaf C16 · container fallback C17 | - |
| Storybook main config (4) | framework C18 · addons C18 · static assets C18 · Tailwind plugin C18 | - |
| Storybook preview (4) | theme imports C19 · `setupDecafIonic` C19 · colorScheme toolbar C19 · dark class and storage toggle C19 | - |
| Storybook story and build (2) | smoke story C20 · build-storybook exit 0 C20 | - |
| compatibility specs (4) | `surface.spec.ts` C21 · `exports.spec.ts` C21 · `services.spec.ts` C21 · packaging specs C21 | - |
| gates (6) | lint C22 · tsc C22 · test:all C22 · build:prod C22 · test:lib C22 · circular and check-program C22 | - |

## Swept

- validation: C4, C9, C10
- failure modes: C4, C11, C13
- idempotency: C5, C13
- authorization: n/a - no route, role or access policy is added
- concurrency: n/a - build scripts run sequentially; no shared mutable runtime state
- data lifecycle: n/a - no persisted data or schema is touched
- dependency failure: C4, C11, C13
- state transitions: C19
- observability: C4, C10

## Handoff

- **Settled mid-build:** none
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
