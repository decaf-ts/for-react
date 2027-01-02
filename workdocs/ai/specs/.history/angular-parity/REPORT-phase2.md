# Report: Phase 2 / Phase 4 (for-react parity)

Date: 2026-12-31
Branch: `DECAF-895_newForReact`
Prompt: ai-memory `prompts/fr-uidec-parity-s1.md` (page_id `01a2cd3d-177a-70f8-aea8-35647c081628`, not truncated)

## Status

Execution stopped before any source edit. The working tree the prompt starts from is already red:
the pre-existing `@decaf-ts/ui-decorators` bump to `1.8.3-2` (uncommitted `package.json` /
`package-lock.json`) was installed against root dependency ranges and npm `overrides` that pin
older `@decaf-ts/*` packages, so the package fails at import time in both Jest and Vite.

## Evidence

- `node_modules/@decaf-ts/ui-decorators/package.json` is `1.8.3-2` and declares:
  - `@decaf-ts/core: ^1.1.3-1`
  - `@decaf-ts/db-decorators: ^1.0.3-0`
  - `@decaf-ts/decoration: ^1.0.1-0`
  - `@decaf-ts/decorator-validation: ^1.26.3-0`
  - `@decaf-ts/logging: ^1.0.1-0`
- Installed in this repository (`package.json` dependencies, `overrides` pins every one of them to
  `"$@decaf-ts/<name>"`, i.e. the root range):
  - `@decaf-ts/core` 1.1.0 (range `^1.0.0`)
  - `@decaf-ts/db-decorators` 1.0.0 (range `^1.0.0`)
  - `@decaf-ts/decoration` 1.0.0 (range `^1.0.0`)
  - `@decaf-ts/decorator-validation` 1.26.1 (range `^1.26.1`)
  - `@decaf-ts/logging` 1.0.0 (range `^1.0.0`)
  The caret ranges on `1.0.0` / `1.26.1` do not select the `1.0.1-0` / `1.26.3-*` prereleases, and
  the `overrides` mask `ui-decorators`' own dependency requirements. `npm ls` reports no invalid
  entries (the lockfile carries the same old resolutions).
- `../for-angular` resolved the same package against `core ^1.1.3-1`, `db-decorators ^1.0.3-0`,
  `decoration ^1.0.1-0`, `decorator-validation ^1.26.3-0`, `logging ^1.0.1-0`
  (`../for-angular/package.json:130-136`) and has those exact versions installed.

### Failure observed

- `npm run dev -- --host localhost --port 8111 --strictPort` -> Vite dependency optimization fails:
  `No matching export in "node_modules/@decaf-ts/decorator-validation/lib/esm/index.js" for import "BaseValidator"`
  (`node_modules/@decaf-ts/ui-decorators/lib/esm/ui/overrides.js:10`) and
  `No matching export in "node_modules/@decaf-ts/decoration/lib/esm/index.js" for import "DecoratorCategories"`
  (`node_modules/@decaf-ts/ui-decorators/lib/esm/overrides/ModelBuilderExtensions.js:12`).
- Jest: `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/theme-parity.spec.ts`
  -> suite fails to run:
  `TypeError: Cannot read properties of undefined (reading 'prototype')` at
  `node_modules/@decaf-ts/ui-decorators/lib/cjs/ui/ui/overrides.js:19`, reached through
  `src/lib/utils/helpers.ts:14` -> `src/lib/i18n/Loader.ts:11` -> `tests/setup.ts:12`.
- `npx tsc --noEmit -p tsconfig.json` exits 0 (types resolve; only runtime exports are missing).

## Why nothing was done

- Part A (H1) needs the for-react demo running to verify the `ion-content` scroll fix in the
  browser; the demo cannot start.
- Part B is the source of the breakage: adopting the package requires the runtime exports of the
  newer `@decaf-ts/*` packages, which are not installed.
- Part C requires `test:all` and the browser comparison; Jest cannot load `src/lib`.
- Fixing it needs a dependency range change and a new install. The prompt forbids further installs
  and the repository rules forbid upgrading dependencies by hand; `node_modules/` is read-only.

## What the owner must do to unblock

Align the root dependency ranges with `@decaf-ts/ui-decorators@1.8.3-2` as `for-angular` did
(`@decaf-ts/core: ^1.1.3-1`, `@decaf-ts/db-decorators: ^1.0.3-0`,
`@decaf-ts/decoration: ^1.0.1-0`, `@decaf-ts/decorator-validation: ^1.26.3-0`,
`@decaf-ts/logging: ^1.0.1-0`, and the matching `peerDependencies` if any), then run
`npm run do-install` so `node_modules` and `package-lock.json` resolve the prereleases. After that
`test:all` and `npm run dev` should load again, and the Phase 2/Phase 4 work can start. The
uncommitted `package.json` / `package-lock.json` changes were left untouched (not committed: they
would commit a red tree).

## Files changed

- `workdocs/ai/specs/angular-parity/REPORT-phase2.md` (this report)

## Gates

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run test:all` (probe: `theme-parity.spec.ts`) | FAIL — suite cannot load `@decaf-ts/ui-decorators` (see Evidence); pre-existing from the uncommitted dependency bump |
| `npm run dev` (needed for H1/Phase 2 browser checks) | FAIL — Vite/esbuild missing exports (see Evidence) |

STATUS: BLOCKED - pre-existing @decaf-ts/ui-decorators 1.8.3-2 install is incompatible with the pinned @decaf-ts root dependencies (decoration 1.0.0, decorator-validation 1.26.1, core 1.1.0, db-decorators 1.0.0, logging 1.0.0); Jest and the demo cannot load the package and a further install is forbidden

## RUN2 (after the orchestrator dependency install)

The blocker above was fixed by the orchestrator: `@decaf-ts/core` 1.1.3-1, `db-decorators` 1.0.3-0,
`decoration` 1.0.1-0, `decorator-validation` 1.26.3-1, `logging` 1.0.1-2, `ui-decorators` 1.8.3-2
(`package.json` / `package-lock.json` committed with part B; for-react declares no
`peerDependencies` for these packages).

### A. Dashboard review fixes

- **H1**: the React routed pages rendered `ion-content` without an `.ion-page` ancestor, so Ionic
  measured `--offset-bottom` against `ion-app` (900px) instead of the 836px content box and added
  64px. Wrapped routed pages in `IonPage` (`demo/components/PageShell.tsx`,
  `demo/pages/LoginPage.tsx`, `demo/pages/ModelPage.tsx`, `src/lib/components/page/DecafPage.tsx`),
  mirroring Angular's router-outlet `ion-page` host class. Measured in headless Chromium against
  the reused for-angular on 8110: `--offset-bottom` is now `0px` on both apps at 1440 and 375
  (1440: inner-scroll height 836, max scrollTop 171, last child bottom 606; 375: 748 / 866 / 781 —
  identical values on both apps). Real wheel scroll to the bottom produces byte-identical content
  screenshots (1440 and 375, light and dark); shots under `workdocs/ai/reports/dashboard-shots/`
  (`run2-scrolled-{angular,react}-{1440,375}-{light,dark}.png`, ignored by git).
- **M1**: scoped every selector in `src/lib/components/crud-form/crud-form.css` under
  `.dcf-crud-form-component` (the React root that mirrors Angular's component-scoped host), so
  the <=576px `dcf-buttons-grid` rules no longer reach `DecafModalConfirm`. Added a regression
  assertion in `tests/unit/components/crud-form.spec.tsx` that every rule is scoped; the theme
  stack was rebuilt (`src/assets/theme-stack.css`).
- **L1**: `REPORT-dashboard.md` files-changed list now includes the report itself.

### B. Phase 4 — consume `@decaf-ts/ui-decorators` (commit `cdf8352`)

- Deleted `src/lib/engine/uidecorators/constants.ts`; `index.ts` re-exports `RouteKeys`,
  `RouteActivationHandlerKeys`, `DEFAULT_INHERIT_KEYS` from the package.
- `decorators.ts` now delegates to the package decorators with the React `RgxGuard` types;
  `readers.ts` re-exports the package route readers and narrows the four guard slot readers;
  `interfaces.ts` extends the package `IUiPageConfig` with the React page inputs/route keys and
  keeps the React-narrowed `IUiGuardSlots`/`UiGuardFunction`/`UiGuardClass`; `types.ts` keeps
  `UiPageProps` and re-exports `UiGuardHandler`/`UiGuardInheritance`/`UiGuardMetadata`.
- `src/lib/engine/constants.ts` re-exports the package `ActionRoles` (removed the local copy).
- `callback-registry.ts` keeps the local `CallbackRegistry` class and wraps the package
  `resolveHandler` (non-function guard, rejects non-function members) and `resolveEvent` (keeps the
  destroyed-session check on async factories; sync events still return synchronously).
- Added `tests/unit/engine/contract/uidecorators-package-adoption-contract.spec.tsx` (7 cases:
  cross-surface metadata reads, constant reference identity, `ActionRoles`, guards and the
  destroyed-session check). Updated `src/lib/engine/uidecorators/README.md`. Public export names
  unchanged; existing route/decorator contract specs pass unmodified.
- `DECISION FLAGGED FOR REVIEW`: the local `IUiPageConfig` extends the package interface instead
  of redefining it, because React's route transformation types `title`, `component`, `loadChildren`,
  `redirectTo`, `isCrud` and `data` (the package declares them only through its index signature).
- `DECISION FLAGGED FOR REVIEW`: the logging bump from 1.0.0 to 1.0.1-2 changed `Logger.for()` from
  a memoized logger to a fresh child logger; two handler specs that spied on a specific child
  logger instance now spy on `MiniLogger.prototype.{info,error}` (behaviour unchanged).
- `DECISION FLAGGED FOR REVIEW`: `resolveEvent` wrapper awaits the pending factory promise before
  delegating to the package callback so a destroyed session still resolves to `undefined` without
  invoking the callback.

### C. Phase 2 — components (partial)

Ported / aligned in this run:

- **skeleton** (`6ce7b9f`): new `DecafSkeleton` + `theme.ts` (byte-identical to for-angular,
  parity asserted in the spec), story, README, spec (10 cases), i18n `component.skeleton.loading`
  (en/pt), `ngx-decaf-skeleton` registration, barrel export. Registration table count updated
  (69 entries: 16 field, 53 display) and the pinning specs updated.
- **folder-input** (`91b0995`, `03e8142`): loading rows now render `DecafSkeleton` (same shapes,
  widths and heights as for-angular); `skeletonIcon`/`skeletonBar` are deprecated optional theme
  slots (removed from the default map), fixing the pre-existing
  `form-elements-pickers-theme-parity` baseline failure; theme stack rebuilt.
- **tab** (`8ef5bb8`): added the missing `ariaLabel` input (`aria-label` on the tablist, translated;
  omitted renders none), README and spec updated.
- **image** (`3b47f67`): added the missing `loading` input (`lazy` default, `eager` supported),
  story/README/spec updated.

What is left in C (not started, in plan order):

- Missing components: `dialog` (component + layer stack + resize), `dialog-section`, `context-menu`
  (+ i18n `component.dialog.*`, `component.context_menu.*`).
- "differs" rows not yet done: icon C5 host colour (if still open), grid (`dcf-grid-title` rule),
  badge (`handlers`/`events`), crud-field C5 host rule, crud-form `fieldOptions` + C6,
  fieldset (scss + skeleton + `repository` input), file-upload (scss + skeleton), list (C6 +
  skeleton), empty-state (skeleton + 9 scss declarations), folder-input done; imenu (C4 pane),
  modal (`blank`/`panelBlank`/`panelBodyBlank` + footer `mt-8`), offcanvas (`maxHeight`/`offsetTop`
  + closed state), progress (`refreshing` input — verified Angular template does not render it;
  contract-only model input), loading (enter/leave animation classes).
- "equal" checks not run: card/container/layout/col/flex/section/add-properties/alert, button CSS,
  crud-wizard/renderer/dropdown, page, list-item, table/editable-table/filter/pagination/searchbar/
  toast, form elements, checkbox/select, radio/multi-select, field error, header/shell/logo/toggles/
  not-found, modal-confirm, spinner CSS.
- Directive `animation` missing; `tooltip`, `visible-when`, `overlay-panel`, grid directives not
  compared. Skipped per prompt: `virtual-for`, Dashboard/ModelBuilder location, `ascii*` entries,
  removals; Phase 3 is out.
- Browser comparison of the new `skeleton` story against the Angular story in light/dark was **not**
  done (no shared storybook session was started); the theme deep-equal and React unit spec are the
  proof recorded here. The dashboard/scroll checks were done in the browser (see A).

### Gates (final run)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 0 — 336/336 suites, 3574/3574 tests (after the last styles rebuild the affected specs: theme-stack, skeleton, folder-input, pickers theme parity → 36/36 pass) |
| `npm run build:prod` | exit 0 (the first attempt failed on the non-optional `skeletonIcon`/`skeletonBar` interface; fixed and re-run) |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs, 58 declared targets |
| `npm run test:circular` | exit 0 |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `npx playwright test tests/playwright/parity-computed-styles.spec.ts` | 8/8 pass |

No push, no release, no further install by this run; the only dev server started for verification
(8111) was stopped; for-angular on 8110 was reused untouched. Screenshots stayed untracked.

RUN2: DONE

## RUN3

### Review-phase2 fixes (M1, L1, L2) — commit `275b4b9`

- **M1**: `DecafImageGrid` now takes `loading?: "eager" | "lazy"` (default `lazy`) and forwards it
  to every rendered `<img>` (both the captionless `<img>` and the captioned `DecafImage`), matching
  `DcfImageGridComponent` (`../for-angular/.../image.component.ts:100`). Story, README and
  `tests/unit/components/image-grid.spec.tsx` extended.
- **L1**: `src/lib/components/skeleton/theme.ts` docs now name `DecafSkeleton` / the React
  `useTranslate` hook; exported types and class strings untouched (for-angular parity still passes).
- **L2**: skeleton spec "applies the dark palette class and className on the wrapper" now asserts
  the `dcf-palette-dark` branch (light off, dark on, `enableDarkMode={false}` keeps it off) and
  `className`.

### Phase 2 continued — dialog family (`6c6576e`, theme stack rebuild `1908b84`)

- **dialog** (`src/lib/components/dialog/`): ported `DecafDialog` with `theme.ts` (class strings
  byte-identical to for-angular), `dialog-layer-stack.ts`, `dialog-resize.ts`, story, README and
  `tests/unit/components/dialog.spec.tsx` (open/close, ARIA, slots, close button/Escape/mask,
  `closeDisabled`, `closeOnEscape`, fullscreen reset, size presets, resize handle visibility and
  keyboard resize, animation classes, backdrop blur, layer stack helpers, theme override).
  `component.dialog.*` i18n keys added (en/pt) and `ngx-decaf-dialog` registered.
- **dialog-section** (`src/lib/components/dialog-section/`): `DecafDialogSection` + theme, story,
  README, `tests/unit/components/dialog-section.spec.tsx`; `ngx-decaf-dialog-section` registered.
- Registration table updated (71 entries: 16 field, 55 display), theme-file count and rendering tag
  pins updated.
- Browser check: React Storybook started on 6008 for this run (stopped afterwards) and captured
  `Overlays/Dialog` (Default, Resizable, Fullscreen Toggle, Headless, Blank Body, Dark Mode) and
  `Overlays/Dialog Section` (Default, Dark Mode) in light and dark with no console errors; dialog
  surface geometry/colours/radius and overlay blur/`slide-bottom` animation classes match the
  for-angular theme values. The reused Angular Storybook on 6007 (pid 294666) has no dialog stories
  (its index predates them), so the cross-app comparison for dialog was by identical theme/markup
  and React Storybook, not a side-by-side Angular story capture.
- `DECISION FLAGGED FOR REVIEW`: in React the leaving overlay is held for 250ms only when
  `getAnimations` exists (jsdom closes at once, matching the Angular spec), and the overlay applies
  the `dcf-animation-child-*` classes directly rather than through a shared animation directive
  (the React animation directive is still a separate missing row).

### What is left in Phase 2 (RUN3 stop point)

Stopped at the component boundary before **context-menu** (not ported; `component.context_menu.*`
i18n keys also still missing). Remaining after it: all other "differs" rows (grid, badge, crud-field,
crud-form, fieldset, file-upload, list, empty-state, imenu, modal, offcanvas, progress, loading,
icon C5), the "equal" checks, directive `animation`, and tooltip/visible-when/overlay-panel/grid
directives; open questions 3-8 skipped; Phase 3 out.

### Gates (RUN3 final)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 0 — 338/338 suites, 3596/3596 tests |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs, 58 declared targets |
| `npm run test:circular` | exit 0 |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | ok |

No push, no install, no screenshots/skill folders committed; React Storybook 6008 was started and
stopped by this run; Angular servers 8110/6007 were reused untouched.

RUN3: DONE

## RUN4

### Round 2 review fixes (H1, M1, L1, L2) — commit `10ede6b`

Each fix has a regression test in `tests/unit/components/dialog.spec.tsx` that was run red before
the fix and green after:

- **H1** (high): `DecafDialog` now keeps `onClose` / `onOpenChange` in refs, so `handleClose` is
  stable and a parent re-render with inline callbacks no longer resets fullscreen or moves focus
  out of the footer. Test: "keeps open-dialog state and focus across a parent re-render with inline
  callbacks".
- **M1** (medium): the leaving overlay is now held mounted while the close transition plays
  (`holdLeave` in the render path when animations are supported), so the `dcf-animation-slow
  dcf-animation-reverse` classes and `pointer-events: none` actually reach the DOM before the leave
  timer removes it. Test: "holds the leaving overlay with the slow reverse animation classes until
  the leave ends" (stubs `getAnimations`, fake timers, checks classes/pointer events, then gone after
  250 ms).
- **L1** (low): the resize handle measures the dialog when it opens (and the `measure` callback is
  stable through `boundsRef`; zero-layout measurements are ignored so jsdom keydown tests keep the
  min-size bounds). Test: "measures the dialog when it opens so the resize handle announces the real
  size" (512x208 dialog in 1280x800 viewport -> `aria-valuenow="512"`, min `320`, max `1280`); the
  existing keyboard resize test now stubs layout and asserts 512 -> 528.
- **L2** (low): `DecafButton` forwards `data-testid` on both `<button>` and `<a>`;
  `DecafDialog` exposes `data-testid="dialog-fullscreen"` and `data-testid="dialog-close"`; the
  dialog README testid list is updated. Test: "exposes the Angular header button testids".
- **N1**: removed the dead `void el` effect that held the overlay ref.

**Correction of the RUN3 flagged decision**: RUN3 reported that the leaving overlay was held for
250 ms "only when `getAnimations` exists" as a deliberate choice. That was wrong in effect: the
close effect looked for the overlay *after* the closed render had already unmounted it, so the leave
animation never played in a real browser either. The fix above is the correct contract: while
animations are supported the overlay stays mounted through the leave with the reverse classes and
is removed when the timer ends; without `getAnimations` (jsdom, reduced-motion-less engines) it
closes at once, which keeps the Angular spec behaviour. The `dcf-animation-child-*` classes are
still applied directly by the dialog (the shared animation directive remains a separate row).

### Phase 2 continued

- **context-menu** (`2c6666c`): ported `DecafContextMenu` + `theme.ts` (class strings copied byte
  for byte), story, README and `tests/unit/components/context-menu.spec.tsx` (24 cases: right-click
  in/out, native opt-out, Shift+F10/ContextMenu, touch long press and cancellation, nested/disabled
  areas, rows changing while open, pointer/keyboard submenus, search combobox/listbox, shortcuts,
  projected row render prop, placement, transformed/zoomed ancestor markers and submenu boxes,
  beside-anchor mode, focus return, unmount timer cleanup, two menus, theme slots/override,
  registration). Added `component.context_menu.{label,search,empty}` en/pt from for-angular,
  `ngx-decaf-context-menu` registration, barrel exports and pin updates (72 entries: 16 field, 56
  display; 68 theme files). `DecafDropdown` gained an optional `role` prop (`menu` default,
  `dialog` for the searchable listbox).
- **Browser check (context-menu)**: React Storybook started on 6012 (own server, stopped after the
  check); `Overlays/Context menu` States, Search and Dark mode captured at 900x600 and compared
  with `For Angular/Context menu` States, Search and Dark mode on the reused 6007 Storybook: menu
  sizes, row rhythm, icons, badges, active row, danger row, search field and light/dark tokens
  match. The dark story decorator now toggles `dcf-palette-dark` on the document root (the palette
  tokens only resolve there), matching the other overlay stories. Angular servers 8110/6007 were
  reused untouched.
- **empty-state** (`9b4030d`, surfaces contract test `4096a6a`): refreshing now renders the same
  `role="status"` block with `aria-busy`, translated `sr-only` label and two-line `DecafSkeleton`
  (`w-full max-w-xs`) as for-angular; ported the 9 host/icon/button/spinner-container declarations
  into new `empty-state.css`; spec/story/README updated and the surfaces contract now expects the
  skeleton pulse instead of `ion-spinner`. Browser: React Loading/default/dark captured; Angular
  6007's empty-state stories appear to serve an older build (default shows only the icon, loading a
  tiny indicator), so the cross-app proof for this row is the source markup/CSS and theme parity.
- **list** (`8139ff0`): refreshing with no items now renders the for-angular status block
  (`role="status" aria-live="polite" aria-busy="true"`, translated `sr-only` loading text) with one
  `DecafSkeleton` row per `skeletonData` entry (circle avatar + two bars, the second
  `dcf-list-skeleton-meta` 20%); removed the Ionic skeleton/thumbnail/label markup; spec and README
  updated. Not separately visually captured in this run.
- Theme stack rebuilt and committed (`1f7e9b7`, plus the earlier context-menu rebuild inside
  `2c6666c`).

### What is left in Phase 2 (RUN4 stop point)

Stopped at the component boundary after `list`. Remaining "differs" rows: icon C5 review, grid
(`dcf-grid-title` / C6), badge (`handlers`/`events` — React engine writes them as props like
Angular), crud-field C5 host rule, crud-form (`fieldOptions` + C6), fieldset (scss + skeleton +
`repository`), file-upload (scss + skeleton), folder-input done, imenu (C4 pane), modal
(`blank`/`panelBlank`/`panelBodyBlank` + footer `mt-8`), offcanvas (`maxHeight`/`offsetTop` +
closed state), progress (`refreshing`, contract-only), loading (enter/leave animations), icon C5;
plus the "equal" checks, directive `animation`, and tooltip/visible-when/overlay-panel/grid
directives; open questions 3-8 skipped; Phase 3 out.

### Gates (RUN4 final)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 0 — 339/339 suites, 3624/3624 tests |
| `npm run build:prod` | exit 0 (regenerated CSS committed in `1f7e9b7`) |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs, 58 declared targets |
| `npm run test:circular` | exit 0 |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | exit 0 |

No push, no install, no screenshots/skill folders committed; React Storybook 6012 was started and
stopped by this run; Angular servers 8110/6007 reused untouched.

RUN4: DONE

## RUN5

### Round 3 findings fixed — commit `39e4b3f`

- **M1 (empty-state nested status regions)** fixed: `DecafSkeleton` now accepts and forwards
  `aria-hidden` to its `role="status"` wrapper (`DecafSkeleton.tsx`), the empty-state refreshing
  branch renders `<DecafSkeleton aria-hidden="true" …>` like the Angular template, and both the
  empty-state and list refreshing skeletons pass `aria-hidden="true"` so only the host status
  region is exposed (the list template already did this). Regression tests added red-before-green:
  `skeleton.spec.tsx` "forwards aria-hidden to the status wrapper"; `empty-state.spec.tsx` and
  `list.spec.tsx` now assert a single exposed `role="status"` after filtering out elements under
  `[aria-hidden="true"]`; `surfaces-contract.spec.tsx` asserts the hidden skeleton status.
  READMEs for skeleton, empty-state and list updated.
- **N1/N2 notes**: Angular Storybook 6007 still serves the older empty-state build; the list
  refreshing state still has no separate browser capture — proofs remain the Angular template/CSS
  line-by-line match and specs.

### Phase 2 continued — next "differs" rows

- **offcanvas** (`6996ed4`): added `maxHeight` and `offsetTop` inputs with the same `fullscreen`
  exclusion and `min(maxHeight, calc(100% - offsetTop))` / `calc(100% - offsetTop)` style
  arithmetic as for-angular; updated `panel`/`panelTransform` theme strings to the current
  for-angular closed-state `invisible` + `transition-[translate,transform,visibility]` and open
  `transition-[translate,transform]`; added the `Size limits` story, README rows and spec cases
  (default, max only, offset only, both, empty strings, fullscreen, closed visibility).
- **modal** (`326ac20`): added the `blank` input with the `centerBlank`, `panelBlank` and
  `panelBodyBlank` theme slots; blank host class, no-surface panel, floating top-right header,
  chip title, chip close extra classes, `panelBodyBlank`, body `dcf-modal-body-center flex-1`,
  light icon colour and transparent header style; aligned `modalConfirmTheme.buttonsGrid` footer
  to `mt-8` (was `mt-4`); added the `Blank` story, README entry and `modal.spec.tsx` test.
- `overlays-theme-parity.spec.ts` now compares modal and offcanvas against the current
  for-angular revision `74649d34` (toast still at the original pin), and the theme stack was
  rebuilt (`55aef39`, plus generated utilities in `6996ed4`).
- Browser check: React Storybook started on 6015 (own server, stopped afterwards); `Overlays/Modal`
  Blank (light/dark) shows the fullscreen image with transparent panel, floating close chip and
  dark backdrop; `Overlays/Offcanvas` Size limits (light/dark) matches Angular 6007 `For
  Angular/Offcanvas` Size limits geometry (top offset 3rem, capped height, scrolling body). The
  Angular 6007 modal Blank story renders closed behind its "Click to open" button, so modal Blank
  visual proof is React Storybook + theme/source parity. Angular servers 8110/6007 reused untouched.

### What is left in Phase 2 (RUN5 stop point)

Stopped at the component boundary after `offcanvas` and `modal`. Remaining "differs" rows: icon C5
review, grid (`dcf-grid-title` / C6), badge (`handlers`/`events` — React engine writes them as
props), crud-field C5 review, crud-form (`fieldOptions` + C6), fieldset (scss + skeleton +
`repository`), file-upload (scss + skeleton), imenu (C4 pane), progress (`refreshing`,
contract-only), loading (enter/leave animations); plus the "equal" checks, directive `animation`,
and tooltip/visible-when/overlay-panel/grid directives; open questions 3-8 skipped; Phase 3 out.

### Gates (RUN5 final)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 0 — 339/339 suites, 3627/3627 tests |
| `npm run build:prod` | exit 0 (generated CSS committed in `55aef39`) |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs, 58 declared targets |
| `npm run test:circular` | exit 0 |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | exit 0 |

No push, no install, no screenshots/skill folders committed; React Storybook 6015 was started and
stopped by this run; Angular servers 8110/6007 reused untouched.

RUN5: DONE

## RUN6

### Phase 2 continued — remaining "differs" rows

- **fieldset** (`2922c32`): read-branch loading now renders the Angular status block
  (`role="status" aria-busy="true"`, translated label) with a three-line `DecafSkeleton`
  (`aria-hidden="true"`), removing `IonSpinner`; ported `fieldset.component.scss` into new
  `fieldset.css` (loading container, read-item box, read label width, accordion margin,
  create/empty button spacing, content overflow/padding, list/item/card states, reorder and
  not-unique rules); README and spec updated with the single exposed status assertion.
- **file-upload** (`a1f9f9c`): read branch renders `DecafSkeleton` (`lines={2}`) instead of
  `IonSkeletonText`; ported `file-upload.component.scss` into new `file-upload.css` (label,
  empty state, select button margin, error fade and icon, drop-area sizes, dark palette rules);
  README and spec updated.
- **loading** (`357a5e7`): ported `loading.component.scss` into new `loading.css` (fixed host,
  `.dcf-loading-hidden`, translucent light/dark wrapper with `backdrop-filter`, enter/leave
  keyframes for backdrop and wrapper); replaced the Tailwind transition classes with the Angular
  enter animation classes (`dcf-loading-backdrop-enter`, `dcf-loading-wrapper-enter`), removed the
  wrapper Tailwind blur classes and updated README/spec. React still unmounts on close without a
  leave hold (matches the Angular jsdom fallback; the leave classes are in the sheet and the
  Angular binding contract is recorded in the README).
- **progress** (`96ade13`): added the contract-only `refreshing` model input (`refreshing?:
  boolean`) kept for for-angular parity; confirmed the reference template does not render it.
  README line and a spec proving it leaves the output unchanged.
- **badge** (`bdc47e8`): added the contract-only `handlers` and `events` registries written by
  the rendering engine; the reference template does not render or invoke them. README line and
  spec proving the output is unchanged.
- **crud-form** (`35ea282`): added the missing `fieldOptions` input (map keyed by field name,
  seeds/replaces the field-options store via a new `replace` method and keeps publishing the store
  in `node.session.globals.fieldOptionsRegistry`); README and spec added. C6 review of
  `crud-form.css` found the scoped adaptation of the mobile `ngx-decaf-button` host wrapper already
  present; no declaration drift left.
- **animation directive** (`ad0b338`, after C3 already present): ported `config.ts` verbatim
  (presets, sizes, speeds, directions, guards, `animationClasses`, `animationChildClasses`) and
  added `DecafAnimation` component cloning the single child as host, merging enter/leave classes
  and child preset classes, preserving child `className`/`onAnimationEnd`/ref, and holding the
  host with leave classes while `show` turns false until `animationend` (immediate removal when
  the Web Animations API is unavailable, matching the reference fallback). Added README, stories
  (Default, Presets, Sizes, Speeds, Directions, LeaveSpeed, Child, Fallback, DarkMode), 10-case
  spec and barrel exports.
- Verified rows that were already ported by earlier theme work (no code change needed): **icon
  C5** (`icon.css` has host/button/svg/rtl rules), **crud-field C5** (`crud-field.css` matches
  `.dcf-crud-field`), **imenu C4** (`imenu.css` and `shell.css` carry the adapted
  `ion-split-pane > ion-menu.dcf-imenu` pane geometry, including the collapsed rail and no-hover
  margin rules), **grid** (`layout.css` already has the `.dcf-grid > .dcf-grid-title > *` rule
  with the documented no-padding-left decision from the Angular computed check).

### "Equal" checks started — button and spinner sheets

- **button** (`68a197d`): ported the applicable `button.component.scss` rule into new
  `button.css` (`dcf-button { text-transform: capitalize }`); Angular host `display` and
  expand/wrapper `div` rules are carried by the theme `expand` slot and the React DOM has no
  wrapper `div`. README and spec updated.
- **spinner** (`2c56104`): ported `spinner.component.scss` into new `spinner.css`
  (`.dcf-spinner-svg` block and `.dcf-spinner-dot:nth-of-type(n)` 0/150/300 ms delays), added the
  `dcf-spinner-svg` class on the rendered svg, README and sheet assertions in the spec.
- **alert**: existing `alert.css` already ports the host `display: block` and enter/leave
  keyframes; no change needed.
- Other directives compared at source level: `grid` constants/helpers/interfaces, `overlay-panel`
  helpers, `tooltip` config/component and `visible-when` config/component are already present;
  `visible-when` currently accepts boolean/Promise rules (Angular also accepts Observables and
  supplies the route snapshot through DI — recorded as a residual React difference, not changed
  in this run).

### Browser checks and stop point

No browser comparison was run in Round 6 (no own Storybook server was started); the fieldset,
file-upload, loading, button, spinner and animation visuals were not visually verified in light
and dark this round. Stop point is the component/directive boundary after `DecafAnimation` and
the button/spinner sheets. Remaining "equal" rows not yet reviewed: card, container, layout, col,
flex, section, add-properties, crud-wizard, renderer, dropdown/item, page, list-item,
table/editable-table/filter/pagination/searchbar/toast, form elements, checkbox/select,
radio/multi-select, field error, header/shell/logo/toggles/not-found, modal-confirm; remaining
directive source comparisons (`grid`, `overlay-panel`, `tooltip`, `visible-when`) and open
questions 3-8 skipped; Phase 3 out.

### Gates (RUN6 final)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 0 — 340/340 suites, 3642/3642 tests |
| `npm run build:prod` | exit 0 (generated CSS committed in `b3c2e14`) |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs, 58 declared targets |
| `npm run test:circular` | exit 0 |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | exit 0 |

No push, no install, no screenshots/skill folders committed; no React Storybook was started in
this run; Angular servers 8110/6007 reused untouched.

RUN6: DONE

## RUN7

### Round 5 findings fixed (each with regression proof)

- **M1 — fieldset loading skeleton collapsed to 30 x 30** (`db664fb`): removed the dead
  `.dcf-fieldset-loading > [role="status"] { width: 30px; height: 30px }` rule from
  `fieldset.css` (Angular's current template renders `ngx-decaf-skeleton`, so the rule only
  matched the React skeleton root). Regression: `fieldset.spec.tsx` asserts the sheet has no
  such selector or 30px width. Browser after rebuild (`crud-fieldset--default` args
  `operation:read;refreshing:true`): skeleton computes `384 x 58` (`w-full max-w-sm`, three
  lines); screenshots light/dark captured (`r6-fieldset-loading-react-*.png`). Angular 6007's
  fieldset story template does not bind `[refreshing]`, so the Angular rendered proof remains its
  current template/SCSS line (`ngx-decaf-skeleton [lines]="3"` in a `w-full max-w-sm` slot).
- **M2 — loading leave animation never played** (`f93616d`): `DecafLoading` now switches backdrop
  and card to `dcf-loading-backdrop-leave` / `dcf-loading-wrapper-leave` on dismissal when
  `animated` is true and the Web Animations API is present, holds the overlay until the card's
  `animationend` with a 250 ms fallback, and keeps immediate removal for `animated=false` or
  environments without `getAnimations`. Regression: two new `loading.spec.tsx` cases
  (animationend hold, fallback timer + animated false). Browser (`primitives-loading--backdrop-dismiss`):
  click backdrop -> wrapper carries `dcf-loading-wrapper-leave`, backdrop carries
  `dcf-loading-backdrop-leave`, overlay present at 20 ms and gone at 350 ms.
- **M3 — `animationChild` had no animated child** (`bddb04c`): `DecafAnimation` now wraps a leaf
  child in a host `div` when `animationChild` is set so the child is the animated direct child,
  and keeps an element with element children as the host for scrim+surface usage; story `Child`
  is named `Scrim and surface`, README documents the host rule, and two new spec cases cover the
  leaf-wrapper and element-host DOM. Browser (`directives-animation--child`): leave mid-enter
  host classes `dcf-animation-fade dcf-animation-medium dcf-animation-reverse
  dcf-animation-child-scale` with `animation-name: dcf-fade` (`0.15s`, reverse) on the host and
  `dcf-animation-scale` (reverse) on the target child; enter plays both at `0.25s` normal; target
  unmounts after leave. Angular 6007 does not expose the animation story (storybook build lacks
  it); the two `animation.scss` sheets are byte-identical and the React computed animations match
  the shared CSS vocabulary.

### Visual verification of RUN6 components (browser, light and dark, vs Angular 6007)

- **Fieldset** (`crud-fieldset--read-only` vs `for-angular-fieldset--read-only`; dark via
  `globals=colorScheme:dark` because Angular's dark story hung in the probe): card border
  `oklch(0.928...)`, radius 8 px, padding 0; read-item border `oklch(0.872...)`, padding 12 px,
  margin `8px 0 12px`; dark card border `oklch(0.373...)` and white text matched both. Screenshots
  reviewed (`r6-fieldset-read-react-light.png`, `r6-fieldset-read-angular-light.png`,
  `r6-fieldset-react-dark.png`, `r6-fieldset-read-angular-dark.png`).
- **File upload** (`crud-file-upload--default` vs `for-angular-file-upload--default`, light and
  dark): drop area border `1px dashed`, radius 12 px, padding 28 px, light bg `oklch(0.985...)`,
  dark bg `oklch(0.21...)`, dark border `oklch(0.373...)`, button 113 x 36 and identical label/
  icon/typography; screenshots reviewed (`r6-fileupload-*.png`). Read skeleton computes
  `918 x 36` (two lines) matching the Angular template `ngx-decaf-skeleton [lines]="2"` (the
  Angular story does not bind `refreshing`).
- **Loading** (`primitives-loading--default` vs `for-angular-loading--default`, light and dark;
  translucent too): card 213 x 72 at (394, 314), radius 6 px, padding 24 px, white/dark card and
  text colors matched; translucent wrapper `rgba(255,255,255,0.8)` with
  `saturate(1.8) blur(20px)` matched both; backdrop now visible as
  `oklab(0.21 ... / 0.4)` after the fix below. Screenshots reviewed (`r6-loading-*.png`).
  **Found and fixed (`e2b632a`)**: the backdrop class `bg-gray-900/40` was inside an interpolated
  template literal and Tailwind never emitted it, leaving the React backdrop transparent; moved
  to a static `BACKDROP_BASE` constant and rebuilt the theme stack (utility now present).
- **Button** (`primitives-button--default/sizes/dark-mode` vs Angular): default button 78 x 36,
  bg `rgb(91, 46, 204)`, white text, radius 8 px, padding `0 16px`, 14 px/500,
  `text-transform: capitalize`, `inline-flex` identical; sizes small 57 x 28/12 px, default
  82 x 36/14 px, large 85 x 48/16 px identical; dark mode fill order differs between stories but
  matched color/fill styles. Screenshots reviewed (`r6-button-*.png`).
- **Spinner** (`primitives-spinner--default/variants/dark-mode` vs Angular): status wrapper
  24 x 24, primary color, svg `dcf-spinner-svg h-full w-full`, dots delays `0s/0.15s/0.3s`
  identical; dark color identical. **Found and fixed (`b193dc6`)**: React wrapper inherited
  `line-height: 24px` while Angular's host is 0; added the `dcf-spinner` root hook with
  `line-height: 0` (browser now computes 0 px both). Screenshots reviewed
  (`r6-spinner-react-light.png`, `r6-spinner-angular-light.png`).
- **Animation** (`directives-animation--child`): browser computed-style probe for host/child
  enter/leave (above); Angular 6007 has no animation story to screenshot; shared sheet parity
  checked against `../for-angular/src/assets/theme/utils/animation.scss`.

### "Equal" checks — browser pass and fixes

Auto browser comparison ran over 24 equal-row story pairs at 1000 x 800 (`card, alert, table,
toast, pagination, searchbar, filter, header, shell, input-field, checkbox, date-picker, radio,
multi-select, select, field-error, page, crud-wizard, renderer, dropdown, list-item, logo,
empty-state, badge`), matching computed styles of shared class tokens and inspecting screenshots
on divergent findings. Story-frame wrappers and deliberate story-arg differences (React date
picker default has a value/clear strip while Angular's default is empty; select default values;
toast/wizard button wrapper hosts; table story frame) accounted for most token diffs; pagination,
page and badge reported zero diffs. Real React-side overrides found and fixed:

- **alert** (`fcc6403`): `alert.css` ported Angular's host `display: block` onto `.dcf-alert`,
  which is the React root also carrying `dcf-alert flex ...`; it overrode flex and made the default
  alert 134 px tall instead of Angular's 74 px. Removed the rule; browser now computes `flex`,
  74 px high, matching Angular. Regression assertion added to `alert.spec.tsx`.
- **empty-state** (`f46fe70`): `empty-state.css` ported host `display: block` onto
  `.dcf-empty-state`, which is applied to the React Card root (`dcf-card ... flex flex-col`),
  overriding flex-column. Removed `display: block` (kept `text-align: center`); browser now
  computes `flex`/`column`. Angular 6007's empty-state story is the older build noted in Round 3
  (icon-only card), so parity rests on current Angular template/theme plus the React browser
  layout. Regression assertion added to `empty-state.spec.tsx`.
- **menu/shell** (`a6725ca`): `menu.css` had `.dcf-menu-panel { display: block }` (Angular's sheet
  only sets `contain: layout style` on that class), overriding the panel's theme `flex flex-col`;
  removed `display: block`; browser shell now computes `.dcf-menu-panel` as `flex` like Angular.
  Regression assertion added to `menu.spec.tsx`.
- **icon** (`90fae60`): `button.dcf-icon-root { font: inherit }` reset `line-height: 0` back to
  the parent's 24 px on React icon buttons (Angular's inner button inherits 0 from the host);
  added `line-height: 0` after the shorthand; browser now computes 0 px. Regression assertion
  added to `icon.spec.tsx`.
- Theme stack rebuilt and committed (`5729b71`).

No source change was needed for the remaining equal rows inspected this run; their divergence
outputs were story-frame wrappers or story-args differences. Equal rows not exhaustively fixed
this round (still open): the full per-variant visual sweep for form elements (date-picker with
matching value/clear args, multi-select/select states), table dark/truncate, shell/header dark,
and the directive source comparisons (`grid`, `overlay-panel`, `tooltip`, `visible-when`, where
visible-when remains boolean/Promise only vs Angular Observable/route DI).

### Gates (RUN7 final)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 0 — 340/340 suites, 3649/3649 tests |
| `npm run build:prod` | exit 0 (generated CSS committed in `5729b71`) |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs, 58 declared targets |
| `npm run test:circular` | exit 0 |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | exit 0 |

No push, no install, no screenshots/skill folders committed; own React Storybook 6015 was
started and stopped by this run; Angular servers 8110/6007 reused untouched.

RUN7: DONE

## RUN8

### Per-variant visual sweep of form elements

Compared React and Angular Storybook stories with matching variant args through a Playwright
computed-style probe at 1280 x 800, light and dark, scoped to the story root: `date-picker`,
`select`, `multi-select`, `multi-input`, `input-field`, `checkbox`, `radio`, `range`, `pin`,
`password-field`, `text-area`, `label`, `time-picker`, `file-input`. Angular stories that timed
out or are absent on 6007 (select/readonly, multi-select/readonly, multi-input/readonly,
input-field/readonly, text-area/sizes, text-area/readonly, time-picker/readonly) could not be
swept and stay recorded as not covered by Angular 6007.

- **Fixed (`cea77ee`)**: `fieldset.css` ported Angular's component-scoped rules (for example
  `.dcf-max-message-container`) unscoped, so they leaked into `MultiInput` and other components
  and added padding/margin to their own `.dcf-max-message-container` in dark mode. Every
  selector in `fieldset.css` is now prefixed with `.dcf-fieldset-component`; the style test
  asserts every selector in the sheet starts with that root and survives the lint fix
  (`2729b98`, dropped a useless regex escape flagged by ESLint). Theme stack rebuilt (`6d5c4bf`).
- Story-arg/state differences recorded, not component defects: React `date-picker` default story
  prefills a value and renders the clear strip while the Angular default story is empty (same
  args render the same field; subpixel flatpickr layout differences remain); `password-field`
  enabled toggle icon computes black in both (button `color: inherit` overrides the text class
  in both implementations); select/multi-select default values differ by story data.
- Other swept variants (checkbox, radio, range, pin, label, file-input, input-field, multi-input
  light, text-area light, time-picker) matched Angular computed layout and token styles.

### Table dark / truncate

- **Truncate**: `lists-table--truncated-content` vs `for-angular-table--truncated-content`: both
  truncate the cell text with ellipsis through `DecafTooltip` (`truncate: true`,
  `announce: false`); only the story row data differs.
- **Table dark**: `th/td` computed `rgb(255, 255, 255)` on React vs
  `oklch(0.967 0.003 264.542)` on Angular; root cause is inherited text color from the Angular
  story frame/preview, not the table component. Table sheet/theme (`dcf-table`,
  `dcf-table-container`, borders `1px solid oklch(0.373 ...)`) is identical and cells inherit
  the color the same way in both. No component change; recorded as story-frame inheritance.

### Shell and header dark

- **Header** (`structure-header--dark-mode` vs `for-angular-header--dark-mode`): background
  `oklch(0.21 0.034 264.665)`, border `1px solid oklch(0.278 0.033 256.848)`, color white,
  height 64 px identical; width difference is the Angular story frame.
- **Shell** (`structure-shell--default` with `globals=colorScheme:dark` vs Angular shell dark):
  `.dcf-menu-panel` rect `[0, 0, 48, 800]`, right border `1px solid oklch(0.278 0.033 256.848)`,
  header rect `[48, 0, 1232, 64]` with `oklch(0.21 0.034 264.665)` background, shell color white
  identical. Screenshots reviewed (`r8-header-*-dark.png`, `r8-shell-*-dark.png`).

### Directive source comparisons

- **grid**: `src/lib/hooks/useRgxGrid.ts` matches Angular `grid.directive.ts` (skip selectors,
  `dcf-grid` class, childList/subtree false MutationObserver, host+children ResizeObserver,
  rAF batch, `getRows`, `dcf-grid-margin`/`dcf-first-column`, RTL, cleanup); constants,
  helpers and interfaces are ported; unit coverage in `tests/unit/hooks/use-rgx-grid.spec.tsx`
  and `tests/unit/components/grid.spec.tsx`. No change.
- **overlay-panel**: `useRgxOverlayPanel.ts` wraps the same `openOverlayPanel` and helpers are
  logic-identical (formatting/docs only); Angular's `afterRenderEffect` write plus destroy
  cleanup maps to the React effect cleanup on open/anchor/panel change and unmount. No change.
- **tooltip**: `DecafTooltip.tsx` ports options, limit, trail, position, color, announce,
  truncation, naming, overlay/top-layer and Escape/pointer/keyboard rules; theme config and
  README contract align with Angular; covered by `tests/unit/components/tooltip.spec.tsx`. No
  change.
- **visible-when**: **fixed (`d05391c`)** — React now accepts `ObservableLike<boolean>` access
  rules (in addition to sync and Promise), subscribes in the effect, settles on `next`/`error`
  and unsubscribes on cleanup/input change, with tests for observable resolution, error and
  teardown; README documents it. **Stays different**: `route` in the rule context remains
  `undefined`; there is no automatic route `requires`/`:operation` fallback or `paramMap`
  re-evaluation, because the React package has no React Router provider integration for this
  directive (and no rxjs dependency, hence the structural `ObservableLike` type).

### /dashboard re-check, light and dark

Both apps at 1280 x 800 after all RUN8 changes (React 8111 vs Angular 8110):

- **Light**: header rect `[240, 0, 1040, 64]` white with `1px solid oklch(0.928 ...)` border;
  menu rect `[0, 0, 240, 800]` with same token colors; main content rect `[240, 0, 1040, 800]`
  transparent; `has-dark-mode` present; `Switch to dark mode` button present. Menu catalogue text
  differs (known demo story catalogue difference); computed styles match.
- **Dark**: toggled through `Switch to dark mode`; `dcf-palette-dark` present in both; header
  `oklch(0.21 0.034 264.665)` white text with `1px solid oklch(0.278 0.033 256.848)` border;
  menu rect `[0, 0, 240, 800]`, white text, right border `1px solid oklch(0.278 0.033 256.848)`;
  body text white, `--dcf-text-color: #ffffff`. Visual screenshots (`r8-dashboard-*-light.png`,
  `r8-dashboard-*-dark.png`) match. Residual: React adds an opaque dark `body` background
  (`oklch(0.21 ...)`) where Angular's body stays transparent and the dark surface comes from
  Ionic containers; visually identical, no change.

### Commits

- `cea77ee` fix(fieldset): scope sheet rules to the fieldset root
- `2729b98` fix(fieldset): drop useless escape in scoping test regex
- `d05391c` feat(visible-when): support observable-like access rules
- `6d5c4bf` chore(styles): rebuild the theme stack after the fieldset scoping

### Gates (RUN8 final)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 0 — 340/340 suites, 3651/3651 tests |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs, 58 declared targets |
| `npm run test:circular` | exit 0 |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | exit 0 |

No push, no install, no screenshots/skill folders committed; own React demo 8111 and Storybook
6015 were started and stopped by this run; Angular servers 8110/6007 reused untouched.

RUN8: DONE

## RUN9

Round 7 review finding H1 fixed.

### H1 — fieldset read and loading branches restored

- `fieldset.css` no longer forces every selector under `.dcf-fieldset-component`. The loading
  rule now keys on `.dcf-fieldset-loading` and the read-item rules on `.dcf-fieldset-read-item`
  (with `label` and `.dcf-accordion`), so both branches keep the Angular rules while the edit
  rules (`.dcf-max-message-container`, `.dcf-fieldset-content` clip, fields list, etc.) stay
  scoped under `.dcf-fieldset-component`. The read card still has no marker, so the edit-only
  `.dcf-fieldset-content` clip does not apply there, matching Angular.
- `fieldset.spec.tsx` replaced the blanket "every selector starts with `.dcf-fieldset-component`"
  assertion with branch-level coverage: allowed selector roots, no `.dcf-fieldset-component`
  prefixed read/loading rules, no unscoped `.dcf-max-message-container`, exact declaration checks
  for the loading flex/height rule and the read-item border/radius/padding/margin/label/accordion
  rules, edit content clip rule present, and the rendered read branch root has no
  `.dcf-fieldset-component` marker.
- Browser at 1000 x 800, React Storybook 6015 vs Angular 6007 (reused untouched):
  - **Read-only light and dark** (`crud-fieldset--read-only` vs `for-angular-fieldset--read-only`):
    React `.dcf-fieldset-read-item` computes `1px solid oklch(0.872 0.01 258.338)` border,
    `12px` radius, `12px` padding, `8px` top / `12px` bottom margin, matching Angular; the label is
    full width (`916px` inside the `942px` box vs Angular `862px` in `892px`); `.dcf-fieldset-content`
    computes `overflow-x: visible; padding-inline-start: 0px` in both. Screenshots
    (`r9-read-react-{light,dark}.png`, `r9-read-angular-{light,dark}.png`) show the same bordered
    rounded read boxes (the Angular frame header is Storybook frame only).
  - **Loading light and dark** (`crud-fieldset--default` with args
    `operation: read; refreshing: true`): React `.dcf-fieldset-loading` computes `display: flex;
    height: 50%; justify-content: center; align-items: center`, with the 384 x 58 three-line
    skeleton centered (`x=308` in the 968 px box), matching Angular's `.dcf-loading-container`
    SCSS. Angular 6007's fieldset template does not bind `[refreshing]`, so its story cannot
    enter the loading branch; comparison rests on the Angular SCSS rule plus the React browser.
  - **Edit branch regression check** (`crud-fieldset--default`, light and dark): React root still
    carries `dcf-fieldset-component create` and `.dcf-fieldset-content` computes
    `overflow-x: clip; padding-inline-start: 4px`, matching Angular.

### Commits

- `e176038` fix(fieldset): scope read and loading sheet rules per branch
- `efbe2e8` chore(styles): rebuild the theme stack after the fieldset branch scoping

### Gates (RUN9 final)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | exit 0 — 340/340 suites, 3651/3651 tests |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 15 esm, 14 cjs, 58 declared targets |
| `npm run test:circular` | exit 0 |
| `npm run check:theme-stack` | exit 0 |
| `npm run check:theme-drift` | exit 0 |
| `node scripts/build-theme-stack.mjs --check` | exit 0 |

No push, no install, no screenshots/skill folders committed; own React Storybook 6015 was started
and stopped by this run; Angular servers 8110/6007 reused untouched.

RUN9: DONE
