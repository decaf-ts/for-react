# Review: demo menu parity with for-angular

Date: 2026-12-31
Scope: commit `8fb84bf` (`feat(demo): mirror the for-angular demo menu catalog and shell
translations`) and the report `workdocs/ai/specs/angular-parity/REPORT-menu.md` (`16cc6e3`).
Reference: `../for-angular/src/app/AppRoutes.ts`, `app.component.ts`, `app.config.ts`,
`src/assets/i18n/{en,pt}.json` and the library i18n defaults (`src/lib/i18n/data/{en,pt}.json`).
Read-only review; browser comparison of the running apps (Angular 8110, React 8111; both reused
and left running) at 1280 x 800 and 375 x 800, en and pt, light and dark, expanded and collapsed.

## Findings

### M1 (medium) Mobile-open menu brand sits 12 px lower in React

At 375 x 800 with the drawer open (light and dark), the React menu header brand renders 12 px
below the Angular one. Both panels are `288 x 800` at `[0, 0]`, both brand wrappers are
`[12, 8, 263, 47]`, and the first entry `Dashboard` is `[8, 76, 271, 32]` in both, but:
- menu icon logo: React `[14, 20, 24, 24]`, Angular `[14, 8, 24, 24]`;
- full logo wordmark: React `[14, 20, 84, 24]`, Angular `[14, 8, 84, 24]`.

Screenshots (`m-light-open-R/A`, `m-dark-open-R/A`) show the React `Decaf` brand block lower in
the drawer header, closer to the first entry. Root cause: the React `DecafLogo` root `div`
(`relative flex w-full items-center min-w-0`) is itself the flex item of
`.dcf-menu-header-brand` and stretches to the 47 px brand row; in Angular the logo root is inside
the `ngx-decaf-logo` block host (stretched to 47 px) and its inner `div` keeps its 24 px content
height, so the absolutely positioned icon (`top-1/2 -translate-y-1/2`) centres in 24 px at y=8.
Desktop does not show it because the brand row there is 24 px high (both compute `[14, 20, 24,
24]`). Fix: stop the React logo root from stretching as a flex item in the drawer header (for
example `self-start` / `h-fit` on the root, or a wrapper matching the Angular host) and re-check
the 375 px open drawer in light and dark.

### L1 (low) Duplicated utility token on the collapsed footer logout button

In collapsed mode the React logout button class list carries `w-(--dcf-control-height)` twice
(`... sm w-(--dcf-control-height) w-(--dcf-control-height)`); Angular carries it once. Rects
(`[6, 756, 36, 36]`), computed colors, padding, font and radius are identical; cosmetic cleanup
only.

### N1 (note) Documented route deviations

Fourteen entries use the existing for-react routes instead of the Angular paths: Scrum
(`/scrum` vs `/features/scrum`), Kanban (`/kanban` vs `/features/kanban`), Math (`/math` vs
`/features/math`), Storyboard tutorial (`/storyboard` vs `/features/storyboard`), Barcode
(`/barcode` vs `/features/barcode-model`), Gantt (`/gantt` vs `/features/gantt`), Calendar
(`/calendar` vs `/features/calendar`), Charts (`/charts` vs `/features/charts`), Code Editor
(`/code-editor` vs `/features/code-editor`), Cron selector (`/cron` vs
`/features/cron-selector`), Stepped form (`/steps-form` vs `/features/steps-form`), Dashboard
Builder (`/dashboard-builder` vs `/builders/dashboard`), Model Builder (`/model-builder` vs
`/builders/model`) and Fieldset (`/fieldset` vs `/demos/fieldset`). The report documents the
mapping and the rationale (existing pages keep working routes); clicking those entries navigates
and highlights the entry with the same active tokens as Angular (`aria-current="page"`, background
`oklab(0.21 ... / 0.09)`, color `oklch(0.21 0.034 264.665)`), and the 22 remaining entries use
the Angular paths verbatim. Accepted as a documented deviation, not blocking.

### N2 (note) Report details

- The mobile-open panel measures `288 x 800` in both apps (the report says `[0, 0, 375, 800]`);
  the header/footer/entry rects in the report match the browser.
- `menu.expand` is not in Angular's app catalog (`src/assets/i18n/pt.json`); Angular renders
  `Expandir barra lateral` from its library defaults (`src/lib/i18n/data/pt.json:15`). The new
  React value matches the rendered Angular label and the collapsed button aria correctly.
- React's opaque body background (`rgb(255,255,255)` light / `oklch(0.21 0.034 264.665)` dark)
  vs Angular's transparent body remains the known residual from the dashboard review; it does
  not alter the menu panel, header or footer output.

## Verified as matching

- **Entries, order and grouping.** 37 leaf entries in the same order and 5 group headings:
  Dashboard first, then Features (19), Builders (2), Demos (8), Layouts (2), Handlers (5); group
  icons `components`, `layers-union`, `color-swatch`, `layout`, `ease-in-out-control-points`;
  separators on Demos, Layouts and Handlers. Source matches
  `../for-angular/src/app/AppRoutes.ts:80-386`; `demo/App.tsx:83-253` and
  `buildDemoMenuRoutes` (`:255-291`); spec
  `tests/unit/demo-shell.spec.tsx:623` asserts the full tree, URLs and icons.
- **Labels en/pt.** All 80 Angular app `menu.*` keys resolve to the same values in React en and
  pt (`menu.features.ascii` = `ASCII art` / `Arte ASCII`; lib keys `collapse`/`fixed`/`expand`/
  `logout` aligned). Browser pt states (expanded light, expanded dark, collapsed light) diffed
  with zero differences: `Painel`, `Recursos`, `Construtores`, `Demonstrações`/Demos..., `Sair`,
  `Reduzir`/`Expandir barra lateral`, search `Buscar`, header aria `Alterar idioma` / `Mudar para
  modo escuro`.
- **Icons.** All 37 leaf icon classes/sprite ids, 5 group icons, header button icons (`menu-deep`,
  `sun`/`moon`, `language`), collapsed rail icons and footer `logout` icon are identical.
- **Header.** Search box `[727, 15, 404, 34]` placeholder `Search`/`Buscar`, theme and language
  buttons `[1156, 14, 36, 36]` and `[1204, 14, 36, 36]`, mobile header `[0, 0, 375, 64]` with
  menu `[15, 14, 36, 36]`, theme `[280, 14, 36, 36]` and language `[324, 14, 36, 36]`, search
  hidden at 375 px: identical in both apps.
- **Footer.** Expanded footer `[0, 756, 239, 36]` with icon + `Logout`/`Sair` text and aria;
  collapsed `[4, 756, 39, 36]`, icon-only button `[6, 756, 36, 36]` aria `Logout`; 375 open
  `[0, 756, 287, 36]`, button `[8, 756, 271, 36]`; same colors/padding/font/radius in light and
  dark (only L1 class token duplicate).
- **Options.** `ShellModel({ menu: new ShellMenu({ hoverable: false }) })` at `demo/App.tsx:41`
  matches `../for-angular/src/app/app.component.ts:18`; collapsed panel `48 x 800`, header
  `[48, 0, 1232, 64]`, reopen button `[6, 14, 36, 36]` aria `Expand sidebar`/`Expandir barra
  lateral` match Angular.
- **Collapsed and 375 px, light and dark.** All desktop expanded/collapsed states and the 375 px
  closed/open states diff cleanly except the M1 brand offset (mobile open, both themes) and the
  known body background residual; collapsed rail geometry, entries and footer match in both
  themes. `dcf-palette-dark` on both apps toggles the same tokens.

## Gates

`npm run lint` 0; `npx tsc --noEmit -p tsconfig.json` 0; `tsconfig.demo.json` 0;
`npm run test:all` 340/340 suites, 3652/3652 tests (matches the report). Only `demo/App.tsx`,
`public/i18n/{en,pt}.json`, `tests/unit/demo-shell.spec.tsx` and the report changed in
`8fb84bf`/`16cc6e3`; no screenshots committed.

## Verdict

`CHANGES REQUESTED` — the menu catalogue, order, grouping, en/pt labels, icons, header controls,
footer and collapsed/375 px/light/dark behaviour match Angular (apart from the documented route
reuse), but the mobile-open drawer brand is offset 12 px vertically in React (M1) at the 375 px
state called out in the parity requirement. L1 is a cleanup nit.

STATUS: DONE

# Round 2

Date: 2026-12-31
Scope: commits `7e6ffd9..d8790bc` (RUN2 in `REPORT-menu.md`): menu header logo host wrapper
(`b9f4d1a`), collapsed footer width token cleanup (`4d20814`) and the report (`d8790bc`).
Reference: `../for-angular` at `74649d34`. Read-only review; browser checks against the running
apps (Angular 8110, React 8111; both reused and left running) at 1280 x 800 and 375 x 800, light
and dark.

## Round 1 findings — verified fixed

- **M1 (mobile-open brand offset).** `DecafShell.tsx:253-267` now wraps `DecafLogo` in a
  `min-w-0` block `div`, mirroring Angular's `ngx-decaf-logo` block host; the spec asserts the
  host and the inner `relative flex w-full items-center min-w-0` root (`shell.spec.tsx:330-336`).
  Browser at 375 x 800 with the drawer open, light and dark: brand wrapper `[12, 8, 263, 47]`
  in both apps, React logo host `[14, 8, 96, 47]` holding the root `[14, 8, 96, 24]`, icon
  image `[14, 8, 24, 24]` and wordmark `[14, 8, 84, 24]` — identical to Angular (was React
  y=20). Screenshots `r2-m-light-open-{R,A}` / `r2-m-dark-open-{R,A}` now show the brand at the
  same height. Desktop expanded (`[14, 19.5, 84, 24]`) and collapsed (`[11.5, 19.5, 24, 24]`)
  are unchanged and still match Angular, as do the panel `288 x 800`, the `Dashboard` entry
  `[8, 76, 271, 32]`, header and footer in the mobile-open state.
- **L1 (duplicated width token).** `AppMenuFooter.tsx:94-98` removes the repeated
  `w-(--dcf-control-height)` from the collapsed block; the collapsed logout button now carries
  the width token once (`widthTokens: 1`), rect `[5.5, 756, 36, 36]`, aria `Logout`, empty text
  (icon only), same style tokens as Angular. The new spec asserts a single width token, the
  square height, centring and the aria. Expanded footer `[8, 756, 223, 36]` with `Logout` text
  and mobile-open footer `[8, 756, 271, 36]` unchanged and equal.
- **N2 (report details).** The report now records the drawer panel as `288 x 800` (ion-menu host
  `375 x 800`), explains `menu.expand` comes from Angular's library i18n defaults, and keeps the
  opaque body background as the known residual.

## Re-check

- Desktop expanded/collapsed and mobile closed states were re-probed in light and dark: the only
  structural differences are React's new wrapper `div` (the intended host counterpart) and
  React's opaque body background (known residual). Entries (37), group labels and footer rects
  remain equal.
- `npm run lint` 0; `npx tsc --noEmit -p tsconfig.json` 0; `tsconfig.demo.json` 0;
  `npm run test:all` 340/340 suites, 3653/3653 tests. Only `DecafShell.tsx`,
  `shell.spec.tsx`, `AppMenuFooter.tsx`, `demo-shell.spec.tsx` and the report changed; no
  screenshots committed.

## Round 2 verdict

`APPROVED` — both Round 1 findings are fixed with browser proof in the 375 px drawer (light and
dark) and the collapsed footer, desktop states remain aligned, regression assertions are in the
suite and every checked gate is green.

ROUND2: DONE
