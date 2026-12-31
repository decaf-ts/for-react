# Review: for-react dashboard parity fix

Date: 2026-12-31
Reviewer: independent review, read-only on sources
Commit: `26c923a` on `DECAF-895_newForReact`, against `workdocs/ai/specs/angular-parity/REPORT-dashboard.md`

## How verified

- for-angular reference reused on port 8110 (not touched); for-react Vite started on 8111 for this
  run (`npm run dev -- --host localhost --port 8111 --strictPort`) and stopped afterwards.
- Own Playwright/Chromium captures of `/dashboard` on both apps: 1440x900 and 375x812, light and
  dark, top of page, real wheel scroll to the bottom, after reload, and after client-side navigation
  (menu `Dashboard` -> CRUD form -> `Dashboard`). Pixel diff of the PNGs and DOM geometry dumps.
- Screenshots under `workdocs/ai/reports/dashboard-shots/` (ignored by git, not committed):
  `review-{angular,react}-{1440,375}-{light,dark}.png`, `review-{angular,react}-{width}-light-reload.png`,
  `review-{angular,react}-1440-light-clientnav.png`, `review-scrolled-{angular,react}-{1440,375}-{light,dark}.png`.
- Other pages probed: for-react `/crud`, `/fieldset`, `/steps-form`, `/list-model`; for-angular
  `/demos/noOperation` (the Angular demo has no `/crud`; routes differ, see D3).

## Verified as correct

- D1 (grid row title padding-left): for-react now computes `padding-left: 0px` on
  `.dcf-grid-title > *`; the Angular reference computes `0px` on `/dashboard` and on `/layouts/grid`
  (the `grid.component.scss` `:host ::ng-deep` rule does not reach the rendered title). Matches.
- D2 (375px submit buttons): Back 65x36 and Create 79x36 at 375px on both apps, same positions;
  the inner `<button>` is content-sized inside a full-width centered wrapper. Angular's
  `ngx-decaf-button` host is 295px wide with a natural-size inner button; React now renders the same
  geometry (single wrapper `div`, style diff only). The removed `375 button.box` exception and the
  cross-app computed-style spec are clean.
- Client-side navigation and reload: for-react `/dashboard` after reload and after navigating away
  and back through the menu is pixel-identical to the initial load (0 differing pixels), padding-left
  0 and buttons 79/65. No route-transition regression.
- Unscrolled viewport diff: content region (x >= 240 at 1440; whole page at 375) is 0 differing
  pixels in all four viewport/scheme combinations. The only 1440 difference is the sidebar
  (20550 light / 20623 dark pixels, bbox x <= 239), which is the deferred menu catalogue (D3).
- Other crud-form consumers at 375px keep Angular geometry: for-react `/fieldset` and `/crud` render
  Back 65x36 / Create 79x36, matching for-angular `/demos/noOperation` (65x36 / 79x36).
- Grid-title consumers: only `DecafLayout` (and `DecafSection`, `DecafCrudForm`, `DecafCrudWizard`
  through it) renders `.dcf-grid-title`; Angular `/layouts/grid` computes `0px`, matching the new
  React rule.
- Gates re-run by this review: `npm run lint` exit 0, `npx tsc --noEmit -p tsconfig.json` exit 0,
  `npx tsc --noEmit -p tsconfig.demo.json` exit 0, `npm run check:theme-stack` pass,
  `npm run check:theme-drift` pass, `node scripts/build-theme-stack.mjs --check` pass,
  `npx playwright test tests/playwright/parity-computed-styles.spec.ts` 8/8 pass.

## Findings

### H1 (high) Dashboard is not equal at scroll bottom: the bottom of the content is unreachable on for-react

`REPORT-dashboard.md` D4 says the routed content is equal with "0 differing pixels at 1440
light/dark and 375 light/dark", and D5 says the `ion-content` inner-scroll height difference has
"No visible effect". Both hold only for the unscrolled viewport. Scrolling to the bottom (real
`mouse.wheel` over the page, not just programmatic scrolling) shows the content shifted by 64px and
the last 34px of the dashboard content cut off below the viewport on for-react:

```
for-angular 1440: ion-content inner-scroll height 836, --offset-bottom 0px, max scrollTop 171,
                  last section child bottom 870 (viewport 900)
for-react   1440: ion-content inner-scroll height 900, --offset-bottom 64px, max scrollTop 107,
                  last section child bottom 934 (viewport 900)  -> 34px below the viewport
for-angular  375: inner-scroll height 748, --offset-bottom 0px, max scrollTop 866,
                  last section child bottom 782 (viewport 812)
for-react    375: inner-scroll height 812, --offset-bottom 64px, max scrollTop 802,
                  last section child bottom 846 (viewport 812)  -> 34px below the viewport
```

The `ion-content` host box is 836px (1440) / 748px (375) on both apps, but on for-react its shadow
`.inner-scroll` is sized `host + 64px` (`top: 0; bottom: -64px`) because the element carries
`--offset-bottom: 64px` (for-angular carries `0px`). The extra 64px hang below the viewport makes
Ionic stop 64px early, so the bottom border/padding of the last card never becomes visible. Scrolled
screenshots differ: content-region pixel diff 105715 (light) / 430509 (dark) at 1440, 33237 / 91822
at 375 (`review-scrolled-*` vs `review-*`).

Not introduced by `26c923a` (pre-existing shell/IonContent offset, which the report filed as D5),
but the report marks the dashboard equal and omits any after-scroll screenshot (only
`before-{angular,react}-1440-light-scrolled.png` exists). Either fix the offset (so `--offset-bottom`
is 0 / the inner scroller matches the host) and add after-scroll shots, or record it as a known
visible deviation with an owner ticket and correct D4/D5 in the report. Keeping "equal" and
"STATUS: DONE" with the bottom of the page unreachable does not pass parity.

### M1 (medium) Mobile `dcf-buttons-grid` rules now restyle `DecafModalConfirm` at <=576px

`src/lib/components/crud-form/crud-form.css:36-68` is a global sheet in React, and the same
`dcf-buttons-grid` class is used by the modal-confirm theme
(`src/lib/components/modal/theme.ts:155`) on the wrapper rendered at
`src/lib/components/modal/DecafModalConfirm.tsx:265`. Before this commit the media query forced
`.dcf-buttons-grid button { width: 100%; min-width: 100% !important }`; after it the button is
`width: auto` and the wrapper `div`s are full width flex-centered. At <=576px the confirm dialog's
Cancel/Confirm buttons change from full-width stacked to content-width centered.

On the Angular side `crud-form.component.scss` is component-scoped
(`../for-angular/src/lib/components/crud-form/crud-form.component.ts:64`; no encapsulation
override) and `modal-confirm` has no stylesheet of its own, so the Angular confirm grid never gets
this media query and stays in a right-aligned row. No demo page opens a modal-confirm (checked
`demo/`), so this was verified from the CSS/DOM only, not visually. Scope the mobile rules to the
crud-form component root (or restrict them so they do not hit the modal grid) and state that in the
report.

### L1 (low) Report files-changed list is incomplete

The commit also adds `workdocs/ai/specs/angular-parity/REPORT-dashboard.md`, moves
`workdocs/ai/artifacts/.history/TICKET-31-12-2026-01-mobile-submit-button-box-parity-with-for.md`
and changes `tests/playwright/parity-computed-styles.spec.ts`; the "Files changed" list mentions
the test file but not the added report. Cosmetic.

### N1 (note) D3 (menu catalogue) confirmed, deferred

for-angular's sidebar has Features, Builders, Demos, Layouts, Handlers (42 leaves) against
Features, Builders, Demos on for-react; the unscrolled 1440 diff is confined to the sidebar. The
report already marks this not fixed and deferred by `demo-parity`; not a defect of this commit.

## Verdict

`CHANGES REQUESTED` — D1 and D2 are correct and verified, but the report's D4/D5 parity claim does
not survive a scroll to the bottom (H1), and the global mobile rule changes `DecafModalConfirm`
(M1). Fix or explicitly document H1 with an owner ticket, scope the modal side effect, add the
after-scroll screenshots and correct the report.

STATUS: DONE
