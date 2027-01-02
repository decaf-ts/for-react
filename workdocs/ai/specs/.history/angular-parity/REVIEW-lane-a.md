# Review: for-react parity Lane A

Date: 2026-12-31
Reviewer: independent review, clean context
Commits reviewed (`DECAF-895_newForReact`): `101ed85` (page shell + layout col), `9ac109f`
(ui-decorators direct consumption), `15cdb04` (editable table + modal-confirm), `5eb1db4`
(virtual-for, button click wiring, badge className wrapper), `97cb50a` (terminal-question selector),
`ac3c55e` (report close), against `workdocs/ai/specs/angular-parity/REPORT-rest.md` and
`../for-angular` (read-only reference).

## How verified

- Demo servers reused as running: Angular `localhost:8110`, for-react `localhost:8111`; every
  capture is a fresh browser context with `localStorage['dcf-color-scheme']` set to the scheme.
- `/dashboard` and `/login` on both apps: 1280x900 and 375x812, light and dark, viewport plus
  full-page captures, real `mouse.wheel` scroll to the bottom, and collapsed sidebar at 1280 and
  1440. Pixel diff with PIL, plus a DOM dump of every element under `ion-content` (tag, class
  list, rect, computed display/position/font/colour/padding/margin/border/background/gap/grid).
- Layout family story pairs on Angular Storybook `6007` (restarted for this review; it was down)
  and React Storybook `6021` (started for this review, stopped afterwards):
  `layout-container`, `card`, `layout-grid`, `layout-flex`, `layout`, `layout-section`, light and
  dark (`--default` vs `--dark-mode`), 1280x900 and 375x812: screenshots plus a subtree probe of
  class lists, rects and computed styles.
- On-screen element-by-element probes of the model-driven pages that render the layout family:
  `/features/math` vs `/math`, `/features/cron-selector` vs `/cron` (heading margins, badge and
  button rects); `/login`; `/math` click test (Clear, Fractions).
- Range and select probes on `6007` vs `6021` (`form-elements-range--default`,
  `for-angular-form-elements-select--default`) and on `/cron`.
- Gates re-run: `npx tsc --noEmit -p tsconfig.json` exit 0; `npx eslint` on every existing file
  changed in the six commits exit 0; `npm run test:circular` exit 0; the touched Jest suites
  (`badge`, `button`, `col`, `editable-table`, `modal-confirm`, `modal-helpers`, `table`,
  `terminal-question`, `directives/virtual-for`, `engine/routes`, `ui-route-decorators`,
  `route-access-doc`, `lib-close`) 13 suites / 134 tests pass.
- Screenshots and DOM dumps lived in the job temp directory and were not committed.

## Verified as correct

- **`/dashboard` matches Angular on screen.** Pixel diff 0 (whole viewport) at 1280x900 and
  375x812, light and dark; pixel diff 0 after wheel scrolling to the bottom in all four
  combinations; `ion-content` `.inner-scroll` geometry equal (scrollHeight 1007, clientHeight
  836 both); collapsed sidebar pixel diff 0 at 1280 and 1440. `/login` is also pixel-identical in
  all four combinations. `DecafContainer` now computes `max-width: none` with the same
  `40px/30px` padding; `dcf-container-expand` class is present.
- **Layout family on `/dashboard`**: container, card, grid, col, flex and layout classes match
  after normalising the Angular host wrappers (`ngx-decaf-*`); the `dcf-col` literal removal in
  `DecafCol` matches `col.component.ts` (`101ed85`). `layout.helpers.ts` logic is identical to
  Angular (formatting and JSDoc only).
- **Layout family stories**: `container` (`default`, `fullscreen`), `card` (`default`,
  `with-description`, `no-title`, `button-card`, `anchor-card`, `disabled-button-card`), `grid`
  (`default`, `bordered`) and `flex` (`default`, `column`) component subtrees carry the same
  class lists and computed styles; the pixel differences are the Angular `data-story-frame`
  wrapper (title/card frame, `max-w-[75rem]`), the dashed test-card fixture and story args, as the
  report states. The `layout`, `grid-dark` and `flex-dark` stories use completely different
  fixtures on each side (Angular combination showcases / crud fields, React synthetic cards); the
  `/dashboard` page is the on-screen proof for `DecafLayout`.
- **ui-decorators layer removal holds.** `src/lib/engine/uidecorators/` is gone; no local `ui*`
  decorator, reader, constant or interface remains under `src/lib`; `package.json` pins
  `@decaf-ts/ui-decorators` `^1.8.3-2`, installed 1.8.3-2. All 20 runtime names the old barrel
  exported exist in the package (`DEFAULT_INHERIT_KEYS`, `RouteActivationHandlerKeys`,
  `RouteKeys`, `uiroutes`, `uipage`, `uiguard`, `uicanactivate`, `uicanactivatechild`,
  `uicanmatch`, `uicandeactivate`, `uiRoutesOf`, `uiRoutePropertiesOf`, `uiRouteDecorationOf`,
  `uiPageOf`, `uiPagesOf`, `uiGuardOf`, `uiCanActivateOf`, `uiCanActivateChildOf`,
  `uiCanMatchOf`, `uiCanDeactivateOf`), and the engine barrel re-exports them plus the 9 package
  types. `UiGuardFunction` / `UiGuardClass` stay in `src/lib/guards/RgxGuard.ts` (exported via
  `guards/index.ts` and the engine barrel) because the package `UiGuardHandler` is
  `UIFunctionLike | Constructor<unknown>` with no `IRgxGuardContext`. `IUiPageConfig` accepts
  the React route keys through the package index signature (`[key: string]: unknown`).
  `tsc` passes; `tests/unit/engine`, `engine/contract`, `lib-close` pass.
- **Lane B gap 1 — button click wiring (`5eb1db4`) works on screen.** On `/math` (8111), clicking
  `Clear` empties the `math-field` and clicking `Fractions` sets `\frac{3}{4} + \frac{1}{8}`,
  identical to Angular `/features/math` (8110). `DecafButton` takes `node`, calls
  `node.handleClick(event)` when present else `node.emit("clickEvent", event)`, and skips both
  when disabled; `rgxNodeView` passes `node` to every rendered component. Unit spec covers the
  three branches.
- **Lane B gap 2 — badge className wrapper (`5eb1db4`) matches.** React renders
  `<div className>{...}<span className={elementClass}>`; on `/math` the badge span computes the
  same background `oklch(0.967 0.003 264.542)`, padding `4px 8px`, radius and 24px height as the
  Angular `span` inside `ngx-decaf-badge > div`. The wrapper sits in the same place as Angular.
- **Lane B gap 3 — select clear icon**: `selectTheme` strings match Angular (the only textual
  difference is the React sheet expanding `DISABLED_TEXT_CLASSES` inline, equal to the Angular
  constant). On `/cron` both sides render the clear button with the same `tabler-icon-x` SVG
  18x18 and colour `rgb(76, 37, 184)`; the button computed `color` is `rgb(76, 37, 184)` on both.
- **Lane B gap 4 — range styling**: `rangeTheme` strings match; `.dcf-range-input` in
  `theme-stack.css` paints the same `linear-gradient(to right, rgb(91, 46, 204) ... )` and
  `oklch(0.928 0.006 264.531)` track on 6007 and 6021; only the story default value differs
  (50 vs 35). `range.css` matches `range.component.scss` declarations (flattened).
- **Cited story ids exist** on both storybooks (`for-angular-card--*`, `layout-container--*`,
  `layout-grid--*`, `layout-flex--*`, `layout--*`, `modal--confirm-*`, `badge--default`,
  `form-elements-select--default`, `form-elements-range--default`, and the React counterparts).
- **Editable table / modal-confirm** changes (`15cdb04`) match the report: `table.css` rules are
  scoped to `.dcf-table-component` on the `DecafTable` root, the editable cell input has a host
  wrapper, `DecafModalConfirm` stamps `dcf-modal-confirm`, `dcf-${role}` and `dcf-modal-alert`,
  sets `headerTransparent` only for alert, and the code gate uses `DecafInputField`. The touched
  specs pass.

## Findings

### H1 (high) Card title inside a grid column loses its 8px bottom margin in React — layout family still differs on screen

The coverage table rows `DecafCard`, `DecafGrid` and `DecafCol` claim "none" and the owner's
requirement is that the layout family look the same element by element on 8110 and 8111. It does
not on the pages that put a card title in a grid column:

- `/math` vs `/features/math`, 1280x900 light and dark: pixel diff bbox `(725, 229, 857, 348)`;
  375x812 light and dark: `(12, 499, 363, 660)`. The LaTeX badge sits at y `228.78` in React vs
  `236.78` in Angular (8px up); the `Result` heading sits at y `264.78` vs `272.78`; the Result
  badge at y `308.17` vs `324.17` (16px up). The inner output grid is 146.78 high in React vs
  162.78 in Angular.
- `/cron` vs `/features/cron-selector`: the page title heading `Cron Selector` computes
  `margin-bottom: 0px` in React vs `8px` in Angular; the `Clear field` button sits at y `218.39`
  vs `226.39` (the time value difference in that diff is Lane B's, the 8px shift is this one).
- Heading element itself: Angular `div[role=heading].dark:text-white.font-bold.mb-2...` rect
  `[724.83, 185.39, 453.17, 37.39]` with `margin-bottom: 8px`; React
  `div[role=heading].mb-2.text-xl...` rect `[724.83, 185.39, 453.17, 29.39]` with
  `margin-bottom: 0px`. Same font 21px/29.4px/700 on both.

Root cause: `.dcf-grid > * > :last-child { margin-bottom: 0 }`
(`src/assets/theme/utils/grid.scss:32`, `src/assets/theme-stack.css:6944`). Angular's DOM is
`ngx-decaf-grid > ngx-decaf-col > ngx-decaf-renderer > ngx-decaf-card-title > div[role=heading]`,
so the rule resets the `ngx-decaf-renderer` host and the heading keeps its `mb-2` (8px). React's
DOM is flattened to `div.dcf-grid > div.dcf-width-1-1@m.dcf-first-column > div[role=heading]` —
`DecafCardTitle` renders the heading `div` with no `ngx-decaf-card-title` host — so the universal
utility rule matches the heading itself and removes its margin. Angular's
`ngx-decaf-col:not(:only-child)` rule (`[&>ngx-decaf-col:...]:mb-0!`) does not apply on either
side here because the column is the only child of its grid.

This is not a story-fixture difference: the story pairs never place a card title inside a grid
column, so the "none" row is not backed by the composition the demo uses. Fix by restoring the
Angular margin for card titles in grid cells (e.g. a wrapper host on `DecafCardTitle` matching
Angular, or a React-only rule that keeps the grid last-child reset from hitting the card title
heading), then re-run the element-by-element compare on `/math` and `/cron` and add a regression
assertion.

### M1 (medium) Commit `15cdb04` swept another lane's files — Lane C's report is deleted from HEAD

`15cdb04` changed 16 files, 9 of them not Lane A's:
`.storybook/preview.ts`, `src/terminal/terminal.css`,
`src/terminal/components/terminal-emulator/DecafTerminalEmulator.stories.tsx`,
`tests/unit/demo-shell.spec.tsx`, `tests/unit/terminal-entry.spec.tsx` and
`workdocs/ai/specs/angular-parity/REPORT-lane-c.md` (deleted, 77 lines). The terminal/ascii
reverts were restored 32 seconds later by `047755b` (`fix(terminal,demo)`), but the report
deletion was not: `git cat-file -t 15cdb04:workdocs/ai/specs/angular-parity/REPORT-lane-c.md`
fails, `HEAD` has no such path, and the file now on disk is untracked (`??`). A shared-index
commit swept other sessions' staged state; Lane C's report must be re-added (lane C/owner) and
Lane A commits should use a private index (`GIT_INDEX_FILE`) or `git commit --only <paths>`.
This review does not touch that file.

### M2 (medium) `DecafSection` row is still pending — the section flex-mode selector matches no React element

The report itself marks the row "pending kanban batch". The Kanban/Scrum batch (`81340fd`) only
fixed the dark stories; `sectionTheme.flex` in `src/lib/components/section/theme.ts:70` still
carries `[&>ngx-decaf-col:not(:only-child)>ngx-decaf-renderer>ngx-decaf-card-title>*]:mb-0!`,
which matches no React element (no `ngx-decaf-col`, `ngx-decaf-renderer` or
`ngx-decaf-card-title` in the React DOM), and no React equivalent was added. The flex-mode
section was therefore never verified on screen nor adapted, while the owner's requirement covers
`section`. Either prove no visible difference with a flex-mode section story compared element by
element, or add the React selector; then replace the "pending" cell with the proof.

### Notes

- Demo `/layouts/grid` and `/layouts/flex` still have no for-react page (land on the wildcard
  not-found); documented in `REPORT-menu.md` and accepted there as a deferred menu decision, not
  a layout component difference.
- Story pairs for `layout-layout--*`, `layout-grid--dark-mode`, `layout-flex--dark-mode` and
  `layout-section--*` are not pixel-comparable (Angular combination showcases or crud fields vs
  React synthetic cards; Angular has no Section story). That is stated in the report and does not
  change the finding above.

## Coverage table check

Most rows hold up: `/dashboard`, `/login`, the container/card/grid/flex/col rows, the
ui-decorators removal, the virtual-for port (15 unit tests pass; stories render on 6021 without
console errors), the editable table and modal-confirm rows, and the four Lane B gap rows match
what was verified here. The rows `DecafCard`, `DecafGrid` and `DecafCol` claim "none" without
covering the card-title-in-grid composition (H1), and `DecafSection` is left "pending" (M2).
`npm run test:all` and `build:prod`/`test:lib` were not re-run here because the working tree
carries other sessions' uncommitted builder/ascii reverts; the touched suites, `tsc`, `eslint` on
the Lane A files and `test:circular` are green.

## Verdict

`CHANGES REQUESTED` — H1 breaks the owner's on-screen equality requirement for the layout family
and falsifies the "none" claim on the card/grid/col rows; M1 leaves Lane C's report missing from
HEAD; M2 is an unclosed pending row for a layout-family component. Everything else in the lane
(ui-decorators direct consumption, `/dashboard` and `/login` pixel parity, button/badge/select/
range gaps, editable table, modal-confirm, virtual-for) verified clean.

STATUS: DONE

## Round 2 (2026-12-31)

Re-review of RUN2 (`78839de`, `fix(layout): keep card title margins in grid cells and restore the
lane C report`) and `REPORT-rest.md` RUN2, against this review's H1, M1, M2 and the coverage table.
Demo servers `8110` / `8111` reused; fresh contexts with `localStorage['dcf-color-scheme']`;
Playwright/Chromium captures at 1280x900 and 375x812, light and dark; screenshots in the job temp
directory (not committed). Storybooks were not restarted (see "How verified" in Round 1; the
story/id claims are unchanged and were not re-run in this round).

### How verified

- `/dashboard` and `/login` on both apps, 1280x900 / 375x812, light and dark, viewport plus
  real wheel scroll to the bottom and collapsed sidebar at 1280 / 1440: pixel diff with PIL.
- `/math` (`/features/math` vs `/math`) and `/cron` (`/features/cron-selector` vs `/cron`):
  full-page pixel diff and element-by-element computed probe of every `[role="heading"]`
  (`margin-bottom`, y, height) plus the select/row geometry at the remaining cron diff region.
- `npm run check:theme-drift`, `npm run check:theme-stack`, `node scripts/build-theme-stack.mjs
  --check`, `npx tsc --noEmit -p tsconfig.json`, `npx eslint` on the RUN2 TS files, and
  `NODE_ENV=test npx jest --watchman=false tests/unit/components/section.spec.tsx
  tests/unit/components/card-title.spec.tsx tests/unit/components/crud-theme-parity.spec.ts`
  (3 suites / 11 tests pass).
- Git: `REPORT-lane-c.md` tracking status and the `78839de` file list.

### Verified fixed

- **H1 — heading margins in grid cells.** `/math`: heading `margin-bottom` and y equal on both
  sides — Math `24px` y `119`, Examples `0px` y `307.98`, LaTeX `8px` y `185.39`, Result `8px`
  y `272.78`; pixel diff 0 at 1280x900 and 375x812, light and dark. `/cron`: `Cron Selector`
  `8px` y `119` both; pixel diff 0 at 375 light/dark.
- **M2 — section flex mode.** `sectionFlexReact` (`[&>:not(:only-child)>[role=heading]]:mb-0!`)
  is added by `DecafSection` only in flex mode and only when the `flex` slot is not overridden;
  the Examples multi-column row is `0px` on both sides and the single-column rows keep `8px` on
  both. `section.spec.tsx` asserts added / absent / overridden; `sectionTheme` stays
  byte-identical to Angular and `crud-theme-parity.spec.ts` passes.
- **M1 — Lane C report.** `workdocs/ai/specs/angular-parity/REPORT-lane-c.md` is tracked again in
  `78839de` (171 lines, Lane C's RUN2 references intact); `git status` clean for it. `78839de`
  touched only Lane A files plus the restored report.
- `/dashboard` pixel diff 0 at 1280x900 and 375x812, light and dark, top and wheel-scrolled
  bottom; collapsed sidebar pixel diff 0 at 1280 and 1440; `/login` pixel diff 0 in all four
  combinations.
- `tsc` 0, `eslint` 0 on the RUN2 TS files, 3 suites / 11 tests pass, `build-theme-stack --check`
  passes, `check:theme-drift` passes.

### Findings (Round 2)

#### H2 (high) `npm run check:theme-stack` is now red — the fix edits a verbatim copied file

`check:theme-stack` exits 1 with `DRIFT src/assets/theme/utils/grid.scss`: the RUN2 fix changed
`.dcf-grid > * > :last-child` to `:not([role="heading"])` inside `grid.scss`, and that path is in
`VERBATIM_PATHS` (`scripts/theme-stack-manifest.mjs:30`, "Source files copied byte-for-byte from
the reference checkout"). `scripts/check-theme-stack.mjs` compares it with
`../for-angular/src/assets/theme/utils/grid.scss` byte-for-byte. This breaks the copied-file
contract (plan C4 "add a `.dcf-*` equivalent in a React-only override sheet; keep copied files
byte-identical"; `src/assets/theme/overrides/react.scss` header "keeping the mirrored theme
sources byte-identical to the reference (check:theme-stack)") and the next
`npm run sync:theme-stack` (`scripts/sync-theme-stack.mjs` copies `VERBATIM_PATHS` verbatim)
silently reverts the fix. The RUN2 gates list `build:theme-stack` but not `check:theme-stack` and
does not mention the drift. Fix by implementing the exception where React-only overrides belong —
e.g. the `grid.scss` rule stays byte-identical and the exception lives in
`src/assets/theme/overrides/react.scss` or in the component DOM (a host wrapper on
`DecafCardTitle`, which also restores the Angular structure) — rebuild the stack, and confirm
`npm run check:theme-stack` exits 0 with H1 still pixel 0 on `/math`.

#### M3 (medium) `DecafSelect` caller `className` is not on the flex item — `/cron` 1280 residual is the select width, not the Lane B time value

RUN2 says the only remaining `/cron` 1280 diff is "the Lane B time value (`0` vs `09:00`)". Both
sides now render `09:00`; the remaining pixel diff `(736, 225, 840, 263)` is the `Daily at`
select width:

- Angular: `ngx-decaf-select.min-w-0.flex-1` (the caller class is on the host, which is the flex
  item) rect `[682, 225.39, 96, 36]`; clear-time button at x `786`.
- React: root `div.relative.dcf-select-component` rect `[682, 225.39, 125.22, 36]`; the
  `min-w-0 flex-1` classes from `DecafCronBuilder.tsx:778` land on the inner combo and trigger
  (`DecafSelect.tsx:596-603`, trigger classes), not on the root flex item, so the root keeps
  `min-width: auto` (min-content 125.22) and the clear-time button moves to x `815.22` and
  overflows the 144px field (container ends at 826).
- `DecafMultiSelect` in the same row matches (`95.44` vs Angular `95.44`), so only the select
  differs. The `DecafSelect` coverage row ("no component difference") did not test a caller
  sizing/`className`; fix the root/host class placement (or apply the caller layout classes to
  the root) and re-diff `/cron` at 1280.

#### L1 (low) RUN2 gates point to a line that is not in the report

`REPORT-rest.md` RUN2 gates say "Owned-file `npx eslint` and `npx tsc --noEmit -p tsconfig.json`
— see final gate line below (run after the last edit)", but the report ends at `RUN2: DONE` with
no such line. Re-run here: `tsc` 0 and `eslint` 0 on `DecafSection.tsx`, `section/theme.ts`,
`section.spec.tsx` and `card-title.spec.tsx`. Add the real result line.

### Round 2 verdict

`CHANGES REQUESTED` — H1, M1 and M2 are fixed and verified on screen and by tests; H2 leaves
`npm run check:theme-stack` red and the fix reversible by `sync:theme-stack`, and M3 is the real
remaining `/cron` 1280 difference (select root width) that the report still attributes to Lane B.

ROUND2: DONE

## Round 3 (2026-12-31)

Re-review of RUN3 (`2a3d8c8`, `fix(layout,select): move the heading reset to the React override sheet
and put className on the select root`) and `REPORT-rest.md` RUN3, against Round 2 findings H2, M3,
L1, plus the full gates run once on the current working tree. Demo servers `8110` / `8111` reused;
fresh contexts with `localStorage['dcf-color-scheme']`; Playwright/Chromium at 1280x900 and
375x812, light and dark; screenshots in the job temp directory (not committed).

### How verified

- `/dashboard`, `/login`, `/math`, `/cron`: viewport/full-page pixel diff, real wheel scroll to the
  bottom on `/dashboard`, collapsed sidebar at 1280 and 1440, element probes of every
  `[role="heading"]` margin/y and of the `/cron` `Daily at` select root rect and classes.
- `npm run check:theme-stack`, `npm run check:theme-drift`, `node scripts/build-theme-stack.mjs
  --check`, `diff src/assets/theme/utils/grid.scss ../for-angular/src/assets/theme/utils/grid.scss`.
- Full gates on the current tree: `npx tsc --noEmit -p tsconfig.json`, `npm run lint`,
  `npm run test:all`, `npm run build:prod` (also `npm run test:lib` and `npm run test:circular`).

### Verified fixed

- **H2 — verbatim theme file.** `src/assets/theme/utils/grid.scss` is byte-identical to
  `../for-angular` again (`diff` reports "Files are identical"); the heading exception lives in
  the React-only sheet `src/assets/theme/overrides/react.scss` as
  `.dcf-grid > * > :last-child[role="heading"] { margin-bottom: revert-layer; }`. The stack was
  rebuilt in the same commit. `npm run check:theme-stack` exit 0 (every path `ok`),
  `check:theme-drift` exit 0, `build-theme-stack --check` exit 0. `card-title.spec.tsx` asserts
  the override rule and the restored `grid.scss` reset.
- **M3 — `DecafSelect` className on the root.** `DecafSelect` appends `className` to the root
  `.dcf-select-component` in both the editable and read-only branches. On `/cron` the `Daily at`
  select root is `[682, 225.39, 96, 36]` on both sides (`react: relative min-w-0 flex-1
  dcf-select-component` vs `angular: NGX-DECAF-SELECT.min-w-0.flex-1`); `select.spec.tsx` covers
  both branches. The Round 2 `/cron` 1280 diff is gone: full-page pixel diff 0 at 1280x900 and
  375x812, light and dark.
- **L1 — gate line.** The RUN2 gate bullet now carries the real eslint/tsc result; `tsc` 0 and
  `eslint` 0 on the RUN3 TS files (the only `npm run lint` error is the pre-existing untracked
  skills file, see F2).
- **On screen after RUN3**: `/math` headings `Math 24px y 119`, `Examples 0px y 307.98`,
  `LaTeX 8px y 185.39`, `Result 8px y 272.78` identical on both sides; `/cron` heading `8px y 119`
  both; pixel diff 0 for `/dashboard` (top, scrolled bottom, collapsed 1280/1440), `/login`,
  `/math` and `/cron` at 1280x900 and 375x812, light and dark.

### Full gates (current working tree, all lanes)

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run lint` | **exit 1** — 1 error: `skills/decaf-react-ui/scripts/build.mjs:476:31` `'sourceFile' is defined but never used` (untracked `skills/` folder, skills writer scope; same pre-existing error recorded in REPORT-rest.md final gates) |
| `npm run test:all` | **exit 1** — 360 passed suites, 1 failed, 361 total; 4194 passed, 1 failed, 26 skipped, 4221 tests. Failing: `tests/unit/components/radio.spec.tsx` › "renders the single radio branch with checked and change semantics" |
| `npm run build:prod` | exit 0 (declarations repaired, styles and entries built) |
| `npm run test:lib` | exit 0 — 19 esm, 18 cjs, 74 declared targets |
| `npm run test:circular` | exit 0 |
| `check:theme-stack` / `check:theme-drift` / `build-theme-stack --check` | exit 0 |

### Findings (Round 3)

#### F1 (gate, regression outside Lane A's commits) `tests/unit/components/radio.spec.tsx` fails in `npm run test:all`

Deterministic (13/13 -> 12/13 on the suite alone), files clean in git (`DecafRadio.tsx`,
`radio.spec.tsx`, `useRgxField.ts` unmodified in the working tree). Root cause is the external
write sync added to `src/lib/hooks/useRgxField.ts:245-255` by `6386bea` (`fix(parity): apply
external field value writes and review fixes for lane B`): the new effect compares the incoming
`value` prop against a ref and, on any change, runs `setLocalValue(incomingValue)` and
`control.setValue(incomingValue)`. The spec first renders with `value: "basic"` and then rerenders
with `formControl: new RgxFormControl("basic")` and no `value` prop, so `incomingValue` goes
`"basic"` -> `undefined`, the effect wipes `control.value` to `undefined`, and `DecafRadio`'s
`handleChange` (which reads `field.control.value` as `currentValue`) emits `value: undefined`
instead of `"basic"` (`Received: {"event": ..., "value": undefined}`). Removing or omitting the
`value` prop must not be treated as an external write; guard the effect on the prop actually
changing to a defined value (or track `hasValueProp`). Not introduced by Lane A or RUN3 (neither
touched the radio component, the hook or its spec; RUN2/RUN3 ran focused suites, and the
`ac3c55e` Lane A run listed only `demo-shell` and `terminal-question` as failing). Owner: the
`6386bea` fix / Lane B follow-up.

#### F2 (gate, pre-existing, outside Lane A) `npm run lint` fails on the untracked skills script

`skills/decaf-react-ui/scripts/build.mjs:476:31` unused `sourceFile`
(`@typescript-eslint/no-unused-vars`). The file is untracked (`git ls-files skills` is empty;
`?? skills/`), written by the skills session; same error as REPORT-rest.md:101. The Lane A files
lint clean.

### Round 3 verdict

`APPROVED` — Round 2 H2, M3 and L1 are fixed and verified on screen and by the theme/stack checks;
the RUN3 commit touched only its own files plus the report and generated styles. The two red full
gates are outside Lane A's commits: F2 is the pre-existing untracked skills lint error, and F1 is
a regression from `6386bea` in `useRgxField` with the root cause and test above.

ROUND3: DONE
