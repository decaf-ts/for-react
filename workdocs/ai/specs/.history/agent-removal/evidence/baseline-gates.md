# Baseline gates - R17 agent-removal

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: carries the approved R13-R15 and concurrent R16-R32 implementations uncommitted (592 porcelain
  entries at measurement time). R16 `lib-close` implementation was actively writing during the planning run
  (`tests/unit/lib-close.spec.ts` created 16:57, `workdocs/5-HowToUse.md` updated 16:58); all preserved as-is,
  no source/test/doc edited by this planning run.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent;
  `codegraph_explore` answered "isn't indexed with codegraph" for this project). Mapping used source files.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `285fee53321e29ddbbb66ff312ebe9fd149a1342` (read-only;
  no `src/agent` path; `evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean, 7.9 s |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output, 6.3 s |
| Scoped Jest (R17 touched specs) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/utils/helpers.spec.ts tests/unit/components/code-editor.spec.tsx tests/unit/styling/styles-bundle.spec.ts` | exit 0, `Test Suites: 3 passed, 3 total`, `Tests: 51 passed, 51 total`, 1.3 s |
| Agent integration suite (to be deleted) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/agent` | exit 0, `Test Suites: 26 passed, 26 total`, `Tests: 423 passed, 423 total`, 12.6 s |
| i18n and terminal carriers | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/i18n/translate.spec.ts tests/unit/terminal-entry.spec.tsx` | exit 0, `Test Suites: 2 passed, 2 total`, `Tests: 14 passed, 14 total`, 0.9 s |
| Demo type-check | `npx tsc --noEmit -p tsconfig.demo.json` | exit 2, only the three pre-existing base errors: `demo/pages/CronPage.tsx(83,13)`, `demo/pages/ListModelPage.tsx(54,17)`, `demo/pages/MathPage.tsx(83,15)` (R33 plan records grading the same baseline; not caused by R17; R17 leaves them) |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Per-spec baseline counts used for the fixed counts in `checks.md`:

| Spec | Tests |
| --- | ---: |
| `tests/unit/utils/helpers.spec.ts` | 15 |
| `tests/unit/components/code-editor.spec.tsx` | 32 |
| `tests/unit/styling/styles-bundle.spec.ts` | 4 |
| `tests/unit/i18n/translate.spec.ts` | 6 |
| `tests/unit/terminal-entry.spec.tsx` | 8 |
| `tests/integration/agent` (26 specs, deleted by R17) | 423 |
| `tests/playwright/agent-demo.spec.ts` (deleted by R17) | 8 |
| `tests/playwright/agent-a11y.spec.ts` (deleted by R17) | 2 |

- Full suite (`npm run test:all`), `build:prod`, `test:lib` and `build:demo` were not re-run by the planner
  because R16 and other rows are writing concurrently and those commands write generated output outside the
  planning folder; the implementer and reviewer run them after the change (`checks.md` C11).
- R16 interaction check: `src/agent` imports only `DecafRenderer` (`src/lib/components/renderer/DecafRenderer.tsx`),
  `getWindow` (`src/lib/utils/helpers.js`), `RgxTranslateService` (`src/lib/services/RgxTranslateService.js`) and
  `safeHref` (`src/lib/pipes/safe-html.js`) from `src/lib`. None of those files is removed by R16 `lib-close`
  (legacy engine directives, `RgxEventHandler`, `DynamicModule`, ComponentRegistry legacy API). R16's plan keeps
  `src/agent/**` as R17 scope and keeps `src/lib/i18n/agent-translate-fallback.ts` and the catalogs. R16 does not
  edit `package.json` exports/dependencies or the agent block in `scripts/bundle-styles.mjs`; its
  `workdocs/5-HowToUse.md` edits shift agent doc line numbers, so R17 implementer edits the current file content
  on top of R16.
- Other concurrent rows changed `package.json` (camera/scanner/terminal exports, codemirror move, zxing peers),
  `scripts/bundle-styles.mjs` (calendar/kanban/scrum/storyboard blocks removed, math/terminal added) and
  `demo/main.tsx`/`demo/styles.css`; R17 edits only the agent lines and preserves all other rows' lines.

## Current agent surface measured

- `src/agent`: 71 files total; 47 component folders (`src/agent/components/*/*.tsx`), `components/index.ts`,
  `services/` 9 files, `models/` 3 files, `react/` 4 files, `i18n/agentTranslate.ts`, `utils/agentMediaUrl.ts`,
  `types.ts`, `public-api.ts`, `index.ts`, `agent.css`, `README.md`.
- `tests/integration/agent`: 30 files (26 spec files, 4 helpers). `tests/playwright`: `agent-demo.spec.ts`
  (8 tests), `agent-a11y.spec.ts` (2 tests).
- Demo: `demo/pages/AgentPage.tsx` (407 lines); `demo/App.tsx:32,55,103`; `demo/constants.ts:27`;
  `demo/main.tsx:10`; `demo/styles.css:1607-1674`.
- Package: `package.json` exports `./agent` (`:157-167`) and `./agent/styles.css` (`:180`); dependencies
  `@ai-sdk/react` (`:372`), `ai` (`:387`), `zustand` (`:390`); peerDependencies `zod` (`:303`);
  devDependencies `zod` (`:367`).
- Build: `scripts/bundle-styles.mjs:174-178`; `tests/unit/styling/styles-bundle.spec.ts:24` has `"agent"` in
  `ENTRIES`.
- Tests that reference agent files outside the deleted suite: `tests/unit/utils/helpers.spec.ts:241-248`,
  `tests/unit/components/code-editor.spec.tsx:978-980`, `tests/unit/styling/styles-bundle.spec.ts:24`.
- Docs: `README.md:118-123` (agent bullet), `README.md:680` (terminal `agent.terminal` key, kept);
  `workdocs/5-HowToUse.md:110-115,157,616,628-629`; `workdocs/1-Header.md:4`; `workdocs/4-Description.md:9,11`;
  `workdocs/6-Related.md:5`; `AGENTS.md:11` (R00-owned, flagged).
