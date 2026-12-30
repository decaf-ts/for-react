# Demo rebuild and release close checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`; `npx tsc --noEmit -p tsconfig.demo.json`; `npm run build:prod`; `npm run test:lib`
Run demo-shell: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/demo-shell.spec.tsx`
Run docs: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/docs-consistency.spec.ts`
Run consumer: `node tests/package/clean-consumer-builds.mjs`
Run demo-build: `npm run build:demo && node tests/package/check-demo-build.mjs`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run demo-integration: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/cron-demo.spec.tsx tests/integration/gantt-demo.spec.tsx tests/integration/barcode-demo.spec.tsx tests/integration/code-editor-demo.spec.tsx tests/integration/dashboard-builder-demo.spec.tsx tests/unit/components/list.spec.tsx`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/for-react-declaration-resolution.spec.ts tests/integration/barcode-packaging.spec.ts tests/integration/calendar-packaging.spec.ts tests/integration/camera-packaging.spec.ts tests/integration/charts-packaging.spec.ts tests/integration/cron-packaging.spec.ts tests/integration/gantt-packaging.spec.ts tests/integration/kanban-packaging.spec.ts tests/integration/math-packaging.spec.ts tests/integration/scanner-packaging.spec.ts tests/integration/scrum-packaging.spec.ts tests/integration/storyboard-packaging.spec.ts tests/integration/terminal-packaging.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Plan: `workdocs/ai/specs/features/demo-and-release-close/plan.md`

30 checks in 5 slices · 7 one-way doors · 0 open, of which 0 block

Test files the row adds: `tests/unit/demo-shell.spec.tsx` (route table, shell composition, route snapshot sync,
Tailwind config, styles trim, catalog copy, accessibility; test names below are fixed),
`tests/unit/docs-consistency.spec.ts` (workdocs sources, README regeneration, R16-owned file, exports list, roadmap
reconciliation, `.history` archive, archive/consumer evidence; test names below are fixed),
`tests/package/clean-consumer-builds.mjs` (packed-tarball consumer script) and `tests/package/check-demo-build.mjs`
(`dist-demo` CSS marker checker). The docs-consistency spec resolves the R33 spec folder under
`workdocs/ai/specs/features/demo-and-release-close/` first and `workdocs/ai/specs/.history/demo-and-release-close/`
second, so it stays green after the row's own spec is archived.

## Checks

### S1 - Demo shell, routes and menu

**C1** - The demo route table declares the 22 routes with no agent route (AC 1)
Proof: run demo-shell | ✓ declares every demo route path plus the redirect and not-found route

**C2** - `toReactRoutes` keeps lazy page components, the redirect, `DecafNotFound`, menu metadata and titles (AC 2)
Proof: run demo-shell | ✓ transforms the demo route table with menu title and lazy elements

**C3** - Only the login route sets `showMenu: false` and `showHeader: false` (AC 3)
Proof: run demo-shell | ✓ marks only the login route showMenu false and showHeader false

**C4** - `App` composes `IonReactRouter`, `IonApp`, `DecafShell` and an `IonRouterOutlet` of rendered routes with no `BrowserRouter` (AC 4)
Proof: run demo-shell | ✓ composes IonReactRouter DecafShell and IonRouterOutlet with rendered routes

**C5** - `RouteSync` feeds `setRouteSnapshot` and `setPageTitle`, hiding menu and header on `/login` and restoring them elsewhere (AC 5)
Proof: run demo-shell | ✓ syncs the active route snapshot and hides the shell on login

**C6** - The old chrome files and `AppMenu` are removed while the kept pages and enums stay (AC 6)
Proof: run demo-shell | ✓ removes the old demo chrome and keeps the kept pages and enums

**C7** - Every Playwright and demo-integration path is preserved and the demo integration suites stay green (AC 7)
Proof: run demo-shell | ✓ keeps every Playwright and integration demo path
Proof: run demo-integration | PASS tests/integration/cron-demo.spec.tsx
Proof: run demo-integration | PASS tests/integration/gantt-demo.spec.tsx
Proof: run demo-integration | PASS tests/integration/barcode-demo.spec.tsx
Proof: run demo-integration | PASS tests/integration/code-editor-demo.spec.tsx
Proof: run demo-integration | PASS tests/integration/dashboard-builder-demo.spec.tsx
Proof: run demo-integration | PASS tests/unit/components/list.spec.tsx

**C8** - The demo type check exits 0 with the three call-site fixes (AC 8)
Proof: `npx tsc --noEmit -p tsconfig.demo.json`

### S2 - Demo Tailwind build, styling and copy

**C9** - `vite.config.ts`, `demo/tailwind.css` and `demo/main.tsx` wire the Tailwind demo build without the old stylesheet imports (AC 9)
Proof: run demo-shell | ✓ configures the Tailwind Vite plugin and the demo Tailwind entry

**C10** - The demo build emits compiled Tailwind utilities and theme markers (AC 10)
Proof: run demo-build | demo build check OK

**C11** - `demo/styles.css` drops the old shell selectors and keeps the demo page selectors (AC 11)
Proof: run demo-shell | ✓ trims the old shell styles and keeps the page selectors

**C12** - The demo catalogs replace the stale cron copy and define every referenced menu key (AC 12)
Proof: run demo-shell | ✓ updates the cron copy and the menu keys in both catalogs

### S3 - Documentation

**C13** - The root workdocs sources describe the current package surface (AC 13)
Proof: run docs | ✓ keeps the root workdocs sources current for the program surface

**C14** - `README.md` is regenerated from the workdocs sources with no template or stale API text (AC 14)
Proof: run docs | ✓ regenerates README from the workdocs sources without template or stale text

**C15** - `workdocs/5-HowToUse.md` stays R16-owned and any stale content is reported, not edited (AC 15)
Proof: run docs | ✓ leaves workdocs 5-HowToUse to R16 and reports any stale entry

**C16** - The README subpath list matches `package.json` exports and links existing entry READMEs (AC 16)
Proof: run docs | ✓ matches the README subpath list to the package exports

### S4 - Clean-consumer check

**C17** - The clean-consumer script builds, packs, extracts and runs `tsc` plus a Vite build per case (AC 17)
Proof: run consumer | clean consumer OK

**C18** - The packed tarball inventory contains only package metadata, README, LICENSE and `lib/**` (AC 18)
Proof: run consumer | inventory OK

**C19** - The root case builds without optional peers, every entry case builds with only its allowed peers, and `./agent` is absent (AC 19)
Proof: run consumer | ok  .  peers=none
Proof: run consumer | ok  ./code-editor  peers=@codemirror/*
Proof: run consumer | ok  ./gantt  peers=none
Proof: run consumer | ok  ./diagrams  peers=@decaf-ts/as-graph
Proof: run consumer | ok  ./barcode  peers=@bwip-js/browser
Proof: run consumer | ok  ./math  peers=mathlive
Proof: run consumer | ok  ./cron  peers=cronstrue
Proof: run consumer | ok  ./calendar  peers=date-fns,react-day-picker
Proof: run consumer | ok  ./camera  peers=none
Proof: run consumer | ok  ./scanner  peers=@zxing/browser,@zxing/library
Proof: run consumer | ok  ./kanban  peers=none
Proof: run consumer | ok  ./scrum  peers=none
Proof: run consumer | ok  ./storyboard  peers=none
Proof: run consumer | ok  ./charts  peers=@cortex-js/compute-engine,echarts
Proof: run consumer | ok  ./terminal  peers=@xterm/addon-fit,@xterm/xterm
Proof: run consumer | absent  ./agent

**C20** - The script prints the fixed report lines and `evidence/clean-consumer.md` records the run (AC 20)
Proof: run consumer | pack:
Proof: run docs | ✓ records the clean consumer evidence

**C21** - The existing packaging and declaration guards stay green after the build (AC 21)
Proof: run packaging | Test Suites: 13 passed

### S5 - Program archive and gates

**C22** - Every roadmap row has a final status, with R00/R01 reconciled and R18 recorded as excluded (AC 22)
Proof: run docs | ✓ reconciles every roadmap row status and records the R18 exclusion

**C23** - The finished specs are archived under `.history` leaving the program folder under `features` (AC 23)
Proof: run docs | ✓ archives the finished specs under history leaving the program folder

**C24** - The program gate passes after the archive and `evidence/ARCHIVE.md` records the table and outputs (AC 24)
Proof: run program | ok: 34 rows, 357 for-angular sources, 25 contracts
Proof: run docs | ✓ records the archive evidence

**C25** - All row gates pass (AC 25)
Proof: `npm run test:all && npm run test:circular && node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs && npm run build-storybook && npm run build:demo`

**C26** - The Playwright demo suites pass against the rebuilt demo (AC 26)
Proof: `npm run playwright`

**C27** - The five POLICY S2 specs stay green (AC 27)
Proof: run s2 | Test Suites: 5 passed, 5 total

**C28** - The shell exposes the named navigation and the content target replacing the skip link (AC 28)
Proof: run demo-shell | ✓ names the shell navigation and exposes the content target

**C29** - `REPORT.md` records the visual check, tokens and documented symbols (AC 29)
Proof: `for f in workdocs/ai/specs/features/demo-and-release-close/REPORT.md workdocs/ai/specs/.history/demo-and-release-close/REPORT.md; do [ -f "$f" ] && grep -q "^## Tokens" "$f" && grep -q "implementer:" "$f" && grep -q "Visual check" "$f" && exit 0; done; exit 1`

**C30** - The clean-consumer script is deterministic and network-free (AC 30)
Proof: run consumer | network: none - no npm install or registry access

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| demo routes (22) | `/` C1 · `/login` C1 · `/crud` C1 · `/fieldset` C1 · `/steps-form` C1 · `/model` C1 · `/list-model` C1 · `/model-builder` C1 · `/dashboard-builder` C1 · `/components` C1 · `/code-editor` C1 · `/barcode` C1 · `/math` C1 · `/cron` C1 · `/gantt` C1 · `/calendar` C1 · `/kanban` C1 · `/scrum` C1 · `/storyboard` C1 · `/charts` C1 · `/home` C1 · `**` C1 | - |
| removed old demo chrome (5) | Header.tsx C6 · BackButton.tsx C6 · Logo.tsx C6 · NotFoundPage.tsx C6 · AppMenu C6 | - |
| kept demo pieces (4) | Dashboard.ts C6 · ModelBuilderPage.tsx C6 · DashboardBuilderPage.tsx C6 · constants enums C6 | - |
| demo i18n catalogs (2) | en.json C12 · pt.json C12 | - |
| demo Tailwind inputs (4) | vite.config.ts C9 · demo/tailwind.css C9 · demo/main.tsx C9 · demo/styles.css C11 | - |
| compiled demo CSS markers (5) | --dcf-control-height C10 · .rounded-lg C10 · .dcf-cron C10 · .dcf-gantt C10 · .dcf-shell C10 | - |
| root docs sources (4) | workdocs/1-Header.md C13 · workdocs/4-Description.md C13 · workdocs/6-Related.md C13 · README.md C14 | - |
| deferred docs owner (1) | workdocs/5-HowToUse.md C15 | - |
| package entries (15) | . C16 · code-editor C16 · gantt C16 · diagrams C16 · barcode C16 · math C16 · cron C16 · calendar C16 · camera C16 · scanner C16 · kanban C16 · scrum C16 · storyboard C16 · charts C16 · terminal C16 | - |
| consumer cases (15) | `.` C19 · ./code-editor C19 · ./gantt C19 · ./diagrams C19 · ./barcode C19 · ./math C19 · ./cron C19 · ./calendar C19 · ./camera C19 · ./scanner C19 · ./kanban C19 · ./scrum C19 · ./storyboard C19 · ./charts C19 · ./terminal C19 | - |
| consumer absent entry (1) | ./agent C19 | - |
| consumer tarball exclusions (7) | src C18 · tests C18 · demo C18 · workdocs C18 · node_modules C18 · .env* C18 · .npmtoken/.token C18 | - |
| clean-consumer procedure steps (2) | build and pack C17 · fresh consumer tsc and vite build C17 | - |
| roadmap rows (34) | R00 C22 · R01 C22 · R02 C22 · R03 C22 · R04 C22 · R05 C22 · R06 C22 · R07 C22 · R08 C22 · R09 C22 · R10 C22 · R11 C22 · R12 C22 · R13 C22 · R14 C22 · R15 C22 · R16 C22 · R17 C22 · R18 C22 · R19 C22 · R20 C22 · R21 C22 · R22 C22 · R23 C22 · R24 C22 · R25 C22 · R26 C22 · R27 C22 · R28 C22 · R29 C22 · R30 C22 · R31 C22 · R32 C22 · R33 C22 | - |
| archived spec folders (18) | react-engine-core C23 · crud C23 · lists-and-tables C23 · routes-page-shell C23 · barcode C23 · math C23 · code-editor C23 · calendar C23 · cron C23 · kanban C23 · scrum C23 · gantt C23 · storyboard C23 · camera C23 · scanner C23 · terminal C23 · lib-close C23 · demo-and-release-close C23 | - |
| row gates (10) | lint C25 · tsc C25 · demo tsc C8 · test:all C25 · build:prod C25 · test:lib C25 · circular C25 · check-program C24 · storybook C25 · build:demo C25 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C27 · security-f3-url-allowlist C27 · barcode-sink-gate C27 · fa1-empty-state-xss C27 · fa2-svg-sanitizer C27 | - |
| demo integration suites (6) | cron-demo C7 · gantt-demo C7 · barcode-demo C7 · code-editor-demo C7 · dashboard-builder-demo C7 · list.spec.tsx C7 | - |
| Playwright demo paths (5) | /charts C26 · /dashboard-builder C26 · /kanban C26 · /scrum C26 · /storyboard C26 | - |
| shell states (4) | login hidden chrome C5 · not-found C2 · nav landmarks C28 · light/dark palette C29 | - |
| new proof files (4) | demo-shell.spec.tsx C1 · docs-consistency.spec.ts C13 · clean-consumer-builds.mjs C17 · check-demo-build.mjs C10 | - |
| evidence records (2) | evidence/ARCHIVE.md C24 · evidence/clean-consumer.md C20 | - |
| flagged decisions (3) | RouteSync C5 · R18 exclusion C22 · 5-HowToUse ownership C15 | - |

## Swept

- validation: C18, C19, C12
- failure modes: C19, C2
- idempotency: C17, C24
- authorization: n/a - the demo and release checks carry no access policy; the shell visibility flags are C3 and C5
- concurrency: n/a - the clean-consumer script isolates each case in its own temp directory (C17) and the row runs one heavy command at a time
- data lifecycle: n/a - no stored schema or data changes; the demo localStorage dashboard-builder composition is untouched (C6)
- dependency failure: C19, C30
- state transitions: C5, C1
- observability: C5, C29

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates at `d42839210fd30e6b0f590e90489b445699e421cd` with uncommitted R13-R32 work (`evidence/baseline-gates.md`); reference delta on the R33 paths recorded (`evidence/reference-delta.md`); shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
