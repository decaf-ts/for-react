# Demo parity — piece 1 (foundation + shell chrome)

Repository: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`
Branch: `DECAF-895_newForReact`
Base commit: `dddbcf4`
Reference: `../for-angular` HEAD `824a8021` (read-only; `8f89cebb` baseline notes still apply)
Scope executed: `demo/**`, `index.html`, `public/assets/**`, `src/assets/theme/**` (theme sync +
compiled Ionic overrides), `src/lib/components/fieldset/**` (crash fix), `src/lib/components/imenu/**`
and `src/lib/components/structure/shell/**` (React menu geometry), `tests/**` for the fix and the
updated demo-shell expectations, `workdocs/ai/specs/features/demo-parity/**`.

## Before / after screenshots (untracked PNG evidence, not committed)

Before (baseline evidence already in this folder):
`head-dashboard-1440.png`, `head-dashboard-1280.png`, `head-dashboard-375.png`,
`head-mobile-menu-open-375.png`, `head-steps-form-1440.png`.

After (produced on Vite dev server `http://127.0.0.1:5174`, localStorage cleared before each capture):
`piece1-dashboard-{1440,1280,375}.png`, `piece1-crud-{1440,1280,375}.png`,
`piece1-cron-{1440,1280,375}.png`, `piece1-steps-form-{1440,1280,375}.png`,
`piece1-mobile-menu-open-375.png`.

## What changed

### 1. Demo global CSS stack aligned with for-angular

- `demo/main.tsx`: imports follow the reference order — `./tailwind.css` first, then
  `../src/assets/theme/overrides/ionic.css`, then `./theme.css`, then `./styles.css`. The Ionic React
  global stylesheets (`@ionic/react/css/{core,normalize,typography}.css`) were removed: the
  Tailwind-first reference does not load them, and their unlayered rules were winning over Tailwind
  utilities (cascade-layer cause in `discrepancies.md` A1).
- `demo/theme.css` (new): ported the relevant reference global rules:
  - `main.no-core.scss`: default font on `html, body, *`, scrollbar tokens and scrollbar rules
    (including `ion-content::part(scroll)`), `.dcf-button-toggle`, light/dark view-transition rules.
  - `global.scss`: `[role="button"]`, Ionic checkbox/radio/textarea rules, `ion-app`,
    `ion-router-outlet ion-content`, `ion-button`, `main` `.dcf-page-title-container`,
    `.dcf-form-container`, `.dcf-filters-container`, `.dcf-grid-actions`, `.dcf-list-container`,
    `.dcf-page-title` / `.dcf-page-subtitle` / `.dcf-page-content` and the list empty-state card
    rule.
  - `app.scss`: storyboard overlay/focus/card rules.
- `demo/styles.css`: imports the library component stylesheets (`layout/*.css`, `container.css`,
  `page.css`, `shell.css`, `header.css`, `imenu.css`, `menu.css`, list/modal/filter/table/modal/etc.
  and form-element sheets), mapping the demo-only `--app-*` palette variables onto the `--dcf-*`
  tokens so legacy page rules follow the reference palette. Removed the old
  `.dcf-shell-content ion-router-outlet` scroll workaround and the body font/background conflict.
- `src/assets/theme/variables.scss` synced byte-identical with the reference (adds the three
  menu/row tokens) and `src/assets/theme/overrides/ionic.css` recompiled with Sass; theme drift
  now reports `ok` for all four pairs.

### 2. Shell config + logo parity

- `demo/App.tsx`: `new ShellModel({ menu: new ShellMenu({ hoverable: false }) })` — the custom
  `ShellLogo` title/subtitle that clipped the narrow menu header is gone.
- `index.html`: reference metadata (`color-scheme`, `viewport-fit=cover`, no telephone detection,
  tap highlight, mobile web app capable, apple status bar) and favicon links
  `assets/icon/favicon.{svg,png}`.
- `public/assets/icon/favicon.{svg,png}` and `public/assets/images/decaf-logo-icon.svg` copied from
  the reference assets (the collapsed rail icon was missing).
- React menu geometry (`src/lib/components/imenu/imenu.css`, `shell.css`): added the reference
  Ionic menu layout rules under the React DOM selector `ion-split-pane > ion-menu.dcf-imenu`:
  desktop width 240px, collapsed rail 48px, pinned/no-hover relative flow, inline/below header
  layout, collapse label hidden on inline desktop, rail label/chevron hiding, pin/no-hover icon
  rotation, mobile drawer `--width: 288px` with full-width aside, and the no-hover shell margin.
  Removed the erroneous `display: block` on `.dcf-imenu` so Ionic's host toggles the mobile drawer.
  Measured: `ion-menu` 240px desktop (was 403px / 28%), `aside` 288px mobile (was 240px in a 375px
  host).

### 3. Shared page foundation

- `demo/components/PageShell.tsx` (new): reference page frame — `IonContent fullscreen` →
  `div.dcf-page.min-h-full.w-full` → `DecafContainer` (1200px max-width, responsive vertical
  padding `py-3.75 / min-[640px]:py-7.5 / min-[992px]:py-10`) → `DecafCard`.
- `demo/App.tsx`: every routed page element is wrapped in `PageShell` (the login route keeps its
  own reference-style `IonContent`/card layout). Each page now has the reference padding, centered
  1200px container and card surface; `/list-model` runs inside `ion-content`, so the
  `<ion-infinite-scroll>` console error is gone.
- Removed redundant page-level `DecafCard` wrappers that would nest inside the page card
  (`CrudPage`, `ModelBuilderPage`, `ModelPage`, `ListModelPage`, `ComponentsPage`).
- `LoginPage`: reference `.dcf-login-page` layout (`padding-top: 15vh`, 400px card, 220px logo),
  keeping `DecafLogo`.

### 4. `/steps-form` white screen

- `src/lib/components/fieldset/DecafFieldset.tsx` (`activeDefinition`): the synthetic
  `ngx-decaf-layout` wrapper now propagates the owning fieldset node's `childOf` and `page` props
  (`ownerChildOf`, `ownerPage`), so nested fieldset children reach
  `RgxFormService.addControlFromProps` with the same paged-parent context as the first render.
- Regression test: `tests/unit/components/fieldset-wizard.spec.tsx` reproduces the paged wizard
  with a nested fieldset and asserts the fieldset renders (`fieldset-form-area` + nested field
  label). It failed before the fix with
  `Error: Property 'page' is required and greather than 0 on name` and passes after.

### 5. Tests updated to the new parity behaviour

- `tests/unit/demo-shell.spec.tsx`: default shell logo has empty title/subtitle (reference
  `ShellModel` defaults); `demo/main.tsx` no longer imports Ionic global CSS and orders
  `tailwind.css < ionic.css < theme.css < styles.css`.
- `tests/unit/docs-consistency.spec.ts`: allows the active `demo-parity` spec folder alongside the
  existing active program folders.

## Measurements (after, localStorage cleared, no horizontal overflow)

| Route | Viewport | menu | shell | header padding | container | card |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | 1440×900 | x0 w240 | x240 w1200 | 12px 40px | w1200 pad40, maxW 1200px | x280 w1120 |
| `/` | 1280×900 | x0 w240 | x240 w1040 | 12px 40px | w1040 pad40, maxW 1200px | x280 w960 |
| `/` | 375×812 | hidden (drawer aside 288 when open) | x0 w375 | 12px 15px | w375 pad15, maxW 1200px | x15 w345 |
| `/crud` | 1440×900 | x0 w240 | x240 w1200 | 12px 40px | w1200 pad40 | x280 w1120 |
| `/cron` | 1440×900 | x0 w240 | x240 w1200 | 12px 40px | w1200 pad40 | x280 w1120 |
| `/steps-form` | 1440×900 | x0 w240 | x240 w1200 | 12px 40px | w1200 pad40 | x280 w1120 |

## Gates

- `npm run lint` — pass (no output)
- `npx tsc --noEmit -p tsconfig.json` — pass
- `npx tsc --noEmit -p tsconfig.demo.json` — pass
- `NODE_ENV=test npx jest --watchman=false tests/unit/components/fieldset-wizard.spec.tsx tests/unit/demo-shell.spec.tsx tests/unit/styling` — 10 suites, 41 tests pass
- Affected specs (`fieldset`, `crud-wizard`, `crud-contract`, `crud-form`, `modal`, `page`,
  `container`, `shell`, `shell-contract`, `imenu`, `logo`, demo integrations `cron`, `barcode`,
  `code-editor`, `dashboard-builder`, `gantt`) — 16 suites, 139 tests pass
- `npm run build:demo` — pass (`✓ built in 15.74s`)
- `node scripts/check-theme-drift.mjs` — all four theme pairs `ok`
- `npm run test:all` — 332 suites / 3539 tests passed; 1 failure in
  `tests/unit/docs-consistency.spec.ts` because the new active `demo-parity` spec folder was not yet
  in its `allowedFeatures` list. Added `demo-parity` to `allowedFeatures` and reran the suite:
  8/8 tests pass. (The only source edit after the full run was the fieldset comment; affected
  specs and lint/typecheck were rerun after it.)

## Flagged decisions

- `DECISION FLAGGED FOR REVIEW: src/assets/theme/variables.scss + ionic.css, src/lib/components/imenu/imenu.css and src/lib/components/structure/shell/shell.css were outside the prompt's file scope list` — the theme drift gate required syncing the copied variables and recompiling ionic.css, and the sidebar width/mobile behavior in the required verification needed React-native menu geometry because the reference Ionic selectors target the Angular `ngx-decaf-imenu` host, which React does not render. Alternative: keep those files untouched and leave the 403px sidebar / 375px drawer. Chosen because the piece's verification explicitly includes sidebar width and mobile behavior.
- `DECISION FLAGGED FOR REVIEW: PageShell container uses size "default" (1200px max-width) with verticalPadding true (responsive py-3.75/7.5/10)` — the prompt names those container values; Angular's default page input is `expand` (no max-width) with `py-7.5`. Chosen to satisfy the prompt's stated page foundation while keeping the reference container/card DOM.
- `DECISION FLAGGED FOR REVIEW: LoginPage keeps its own reference-style page chrome instead of PageShell` — the reference login page is a custom centered 400px card with a 220px logo, not the generic container/card frame.

## Completion

STATUS: DONE
