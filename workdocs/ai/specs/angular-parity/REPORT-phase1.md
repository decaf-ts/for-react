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
