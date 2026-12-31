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
