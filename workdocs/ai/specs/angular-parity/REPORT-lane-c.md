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
| `ascii` + `ascii-banner` (missing) | Ported as `./ascii`, `./ascii-core`, `./ascii-kit`; demo `/ascii` vs Angular `/features/ascii` screenshots 1280 light + dark; Jest spec 10 cases; Angular Storybook 6007 has no ascii stories (older build), so story parity rests on the shared fixtures and the demo page side by side | Missing in for-react. Ported: pieces (246), `mount`/`svg`/`width`/`library`/`upstream`, kit, banner builder, `DecafAscii` and `DecafAsciiBanner` React components, `registerAsciiComponents()`, theme override, lazily loaded names, `mono`, `fps`, dark palette, entry/component READMEs, stories in `Libraries/Ascii/*`, demo page + route + `asciiPage.*` i18n. Page layout and canvas/pre output match Angular light and dark (only animation frame timing differs). Angular's 23 vitest specs were not ported; a 10-case Jest spec covers the component contract plus the CSS regression checks | `06449d3` | done |
| `kanban` | Story pairs on React 6023 vs Angular 6007 (default, empty, loading, error, wip limit, filtered, caller classes, dark): computed-style probe + screenshots; demo `/kanban` vs `/features/kanban` light | Dark-mode stories rendered light (no dark decorator, unlike Angular `darkStory`); fixed. Remaining probe diffs are framework DOM (`dcf-kanban-card__handle`, `dcf-icon-root`, `cdk-drop-list` markers) and story fixture columns; look matches | `81340fd` | done |
| `scrum` | Story pairs (backlog, sprint board, sprint selector, dark) + demo `/scrum` vs `/features/scrum` light; computed-style probe + screenshots | Dark-mode stories rendered light; fixed. Sprint board default fixture has 3 columns on React vs 4 on Angular (story args, not component). DOM marker diffs same as kanban | `81340fd` | done |
| `storyboard` | Story pairs (placements, auto-start, dark) + demo `/storyboard` vs `/features/storyboard` light; computed-style probe | `target--focused` computed style differs only because the React story target button carries its own classes; theme strings carry the Angular SCSS equivalents (`rounded-lg` = 0.5rem, outline 2px/offset 2px); theme parity spec passes | — | done |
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
