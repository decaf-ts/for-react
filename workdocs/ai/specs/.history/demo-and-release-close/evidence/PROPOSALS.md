# Shape proposals - R33 demo-and-release-close

Written before the criteria, per the `skt-teams` playbook README ("Fix proposals: the planner writes three fixed
lenses"). Each fork lists the three lenses; the judgment lives in `REPORT.md` `## Decision`.

## Fork A - how the demo routes reach the shell and its chrome flags

- **A-P1 minimal and local:** keep `BrowserRouter`/`Routes` or a `Routes` table inside `App`; render the sidebar and
  header with local visibility state keyed on `location.pathname === "/login"`; never call
  `RgxMenuService.setRouteSnapshot`. Where it changes: `demo/App.tsx` only. Blast radius: demo. Pros: fewest lines.
  Cons: ignores `DecafShell`/`DecafIMenu`/`DecafHeader` and the route table's `showMenu`/`showHeader` metadata (the
  row's whole point), duplicates shell chrome. Risk: fails AC1-AC5.
- **A-P2 at the boundary:** `demo/AppRoutes.ts` declares the 22 routes as `@uiroutes`/`@uipage` (or the plain
  `IDcfUiRouteConfig[]` array) and `toReactRoutes` turns them into `IRgxRouteObject[]`; `App` wraps `DecafShell` in
  `IonReactRouter` (`@ionic/react-router`), feeds `routes` to the shell and
  `main={<IonRouterOutlet>{renderReactRoutes(routes)}</IonRouterOutlet>}`; `RouteSync` (a tiny component inside the
  router) reads `useLocation()`, finds the leaf route and calls `RgxMenuService.setRouteSnapshot({ data, params })`
  plus `setPageTitle(translate(titleKey))`. Where it changes: `demo/AppRoutes.ts`, `demo/App.tsx`,
  `demo/components/RouteSync.tsx`, `demo/main.tsx`. Blast radius: demo. Pros: uses the shipped R15 engine and
  services, one route table, the login route's flags work through the service. Cons: one demo helper (`RouteSync`)
  duplicates the router-event subscription the Angular library does internally. Risk: low.
- **A-P3 structural:** add the route-snapshot subscription inside `DecafShell` or `RgxMenuService` (watch
  router state via `useInRouterContext`/`useRoutes`/`IonRouterOutlet` events) in `src/lib`, so every host gets it.
  Where it changes: `src/lib/components/structure/shell/DecafShell.tsx` or `src/lib/services/RgxMenuService.ts` and
  their specs. Blast radius: R15 library, every shell host. Pros: closes the gap for all consumers. Cons: edits
  R15-owned code outside the R33 scope and `scopes.json` target (`demo/`), needs a new contract spec and R15 review;
  R16 owns the library close. Risk: medium.

## Fork B - demo Tailwind build

- **B-P1 minimal and local:** import the precompiled `src/assets/core.css` (or the built `@decaf-ts/for-react/styles.css`)
  in `demo/main.tsx`. Where it changes: `demo/main.tsx`. Pros: no Vite plugin change. Cons: the prebuilt CSS excludes
  `demo/` sources (`@source not "../demo"`), so demo-only classes (`dcf-cron`, page classes) stay missing; bug
  reproduces. Risk: fails AC10.
- **B-P2 at the boundary:** add `tailwindcss()` from `@tailwindcss/vite` to `vite.config.ts` (the plugin already in
  `.storybook/main.ts:25`), create `demo/tailwind.css` with `@import "../src/tailwind.css";` and
  `@source "./**/*.{ts,tsx}";`, import it in `demo/main.tsx` before `./styles.css`, and drop the legacy stylesheet
  imports. Where it changes: `vite.config.ts`, `demo/tailwind.css`, `demo/main.tsx`. Blast radius: demo build.
  Pros: one theme definition; compiles the same tokens as Storybook plus demo sources; no new dependency
  (`@tailwindcss/vite` already in devDependencies). Cons: `vite.config.ts` is shared with the library demo build.
  Risk: low.
- **B-P3 structural:** move the theme and `@source` rules into a shared Tailwind config consumed by both Storybook
  and the demo (a second entry). Where it changes: `src/tailwind.css`, `.storybook/vite config`, new root config.
  Blast radius: library CSS build and Storybook. Pros: one config reused. Cons: changes R05/R07 styling outputs and
  library CSS bytes for no R33 need. Risk: medium.

## Fork C - clean-consumer verification

- **C-P1 minimal and local:** a Jest/Vitest spec importing the source subpaths and asserting the barrel exports.
  Where it changes: `tests/unit/*.spec.ts`. Pros: fast Jest run. Cons: imports `src/`, never proves `lib/`, packed
  `exports`, declaration resolution or that optional peers can be omitted. Risk: fails AC17-AC19.
- **C-P2 at the boundary:** a Node ESM script `tests/package/clean-consumer-builds.mjs` that runs `npm run build:prod`,
  `npm pack --pack-destination <tmp>`, inspects the tarball inventory with `npm pack --dry-run --json`, extracts the
  tarball into a fresh consumer tree under the OS temp dir, links the repo `node_modules` entries except the optional
  peers omitted for the case, writes a consumer `main.tsx`/`tsconfig.json`/`vite.config.mjs` (unplugin-swc legacy
  decorators like `vite.config.ts`), and runs `tsc --noEmit` and `vite build` per case. Mirrors
  `../for-angular/tests/package/clean-consumer-builds.cjs`. Where it changes: `tests/package/clean-consumer-builds.mjs`
  and `evidence/clean-consumer.md`. Blast radius: a new test asset, read-only over the package. Pros: offline,
  deterministic, proves the packed artifact and each subpath's peer set; no install. Cons: slower (one build per
  case) and needs `npm pack` (local, no network). Risk: low.
- **C-P3 structural:** add a consumer workspace package with its own install step and a CI job. Where it changes:
  workspace manifests, lockfile, CI config. Blast radius: whole repo dependency graph. Pros: reusable. Cons: requires
  install/lockfile changes forbidden by the program rules (no dependency changes, no installs in a row). Risk: high.

## Fork D - root docs update

- **D-P1 minimal and local:** hand-edit `README.md` and add a test comparing README text to exports. Where it
  changes: `README.md`. Pros: one file. Cons: breaks the workspace rule that `README.md` is generated from
  `workdocs/` (`workdocs/readme-md.json`); next regeneration drops the edits. Risk: medium.
- **D-P2 at the boundary:** edit the sources `workdocs/1-Header.md`, `workdocs/4-Description.md`,
  `workdocs/6-Related.md` and regenerate `README.md` with `npx markdown-include ./workdocs/readme-md.json`; leave
  R16-owned `workdocs/5-HowToUse.md` untouched and flag its stale entries; docs-consistency spec checks the
  generated README, the sources, the exports list and the R16 ownership. Where it changes: three workdocs sources,
  generated `README.md`, `tests/unit/docs-consistency.spec.ts`. Pros: follows the generator contract; idempotent
  regeneration. Cons: depends on `markdown-include` being installed (it is, in `node_modules`). Risk: low.
- **D-P3 structural:** rewrite `workdocs/5-HowToUse.md` and every README section in this row. Where it changes:
  `workdocs/5-HowToUse.md` and entry READMEs. Blast radius: R16-owned file. Pros: fixes all stale text now. Cons:
  collides with R16 and the row scope excludes it. Risk: medium.

## Fork E - program archive

- **E-P1 minimal and local:** record the archive status in `evidence/ARCHIVE.md` but leave specs under
  `workdocs/ai/specs/features/`. Where it changes: one evidence file. Pros: no moves. Cons: the program folder never
  closes; `check-program.mjs` / owner expects `.history/`. Risk: fails AC23.
- **E-P2 at the boundary:** in S5, `git mv` the 17 finished spec folders (R01 program spec stays `react-engine-core`
  and the program folder stays `for-react-new-pattern-program`) into `workdocs/ai/specs/.history/<slug>`; reconcile
  every roadmap row status (R00/R01 real closing shas, R18 `excluded - owner decision out of program`, R33
  `done <sha>` at close), append the R18 exclusion and deferred page ports to the roadmap's out-of-program section,
  and record commands/outputs in `evidence/ARCHIVE.md`. Where it changes: `workdocs/ai/specs/` tree and
  `roadmap.md`. Pros: matches R02-R12 archive precedent (`4cc6fe0`), one reversible commit per slice. Cons: test
  paths in docs-consistency spec must resolve the R33 folder in both `features/` and `.history/`. Risk: low.
- **E-P3 structural:** delete archived specs and rebuild roadmap from the git log. Where it changes: many paths.
  Pros: clean tree. Cons: loses the owner's audit trail and the evidence history; not the precedent. Risk: high.
