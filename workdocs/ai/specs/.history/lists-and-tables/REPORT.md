# REPORT - R14 lists-and-tables

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for every shape fork (`evidence/PROPOSALS.md`).

- Fork A chose P2: `IRgxListOptions` gains the optional `transformResults` option (door 10) used by the table
  components to build cell rows, run column parsers and child events; `parseResult`, `handleCreate` and `handleUpdate`
  route through it when present and keep today's `mapResults` otherwise. P1 (post-map `items` in render) lost: async
  `valueParserFn`/child render events and observation reactions make in-render mapping race with the hook lifecycle.
  P3 (a separate table list engine) lost: duplicates ~1100 lines of R04 fetch/paging/search/observation behavior.
- Fork B chose P2: `DecafTable` and `DecafEditableTable` share the table behavior through a hook/helper module under
  `src/lib/components/table/` and render their own templates. P1 (duplicate the table pipeline in the editable
  table) lost: two sources of truth drift on columns, filters, pagination and sanitization. P3 (make `DecafTable`
  accept a cell render mode) lost: pollutes the public `DecafTable` props (C6).
- Fork C chose P2: R14 ports all four `list-model-handlers` cases at the engine/`DecafRenderer` `handlers` boundary
  (production `DecafRenderer`/`DecafList`/`DecafCrudForm`), and records the R15 route-transport obligation for R15's
  `route-handlers` contract (generated-route list case). P1 (defer the whole contract to R15) lost: weakens the row
  and leaves R14 list handler precedence unproven. P3 (a fake page/router harness in R14) lost: implements R15
  production code in this row, violating `scopes.json`/W4.

DECISION FLAGGED FOR REVIEW: R14/R15 route-handler dependency split - R14 proves the four handler-precedence cases
at the `DecafRenderer` `handlers` boundary and R15's `route-handlers` contract must add the generated-route list case
vs deferring the whole `list-model-handlers` contract to R15 - R15 depends on R14 (W4) and owns routes/page; the
precedence semantics stay identical and no assertion is dropped, while building routes in R14 would violate
`scopes.json`.

DECISION FLAGGED FOR REVIEW: optional `transformResults` on `IRgxListOptions` (R04 hook) vs reimplementing the list
pipeline inside the table - the reference overrides protected `mapResults`; the additive option keeps one fetch/paging/
search/observation path and is behavior-neutral for existing callers (guarded by `tests/unit/hooks/useRgxList.spec.tsx`).

DECISION FLAGGED FOR REVIEW: `DecafListItem` stays in the existing `src/lib/components/list-item/` folder (tag
`ngx-decaf-list-item`) vs nesting it under `src/lib/components/list/` as for-angular does - `scopes.json` and the
approved R13 plan fix `src/lib/components/list-item/` as the R14 target and C10 keeps the tag.

DECISION FLAGGED FOR REVIEW: table cell/label markup passes through `sanitizeHtmlContent` (React counterpart of
Angular's default sanitizer) vs rendering raw HTML - POLICY S1 forbids a trusted HTML bypass and the S2 specs must
stay green.

## Throughput

- **Blocking first steps:** Lane A (`DecafPagination`, `DecafSearchbar`, `DecafFilter`) must land first because
  `DecafList`, `DecafTable` and `DecafFilter` compose the searchbar/pagination components; inside Lane A the order is
  pagination -> searchbar -> filter (`DecafFilter` embeds `DecafSearchbar`). Lane C's `useRgxList` `transformResults`
  option (door 10) must land before `DecafTable`/`DecafEditableTable` mapping work; it is additive and independent of
  Lane A.
- **Independent workstreams:** after Lane A, Lane B (`list-item/` and `list/`) and Lane C (`table/` and
  `editable-table/` plus the additive hook option) touch disjoint folders and can run concurrently; Lane C alone
  touches `src/lib/hooks/useRgxList.ts`. Integration slice S8 runs once, after all three lanes.
- **Shared mutable state:** W3 shared files (`src/lib/components/index.ts`, `src/lib/components/register-defaults.ts`,
  `src/lib/public-apis.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`, and any `workdocs/*.md`)
  are edited only in S8 on top of the branch tip; legacy removal, `demo/pages/ListModelPage.tsx` migration and the
  guard updates (`theme-contract.spec.tsx`, `layout-contract.spec.tsx`, `fa1-empty-state-xss.spec.tsx`,
  `tests/unit/components.spec.tsx`) are serialized in S8. `src/lib/hooks/useRgxList.ts` has a single writer (Lane C).
- **Smallest safe decomposition:** one implementer, eight slices across three lanes plus the serialized integration
  slice; the test counts are fixed in `checks.md` (pagination 3, searchbar 5, filter 5, list-item 5, list 4, table 5,
  editable-table 3, lists-contract 4, lists-theme-parity 1, list-row-mapper 5, list-model-handlers 4).

## Complexity

- Score: 9
- Justification: seven new React components (pagination, searchbar, filter, list-item, list, table, editable-table)
  with themes, READMEs, stories and specs; an additive `transformResults` option in the R04 list hook; two ported
  for-angular contracts plus two row contract/parity specs; the removal of six legacy components and two CSS files
  with caller/guard migration and demo update; 13 one-way doors, 35 criteria and a behaviour-heavy integration with
  no data migration and no new dependency.

## Regression test

required: the existing `tests/unit/hooks/useRgxList.spec.tsx`, `tests/unit/engine/contract/engine-selection.spec.tsx`,
the 17 existing `tests/unit/engine/contract/**` files, `tests/unit/engine/core/**`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
`tests/unit/components/layout-contract.spec.tsx`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components.spec.tsx` (surviving cases) and the five POLICY S2 specs guard the R04 list hook, the engine
`toItemDefinition`/selection, the component pattern, the theme parity and the sanitizer sinks; the new
`tests/unit/components/{pagination,searchbar,filter,list-item,list,table,editable-table}.spec.tsx`,
`lists-contract.spec.tsx`, `lists-theme-parity.spec.ts` and the two contracts guard the new components, the
`transformResults` option, the legacy removal and the closed contracts; `npm run build:prod && npm run test:lib`,
`npm run build-storybook` and `npm run build:demo` guard the emitted package surface, the stories and the migrated
demo. `checks.md` C35 is the added check whose proofs include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the approved R13 implementation in the
working tree (preserved, uncommitted); details in `evidence/baseline-gates.md`.

- `npm run lint` - exit 0
- `npx tsc --noEmit -p tsconfig.json` - exit 0
- Scoped Jest (useRgxList, engine-selection, components.spec, fa1-empty-state-xss) - 4 suites / 75 tests passed (3.627 s)
- `npm run test:all` - 283 suites / 3648 tests passed (100.722 s)
- `npm run test:circular` - exit 0 (`no circular dependency was found in your project.`)
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`)
- Build-only gates (`build:prod`, `test:lib`, `build-storybook`, `build:demo`) were not re-run by the planner because
  they write generated output outside the allowed R14 planning folder; the R13 completion report records all of them
  green on this same working tree.

No gate is red before the change. No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/`
absent; codegraph answered `not indexed`) exist in this checkout. Reference for-angular moved to `60d5fd9b`; only
`searchbar/{README.md,searchbar.component.ts,searchbar.stories.ts}` changed on the R14 paths from `b618a724`
(`evidence/reference-delta.md`).

## Tokens

- planner: not available
- implementer: not available (harness exposes no token report for this run)
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook, `feature.md`). Written planning artifacts only under
`workdocs/ai/specs/features/lists-and-tables/`:

- `plan.md` - 35 EARS criteria in 8 slices, 13 one-way doors, Shape with path/drawing/`Data: none`, Surface `None`,
  Assumptions (with the R14/R15 bridge flagged), Differences from the source, Lanes and integration order, Sources,
  Skills, Complexity (9) and Regression test (`required`).
- `checks.md` - 35 checks in 8 slices, fixed test counts and names, Coverage join (22 sets), Swept (9 dimensions),
  Handoff. `validate_checks.py`: 0 errors, 4 warnings (lone command proofs for the marker grep and the lint/tsc/build
  gates, same class as R13's 3 warnings).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md`, `REVIEWER-PROMPT.md` - both dispatch prompts with the feature playbook steps copied as
  written, the `## Code map` (no Graphify/CodeGraph index: `First query: no index - use the paths below.`), the task's
  skills by path in read order, and the `## Files to change` list in the implementer prompt.

Planner validators: `validate_plan.py` exit 0 (0 errors, 0 warnings); `validate_checks.py` exit 0 (0 errors, 4
warnings). No code change, no commit, no push, no dependency install, no worktree, no other agent; R13 working-tree
changes and unrelated files were not altered. Documented symbols: none (planning artifacts only; the implementer will
document the new components, props, themes, hook option and contracts).

R15 obligation recorded for the route-handler dependency: R15's `route-handlers` contract must add the generated-route
list case (model `@uihandlers` list, route handlers override, explicit list tag) when it ports its contract.

STATUS: DONE


## Implementer completion - S8 integration

Cells: R14 S8 integration on `DECAF-895_newForReact`, no commit/push/install/worktree/subagent per the
task page. Detailed evidence: `evidence/R14-INTEGRATION.md`.

### Built

- Removed the eight legacy files (six components + two CSS sheets), dropped their `demo/main.tsx`
  imports and migrated `demo/pages/ListModelPage.tsx` to `DecafList` (`limit={4}`,
  `showSearchbar={false}`).
- Registered the seven `Decaf*` components under the seven `ngx-decaf-*` tags in
  `register-defaults.ts`; exported the seven components and themes from `components/index.ts`
  (`public-apis.ts` re-exports through the barrel); `useTable.ts` stays internal.
- Migrated the guards: removed the six legacy cases from `components.spec.tsx`, ported
  `fa1-empty-state-xss.spec.tsx` to `DecafList`/`DecafTable` keeping the inert-text assertions, dropped
  the `RgxListItem` caller from `theme-contract.spec.tsx`, pointed `layout-contract.spec.tsx` at
  `DecafTable.tsx`, updated `surface.spec.ts` and `rendering.spec.tsx`, and added the two guard tests
  named by C30/C31 in `surface.spec.ts`.
- Added `lists-contract.spec.tsx` (4), `lists-theme-parity.spec.ts` (1),
  `list-row-mapper.spec.tsx` (5, LRM-C1..C5) and `list-model-handlers.spec.tsx` (4, DecafRenderer
  boundary, no fake page/router harness).
- Added the component sizing stylesheets `src/lib/components/{pagination/pagination.css,
  searchbar/searchbar.css,filter/filter.css,list/list.css,table/table.css}` (flattened from the pinned
  for-angular SCSS, React class hooks), imported them in the R14 stories, and aligned the
  `DecafTable.stories.tsx` fixture keys to catalog-backed columns (`id/name/email/role/status/lastLogin`)
  after the Storybook check showed raw `component.list.category.label` keys.
- R15 route-handlers obligation recorded: R15's `route-handlers` contract must add the generated-route
  list case (model `@uihandlers` list, route handlers override, explicit list tag).

### Deviations / flagged decisions

- DECISION FLAGGED FOR REVIEW: added the five component sizing CSS files + story CSS imports (not in
  `## Files to change`) vs leaving Lane A flagged decision 5 open - task page names "stylesheet sizing,
  and existing for-react components ship a `.css` next to the component bundled by
  `scripts/bundle-styles.mjs`; the reference SCSS carries the `--dcf-control-height` sizing.
- DECISION FLAGGED FOR REVIEW: `DecafTable.stories.tsx` fixture columns changed from `category/price`
  to catalog-backed user columns vs keeping the lane fixture - raw catalog keys were visible on screen
  in Storybook; the reference `table/table.stories.ts` requires every fixture key to exist in the catalog.
- DECISION FLAGGED FOR REVIEW: no commits (task page forbids commits) vs the common commit-per-slice
  rule - changes remain in the working tree; legacy deletions staged by `git rm`.
- SPEC DEVIATION (resolved): `checks.md` C34 grep proof `grep -q "R15 route-handlers" .../plan.md` exited 1
  because the frozen approved `plan.md` said `R15's \`route-handlers\` contract` (lines 103, 250, 256, 282).
  The owner updated the four wording lines (see `R14-REVIEW.md`); the grep now exits 0 and `plan.md` was not
  edited by this row.
- Persisted lane finding (resolved by `evidence/R14-PROOF-FIX.md`): `useRgxList` unmount cleanup cleared
  `state.data`, so `customSource`/`data`-only `DecafList` lost preloaded rows under StrictMode dev double-mount.
  The hook re-seeds `state.data` on effect setup (`src/lib/hooks/useRgxList.ts`) and `list.spec.tsx` now carries
  the StrictMode regression case (`keeps customSource preloaded rows under StrictMode`).
- No sensitive data read, printed or written.

### Files created / changed

Deleted: `src/lib/components/{list/RgxList.tsx,list-item/RgxListItem.tsx,table/RgxTable.tsx,
pagination/RgxPagination.tsx,pagination/pagination.component.css,searchbar/RgxSearchbar.tsx,
searchbar/searchbar.component.css,filter/RgxFilter.tsx}`.
Created: `src/lib/components/{pagination/pagination.css,searchbar/searchbar.css,filter/filter.css,
list/list.css,table/table.css}`; `tests/unit/components/{lists-contract.spec.tsx,
lists-theme-parity.spec.ts}`; `tests/unit/engine/contract/{list-row-mapper.spec.tsx,
list-model-handlers.spec.tsx}`; `evidence/R14-INTEGRATION.md`.
Modified: `src/lib/components/{index.ts,register-defaults.ts}`; `demo/{main.tsx,pages/ListModelPage.tsx}`;
`tests/unit/{components.spec.tsx,components/theme-contract.spec.tsx,components/layout-contract.spec.tsx,
surface.spec.ts,rendering.spec.tsx}`; `tests/integration/fa1-empty-state-xss.spec.tsx`;
`src/lib/components/{pagination,searchbar,filter,list,table,editable-table}/Decaf*.stories.tsx`
(CSS imports + table story fixture); `workdocs/ai/specs/features/lists-and-tables/{REPORT.md,
evidence/R14-INTEGRATION.md}`.

### Proofs (verbatim summaries; full blocks in evidence/R14-INTEGRATION.md)

```
Run pagination:   Test Suites: 1 passed, 1 total / Tests: 3 passed, 3 total
Run searchbar:    Test Suites: 1 passed, 1 total / Tests: 5 passed, 5 total
Run filter:       Test Suites: 1 passed, 1 total / Tests: 5 passed, 5 total
Run list-item:    Test Suites: 1 passed, 1 total / Tests: 5 passed, 5 total
Run list:         Test Suites: 1 passed, 1 total / Tests: 6 passed, 6 total
Run table:        Test Suites: 1 passed, 1 total / Tests: 6 passed, 6 total
Run editable-table: Test Suites: 1 passed, 1 total / Tests: 3 passed, 3 total
Run contract:     Test Suites: 1 passed, 1 total / Tests: 4 passed, 4 total
Run parity:       Test Suites: 1 passed, 1 total / Tests: 1 passed, 1 total
Run row-mapper:   Test Suites: 1 passed, 1 total / Tests: 5 passed, 5 total
Run list-handlers: Test Suites: 1 passed, 1 total / Tests: 4 passed, 4 total
Run guards:       Test Suites: 7 passed, 7 total / Tests: 95 passed, 95 total
  ✓ exports the seven components and themes registers all seven tags and drops the legacy names
  ✓ removes the legacy list table filter searchbar pagination and list-item and migrates callers and guards
Run s2:           Test Suites: 5 passed, 5 total / Tests: 44 passed, 44 total
Run circular:     no circular dependency was found in your project. (exit 0, 1.8 s)
Run program:      ok: 34 rows, 357 for-angular sources, 25 contracts (exit 0, 0.08 s)
Run lib:          test:lib OK — 13 esm, 12 cjs and 50 declared targets verified (exit 0, 37.3 s)
Run full:         Test Suites: 294 passed, 294 total / Tests: 3693 passed, 3693 total (105.519 s)
Run storybook:    Storybook build completed successfully (exit 0, 11.4 s)
Run demo:         ✓ built in 31.21s (exit 0, 32.2 s)
npm run lint:     exit 0 (8.1 s)
npx tsc --noEmit -p tsconfig.json: exit 0 (5.9 s)
C34 grep:         grep -q "R15 route-handlers" workdocs/ai/specs/features/lists-and-tables/plan.md
                  exit 1 (no output) - spec deviation above; plan.md untouched
```

### Storybook visual verification

28 real-browser screenshots (7 components x 1280/375 x light/dark via Playwright Chromium against the
built Storybook; no BEFORE - new screens) in `evidence/after-r14-*.png`, not committed. Dark verified
(`dcf-palette-dark` class present; PNG mean luminance 18-21 vs 251-255 light). Keyboard walk recorded.
List story emits Ionic host warnings (`<ion-refresher>`/`<ion-infinite-scroll>` outside
`ion-content`; story fixture only). One story fixture defect found and fixed during the check: table
story keys now catalog-backed. Full details in `evidence/R14-INTEGRATION.md`.

### Documented symbols

Module headers / fixture and handler JSDoc on the four new specs and updated FA-1 probe header; CSS
comments on the five added stylesheets and table story data. No new public runtime symbol.

### Tokens

- implementer: not available (harness exposes no token report for this run)

STATUS: BLOCKED - spec: checks.md C34 grep proof - frozen plan.md records "R15's route-handlers" /
"route-transport" but not the literal `R15 route-handlers`; editing approved plans is forbidden. All
other criteria, proofs, gates and the Storybook visual check pass.

## Review fixes - R14-REVIEW

Full evidence: `evidence/R14-REVIEW-FIXES.md`. The three refusing findings were fixed and the
program gate drift was resolved without touching the sibling reference:

- F1: `demo/pages/ListModelPage.tsx` now passes `customSource` to `DecafList` so the supplied
  vendor/model sample rows render instead of the empty state; guarded by the new runnable list
  spec case `renders the demo ListModelPage sample rows when a model is bound`.
- F2: `checks.md` test counts corrected (list 6, table 6) and proofs added for the demo and
  caption regression cases; this REPORT now records the StrictMode fix from `R14-PROOF-FIX.md`,
  the 5-test list proof at review time, and the current 6-test list/table proofs. Full suite at
  the review-fix head: 294 suites / 3693 tests passed. C34 grep now exits 0 (owner updated the
  plan wording per `R14-REVIEW.md`); `validate_plan.py` 0 errors, `validate_checks.py` 0 errors.
- F3: `DecafTable` resolves the caption from `tableCaption` first (default
  `component.table.title`) and falls back to `${locale}.title`; guarded by the new table spec
  case `resolves the caption from tableCaption before the locale title`.
- Program gate: `check-program.mjs` now reads the for-angular reference at the commit pinned in
  `roadmap.md` (`b618a724`) via `git ls-tree`/`git show` instead of the moving checkout, so
  unrelated reference drift (`94cd1850` context-menu) no longer breaks the gate. No sibling repo
  change. `node .../check-program.mjs` -> `ok: 34 rows, 357 for-angular sources, 25 contracts`.

Documented symbols updated: `DecafTableProps.tableCaption` JSDoc and the `check-program.mjs`
module header. `evidence/R14-REVIEW-FIXES.md` carries the commands, results and full change list.

STATUS: DONE
