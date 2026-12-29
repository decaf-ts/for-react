# Styling foundation

**Approved**: 2026-12-29 - user: "Pronto, segue sem narrar. Só me diz X% de 100% feito, previsão, N horas. Commit puxa cada entrega." (team mode: plan review waived; verification is the team reviewer's)

Row R05 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `dade7939` (`DECAF-26_newForAngular`; moved from `b618a724`; only the generated `src/assets/core.css` among the R05 reference paths changed).

## Problem

An application that renders a for-react component today has no shared styling foundation. The library ships no
Tailwind 4 theme or token contract: `theme.ts` files cannot be written against the for-angular tokens, the dark
variant that follows `dcf-palette-dark` is undefined, and `@decaf-ts/for-react/styles.css` is only a concatenation of
nine legacy component CSS files built by `scripts/bundle-styles.mjs` (the other entries ship their own legacy
bundles). `package.json` pins `@ionic/react` at `^9.0.12` as an optional peer and carries neither
`@ionic/react-router`, `react-router` nor `react-router-dom` as peers; no Ionic override sheet from for-angular is
present, so Ion components cannot be skinned with the Decaf tokens, and there is no shared `setupIonicReact` entry.
There is no Tabler icon sprite asset in `src/assets`, no React equivalent of `expectThemeOverrideRendered` to prove a
component's `theme` prop reaches the DOM, no Storybook configuration or script, and no script that detects when the
copied theme sources drift from for-angular.

The people who pay are application authors and the component rows R06 to R16: each would otherwise invent its own
Tailwind entry, tokens, dark selector, Ionic overrides, sprite lookup, theme-override test helper and Storybook
configuration, with behaviour different from for-angular. The evidence is the reference sources at `dade7939`
(`src/tailwind.theme.css`, `src/tailwind.css`, `src/lib/tailwind.lib.css`, `src/assets/theme/variables.scss`,
`src/assets/theme/overrides/ionic.scss`, `src/lib/shared/theme-testing.ts`, `.storybook/main.ts`, `.storybook/preview.ts`,
`bin/build-lib-css.mjs`, `bin/check-lib-css.mjs`, `bin/build-icons-sprites.mjs`), the current `package.json` peer and
dev dependency blocks, `scripts/bundle-styles.mjs`, and the existing component CSS files under `src/lib`.

When this ships, every component row can write `theme.ts` class strings and Tailwind templates against the copied
for-angular tokens and the class-based dark variant, compile them into `lib/styles.css`, test `theme` overrides with
one React helper, load the shipped Tabler sprite, and author stories in a working Storybook with the light/dark
toolbar. The dependency contract is Ionic 9.1 and React Router 7 at required peers, as POLICY I1/I2 and AD-014 state.

## Shape

This reuses the existing `mergeTheme` and `ThemeOverride` helpers in `src/lib/utils/helpers.ts`, the existing
`RgxMediaService` contract (`dcf-palette-dark` on `document.documentElement` and the `dcf-color-scheme` storage key),
the existing `scripts/bundle-styles.mjs` root and entry bundling, the existing root barrel `src/lib/public-apis.ts`
and the package `exports` map; it duplicates none of them. The rules that change an outcome run in plain build
scripts under `scripts/` and in React-agnostic helpers under `src/lib/shared/`, both reachable by Jest without a
browser; the visual contract lives in copied CSS/SCSS sources and a Tailwind entry.

1. `src/tailwind.theme.css`, `src/assets/theme/breakpoints.scss`, `src/assets/theme/variables.scss` and
   `src/assets/theme/overrides/ionic.scss` (door 1) - copied byte for byte from for-angular `dade7939`
2. `scripts/check-theme-drift.mjs` (door 1) - compares each copied theme pair against the reference and reports
   `ok`/`DRIFT`/`MISSING`
3. `scripts/build-icons-sprites.mjs` (door 2) -> `src/assets/icons-sprites.svg` (door 2) - copies the full Tabler
   outline sprite from `@tabler/icons-sprite`
4. `src/tailwind.lib.css` and `src/tailwind.css` (door 3) + `scripts/build-lib-css.mjs` (door 3) -> compile Tailwind
   4 (`src/assets/core.css`) and Sass (`src/assets/theme/overrides/ionic.css`)
5. `scripts/bundle-styles.mjs` (exists) -> `lib/styles.css` as compiled core CSS, compiled theme/Ionic overrides,
   then the existing legacy `src/lib/**/*.css` sheets; copies `src/assets/icons-sprites.svg` to
   `lib/assets/icons-sprites.svg`
6. `src/lib/shared/ionic.ts` (door 4) -> `setupDecafIonic(config?)` exported through `src/lib/public-apis.ts`
   (exists)
7. `src/lib/shared/theme-testing.ts` (door 4) -> `expectThemeOverrideRendered` for React component specs
8. `.storybook/main.ts`, `.storybook/preview.ts`, `.storybook/stories/theme.stories.tsx` (door 5) -> Storybook
   React/Vite with the theme entry, Ionic overrides and the light/dark toolbar
9. out: consumers import `@decaf-ts/for-react/styles.css`, `@decaf-ts/for-react/assets/icons-sprites.svg` and
   `setupDecafIonic`; later component rows feed their Tailwind classes into step 4

```mermaid
flowchart TD
    A["Copied theme sources (door 1)"] -->|1| B["check-theme-drift.mjs (door 1)"]
    A -->|2| D["build-lib-css.mjs (door 3)"]
    C["@tabler/icons-sprite package (exists)"] -->|3| E["build-icons-sprites.mjs (door 2)"]
    E -->|3| F["src/assets/icons-sprites.svg (door 2)"]
    G["src/tailwind.lib.css and src/tailwind.css (door 3)"] -->|4| D
    D -->|4| H["src/assets/core.css and ionic.css (door 3)"]
    H -->|5| I["bundle-styles.mjs (exists)"]
    F -->|5| I
    I -->|5| J["lib/styles.css and lib/assets/icons-sprites.svg (exists)"]
    K["src/lib/shared/ionic.ts (door 4)"] -->|6| L["public-apis.ts (exists)"]
    M["src/lib/shared/theme-testing.ts (door 4)"] -->|7| N["component specs (exists)"]
    O[".storybook/main.ts preview.ts and theme.stories.tsx (door 5)"] -->|8| P["Storybook build (exists)"]
    G -->|8| O
    H -->|8| O
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "styles.css" meant a concatenation of legacy component CSS; it now means compiled Tailwind utilities, compiled Decaf tokens and the for-angular Ionic overrides followed by the remaining legacy CSS. Existing consumers of `@decaf-ts/for-react/styles.css` keep the same import path and get the additive theme layers; no component CSS file is deleted in this row |
| domain | "theme override test" had no React helper; `expectThemeOverrideRendered` now means the React prop/rerender contract in `src/lib/shared/theme-testing.ts`, throwing plain errors instead of importing a test runner |
| dependencies | `@ionic/react` stops being an optional peer at `^9.0.12`; `@ionic/react` and `@ionic/react-router` become required peers at `>=9.1 <10`, and `react-router` and `react-router-dom` become required peers at `>=7.15 <8` (POLICY I1/I2, AD-014). Tailwind 4, Sass, Storybook 10 and `@tabler/icons-sprite` enter devDependencies/dependencies in the ranges named below |
| stored data | nothing to migrate - no persisted schema or browser storage key changes; the existing `dcf-color-scheme` key stays the source of the dark preference |
| readers | `scripts/test-lib.mjs` verifies the compiled `lib/styles.css` and emitted sprite; `tests/unit/surface.spec.ts`, `tests/unit/engine/core/exports.spec.ts` and `tests/unit/services.spec.ts` keep the root surface green; R06 to R16 consume the theme, helper, Ionic base and Storybook |

Data: none - no stored entity or schema is read or written; the styling foundation is build configuration, copied
theme sources, a static sprite and a test helper.

## Surface

None - nothing consumed outside the package build; the exported package surface is in `Landing` and `Criteria`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Copied theme sources and drift detector | `src/tailwind.theme.css` <- `../for-angular/src/tailwind.theme.css`; `src/assets/theme/breakpoints.scss` <- `../for-angular/src/assets/theme/breakpoints.scss`; `src/assets/theme/variables.scss` <- `../for-angular/src/assets/theme/variables.scss`; `src/assets/theme/overrides/ionic.scss` <- `../for-angular/src/assets/theme/overrides/ionic.scss`, all at reference `dade7939`. `scripts/check-theme-drift.mjs` accepts `--source <dir>` (default `../for-angular`) and `--target <dir>` (default repo root), compares those four relative paths byte for byte, prints `ok <path>` per match, `DRIFT <path>` per differing or missing target file, and `MISSING <path>` when the source file is absent, exiting 0 when all match, 1 on drift or missing target file, 2 when the source tree is absent | Translating the tokens into React-only CSS and rewriting the Ionic overrides by hand: AD-006 requires the themes and tokens copied from for-angular and the row's roadmap deliverable asks for a drift detector; hand translation drops the drift alarm and guarantees divergence on the next for-angular token change |
| 2. Icons sprite asset and packaging | `@tabler/icons-sprite` `^3.47.0` in `dependencies`; `scripts/build-icons-sprites.mjs` copies `node_modules/@tabler/icons-sprite/dist/tabler-sprite.svg` to `src/assets/icons-sprites.svg` (accepting `--out <path>` for tests); the committed sprite carries the full outline symbol set including `tabler-home`, `tabler-check` and `tabler-x`; `scripts/bundle-styles.mjs` copies it to `lib/assets/icons-sprites.svg`; `package.json` exports `"./assets/*": "./lib/assets/*"` | Vendoring a trimmed hand-picked sprite or pointing components at a demo-only `public/` file: the for-angular generator keeps the full shared set because downstream apps decide which icons they use; a trimmed sprite silently breaks icons the library never references, and a demo path is absent in consumers |
| 3. Tailwind 4 entries and compiled stylesheet | `src/tailwind.theme.css` is imported by both entries; `src/tailwind.lib.css` imports `tailwindcss` and `./tailwind.theme.css`, inlines `@custom-variant dark (&:where(.dcf-palette-dark, .dcf-palette-dark *));`, sources `./lib/**/*.{ts,tsx}` and excludes `../**/*.stories.*`, `../tests`, `../demo`, `../workdocs` and `../scripts`; `src/tailwind.css` does the same for the app/Storybook scan of `../src/**/*.{ts,tsx}` with the same exclusions; `scripts/build-lib-css.mjs` runs the Tailwind CLI (`@tailwindcss/cli` `-i src/tailwind.lib.css -o src/assets/core.css --minify`) and Sass (`src/assets/theme/overrides/ionic.scss` to `src/assets/theme/overrides/ionic.css`); committed outputs are `src/assets/core.css` and `src/assets/theme/overrides/ionic.css`. `scripts/bundle-styles.mjs` writes the root `lib/styles.css` as, in order, `src/assets/core.css`, `src/assets/theme/overrides/ionic.css`, then the existing `src/lib/**/*.css` files sorted; it exits 1 if either compiled input is missing and keeps each entry `lib/<entry>/styles.css` bundle unchanged | Letting consumers compile Tailwind from source or importing for-angular SCSS in a consumer Sass pipeline: the roadmap requires a compiled `styles.css` with zero setup for consumers, and for-react has no Angular `angular.json` styles array or Sass build in its package build; POLICY I5 also requires the Ionic overrides ported with the core CSS in the same layer order |
| 4. Ionic base and React theme-override helper | `src/lib/shared/ionic.ts` exports `setupDecafIonic(config?: IonicConfig): void` which calls `setupIonicReact(config)` only when invoked; `src/lib/public-apis.ts` re-exports it; `src/lib/shared/theme-testing.ts` exports `interface IThemeOverrideTarget<T extends object> { theme: T; rerender: (theme?: ThemeOverride<T>) => void; container?: HTMLElement }` and `expectThemeOverrideRendered<T extends object>(target: IThemeOverrideTarget<T>): void`; the helper imports neither `jest`, `vitest` nor `react`, throws `Error("slot <path> default classes were rendered but the theme override did not reach the DOM")` for an active unproven slot, keeps the for-angular walk/sentinel/restore rules (`theme-probe-slot`, unique-token and duplicate-value guards, restore `undefined` and reject a remaining sentinel), and is not re-exported from the root; `mergeTheme`/`ThemeOverride` stay the source of merge semantics | Re-exporting `setupIonicReact` directly without a library entry, or porting the Angular `ComponentFixture` helper with `setInput`/`resolvedTheme`: React has no fixture signal API and a library source cannot import `vitest` (`jest` in this repo) into the published bundle; the wrapper gives the library one documented boot call and the React helper takes the component's own `theme` constant plus a `rerender` callback |
| 5. Storybook foundation and dependency contract | `package.json`: peerDependencies `"@ionic/react": ">=9.1 <10"`, `"@ionic/react-router": ">=9.1 <10"`, `"react-router": ">=7.15 <8"`, `"react-router-dom": ">=7.15 <8"`, no `@ionic/react` entry in `peerDependenciesMeta`; devDependencies `@ionic/react` `^9.1.2`, `@ionic/react-router` `^9.1.2`, `react-router` `^7.18.6`, `react-router-dom` `^7.18.6`, `tailwindcss` `^4.3.5`, `@tailwindcss/cli` `^4.3.5`, `@tailwindcss/vite` `^4.3.5`, `sass` `^1.97.3`, `storybook` `^10.6.9`, `@storybook/react-vite` `^10.6.9`, `@storybook/addon-a11y` `^10.6.9`, `@storybook/addon-docs` `^10.6.9`, `eslint-plugin-storybook` `^10.6.9`; scripts `build:icons`, `build:lib-css`, `check:theme-drift`, `storybook`, `build-storybook`, and `build:prod` runs `node scripts/build-lib-css.mjs` before `node scripts/bundle-styles.mjs`. `.storybook/main.ts` uses `@storybook/react-vite`, stories `../src/**/*.stories.@(ts|tsx)` and `./stories/**/*.stories.@(ts|tsx)`, addons `@storybook/addon-docs` and `@storybook/addon-a11y`, `staticDirs` `[{ from: '../src/assets', to: '/assets' }]`, and `viteFinal` adds the `tailwindcss()` plugin from `@tailwindcss/vite`. `.storybook/preview.ts` imports `../src/tailwind.css` then `../src/assets/theme/overrides/ionic.css`, calls `setupDecafIonic()`, declares the `colorScheme` toolbar with `light`/`dark`, and in a decorator writes `localStorage.setItem('dcf-color-scheme', theme)` and toggles `dcf-palette-dark` on `document.documentElement`; `.storybook/stories/theme.stories.tsx` is the foundation smoke story | Using the Angular Storybook builder or deferring Storybook to R06: AD-008 requires Storybook with one story per component from the first component row; R05 must already own the React/Vite builder, Tailwind plugin, assets static dir and the shared light/dark toolbar so R06 button stories add no infrastructure. Importing `@ionic/react` through an optional peer or leaving React Router out of peers: POLICY I1/I2 make all four required peers in this change |

- Nothing else in this change is hard to reverse (the copied CSS/SCSS files, entries, scripts and helper are plain files; the lockfile change comes from the install step).

## Criteria

### S1: dependency contract, copied theme sources and icons sprite (P1)

The package declares the required Ionic/React Router peers and tool dependencies, the four theme sources match
for-angular, drift is reported, and the Tabler sprite is generated and packaged.

**Acceptance Criteria**

1. `package.json` peerDependencies SHALL declare `@ionic/react` and `@ionic/react-router` as `>=9.1 <10`, `react-router` and `react-router-dom` as `>=7.15 <8`, and `peerDependenciesMeta` SHALL NOT contain `@ionic/react`.
2. `package.json` devDependencies SHALL declare `@ionic/react` and `@ionic/react-router` at `^9.1.2`, `react-router` and `react-router-dom` at `^7.18.6`, `tailwindcss`, `@tailwindcss/cli` and `@tailwindcss/vite` at `^4.3.5`, `sass` at `^1.97.3`, and `storybook`, `@storybook/react-vite`, `@storybook/addon-a11y`, `@storybook/addon-docs` and `eslint-plugin-storybook` at `^10.6.9`; dependencies SHALL include `@tabler/icons-sprite` at `^3.47.0`.
3. `package.json` scripts SHALL include `build:icons`, `build:lib-css`, `check:theme-drift`, `storybook` and `build-storybook`, `build:prod` SHALL run `node scripts/build-lib-css.mjs` before `node scripts/bundle-styles.mjs`, and exports SHALL map `"./assets/*"` to `"./lib/assets/*"`.
4. `src/tailwind.theme.css`, `src/assets/theme/breakpoints.scss`, `src/assets/theme/variables.scss` and `src/assets/theme/overrides/ionic.scss` SHALL be byte-identical to their for-angular counterparts at `dade7939`.
5. WHEN `scripts/check-theme-drift.mjs` runs against a source and target tree THEN it SHALL print `ok <path>` for each equal pair and exit 0; IF any target file differs from its source THEN it SHALL print `DRIFT <path>` and exit 1; IF a target or source file is missing THEN it SHALL print `MISSING <path>` and exit 1 for a missing target and 2 for a missing source tree.
6. `scripts/build-icons-sprites.mjs` SHALL copy `node_modules/@tabler/icons-sprite/dist/tabler-sprite.svg` to `src/assets/icons-sprites.svg` by default or to `--out <path>`; the committed `src/assets/icons-sprites.svg` SHALL contain the symbols `tabler-home`, `tabler-check` and `tabler-x`; `npm run build:icons` SHALL be idempotent and produce identical bytes on a second run.
7. `scripts/bundle-styles.mjs` SHALL copy `src/assets/icons-sprites.svg` to `lib/assets/icons-sprites.svg`, and `npm run build:prod && npm run test:lib` SHALL verify the sprite is emitted and matches the source asset.

### S2: Tailwind 4 theme, dark variant and compiled styles (P1)

The copied theme and tokens compile through Tailwind 4 and Sass into the committed core/theme outputs and the
consumer `lib/styles.css`.

**Acceptance Criteria**

8. `src/tailwind.theme.css` SHALL contain the for-angular theme contract: `--color-primary: #5b2ecc`, `--color-primary-500: var(--dcf-color-primary, #5b2ecc)`, `--color-error-500`, `--shadow-theme-xs`, `--shadow-theme-sm`, `--shadow-focus-ring`, `--animate-slide-top` and the `menu-item`, `menu-item-active`, `menu-item-child-active`, `menu-item-child-inactive` utilities.
9. `src/tailwind.lib.css` and `src/tailwind.css` SHALL each import `tailwindcss` and `src/tailwind.theme.css` and SHALL inline `@custom-variant dark (&:where(.dcf-palette-dark, .dcf-palette-dark *));`; `src/tailwind.lib.css` SHALL scan `./lib/**/*.{ts,tsx}` and `src/tailwind.css` SHALL scan `../src/**/*.{ts,tsx}`, each excluding stories, tests, demo, workdocs and scripts with `@source not`.
10. WHEN Tailwind compiles a probe stylesheet that imports `src/tailwind.theme.css`, declares the inline dark variant and uses `dark:bg-primary-500` THEN the output SHALL contain a `.dcf-palette-dark` selector and SHALL NOT contain `prefers-color-scheme`.
11. `scripts/build-lib-css.mjs` SHALL run the Tailwind CLI over `src/tailwind.lib.css` into `src/assets/core.css` with `--minify` and compile `src/assets/theme/overrides/ionic.scss` into `src/assets/theme/overrides/ionic.css` with Sass; the committed `src/assets/core.css` SHALL contain `tailwindcss v4` and the theme colour `--color-primary: #5b2ecc` and SHALL NOT match `#...` or a placeholder hash `:\s*#[^0-9a-fA-F;{},)\s]`; the committed `src/assets/theme/overrides/ionic.css` SHALL contain `--dcf-control-height: 2.25rem`, `--dcf-size-touch: 42px`, `--text-xs:`, `--ion-color-primary: var(--dcf-color-primary)` and a `.dcf-palette-dark` selector.
12. WHEN `scripts/bundle-styles.mjs` builds the root bundle THEN `lib/styles.css` SHALL concatenate `src/assets/core.css`, `src/assets/theme/overrides/ionic.css`, then the `src/lib/**/*.css` files sorted; IF either compiled input is missing THEN it SHALL exit 1 without writing; `npm run build:prod && npm run test:lib` SHALL verify `lib/styles.css` contains `tailwindcss v4`, `--dcf-control-height`, `--ion-color-primary` and `.dcf-palette-dark`, and the entry `lib/<entry>/styles.css` bundles SHALL keep their existing contents.

### S3: Ionic base and React theme-override helper (P1)

The library exports one Ionic boot call and one React helper that proves a component's `theme` prop reaches the DOM.

**Acceptance Criteria**

13. `src/lib/shared/ionic.ts` SHALL export `setupDecafIonic(config?: IonicConfig): void` that calls Ionic React's `setupIonicReact(config)` when invoked, SHALL tolerate repeated calls, SHALL NOT call `setupIonicReact` at module import time, and `src/lib/public-apis.ts` SHALL export `setupDecafIonic` from the root entry.
14. `src/lib/shared/theme-testing.ts` SHALL export `IThemeOverrideTarget<T extends object>` with `theme: T`, `rerender: (theme?: ThemeOverride<T>) => void` and optional `container?: HTMLElement`, and `expectThemeOverrideRendered<T extends object>(target: IThemeOverrideTarget<T>): void`; the module SHALL NOT import `jest`, `vitest` or `react`, and the root entry SHALL NOT export `expectThemeOverrideRendered`.
15. WHEN `expectThemeOverrideRendered` runs on a fixture that resolves `mergeTheme(theme, override)` into DOM classes THEN it SHALL walk every string leaf, apply the `theme-probe-slot` sentinel through `rerender`, count at least one proven leaf, restore `undefined` and throw when a sentinel remains or no leaf was proven.
16. IF an active slot's default classes are rendered on an element but the override does not reach the DOM THEN `expectThemeOverrideRendered` SHALL throw `slot <path> default classes were rendered but the theme override did not reach the DOM`; it SHALL skip slots whose default tokens are not rendered, slots without a unique token and slots with duplicate default values.
17. WHEN `expectThemeOverrideRendered` inspects elements THEN it SHALL read the supplied `container` root plus its descendants, or `document.body` when `container` is omitted.

### S4: Storybook, packaging, compatibility and gates (P1)

Storybook builds with the theme and dark toolbar, the root surface and legacy specs stay green, and every row gate
passes.

**Acceptance Criteria**

18. `.storybook/main.ts` SHALL configure framework `@storybook/react-vite`, stories globs `../src/**/*.stories.@(ts|tsx)` and `./stories/**/*.stories.@(ts|tsx)`, addons `@storybook/addon-docs` and `@storybook/addon-a11y`, `staticDirs` with `{ from: '../src/assets', to: '/assets' }`, and `viteFinal` returning a config with the `tailwindcss()` plugin from `@tailwindcss/vite`.
19. `.storybook/preview.ts` SHALL import `../src/tailwind.css` then `../src/assets/theme/overrides/ionic.css`, call `setupDecafIonic()`, declare `globalTypes.colorScheme` with `light` and `dark`, and toggle `dcf-palette-dark` on `document.documentElement` plus `localStorage.setItem('dcf-color-scheme', theme)` from the decorated story's global value.
20. `.storybook/stories/theme.stories.tsx` SHALL provide one smoke story rendering sample Tailwind token classes; `npm run build-storybook` SHALL exit 0 and emit the story in `storybook-static` (ignored by git).
21. The existing `tests/unit/surface.spec.ts`, `tests/unit/engine/core/exports.spec.ts`, `tests/unit/services.spec.ts`, `tests/integration/*-packaging.spec.ts` and the new `tests/unit/styling/` specs SHALL pass unchanged or with the added assertions of this row, and the package root SHALL export `setupDecafIonic`.
22. The gates `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `node scripts/check-theme-drift.mjs` SHALL exit 0.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rewriting or deleting any component `theme.ts`, component CSS file, story or component | R06 to R16 own the component rows; this row only prepares the foundation and keeps the legacy CSS bundle contents additive (W5) |
| Installing the dependencies or running `npm run do-install` during planning | The implementer edits `package.json` and runs `npm run do-install`; the planner only records the ranges and baseline gates |
| Editing `src/diagrams/**` or its legacy `assets/tabler-sprite.svg` reference | Out of the program (AD-010); `src/diagrams` stays as it is (W8) |
| A visual comparison of the theme smoke story against for-angular capture pages | The row delivers no product screen; R06 button stories are the first UI row to walk stories in light/dark and at phone/desktop widths |
| Migrating the legacy component CSS into Tailwind utilities | Each component row deletes its own CSS; R05 keeps the existing legacy sheets in `lib/styles.css` until then |
| Consumer-facing documentation updates (`workdocs/5-HowToUse.md`, README) | R33 owns the final docs and clean-consumer check; the row's package surface is proven by the specs and `test:lib` |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Package asset export path | add `"./assets/*": "./lib/assets/*"` and copy the sprite into `lib/assets` during `build:prod` | consumers need a stable shipped path for `assets/icons-sprites.svg`; the existing root stylesheet export is `"./styles.css"` -> `"./lib/styles.css"`, so the same `lib` prefix applies | n |
| Legacy CSS stays in the root stylesheet | `lib/styles.css` keeps the existing `src/lib/**/*.css` files after the compiled layers until component rows delete them | W5 keeps the old components styled and the branch green; deleting them now would regress legacy components before their rows | n |
| Library Tailwind entry location | `src/tailwind.lib.css` (for-react repo root of `src`) instead of for-angular `src/lib/tailwind.lib.css` | `src/lib/tailwind.lib.css` is outside the R05 `scopes.json` target and R05 owns only `src/tailwind*`; the `@source "./lib/**/*.{ts,tsx}"` path keeps the same library scan | n |
| Sass tool for copied tokens/overrides | add `sass` `^1.97.3` devDependency and compile `ionic.scss` (which `@use`s `variables.scss`) into `src/assets/theme/overrides/ionic.css` at build time; commit the compiled output | the copied theme sources are SCSS and must stay byte-identical to for-angular (AD-006); a two-stage compile keeps the drift detector meaningful and ships plain CSS to React consumers | n |
| Ionic boot entry | export `setupDecafIonic(config?)` from `src/lib/shared/ionic.ts` through the root barrel, calling Ionic React's `setupIonicReact(config)`; Storybook calls it | matches the for-angular provider boundary without a React provider component, keeps import side-effect free (C9/I6), and gives later rows one boot call | n |
| Theme helper shape | `expectThemeOverrideRendered({ theme, rerender, container? })` throwing plain errors, with no React or test-runner import | the helper ships inside `src/lib/shared` and the build includes it; importing `vitest`/`jest` or React would leak a test dependency; `rerender` fits Testing Library and plain `setProps` fixtures | n |
| Storybook smoke story | a minimal `.storybook/stories/theme.stories.tsx` using Tailwind token classes; no product component story yet | Storybook needs at least one story to prove the builder, Tailwind plugin and dark toolbar; R06 adds the first component story (AD-008) | n |
| Post-install step for icons/CSS | `npm run do-install` stays `npm run do-install` (the implementer runs it after editing `package.json`); generated assets are refreshed by `npm run build:icons` and `npm run build:lib-css` and are committed | for-react's `do-install` does not chain asset generation; keeping the row's scripts explicit avoids changing the install contract beyond the dependency plan | n |

**Open questions:** none - all decisions are covered by the owner approvals in `workdocs/ai/specs/STATE.md` and the
assumptions above.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E2, E7, E9, I1, I2, I5, I6, W2, W3, W5, C2, C3, C4
- [STATE.md](../../STATE.md) - AD-006, AD-008, AD-014 (replaces AD-007), AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R05 deliverables and removals
- [inventory.md](../for-react-new-pattern-program/inventory.md) - reference snapshot note
- for-angular `dade7939`: `src/tailwind.theme.css`, `src/tailwind.css`, `src/lib/tailwind.lib.css`,
  `src/assets/theme/breakpoints.scss`, `src/assets/theme/variables.scss`, `src/assets/theme/overrides/ionic.scss`,
  `src/assets/core.css`, `bin/build-lib-css.mjs`, `bin/check-lib-css.mjs`, `bin/tailwind-consumer-entry.mjs`,
  `bin/build-icons-sprites.mjs`, `src/lib/shared/theme-testing.ts`, `.storybook/main.ts`, `.storybook/preview.ts`,
  `.storybook/preview-head.html`, `src/assets/README.md`, `package.json`
- `workdocs/ai/specs/.history/data-and-transactions/` - R04 plan, checks and evidence style
- `workdocs/ai/specs/.history/services-i18n-storage/` - R02 dark-palette and service handoff
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/project/instructions.md` - token, Ionic and
  styling rules (lines 93, 169-174)
- `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/decaf-angular-styling/SKILL.md` -
  token family, dark variant and control-size rules

## Complexity

- Score: 6
- Justification: dependency and peer contract change plus install, four copied theme sources with a drift script,
  two Tailwind entries and a two-stage Sass/Tailwind compile into a consumer stylesheet, icons sprite generation and
  packaging, an Ionic boot helper, a React theme-testing helper and Storybook foundation, across ~25 files and build
  scripts; cross-cutting build/packaging risk but no runtime component logic.

## Regression test

required: the new `tests/unit/styling/` specs guard the peer/dependency contract, drift script, sprite output,
Tailwind dark-variant compile, compiled `core.css`/`ionic.css`, styles bundle ordering, `setupDecafIonic`, the theme
override helper and Storybook config; the existing `tests/unit/surface.spec.ts`,
`tests/unit/engine/core/exports.spec.ts`, `tests/unit/services.spec.ts` and `tests/integration/*-packaging.spec.ts`
guard the package exports and bundled entry stylesheets this row extends; `npm run build:prod && npm run test:lib`
guards the emitted `lib/styles.css` and `lib/assets/icons-sprites.svg`.
