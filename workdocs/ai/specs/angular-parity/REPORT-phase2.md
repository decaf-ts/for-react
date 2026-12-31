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

### Phase 2 continued — dialog family (`6c6576e`, `03e8142`-style stack rebuild `1908b84`)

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
