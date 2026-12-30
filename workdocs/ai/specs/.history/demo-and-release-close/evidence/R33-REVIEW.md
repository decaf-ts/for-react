# R33 reviewer evidence

Date: 2026-12-30
Base commit: `d42839210fd30e6b0f590e90489b445699e421cd`
Role: reviewer (read-only on code; one documentation fix in `evidence/ARCHIVE.md`)
Branch: `DECAF-895_newForReact` (row work uncommitted in the working tree; `HEAD == base`)

## Verdict

APPROVED

No refusing finding. Two documentation corrections were applied by the reviewer
(`DOC FIXED` below); the remaining items are notes and flagged decisions for the
owner.

## Scope reviewed

- Spec and report: `plan.md`, `checks.md`, `REPORT.md`, `prompt-frontend.md`,
  `evidence/{PLAN.md,PROPOSALS.md,baseline-gates.md,reference-delta.md,clean-consumer.md,ARCHIVE.md,R33-IMPLEMENT.md}`.
- R33 delivered paths (working-tree diff against base plus untracked files):
  `demo/AppRoutes.ts`, `demo/App.tsx`, `demo/components/RouteSync.tsx`,
  deleted `demo/components/{Header,BackButton,Logo}.tsx` and `demo/pages/NotFoundPage.tsx`,
  `demo/main.tsx`, `demo/tailwind.css`, `demo/styles.css`, `demo/constants.ts`,
  `demo/pages/{LoginPage,ChartsPage,CronPage,ListModelPage,MathPage}.tsx`,
  `public/i18n/{en,pt}.json`, `vite.config.ts`, `README.md`,
  `workdocs/{1-Header,4-Description,5-HowToUse,6-Related}.md`,
  `tests/unit/{demo-shell,docs-consistency}.spec.tsx`,
  `tests/package/{check-demo-build,clean-consumer-builds}.mjs`,
  `workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md`,
  the 18 `workdocs/ai/specs/.history/<slug>/` moves.
- Spec version check: the R33 spec folder is untracked in git (`git ls-files
  workdocs/ai/specs/features/demo-and-release-close` = 0 files), so no prior
  committed version exists to diff; the `Approved` line in `plan.md:3` is
  present with the 2026-12-30 authorization.
- Code index: not used: no `.codegraph/` or `graphify-out/` index exists in this
  checkout. Callers checked by grep: `toReactRoutes`/`renderReactRoutes` in
  `src/lib/engine/routes.ts` (only consumer is `demo/App.tsx`); no remaining
  caller of the deleted `AppMenu`, `demo/components/{Header,BackButton,Logo}.tsx`
  or `demo/pages/NotFoundPage.tsx` (only the `demo-shell` spec asserts absence);
  `demo/components/RouteSync.tsx` is the only `setRouteSnapshot` caller in the
  repo (the R15 library gap, see Flagged decisions).

## Gate and proof reruns at the head

All commands run from the repository root, one heavy command at a time.

| Gate / proof | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0 |
| Type check | `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| Demo type check (C8) | `npx tsc --noEmit -p tsconfig.demo.json` | exit 0, `TypeScript: No errors found` |
| Demo shell (C1-C7, C9, C11, C12, C28) | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/demo-shell.spec.tsx` | 1 suite / 11 tests passed |
| Docs (C13-C16, C20, C22-C24) | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/docs-consistency.spec.ts` | 1 suite / 8 tests passed |
| Demo integration (C7) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/{cron,gantt,barcode,code-editor,dashboard-builder}-demo.spec.tsx tests/unit/components/list.spec.tsx` | 6 suites / 37 tests passed |
| Packaging (C21) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/for-react-declaration-resolution.spec.ts tests/integration/*-packaging.spec.ts` | 13 suites / 71 tests passed |
| S2 specs (C27) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx` | 5 suites / 45 tests passed |
| All tests (C25) | `npm run test:all` | 332 suites / 3539 tests passed |
| Library build + lib gate (C25) | `npm run build:prod && npm run test:lib` | exit 0 after one transient retry (see Notes), `test:lib OK — 15 esm, 14 cjs and 58 declared targets verified` |
| Circular | `npm run test:circular` | exit 0, no circular dependency |
| Program gate (C24) | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| Storybook (C25) | `npm run build-storybook` | exit 0, `Storybook build completed successfully` |
| Demo build (C10, C25) | `npm run build:demo && node tests/package/check-demo-build.mjs` | exit 0, `✓ built in 23.21s`, `demo build check OK`; marker counts in `dist-demo/assets/*.css`: `--dcf-control-height` 141, `.rounded-lg` 2, `.dcf-cron` 3, `.dcf-gantt` 131, `.dcf-shell` 36 |
| Playwright (C26) | `npm run playwright` | first run 65 passed / 8 failed (cold-compile timeouts, kanban/scrum beforeEach); immediate rerun `73 passed (13.0s)` |
| Clean consumer (C17-C20, C30) | `node tests/package/clean-consumer-builds.mjs` | exit 0 after one transient build retry: `clean consumer OK — 15 cases, 21 omitted optional peers`, `inventory OK — 3494 files, no forbidden paths`, `absent  ./agent`, `network: none - no npm install or registry access` |
| README regeneration (door 4) | `npx markdown-include ./workdocs/readme-md.json` then compare | `README.md` byte-identical to the regenerated output |
| C29 report grep | `grep "^## Tokens" && grep "implementer:" && grep "Visual check"` on `REPORT.md` | found in `workdocs/ai/specs/features/demo-and-release-close/REPORT.md` |
| Structural quality (supporting) | `code_quality_checker.py` on `demo/AppRoutes.ts`, `demo/components/RouteSync.tsx`, `tests/package` | scores 100/100/90 (A/A/A); only medium structural smells (`findRouteBranch` complexity 11, `linkNodeModules`/`writeConsumer` length) — notes |

## Criteria and doors

- Door 1 (route table and shell composition): `demo/AppRoutes.ts` declares the 22
  routes with the plan literals (paths, `loadComponent` lazy imports, old
  `AppMenu` icons and `menu.*` keys, `dashboard-builder.title` on
  `/dashboard-builder`, `home` -> `redirectTo: "/"`, `**` -> `DecafNotFound`,
  login `showMenu:false`/`showHeader:false`/`title:'menu.login'`, no `agent`
  route). `demo/App.tsx` renders `IonReactRouter > IonApp > DecafShell+RouteSync`
  with the `ShellModel` literal, no `BrowserRouter`, no old `.app-shell` chrome.
  Path normalization and `RouteSync` are the flagged deviations; judged
  acceptable (see Flagged decisions).
- Door 2 (`RouteSync`): returns `null`, reads `useLocation` + `useRgxServices`,
  walks the route branch, calls `menu.setRouteSnapshot` and `menu.setPageTitle`
  on mount and location change; login hides menu/header and `/` restores both
  (demo-shell test passes).
- Door 3 (Tailwind build and styling): `vite.config.ts` adds `tailwindcss()` from
  `@tailwindcss/vite` beside `unplugin-swc`; `demo/tailwind.css` is exactly
  `@import "../src/tailwind.css";` + `@source "./**/*.{ts,tsx}";`; `demo/main.tsx`
  imports `@ionic/react/css/{core,normalize,typography}.css`,
  `../src/assets/theme/overrides/ionic.css`, `./tailwind.css`, `./styles.css`
  (drops `@decaf-ts/styles`, `dashboard.component.css`, `charts.css`,
  `agent.css`), calls `setupDecafIonic`, keeps `registerDefaultComponents`,
  `RgxI18nProvider` and `TranslationGate`; `demo/styles.css` drops the listed
  selectors and `:root.has-dark-mode`, keeps `--app-*` and the page selectors,
  and adds no hard-coded colour (only the shell structural `@import`s and outlet
  rules). Marker check passed (see Notes on `.dcf-cron`).
- Door 4 (docs): `workdocs/{1-Header,4-Description,6-Related}.md` describe the
  current surface; `README.md` equals the regenerated output; subpath list
  matches `package.json` exports (`camera`, `scanner`, `terminal` present; no
  `agent`, no `builders`) and links existing entry READMEs; stale strings
  absent. `workdocs/5-HowToUse.md` was edited by R33 (flagged deviation, see
  below).
- Door 5 (clean consumer): `tests/package/clean-consumer-builds.mjs` read in
  full: ESM, Node stdlib only, no `npm install`, `spawnSync` for `build:prod`,
  `npm pack`, manifest inventory rejecting `src|tests|demo|workdocs|node_modules|
  .env*|.npmtoken|.token`, per-case temp dir with peer symlinks minus omitted
  optional peers, `tsc --noEmit` + `vite build`, exact report lines, temp dir
  removed in `finally`. `check-demo-build.mjs` checks the five markers and prints
  `demo build check OK`.
- Door 6 (removed chrome): deleted files absent; `AppMenu`/`IMenuItem` gone from
  `demo/constants.ts` with `AIVendors`/`AIFeatures` kept; `LoginPage.tsx` uses
  `DecafLogo`; `demo/layouts/Dashboard.ts`, `ModelBuilderPage.tsx`,
  `DashboardBuilderPage.tsx`, `demo/pages/dashboard-builder/demo-components.tsx`
  present; `AgentPage.tsx` removed by R17 (not R33); `demo-shell.spec` test names
  match `checks.md` and no test is skipped.
- Door 7 (archive): roadmap has 34 final statuses (R00 `done a985cd3`, R01 `done
  e2fdafa` — both shas resolve to commits in history; R18 `excluded - owner
  decision out of program`; `Out of the program` notes the R18 decision and
  deferred page-feature ports; R13-R17/R19-R33 `done pending-commit`). All 18
  moved folders are under `workdocs/ai/specs/.history/` and absent from
  `features/`; `features/` holds only `for-react-new-pattern-program/` and this
  row's own `demo-and-release-close/` (archived at the close step). Rows R22
  (`charts-echarts`) and R23 (`charts-apex`) have no spec folder anywhere in the
  tree (recorded as `-` in `ARCHIVE.md`).
- AC1-AC30: every criterion is proven by its named check above except the AC15
  literal deviation (note) and AC22/AC23 close-step items (`done <sha>` for R33
  and the R33 own-spec move), which the orchestrator applies at close.
- Regression test: `required` in `REPORT.md` and `plan.md`; every named guard is
  present and green (`demo-shell`, `docs-consistency`, demo-integration, packaging,
  S2, `test:all`).

## Flagged decisions judged

- Planner A-P2 (demo `RouteSync` instead of a caller in `DecafShell`): accepted.
  Uses the public `RgxMenuService` contract and keeps R33 inside `demo/`.
  Observation for the R15 owner: `RgxMenuService.setRouteSnapshot` still has no
  runtime caller in `src/lib`, and `toReactRoutes` emits relative paths that
  Ionic 9.1 `IonRouterOutlet` does not match (the demo maps them to absolute/`*`).
- Planner AC8 (fix the three demo type errors in-row): accepted; the sites
  (`CronPage.tsx`, `ListModelPage.tsx`, `MathPage.tsx`) call the R14/R20/R25
  component APIs; no library API change.
- Planner R00/R01 roadmap reconciliation: accepted; `a985cd3` and `e2fdafa`
  resolve.
- Planner R18 exclusion: accepted; roadmap and `Out of the program` record it.
- Planner R17 landed before R33: accepted; no `agent` route, `./agent` absent from
  the packed exports, `src/agent` deleted (R17 work in the tree).
- Implementer 5-HowToUse edit vs AC15: accepted with caveat. AC15 says the file
  stays unedited and a BUG is filed instead, while AC14 (README has no
  `@uiw/react-codemirror`) and AC16 (subpath list includes camera/scanner/terminal)
  cannot hold while the generator source keeps the stale text, and the R16 report
  explicitly deferred those sections to R33. The edit is consistent with AC14/AC16
  and the docs spec passes, but no `BUG-*.md` was opened as AC15's second clause
  asks; the owner should confirm the AC15 wording or accept the in-row fix.
- Implementer absolute demo route paths in `demo/App.tsx`: accepted; R15 owns
  `src/lib/engine/routes.ts` and AC1 fixes the route literals.
- Implementer `pt` catalog preload in `demo/main.tsx`: accepted; R15 language
  toggle does not fetch a missing catalog.
- Implementer demo outlet/transform CSS, `ChartsPage` stylesheet import and the
  vite icons-sprite plugin: accepted; demo-only, no library change.
- Implementer `done pending-commit` placeholders and plain `mv` archive: accepted;
  no commit was allowed in the row. The orchestrator must replace the placeholder
  with the closing sha and stage the archive with explicit paths.

## DOC FIXED

- `workdocs/ai/specs/features/demo-and-release-close/evidence/ARCHIVE.md:147-150`
  — the planned `git add` of the 18 `.history/<slug>` directories would have
  staged 341 untracked files, including 135 excluded prompt files and evidence
  screenshots (`IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md`, `prompt-frontend.md`,
  `evidence/*.png`), contradicting its own "Never stage" line and POLICY. Added
  `:(exclude)` pathspecs; `git add --dry-run` with the corrected command stages
  206 files and 0 prompt/screenshot files. `docs-consistency` and `npm run lint`
  rerun green after the edit.

## Notes (not refusing)

- `npm run build:prod` failed intermittently in this environment after heavy
  runs: once with `ENOENT ... lib/types/math/public-api.d.mts` (patchFiles) and
  once with `[fix-declaration-specifiers] 216 declaration specifier(s) still do
  not resolve` (`.stories.d.mts` files missing their sibling component `.d.mts`),
  and one `npm run test:lib` run right after the first build reported missing
  `lib/cjs/<entry>/index.cjs` artifacts. Five later consecutive `build:prod`
  runs and four `test:lib` runs passed, and a fresh `build:prod && test:lib`
  passed. The failing steps are `npx build-scripts` / `scripts/fix-declaration-specifiers.mjs`,
  neither touched by R33; this looks like pre-existing build-tooling flakiness,
  not a row defect. It also makes R33's new `clean-consumer-builds.mjs` gate
  flaky whenever its internal `npm run build:prod` hits the same race (it failed
  twice before passing). Worth an owner ticket on the build tooling.
- Playwright cold-cache flake reproduced (first run 8 timeouts, immediate rerun
  73/73), matching the implementer's documented deviation.
- `check-demo-build.mjs` `.dcf-cron` marker is satisfied by the legal marker
  comment in `demo/styles.css` (no compiled `.dcf-cron` selector exists; the cron
  components style through Tailwind utilities). The same marker-comment
  convention exists in `src/tailwind.lib.css`, so it is consistent, but the
  marker check does not prove a cron selector.
- `evidence/clean-consumer.md` records the implementer's tarball
  (`decaf-ts-for-react-0.0.1.tgz 3753379 bytes sha256=2f3b8084...`); a fresh
  rebuild packs `3753376 bytes sha256=3cddfdac...`. The tarball bytes are not
  reproducible across rebuilds, so the recorded hash is a point-in-time record,
  not a reproducer.
- `AGENTS.md` still lists `agent` in the `src/<entry>/` row (R00-owned). The plan's
  out-of-scope table asked R33 to record the staleness as a flag when observed;
  `REPORT.md` does not carry it. Recorded here for the R00/owner follow-up.
- R22 (`charts-echarts`) and R23 (`charts-apex`) are `done pending-commit` in the
  roadmap with no spec folder under `features/`, `.history/` or git history.
- `demo-shell.spec.tsx` mixes behavioral assertions with source-text assertions
  (`toContain("IonReactRouter")`, `vite.config.ts` regex, CSS selector text).
  The behavioral tests cover the route table, the `App` tree, `RouteSync` and the
  shell visibility; the text assertions are wiring guards, acceptable, but a
  future refactor of the source formatting would touch them.
- Sensitive data scan: `git diff` (excluding `src/agent` and `package-lock.json`),
  the untracked R33 files, `REPORT.md`, `evidence/` and the spec prompt files
  contain no credential, token, key, connection string, PII or client data; the
  only absolute paths are local repository paths in prompt/evidence files, a
  pattern already present in earlier archived rows.

## Token report

- reviewer: not available (this harness exposes no token counts)
