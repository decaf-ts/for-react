# Report: Lane C (for-react parity)

Date: 2026-12-31
Branch: `DECAF-895_newForReact`
Prompt: ai-memory `prompts/fr-parity-lanes.md` (page_id `01a2ce24-f955-7082-b4af-c8aa6c1ddb57`, not
truncated), base task `prompts/fr-parity-rest-s1.md` and `prompts/fr-parity-rest-s1-addendum.md`.
Scope: `src/kanban`, `src/scrum`, `src/storyboard`, `src/camera`, `src/scanner`, `src/terminal`,
`src/diagrams` (never graph), model/dashboard builders outside `src/lib`, and `ascii` +
`ascii-banner` (to be ported) with their demo pages.

Reference: `../for-angular` (read-only). Servers 8110 (Angular demo) and 8111 (React demo) were
reused untouched. Own Storybook on 6023 was started and stopped at the end. No push, no install.

## Coverage table

| Row | Compared (how) | Difference found | Fix commit | State |
| --- | --- | --- | --- | --- |
| `ascii` + `ascii-banner` (missing) | Ported as `./ascii`, `./ascii-core`, `./ascii-kit`; demo `/features/ascii` vs Angular `/features/ascii` screenshots 1280 light + dark; Jest spec 10 cases; Angular Storybook 6007 has no ascii stories (older build), so story parity rests on the shared fixtures and the demo page side by side | Missing in for-react. Ported: pieces (246), `mount`/`svg`/`width`/`library`/`upstream`, kit, banner builder, `DecafAscii` and `DecafAsciiBanner` React components, `registerAsciiComponents()`, theme override, lazily loaded names, `mono`, `fps`, dark palette, entry/component READMEs, stories in `Libraries/Ascii/*`, demo page + route + `asciiPage.*` i18n. Page layout and canvas/pre output match Angular light and dark (only animation frame timing differs). Angular's 23 vitest specs were not ported; a 10-case Jest spec covers the component contract plus the CSS regression checks | `06449d3` | done |
| `kanban` | Story pairs on React 6023 vs Angular 6007 (default, empty, loading, error, wip limit, filtered, caller classes, dark): computed-style probe + screenshots; demo `/kanban` vs `/features/kanban` light | Dark-mode stories rendered light (no dark decorator, unlike Angular `darkStory`); fixed. Remaining probe diffs are framework DOM (`dcf-kanban-card__handle`, `dcf-icon-root`, `cdk-drop-list` markers) and story fixture columns; look matches. Visual/story parity only: the demo still uses its hand-written React page, not the Angular model/handler route; route parity is deferred (TICKET-31-12-2026-02) | `81340fd` | done (visual/story); route parity deferred — TICKET-31-12-2026-02 |
| `scrum` | Story pairs (backlog, sprint board, sprint selector, dark) + demo `/scrum` vs `/features/scrum` light; computed-style probe + screenshots | Dark-mode stories rendered light; fixed. Sprint board default fixture has 3 columns on React vs 4 on Angular (story args, not component). DOM marker diffs same as kanban. Visual/story parity only: the demo still uses its hand-written React page, not the Angular model/handler route; route parity is deferred (TICKET-31-12-2026-02) | `81340fd` | done (visual/story); route parity deferred — TICKET-31-12-2026-02 |
| `storyboard` | Story pairs (placements, auto-start, dark) + demo `/storyboard` vs `/features/storyboard` light; computed-style probe | `target--focused` computed style differs only because the React story target button carries its own classes; theme strings carry the Angular SCSS equivalents (`rounded-lg` = 0.5rem, outline 2px/offset 2px); theme parity spec passes. Visual/story parity only: the demo still uses its hand-written React page, not the Angular model/handler route; route parity is deferred (TICKET-31-12-2026-02) | — | done (visual/story); route parity deferred — TICKET-31-12-2026-02 |
| `camera` | Story pairs (default, fullscreen, dark); computed-style probe | Identical geometry; Angular host carries the dark class the React root carries. No change | — | done |
| `scanner` | Story pairs (default, fullscreen, dark); computed-style probe | Identical geometry and tokens (dialog 600 wide, toolbar 44, frame); error text differs only by story fixtures | — | done |
| `terminal` approval, question, surface | Story pairs light + dark; computed-style probe | Look matches (story fixtures differ in copy). `DecafButton` computed `display: flex` vs Angular `inline-flex` is `src/lib/components/button` (lane A scope), not changed here | — | done |
| `terminal` emulator | Story pair default light; DOM probe | React story passed `h-72` while the root has `h-full` (percentage of an auto parent), and the Storybook preview never loaded `src/terminal/terminal.css`; after loading it, `[data-terminal-emulator] { display: block }` overrode the root's flex column and the grid grew to 5858 px. Fixed: story wraps in `h-72 w-full` like Angular, preview imports the terminal stylesheet, root rule keeps `min-width`/`height` only. Now 1168 x 288 / xterm 270 high, helper textarea hidden, matching Angular | `9378e74` | done |
| dashboard builder (outside `src/lib`) | Demo `/dashboard-builder` vs `/builders/dashboard` light; source comparison | **Not ported.** React still renders the legacy `RgxDashboard` (`src/lib/components/dashboard`) in the demo page; for-angular `src/builders/dashboard` is the GridStack-powered `ngx-decaf-builder-dashboard` with palette/settings panels, drag/resize, tile delete confirm, view/edit modes, 10 stories. **Blocker:** it depends on `gridstack` (for-angular optional peer `^14.0.0`), which is not installed in for-react and installs are forbidden (`package.json` has no `gridstack`; `node_modules/gridstack` absent) | — | missing (blocked by missing `gridstack` dependency) |
| model builder (outside `src/lib`) | Demo `/model-builder` vs `/builders/model` light; source comparison | **Not ported.** React still renders the legacy `RgxModelBuilder` (`src/lib/components/model-builder`); for-angular `src/builders/model` (`ngx-decaf-model-builder`, 1933 TS + 1077 HTML + 1314 theme lines) has model settings, property editor, live preview and 5 stories. No new dependency blocks it (uses existing `@decaf-ts/*` packages and React components; Ionic reorder maps to a React list); not finished in this run | — | missing (left for next run) |
| `src/diagrams` | Source inventory | React `src/diagrams` is the graph editor (`@xyflow/react`, same surface as for-angular `src/diagrams/components/graph` + `structured-output.ts`); graph is excluded by AD-010 and the lane rule "never graph". Angular `/features/diagrams` is a graph preview page; the React menu keeps the for-angular-verbatim `/features/diagrams` entry with no page | — | out of scope (graph) |
| demo pages camera / scanner / terminal | Route inventory | for-angular has no demo routes/pages for them either (Storybook stories only); parity holds via the stories above | — | n/a |
| `ascii-core` / `ascii-kit` upstream specs | Source inventory | 23 for-angular vitest spec files were not ported; runtime modules are byte copies and load through the built esm/cjs entries (`test:lib` exercises both) | — | partial (specs not ported) |

## Commits

- `06449d3` feat(ascii): port the ascii, ascii-core and ascii-kit entries with the React components
  and demo page (also: `package.json` exports, `eslint.config.js` override for the vendored
  upstream files, `public/i18n/{en,pt}.json` `asciiPage` keys, README subpath list,
  `demo/AppRoutes.ts` + `demo/App.tsx` menu path, generated `core.css` / theme stack).
- `81340fd` fix(kanban,scrum): force the dark palette in the dark mode stories.
  **Note:** this commit also carried lane B's already-staged deletion of `demo/pages/BarcodePage.tsx`
  because the shared index had it staged when `git commit` ran (message is otherwise lane C's). The
  file is lane B's in-progress move to `demo/models/BarcodePageModel.ts`; it was not edited here.
  Later lane C commits used a private index (`GIT_INDEX_FILE`) to avoid touching other lanes' staged
  state.
- `da9e3d3` test(demo): cover the ascii route and menu entry in the demo shell spec.
- `9378e74` fix(terminal): keep the emulator flex root and load the terminal stylesheet in Storybook
  (with a CSS regression assertion in `tests/unit/terminal-entry.spec.tsx`).

## Gates

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 1 on **other lanes' files only**: `demo/handlers/CronSelectorHandler.ts` (`_value` unused, lane B) and `skills/decaf-react-ui/scripts/build.mjs` (`sourceFile` unused, skills writer). All lane C files pass (`npx eslint src/ascii src/ascii-core src/ascii-kit src/kanban src/scrum src/terminal tests/unit/components/ascii.spec.tsx tests/unit/terminal-entry.spec.tsx demo/pages/AsciiPage.tsx eslint.config.js` → 0 issues) |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | run at 19:33: 339/341 suites pass (3654/3659 tests). Failing: `tests/integration/barcode-demo.spec.tsx` (lane B's in-progress `BarcodePage` removal — imports the deleted page) and `tests/unit/demo-shell.spec.tsx` (the new ascii route changed the route count; fixed in `da9e3d3`, spec rerun 30/30 with `docs-consistency.spec.ts`). Ascii spec: 10/10; `terminal-entry.spec.tsx`: 8/8 |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 18 esm, 17 cjs, 70 declared targets (includes `./ascii`, `./ascii-core`, `./ascii-kit`) |
| `npm run test:circular` | exit 0 |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | **pre-existing red**: files owned by 0 rows include earlier rows (`dialog`, `dialog-section`, `context-menu`, `skeleton`) and the new `src/ascii/**` files (the program roadmap has no ascii row). Reported, not worked around |

No push, no install, no screenshots committed; React demo 8111 and Angular 8110 were reused and left
running; own Storybook 6023 was stopped.

## Left for the next run (lane C)

1. Port `src/builders` (outside `src/lib`) from for-angular: `dashboard` (`ngx-decaf-builder-dashboard`,
   types/utils/catalog service/theme/stories) and `model` (`ngx-decaf-model-builder`, theme/stories),
   `./builders` export, demo pages rebuilt on the new components, i18n already present
   (`component.dashboard.*`, `component.model_builder.*`).
   - Dashboard builder needs `gridstack` (`^14.0.0`, for-angular optional peer): owner must approve
     the dependency and run the install before porting, or accept a non-GridStack React engine.
   - Model builder has no new dependency but is ~4300 lines (TS + template + theme) with its live
     preview through `DecafRenderer`.
2. Optional: port the 23 ascii vitest specs (core/kit/mount/svg/banner) to Jest.
3. Lane C follow-up: the `menu.features.diagrams` catalog entry has no React page (graph, AD-010).

STATUS: PARTIAL - builders (dashboard + model) still legacy in src/lib, not ported to src/builders; dashboard builder blocked by the missing gridstack dependency; ascii-core/ascii-kit vitest specs not ported

## RUN2 (2026-12-31)

Prompt: finish lane C — port the model builder into `src/builders` as in for-angular (lane C owns the
legacy builder files under `src/lib`; lane A was told not to touch them) and port the
`ascii-core`/`ascii-kit` specs. The dashboard builder waits for the owner decision on installing
`gridstack` (nothing installed), same shared-checkout rules, appended here with the final
`RUN2:` line.

### Coverage table (RUN2)

| Row | Compared (how) | Difference found | Fix commit | State |
| --- | --- | --- | --- | --- |
| model builder (`src/builders/model`) | Ported from for-angular `src/builders/model` (`DcfModelBuilderComponent`: 1933 TS + 1077 HTML + 1314 theme) to React `DecafModelBuilder`; demo `/model-builder` vs Angular `/builders/model` screenshots 1280 light + dark in the default and Example-loaded states; live preview built with the User example and rendered through `DecafRenderer`; 13-case Jest spec `tests/unit/builders/model-builder.spec.tsx`; story parity (`Default`, `BlacklistedSections`, `SavedDefinition`, `LivePreview`, `ThemeOverride`, `DarkMode`) | Model builder existed only as the legacy `RgxModelBuilder` in `src/lib`. Ported as a React 19 function component in the `./builders` secondary entry: props mirror the Angular inputs (`theme`, `preview` default true, `flavour`, `blacklist`, `inputModelConstructor`, `inputModel`, `structuredOutputMode`, `definition`), outputs map to `onStructuredOutputChange`, `onModelBuild`, `onChildErrors`; theme class strings copied byte for byte (`modelBuilderTheme`, asserted against the Angular source in the spec); metadata helpers in `model-builder.helpers.ts`; nested-builder detection through `ModelBuilderParentContext` (React replacement for the `MODEL_BUILDER_PARENT` DI token); Ionic `IonReorderGroup`/`IonReorder` reorder plus ArrowUp/Down; per-grid-item wrappers reproduce the Angular field layout because React form controls render label and control as siblings; `DecafAddProperties`, `DecafRenderer`, `Decaf*` form controls, t() keys already in both catalogs. Packaging: `./builders` export in `package.json`, README + `workdocs/5-HowToUse.md` subpath bullet, `registerBuilderComponents()` (`ngx-decaf-model-builder`, display), entry and component READMEs, stories, spec. Legacy `src/lib/components/model-builder/RgxModelBuilder.tsx` and its root export/default registration removed in RUN2 (`lib-close`, `surface`, `rendering`, `components`, `docs-consistency`, `test-lib` root baseline updated) — reversed in RUN3 (review H1): the legacy component is restored as a deprecated compatibility surface and `registerBuilderComponents()` overrides its default tag registration; demo page rebuilt on `DecafModelBuilder preview`; demo `main.tsx` calls `registerBuilderComponents()`; legacy demo `public/i18n/{en,pt}.json` `component.model_builder` overrides removed so the full library catalog shows ("Live Preview", full empty-state copy) | `2c5b8bf` | done |
| `ascii-kit` upstream specs | Ported the 16 upstream vitest spec files under `src/ascii-kit/kit` (12 kit + 4 recipes) to Jest under `tests/unit/ascii-kit/kit/**`; imports rewritten to the local `src/ascii*` modules; vitest head replaced by Jest assertions; `eslint.config.js` override for the vendored test style; full run: 16 suites, 496 passed, 26 skipped (same upstream skips; the `SKIPPED.md` file was missing at RUN2 time and added in RUN3 review L1 fix) | Runtime modules were already byte copies; specs were missing. No `ascii-core` spec files exist upstream | `ebe157d` | done |
| dashboard builder (`src/builders/dashboard`) | Not started | Still blocked by the missing `gridstack` optional peer (`^14.0.0`); waiting for the owner decision — nothing installed | — | blocked (owner decision) |
| terminal / Storybook lane C files | Discovered lane A commit `15cdb04` had reverted lane C's terminal emulator story frame, `.storybook/preview.ts` terminal stylesheet import, `terminal.css` root rule and the ascii route/terminal CSS assertions in HEAD while the working tree still held them | Re-committed the same five files (`047755b`) | `047755b` | done |

### Gates (RUN2)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 1 on **other lane's file only**: `skills/decaf-react-ui/scripts/build.mjs` (`sourceFile` unused, skills writer). Scoped lint of lane C files (`src/builders`, `tests/unit/builders`, `tests/unit/ascii-kit`, `demo/pages/ModelBuilderPage.tsx`, `src/lib/components/register-defaults.ts`, `src/lib/components/index.ts`) → 0 issues |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | 358/359 suites, 4178/4206 tests, 26 skipped; only `tests/unit/demo-shell.spec.tsx` failed (2 tests) because lane B's in-progress gantt model route was on disk (confirmed in `REVIEW-lane-c.md` section N); not lane C |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 19 esm, 18 cjs and 74 declared targets verified (includes `./builders`) |
| `npm run test:circular` | exit 0 |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | **pre-existing red**: 306 `owned by 0 rows` entries (`src/ascii*` pieces/kit and earlier rows' `dialog`, `dialog-section`, `context-menu`, `skeleton`); `src/builders/**` is owned by R18 and produces no error. Reported, not worked around |

Visual check: React demo `/model-builder` (8111) vs Angular `/builders/model` (8110), 1280 wide, light
and dark, default and Example states — layout, copy, controls, badges and preview match (the React
preview renders the built CRUD form). Screenshots were kept in the job temp dir, not committed.
No push, no install, no servers stopped (8110/8111 reused untouched); the Playwright session was
closed.

### `06449d3` incidental `demo/App.tsx` change (review L1)

Commit `06449d3` also changed `withPageShell` to skip wrapping routes whose `resolve.modelName` is a
function. Those are the default-page model routes: their lazy loader renders the library
`DecafPage`, which carries its own Ionic page and card frame, so wrapping them in the demo
`PageShell` would double the frame. The change was made alongside the ascii route work because the
route/menu and model-route parity checks exercised the same route table; it is not ascii-related
and is documented here per review L1.

### Left after RUN2

- Dashboard builder (`src/builders/dashboard`, `ngx-decaf-builder-dashboard`) waits for the owner's
  decision on installing `gridstack`; nothing was installed or stubbed.
- `src/ascii/` own upstream specs (mount, width, basketball, parity, public-api, components) remain
  unported; RUN2 asked for the `ascii-core`/`ascii-kit` specs and `ascii-core` has no spec files.

RUN2: DONE

## RUN3 (2026-12-31)

Prompt: fix all findings in `workdocs/ai/specs/angular-parity/REVIEW-lane-c.md` (dashboard builder
still waits for the owner; install nothing), same shared-checkout rules.

### Findings resolved

| Finding | Fix |
| --- | --- |
| H1 root API break / roadmap conflict | Restored `src/lib/components/model-builder/RgxModelBuilder.tsx` (with `@deprecated` JSDoc), its root export in `src/lib/components/index.ts`, default `ngx-decaf-model-builder` registration in `register-defaults.ts`, and the root baseline entries in `scripts/test-lib.mjs`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, `tests/unit/lib-close.spec.ts`, `tests/unit/components.spec.tsx`, `tests/unit/rgx-model-builder.spec.tsx`. `registerBuilderComponents()` keeps the `./builders` tag but passes `override: true`, replacing the legacy default registration (updated `tests/unit/builders/model-builder.spec.tsx` and `src/builders/README.md`). `roadmap.md` R18 is now `partial - owner reversed for model builder (RUN2); dashboard blocked on gridstack owner decision` and the out-of-program paragraph records the RUN2 reversal for the model builder only; `tests/unit/docs-consistency.spec.ts` asserts the new text. `workdocs/5-HowToUse.md` + regenerated `README.md` describe the `./builders` entry and the deprecated legacy root component |
| M1 kanban/scrum/storyboard routes | Deferred (porting the ~174/454/267-line Angular handlers is out of this fix run): opened `workdocs/ai/artifacts/TICKET-31-12-2026-02-kanban-scrum-storyboard-demo-pages-on-model-routes.md` and corrected the three coverage rows in this report to `done (visual/story); route parity deferred` |
| M2 ascii route path | Demo route and menu entry restored to `features/ascii` (`demo/AppRoutes.ts`, `demo/App.tsx`), `tests/unit/demo-shell.spec.tsx` assertions updated, and the RUN1 coverage row corrected. Verified `/features/ascii` renders the ASCII art page on 8111 |
| M3 Build button width | The Angular `ngx-decaf-button` host wraps its inner button in a content-sized `div`, so the button renders at content width inside the full-width flex column. React `DecafButton` renders its `<button>` directly as a flex child; the Build button now carries `className="self-start"` and no `expand="block"`. Measured at 1280: React `x=322 y=733 140.703125x36`, Angular `x=322 y=733 140.703125x36` (exact match). Gotcha recorded in `src/builders/model/README.md` |
| M4 stale lane-owned docs | Updated `workdocs/5-HowToUse.md`, regenerated `README.md` and `src/builders/README.md`; opened `workdocs/ai/artifacts/TICKET-31-12-2026-03-skills-docs-stale-after-builders-entry.md` for the skills writer (`workdocs/ai/skills/**`, `skills/decaf-react-ui/**`) |
| L1 report and spec hygiene | Replaced the RUN2 `test:all` placeholder with the review's result; documented the `06449d3` `withPageShell` change (skip wrapping default-page model routes whose `resolve.modelName` is a function because `DecafPage` carries its own frame); added `src/ascii/parity/SKIPPED.md` adapted to for-react/Jest/`DecafAscii`; fixed the skip-reason comments in `tests/unit/ascii-kit/kit/index.spec.ts` (custom element replaced by `DecafAscii`, `tests/unit/components/ascii.spec.tsx`) and `tests/unit/ascii-kit/kit/image.spec.ts` (Jest jsdom wording; example tests now say upstream `examples/kit/*` are excluded) |

### Gates (RUN3)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 1 on the skills writer's file only: `skills/decaf-react-ui/scripts/build.mjs` (`sourceFile` unused, TICKET-31-12-2026-03). Scoped lint of every lane C path → 0 issues |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0 |
| `npm run test:all` | 360/361 suites, 4192/4219 tests, 26 skipped. The one failure is `tests/unit/components/radio.spec.tsx` ("renders the single radio branch with checked and change semantics"), in a file untouched by lane C: lane B commit `6386bea` added a `value` effect to `useRgxField` that clears the form control on a value-prop rerender. Noted for its owner; not modified here |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0 — 19 esm, 18 cjs and 74 declared targets verified |
| `npm run test:circular` | exit 0 — no circular dependency |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 1, same pre-existing 306 `owned by 0 rows` entries (`src/ascii*`, earlier rows); `src/builders/**` is owned by R18 and adds none |

Visual check: `/model-builder` (8111) vs `/builders/model` (8110) at 1280 — Build button box identical
(see M3); `/features/ascii` (8111) renders the ASCII art page. Screenshots kept in the job temp dir,
not committed. No push, no install, no servers stopped; Playwright browser closed.

Left (unchanged/flags for owner): dashboard builder blocked on the owner `gridstack` decision;
kanban/scrum/storyboard page route parity deferred (TICKET-31-12-2026-02); skills docs
(TICKET-31-12-2026-03); `src/ascii/` own upstream specs still unported; unrelated
`tests/unit/components/radio.spec.tsx` failure from `6386bea`.

RUN3: DONE
