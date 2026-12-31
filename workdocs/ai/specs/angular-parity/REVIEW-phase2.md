# Review: for-react dashboard fixes, ui-decorators adoption, first component batch

Date: 2026-12-31
Reviewer: independent review, read-only on sources
Range: `0cb9cb1..be9e329` on `DECAF-895_newForReact`, against
`workdocs/ai/specs/angular-parity/{plan.md,REPORT-phase2.md,REVIEW-dashboard.md}`

## How verified

- for-angular reused untouched on 8110 (app) and 6007 (Storybook). for-react Vite started on 8111
  (`npm run dev -- --host localhost --port 8111 --strictPort`) and Storybook on 6008 for this run;
  both stopped afterwards.
- Playwright/Chromium captures of `/dashboard` on both apps at 1440x900 (light and dark) and
  375x812 (light): geometry dump before and after a real `mouse.wheel` scroll, plus screenshots.
  Shots under `/home/demerson/.claude/jobs/af59773c/tmp/evidence/` (job temp dir, not committed).
- Storybook captures in light and dark: `Primitives/Skeleton` (default, shapes, circle, dark mode),
  folder-input `Loading` on both sides, `Tab` default/dark both sides, `Image` default/dark both
  sides. Computed style/geometry dump of every skeleton shape.
- Code diff of every commit in the range (`git show`), plus `git diff 0cb9cb1..HEAD -- tests/`.
- Gates re-run by this review: `npm run lint` exit 0, `npx tsc --noEmit -p tsconfig.json` exit 0,
  `npm run test:all` exit 0 (336/336 suites, 3574/3574 tests), `npm run build:prod` exit 0,
  `npm run test:lib` exit 0 (15 esm, 14 cjs, 58 declared targets), `npm run test:circular` exit 0,
  `npm run check:theme-stack` exit 0, `npm run check:theme-drift` exit 0,
  `node scripts/build-theme-stack.mjs --check` ok,
  `npx playwright test tests/playwright/parity-computed-styles.spec.ts` 8/8 pass.

## Verified as correct

- **H1 (dashboard scroll) fixed.** Both apps now measure the same `ion-content` geometry; after a
  real wheel scroll to the bottom the last content child sits inside the viewport:

  ```
  1440 light/dark  angular: --offset-bottom 0px, inner-scroll 836, lastBottom 1070.8 -> 899.8 (viewport 900)
                   react:   --offset-bottom 0px, inner-scroll 836, lastBottom 1070.8 -> 899.8 (viewport 900)
  375  light       angular: --offset-bottom 0px, inner-scroll 748, lastBottom 1678.2 -> 812.2 (viewport 812)
                   react:   --offset-bottom 0px, inner-scroll 748, lastBottom 1678.2 -> 812.2 (viewport 812)
  ```

  Same values on the 8111 demo (wrapped in `IonPage` by `demo/components/PageShell.tsx`,
  `LoginPage`, `ModelPage` and `src/lib/components/page/DecafPage.tsx`).
- **M1 (crud-form mobile CSS) fixed.** Every selector in
  `src/lib/components/crud-form/crud-form.css:4-68` is scoped under `.dcf-crud-form-component`
  and the regression assertion in `tests/unit/components/crud-form.spec.tsx:558-569` enforces it.
  At 375px on `/crud`: root `dcf-crud-form-component` present, grid inside it, `flex-direction:
  column-reverse`, buttons Back 65.1x36 and Create 78.6x36 (unchanged from the reference
  geometry). `DecafModalConfirm` uses `dcf-buttons-grid` (`modal/theme.ts:155`) and is not inside
  `.dcf-crud-form-component`, so the mobile rules no longer reach it.
- **Phase 4 (`cdf8352`) adoption.** No local declaration of a replaced symbol left: `RouteKeys`,
  `RouteActivationHandlerKeys`, `DEFAULT_INHERIT_KEYS` are re-exported from the package by
  reference (`uidecorators/index.ts:8-12`), `ActionRoles` re-exported
  (`engine/constants.ts:139`), decorators delegate, readers re-export the package readers and
  narrow only the four guard slots, `interfaces.ts`/`types.ts` re-export the package metadata
  types. The exported names of the folder match the pre-change surface (checked per file at
  `0cb9cb1` vs HEAD), plus the additive `UiGuardHandler` type. `IUiPageConfig` extends the package
  interface (`interfaces.ts:69-76`); the package interface carries every field the local copy had,
  so the extension is sound (flagged decision accepted). `resolveHandler`/`resolveEvent` keep the
  non-function guard and the destroyed-session check; the package `resolveEvent` awaits the same
  pending promise before the wrapper applies the callback, so behaviour is unchanged (flagged
  decision accepted). New contract spec (`uidecorators-package-adoption-contract.spec.tsx`, 7
  cases) proves cross-surface metadata reads, constant identity, `ActionRoles` and the
  destroyed-session check.
- **Dependencies consistent.** `package.json` ranges (`core ^1.1.3-1`, `db-decorators ^1.0.3-0`,
  `decoration ^1.0.1-0`, `decorator-validation ^1.26.3-0`, `logging ^1.0.1-2`,
  `ui-decorators ^1.8.3-2`) resolve in `package-lock.json` and `node_modules` to 1.1.3-1, 1.0.3-0,
  1.0.1-0, 1.26.3-1, 1.0.1-2, 1.8.3-2. `npm ls` reports no invalid/missing entries (only the two
  optional `@zxing/*`). The lock diff also prunes the stale extraneous `@ai-sdk/*`/`ai` entries
  (`npm ls` clean, consistent with `CONTEXT.md` open question 2).
- **Logging child-logger test change (flagged decision).** `c6b0e20` replaces the spy on one
  logger instance with `MiniLogger.prototype.info/error` and keeps the assertions (event handler
  now asserts the message text `Handle called with args:`; transaction handler keeps
  `calledWith("before hook failed")`), each with `mockRestore()`. No assertion was loosened.
- **Skeleton (`6ce7b9f`).** `skeletonTheme` is byte-identical to for-angular
  (`diff for-angular/.../skeleton/theme.ts src/lib/components/skeleton/theme.ts` empty); template
  structure matches `skeleton.component.html`; registered `ngx-decaf-skeleton` (69 entries: 16
  field, 53 display, `lib-close.spec.ts` and `rendering.spec.tsx` updated); i18n
  `component.skeleton.loading` en/pt; 10 spec cases. Rendered in Storybook light and dark: text
  14px height, rect 96px, circle 72px (and 48px via props), radii 4px / 6px / full, fill
  `gray-200` light and `gray-700` dark, `animation: pulse` (absent when `animated={false}`).
- **Folder-input (`91b0995`, `03e8142`).** Loading rows render `DecafSkeleton` with Angular's exact
  inline sizes (`circle 4/9`, `bar 4 * 1/3`): measured 16x16 circle and 144x12 bar, full/4px radius,
  light `gray-200` and dark `gray-700` fill, 3 rows centred. `skeletonIcon`/`skeletonBar` removed
  from the default map and kept as optional deprecated slots; the theme now equals the Angular
  reference (`form-elements-pickers-theme-parity.spec.ts` unmodified and passing). Theme stack
  rebuilt (`demo/theme-stack/tailwind.css`, `src/assets/theme-stack.css`, `core.css`); the new
  utilities (`size-[calc(...*2)]`, `h-[calc(...*7/18)]`) are present in `src/assets/theme-stack.css`.
- **Tab (`8ef5bb8`).** `ariaLabel` added and translated, omitted when unset
  (`DecafTab.tsx:191`); matches Angular `[attr.aria-label]="(ariaLabel() | translate) || null"`
  (`for-angular/.../tab.component.html:5`). Unit test covers both set and unset. Default story
  matches Angular light and dark.
- **Image (`3b47f67`).** `loading?: "eager" | "lazy"` default `lazy`, forwarded to the native
  `<img>`, matching Angular `DcfImageComponent` (`image.component.ts:55`, `image.component.html:8,26`).
  Story/README/spec updated; default image story matches Angular light and dark.
- No `ngx-decaf-*` CSS class added in any new or changed sheet; no screenshot, evidence PNG or
  skill folder is committed in the range (`git diff 0cb9cb1..HEAD --name-only`).

## Findings

### M1 (medium) `DecafImageGrid` is still missing the `loading` input the Angular grid has

`for-angular/src/lib/components/image/image.component.ts:100` declares
`loading = input<'eager' | 'lazy'>('lazy')` on `DcfImageGridComponent` (the port of
`DecafImageGrid`), and `image-grid.component.html` applies `[attr.loading]="loading()"` to the
bare `<img>` and forwards `[loading]="loading()"` to `ngx-decaf-image`. React
`src/lib/components/image/DecafImageGrid.tsx:45-64,79-108` has no `loading` prop, does not pass
one to `DecafImage` and renders the captionless `<img>` without a `loading` attribute. The plan row
("image, responsive-image, two/three-column grids") pointed only at `image.component.ts:55`; line
100 is the second component on the same row and `REPORT-phase2.md` lists the `image` row as done.
`responsive-image`, `two-column-image-grid` and `three-column-image-grid` have no `loading` input
in Angular (checked), so the gap is only `DecafImageGrid`. Fix: add
`loading?: "eager" | "lazy"` (default `lazy`) to `DecafImageGridProps`, forward it to the
captioned `DecafImage` and to the captionless `<img>`, and extend `tests/unit/components/image.spec.tsx`,
the story and the README.

### L1 (low) Skeleton theme JSDoc names Angular symbols

`src/lib/components/skeleton/theme.ts:5,9,20` refers to `{@link DcfSkeletonComponent}` and
`NgxTranslateService` (copied from the reference). The React theme should name `DecafSkeleton` and
the React translate hook. Class strings and exported types must stay identical to the reference.

### L2 (low) Skeleton spec test name overstates what it asserts

`tests/unit/components/skeleton.spec.tsx` "applies the dark palette class and className on the
wrapper" only asserts `className` contains `w-64`; the dark palette class branch is not asserted.
Add a dark-context assertion (or rename the test).

### N1 (note) Angular Storybook on 6007 is stale for the skeleton

The reused Angular Storybook started 2026-12-30 07:45, before `8c5c89e4` (skeleton adoption,
2026-12-31 10:29), so its folder-input `Loading` story still renders the old rounded-square
placeholder and lists no skeleton story. Current for-angular source renders `ngx-decaf-skeleton`
with `rounded-full` (theme byte-identical to React), which is what React now renders. The visual
difference against 6007 is staleness, not a React defect; standalone skeleton shapes were verified
in the React Storybook light and dark against the identical Angular theme/markup.

### N2 (note) Report wording

`REPORT-phase2.md` says the `image` row is done; after M1 is fixed that statement is accurate.

## Verdict

`CHANGES REQUESTED` — H1/M1 dashboard fixes, the ui-decorators adoption, dependency alignment and
the skeleton/folder-input/tab changes are correct and verified (gates and visuals included). The
`image` row is incomplete: `DecafImageGrid` still lacks the `loading` input that its Angular
counterpart declares and uses (M1). L1/L2 are document/test nits to clear in the same pass.

STATUS: DONE

# Round 2

Date: 2026-12-31
Scope: commits `275b4b9..35f4e27` on `DECAF-895_newForReact` (RUN3 in `REPORT-phase2.md`):
round-1 fixes M1/L1/L2 and the `dialog` + `dialog-section` ports.

## How verified

- Code diff of every commit, compared against `../for-angular/src/lib/components/dialog/`
  (`dialog.component.{ts,html}`, `theme.ts`, `dialog-layer-stack.ts`, `dialog-resize.ts`),
  `dialog-section.component.{ts,html}`, `directives/animation/{animation.directive.ts,config.ts}`
  and the Angular i18n catalogs.
- React Storybook started on 6008 for this run (stopped afterwards), captured `Overlays/Dialog`
  (Default, Large, Fullscreen Toggle, Resizable, Blank Body, Headless, Theme Override, Dark Mode)
  and `Overlays/Dialog Section` (Default, Height Limit, Dark Mode) in light and dark, with
  interaction probes (close button, Escape, reopen, fullscreen toggle, keyboard resize, Storybook
  args update as parent re-render). Shots under
  `/home/demerson/.claude/jobs/af59773c/tmp/evidence-r2/` (job temp dir, not committed). No console
  errors.
- Temporary Jest probes kept outside the repository (job temp dir) for the callback-identity and
  focus behaviour; repository sources untouched.
- Angular Storybook on 6007 (reused, untouched) has **0** dialog stories (stale index), so the
  cross-app dialog comparison is by identical theme/markup plus React renders.
- Gates re-run: `npm run lint` 0, `npx tsc --noEmit -p tsconfig.json` 0,
  `npx tsc --noEmit -p tsconfig.demo.json` 0, `npm run test:all` 338/338 suites, 3596/3596 tests,
  `npm run build:prod` 0, `npm run test:lib` 0 (15 esm, 14 cjs, 58 targets),
  `npm run test:circular` 0, `npm run check:theme-stack` 0, `npm run check:theme-drift` 0,
  `node scripts/build-theme-stack.mjs --check` ok.

## Round-1 findings closed

- **M1 (`DecafImageGrid` loading)** fixed in `275b4b9`: `loading?: "eager" | "lazy"` default `lazy`
  on `DecafImageGridProps` (`DecafImageGrid.tsx:48-49,78`) forwarded to both the captioned
  `DecafImage` and the plain `<img>`; test asserts lazy/eager on every `img` in both cell kinds;
  story and README updated.
- **L1 (skeleton theme docs)** fixed: `skeleton/theme.ts` now names `DecafSkeleton` and the React
  `useTranslate` hook; exported types and class strings untouched (theme parity test still passes).
- **L2 (skeleton dark test)** fixed: the test now drives a `RgxMediaService` and asserts the
  `dcf-palette-dark` class is off in light, stays off with `enableDarkMode={false}` in dark, and is
  on with `enableDarkMode={true}` in dark, plus `className`.

## Verified as correct (dialog family)

- **Theme parity.** `dialog/theme.ts` and `dialog-section/theme.ts` differ from the Angular
  references only in JSDoc (class `DcfDialogComponent`/`DcfDialogSectionComponent` renamed to
  `DecafDialog`/`DecafDialogSection`); every class string, size preset, height cap, `minSize`,
  `resizeStep`/`resizeLargeStep` and `DIALOG_ANIMATIONS`/`DIALOG_DEFAULT_ANIMATION` is equal.
  `dialog-layer-stack.ts` is byte-identical; `dialog-resize.ts` differs only in one JSDoc line.
  Every utility token in both themes resolves to a rule in the compiled `src/assets/theme-stack.css`
  (checked programmatically and by computed styles).
- **API.** Prop names/defaults/unions mirror the Angular inputs (`size`, `bodySize`, `maxHeight`,
  `headless`, `fullscreenToggle`, `resizable`, `backdropBlur`, `animation`, `shortcutModal`,
  `closeLabel`, `closeOnEscape`, `closeDisabled`, `expandLabel`, `collapseLabel`, `title`,
  `description`, `titleClassName`, `contentClassName`, `className`, `uid`, `theme`,
  `enableDarkMode`); slots `titleIcon`/`actions`/`footer`/`children` replace the Angular content
  projections, `closeEvent` becomes `onClose`, the `open` model becomes `open` + `onOpenChange`.
  i18n keys `component.dialog.{close,expand,collapse,resize}` are byte-equal to Angular en/pt.
  Registered `ngx-decaf-dialog` and `ngx-decaf-dialog-section` (71 entries: 16 field, 55 display;
  `lib-close.spec.ts`, `rendering.spec.tsx`, theme-file count 67 updated). The registration helpers
  are exported from the components barrel (additive).
- **A11y.** `role="dialog"`, `aria-modal="true"`, `aria-label` = `title`, `aria-describedby` =
  description id only when a description exists and not headless; close/expand buttons named via
  `component.dialog.*` or labels with `aria-pressed` on the toggle; resize handle `role="separator"`
  `tabindex=0` with `aria-valuenow/min/max/valuetext`; focus initial, Tab wrap and focus return
  mirror Angular's `focusInitial`/`wrapFocus`/`handleClosed` logic. Verified in browser: focus lands
  on the dialog, Escape and close button close and return focus to the opener, mask pointer-down
  semantics, fullscreen toggle (`h-dvh`, overlay inset dropped, 1280x800) and ArrowRight resize
  (512 -> 528, `aria-valuenow` 512 -> 528 after focus).
- **Animation classes.** The overlay/child class strings match `DcfAnimationDirective` for
  `[dcfAnimation]="'slide-bottom'"`, `animationSpeed="fast"`, `animationLeaveSpeed="slow"`,
  `animationChild="slide-bottom|fade|scale"`: `dcf-animation-slide-bottom-small dcf-animation-fast`
  / `dcf-animation-child-<preset>` with `-small` for slide presets, and the slow + reverse leave
  list; classes are present in the rebuilt theme stack (`1908b84`).
- **Visual (React Storybook, light and dark).** Overlay fills 1280x800, scrim
  `oklab(0.21 … / 0.5)` = `bg-gray-900/50`, `backdrop-filter: blur(8px)`; surface light
  `rgb(255,255,255)` / dark `oklch(0.278 …)` (gray-800) with text gray-100, radius 12px, border
  gray-200/gray-700; `default` max-w-lg = 512px wide, `large` max-w-2xl = 672px; `blank` body
  reaches the edges with padded header/footer (`[&>header]:p-5 [&>footer]:p-5`); `headless` renders
  content alone (`overflow-auto`); resizable handle 24x24 at the bottom-end corner; dialog-section
  wraps long paths (`overflow-x-hidden overflow-y-auto wrap-anywhere`) and scrolls under
  `max-h-20`. Dark Mode and Dark stories match the light geometry with the dark tokens.

## Findings

### H1 (high) Parent re-render with inline `onClose`/`onOpenChange` resets the open dialog and steals focus

`DecafDialog.tsx:295-299` makes `handleClose` depend on `onClose`/`onOpenChange` identities,
`handleKeydown` depends on `handleClose` (`:350-390`), `cleanupClosed` depends on `handleKeydown`
(`:416-432`), and the unmount effect runs `cleanupClosed()` on every identity change
(`:491-496`). Any parent re-render that passes an inline callback (the normal
`onClose={() => ...}` or `onOpenChange={(v) => setOpen(v)}`, including the component's own story
`DecafDialog.stories.tsx:23`) re-runs that cleanup: it removes the document listeners, ends a
resize drag, resets `fullscreen` and `draggedSize` to their initial values, removes the layer from
the stack and moves focus to the opener; the open effect then re-runs (`:434-478`), re-pushes the
layer and runs `focusInitial()`, moving focus from whatever was focused inside the dialog to the
dialog.

Proof (Storybook 6008, `overlays-dialog--fullscreen-toggle`): expand (fullscreen true), focus the
footer `Cancel` button, then emit a args update (parent `DialogDemo` re-render, `onOpenChange` is
the stable `setOpen`, only the inline `onClose` changes identity):

```
after expand          fullscreen true   active BUTTON (the toggle)
footer focused        fullscreen true   active "Cancel" (footer button)
after args update     fullscreen false  active role=dialog (focus moved back to the dialog)
```

Jest probe with the same structure: `fullscreen true -> false` on the parent re-render with inline
`onClose`; with `useCallback`-stable callbacks `fullscreen` stays `true`. Angular keeps the state
(signals/effects keyed on `open()`; a parent change never re-runs the open/close handlers). Fix:
keep `onClose`/`onOpenChange` in refs (like `closeOnEscapeRef`/`closeDisabledRef`) so `handleClose`,
`handleKeydown` and `cleanupClosed` are stable, or split the destruction cleanup from the
open/close effect so an open dialog's cleanup only runs on unmount or `open` transitions.

### M1 (medium) The dialog leave animation never plays

`DecafDialog.tsx:571` returns `null` on the first render with `open=false` while `leaving` is still
`false`; the close effect (`:460-469`) runs afterwards, when the overlay is already unmounted and
`overlayRef.current` is `null`, so `setLeaving(true)` is never reached. Browser proof at 1280x800
(`overlays-dialog--default`), sampling 0/30/100/200/300 ms after Escape and after the close button:
`[role="dialog"]` count is 0 and the overlay is gone at 0 ms, with no `dcf-animation-*-slow` /
`dcf-animation-reverse` leave classes ever applied. Angular keeps the element in the DOM until the
leave animation ends (`animate.leave`, `slow` 0.25 s + reverse). This contradicts
`dialog/README.md` ("leaves at `slow` speed with `dcf-animation-reverse`") and the flagged decision
in `REPORT-phase2.md` ("the leaving overlay is held for 250ms only when `getAnimations` exists").
Fix: keep the overlay mounted while leaving — drive `leaving` from the open transition before
returning `null` (state/prev-open tracking in render) and clear it on the timer; the flag itself
(hold only when `getAnimations` exists) is acceptable once implemented.

### L1 (low) Resizable dialog aria values report the minimum size until the handle is focused

Angular measures the dialog on open when `canResize()` (`dialog.component.ts:281-284`,
`afterNextRender(measure)`); React only measures on handle focus/keyboard/drag, and `bounds` starts
at `minSize` (`DecafDialog.tsx:252-255`). Browser proof on `overlays-dialog--resizable`: the dialog
rect is 512 x 208.4 px while the handle reports `aria-valuenow="320"`; after focusing the handle the
same node reports `aria-valuenow="512"`. Add an effect that measures after opening when `resizable`
(and not headless/fullscreen/full) to match Angular.

### L2 (low) Angular testids on the header buttons are missing

`dialog.component.html:66,85` puts `data-testid="dialog-fullscreen"` and `data-testid="dialog-close"`
on the two buttons; the React render omits them (`DecafDialog.tsx:650-685`) and `DecafButton` does
not forward `data-testid` (`DecafButton.tsx` has no rest/top-level `data-testid`), and the README
"Testids" list omits them. Tests select by aria-label instead. Either support and pass the
attributes or record the divergence; low impact.

### N1 (note) Flagged decision and dead code

The flagged animation-class decision is accepted for the class naming and timing (exact match with
the Angular directive, verified above); only the leave hold is wrong (M1). `DecafDialog.tsx:484-489`
is a no-op effect (`void el`) and can be removed.

### N2 (note) Cross-app visual limit

Angular Storybook 6007 predates the dialog stories, so no side-by-side Angular capture exists; the
visual verdict rests on byte-identical themes, the identical class/markup mapping checked line by
line against `dialog.component.html`, and the React light/dark captures listed above.

## Round 2 verdict

`CHANGES REQUESTED` — the round-1 fixes (M1/L1/L2) and the dialog/dialog-section port are
structurally faithful (theme, API, i18n, a11y, class mapping and light/dark rendering verified),
but two runtime defects in `DecafDialog` block approval: an open dialog loses its state and focus
on any parent re-render with inline callbacks (H1), and the exit animation never runs (M1, which
also makes a flagged decision in the report false). L1/L2 are small parity nits to clear in the
same pass.

ROUND2: DONE

# Round 3

Date: 2026-12-31
Scope: commits `10ede6b..fdeea3b` on `DECAF-895_newForReact` (RUN4 in `REPORT-phase2.md`):
round-2 fixes (H1, M1, L1, L2), `context-menu`, `empty-state` and `list` updates, theme stack.

## How verified

- Code diff of every commit, compared against `../for-angular`: `context-menu/`
  (`context-menu.component.ts/.html`, `theme.ts`, stories), `empty-state/`
  (`empty-state.component.html/.scss`), `list/list.component.html`,
  `directives/animation/config.ts`.
- Temporary Jest probe outside the repository (job temp dir) for the dialog H1/L2 fixes; React
  Storybook started on 6008 for this run (stopped afterwards); Angular Storybook 6007 reused
  untouched (it now lists `For Angular/Context menu`). Shots under
  `/home/demerson/.claude/jobs/af59773c/tmp/evidence-r3/` (job temp dir, not committed).
- Browser probes: dialog leave timing after Escape and initial resize-handle aria; context menu
  `States`, `Search` (right click) and `Dark mode` captured in both storybooks with panel/row
  geometry; empty-state `Loading` DOM on React.
- Gates re-run: `npm run lint` 0, `npx tsc --noEmit -p tsconfig.json` 0,
  `npx tsc --noEmit -p tsconfig.demo.json` 0, `npm run test:all` 339/339 suites, 3624/3624 tests,
  `npm run build:prod` 0, `npm run test:lib` 0 (15 esm, 14 cjs, 58 targets),
  `npm run test:circular` 0, `npm run check:theme-stack` 0, `npm run check:theme-drift` 0,
  `node scripts/build-theme-stack.mjs --check` ok.

## Round-2 findings closed

- **H1 (dialog state/focus reset)** fixed: `onClose`/`onOpenChange` are kept in refs
  (`DecafDialog.tsx:245-251,300-304`), so `handleClose`, `handleKeydown` and `cleanupClosed` are
  stable. Temp Jest probe (`open` + inline `onOpenChange` and inline `onClose`, parent tick
  re-render): before fix `fullscreen true -> false`; now `fullscreen true -> true`, layer count 1
  before and after.
- **M1 (leave animation)** fixed: browser probe on `overlays-dialog--default` at 1280x800 after
  Escape: at 0/40/120/240 ms the dialog is still mounted with the overlay class
  `dcf-animation-slide-bottom-small dcf-animation-slow dcf-animation-reverse
  dcf-animation-child-slide-bottom-small` and `pointer-events: none`; at 320 ms the dialog is gone
  (`dialogs: 0`, overlay `null`). Matches Angular's `animate.leave` hold; the RUN3 flagged-decision
  correction in the report is accurate.
- **L1 (resize aria values)** fixed: `overlays-dialog--resizable` without touching the handle now
  reports dialog 512 x 208.4 px, `aria-valuenow="512"`, `aria-valuemin="320"`,
  `aria-valuemax="1068"`, `aria-valuetext="512 × 208"`.
- **L2 (testids)** fixed: probe shows `[data-testid="dialog-close"]` and
  `[data-testid="dialog-fullscreen"]` present; `DecafButton` forwards `data-testid` on both
  `<button>` and `<a>`; README testid list updated.
- **N1**: dead `void el` effect removed.

## Verified as correct (context-menu)

- **Theme / i18n / registration.** `context-menu/theme.ts` differs from the Angular reference only
  in the module JSDoc class name; every class string and exported type is equal. `en`/`pt`
  `component.context_menu.{label,search,empty}` are byte-equal to for-angular. Registered
  `ngx-decaf-context-menu` (72 entries: 16 field, 56 display; theme-file count 68; `lib-close.spec`,
  `rendering.spec.tsx`, `surface.spec` pins updated). Barrel exports component and theme.
- **API.** Props mirror the Angular inputs (`theme`, `open`, `items`, `label`, `labelParams`,
  `point`, `anchor`, `placement`, `beside`, `searchable`, `disabled`, `className`, `uid`, `locale`,
  `refreshing`, `enableDarkMode`); outputs become `onSelect`/`onAction`/`onClose`; the `#row`
  template becomes `rowTemplate(item, state)` with the same `IContextMenuRowState`. The projected
  area is `children`; outside it the component renders the same `contents` wrapper, mark span and
  `DecafDropdown` (`role` prop added: `menu` default, `dialog` when searchable — mirrors Angular's
  post-render role switch).
- **Behaviour (handler-by-handler against the Angular component).** Right click, Shift+F10 and
  ContextMenu key (same `contextMenuPoint`), touch long press 500 ms / 8 px cancel, nested-area
  ownership through the root attribute (`data-dcf-context-menu` vs `ngx-decaf-context-menu`),
  native opt-out attribute, hover leave 250 ms, open on point/anchor/beside, rows changing while
  open, submenu open/close focus moves, search filter + combobox/listbox + `aria-activedescendant`
  + scroll-into-view, letter mnemonics only outside search and without modifiers, Escape/Arrow
  semantics, close returns focus and emits, timers cleared on unmount, two menus independent,
  `fixedOrigin`/`placeBox` arithmetic identical to Angular `fixedOrigin`/`place`.
- **Visual (side by side with Angular 6007).** `States`: panel at 120,124 sized 256 x 320 on both,
  same background (`oklch(0.985 0.002 247.839)`), 10 px radius, same border colour, 36 px rows at
  14 px, same text colour, active row fill, danger row, disabled row, checks and shortcut badges,
  same roles (`menuitem`/`menuitemcheckbox`/`menuitemradio`); `Search`: panel role `dialog`
  256 x 320, 7 `option` rows, combobox placeholder/aria "Search options" on both; `Dark mode`:
  panel 256 x 289 at 120,124, dark `oklch(0.278 0.033 256.848)` background, white text, same
  rows on both. Screenshots compared visually; the 404 in `States` is the story's
  `/assets/icons/search.svg` image icon missing in both storybooks (same error on Angular).

## Verified as correct (empty-state, list)

- **empty-state style parity.** `empty-state.css` ports the Angular host/element rules
  (`.dcf-empty-state` block + centered, `.dcf-empty-state .dcf-icon-root`, the action wrapper, and
  `.dcf-spinner-container` flex/center with `:not(:empty)` `min-height: 2rem`); it is compiled into
  `src/assets/theme-stack.css`; the card carries `dcf-empty-state`, the icon `dcf-icon-root`; the
  refreshing branch renders `DecafSkeleton` with `lines={2}` and `w-full max-w-xs`, matching the
  Angular template; spec and surfaces contract updated to the skeleton (assertions are stricter,
  not loosened).
- **list skeleton parity.** The refreshing branch matches `list.component.html:99-120`: a
  `role="status" aria-live="polite" aria-busy="true"` block, `sr-only` translated `${locale}.loading`
  text, one `aria-hidden` row per `skeletonData` entry
  (`flex items-center gap-3 px-3 py-2`), circle avatar plus two bars in a
  `flex min-w-0 flex-1 flex-col gap-1` column, the second bar 20% (`dcf-list-skeleton-meta` sets
  `width: 20%`); Ionic skeleton/thumbnail/label markup removed; spec asserts the status block,
  row count, meta class and six bars.

## Findings

### M1 (medium) Empty-state loading exposes two nested `role="status"` regions; Angular hides the skeleton from assistive tech

Angular renders `<ngx-decaf-skeleton class="w-full max-w-xs" aria-hidden="true" [lines]="2" />`
inside the `role="status"` container (`for-angular/.../empty-state.component.html:2-10`), so
only the outer live region is exposed. React renders `<DecafSkeleton className="w-full max-w-xs"
lines={2} />` without hiding it (`DecafEmptyState.tsx:183-193`), and `DecafSkeleton` itself renders
a `role="status" aria-live="polite" aria-busy="true"` wrapper with its own `sr-only` text
(`DecafSkeleton.tsx:122-138`). Browser probe on `surfaces-empty-state--loading` shows two status
nodes in the loading DOM:

```
{ cls: "dcf-spinner-container", aria-label: "Loading...", busy: "true", live: null }
{ cls: "flex flex-col gap-2 w-full max-w-xs", aria-label: null, busy: "true", live: "polite", text: "Loading..." }
```

Both are visible to assistive technology (`hiddenAncestor: false`), so a screen reader gets the
loading announcement twice and a live region nested inside a status region. The new spec asserts
the nested node (`status.querySelector('[role="status"]')`, `tests/unit/components/empty-state.spec.tsx`),
codifying the divergence. Fix: hide the skeleton like Angular does (accept and forward
`aria-hidden` on `DecafSkeleton`, or wrap it in an `aria-hidden="true"` element) and assert a single
exposed status region in the spec/contract. Angular 6007's empty-state stories are stale (the
loading story renders no status node), so the proof is the Angular template plus the React DOM.

### N1 (note) Angular Storybook staleness

Angular Storybook 6007 has current context-menu stories (used above) but its empty-state stories
still serve an older build, as RUN4 reported; no Angular-side empty-state capture was possible.

### N2 (note) List visual

The list refreshing state has no Angular story capture in this round; parity rests on the Angular
template/CSS line-by-line match and the stricter spec.

## Round 3 verdict

`CHANGES REQUESTED` — all four round-2 findings are fixed and verified (H1 state/focus, M1 leave
animation, L1 resize aria, L2 testids), the context-menu port is faithful (theme, API, i18n,
behaviour, a11y and side-by-side light/dark visuals verified), and the list skeleton matches
Angular. One medium accessibility parity issue remains in empty-state (M1: the skeleton is not
hidden from assistive technology, producing nested status live regions that Angular does not
expose).

ROUND3: DONE

# Round 4

Date: 2026-12-31
Scope: commits `39e4b3f..1a1b0a7` on `DECAF-895_newForReact` (RUN5 in `REPORT-phase2.md`):
round-3 fix (M1), `offcanvas` sizing/closed-state alignment, `modal` blank mode and footer
spacing, theme stack rebuild, report.

## How verified

- Code diff of every commit, compared against `../for-angular` HEAD `74649d34`:
  `modal/modal.component.{ts,html}`, `offcanvas/offcanvas.component.{ts,html}` and both
  `theme.ts` files (string diff of `modal/theme.ts` empty; `offcanvas/theme.ts` differs only in
  JSDoc lines the React file does not carry; class maps equal).
- React Storybook started on 6008 for this run (stopped afterwards); Angular Storybook 6007
  reused untouched. Shots under `/home/demerson/.claude/jobs/af59773c/tmp/evidence-r4/` (job
  temp dir, not committed).
- Browser probes: empty-state `Loading` status nodes; `Overlays/Modal` Blank (light and forced
  dark) against `For Angular/Modal` Blank opened through its "Click to open" trigger (light and
  forced dark); `Offcanvas` Size limits on both storybooks with panel geometry and computed
  styles.
- Gates re-run: `npm run lint` 0, `npx tsc --noEmit -p tsconfig.json` 0,
  `npx tsc --noEmit -p tsconfig.demo.json` 0, `npm run test:all` exit 0 — 339/339 suites,
  3621 passed + 9 skipped of 3630 (the 9 skipped are the scrum/kanban/storyboard packaging probes,
  which skip until `lib/` is built; after `npm run build:prod` those three suites pass 12/12),
  `npm run build:prod` 0, `npm run test:lib` 0 (15 esm, 14 cjs, 58 targets),
  `npm run test:circular` 0, `npm run check:theme-stack` 0, `npm run check:theme-drift` 0,
  `node scripts/build-theme-stack.mjs --check` ok.

## Round-3 finding closed

- **M1 (empty-state nested status regions)** fixed in `39e4b3f`: `DecafSkeleton` accepts
  `aria-hidden` (`"boolean | 'true' | 'false'"`) and forwards it to its `role="status"` wrapper
  (`DecafSkeleton.tsx:42,91,130`); empty-state passes `aria-hidden="true"` (`DecafEmptyState.tsx:193`)
  and the list passes it on each of its three skeletons (`DecafList.tsx:534,536,539`). Browser
  probe on `surfaces-empty-state--loading`:

  ```
  { cls: "dcf-spinner-container", aria-hidden: null,   hidden ancestor: false }
  { cls: "flex flex-col gap-2 w-full max-w-xs", aria-hidden: "true", hidden ancestor: true }
  ```

  Only the outer host status region is exposed, as in the Angular template. Regression tests added
  and stricter: `skeleton.spec` forwards `aria-hidden` and leaves it unset otherwise; `empty-state`
  and `list` specs filter exposed `[role="status"]` and assert exactly the host region;
  `surfaces-contract` asserts the hidden skeleton status. READMEs updated.

## Verified as correct (offcanvas)

- **Theme.** `offcanvasTheme` deep-equals the `74649d34` reference (parity spec now loads that
  revision); the panel drops `transition-transform`, open states carry
  `translate-x-0 transition-[translate,transform]`, closed states carry the translate plus
  `invisible transition-[translate,transform,visibility]`, matching the Angular class strings.
- **API and arithmetic.** `maxHeight` and `offsetTop` inputs/defaults match
  `offcanvas.component.ts:157,167`; `sizingApplies = !fullscreen`; empty strings count as unset;
  `maxHeight` alone caps at the value, `offsetTop` alone at `calc(100% - offsetTop)`, both at
  `min(maxHeight, calc(100% - offsetTop))`, applied to `margin-top` and `max-height` on the panel
  exactly like the Angular template bindings. Spec covers default, max only, offset only, both,
  empty strings, fullscreen and the closed `invisible` class.
- **Visual (side by side with Angular 6007 `Size limits`).** Panel rect 910,48 sized 290 x 560 on
  both; `margin-top: 48px`; `max-height: min(560px, 100% - 48px)`; `transition-property:
  translate, transform`; same white/dark surface and border classes. The compiled theme stack
  contains `transition-[translate,transform]` / `transition-[translate,transform,visibility]` and
  the rebuild check is clean.

## Verified as correct (modal)

- **Theme.** `modalTheme` and `modalConfirmTheme` deep-equal `74649d34`; new slots `centerBlank`,
  `panelBlank`, `panelBodyBlank`; `modalConfirmTheme.buttonsGrid` is now `mt-8` (was `mt-4`).
- **Blank mode.** `blank` input (default `false`) mapped line by line against
  `modal.component.html`: host `dcf-modal-blank`; `centerBlank` stage;
  `panelBlank` panel in place of `panel`; `lightBox && !blank` for `dcf-modal-panel-transparent`
  and the Ionic header background; borderless header; floating header classes `absolute top-2
  right-2 z-10 flex justify-between border-0! bg-transparent! p-0!` (the non-blank
  `-top-[21px]` variant unchanged); chip title classes and close chip extra classes for
  `lightBox || headerTransparent || blank`; `panelBodyBlank`; body `dcf-modal-body-center` and
  `flex-1`; `iconColor` becomes `light` when `blank`. Spec covers all of them plus the return to
  the normal panel when `blank` is `false`; story `Blank` added; README row added.
- **Visual (React light and dark; Angular opened from its story trigger).** Both render a
  full-viewport transparent panel (`rgba(0,0,0,0)`, radius 0, no shadow, no padding) with the
  content centred (body `display: flex`, `flex: 1 1 0%`), the floating transparent header at
  `top: 8px; right: 8px`, and a 36 x 36 close chip with 8 px radius and gray-200 background in
  light mode; the React dark capture shows the dark chip/backdrop. Angular's Blank story also
  paints its static preview card behind the opened modal and does not respond to a manual
  `dcf-palette-dark` on `<html>` in this probe, so dark parity rests on the shared tokens/theme;
  the opened modal geometry and header match.

## Notes

- `REPORT-phase2.md`'s RUN5 gate line records `3627/3627`; this review observed 3630 total
  (`3621 passed, 9 skipped`) before the build and the 9 packaging probes passing after
  `build:prod`. The difference is the build-order skip, not a test failure.
- The Angular Blank story sets `borders` differently from the React story (`dcf-modal-no-borders`
  present on the Angular host only); this is a story-args difference, and the component adds the
  class from `!borders` in both implementations (covered by the modal spec).

## Round 4 verdict

`APPROVED` — the round-3 finding is fixed with browser proof and stricter specs; offcanvas and
modal align with the current for-angular revision in theme, API, class mapping and rendered
geometry (light and dark), and all gates pass.

ROUND4: DONE

# Round 5

Date: 2026-12-31
Scope: commits `8cfd6ca..dcf6a65` on `DECAF-895_newForReact` (RUN6 in `REPORT-phase2.md`):
fieldset sheet + loading skeleton (`2922c32`), file-upload sheet + skeleton (`a1f9f9c`), loading
sheet + enter classes (`357a5e7`), progress `refreshing` (`96ade13`), badge `handlers`/`events`
(`bdc47e8`), crud-form `fieldOptions` (`35ea282`), `DecafAnimation` directive (`ad0b338`), button
sheet (`68a197d`), spinner sheet (`2c56104`), theme-stack rebuild (`b3c2e14`) and the report
(`dcf6a65`). Reference: `../for-angular` at `74649d34`. Read-only review; browser checks against
the React Storybook (port 6008, started and stopped for this review) and Angular 6007.

## Findings

### M1 (medium) Fieldset loading skeleton is collapsed to 30 x 30 px

`fieldset.css:15-18` ports Angular's `.dcf-loading-container ion-spinner { width: 30px; height: 30px }`
by translating `ion-spinner` into `> [role="status"]`. Angular's template now renders
`<ngx-decaf-skeleton class="w-full max-w-sm" [lines]="3" />` (`fieldset.component.html:248-260`),
so that rule is dead in Angular; in React the skeleton's own root carries `role="status"`
(`DecafSkeleton.tsx:127`), so the unlayered sheet rule wins over the layered Tailwind
`w-full max-w-sm` utilities and shrinks it. Browser proof (`crud-fieldset--default`, args
`{ operation: "read", refreshing: true }`): the skeleton root has class `flex flex-col gap-2
w-full max-w-sm`, computed `width: 30px; height: 30px; max-width: 384px`, bounding box 30 x 30,
three lines 30 x 4.67 px. Angular renders the full `max-w-sm` skeleton. Fix: drop the
`> [role="status"]` rule (or scope it so it never matches the skeleton), matching the current
Angular rendering; the status/a11y markup itself matches (single exposed `role="status"` wrapper,
`aria-hidden="true"` skeleton).

### M2 (medium) Loading leave animation never plays

`loading.css:76-84` defines `dcf-loading-backdrop-leave` and `dcf-loading-wrapper-leave`, and
`loading.component.html` binds them through `[animate.leave]` on backdrop and wrapper (Angular
holds removal until `animationend`, playing the 200 ms fade and scale-out). `DecafLoading.tsx`
binds only `dcf-loading-backdrop-enter` / `dcf-loading-wrapper-enter` (`:24-26`, `:327`, `:360`) and
returns `null` immediately when `isOpen` turns false; no `leave` token appears anywhere in the
component (`grep -n leave DecafLoading.tsx` is empty). Dismissal is therefore instant in React and
the leave keyframes are unreachable — the same defect class as the dialog M1 of Round 2. The RUN6
note ("matches Angular jsdom fallback") is not a browser parity argument: Angular plays the leave
animation in the browser. Fix: apply the leave classes on close and hold the overlay until
`animationend` (or the Web Animations fallback), as the dialog now does.

### M3 (medium) `DecafAnimation` `animationChild` targets the host instead of its children

Angular applies `animationChild` classes to the host element so its `> *` direct children animate
through `animation.scss:107-122` (`[class*="dcf-animation-child-"] > *`), e.g. the
`ScrimAndSurface` story: scrim `fade`, inner `section` `scale`. React `DecafAnimation` clones the
single child as the host itself and merges the host list with `animationChildClasses` into that
same element's `className` (`DecafAnimation.tsx:104-108`, `:220-231`). Browser proof
(`directives-animation--child`, preset `fade`, `animationChild="scale"`, sampled on leave and
enter): host class list carries `dcf-animation-fade dcf-animation-medium
dcf-animation-reverse dcf-animation-child-scale`; host plays only `dcf-fade`; descendants have no
animation (`childAnims: []`) because the stylesheet requires the child class on a parent of the
animated element. The story's `animationChild="scale"` therefore has no visible effect, and the
host+child composition (Angular `ScrimAndSurface`) cannot be expressed with the single-child
clone. Fix: apply the `dcf-animation-child-*` classes to a host that owns the animated children
(a wrapper host rendered by `DecafAnimation`, or applying child classes to the cloned element's
direct children), and add a scrim+surface story/spec matching Angular.

## Verified as correct

- **File-upload.** `file-upload.css` matches `file-upload.component.scss` rule for rule
  (`ion-label`, `.dcf-file-empty`, `.dcf-button-select`, `.dcf-file-error` including
  `fadeBottomSmallAnimation` — undefined in Angular too — `.dcf-error-message`, dark error color,
  `.dcf-drop-area`/`.dcf-large`); the read skeleton is `DecafSkeleton lines={2}` inside
  `emptyState`, matching `file-upload.component.html:262-271`; root carries
  `decaf-file-component` (`DecafFileUpload.tsx:1113`).
- **Fieldset sheet (rest).** Read item, open/empty add-button spacing, content clip, max-message,
  grid min-height, not-unique icon, fields-list transparent `list-md` background/scroll and the
  item-card hover/updating/not-unique/reorder-disabled states map one-to-one to the Angular SCSS.
- **Progress / badge contract inputs.** Angular's `refreshing` (`progress.component.ts:144`) and
  `handlers`/`events` (`badge.component.ts:90-93`) are declared but unused by their templates
  (verified by grep); React declares them as contract-only props with output-equality specs.
- **Crud-form `fieldOptions`.** Seeds the session store from the prop, publishes it in
  `node.session.globals.fieldOptionsRegistry`, and replaces the snapshot on change; spec covers
  seed, stable-reference no-op and replace. `replace` notifies once.
- **Button / spinner sheets.** `button.css` `.dcf-button { text-transform: capitalize }` matches
  `button.component.scss`; spinner `.dcf-spinner-svg { display: block }` and the three dot
  `:nth-of-type` delays match `spinner.component.scss` (React also sets the same delays inline).
- **Animation class mapping.** `config.ts` is byte-identical to Angular (JSDoc symbol name only);
  `resolveAnimationClasses` matches the directive's fallback, leave-speed and directional rules
  (`animation.spec` checks the resolved lists, leave hold, mid-enter reversal and child prop
  preservation); enter/leave class application and `animationend` hold work in the browser for the
  host preset.
- **Theme stack.** Rebuild only removes now-unused Tailwind utilities (`bg-white/80`,
  `backdrop-blur-xl`, `transition-[opacity,transform]`, dark `bg-gray-800/80`); the new sheets are
  appended to `src/assets/theme-stack.css` and `build-theme-stack --check`, `check:theme-stack`
  and `check:theme-drift` all pass.
- **Hygiene.** No loosened assertions (replaced assertions check the new class contract),
  no `ngx-decaf-*` CSS class, no screenshots or skills committed, public API only adds the
  directive exports.

## Gates

`npm run lint` 0; `npx tsc --noEmit -p tsconfig.json` 0; `tsconfig.demo.json` 0;
`npm run test:all` 340/340 suites, 3642/3642 tests; `npm run build:prod` 0; `npm run test:lib` 0
(15 esm, 14 cjs, 58 targets); `npm run test:circular` 0; `check:theme-stack` 0;
`check:theme-drift` 0; `node scripts/build-theme-stack.mjs --check` 0.

## Notes

- RUN6 ran no browser verification. This review's browser probes found M1 and M3 (and confirmed
  M2 from source plus the absence of any leave binding); once fixed, the RUN7 report should include
  light/dark evidence for fieldset loading, loading dismiss, and the animation scrim+surface.
- `DecafLoading` root keeps the Tailwind layout utilities duplicated by `loading.css` (`fixed
  inset-0 z-[40000] flex items-center justify-center outline-none`); harmless duplication.
- `DecafCrudForm` keeps the previous options if `fieldOptions` changes from an object to
  `undefined` (`if (!fieldOptions) return;`); Angular's model is typed as a record, so this is an
  edge only.

## Round 5 verdict

`CHANGES REQUESTED` — the sheet ports (file-upload, fieldset except M1, button, spinner), the
contract inputs (progress, badge), crud-form `fieldOptions`, the theme-stack rebuild and all gates
are sound, but three runtime/visual parity defects remain: the fieldset loading skeleton collapses
to 30 x 30 px (M1), loading never plays its leave animation (M2), and `DecafAnimation`'s
`animationChild` class lands on the host with no child animated (M3).

ROUND5: DONE

# Round 6

Date: 2026-12-31
Scope: commits `08b0ab7..6637dc9` on `DECAF-895_newForReact` (RUN7 in `REPORT-phase2.md`):
fieldset skeleton fix (`db664fb`), loading leave hold (`f93616d`), animation child fix
(`bddb04c`), loading backdrop utility (`e2b632a`), spinner line-height (`b193dc6`), alert root
layout (`fcc6403`), empty-state root layout (`f46fe70`), menu panel layout (`a6725ca`), icon
button line-height (`90fae60`), theme-stack rebuild (`5729b71`) and the report (`e861c7f`,
`6637dc9`). Reference: `../for-angular` at `74649d34`. Read-only review; browser checks against
React Storybook 6008 (started and stopped for this review) and Angular 6007 at 1000 x 800.

## Round 5 findings — verified fixed

- **M1 (fieldset loading skeleton).** The `> [role="status"]` 30px rule is gone from
  `fieldset.css`; `fieldset.spec.tsx` asserts its absence. Browser (`crud-fieldset--default`, args
  `{ operation: "read", refreshing: true }`): skeleton computes `384 x 58 px` (three lines, 384 px
  wide) in both light and dark; screenshots show the three full-width bars on the light and dark
  palette. Matches Angular's `ngx-decaf-skeleton [lines]="3"` in the `w-full max-w-sm` slot.
- **M2 (loading leave animation).** `DecafLoading.tsx` now binds `dcf-loading-backdrop-leave` /
  `dcf-loading-wrapper-leave` while leaving, holds the overlay until the wrapper's
  `animationend` with a 250 ms fallback, and removes immediately for `animated=false` or without
  the Web Animations API; two new spec cases cover the hold and fallback. Browser
  (`primitives-loading--backdrop-dismiss`, corner click): at 20 ms the dialog is present with both
  leave classes; at 350 ms it is gone. Angular's `animate.leave` and `didDismiss` timing match
  (`dismiss()` emits `willDismiss` then `didDismiss` synchronously in both, DOM removal deferred).
- **M3 (animationChild).** `DecafAnimation.tsx` wraps a leaf child in a host `div` when
  `animationChild` is set and keeps an element with element children as host; specs cover both
  DOM shapes. Browser (`directives-animation--child`, preset `fade`, `animationChild="scale"`):
  leave — host `dcf-animation-fade dcf-animation-medium dcf-animation-reverse
  dcf-animation-child-scale`, computed `dcf-fade` 0.15 s reverse, target computed
  `dcf-animation-scale` 0.15 s reverse, both running, target unmounted after leave; enter — both
  `0.25 s normal`. Matches the Angular `ScrimAndSurface` composition and shared `animation.scss`.

## Visual fixes — verified (browser + Angular 6007 where available)

- **Loading backdrop (`e2b632a`).** `bg-gray-900/40` is now a static `BACKDROP_BASE` constant and
  the utility is present in `src/assets/theme-stack.css`; browser backdrop computes
  `oklab(0.21 -0.003 ... / 0.4)` over the full 1000 x 800 viewport (was transparent), card
  216 x 72, radius 6 px, padding 24 px; light/dark screenshots show the dimmed page and dark card.
- **Alert (`fcc6403`).** Root computes `display: flex`, height 74 px, white surface, matching
  Angular 6007 (`display: flex`, 74 px); the light screenshot matches the Angular alert card
  side by side (width difference is story-frame padding).
- **Empty-state (`f46fe70`).** Root computes `display: flex; flex-direction: column`, 215 px
  high; Angular 6007's story is the stale build noted in Round 3 (no `.dcf-empty-state` marker),
  so parity is confirmed against the current Angular template (the card carries its theme flex
  layout; the removed `display: block` only belonged to the Angular host element).
- **Menu (`a6725ca`).** `.dcf-menu-panel` computes `display: flex; flex-direction: column;
  contain: layout style` in both React and Angular 6007.
- **Spinner (`b193dc6`).** Wrapper carries `dcf-spinner`, computes `line-height: 0px`, 24 x 24,
  `inline-flex`; Angular 6007 computes the same box and line-height.
- **Icon button (`90fae60`).** `button.dcf-icon-root` computes `line-height: 0px` after
  `font: inherit` (fix confirmed in `primitives-icon--states`; Angular 6007's states story does not
  render the icon host, and the current `icon.component.scss` host `line-height: 0` with
  `button { font: inherit }` yields the same 0 px inner button).
- **Button / fieldset read / file upload / loading cards.** Unchanged since Round 5; re-probed
  button (77 x 36, `capitalize`, `rgb(91, 46, 204)`, radius 8 px, 14 px/500 vs Angular
  78 x 36 identical tokens) and loading/fieldset visuals in light and dark.

## Gates

`npm run lint` 0; `npx tsc --noEmit -p tsconfig.json` 0; `tsconfig.demo.json` 0;
`npm run test:all` 340/340 suites, 3649/3649 tests; `npm run build:prod` 0; `npm run test:lib` 0
(15 esm, 14 cjs, 58 targets); `npm run test:circular` 0; `check:theme-stack` 0;
`check:theme-drift` 0; `node scripts/build-theme-stack.mjs --check` 0. Theme-stack rebuild adds
the restored backdrop utility and the new sheet rules; only expected source/test/theme/report
paths changed; the replaced animation test was split into stronger cases; no screenshots, skill
folders or `ngx-decaf-*` CSS classes committed.

## Notes

- The React story named `Scrim and surface` still renders the leaf-box `ToggleDemo` (host wrapper
  + scaled box) rather than Angular's scrim + inner `section`; the element-host path is covered by
  the new spec only. Cosmetic naming/story nit, no runtime impact.
- Angular 6007's empty-state and icon-states stories are older builds; those two rows rely on the
  current Angular template/SCSS plus the React browser metrics.
- `alert.css` keeps a per-component `prefers-reduced-motion` guard where Angular relies on the
  global `a11y.scss`; harmless and accessible.

## Round 6 verdict

`APPROVED` — all three Round 5 findings are fixed with browser proof (fieldset skeleton
384 x 58 px light/dark, loading leave classes at 20 ms and removal by 350 ms, host fade + child
scale on enter/leave), the equal-check layout fixes (alert, empty-state, menu, spinner, icon,
loading backdrop) compute the Angular values, the theme stack is rebuilt and every gate is green.

ROUND6: DONE

# Round 7

Date: 2026-12-31
Scope: commits `1d69a90..9d2a550` on `DECAF-895_newForReact` (RUN8 in `REPORT-phase2.md`):
fieldset sheet scoping (`cea77ee`), regex cleanup (`2729b98`), visible-when observable rules
(`d05391c`), theme-stack rebuild (`6d5c4bf`) and the report (`9d2a550`). Reference:
`../for-angular` at `74649d34`. Read-only review; browser checks against React Storybook 6008 and
React demo 8111 (both started and stopped for this review) and Angular 6007 / 8110 (reused
untouched).

## Findings

### H1 (high) Fieldset scoping breaks the read and loading branches

`cea77ee` prefixed every selector in `fieldset.css` with `.dcf-fieldset-component`
(`fieldset.css:7,18,24,28,47,55,59,63,66,73,80,85,89,93,97,101,105,109`), but that class exists
only on the edit-branch root (`DecafFieldset.tsx:1056-1089`, `resolvedTheme.component`). The read
branch returns a `DecafCard` (`DecafFieldset.tsx:1332-1372`) and the loading branch returns the
`dcf-loading-container dcf-fieldset-loading` div (`DecafFieldset.tsx:1315-1330`); neither carries
the marker, nor does any ancestor. In Angular the SCSS is component-scoped by the host attribute,
so its rules apply in every branch regardless of which root element renders.

Browser proof at 1000 x 800:
- **Read-only** (`crud-fieldset--read-only` vs `for-angular-fieldset--read-only`): React
  `.dcf-fieldset-read-item` computes `border: 0px solid`, `border-radius: 0px`, `padding: 0px`,
  `margin: 0px`; Angular computes `border: 1px solid oklch(0.872 0.01 258.338)`, radius `12px`,
  padding `12px`, margin `8px 0px 12px`. The screenshots show the React read items as bare text
  inside the outer card while Angular renders each item in its bordered rounded box. The label
  width rule and the `dcf-accordion` top margin are lost with the same cause.
- **Loading** (`crud-fieldset--default` args `{ operation: "read", refreshing: true }`): React
  container computes `display: block; height: 58px` and the 384 x 58 skeleton sits at x=16 (left
  aligned); the flex centering and `height: 50%` from `.dcf-fieldset-component .dcf-fieldset-loading`
  no longer match. Angular's `.dcf-loading-container` keeps `display: flex; height: 50%;
  justify-content: center; align-items: center` (its compiled selector is scoped by the host
  attribute, not by a branch-only class).

The new stylesheet assertion (`fieldset.spec.tsx:1187-1195`) enforces the prefix on every
selector, so it locks the regression in. Fix: scope each rule to a marker that exists in the
branch it targets — the edit-branch rules stay under `.dcf-fieldset-component`, the read-item
rules key on `.dcf-fieldset-read-item` (or add the marker class to the read root/card), and the
loading rule keys on `.dcf-fieldset-loading`; alternatively render the same
`.dcf-fieldset-component` root in all three branches. Note the Angular read branch does not
apply the `.dcf-fieldset-content` clip (`overflow-x` computes `visible`, `padding-inline: 0px`
on both apps), so adding the marker to the read card would newly apply a rule Angular does not;
verify each branch in the browser after the fix. Replace the "every selector starts with
`.dcf-fieldset-component`" assertion with per-branch coverage that fails if read items or the
loading container lose their computed styles.

## Verified as correct

- **Fieldset leak fix intent (`cea77ee`).** Multi-input dark (`form-elements-multi-input--dark-mode`
  vs `for-angular-form-elements-multi-input--dark-mode`) now computes `.dcf-max-message-container`
  `padding: 4px 0px 0px; margin: 0px` in both apps (the leaked fieldset padding/margin is gone).
  `2729b98` only drops the redundant regex escape and lint is clean.
- **Visible-when observable rules (`d05391c`).** `AccessRule` accepts the structural
  `ObservableLike<boolean>` (`subscribe(observer)` returning `{ unsubscribe() }`, a teardown
  function or `void`); `evaluateRule` classifies sync, Promise and observable results without
  adding rxjs; the effect subscribes, settles on `next`/`error`, and unsubscribes on input
  change/unmount; tests cover follow-on-next, error-hides and unmount teardown, and the README
  documents the residual route context (`route` stays `undefined`, no route `requires`/`:operation`
  fallback or `paramMap` re-evaluation). That residual is the documented React limitation; the
  observable support itself matches Angular's `isObservable` handling (only `=== true` allows,
  no view created while pending).
- **/dashboard light and dark (React 8111 vs Angular 8110, 1280 x 800, after all RUN8 commits).**
  Light: header rect `[240, 0, 1040, 64]` white with `1px solid oklch(0.928 0.006 264.531)`
  border; menu rect `[0, 0, 240, 800]` with the same token colors and right border; main
  `[240, 64, 1040, 736]` transparent; `Switch to dark mode` present on both. Dark (clicked the
  toggle): `dcf-palette-dark` on `<html>` in both; header `oklch(0.21 0.034 264.665)` white text
  with `1px solid oklch(0.278 0.033 256.848)` border; menu rect and border identical, white text;
  `--dcf-text-color: #ffffff`; toggle switches to `Switch to light mode`. Screenshots reviewed
  side by side: identical composition, spacing, cards, form row and radio group. Differences are
  the known demo menu catalogue, the duplicate `Dashboard` title text in React, and React's
  opaque body background (white in light and dark in dark; Angular's body is transparent with the
  surface from Ionic containers) — visually identical.
- **Table dark/truncate, header/shell dark, grid/overlay-panel/tooltip comparisons.** No code
  changed for these in RUN8; the report's recorded residuals (story-frame color inheritance,
  shared sheet parity) are consistent with the sources.

## Gates

`npm run lint` 0; `npx tsc --noEmit -p tsconfig.json` 0; `tsconfig.demo.json` 0;
`npm run test:all` 340/340 suites, 3651/3651 tests; `npm run build:prod` 0; `npm run test:lib` 0
(15 esm, 14 cjs, 58 targets); `npm run test:circular` 0; `check:theme-stack` 0;
`check:theme-drift` 0; `node scripts/build-theme-stack.mjs --check` 0. Only expected
source/test/theme/report paths changed; no screenshots or skill folders committed.

## Notes

- The RUN8 per-variant sweep compared selectors and computed styles across stories but did not
  re-open the read-only fieldset, so H1 slipped through. After the fix, include the
  `ReadOnly` fieldset and the loading branch (args `operation: read, refreshing: true`) in the
  browser verification, light and dark.
- The `/dashboard` residual in the report mentions only the dark body background; React's body
  is also opaque white in light mode. Cosmetic, no change needed.

## Round 7 verdict

`CHANGES REQUESTED` — visible-when observable support, the multi-input leak fix and the
`/dashboard` light/dark parity check all hold, and every gate is green, but `cea77ee`'s blanket
`.dcf-fieldset-component` prefix removes the styled read items and collapses the loading
container in the read/loading branches (H1). Scope the rules per branch (or mark all branches'
roots) and replace the stylesheet assertion with branch-level coverage.

ROUND7: DONE

# Round 8

Date: 2026-12-31
Scope: commits `7c8e356..6592bd4` on `DECAF-895_newForReact` (RUN9 in `REPORT-phase2.md`):
fieldset branch scoping fix (`e176038`), theme-stack rebuild (`efbe2e8`) and the report
(`6592bd4`). Reference: `../for-angular` at `74649d34`. Read-only review; browser checks against
React Storybook 6008 (started and stopped for this review) and Angular 6007 (reused untouched) at
1000 x 800, light and dark.

## Round 7 finding — verified fixed

- **H1 (fieldset read/loading branches).** `fieldset.css:12-36` now keys the loading rule on
  `.dcf-fieldset-loading` and the read-item rules on `.dcf-fieldset-read-item` (plus its `label`
  and `.dcf-accordion`), while the edit-branch rules stay under `.dcf-fieldset-component`
  (`:55-115`). The spec replaces the blanket prefix assertion with branch-level selector and
  declaration checks plus a read-branch `no .dcf-fieldset-component` assertion.
- **Read-only (light and dark; `crud-fieldset--read-only` vs `for-angular-fieldset--read-only`).**
  React computes `border: 1px solid oklch(0.872 0.01 258.338)`, radius `12px`, padding `12px`,
  margin `8px 0 12px`, item 942 px with a 916 px full-width label; Angular computes the same
  tokens (892/862 px; the width delta is the Angular story frame padding). Both keep
  `.dcf-fieldset-content` as `overflow-x: visible; padding-inline-start: 0px`, and neither read
  root carries `.dcf-fieldset-component`. Dark screenshots show the same bordered rounded read
  boxes and white text; the card itself is `transparent` in both (the darker story backdrop is
  the Angular story frame, not the card).
- **Loading (light and dark; `crud-fieldset--default` with args
  `{ operation: "read", refreshing: true }`).** React `.dcf-fieldset-loading` computes
  `display: flex; justify-content: center; align-items: center; height: 50%`; the 384 x 58
  three-line skeleton is centered at x=308 inside the 968 px box (187 px each side), light and
  dark. Angular 6007 does not bind `[refreshing]`, so parity rests on the same rule in
  `fieldset.component.scss` plus the React browser measurement.
- **Edit/create regression check (light and dark; `crud-fieldset--default` vs
  `for-angular-fieldset--default`).** Root class `dcf-fieldset-component create` in both;
  `.dcf-fieldset-content` computes `overflow-x: clip; padding-inline-start: 4px` in both;
  screenshots show the same row cards, action icons and add button.

## Gates

`npm run lint` 0; `npx tsc --noEmit -p tsconfig.json` 0; `tsconfig.demo.json` 0;
`npm run test:all` 340/340 suites, 3651/3651 tests; `npm run build:prod` 0; `npm run test:lib` 0
(15 esm, 14 cjs, 58 targets); `npm run test:circular` 0; `check:theme-stack` 0;
`check:theme-drift` 0; `node scripts/build-theme-stack.mjs --check` 0. Only the fieldset sheet,
its spec, the rebuilt theme stack and the report changed; no screenshots or skill folders
committed.

## Notes

- The multi-input leak fix from RUN8 is untouched by the per-branch scoping
  (`.dcf-max-message-container` stays under `.dcf-fieldset-component`).
- The `ReadOnly` and loading-branch browser checks from this round should be kept as the
  regression gate for the fieldset sheet whenever its selectors change.

## Round 8 verdict

`APPROVED` — the Round 7 H1 regression is resolved: the read-only items, the loading container
and the create/edit branch all compute the Angular values in light and dark, the spec now guards
each branch instead of the blanket prefix, the theme stack is rebuilt and every gate is green.

ROUND8: DONE
