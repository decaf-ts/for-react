# Demo rebuild and release close

**Approved**: 2026-12-30 - user: "Plan row R33 `demo-and-release-close` following spec-lean format used by prior rows (`workdocs/ai/specs/features/demo-and-release-close/`: REPORT.md, plan.md, checks.md, IMPLEMENTER-PROMPT.md, REVIEWER-PROMPT.md, evidence/). Read `workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md`, `roadmap.md` (R33 row: demo rebuilt on the new shell and routes, docs, clean-consumer check, archive of the program; removes old demo layouts and pages; depends on every other row), `../for-angular` reference read-only, current `demo/**`, `.storybook/**`, README/workdocs, and implemented rows. ... Report files created and STATUS: DONE." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R33 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `285fee53` (`DECAF-26_newForAngular`; moved from the roadmap
pin `b618a724`; only the demo route/component paths and the menu READMEs/theme changed on the R33 paths -
`evidence/reference-delta.md`).

## Problem

The rewrite rows R01-R32 ship the new components, routes, shell, entries and styles, but the demo application still
runs the old hand-written shell: `demo/App.tsx:65` draws its own `.app-shell` sidebar with `BrowserRouter` and a
hard-coded `AppMenu` (`demo/constants.ts:3`), `demo/components/Header.tsx:1`, `BackButton.tsx:1` and `Logo.tsx:1`
duplicate `DecafHeader` and `DecafLogo`, `demo/pages/NotFoundPage.tsx:1` duplicates `DecafNotFound`, and no Demo route
declares the new route table or the shell's `showMenu`/`showHeader` flags. The demo build compiles no Tailwind: the
Vite config has no `@tailwindcss/vite` plugin and `demo/main.tsx:4` loads legacy stylesheets (`@decaf-ts/styles`,
`dashboard.component.css`, `charts.css`, `agent.css`), so in the demo `dist-demo/assets/*.css` lacks
`--dcf-control-height`, `.rounded-lg` and `.dcf-cron` and the new components render unstyled (`/crud` `rounded-lg`
computes to 0 px; the gantt canvas collapses to 23 px; `/cron` is unstyled), while Storybook renders them correctly.
The demo type check is red at the base working tree (`demo/pages/CronPage.tsx:83`, `demo/pages/ListModelPage.tsx:54`,
`demo/pages/MathPage.tsx:83`), the demo copy still names removed components (`public/i18n/en.json:580`), the root
`README.md` still carries the repository template banner/boilerplate (`README.md:1-54`) and removed APIs
(`<Barcode>`, `<MathInput>`, `@uiw/react-codemirror`), there is no clean-consumer verification of the packed
`@decaf-ts/for-react` tarball, and the program's finished specs (R01, R13-R32) are not archived while roadmap statuses
for R00/R01 are stale (`roadmap.md:19-20`).

The people who pay are every reader of the published package and every reviewer or consumer opening the demo: a
consumer installing the package has no proof the packed artifact resolves with only its declared peers, the owner
cannot close the program while specs and roadmap statuses are unsettled, and anyone opening the demo sees the old
navigation shell instead of the new pattern.

When this ships, the demo boots `IonReactRouter` + `DecafShell` + `DecafIMenu`/`DecafHeader` over a
`toReactRoutes`/`renderReactRoutes` route table with the same paths, Tailwind utilities compile in the demo build so
the shell and entry screens render styled, the root docs describe the current surface with no stale API text, a
packed-tarball clean-consumer check passes for the root and every entry with only its allowed peers, and every
finished row spec lives under `.history/` with reconciled roadmap statuses and recorded evidence.

## Shape

This reuses the R15 route engine (`toReactRoutes`, `renderReactRoutes`, `@uiroutes`/`@uipage`, `DecafShell`,
`DecafIMenu`, `DecafMenu`, `DecafHeader`, `DecafLogo`, `DecafLangToggleButton`, `DecafThemeToggleButton`,
`DecafNotFound`), the R02/R04 providers and services (`RgxI18nProvider`, `RgxServicesProvider`, `RgxMenuService`,
`setupDecafIonic`), the R13-R14/R19-R32 demo page components, the R05 Tailwind source (`src/tailwind.css`,
`src/tailwind.theme.css`, `src/assets/theme/overrides/ionic.css`), the `@tailwindcss/vite` plugin already used by
`.storybook/main.ts:25`, the `markdown-include` generator named by `workdocs/readme-md.json`, and the existing
built-artifact gates (`scripts/test-lib.mjs`, `tests/integration/for-react-declaration-resolution.spec.ts`); it
duplicates none of them. The rules that change an outcome (route table shape, route-to-shell wiring, route snapshot
sync, compiled CSS markers, packed-tarball inventory, roadmap status reconciliation) run in deterministic specs and
scripts reachable by Jest/Node without a browser.

1. `demo/AppRoutes.ts` (door 1) declares the demo route table (`@uiroutes()` class with `@uipage` fields or plain
   `IDcfUiRouteConfig[]`); `toReactRoutes` (exists, `src/lib/engine/routes.ts:337`) validates it and produces
   `IRgxRouteObject[]` with `data` (`showMenu`, `showHeader`, `title`, `route`), `menu` (`label`, `icon`) and lazy
   `loadComponent` elements
2. `demo/App.tsx` (door 1) renders `IonReactRouter` (exists, `@ionic/react-router`) around `DecafShell` (exists,
   `src/lib/components/structure/shell/DecafShell.tsx:105`) fed the transformed routes for `DecafIMenu` (exists) and
   `main={<IonRouterOutlet>{renderReactRoutes(routes)}</IonRouterOutlet>}` (exists, `src/lib/engine/routes.ts:1153`)
3. `demo/components/RouteSync.tsx` (door 2) watches `useLocation` and pushes the matched route branch (`data`,
   `params`) to `RgxMenuService.setRouteSnapshot` (exists, `src/lib/services/RgxMenuService.ts:320`) and the
   translated title to `setPageTitle`, so the login route's `showMenu: false`/`showHeader: false` hides the shell chrome
4. `demo/main.tsx` (door 3) calls `setupDecafIonic` (exists, `src/lib/shared/ionic.ts:29`) and `registerDefaultComponents`
   (exists), wraps the app in `RgxI18nProvider` (exists, `src/lib/services/RgxContext.tsx:222`) and imports
   `demo/tailwind.css` (door 3) before `demo/styles.css` (exists); `vite.config.ts` (door 3) registers the
   `@tailwindcss/vite` plugin so the demo build compiles `src/tailwind.css` plus the demo sources
5. docs (door 4): `workdocs/1-Header.md`, `workdocs/4-Description.md` and `workdocs/6-Related.md` (exists, edited) feed
   `npx markdown-include ./workdocs/readme-md.json` into `README.md` (exists, regenerated); `workdocs/5-HowToUse.md`
   stays R16's file and is only verified
6. release close (door 5): `tests/package/clean-consumer-builds.mjs` (door 5) runs `npm run build:prod` (exists),
   packs the root with `npm pack`, extracts into a fresh consumer, links only each case's allowed peers and runs
   `tsc --noEmit` + a Vite production build; `tests/package/check-demo-build.mjs` (door 5) verifies the demo build CSS
   markers; the archive step moves finished specs to `.history` (door 5), reconciles `roadmap.md` (exists) and writes
   `evidence/ARCHIVE.md` (door 5) and `evidence/clean-consumer.md` (door 5)

```mermaid
flowchart TD
    A["demo/AppRoutes.ts (door 1)"] --> B["toReactRoutes (exists)"]
    B --> C["demo/App.tsx (door 1) + RouteSync.tsx (door 2)"]
    C --> D["DecafShell / DecafIMenu / DecafHeader (exists)"]
    C --> E["renderReactRoutes (exists) -> IonRouterOutlet"]
    C --> F["RgxMenuService.setRouteSnapshot / setPageTitle (exists)"]
    G["demo/main.tsx (door 3) + vite.config.ts (door 3)"] --> H["demo/tailwind.css (door 3) -> src/tailwind.css (exists)"]
    G --> I["demo/styles.css (exists) + demo/styles.css trim"]
    J["workdocs/1-Header.md + 4-Description.md + 6-Related.md (exists)"] --> K["markdown-include (exists) -> README.md (door 4)"]
    L["clean-consumer-builds.mjs (door 5)"] --> M["npm run build:prod (exists) + npm pack of lib/ -> fresh consumer tsc + vite build"]
    N["check-demo-build.mjs (door 5)"] --> O["dist-demo/assets CSS markers"]
    P["git mv specs -> .history (door 5) + roadmap.md (exists)"] --> Q["evidence/ARCHIVE.md (door 5)"]
    R["evidence/clean-consumer.md (door 5)"]
```

Data: none - the row changes demo source, build configuration, documentation and program bookkeeping; the demo's
existing `localStorage` dashboard-builder composition, the package manifest and the published artifact schema are not
migrated.

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "demo shell" moves from the hand-written `app-shell`/sidebar/`Header` in `demo/App.tsx` and `demo/components/Header.tsx` to `IonReactRouter` + `DecafShell` + route-table menu; "demo routes" move from the JSX `<Routes>` switch in `demo/App.tsx:84` to a `toReactRoutes` route table in `demo/AppRoutes.ts`; no domain term changes meaning elsewhere |
| routes and shell | `demo/App.tsx` is rewritten, `demo/AppRoutes.ts` and `demo/components/RouteSync.tsx` are new; `demo/components/{Header,BackButton,Logo}.tsx` and `demo/pages/NotFoundPage.tsx` are deleted; `demo/constants.ts` drops `AppMenu`; `demo/pages/LoginPage.tsx` drops the `Logo` import; the demo paths stay the same for the Playwright suites (`tests/playwright/*` navigate `/charts`, `/dashboard-builder`, `/kanban`, `/scrum`, `/storyboard`) and the demo integration specs (`tests/integration/*-demo.spec.tsx`, `tests/unit/components/list.spec.tsx:48`) |
| styling and build | `vite.config.ts` gains the `@tailwindcss/vite` plugin; `demo/tailwind.css` imports `../src/tailwind.css` and adds the demo source glob; `demo/main.tsx` imports it before `demo/styles.css` and drops the legacy stylesheet imports; `demo/styles.css` drops the old shell/header/sidebar selectors and `has-dark-mode`; `src/tailwind.css`, `src/tailwind.lib.css` and `src/assets/core.css` are not changed |
| docs | root `workdocs/1-Header.md`, `4-Description.md`, `6-Related.md` are edited and `README.md` is regenerated through `workdocs/readme-md.json`; `workdocs/5-HowToUse.md` stays R16-owned and is verified only; `src/*/README.md` entry docs stay with their rows |
| release verification | new `tests/package/clean-consumer-builds.mjs` and `tests/package/check-demo-build.mjs`; new `tests/unit/demo-shell.spec.tsx` and `tests/unit/docs-consistency.spec.ts`; new evidence files under this spec's `evidence/` |
| program bookkeeping | `roadmap.md` statuses for R00-R33, the `.history` moves of the finished specs and the archive evidence; `scopes.json`, `inventory.md` and `check-program.mjs` are not edited (the working tree's uncommitted `check-program.mjs` change is preserved) |

## Surface

None - no HTTP route and no public package signature change. The demo's browser routes are app-internal and listed in
`Landing`; the release verification is a Node script whose command and output lines are in `checks.md`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Demo route table and shell composition | `demo/AppRoutes.ts` exports the `AppRoutes` route table (decorated `@uiroutes()` class with `@uipage` fields) with exactly these routes: `''` -> `DashboardPage`, `login` -> `LoginPage` (`showMenu: false`, `showHeader: false`, `title: 'menu.login'`), `crud` -> `CrudPage`, `fieldset` -> `FieldsetPage`, `steps-form` -> `StepsFormPage`, `model` -> `ModelPage`, `list-model` -> `ListModelPage`, `model-builder` -> `ModelBuilderPage`, `dashboard-builder` -> `DashboardBuilderPage`, `components` -> `ComponentsPage`, `code-editor` -> `CodeEditorPage`, `barcode` -> `BarcodePage`, `math` -> `MathPage`, `cron` -> `CronPage`, `gantt` -> `GanttPage`, `calendar` -> `CalendarPage`, `kanban` -> `KanbanPage`, `scrum` -> `ScrumPage`, `storyboard` -> `StoryboardPage`, `charts` -> `ChartsPage`, `home` redirect to `/`, and `**` -> `DecafNotFound`; each page route uses `loadComponent: () => import("./pages/<Page>").then((m) => m.<Page>)`, menu labels come from the existing demo `menu.*` keys with the old `AppMenu` icons (`ti-layout-dashboard`, `ti-device-floppy`, `ti-layers`, `ti-steps`, `ti-folder`, `ti-list`, `ti-scan-cube`, `ti-layout-grid`, `ti-components`, `ti-code`, `ti-barcode`, `ti-math`, `ti-clock`, `ti-chart-bar`, `ti-calendar`, `ti-layout-kanban`, `ti-layout-list`, `ti-presentation`, `ti-chart-line`, `ti-login`), and `/dashboard-builder` uses the existing `dashboard-builder.title` key; `demo/App.tsx` exports `App` rendering `<IonReactRouter><IonApp><DecafShell model={shellModel} routes={routes} main={<IonRouterOutlet>{renderReactRoutes(routes)}</IonRouterOutlet>} /></IonApp></IonReactRouter>` with `const routes = toReactRoutes(AppRoutes)` and `const shellModel = new ShellModel({ menu: new ShellMenu({ hoverable: false }), logo: new ShellLogo({ title: "Decaf", subtitle: "for-react demo" }) })` | Keeping `BrowserRouter`, the JSX `<Routes>` switch or the hand-written `<aside>`/`<header>`/`<main>` chrome: the row delivers the demo on the new shell and routes; `IonRouterOutlet` needs the `<Route>` elements as its children, so the shell receives an explicit `main` outlet |
| 2. Route snapshot sync | `demo/components/RouteSync.tsx` exports `RouteSync({ routes }: { routes: IRgxRouteObject[] })` returning `null`; it reads `useLocation()` and `useRgxServices()`, matches the active route branch from `routes` (path/children, params, `data`), and calls `menu.setRouteSnapshot({ data: route?.data, params, children: ancestorData })` and `menu.setPageTitle(translate(String(route?.data?.title ?? "")))` on mount and location change; it is rendered inside `IonReactRouter` beside `DecafShell` | Editing R15's `src/lib/engine/routes.ts` or `DecafShell` to feed the snapshot from the route boundary: R15 owns those files and the row's ownership is `demo/`; the R15 service already exposes `setRouteSnapshot` for the host router integration (React has no Angular router events) |
| 3. Tailwind demo build and styling | `vite.config.ts` imports `tailwindcss` from `@tailwindcss/vite` and adds `tailwindcss()` to `plugins`; `demo/tailwind.css` is `@import "../src/tailwind.css";` plus `@source "./**/*.{ts,tsx}";`; `demo/main.tsx` imports `@ionic/react/css/{core,normalize,typography}.css`, `../src/assets/theme/overrides/ionic.css`, `./tailwind.css`, `./styles.css` (drops `@decaf-ts/styles/dist/main.min.css`, `../src/lib/components/dashboard/dashboard.component.css`, `../src/charts/charts.css`, `../src/agent/agent.css`); `demo/styles.css` drops `.app-shell`, `.skip-link`, `.app-sidebar`, `.app-menu*`, `.app-main-column`, `.app-header*`, `.app-language-select`, `.app-theme-toggle`, `.app-back-button`, `.app-content`, `.app-loading` and the `:root.has-dark-mode` selector, keeping the `--app-*` tokens and the page-level selectors; `tests/package/check-demo-build.mjs` asserts `--dcf-control-height`, `.rounded-lg`, `.dcf-cron`, `.dcf-gantt` and `.dcf-shell` in `dist-demo/assets/*.css` | Importing only the precompiled `src/assets/core.css` (its sources exclude `demo/`) or writing a second Tailwind theme: the Storybook entry (`src/tailwind.css` + `@custom-variant dark` + `@theme` tokens) is the one theme definition and the demo must compile the same plus demo sources |
| 4. Docs generation | `workdocs/4-Description.md` describes the current root surface (`Decaf*` component kit with shell/routes/decorators, hooks, services, `ModelBuilder` re-export, entries including `camera`, `scanner`, `terminal`, React 19 + Ionic 9.1 + React Router 7 peers, no `agent` entry), `workdocs/1-Header.md` keeps the for-react banner/title and `workdocs/6-Related.md` drops the `/agent` mention; `README.md` is regenerated only with `npx markdown-include ./workdocs/readme-md.json`; `workdocs/5-HowToUse.md` is not edited by R33 and its stale content is a flag/BUG after R16 | Hand-editing `README.md` or rewriting `workdocs/5-HowToUse.md`: the workspace rule generates `README.md` from `workdocs/Readme.md`, and R16 owns `workdocs/5-HowToUse.md` |
| 5. Clean-consumer procedure | `tests/package/clean-consumer-builds.mjs` (ESM, Node 22, no network) runs `npm run build:prod` (`spawnSync`), `npm pack --pack-destination <tmp>` from the repo root, reads the tarball manifest with `npm pack --dry-run --json` (only `package/package.json`, `package/README.md`, `package/LICENSE.md`, `package/lib/**`; rejects `src/`, `tests/`, `demo/`, `workdocs/`, `node_modules/`, `.env*`, `.npmtoken`, `.token`), extracts the tarball into `<tmp>/node_modules/@decaf-ts/for-react`, symlinks the repo `node_modules` entries except the omitted optional peers, writes a consumer `index.html`/`main.tsx`/`tsconfig.json`/`vite.config.mjs` (unplugin-swc with legacy decorators like `vite.config.ts`) importing the case's public symbols, and runs `tsc --noEmit` + `vite build`; cases: `.` with no optional peers; `./code-editor` (`@codemirror/*`), `./gantt` (none), `./diagrams` (`@decaf-ts/as-graph`), `./barcode` (`@bwip-js/browser`), `./math` (`mathlive`), `./cron` (`cronstrue`), `./calendar` (`date-fns`, `react-day-picker`), `./camera` (none), `./scanner` (`@zxing/browser`, `@zxing/library`), `./kanban` (none), `./scrum` (none), `./storyboard` (none), `./charts` (`echarts`, `@cortex-js/compute-engine`), `./terminal` (`@xterm/xterm`, `@xterm/addon-fit`); it prints `pack:`, `inventory OK`, `network: none`, one `ok  <subpath>  peers=<list>` line per case, `absent  ./agent` and `clean consumer OK — <n> cases, <m> omitted optional peers`; the run record lives in `evidence/clean-consumer.md` | Adding a new dependency or running `npm install`/`npm pack` against the registry: the repo has no install step in a row and the packed artifact must resolve peers offline; for-angular's `tests/package/clean-consumer-builds.cjs` is the analog (adapted from `ng build` to Vite) |
| 6. Removed old demo chrome and kept pages | Delete `demo/components/Header.tsx`, `demo/components/BackButton.tsx`, `demo/components/Logo.tsx`, `demo/pages/NotFoundPage.tsx`; remove `AppMenu` (and its `IMenuItem` import) from `demo/constants.ts` keeping `AIVendors`/`AIFeatures`; `demo/pages/LoginPage.tsx` uses `DecafLogo` (or no logo) instead of `Logo`; keep `demo/layouts/Dashboard.ts`, `demo/pages/ModelBuilderPage.tsx`, `demo/pages/DashboardBuilderPage.tsx` and `demo/pages/dashboard-builder/demo-components.tsx` (builders R18 are out of the program per owner decision); `demo/pages/AgentPage.tsx` is removed by R17, not R33 | Deleting or rewriting the builder pages, the dashboard layout or for-angular demo page features: R18 builders and the graph editor are out of the program, page feature ports are deferred, and R17 owns the agent removal |
| 7. Program archive procedure | Reconcile `roadmap.md` statuses from git (`done <sha>` for R00-R33; R18 `excluded - owner decision out of program`; add the R18/deferred-scope note to `Out of the program`), `git mv workdocs/ai/specs/features/<slug> workdocs/ai/specs/.history/<slug>` for R01 (`react-engine-core`), R13-R15 and R19-R33 (leaving only `for-react-new-pattern-program/`), move untracked prompt/evidence leftovers with plain `mv` without staging excluded files, commit `DECAF-895: docs(specs): archive the program specs` with explicit paths (plus the R33 own-spec archive after its approval), and write `evidence/ARCHIVE.md` with the row->status->sha->folder table and the outputs of `check-program.mjs` and `ls workdocs/ai/specs/features/` | Archiving R33's own spec before its review or editing archived files: every prior row archives after its verdict (`git log --oneline -- workdocs/ai/specs/.history`), and archived content stays historical |

- Nothing else in this change is hard to reverse (demo source, docs, verification scripts and spec moves are source and
  bookkeeping; no persisted schema, no published signature).

## Criteria

### S1: Demo shell, routes and menu (P1)

**Acceptance Criteria**

1. The `demo/AppRoutes.ts` route table SHALL declare the 22 demo routes `''` (dashboard), `login`, `crud`, `fieldset`, `steps-form`, `model`, `list-model`, `model-builder`, `dashboard-builder`, `components`, `code-editor`, `barcode`, `math`, `cron`, `gantt`, `calendar`, `kanban`, `scrum`, `storyboard`, `charts`, `home` (redirect to `/`) and `**` (not found), with no `agent` route.
2. WHEN `toReactRoutes(AppRoutes)` runs THEN every page route SHALL render its `loadComponent` component lazily, `home` SHALL emit a `<Navigate replace to="/">` element, `**` SHALL render `DecafNotFound`, and each route SHALL carry its `menu.label`/`menu.icon` and `data.title`.
3. The login route SHALL declare `showMenu: false` and `showHeader: false`; every other route SHALL leave both flags undefined.
4. The `demo/App.tsx` component `App` SHALL render `IonReactRouter` around `IonApp` and `DecafShell` with `model` (`ShellModel` with `ShellMenu({ hoverable: false })` and `ShellLogo({ title: "Decaf", subtitle: "for-react demo" })`), `routes={toReactRoutes(AppRoutes)}` and `main={<IonRouterOutlet>{renderReactRoutes(routes)}</IonRouterOutlet>}`, and SHALL import no `BrowserRouter`.
5. WHEN the demo location changes THEN `demo/components/RouteSync.tsx` SHALL call `RgxMenuService.setRouteSnapshot` with the matched route branch and `setPageTitle` with the translated `data.title`; WHEN `/login` is active THEN the shell SHALL hide the menu and the header, and IF the route leaves `/login` THEN both SHALL return.
6. The demo SHALL delete `demo/components/Header.tsx`, `demo/components/BackButton.tsx`, `demo/components/Logo.tsx`, `demo/pages/NotFoundPage.tsx` and the `AppMenu` export, SHALL keep `AIVendors` and `AIFeatures` in `demo/constants.ts`, SHALL stop importing `Logo` in `demo/pages/LoginPage.tsx`, and SHALL keep `demo/layouts/Dashboard.ts`, `demo/pages/ModelBuilderPage.tsx`, `demo/pages/DashboardBuilderPage.tsx` and `demo/pages/dashboard-builder/demo-components.tsx`.
7. The demo SHALL keep the browser paths used by the Playwright suites (`/charts`, `/dashboard-builder`, `/kanban`, `/scrum`, `/storyboard`; `/agent` is owned by R17) and the demo integration specs (`cron-demo`, `gantt-demo`, `barcode-demo`, `code-editor-demo`, `dashboard-builder-demo`, `tests/unit/components/list.spec.tsx` `ListModelPage`).
8. WHEN `npx tsc --noEmit -p tsconfig.demo.json` runs THEN it SHALL exit 0 with the three base errors fixed at the call sites `demo/pages/CronPage.tsx:83`, `demo/pages/ListModelPage.tsx:54` and `demo/pages/MathPage.tsx:83`, changing no library API.

### S2: Demo Tailwind build, styling and copy (P1)

**Acceptance Criteria**

9. The `vite.config.ts`, `demo/tailwind.css` and `demo/main.tsx` files SHALL register `tailwindcss()` from `@tailwindcss/vite`, import `../src/tailwind.css` plus `@source "./**/*.{ts,tsx}";`, and import `./tailwind.css` before `./styles.css` without importing `@decaf-ts/styles/dist/main.min.css`, `dashboard.component.css`, `charts.css` or `agent.css`.
10. WHEN `npm run build:demo` runs THEN `dist-demo/assets/*.css` SHALL contain `--dcf-control-height`, `.rounded-lg`, `.dcf-cron`, `.dcf-gantt` and `.dcf-shell`, and the `/cron`, `/gantt`, `/crud` and shell screens SHALL render with compiled utilities.
11. The `demo/styles.css` file SHALL drop the old shell/header/sidebar selectors (`.app-shell`, `.skip-link`, `.app-sidebar`, `.app-menu*`, `.app-main-column`, `.app-header*`, `.app-language-select`, `.app-theme-toggle`, `.app-back-button`, `.app-content`, `.app-loading`, `:root.has-dark-mode`) and SHALL keep the page-level selectors the demo pages and tests use (`app-page`, `app-json`, `barcode-page__*`, `charts-page__*`, `cron-page__*`, `gantt-page__*`, `storyboard-page__*`).
12. The demo catalogs `public/i18n/en.json` and `public/i18n/pt.json` SHALL replace `cron.intro` and `cron.note` without the `CronSelector`/`CronBuilder` component names and without the "Ionic React is loaded only by the /cron subpath" claim, and SHALL define every `menu.*` key the route table references.

### S3: Documentation (P1)

**Acceptance Criteria**

13. The root workdocs sources `workdocs/1-Header.md`, `workdocs/4-Description.md` and `workdocs/6-Related.md` SHALL describe the current package surface (Decaf components, shell/routes/decorators, hooks/services, `ModelBuilder`, entries including `camera`, `scanner`, `terminal`, React 19 and Ionic 9.1/React Router 7 peers, no `agent` entry, no `RgxFormService`/`RgxModelRenderer` wording).
14. The root `README.md` SHALL be regenerated from `workdocs/Readme.md` through `workdocs/readme-md.json` and SHALL contain no `Typescript Template`, `No one needs the hassle`, `ts-workspace`, `<Barcode>`, `<MathInput>`, `@uiw/react-codemirror`, `<CronSelector>`, `<CronBuilder>` or `has-dark-mode` text.
15. The `workdocs/5-HowToUse.md` file SHALL stay unedited by R33; IF it still carries stale API text after R16 closes THEN R33 SHALL record a `DECISION FLAGGED FOR REVIEW` and a `BUG-*.md` finding instead of editing it.
16. The root `README.md` subpath list SHALL match the `package.json` `exports` entries after R17/R18 (no `./agent`, no `./builders`, `./camera`, `./scanner`, `./terminal` present) and each listed entry SHALL link to an existing `src/<entry>/README.md`.

### S4: Clean-consumer check (P1)

**Acceptance Criteria**

17. The `tests/package/clean-consumer-builds.mjs` script SHALL build `lib/` (`npm run build:prod`), pack the root (`npm pack --pack-destination <tmp>`), extract into a fresh temp consumer `node_modules/@decaf-ts/for-react`, link only the case's allowed peers from the repo `node_modules`, and run `tsc --noEmit` plus a Vite production build per case.
18. WHEN the script inspects the tarball manifest THEN it SHALL accept only `package/package.json`, `package/README.md`, `package/LICENSE.md` and `package/lib/**` and SHALL fail on `src/`, `tests/`, `demo/`, `workdocs/`, `node_modules/`, `.env*`, `.npmtoken` or `.token`.
19. The root case `.` SHALL typecheck and build with every optional peer omitted; each entry case (`./code-editor`, `./gantt`, `./diagrams`, `./barcode`, `./math`, `./cron`, `./calendar`, `./camera`, `./scanner`, `./kanban`, `./scrum`, `./storyboard`, `./charts`, `./terminal`) SHALL typecheck and build with only its allowed peers linked; `./agent` SHALL be absent from the packed exports.
20. The script SHALL print `pack: <tarball> <bytes> bytes sha256=<hash>`, `inventory OK — <n> files, no forbidden paths`, `network: none - no npm install or registry access`, one `ok  <subpath>  peers=<list>` line per case, `absent  ./agent`, and `clean consumer OK — <n> cases, <m> omitted optional peers`; `evidence/clean-consumer.md` SHALL record the tarball name, size, sha256, commands, per-case results and omitted peers.
21. The existing packaging/declaration guards `tests/integration/for-react-declaration-resolution.spec.ts` and `tests/integration/*-packaging.spec.ts` SHALL stay green after `npm run build:prod && npm run test:lib`.

### S5: Program archive and gates (P1)

**Acceptance Criteria**

22. The roadmap SHALL carry a final status for every row R00-R33: `done <sha>` for delivered rows with R00 and R01 reconciled to their real closing commits, `excluded - owner decision out of program` for R18 (`builders`), and the `Out of the program` section SHALL record the R18 decision and the deferred page-feature ports; R33 SHALL be marked `done <sha>` at its close.
23. The finished spec folders still under `workdocs/ai/specs/features/` (R01 and R13-R33, including R33's own `demo-and-release-close` at its close) SHALL move to `workdocs/ai/specs/.history/<slug>/` by `git mv`, leaving only `for-react-new-pattern-program/` under `features/`, and archived files SHALL keep their historical content.
24. The program gate `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` SHALL exit 0 with `ok: 34 rows, 357 for-angular sources, 25 contracts` after the archive, and `evidence/ARCHIVE.md` SHALL record the row->status->sha->folder table and the command outputs.
25. WHEN the row is delivered THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npx tsc --noEmit -p tsconfig.demo.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`, `npm run build-storybook` and `npm run build:demo` SHALL each exit 0.
26. The Playwright demo suites (`npm run playwright`) SHALL pass against the rebuilt demo for `/charts`, `/dashboard-builder`, `/kanban`, `/scrum` and `/storyboard` in light and dark (screenshots not committed).
27. The five POLICY S2 specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`) SHALL stay green.
28. The built shell SHALL expose a navigation labelled `component.menu.main_navigation`, the header controls and the content target `SHELL_CONTENT_ID` (`dcf-shell-main`) in place of the removed hand-written skip link.
29. The `REPORT.md` file SHALL record the visual check in light and dark at 375 px and 1280 px (no committed screenshots), the flagged decisions and documented symbols, and `## Tokens` SHALL carry the `implementer:` and `reviewer:` lines.
30. The `tests/package/clean-consumer-builds.mjs` script SHALL be deterministic and network-free: it SHALL run no `npm install` and SHALL link peers only from the repository `node_modules`, isolating each case in its own temp directory.

## Out of scope

| Excluded | Why |
| --- | --- |
| R18 `builders` entry (`src/builders/**`, `RgxDashboard`/`DecafModelBuilder` migration, builder demo page rebuild) | Owner decision: builders are out of the program; `src/lib/components/{dashboard,model-builder}` and the demo builder pages stay as they are |
| Graph editor (`src/diagrams/**`, `/graph`, `/diagrams` demo pages) | AD-010, W8 and the owner decision: graph is out of the program |
| Page feature ports from for-angular (`access`, `feature-flags`, `form-elements`, `handler-forms`, `user-request`, `model/:modelName`, `layout-replica`, `category`, `ram/seed.ts`, `handlers/**`, `graph/diagrams` pages, menu footer component) | Deferred by owner decision; R33 delivers only the demo shell/routes/docs/clean-consumer/archive |
| `demo/pages/AgentPage.tsx`, its route, menu item and CSS import; `src/agent`; `./agent` export; agent README sections and tests | R17 (`agent-removal`) owns them; R33 depends on R17 and must not touch them |
| `workdocs/5-HowToUse.md` content | R16 (`lib-close`) owns it; R33 only regenerates `README.md` and verifies |
| `src/*/README.md` entry docs | Owned by their rows; R33 only checks the README links exist |
| `AGENTS.md` folder table (lists `agent` as an entry) | R00 owns `AGENTS.md`; R33 leaves it and records the staleness as a flag when observed |
| `src/**` library code, `src/assets/core.css`, `src/tailwind.lib.css`, `package.json`, `package-lock.json`, `scripts/**` | Other rows own them; R33 adds no dependency and no library change (W3 shared files, if any, land in the last commit) |
| Committing screenshots, prompt files (`IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md`) or untracked session/excluded files | POLICY gates and the repository exclude rules |
| Roadmap/doc edits for R16-R17 behaviour itself (lib-close cleanup, agent removal) | Owned by those rows; R33 records the archive rows only |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Route snapshot sync location | `demo/components/RouteSync.tsx` calls `RgxMenuService.setRouteSnapshot` and `setPageTitle` from the demo | R15's route boundary and shell do not call `setRouteSnapshot` at runtime; editing `src/lib` is outside R33 ownership (`evidence/PROPOSALS.md`, Fork A) | n - flagged for review |
| Builder demo pages | `ModelBuilderPage` and `DashboardBuilderPage` stay on `RgxModelBuilder`/`RgxDashboard` and route through the new table | R18 is out of the program by owner decision; the components remain in `src/lib` | y - owner decision |
| Demo identity | `ShellModel` logo `title: "Decaf"`, `subtitle: "for-react demo"`, `ShellMenu({ hoverable: false })` | Mirrors the for-angular `AppComponent` (`app.component.ts:17`) and the Storybook `CustomModel` story | n - flagged for review |
| Demo menu order | The old `AppMenu` order (dashboard first, login last), same icons and existing `menu.*` keys | Keeps muscle memory and translation keys; no new route labels except `menu.gantt` if the key is added | n - flagged for review |
| Demo root route | `path: ''` renders `DashboardPage` (as the old `/` route), `/home` redirects to `/` | Mirrors the reference root route style and preserves the old `/home` redirect | n - flagged for review |
| Tailwind demo entry | `demo/tailwind.css` imports `../src/tailwind.css` and adds `@source "./**/*.{ts,tsx}";`; `vite.config.ts` adds `@tailwindcss/vite` | Same entry and plugin as `.storybook/main.ts`; `src/tailwind.lib.css` excludes `demo/` so the demo needs its own source glob | y - R05 pattern |
| Docs generator | `npx markdown-include ./workdocs/readme-md.json` produces `README.md`; sources edited, never README directly | `workdocs/readme-md.json` declares `build: "./README.md"` and `files: ["./workdocs/Readme.md"]`; workspace AGENTS.md rule | y - repository rule |
| `workdocs/5-HowToUse.md` ownership | Leave it to R16 and verify after R16; file a BUG/flag on stale content | Roadmap R16 explicitly delivers `workdocs/5-HowToUse.md`; the task defers it when R16 owns it | y - task and roadmap |
| R18 roadmap status | Mark R18 `excluded - owner decision out of program` and note it under `Out of the program` | The owner excluded builders from the program; a pending row would leave the archive dishonest | n - flagged for review |
| Clean-consumer peer linking | Symlink the repo `node_modules` minus omitted optional peers; run `tsc --noEmit` + `vite build` per case | Offline, no install, mirrors for-angular's `tests/package/clean-consumer-builds.cjs` adapted to Vite | n - flagged for review |
| Demo copy scope | Update `cron.intro`/`cron.note` and menu keys only; other demo page copy stays | R25's N1 note assigns the cron copy to R33; rewriting page features is deferred | y - row notes |
| Reference commit | R33 reference is `285fee53`; only the demo route/component paths and menu docs/theme changed from the roadmap pin `b618a724` | Branch moved; planner compared the R33 paths (`evidence/reference-delta.md`) | y - evidence |
| Working tree state | The uncommitted R13-R32 work, `check-program.mjs` edit, `workdocs/ai/specs/features/crud/REPORT.md` edit and the moved handoff file are preserved | R33 runs on the shared branch; destroying them would lose other rows | y - task and POLICY W5 |

**Open questions:** none - every point is covered by the owner decisions in
`workdocs/ai/specs/STATE.md`, the POLICY rules, the task authorization and the assumptions above.

## React-inapplicable

Cases of the for-angular demo and reference that cannot apply to React, with the reason:

- `provideDecafRoutes`, `provideDecafMenu`, `provideDecafDbAdapter`, `provideDecafEnvironment`,
  `provideDecafDynamicComponents`, `provideDecafDarkMode`, `provideDecafI18nConfig`, `provideDecafAccessRules`,
  `provideDecafPageTransition`, `provideAppInitializer`, `provideZoneChangeDetection` and `IonicRouteStrategy` in
  `../for-angular/src/app/app.config.ts` - React has no DI token/provider tree; the demo uses `IonReactRouter` +
  `toReactRoutes`/`renderReactRoutes`, `DecafShell` props, `RgxI18nProvider`/`RgxServicesProvider`,
  `setupDecafIonic` and `registerDefaultComponents`.
- `app.component.html` `<ngx-decaf-shell [model]="shell">` template and the `AppComponent` class - a React function
  component `App` composes the same shell with JSX props and `main={<IonRouterOutlet>}` (the shell renders its
  outlet internally with no children slot).
- Angular route fields typed as standalone components and `loadComponent` of `.page` Angular modules - React uses
  `loadComponent: () => import("./pages/<Page>").then((m) => m.<Page>)` with `React.lazy`; `pathMatch` is not
  emitted by `toReactRoutes`.
- Angular demo `handlers/**` classes with DI-injected services, `ram/seed.ts`, `services/feature-flag-demo.service.ts`
  and `user-requests/**` - deferred page-feature ports and Angular DI; not ported.
- Angular demo pages `access`, `feature-flags`, `form-elements`, `handler-forms`, `user-request`,
  `layout-replica`, `category`, `model/:modelName`, `graph`, `diagrams` and `components/menu-footer` - deferred
  page-feature ports (owner decision), not ported in R33.
- Angular `ngOnInit`/signals/`ng-content` projections, `<ngx-decaf-*>` template queries and `styleUrl` component
  styles - mapped by the row contracts to React props/hooks/effects, the shipped Tailwind theme and per-component
  CSS sheets; the demo uses `vite` and `@tailwindcss/vite`.
- Angular-ng build/test tooling (`angular.json`, `tsconfig.app.json`, Karma/Vitest) - the for-react demo builds with
  Vite (`npm run build:demo`), tests with Jest/RTL and e2e with Playwright.

## Differences from the source

- The demo keeps the for-react page set (dashboard, crud form, fieldset, steps form, model, list model, model builder,
  dashboard builder, components, code editor, barcode, math, cron, gantt, calendar, kanban, scrum, storyboard, charts,
  login) instead of porting the for-angular demo page features; the for-angular `pages/**` features are deferred.
- The shell is composed through JSX props (`model`, `routes`, `main`) instead of `provideDecafRoutes`/`provideDecafMenu`
  DI and content projection; the route snapshot reaches `RgxMenuService` through the demo `RouteSync` helper because
  R15's route boundary does not call `setRouteSnapshot`.
- The demo builds Tailwind through `@tailwindcss/vite` + `demo/tailwind.css` instead of Angular's SCSS pipeline; the
  theme tokens and `@custom-variant dark` come from `src/tailwind.css` unchanged.
- The root `README.md` is regenerated from `workdocs/Readme.md`; `workdocs/5-HowToUse.md` remains R16-owned.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, I1-I7, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-001, AD-002, AD-004, AD-005, AD-008, AD-009, AD-010, AD-011, AD-014, AD-015 and the
  owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R33 (`demo-and-release-close`), the row list, the
  owner decisions and the program gates
- for-angular `285fee53` (read-only): `src/app/AppRoutes.ts`, `src/app/app.component.ts`, `src/app/app.config.ts`,
  `src/app/pages/login/login.page.ts`, `src/app/layouts/DashboardLayout.ts`, `src/lib/components/{structure/shell,page,menu,imenu,utils}/**`
  and the R33 path delta (`evidence/reference-delta.md`)
- for-react working tree at base `d42839210fd30e6b0f590e90489b445699e421cd` with uncommitted R13-R32 work:
  `demo/**`, `.storybook/{main.ts,preview.ts}`, `vite.config.ts`, `tsconfig.demo.json`, `index.html`, `package.json`,
  `src/tailwind.css`, `src/tailwind.theme.css`, `src/assets/core.css`, `src/lib/engine/routes.ts`,
  `src/lib/components/structure/shell/DecafShell.tsx`, `src/lib/services/{RgxContext.tsx,RgxMenuService.ts}`,
  `src/lib/shared/ionic.ts`, `README.md`, `workdocs/Readme.md`, `workdocs/readme-md.json`, `workdocs/*.md`,
  `scripts/test-lib.mjs`, `scripts/bundle-styles.mjs`, `tests/integration/**`, `tests/playwright/**`, `public/i18n/*.json`
- for-angular `tests/package/clean-consumer-builds.cjs` - the clean-consumer analog (read-only)
- `workdocs/ai/specs/features/*/evidence/*` - row notes assigned to R33 (cron copy/styling, gantt demo Tailwind,
  barcode/math/code-editor root README)
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, component props and
accessibility pattern). Every skill that suits the row, collected from the global catalog and the for-angular
reference skills:

- `decaf-react-component` - the React component pattern for the demo shell usage and the tests.
- `spec-lean` - plan, checks, proofs and slice discipline of this row.
- `typescript` - typed route table, router props, lazy loaders and Node scripts.
- `context7-mcp` - current React 19 (`useSyncExternalStore`, `StrictMode`), React Router 7 (`Route`, `Navigate`,
  `useLocation`), `@ionic/react-router` 9.1 (`IonReactRouter`, `IonApp`, `IonRouterOutlet`) and Tailwind 4
  (`@tailwindcss/vite`, `@source`) facts before writing them.
- for-angular `decaf-angular-route-access` - route decorators and access metadata contract (reference).
- for-angular `decaf-angular-pages` - route declarations, page types, views and handlers (reference).
- for-angular `decaf-angular-component` and `decaf-angular-styling` - theme/token conventions (reference).
- `frontend-design` - craft and critique pass; the shell and kit win.
- `accessibility-audit` - WCAG 2.2 AA checks for the demo shell navigation, header toggles and login layout.
- `security-check` - tarball inventory, demo build inputs and docs links review.
- `playwright-cli` and `playwright-tests` - the demo live check and e2e.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 7
- Justification: rewrites the demo shell/routes surface (new route table, `App.tsx`, `RouteSync`, deleted old chrome,
  typecheck fixes), fixes the demo Tailwind build and copies, updates root workdocs sources and regenerates README,
  adds a packed-tarball clean-consumer script and a demo-build checker with two new specs, and archives the finished
  program specs with reconciled roadmap statuses and evidence; about 35 files, no library API change, no data
  migration and no new dependency.

## Regression test

required: the existing `tests/integration/{cron-demo,gantt-demo,barcode-demo,code-editor-demo,dashboard-builder-demo}.spec.tsx`,
`tests/unit/components/list.spec.tsx`, the demo-related guards (`tests/unit/surface.spec.ts`,
`tests/unit/components/layout-contract.spec.tsx`, `tests/unit/components/theme-contract.spec.tsx`,
`tests/unit/crud-field-provider-sync.spec.tsx`, `tests/unit/components/code-editor.spec.tsx`), the Playwright demo
suites (`tests/playwright/{charts-*,dashboard-builder*,kanban-*,scrum-*,storyboard-*}`) and
`tests/integration/for-react-declaration-resolution.spec.ts` guard the demo pages, their routes and the built surface
today; the new `tests/unit/demo-shell.spec.tsx`, `tests/unit/docs-consistency.spec.ts`,
`tests/package/clean-consumer-builds.mjs` and `tests/package/check-demo-build.mjs` guard the new route table, shell
wiring, route snapshot sync, copy, docs, demo build CSS and packed-artifact consumers; `npm run build:prod &&
npm run test:lib`, `npm run build-storybook`, `npm run build:demo` and the program gate guard the emitted package,
stories, demo and archive. `checks.md` C7, C10, C14, C17-C26 add the checks whose proofs include those guards and
gates.
