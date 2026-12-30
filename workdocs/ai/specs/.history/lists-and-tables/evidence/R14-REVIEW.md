# R14 independent review

- Date: 2026-12-30
- Branch: `DECAF-895_newForReact`, working tree (no commit was made by the implementer; base `d42839210fd30e6b0f590e90489b445699e421cd`)
- Prompt page: `prompts/for-react-r14-independent-review.md` (`page_id 01a2c5aa-9634-7682-84d8-cdf2585dd931`, not truncated)
- Inputs read: `plan.md`, `checks.md`, `REVIEWER-PROMPT.md`, `REPORT.md`, `evidence/R14-INTEGRATION.md`,
  `evidence/R14-PROOF-FIX.md`, `evidence/R14-HOOK.md`, `evidence/R14-LANE-A.md`, `evidence/R14-LIST-ITEM.md`,
  `evidence/R14-LIST.md`, `evidence/R14-TABLES.md`, `evidence/baseline-gates.md`, `evidence/reference-delta.md`
- Code index: `not used: no Graphify (graphify-out/ absent) or CodeGraph (.codegraph/ absent; not indexed);
  used the Code map paths in REVIEWER-PROMPT.md and opened the local files`
- Read-only on code; no commit, push, install, worktree or delegation. Only this file and the
  `review-head-*.png` screenshots were written under `evidence/`.

## Verdict

**CHANGES REQUESTED**

## Refusing findings

### F1 (Blocker) - Demo `ListModelPage` renders the empty state instead of the sample data

- `demo/pages/ListModelPage.tsx:52-62` passes both `model={AIVendorModel|AIModel}` and `data={vendorData|modelData}`
  to `DecafList` without `customSource`. `useRgxList` (`src/lib/hooks/useRgxList.ts:630-636`) only takes the
  preloaded `data` path when `!source && !customSource && !(model || modelName || repository)`; with a model bound
  and `customSource` false it queries the (empty) repository and returns no records.
- The legacy `RgxList` always rendered the supplied `data`; the reference demo uses `[customSource]="true"`
  with `[data]` (for-angular `src/app/pages/graph/list/workflow-list.page.html:75`).
- Proof at the head (built demo served with `python3 -m http.server 6139 --directory dist-demo`, Playwright Chromium,
  `/list-model` via SPA navigation):
  - `.dcf-list-component` contains `<div class="dcf-list-empty" data-testid="list-empty">No data found</div>`;
    `querySelectorAll(".dcf-list-component ion-item").length === 0`.
  - Screenshots saved: `evidence/review-head-demo-list-model-{light,dark}-{1280,375}.png` (all four show the empty state).
- Fix: add `customSource` to the `DecafList` call in `demo/pages/ListModelPage.tsx` (props-only migration as intended).

### F2 (Major) - Recorded proofs do not match the head after `R14-PROOF-FIX`

- The StrictMode regression test was added to `tests/unit/components/list.spec.tsx` by `R14-PROOF-FIX.md`, but
  `REPORT.md` was not updated and `checks.md` still fixes the list spec count at 4.
- Proof at the head:
  - `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list.spec.tsx`
    -> `Tests: 5 passed, 5 total` (including `✓ keeps customSource preloaded rows under StrictMode`).
  - `npm run test:all` -> `Test Suites: 294 passed, 294 total` / `Tests: 3691 passed, 3691 total`.
  - `REPORT.md:210` records `Run list: ... Tests: 4 passed, 4 total`; `REPORT.md:227` records `Run full:
    Test Suites: 294 passed, 294 total / Tests: 3690 passed, 3690 total`; `checks.md:31` fixes `list 4`.
  - `REPORT.md` has no mention of the StrictMode fix or the 5th list case; the only record is
    `evidence/R14-PROOF-FIX.md`.
- Fix: update the `REPORT.md` completion section with the StrictMode fix, the 5-test list proof and the 3691 full
  count, and reconcile the fixed list count in `checks.md` (owner-approved change) or move the regression case
  into `checks.md` explicitly.

### F3 (Major) - `DecafTable` caption ignores `tableCaption` and renders `component.list.title`

- Door 8 (`plan.md:139`) states `tableCaption` source `component.table.title`; `DecafTable.tsx:403-407` computes
  `translate(`${locale}.title`)` first and only falls back to `tableCaption` when that is empty or equals the key.
  The catalog defines `component.list.title` (`en.json`: `"Data list"`), so the first branch always wins and the
  `tableCaption` prop has no effect.
- Proof at the head (built Storybook, `lists-table--default`): `<caption>` text is `"Data list"` (DOM probe in the
  `review-head-table-*` run); passing a custom `tableCaption` cannot change it because the `component.list.title`
  branch is taken unconditionally.
- This was a `DECISION FLAGGED FOR REVIEW` in `evidence/R14-TABLES.md`; it does not hold against the approved door.
- Fix: resolve the caption from `tableCaption` first (default `component.table.title`), then fall back to
  `${locale}.title`; or have the owner change the door and the test to the reference wording.

## Notes (non-refusing)

- **N1 - `check-program` gate red due to reference drift (out of scope).**
  `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` exits 1:
  `for-angular src/lib/components/context-menu/context-menu.component.ts: owned by 0 rows` (4 lines),
  because `../for-angular` HEAD moved from the pinned `60d5fd9b` to `94cd1850`, which adds `context-menu`.
  The script reads the reference working tree (`git ls-files src`), not the pinned commit. Not caused by R14
  (`scopes.json`, `inventory.md` and the script are untouched by the row); the base with the current reference
  would fail identically. Owner action: pin the reference in the script or update `scopes.json`/`inventory.md`.
- **N2 - `REPORT.md` records the implementer proofs densely; `Reference Map` and the frontend quality checklist live
  in `evidence/R14-INTEGRATION.md`** (referenced from `REPORT.md`), not inline in `REPORT.md`.
- **N3 - Untracked screenshots are unignored.** `workdocs/ai/specs/features/lists-and-tables/evidence/` holds 28
  `after-r14-*.png`, 32 `review-head-*.png` and `R14-REVIEW.md`; the folder is untracked and not in `.gitignore`.
  AC35 requires no committed screenshots: before the owner commits, the PNGs must be removed/archived/ignored.
- **N4 - Structural quality score (supporting only):** `code_quality_checker.py --recursive --language typescript
  --json src/lib/components` -> 196 files, average 89.2, grade B, 834 smells (684 low, 140 medium, 10 high), all
  high findings are structural heuristics (`god_class`/`high_complexity`/`long_function`), no critical issue.
  `pr_analyzer.py` only sees the committed range (`d428392..HEAD` is empty apart from staged legacy deletions), so
  it carries no signal for the uncommitted row.
- **N5 - R13 preservation.** R13 paths (`crud-field`, `crud-form`, `fieldset`, `file-upload`, `stepped-form`,
  `model-renderer`, `component-renderer`) were last written at 01:30, before the R13 re-review (01:37) and the R14
  planning files (01:53+); no R14 lane/integration report lists them. R14 edits on R13 paths are limited to the
  sanctioned guard/spec migrations in `plan.md` door 11.
- **N6 - `DecafList` StrictMode fix (`useRgxList.ts:1022-1027`)** re-seeds `state.data` on effect setup; the added
  list spec case fails without it (per `R14-PROOF-FIX.md`) and passes at the head; `useRgxList.spec.tsx` stays green.

## Flagged decisions checked

- R14/R15 route-handler split - **holds**: the four `list-model-handlers` cases run against the production
  `DecafRenderer`/`DecafList`/`DecafCrudForm` boundary; the R15 obligation is recorded in `plan.md:103,250,256,282`
  and `REPORT.md`.
- `transformResults` on `IRgxListOptions` - **holds**: additive; absent option falls back to `mapResults`
  (`useRgxList.ts:505-526`); `useRgxList.spec.tsx` proves parse/create/update routes and default behavior.
- `list-item` folder location - **holds**: `src/lib/components/list-item/`, tag `ngx-decaf-list-item`.
- `sanitizeHtmlContent` on cell/label markup - **holds**: `DecafTable.tsx:231,260,269`, `DecafListItem.tsx:571`,
  `DecafList.tsx:548-550`; `security-f2-html-sinks`, `fa1-empty-state-xss` and `fa2-svg-sanitizer` green (44/44).
- Five component CSS files + story imports - accepted: bundled into `lib/styles.css` by `scripts/bundle-styles.mjs`,
  no behaviour change, follows the existing `DecafAlert.stories.tsx` convention.
- `DecafTable.stories.tsx` fixture keys changed to catalog-backed columns - accepted: Storybook now shows translated
  headers; all required story exports present.
- Table caption decision - **does not hold** (F3).

## C34 wording clarification (owner-authorized)

`plan.md` lines 103, 250, 256 and 282 now read `` `R15 route-handlers` `` instead of ``R15's `route-handlers` ``.
Diffed against the prior text recorded in `R14-PROOF-FIX.md` and read the current lines: only those four wording
changes exist; no `Criteria` line, obligation, one-way door, scope or assumption changed. The obligation (R15's
contract adds the generated-route list case) is intact. `validate_plan.py`: 0 errors, 0 warnings.

## Proofs rerun at the head

All commands run from the repository root, one heavy command at a time, foreground.

| Command | Result | Wall |
| --- | --- | --- |
| `npm run lint` | exit 0 | 7.1 s |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 | 6.0 s |
| 11 R14 specs (combined Jest run, `--runInBand`) | 11 suites / 45 tests passed | 7.4 s |
| `tests/unit/components/pagination.spec.tsx` (separate verbose) | 3 passed | - |
| `tests/unit/components/searchbar.spec.tsx` | 5 passed | - |
| `tests/unit/components/filter.spec.tsx` | 5 passed | - |
| `tests/unit/components/list-item.spec.tsx` | 5 passed | - |
| `tests/unit/components/list.spec.tsx` | **5 passed** (REPORT says 4) | - |
| `tests/unit/components/table.spec.tsx` | 5 passed | - |
| `tests/unit/components/editable-table.spec.tsx` | 3 passed | - |
| `tests/unit/components/lists-contract.spec.tsx` | 4 passed | - |
| `tests/unit/components/lists-theme-parity.spec.ts` | 1 passed | - |
| `tests/unit/engine/contract/list-row-mapper.spec.tsx` | 5 passed | - |
| `tests/unit/engine/contract/list-model-handlers.spec.tsx` | 4 passed | - |
| Run guards (7 suites) | 7 passed / 95 tests passed | 2.9 s |
| Run s2 (5 suites) | 5 passed / 44 tests passed | 3.3 s |
| `npm run test:circular` | `no circular dependency was found` | 1.2 s |
| `node .../check-program.mjs` | **exit 1** (see N1) | 0.05 s |
| `npm run build:prod && npm run test:lib` | `test:lib OK - 13 esm, 12 cjs and 50 declared targets verified` | 26.6 s |
| `npm run test:all` | 294 suites / **3691** tests passed (REPORT says 3690) | 117.8 s |
| `npm run build-storybook` | Storybook build completed successfully | 13.3 s |
| `npm run build:demo` | built in 22.69 s | 23.3 s |
| `grep -q "R15 route-handlers" .../plan.md` | exit 0 (4 matches) | - |
| `validate_plan.py` / `validate_checks.py` | 0 errors / 0 errors + 4 warnings | - |

## Live scenario at the head

- Storybook (`storybook-static` on `localhost:6138`) opened in Playwright Chromium for the seven stories
  (`lists-{pagination,searchbar,filter,list-item,list,table,editable-table}`) in light and dark at 1280 px and 375 px:
  32 `evidence/review-head-*.png` screenshots, zero page errors. `list-item` has no `DarkMode` story (per door 1);
  its dark screenshots apply `dcf-palette-dark` manually. Dark class confirmed on every dark capture.
- Story content probes: pagination 7 controls; searchbar input `aria-label/placeholder = Search`; filter combobox
  `aria-label = Search suggestions`, placeholder `Filter selection`; list-item title/description/info; list 5 rows;
  table translated headers + caption **"Data list"** (F3); editable table 20 inputs, caption "Editable table".
- Demo (`dist-demo` on `localhost:6139`): `/list-model` renders the list root with the **empty state** (F1);
  screenshots `evidence/review-head-demo-list-model-{light,dark}-{1280,375}.png`. Both local servers stopped by PID.

## Sensitive data scan

Scanned the R14 added/changed files, the four new specs, `workdocs/ai/specs/features/lists-and-tables/**`
(minus PNGs) and the diff: no credential, token, key, connection string, infrastructure detail, PII or client
data. Only fixture "token"/example emails from the reference stories appear (`nextBookmark="bookmark-token"`,
`*@example.com`); `en.json` placeholder values are not present in the diff. No `.npmtoken`/`.token`/`.env*` read.

## Tokens

- reviewer: not available (harness exposes no token report for this run; not estimated)

STATUS: DONE
