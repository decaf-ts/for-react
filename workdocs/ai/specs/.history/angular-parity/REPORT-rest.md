# Rest-of-parity coverage (everything except the graph)

Date: 2026-12-31
Branch: `DECAF-895_newForReact`
Reference (read-only): `../for-angular`
Method per row: same URL on demo 8110 (for-angular) and 8111 (for-react), or the matching
Storybook story on 6007 (for-angular) and the for-react Storybook; light and dark, desktop and
375px; whole-page or component-subtree pixel diff plus class and computed-style comparison.

## Layout family and `/dashboard` (batch 1)

| Component | Compared (how) | Difference found | Fix commit |
| --- | --- | --- | --- |
| `/dashboard` (demo page) | Pixel diff of `/dashboard` on 8110 vs 8111 at 1440, 1920, 1024, 1280, 1536, 1680, 2560, 1440 with collapsed sidebar, 375 light/dark, 375 scrolled to bottom, light and dark | `demo/components/PageShell.tsx` passed `size="default"` (cast) to `DecafContainer`; the Angular `DcfPageComponent` defaults to `ElementSizes.expand` (`dcf-container-expand`, `max-width: none`). React capped the page at 1200px, visible at 1920+ and whenever the sidebar is collapsed at 1440. `tests/playwright/demo-layout.spec.ts` pinned `max-width: 1200px`. | this batch: `fix(demo): use the expand container size in the page shell` |
| `/login` (demo page) | Pixel diff at 1440 light/dark | none (0 differing pixels) | — |
| `DecafContainer` / `DcfContainerComponent` | Storybook `for-angular-layout-container--default` vs `surfaces-container--default` and `--fullscreen` vs `surfaces-container--fullscreen`, light/dark; class and computed-style subtree compare | none (only story fixture text differs: `(expand / center)` suffix). Class order differs, computed styles equal | — |
| `DecafCard` / `DcfCardComponent` | Storybook default, with-description, no-title, button, anchor, disabled-button stories, light/dark; class and computed-style subtree compare | none. Dark mode adds `dcf-palette-dark` on the React root element; Angular adds the same class on its `ngx-decaf-card` host (`card.component.ts` `toggleClass`), so the effect is equal. Colors/box-shadows/image-positions/borders stories use different fixtures on each side and are not directly comparable; the default family covers the slots | — |
| `DecafGrid` / `DcfGridComponent` | Storybook `for-angular-layout-grid--default`/`--bordered` vs `layout-grid--default`/`--bordered`, light; class, computed style and per-column width ratio compare | none. Grid class list and column width classes equal; width/height numbers differ only because the Angular story frame is `max-w-[75rem]` with a Card fixture | — |
| `DecafFlex` / `DcfFlexComponent` | Storybook `for-angular-layout-flex--default`/`--column` vs `layout-flex--default`/`--column`, light; class, computed style and per-column width ratio compare | none (same fixture frame difference as Grid) | — |
| `DecafCol` / `DcfColComponent` | Storybook `layout-col--default` and grid/flex col classes; source comparison | React emitted an extra literal `dcf-col` class that Angular never emits (`col.component.ts` host class has `base` + width/visibility only). No `.dcf-col` CSS rule exists in either theme stack, so it was inert; removed for DOM parity and the unit spec updated | this batch: `fix(layout): drop the extra dcf-col class from DecafCol` |
| `DecafLayout` / `DcfLayoutComponent` | Source and helper comparison (`layout.helpers.ts` identical), class/structure probe of `layout-layout--default` vs `for-angular-layout--grid-default`/`--flex-mode`/`--dark-mode`; `/dashboard` pixel diff (the dashboard is a model-driven `ngx-decaf-layout` page) | none in the component. The Storybook fixtures differ on each side (React synthetic node with cards, Angular crud fields / different rows), so the stories are not pixel-comparable; the `/dashboard` page is the on-screen comparison | — |
| `DecafSection` / `DcfSectionComponent` | Source and theme comparison (byte-identical `sectionTheme`), React `layout-section--default`/`--framed`/`--flex-mode` stories; no Angular Section story exists; RUN2: on-screen `/math` vs `/features/math` (Examples multi-column flex-mode grid and LaTeX/Result single-column grids) plus `section.spec.tsx` selector assertions | none once the React flex-mode card-title selector was added in RUN2 (`sectionFlexReact`), the React counterpart of the Angular `ngx-decaf-col:not(:only-child)>ngx-decaf-renderer>ngx-decaf-card-title>*` selector; see RUN2 | fixed in RUN2 |
| Demo `/layouts/grid` and `/layouts/flex` routes | URL probe on both apps | for-angular serves `ProductGridLayout` and `LayoutReplicaPage`; for-react has no page for these two menu entries and lands on the not-found wildcard (already recorded in `REPORT-menu.md`, not built there). Not a layout component difference | not built (deferred by menu decision, see `REPORT-menu.md`) |

## ui-decorators local layer removal (batch 2, addendum 2)

Owner requirement: consume `@decaf-ts/ui-decorators` directly and remove the local
`src/lib/engine/uidecorators` layer, keeping public export names. Anything that cannot be removed
(React-only typing) listed here with proof.

| Item | State | Details |
| --- | --- | --- |
| `src/lib/engine/uidecorators/` layer | removed | Deleted `index.ts`, `decorators.ts`, `readers.ts`, `interfaces.ts`, `types.ts`. Moved the contract doc to `src/lib/guards/README.md` and updated its content to the direct-package layout. |
| Public runtime export names | kept, now direct package re-exports | `src/lib/engine/index.ts` re-exports from `@decaf-ts/ui-decorators`: `uiroutes`, `uipage`, `uiguard`, `uicanactivate`, `uicanactivatechild`, `uicanmatch`, `uicandeactivate`, `uiRoutesOf`, `uiRoutePropertiesOf`, `uiRouteDecorationOf`, `uiPageOf`, `uiPagesOf`, `uiGuardOf`, `uiCanActivateOf`, `uiCanActivateChildOf`, `uiCanMatchOf`, `uiCanDeactivateOf`, `RouteKeys`, `RouteActivationHandlerKeys`, `DEFAULT_INHERIT_KEYS`. Same references as before (the old wrappers delegated to the same package functions). |
| Public type export names | kept, package types where the package has them | `IDcfUiRouteView`, `IUiPageEntry`, `IUiRoutesMetadata`, `IUiGuardSlots`, `IUiPageConfig`, `UiGuardHandler`, `UiGuardInheritance`, `UiGuardMetadata`, `UiPageProps` re-exported from `@decaf-ts/ui-decorators`. `IUiPageConfig` keeps accepting the React route keys (`title`, `component`, `loadChildren`, `redirectTo`, `isCrud`, `data`) through the package index signature `[key: string]: unknown`; `tsc --noEmit -p tsconfig.json` and `tsconfig.demo.json` pass with the package type, so no React-only copy was kept. |
| React-only typing kept: `UiGuardFunction`, `UiGuardClass<K>` | kept (cannot be removed) | Proof: the package exports only framework-agnostic `UiGuardHandler = UIFunctionLike \| Constructor<unknown>` where `UIFunctionLike = (...args: any[]) => any \| Promise<any>` (`node_modules/@decaf-ts/ui-decorators/lib/types/ui/types.d.mts:303`); it carries no `IRgxGuardContext` parameter and no slot method shape. Keeping these two aliases in `src/lib/guards/RgxGuard.ts` (as `RgxGuardFn` and `Pick<RgxGuard, K>`) preserves the React typed guard signatures without any decorator wrapper. Exported through `src/lib/guards/index.ts` and the engine barrel as before. |
| Public decorators / readers narrowed signatures | removed | The old `decorators.ts` and `readers.ts` only cast the package decorators/readers to the React guard types. They are gone; callers get the package signatures (inputs previously accepted remain assignable because `UiGuardFunction`/`UiGuardClass` are assignable to `UIFunctionLike`/`Constructor<unknown>`). `routes.ts` and `hooks/useRgxPage.ts` import from the package directly. |
| Other local copies of ui-decorators exports | none found | `src/lib/engine/constants.ts` re-exports `ActionRoles` directly from the package; `src/lib/engine/callback-registry.ts` wraps `resolveHandler`/`resolveEvent` to add the React destroyed-session guard (it delegates to the package, no copy); no `ui*` decorator, reader, constant or interface is defined locally anywhere under `src/` (`grep -rnE "export (function\|const\|class) (ui[a-z]+[A-Za-z]*\|UI[A-Z][A-Za-z]*)" src/lib` returns nothing). |
| Tests updated | pass | `tests/unit/engine/routes.spec.tsx`, `tests/unit/engine/contract/ui-route-decorators.spec.tsx`, `tests/unit/engine/contract/route-access-doc.spec.tsx` (README path), `tests/unit/lib-close.spec.ts` (engine barrel export line). 6 affected suites / 43 tests pass; `tests/unit/engine` + `tests/unit/hooks` = 58 suites pass. `npx eslint` on the changed files: 0 issues. |

## src/lib components without a recorded screen comparison (batch 3)

Story pair compared with the class and computed-style subtree probe (`for-angular-*` on 6007 vs
the React story on Lane A's 6021) plus screenshots of the pair in light and dark at 1280 and 375.

| Component | Compared (how) | Difference found | Fix commit |
| --- | --- | --- | --- |
| `DecafAddProperties` / `DcfAddPropertiesComponent` | Stories `for-angular-add-properties--default` vs `crud-add-properties--default`, light and dark, 1280 and 375; subtree classes/computed styles and screenshots | none. Angular story is wrapped in the decorative `data-story-frame` (title + card padding); the component subtree matches exactly after the host-wrapper normalisation. React adds the documented `dcf-input-field-component`/`dcf-icon-root` marker classes only | — |
| `DecafEditableTable` / `DcfEditableTableComponent` | Stories `for-angular-editable-table--default/empty/readonly/disabled/without-add-remove/with-search-and-pagination` vs the matching React stories, light and dark, 1280 and 375; geometry probe of container/table/td/input plus screenshots | two differences, both fixed: (1) React merged the cell input `className` (`block w-32`) into the inner `<input>` (where the input's own `w-full` won), while Angular binds `[class]` on the `ngx-decaf-input` host, so cell inputs were full-column instead of 128px and the table did not scroll at 375 (table 343px vs Angular 616px). React now renders a host wrapper carrying the cell input classes. (2) the ported `table.css` rules (`padding: 0.75rem` on `th/td`, `width/border-collapse`, etc.) were unscoped and leaked into the editable table (td padding 12px instead of Angular's `px-2 py-1.5` 6px/8px). `table.css` selectors are now scoped to `.dcf-table-component`, a marker class on the `DecafTable` root, mirroring Angular's component view encapsulation | this batch (`fix(table): scope the table sheet and keep editable cell input sizing`) |
| `DecafTable` / `DcfTableComponent` | Same batch: `lists-table--default` vs `for-angular-table--default` cell computed styles | unchanged by the scoping (td padding 12px, border `1px solid oklch(0.928 0.006 264.531)` on both) | same commit |
| `DecafModalConfirm` / `DcfModalConfirmComponent` | Angular `for-angular-modal--confirm-delete/--confirm-alert/--confirm-code-gate` stories opened through their trigger button (real `presentModalConfirm`/`presentModalAlert` modal) vs React `overlays-modalconfirm--default/alert/confirm-code`, light and dark, 1280; panel/header/body geometry and screenshot | three differences, all fixed: (1) the standalone React confirm did not carry the confirm host classes, so the Angular `.dcf-modal-confirm` panel cap (`max-width: 320px`) and header/body rules never applied (panel 512px, double body padding). It now stamps `dcf-modal-confirm`, `dcf-${role}` and (for alert) `dcf-modal-alert` on the modal shell, like the helper/`ngx-decaf-modal-confirm` host. (2) `presentModalConfirm` set `headerTransparent: true`; Angular sets it only for `presentModalAlert` (`modal-confirm.component.ts:296-334`). Removed. (3) the confirm-code gate used a raw `<input>` with only an aria-label; Angular renders `ngx-decaf-input` with the visible translated label and small size. React now uses `DecafInputField` with the same label, `aria-describedby`, `autocomplete`, `maxlength` and `size="small"`. Story fixtures differ (Angular previews a static card plus a trigger button; React opens the modal directly), so comparison used the real opened Angular modal | this batch (`fix(modal): restore modal-confirm host classes and the code gate input`) |

## Virtual-for directive and Lane B reported gaps (batch 4)

| Component | Compared (how) | Difference found | Fix commit |
| --- | --- | --- | --- |
| `DecafVirtualFor` / `VirtualForDirective` (`src/lib/directives/virtual-for`) | No Angular Storybook story on 6007 (story file exists, index stale); source port of `config.ts`, `virtual-list.ts` and `virtual-for.directive.ts`; Jest spec `tests/unit/directives/virtual-for.spec.tsx` (15 tests: window range, row height/offset, `VirtualRowObserver` with a fake `ResizeObserver`, windowing + spacers, measured height replacement, `scrollTo` handle, focus retention, DOM node reuse across filtered items, scroller resolution, empty to populated recovery); React Storybook 6021 stories `Default`, `ShortList`, `Empty`, `Filter`, `ScrollToKey`, `CustomScroller`, `DarkMode` checked in a browser (no console errors) and screenshotted light/dark at 800x600 | new port: React component `DecafVirtualFor` (props `items`, `keyOf`, `estimate`, `overscan`, `scroller`, render function children, `ref` handle `scrollTo(key)`), `data-dcf-virtual-spacer` aria-hidden spacer elements, focused-key retention, measured heights through `VirtualRowObserver`, scroll container discovery (nearest scrollable ancestor, `getScrollElement()`, shadow `.inner-scroll`, page scroller), rAF + timeout `slotsOffset` schedule, focus restore, exports in `src/lib/directives/index.ts`, README, stories and spec. No CSS added, so no theme-stack change | this batch (`feat(lib): port the virtual-for directive`) |
| `DecafButton` node click wiring (reported by Lane B) | Source comparison of `DecafButton.tsx` vs `button.component.ts` and `NgxRenderingEngine.ts:1692`; unit spec test with a node handle | React button only called its `onClick` prop and never reached the engine node, so `@uionclick` handlers on model routes (Math Clear/examples, Barcode Reset, all Lane B model buttons) never ran. `DecafButton` now accepts the `node` prop: an enabled click calls `node.handleClick(event)` when the node exposes it, otherwise emits `clickEvent` through `node.emit`; disabled clicks still only prevent the default and call neither. `tests/unit/components/button.spec.tsx` covers all three branches | same batch |
| `DecafBadge` className wrapper (reported by Lane B) | Storybook `for-angular-badge--default` vs `primitives-badge--default` DOM probe, light; source comparison of `badge.component.html` (`<div [class]="className()"><span [class]="elementClass()">`) | Angular applies `className` to a wrapper `<div>` and keeps the badge `<span>` inline-flex; React appended `className` to the span, so a caller `w-full`/`className` made the badge stretch and centre on the Math and Barcode pages. React now renders the same wrapper div carrying `className`; span carries only the generated classes. Spec and README updated | same batch |
| `DecafSelect` clear icon (reported by Lane B) | `selectTheme` diff against `../for-angular/src/lib/components/form-elements/select/theme.ts` (byte-identical strings), template comparison for the clear button + `ngx-decaf-icon name="x" size="small"`, computed-style probe of the React clear button (`text-primary-shade`, `rgb(76, 37, 184)` on both button and SVG) | no component difference: the React theme, markup and icon size/colour match the Angular source. The neutral small icon seen on 8110 comes from the demo page's own clear-button override, not from `ngx-decaf-select`; the 6007 Storybook index is stale relative to the select theme history (`1fb89180`, `6590f81b`) | none needed |
| `DecafRange` base styling (reported by Lane B) | `range/theme.ts` diff and `range/range.css` vs `range.component.scss` (identical), `theme-stack.css` grep for `.dcf-range-input`, computed-style probe on 6007 vs 6021: both render `linear-gradient(to right, rgb(91, 46, 204) 0px, ...)` with the primary fill and `bg-gray-200` track | no component difference: the CSS is in the theme stack and both sides paint the same purple primary gradient and track. The fill percentages differ only because the stories use different default values (50% vs 35%); the demo page replicates the Angular `SCALE_CLASS` override as Lane B did | none needed |

### Remaining component story sweep (batch 4)

The 57 remaining `src/lib` component story pairs (`pairs.txt`) were compared in light and dark
with the class/computed-style subtree probe on 6007 vs 6021 (`cmp-all.txt`, per-pair
`cmp-<name>-<scheme>.txt` and screenshots). Zero-diff pairs: form-pin, form-label, image,
list-item, progress, text. Small-diff pairs checked one by one: badge/button/not-found and
searchbar/tab/pagination/spinner/pagination/icon differences are the Angular host wrapper
(`ngx-decaf-*` around the inner element) or the documented React marker classes
(`dcf-icon-root`, `dcf-spinner`, `dcf-*-component`); link differs only in story fixture text and
the story's `size` arg (`text-sm` vs default); form-input/textarea/password/range/checkbox/radio/
file-input/select/multi-select differ in story fixture values or duplicate utility tokens with
equal computed styles; spinner label is untranslated in the Angular Storybook fixture. Medium
pairs (alert, loading, offcanvas, toast, renderer, tooltip, context-menu, logo, header, imenu,
menu, shell, page, crud-field/form/wizard, fieldset, file-upload, empty-state, filter, form
date/time/multi-input/folder-input) are story fixture/frame differences (different args or
wrapper markup on each side), not component mismatches; real component defects found in this
sweep were editable table, modal-confirm, badge and button, all fixed above.

### Components whose Angular Storybook entries are missing from 6007 (index stale) and remaining directives

| Component | Compared (how) | Difference found | Fix commit |
| --- | --- | --- | --- |
| `DecafDialog` / `DcfDialogComponent` | Angular 6007 index has no `for-angular-dialog` entry (story file exists); compared by source/theme/template parity and React Storybook 6021 `overlays-dialog` stories (`default`, `dark-mode`, `large`, `fullscreen-toggle`, `resizable`, `blank-body`, `headless`) screenshotted at 1280 light/dark; `tests/unit/components/dialog.spec.tsx` passes | no difference found: theme class strings and template structure match the Angular component; the `dialog-layer-stack.ts` and `dialog-resize.ts` helpers are the same files | — |
| `DecafDialogSection` / `DcfDialogSectionComponent` | Same stale index; source/theme/template parity plus `overlays-dialog-section` stories (`default`, `dark-mode`, `height-limit`) screenshotted at 1280 light/dark; `tests/unit/components/dialog-section.spec.tsx` passes | no difference found (the `default` fixture is a long unbroken path used to prove wrapping, matching the Angular story fixture) | — |
| `DecafSkeleton` / `DcfSkeletonComponent` | Same stale index; source/theme/template parity plus `primitives-skeleton` stories (`default`, `shapes`, `static`, `circle`, `dark-mode`) screenshotted light/dark; `tests/unit/components/skeleton.spec.tsx` passes | no difference found | — |
| `DecafDropdown` / `DcfDropdownComponent` | Stories `for-angular-dropdown--default`/`--dark-mode` vs `layout-dropdown--default`/`--dark-mode` and `dropdown-item--default`; class/computed-style subtree probe | none in the component. The Angular `default` story trigger is a `<span class="dropdown-toggle inline-block">` while the React story trigger is a `<button>` (story fixture; React adds its native focus/hover utilities); `dropdown-item--default` has the Angular panel closed (renders nothing) and the React story renders an item | — |
| `DecafAnimation` directive (`src/lib/directives/animation`) | No Angular 6007 index entry; React `directives-animation` stories (`default`, `presets`, `sizes`, `speeds`, `directions`, `leave-speed`, `child`, `fallback`, `dark-mode`) render on 6021 without errors; `tests/unit/components/animation.spec.tsx` passes; source/theme comparison against `../for-angular/src/lib/directives/animation` | no difference found | — |
| `DecafVisibleWhen` directive (`src/lib/directives/visible-when`) | React `layout-visible-when` stories (`allowed`, `denied`, `from-context`, `async-allowed`, `nested-providers`) render on 6021; source comparison against `../for-angular/src/lib/directives/visible-when` | no difference found | — |
| `DecafGrid`, `DecafOverlayPanel`, `DecafTooltip` directives (`src/lib/directives/grid`, `overlay-panel`, `tooltip`) | React stories exist and render on 6021; source/theme comparison against the matching Angular directive folders (the Angular grid/tooltip behavior is covered by the Grid layout family, tooltip component and virtual-for rows above) | no difference found | — |

## Final gates (Lane A)

- `npx eslint` on every file changed in this lane — 0 issues.
- `npx tsc --noEmit -p tsconfig.json` — pass.
- `NODE_ENV=test npx jest` on the touched suites (badge, button, modal-confirm, modal-helpers, editable-table, table, col, dialog, dialog-section, skeleton, directives, engine, lib-close, terminal-question) — pass (56 suites / 500 tests before the terminal-question selector update; terminal-question 16/16 after).
- `npm run test:all` — 357 passed suites / 4177 passed tests; 2 failing suites, both owned by other lanes' work in progress: `tests/unit/demo-shell.spec.tsx` (Lane B removed `demo/pages/GanttPage.tsx` and changed route titles without updating the shell spec) and `tests/unit/components/terminal-question.spec.tsx` (fixed here: selector now follows the badge wrapper `<div>`, committed `97cb50a`).
- `npm run build:prod` — pass; `npm run test:lib` — pass (19 esm, 18 cjs and 74 declared targets verified).
- `npm run test:circular` — pass (no circular dependency).
- `npm run lint` — one error, outside this lane: `skills/decaf-react-ui/scripts/build.mjs:476` unused `sourceFile` (skills writer's scope; not touched).
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` — pre-existing failure: 14 files owned by 0 rows (`context-menu`, `dialog`, `dialog-section`, `skeleton`); not touched.
- Own Storybook on 6021 stopped after the last browser check; servers 8110, 8111 and 6007 were reused and left running.

STATUS: DONE


## RUN2 — fixes for REVIEW-lane-a.md (2026-12-31)

Review reference: `workdocs/ai/specs/angular-parity/REVIEW-lane-a.md` (H1, M1, M2). Servers 8110 /
8111 reused for screenshots and DOM probes; own React Storybook on 6021 started for the layout
story check and stopped at the end. Light and dark, 1280x900 and 375x812.

### H1 — card title margin inside a grid cell (high)

Root cause confirmed: Angular renders `ngx-decaf-col > ngx-decaf-renderer > ngx-decaf-card-title >
div[role=heading]`; React flattens the cell to `div.dcf-width-* > div[role=heading]`, so
`.dcf-grid > * > :last-child { margin-bottom: 0 }` (`src/assets/theme/utils/grid.scss`) matched
the heading itself and removed its `mb-2` (8px). Angular matched only the host wrapper and the
heading kept its margin.

Fix:
- `src/assets/theme/utils/grid.scss`: `.dcf-grid > * > :last-child:not([role="heading"])` so a
  direct heading in a cell keeps its own margin utility (the Angular host-wrapper behaviour).
- `src/lib/components/section/theme.ts`: new exported `sectionFlexReact =
  '[&>:not(:only-child)>[role=heading]]:mb-0!'`, the React counterpart of the Angular selector
  inside `sectionTheme.flex`; `DecafSection` adds it in flex mode only while `flex` is not
  overridden (`flex === sectionTheme.flex`). `sectionTheme` itself stays byte-identical to the
  Angular reference, so `crud-theme-parity.spec.ts` stays green.
- Theme stack rebuilt (`npm run build:theme-stack`): the compiled grid rule and the new
  `[&>:not(:only-child)>[role=heading]]:mb-0!` utility are in `src/assets/theme-stack.css` and
  `demo/theme-stack/*`.

Regression assertions: `tests/unit/components/section.spec.tsx` asserts `sectionFlexReact` is on
the flex-mode grid, absent in grid mode and absent when `flex` is overridden;
`tests/unit/components/card-title.spec.tsx` asserts the `grid.scss` exception and the heading
role/root.

On-screen verification after the fix (element-by-element probes and full-page pixel diff):
- `/math` vs `/features/math`: heading `margin-bottom` now `24px` (Math), `0px` (Examples, three
  columns in a flex-mode grid, zeroed on both sides by the flex selector), `8px` (LaTeX) and `8px`
  (Result, single-column grids); heading y positions equal (`185.39`, `272.78`); pixel diff 0 at
  1280x900 and 375x812, light and dark.
- `/cron` vs `/features/cron-selector`: `Cron Selector` heading `margin-bottom` `8px` on both;
  pixel diff 0 at 375 light/dark; at 1280 the only remaining diff is the Lane B time value
  (`0` vs `09:00`), not the 8px shift.
- `/dashboard` vs `/dashboard`: pixel diff 0 at 1280x900 and 375x812, light and dark; `/login`
  pixel diff 0 in all four combinations.
- Layout family stories on 6007 vs 6021 after the change: `grid` (`default`, `bordered`), `flex`
  (`default`, `column`), `container` (`default`, `fullscreen`), `card` (`default`,
  `with-description`) heading margins and grid classes equal (grid children differ only by the
  `ngx-decaf-col` host tag vs `div`).

### M1 — swept files in `15cdb04` (medium)

`workdocs/ai/specs/angular-parity/REPORT-lane-c.md` was deleted by `15cdb04`; it existed on disk
untracked and is restored to HEAD in this RUN2 commit with its current content (including Lane C's
RUN2 section, untouched). Terminal/ascii files were already restored by `047755b`. From RUN2 on,
Lane A commits use `git commit --only <explicit paths>` so the shared index cannot sweep other
lanes' staged state.

### M2 — `DecafSection` flex-mode row (medium)

Closed by the `sectionFlexReact` selector above; see H1. On-screen proof: `/math` Examples
(multi-column flex-mode grid, heading margin 0 on both sides) and LaTeX/Result (single-column
grids, heading margin 8px on both sides), pixel diff 0. The batch 1 row was updated from
"pending kanban batch" to "fixed in RUN2".

### RUN2 gates

- `NODE_ENV=test npx jest --watchman=false tests/unit/components/section.spec.tsx tests/unit/components/card-title.spec.tsx tests/unit/components/crud-theme-parity.spec.ts` — 3 suites / 11 tests pass.
- Owned-file `npx eslint` and `npx tsc --noEmit -p tsconfig.json` — both exit 0 (re-run in RUN3, see below).
- `npm run build:theme-stack` — pass; generated CSS committed with this batch.

RUN2: DONE


## RUN3 — fixes for REVIEW-lane-a.md Round 2 (H2, M3, L1)

### H2 — `check:theme-stack` red from editing the verbatim `grid.scss`

`src/assets/theme/utils/grid.scss` is restored byte-identical to the for-angular reference (the
previous `.dcf-grid > * > :last-child:not([role="heading"])` edit is gone). The heading exception
now lives in the React-only sheet `src/assets/theme/overrides/react.scss`:

```css
.dcf-grid > * > :last-child[role="heading"] {
  margin-bottom: revert-layer;
}
```

The unlayered grid reset still matches the heading, and `revert-layer` rolls only its
`margin-bottom` back to the Tailwind `@layer utilities` rule, so the card title keeps its own
`mb-*` utility (including caller overrides) exactly as with Angular's host wrapper. The theme
stack was rebuilt (`npm run build:theme-stack`); `demo/theme-stack/{global,main,react}.css` and
`src/assets/theme-stack.css` carry the compiled rule. `tests/unit/components/card-title.spec.tsx`
now asserts the override rule and that `grid.scss` keeps the original reset.

Verification:
- `npm run check:theme-stack` exits 0; `npm run check:theme-drift` exits 0;
  `node scripts/build-theme-stack.mjs --check` exits 0.
- `/math` vs `/features/math`: headings equal again (`Math` 24px, `Examples` 0px, `LaTeX` 8px,
  `Result` 8px; y 119 / 307.98 / 185.39 / 272.78 on both); `/cron` heading `8px` both. Full-page
  pixel diff 0 at 1280x900 and 375x812, light and dark, for `/math`, `/cron`, `/dashboard` and
  `/login`.

### M3 — `DecafSelect` caller `className` on the root flex item

`DecafSelect` now appends `className` to its root wrapper (`.dcf-select-component`) in both the
editable and read-only branches, the React analog of the Angular `ngx-decaf-select` host class
that is the flex item; labels and the inner trigger keep receiving it as before.
`tests/unit/components/select.spec.tsx` asserts `min-w-0 flex-1` lands on the root in both
branches.

On-screen `/cron` vs `/features/cron-selector`: the `Daily at` select root rect is
`x 682, width 96` on both sides (React root classes `relative min-w-0 flex-1 dcf-select-component`
against Angular's `min-w-0 flex-1` host); full-page pixel diff 0 at 1280x900 and 375x812, light
and dark. The earlier "Lane B time value" attribution was wrong; both sides now render `09:00`.

### L1 — RUN2 gate line

The RUN2 bullet now points to the real result: `npx tsc --noEmit -p tsconfig.json` exit 0 and
`npx eslint` exit 0 on the RUN3 changed files (`DecafSelect.tsx`, `select.spec.tsx`,
`card-title.spec.tsx`; RUN2 TS files re-run too).

### RUN3 gates

- `npx tsc --noEmit -p tsconfig.json` — exit 0.
- `npx eslint src/lib/components/form-elements/select/DecafSelect.tsx tests/unit/components/select.spec.tsx tests/unit/components/card-title.spec.tsx` — 0 issues.
- `NODE_ENV=test npx jest --watchman=false tests/unit/components/select.spec.tsx tests/unit/components/multi-select.spec.tsx tests/unit/components/card-title.spec.tsx tests/unit/components/section.spec.tsx tests/unit/components/crud-theme-parity.spec.ts` — 5 suites / 43 tests pass.
- `npm run check:theme-stack` — exit 0; `npm run check:theme-drift` — exit 0; `node scripts/build-theme-stack.mjs --check` — exit 0.
- Demo servers 8110 / 8111 reused and left running; no Storybook started in RUN3.

RUN3: DONE

## RUN4 — closing pass (2026-12-31)

### 1. `tests/unit/components/radio.spec.tsx` failure

Root cause: `useRgxField` treated the removal of the `value` prop (rerender without `value` while
attaching `formControl`) as an external write of `undefined` and overwrote the control's value
(`"basic"` became `undefined`), so the single radio branch emitted `value: undefined`. The hook now
tracks whether the options object carries a `value` prop (`hasOwnProperty`); when the prop is
removed it keeps the control value, while an unbound field (no control) still falls back to the
undefined local value required by the multi-input read branch. Commits `3788af8` and `c5db36a`
(the second also covers the multi-input regression found by the full suite);
`tests/unit/hooks/useRgxField.spec.tsx` asserts both branches.

### 2. Lint failure in `skills/decaf-react-ui/scripts/build.mjs`

`objectKind(callNode, sourceFile)` did not use `sourceFile`; the parameter and its call-site
argument were removed. `npm run lint` exits 0. The `skills/` directory and this fix are left
uncommitted as instructed.

### 3. Git status classification (56 tracked entries after the parallel lanes)

Every tracked entry was compared by blob hash across `HEAD`, the index and the working tree:

| Group | Count | Entries | Resolution |
| --- | --- | --- | --- |
| Stale index only (worktree == HEAD, index differed) | 30 | `.storybook/preview.ts`, `demo/main.tsx`, `demo/pages/ModelBuilderPage.tsx`, `eslint.config.js`, `package.json`, `public/i18n/{en,pt}.json`, `src/builders/{index.ts,public-api.ts,model/DecafModelBuilder.stories.tsx,model/model-builder-context.ts,model/model-builder.helpers.ts,model/theme.ts}`, `src/terminal/terminal.css`, `src/terminal/components/terminal-emulator/DecafTerminalEmulator.stories.tsx`, `tests/unit/terminal-entry.spec.tsx`, 14 `tests/unit/ascii-kit/kit/**` specs | The index carried an old staged revert (removed the `./builders` export/registration/i18n/eslint block/ascii-kit specs and restored the legacy `RgxModelBuilder` page). The working tree still had the current HEAD content; re-staged the worktree content with `git add <paths>` (no reset/checkout/restore/stash). |
| Real worktree change, index differed or absent | 18 | `README.md`, `workdocs/5-HowToUse.md`, `src/builders/{README.md,model/DecafModelBuilder.tsx,model/README.md,register-builders.ts}`, `src/lib/components/model-builder/RgxModelBuilder.tsx` (legacy compat), `src/lib/components/{index.ts,register-defaults.ts}`, `scripts/test-lib.mjs`, `tests/unit/{components.spec.tsx,lib-close.spec.ts,builders/model-builder.spec.tsx,rgx-model-builder.spec.tsx,docs-consistency.spec.ts}`, `tests/unit/ascii-kit/kit/{image,index}.spec.ts`, `demo/{App.tsx,AppRoutes.ts}`, `tests/unit/demo-shell.spec.tsx`, `src/assets/core.css`, `workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md`, `AGENTS.md`, `workdocs/ai/skills/decaf-react-component/SKILL.md` | Committed as real work: builders follow-up `29de078`, ascii parity/route `2726113`, regenerated `core.css` `a604740`; `AGENTS.md` and the tracked skills `SKILL.md` were left uncommitted with the rest of the skills work. |
| Staged and worktree same real change | 8 | `scripts/test-lib.mjs`, `src/lib/components/{index.ts,register-defaults.ts}`, `tests/unit/{components.spec.tsx,lib-close.spec.ts,rendering.spec.tsx,rgx-model-builder.spec.tsx,surface.spec.ts}` | Committed with the builders follow-up `29de078` (the list overlaps the previous row's builder test files; the eight here are the staged-only state). |

No lost work was found: every worktree file that matched HEAD was kept as HEAD, and the newer
builder/legacy/ascii changes on disk were committed (targeted builder, ascii-kit, demo-shell,
docs-consistency, lib-close, components, rendering and surface specs passed before committing).
`src/ascii/parity/SKIPPED.md` (untracked, referenced by the ascii-kit skipped notes) was committed
with `2726113`; the lane C tickets and the React skills `REPORT.md`/`REVIEW.md` were committed in
`1e85dbd`.

Left uncommitted by instruction: `skills/` (the `build.mjs` lint fix), `workdocs/ai/skills/**`
(new untracked skill folders and the tracked `decaf-react-component/SKILL.md` modification),
`AGENTS.md` modification and the untracked review evidence screenshots/prompt files under
`workdocs/ai/specs/`. HEAD and the index are consistent; `git status` shows only those skills
entries and untracked artifacts.

### RUN4 gates

- `npm run test:all` — 361/361 suites pass, 4196 passed, 26 skipped, 0 failed.
- `npm run lint` — exit 0 (includes the uncommitted `skills/decaf-react-ui/scripts/build.mjs` fix).
- `npx tsc --noEmit -p tsconfig.json` and `-p tsconfig.demo.json` — exit 0.
- `npm run build:prod` — exit 0; `npm run test:lib` — exit 0 (19 esm, 18 cjs, 74 targets).
- `npm run test:circular` — exit 0.
- `npm run check:theme-stack`, `npm run check:theme-drift`, `node scripts/build-theme-stack.mjs --check` — exit 0.
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` — still fails on the pre-existing unowned paths added by the parity work (`src/ascii/**`, `src/ascii-core/**`, `src/ascii-kit/**`, `dialog`, `dialog-section`, `skeleton`, `context-menu`: owned by 0 rows in `scopes.json`); no change was made to the program scopes in this pass.

RUN4: DONE
