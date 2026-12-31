# for-react parity with for-angular — Phase 1 report (CSS and theme)

Date: 2026-12-31
Branch: `DECAF-895_newForReact`
Baseline commit: `861d550` (`DECAF-895: chore(demo-parity): commit pending work`) — the pending
working tree (107 files) committed as-is; untracked screenshots, dispatch prompts and skill folders
were left out, and no secret file was found in the commit set.

## Rows

| Row | Status | What was done |
| --- | --- | --- |
| C1 | done | `DecafIcon.resolveSvgSize` returns `number | string`: a non-numeric CSS length such as `1em` is forwarded to the SVG `width`/`height` attributes and inline style instead of becoming `NaN` then 24. Unit test covers `1em`, a non-numeric word and a blank string. All 8 `size="1em"` call sites (menu items, imenu, demo footer) now follow the font size. |
| C2 | done | One ordered stack, `src/assets/theme-stack.css`, built once by `scripts/build-theme-stack.mjs` in reference `angular.json` order (`main`, `tailwind`, `app`, `variables`, `ionic`, `apexcharts`), then `overrides/react.scss` and every `src/lib/**/*.css` component sheet. `demo/main.tsx`, `.storybook/preview.ts` and `scripts/bundle-styles.mjs` (root `lib/styles.css`) all consume it. `build:prod` runs `build-theme-stack` before `bundle-styles`. `graph-theme.scss` is omitted (no React graph editor, AD-010) and `gridstack` is not a React dependency. The app entry's Tailwind compile injects `source(none)` into a temporary copy so the mirrored `src/tailwind.css` stays byte-identical; `src/tailwind.lib.css` uses `source(none)` with explicit globs because automatic project scanning picked up a parse-breaking class from `workdocs/`. |
| C3 | done | `src/assets/theme/utils/animation.scss` added to the manifest and synced; `src/assets/main.no-core.scss` now matches the reference (including the `@decaf-ts/styles` animations `@use`). `check:theme-stack` and `check:theme-drift` exit 0. |
| C4 | done | New React-only `src/assets/theme/overrides/react.scss` restates the `ngx-decaf-*`-keyed rules on React hooks: field width on 10 form-field component roots (`dcf-*-component`), list empty-state card (`.dcf-list-component .dcf-empty-state`, hook added on `DecafEmptyState`'s card), storyboard grid column (`.dcf-col` hook added on `DecafCol`). Modal already keys on `.dcf-modal-component`; imenu pane rules already live in `imenu.css` on `ion-menu.dcf-imenu`. Copied theme files stay byte-identical. |
| C5 | done | `src/lib/components/crud-field/crud-field.css` ports the `.dcf-crud-field` host rule (block, 100%, `0 2px`). `src/lib/components/icon/icon.css` ports the icon host/element rules through the `dcf-icon-root` hook (including `button { color: inherit }`, fixing the purple password eye). `alert.css` gains `display: block`. Table, toast and imenu roots are native block/fixed elements or Ionic hosts in React, so their Angular host `display` rules have no React target (toast `display: contents` host does not exist; the fixed container renders directly). |
| C6 | done | `list.css`: pager button min-width/display and bold + underline on the active page. `modal.css`: confirm (non-alert) absolute header + zero body padding, and `.dcf-safe-parsed-image img` sizing restored. `layout.css`: `.dcf-grid-title > *` gets `padding-left: var(--dcf-padding-small, 0.5rem)`. `crud-form.css` verified declaration-by-declaration equivalent (only `0px`/`0` style differences). |
| C7 | done | `provideDecafDarkMode(defaultScheme?)` now mirrors Angular: calls `RgxMediaService.allowDarkMode()`, adds `has-dark-mode` and calls `defaultMediaService.initTheme(defaultScheme)`. Called at demo boot (`demo/main.tsx`) and Storybook preview boot (`.storybook/preview.ts`). Verified in Chromium with OS dark and no stored key: React root resolves `dcf-palette-dark` like Angular. |
| C8 | done | `LoginPage` renders the decorated `LoginForm` model through `DecafRenderer` (operation CREATE, `login` handler) with `buttons.clear = false`; `CrudPage` renders `DemoModel` through `DecafRenderer` with a submit handler. Prefilled values removed, extra Back button gone, button label resolves to `Login` (matches the Angular `capitalize` render). New `login.invalid` key in both demo catalogs. `demo/components/DemoForm.tsx` is kept because `tests/unit/crud-field-provider-sync.spec.tsx` still exercises it. |
| C9 | done | Icons fixed for routes whose Tabler name did not exist in the sprite: `steps-form` uses `ti-list-numbers` (same as Angular) and `fieldset` uses `ti-forms`. The grouped catalogue and order already matched `demo-parity` S2 in the baseline. A test now asserts every menu icon resolves to a sprite symbol. |
| C10 | done | Deleted `layout/flex.css`, `layout/grid.css`, `layout/width.css`, `layout/visibility.css`; selectors match the compiled `src/assets/theme/utils/*.scss` (width uses `calc(100%/n)` vs Sass float, equivalent). Layout stories no longer import the duplicates (the shared stack loads the utilities); specs read the canonical SCSS; docs updated. |

### Owner rules

- Removed `ngx-decaf-*` classNames: `DecafHeader` (`ngx-decaf-header` dropped, `dcf-header` was already
  in the theme), `DecafMenu` (`ngx-decaf-menu` to `dcf-menu`), `DecafShell` split pane
  (`ngx-decaf-shell` to `dcf-shell-pane`, comment in `imenu.css` updated). Tests updated.
- No skill folder, screenshot, `.playwright-mcp` output or secret was staged or committed.
- No `@decaf-ts/ui-decorators` code was copied.

## Visual verification

- Both apps in Chromium, 1440x900, light and dark: `/login` and `/dashboard`. Computed font, size,
  weight, color, background, padding, border, radius and geometry of header, menu, icon, container,
  card, field, label and button matched. The only computed difference is `body` background
  (React demo's demo-only `body { background: var(--dcf-background-color) }` vs Angular transparent);
  screenshots render the same. Left as-is (demo-only rule).
- OS dark preference with empty storage resolves dark in React (and Angular) on boot.
- `/crud` renders the model-driven two-column form with the CategoryModel fieldset and no console
  errors.
- Not verified visually: 375px width, Storybook rendering, a consumer of `lib/styles.css`, other
  routes. Those are covered by code/tests only. The Angular server on 8110 was reused, not started;
  the React dev server on 8111 was started for this check and stopped afterwards.

## Gates

| Gate | Result |
| --- | --- |
| `npm run lint` | 2 errors, both pre-existing in the baseline tree: `demo/models/CategoryModel.ts` unused `Model`, `tests/playwright/demo-layout.spec.ts` unused `cardStyle`. No new lint errors. |
| `npx tsc --noEmit -p tsconfig.json` | pass |
| `npx tsc --noEmit -p tsconfig.demo.json` | pass |
| `npm run test:all` | 331/333 suites, 3550/3552 tests pass. Failing: `tests/unit/components/form-elements-pickers-theme-parity.spec.ts` (pre-existing reference drift — for-angular deprecated/dropped `skeletonIcon`/`skeletonBar` from the folder-input theme object, a Phase 2 folder-input row) and, before the test fix, `agent-removal`/`demo-shell`/styling specs adapted to the shared stack and `dcf-*` hooks. |
| `npm run build:prod` | pass (builds `src/assets/theme-stack.css`, `lib/styles.css`) |
| `npm run test:lib` | pass — 15 esm, 14 cjs, 58 declared targets; `root styles.css carries compiled theme` |
| `npm run test:circular` | pass — no circular dependency |
| `npm run check:theme-stack` | exit 0 (all sources ok, including `animation.scss`) |
| `npm run check:theme-drift` | exit 0 |

## Decisions flagged for review

DECISION FLAGGED FOR REVIEW: one compiled stack including component sheets vs separate global stack + per-target component lists — one artifact shared by demo, Storybook and `lib/styles.css` guarantees the same computed values everywhere; cost is a larger committed `src/assets/theme-stack.css` (~569 KB).

DECISION FLAGGED FOR REVIEW: Tailwind `source(none)` injected into a temp copy for the app entry vs editing `src/tailwind.css` — editing the mirrored file would break `check:theme-stack` byte parity with for-angular.

DECISION FLAGGED FOR REVIEW: `dcf-*-component` hook classes on form-field roots and `dcf-col`/`dcf-empty-state` vs targeting existing utility classes — theme strings must stay byte-identical to Angular (`theme-parity` spec), so hooks live in JSX only.

DECISION FLAGGED FOR REVIEW: deleting the duplicate layout CSS sheets vs keeping them as Storybook imports — plan C10; utilities now reach every target through the compiled stack.

DECISION FLAGGED FOR REVIEW: keeping the demo-only `body { background }` rule vs removing it to match Angular's transparent body — visually identical; left in `demo/styles.css`.

STATUS: DONE

---

## Fix round 1

Addressed the review findings H1, M1, M2, M3, L1, L2, L3 and N1.

### H1 — stack headers and `--check`

`scripts/build-theme-stack.mjs` now takes the stack entry directory from `STACK_ENTRY_DIR` in
`scripts/theme-stack-manifest.mjs`, compiles headers relative to the repository for both global and
legacy parts, fixes the legacy `.map((file) => filePart(file))` call, and strips the per-file
`@charset "UTF-8";` that Sass emits (which otherwise sat mid-file in the concatenated stack).
`--out` and `--check` produce byte-identical committed output. Added
`tests/unit/styling/theme-stack.spec.ts` proving `node scripts/build-theme-stack.mjs --check`
exits 0, the stack carries stable headers and flatpickr rules, and no temp path leaks in.

### M1 — cross-app computed-style proof, Storybook and `lib/styles.css`

- Added `tests/playwright/parity-computed-styles.spec.ts`: compares the for-react demo (8111)
  against for-angular (8110) on `/login` and `/dashboard` at 1440x900 and 375x812, light and dark,
  for header, menu, menu row and icon, container, card, field, input, label and button (font, size,
  weight, colour, background, padding, border, radius, box). Result: 8 passed.
- Partial proof: at 375px the submit button box differs (React root button full-width 306px/295px
  vs Angular `ngx-decaf-button` host content-width inner button 71px/79px; y and height match,
  other properties match). Recorded as the single spec exception `375 button.box` and as
  `workdocs/ai/artifacts/TICKET-31-12-2026-01-mobile-submit-button-box-parity-with-for.md`.
- Storybook: dev server started on 6008 (6006 was occupied by a pre-existing server for the stale
  `storybook-static`). Two harness issues blocked Storybook dev and were fixed: the compiled stack
  carried mid-file `@charset` (PostCSS/Vite error, fixed in the build script) and Storybook lacked
  the demo's `globalThis.ENV` bootstrap for `@decaf-ts/logging` (added
  `.storybook/preview-head.html`, mirroring `index.html`). Compared the Button, CrudField and Menu
  stories against a consumer clone styled only by the rebuilt `lib/styles.css` in light and dark:
  6/6 selectors match on all computed properties. The dark toolbar adds `dcf-palette-dark` to the
  preview document. The consumer check is a manual Playwright probe (scratch, not committed);
  committed coverage stays in the cross-app spec, `tests/unit/styling/storybook-config.spec.ts`
  and `tests/unit/styling/theme-stack.spec.ts`.

### M2 — flatpickr in reference order

Added `node_modules/flatpickr/dist/flatpickr.min.css` -> `demo/theme-stack/flatpickr.css` (copy) to
`COMPILE_TARGETS` and `STACK_GLOBAL_OUTPUTS` between `tailwind.css` and `app.css`, matching
`angular.json`; regenerated the stack and updated `tests/unit/demo-shell.spec.tsx`.

### M3 — lint

Removed the unused `Model` import in `demo/models/CategoryModel.ts` and the unused `cardStyle`
local in `tests/playwright/demo-layout.spec.ts`. `npm run lint` now reports 0 errors and 0
warnings.

### L1 — layout READMEs

Corrected `src/lib/components/layout/col`, `flex` and `grid` READMEs to reference the compiled
shared theme stack (`src/assets/theme/utils/width.scss`, `visibility.scss`) instead of the deleted
component sheets.

### L2 — temp Tailwind file ignored

Added `**/.theme-stack-tailwind.tmp.css` to `.gitignore` and `.aiignore`; the build removes the
temporary copy in a `finally` block and none remains in the tree.

### L3 — Storybook dark race

`.storybook/preview.ts` now applies the toolbar scheme through
`defaultMediaService.setColorScheme(theme)` (no direct `localStorage`/`classList` toggle);
`tests/unit/styling/storybook-config.spec.ts` asserts the new wiring. Verified live: light and dark
toolbar values produce the matching `dcf-palette-dark` class.

### N1 — dead storyboard rule

Removed the unused `.dcf-storyboard-model-controls .dcf-grid-collapse > .dcf-col` rule and its
comment from `src/assets/theme/overrides/react.scss`; regenerated the stack.

## Gates (fix round 1)

| Gate | Result |
| --- | --- |
| `npm run lint` | pass — 0 errors, 0 warnings |
| `npx tsc --noEmit -p tsconfig.json` | pass — 0 errors |
| `npx tsc --noEmit -p tsconfig.demo.json` | pass — 0 errors |
| `npm run test:all` | 333/334 suites, 3553/3554 tests pass. Only failure: `tests/unit/components/form-elements-pickers-theme-parity.spec.ts` (pre-existing reference drift, Phase 2 folder-input row; not in this scope) |
| `npm run build:prod` | pass (builds `src/assets/theme-stack.css` and `lib/styles.css`) |
| `npm run test:lib` | pass — 15 esm, 14 cjs, 58 declared targets; `root styles.css carries compiled theme` |
| `npm run test:circular` | pass — no circular dependency |
| `npm run check:theme-stack` | exit 0 (all sources ok) |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | exit 0 (all outputs and stack ok) |
| `npx playwright test --config=./playwright.config.ts tests/playwright/parity-computed-styles.spec.ts` | 8 passed (6.5s) |
| Storybook + `lib/styles.css` consumer probe | 6/6 OK across 3 stories x light/dark (manual, scratch) |

Servers: for-angular 8110 and its Storybook 6007 were reused, not started; the pre-existing 6006
static server was left untouched; the React Vite dev server (8111) and the Storybook dev server
(6008) started for this round were stopped.

FIX1: DONE
