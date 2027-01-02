# Demo layout parity with for-angular — planning report

**Base commit:** dddbcf418b2a8c6e84093c2524cbf300517bc61d

**Reference:** `../for-angular` HEAD `8f89cebb` (read-only)

## Playbook

feature (spec route) — `plan.md`, `checks.md`, `evidence/`, dispatch prompts and `prompt-frontend.md` written by the planner. No source, demo, test or package file was edited in this run.

Working-tree observation (not planner writes): while this planning run executed, tracked edits appeared in `demo/App.tsx`, `demo/main.tsx`, `demo/styles.css`, `index.html`, `src/assets/theme/overrides/ionic.css`, `src/assets/theme/variables.scss`, `src/lib/components/fieldset/DecafFieldset.tsx`, and new untracked files `demo/components/PageShell.tsx`, `demo/theme.css`, `public/assets/icon/`, `public/assets/images/decaf-logo-icon.svg`, `tests/unit/components/fieldset-wizard.spec.tsx`. They belong to another concurrent worker (the owner started piecewise parity); the planner left them untouched. The spec below is written against base commit `dddbcf418b2a8c6e84093c2524cbf300517bc61d`.

## Hypotheses

All seven reported symptoms were reproduced on the base demo served at `127.0.0.1:8111` and each root cause was confirmed against the source:

| # | Symptom | Root cause | Evidence |
| --- | --- | --- | --- |
| H1 | Content flush, no padding/max-width/card | every demo page is `<section className="app-page">`; no `ion-content`/`DecafContainer`/`DecafCard` frame; outlet overflow workaround compensates | `evidence/repro.md` #1; `demo/pages/*.tsx`; `src/lib/components/page/page.component.html:1-46` |
| H2 | Sidebar 403px at 1440, 358px at 1280 | `ionic.scss` structural menu rules target `ion-split-pane ngx-decaf-imenu > ion-menu`; React DOM has `ion-menu` directly under `ion-split-pane`; demo does not import `imenu.css` | `evidence/repro.md` #2; `src/assets/theme/overrides/ionic.scss:850-923`; `DecafShell.tsx:229-290` |
| H3 | Mobile drawer 375px with 240px aside | same dead selector for `@media (max-width:1199.98px)` drawer width 288px / `aside` 100% | `evidence/repro.md` #3; `ionic.scss:911-923` |
| H4 | Header padding/border 0, utility resets dead | `demo/main.tsx:6-7` imports `ionic.css` (declares `@layer utilities` first) before `tailwind.css` (declares `@layer theme, base, components, utilities`); preflight beats utilities | `evidence/repro.md` #4; `demo/main.tsx:6-7`; `src/assets/theme/overrides/ionic.css:1020` |
| H5 | Logo clipped ("Decaf" + subtitle) | `demo/App.tsx:38-41` passes `ShellLogo` title/subtitle; reference passes none; `decaf-logo-icon.svg` asset missing in `public/assets/images` | `evidence/repro.md` #5; `demo/App.tsx:38-41`; `../for-angular/src/app/app.component.ts:18` |
| H6 | `/list-model` infinite-scroll warning | `DecafList` rendered in a plain section outside any `ion-content` | `evidence/repro.md` #6; `demo/pages/ListModelPage.tsx:42-66` |
| H7 | `/steps-form` blank screen; `Property 'page' is required and greather than 0 on name` | `DecafFieldset.activeDefinition` builds synthetic `ngx-decaf-layout` props without `page`/`childOf`/`pages`; re-render via `RenderTree.build` -> `RgxFormService.addControlFromProps` sees `pages=3`, child `childOf="category"`, no page, throws | `evidence/repro.md` #7; `DecafFieldset.tsx:923-944`; `RgxFormService.ts:458-495` |

Non-symptom findings recorded: missing pages/routes (reference 57 path entries vs 22; see `evidence/reference-inventory.md`), menu footer/groups/i18n delta, `index.html` metadata and global styles delta, pre-existing `variables.scss` drift (`evidence/baseline-gates.md`).

## Decision

Fork 1 (menu geometry): **P2** — React-native selectors in `src/lib/components/imenu/imenu.css` and `shell.css`; rejected P1 demo-only CSS (library consumers stay broken) and P3 Angular-host wrapper element (public DOM contract change). Fork 2 (page frame): **P2** — reference `ion-content` -> `DecafContainer` -> `DecafCard` frame and custom reference login/model/dashboard layouts; rejected P1 `.app-page` padding hack (cannot host `ion-infinite-scroll`) and P3 full model-route port (page-feature program). Fork 3 (fieldset): **P2** — propagate `page`, `childOf`, `pages` into `activeDefinition` synthetic props; rejected P1 orphan-rule bypass (weakens tested contract) and P3 renderer split (engine rewrite). Fork 4 (route/menu): **P2** — reference root `/login` redirect, `/dashboard`, grouped menu and logout footer for existing routes; rejected keeping `''` dashboard and flat menu. Proposals and rejected alternatives: `evidence/PROPOSALS.md`.

DECISION FLAGGED FOR REVIEW: root `''` redirects to `/login` and dashboard moves to `/dashboard` (matching `../for-angular/src/app/AppRoutes.ts:42-68`) vs keeping `''` as the dashboard page and only adding a `/dashboard` alias — chosen because the user asked for pixel parity with today's for-angular ("eh mesma coisa, só muda o framework"); login submit and logout follow the same path.

DECISION FLAGGED FOR REVIEW: reference demo is not booted for screenshots (`../for-angular` is read-only; `ng serve` writes cache/dist outside the working folder) vs copying the reference into a writable temp folder and serving it — chosen to keep the planning boundary; expected values are cited from reference source/CSS and our side is captured in `evidence/head-*.png` / `after-*.png`.

DECISION FLAGGED FOR REVIEW: deferred reference routes/pages stay out of this spec (22 existing paths + `/dashboard`) vs porting all 57 reference path entries in this lane — chosen to keep a bounded layout-parity spec; the roster and deferred list are in `evidence/reference-inventory.md`.

DECISION FLAGGED FOR REVIEW: pre-existing `src/assets/theme/variables.scss` drift is reported but not fixed vs syncing the three new reference tokens in this lane — chosen because the drift pre-dates base (`evidence/baseline-gates.md`) and no menu/page rule in scope consumes those tokens; `ionic.scss` stays byte-identical to reference as required by `scripts/check-theme-drift.mjs`.

## Throughput

- Blocking first steps: stylesheet import order in `demo/main.tsx` and the React menu/shell CSS must land first; every header and menu measurement in S1/S2/S4 depends on the corrected cascade layers and menu geometry.
- Independent workstreams: the fieldset context fix (`src/lib/components/fieldset/DecafFieldset.tsx` + `tests/unit/components/fieldset.spec.tsx`) and the page frames/login/model/dashboard/route changes are file-disjoint and can be built in parallel; shared files (`demo/App.tsx`, `demo/AppRoutes.ts`, `demo/styles.css`, `public/i18n/*.json`) run in sequence.
- Shared mutable state: `demo/main.tsx` import order and `demo/styles.css` imports are shared by header, menu and page work; `demo/App.tsx` shell model/footer/routes are shared by S1 and S2; serialize edits to those files.
- Smallest safe decomposition: one implementer running S1 -> S2 -> S3 -> Playwright/evidence (S4) in order; the spec is already a single bounded slice chain, and one implementer avoids concurrent edits to the shared demo files and the single worktree.

## Baseline gates

Recorded at base `dddbcf418b2a8c6e84093c2524cbf300517bc61d` on branch `DECAF-895_newForReact` (details in `evidence/baseline-gates.md`):

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0 |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| Scoped Jest (17 suites) | `NODE_ENV=test npx jest --watchman=false tests/unit/demo-shell.spec.tsx tests/unit/components/shell.spec.tsx tests/unit/components/shell-contract.spec.tsx tests/unit/components/imenu.spec.tsx tests/unit/components/logo.spec.tsx tests/unit/components/fieldset.spec.tsx tests/unit/components/crud-wizard.spec.tsx tests/unit/components/page.spec.tsx tests/unit/components/container.spec.tsx tests/unit/styling` | exit 0 — 17 suites, 111 tests passed |
| Demo build | `npm run build:demo` | exit 0 — `✓ built in 16.42s` |
| Theme drift | `node scripts/check-theme-drift.mjs` | exit 1 — pre-existing `DRIFT src/assets/theme/variables.scss`; other three files `ok` |

## Evidence

- `evidence/baseline-gates.md` — base gates and notes
- `evidence/repro.md` — reproduction of all seven symptoms, DOM metrics, computed styles, console stacks, screenshots
- `evidence/discrepancies.md` — discrepancy register with reference and for-react `file:line`
- `evidence/reference-inventory.md` — reference route roster, mapping, deferred routes, assets/i18n delta
- `evidence/PROPOSALS.md` — three-lens proposals and judged choices
- `evidence/head-dashboard-1440.png`, `evidence/head-dashboard-1280.png`, `evidence/head-dashboard-375.png`, `evidence/head-mobile-menu-open-375.png`, `evidence/head-steps-form-1440.png` — base screenshots

## Complexity

8/10 — four horizontal fronts (library menu/shell CSS, fieldset engine context, demo global styles/assets/routes/menu, 20 page wrappers plus login/model/dashboard layouts) with a new Playwright layout proof; high visual verification surface, no schema or data migration.

## Regression test

required: add `tests/unit/components/fieldset.spec.tsx` coverage that a nested fieldset inside a paged wizard keeps `page`/`childOf`/`pages` and renders the active page without throwing (guards the `/steps-form` crash; existing orphan test `form-service.spec.ts:439` stays green), keep `tests/unit/demo-shell.spec.tsx` / `imenu.spec.tsx` guards updated for the import order, React menu geometry and route/menu catalog, and add `tests/playwright/demo-layout.spec.ts` asserting header, menu (240/48/288), container geometry, login/model/dashboard frames and zero `/list-model` + `/steps-form` console errors.

## Tokens

- planner: not available
- implementer: not available
