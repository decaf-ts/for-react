# Parity of for-react with for-angular

Status: draft, not approved. Analysis only; no source file was changed.

## Problem

for-react was rewritten to the for-angular pattern, but pages do not look the same, part of the current
for-angular surface is missing, and some ported code has no use in React. The route/guard decorators are
still a local copy although `@decaf-ts/ui-decorators` now ships them.

## Baselines and conventions

- `A/` = `../for-angular`, HEAD `2692c11d` plus 26 uncommitted entries (being edited; re-verify lines).
- `R/` = `for-react`, HEAD `dddbcf4` plus 301 uncommitted entries.
- Applicable decisions (`workdocs/ai/specs/STATE.md`): AD-001 (no component that for-angular lacks),
  AD-004 (handlers receive the node handle), AD-005/AD-015 (`ngx-decaf-*` tags, `Decaf<Name>` classes),
  AD-006 (themes and tokens are copied), AD-010 (graph editor out), AD-014 (Ionic 9). `builders` (R18)
  was excluded by the owner (`roadmap.md`).
- This plan builds on `workdocs/ai/specs/features/demo-parity/` (demo shell geometry, page frames, routes,
  menu catalog) and `HANDOFF-31-12-2026-01`. It does not repeat their criteria. It widens the target from
  the demo to the published package and Storybook.
- Skills for the implementer and reviewer: `spec-lean` (mandatory for plans), `decaf-react-component`
  (component rows), for-angular `decaf-angular-styling` and `decaf-angular-component` (reference rules),
  `decaf-code-smells`, `typescript`, `playwright-cli` (visual proof), `surgical-patch` (icon fix),
  `safe-refactor` (removals and decorator adoption), `verify-and-stop` (gates).

## What was verified

| How | What |
| --- | --- |
| Visually, both apps, 1440x900 (`A` on 8110, `R` demo on 8111) | `/dashboard` and `/login` |
| Visually, `R` only | `/crud`, `/list-model` |
| Computed styles | `/dashboard`: root tokens equal in light and dark; header 64px, menu 240px, container 1200px and padding equal |
| Code only | everything else, including Storybook, the published `lib/styles.css`, mobile width and all behaviour |

`/dashboard` in forced dark is practically identical except menu icons and menu catalogue. No build,
test or lint was run in either repository.

## Differences from the source

Kept on purpose; not gaps.

| Difference | Confirmed |
| --- | --- |
| Handlers receive a node handle, not Angular signals | y - AD-004 |
| Graph editor not ported | y - AD-010 |
| `builders` entry not ported | y - owner decision, `roadmap.md` R18 |
| Angular base/form/list directives are React hooks (`useRgx*`) | y - AD-002 |

## Phase 0: unblock

1. Commit (or discard) the 301-entry `demo-parity` tree. See open question 1.
2. Bump `@decaf-ts/ui-decorators` from `^1.8.2` (`R/package.json:368`, installed 1.8.2) to the published
   `1.8.3-2` and run `npm run do-install`. A caret range on 1.8.2 does not select the prerelease. Needs the
   owner's approval. Only Phase 4 depends on it.

Done when: the tree is clean and `node_modules/@decaf-ts/ui-decorators/package.json` reports 1.8.3-2.

## Phase 1: CSS and theme (same look)

Already equal (`node scripts/check-theme-stack.mjs`): `tailwind.theme.css` (tokens and Tailwind theme),
`variables.scss` (palettes and sizing tokens), `breakpoints.scss`, `ionic.scss`, `apexcharts.scss`,
`global.scss`, `main.scss` and the eight `theme/utils/*.scss`. The published `ionic.css` carries all 163
`--dcf-*` variables of the compiled `variables.css`. Identical SCSS does not yet mean identical pages:

| # | Difference | for-angular | for-react | Action |
| --- | --- | --- | --- | --- |
| C1 | Icons render 24px where Angular follows the font size (14px in menu rows). `"1em"` becomes `NaN`, then 24. Shared defect: 8 `size="1em"` lines outside stories, including the menu rows. Angular forwards a non-numeric string to the SVG | `A/src/lib/components/icon/icon.component.ts:216-234`, `menu.component.html:37` | `R/src/lib/components/icon/DecafIcon.tsx:69-78`, `menu/DecafMenu.tsx:1000`, `menu/DecafMenuList.tsx:141,202` | Pass CSS length strings through; unit test. Do first |
| C2 | Three delivery targets load three different stacks. The demo loads theme-stack files; Storybook only tailwind + ionic (+ gantt); the package only core + ionic + component sheets. `main.no-core` base rules, utils and apexcharts overrides reach neither Storybook nor the package | `A/angular.json:80-88` | `R/demo/main.tsx:3-9`, `.storybook/preview.ts:9-12`, `scripts/bundle-styles.mjs:88-90` | One ordered stack (angular.json order) compiled once and used by all three |
| C3 | Animation layer missing: `animations.css` and `animation.scss`; the manifest does not list the latter, so `check:theme-stack` reports DRIFT on `main.no-core.scss` | `A/src/assets/main.no-core.scss:23-24` | `R/src/assets/main.no-core.scss:23`, `scripts/theme-stack-manifest.mjs:17` | Re-sync and add `utils/animation.scss`; `@decaf-ts/styles` is already a dependency (`package.json:366`) |
| C4 | Rules keyed on `ngx-decaf-*` host tags match nothing in the React DOM: field width, list empty state, grid column, modal stage, imenu pane | `A/src/assets/main.no-core.scss:217-226` | `R/src/assets/main.no-core.scss:213-222`, `global.scss:190`, `app.scss:81`, `theme/overrides/ionic.scss:243,835` | For each rule, add a `.dcf-*` equivalent in a React-only override sheet; keep copied files byte-identical |
| C5 | Component `:host` rules have no React equivalent: `.dcf-crud-field` (block, 100%, `0 2px`; inputs sit 2px off on `/login`), `button { color: inherit }` in the icon (password eye is purple in React, dark in Angular), `display` on alert, table, toast, imenu hosts | `A/src/lib/components/crud-field/crud-field.component.scss:1-5`, `icon/icon.component.scss:6-12` | no `.dcf-crud-field` in `R/src`; no `icon.css` | Port into component sheets |
| C6 | Declaration drift in ported sheets: list (bold, underline, `min-width`, margin reset), crud-form (margin/padding reset selectors), modal (8 declarations, e.g. `height: auto`, `position: absolute`), grid (6, e.g. title weight and size) | `A/src/lib/components/list/list.component.scss:1`, `crud-form/crud-form.component.scss:1`, `modal/modal.component.scss:1`, `layout/grid/grid.component.scss:1` | `R/src/lib/components/list/list.css:1`, `crud-form/crud-form.css:1`, `modal/modal.css:1`, `layout/grid.css:1` | Diff per selector and align |
| C7 | Dark mode boot: in the same browser Angular resolved dark and the React demo light (source: OS, default or storage, not determined). Angular has `has-dark-mode` on `<html>`, the demo does not; the demo does apply a stored `dark` | `A/src/lib/shared/providers.ts:200-213` | `R/src/lib/services/RgxMediaService.ts:236-244`, `demo/main.tsx` | Initialise the media service at demo and Storybook boot; verify OS preference |
| C8 | Demo forms bypass the model-driven layout: no gap between fields on `/login` and `/crud` (about 26px vs 50px from one login input to the next), extra Back button, "Sign in" vs "Login", prefilled values | `A/src/app/forms/LoginForm.ts:1` | `R/demo/components/DemoForm.tsx:51-95`, `demo/pages/LoginPage.tsx:26`, `CrudPage.tsx:54` | Render decorated models as Angular does; do not patch the library for this |
| C9 | Menu catalogue and order differ; "Stepped form" and "Fieldset form" have no icon | `A/src/app/AppRoutes.ts:41-61` | `R/demo/AppRoutes.ts:1` | Follow `demo-parity` S2; add the two icons |
| C10 | Layout utility CSS exists twice (`layout/grid.css`, `flex.css`, `width.css`, `visibility.css` and `assets/theme/utils/*.scss`) | global utils only | `R/src/lib/components/layout/*.css` | After C2, delete the duplicate set if selectors match |

Done when:

- `check:theme-stack` and `check:theme-drift` exit 0.
- A Playwright spec loads the same page on both apps and compares computed font, colour, padding, border,
  radius and geometry of header, menu row and icon, container, card, field, label and button, in light and
  dark, at 1440px and 375px, with no difference outside `## Differences from the source`.
- Storybook and a consumer of `lib/styles.css` show the same values for button, field and menu.

## Phase 2: components in `src/lib`

State meaning: **equal** = theme classes, ported CSS and input names match; template and behaviour were
NOT compared. **differs** = a concrete difference found. **missing** / **surplus**. Each "equal" row still
needs a side-by-side story or page check before closing. Paths are `components/<name>/` on both sides
unless noted.

| Component | State | What to do |
| --- | --- | --- |
| icon | differs | C1, C5 |
| card, container, layout, col, flex, section, add-properties, alert | equal | visual check (alert: host `display`; col and card have one host declaration with no React sheet) |
| button | equal theme and inputs; CSS not ported | 6 declarations of `A/.../button.component.scss:1` have no React sheet; check which apply |
| grid | differs | C6; class `dcf-grid-title` has no React rule |
| badge | differs | `handlers`/`events` inputs absent (`A/.../badge.component.ts:90-93`); confirm the engine writes them elsewhere |
| crud-field | differs | C5 host rule |
| crud-form | differs | `fieldOptions` missing (`A/.../crud-form.component.ts:432`); C6 |
| crud-wizard, renderer, dropdown, dropdown item | equal | behaviour check |
| page | equal | `providers` is Angular DI (`A/.../page.component.ts:119`): not applicable |
| fieldset | differs | scss rules not ported although React renders the same classes (`A/.../fieldset.component.scss:21-58`), no skeleton (`fieldset.component.html:255`); check whether `repository` input (`fieldset.component.ts:392,830`) is needed |
| file-upload | differs | scss not ported (`A/.../file-upload.component.scss:16-54`: select button, drop area); no skeleton (`file-upload.component.html:269`) |
| list | differs | C6; skeleton component (`A/.../list.component.html:111-116`) |
| empty-state | differs | skeleton component (`A/.../empty-state.component.html:8`); 9 scss declarations with no React sheet |
| folder-input | differs | inline pulse classes instead of skeleton (`A/.../folder-input.component.html:226-232`, `R/.../folder-input/theme.ts:167-170`) |
| list-item (`A/list/list-item`, `R/list-item`) | equal | visual check |
| table, editable-table, filter, pagination, searchbar, toast | equal | check `editable-table/theme.ts`, which inlines what Angular composes from `tableTheme` |
| input-field, label, date-picker, time-picker, text-area, password-field, range, pin, multi-input, file-input | equal | C4 width; C5 eye colour |
| checkbox, select | equal | disabled strings match `A/src/lib/shared/constants.ts:589-601` |
| radio, multi-select | equal (verify) | Angular composes other themes (`A/.../radio/theme.ts:190-202`, `multi-select/theme.ts:126-141`); compare resolved strings |
| field error (`A/form-elements/error-message`, `R` `DecafFieldError`) | equal | visual check |
| image, responsive-image, two/three-column grids | differs (image) | `loading` lazy/eager input missing (`A/.../image.component.ts:55`) |
| imenu (`R` `DecafIMenu`), menu, menu-list | differs | inputs match; icons (C1), pane CSS (C4), `demo-parity` geometry |
| header, shell, logo, lang toggle, theme toggle, not-found | equal | header and shell geometry verified on the demo |
| modal | differs | `blank` input and `panelBlank`/`panelBodyBlank` missing (`A/.../modal/theme.ts:123-124`, `modal.component.ts:312`); footer `mt-4` vs `mt-8` (`A:164`, `R:155`). Commented-out scss in `A` is not a gap |
| modal-confirm | equal | visual check |
| spinner | equal theme and inputs; CSS not ported | `A/.../spinner.component.scss:6-10` (`dcf-spinner-svg`, `dcf-spinner-dot`) has no React sheet |
| loading | differs (verify) | enter/leave and hidden animation classes absent (`A/.../loading.component.scss:18-80`, `loading.component.html:5-6`); after C3 |
| offcanvas | differs | `maxHeight`, `offsetTop` missing (`A/.../offcanvas.component.ts:157,167`); closed state lacks `invisible` and transition list (`A/.../offcanvas/theme.ts:220-225`, `R/.../theme.ts:216-221`) |
| progress | differs (verify) | `refreshing` missing (`A/.../progress.component.ts:144`); confirm it is not Angular-only |
| tab | differs | `ariaLabel` missing (`A/.../tab.component.ts:105`) |
| dialog | missing | port `A/src/lib/components/dialog/` + i18n `component.dialog.*` |
| dialog-section | missing | port `A/.../dialog-section/` |
| context-menu | missing | port `A/.../context-menu/` + i18n `component.context_menu.*` |
| skeleton | missing | port first; five components above depend on it (+ `component.skeleton.loading`) |
| directive `animation` | missing | port `A/src/lib/directives/animation/` as component/hook; after C3 |
| directive `virtual-for` | missing | decide with owner (question 4) |
| tooltip, visible-when, overlay-panel, grid directives | not compared | compare in this phase |
| `RgxDashboard` (`R/components/dashboard`), `RgxModelBuilder` (`components/model-builder`, `src/lib/model-builder`) | surplus in `src/lib` | Angular keeps them in `src/builders`; frozen by R18 (question 5) |

Also: 8 i18n keys exist only in `A` (`en` and `pt`, the three groups above); 26 exist only in `R`
(for example `camera.errors.*`) and need review. `A` has entries `ascii`, `ascii-core`, `ascii-kit` and
`builders` that `R` lacks (question 6).

Order: skeleton, then dialog family and context-menu, then the "differs" rows, then "equal" checks.
One component per commit, with story, README and spec (`decaf-react-component`).

Done when: every row is `equal` or in `## Differences from the source`; each has a story compared with the
Angular story in light and dark; `npm run lint`, `tsc`, `test:all`, `build:prod`, `test:lib`,
`test:circular` pass.

## Phase 3: remove what React does not use

Static search over `R/src`, `demo` and `tests`. "Unreferenced" alone is not proof: hooks, storage,
`SessionRamAdapter` and image grids are public API with Angular counterparts and stay.

| Candidate | Evidence | Note |
| --- | --- | --- |
| `ReactEngineKeys` `REFLECT, DYNAMIC, RENDERED, CHILDREN, CHILDREN_DEFINITIONS, LISTABLE, RENDER, RENDERED_ID, PARENT` (`R/src/lib/engine/constants.ts:15-23`) | no `ReactEngineKeys.<key>` read | check computed access first; keep `DARK_PALETTE_CLASS`, `LOADED` follows below |
| `CssClasses`, `FormConstants`, `ElementPositions`, `ListItemPositions` (`constants.ts:60,70,217,245`) | exported, never imported | public surface: breaking |
| `provideDecafDynamicComponents` (`engine/providers.tsx:25-30`) and `LOADED` (`constants.ts:26`) | only writes a window flag nobody reads | Angular DI shape |
| `LOCALE_ROOT_TOKEN`, `I18N_CONFIG_TOKEN` (`for-react-common.ts:20,26`), `I18nToken` (`engine/interfaces.ts:223`) | no consumer | Angular injection tokens |
| `IRenderedModel:31`, `IFieldSetValidationEvent:95`, `IModelPageCustomEvent:202`, `IFormReactiveSubmitEvent:272`, `ICrudFormOptions:282`, `ListableResults:340`, `FormServiceRegistryEntry:351`, `RgxCallback:518` (`engine/interfaces.ts`) | unreferenced types | |

Not candidates: `engine/form-controls.ts` (843 lines mirroring Angular reactive forms) is in use
(question 3); `provideDecafDarkMode` may be the missing wiring of C7.

Before each removal, check `tests/unit/surface.spec.ts` and `tests/unit/engine/core/exports.spec.ts`,
which pin export names.

Done when: each row is removed or kept with a written reason; no remaining reference; gates of Phase 2 pass.

## Phase 4: consume `@decaf-ts/ui-decorators` (needs Phase 0.2; independent of 1-3)

Model: `A/src/lib/engine/uidecorators/index.ts` (working tree) and
`../ui-decorators/workdocs/ai/specs/route-decorators/REPORT.md`, "For-angular mapping". Never re-copy.

| Local `R/src/lib` | Replace with | Stays local |
| --- | --- | --- |
| `engine/uidecorators/constants.ts` | `RouteKeys`, `RouteActivationHandlerKeys`, `DEFAULT_INHERIT_KEYS` | nothing |
| `uidecorators/decorators.ts`, `readers.ts`, `interfaces.ts`, `types.ts` | package decorators, readers, types | only wrappers narrowed to `RgxGuard` (`interfaces.ts:25-60`) and React component types |
| `engine/constants.ts:140` `ActionRoles` | package `ActionRoles` | nothing |
| `engine/callback-registry.ts:39-95` `resolveHandler`, `resolveEvent` | package functions | the `CallbackRegistry` class and the guard against non-functions |
| any local `DecafComponent` logic, value parsing | package `DecafComponent`, `parseValueByType` (already used by `ValidatorFactory.ts:76`) | |

Traps: React's `resolveEvent` skips a destroyed session (`callback-registry.ts:75`), the package does not
(keep a local wrapper); the package exports a `CallbackRegistry` type that collides with the React class.

Done when: no local declaration of the replaced symbols; public export names unchanged; existing route and
decorator contract specs pass unmodified; gates pass.

## Open questions for the owner

1. The `demo-parity` work (301 uncommitted entries) was being driven in another session. Is it finished, who
   owns Phase 1, and may it be committed first?
2. May `ui-decorators` be bumped to `1.8.3-2` (a prerelease) and installed?
3. Keep the Angular-shaped form model (`form-controls.ts`, `RgxFormService`), or replace it later with a
   React-native one? This plan keeps it.
4. Should `virtual-for` (list windowing) be ported as a React hook, or is the Angular directive enough there?
5. Under AD-001, do `RgxDashboard` and `RgxModelBuilder` move out of `src/lib` now, or stay frozen (R18)?
6. Are the `ascii*` entries wanted in React?
7. Removals in Phase 3 change the public surface. Acceptable before the first release (version 0.0.1)?
8. Must the demo reach the full Angular route catalogue, or only the existing routes (`demo-parity` scope)?
