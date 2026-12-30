# R14 re-review

- Date: 2026-12-30
- Branch: `DECAF-895_newForReact`, working tree only (no commit; base `d42839210fd30e6b0f590e90489b445699e421cd`)
- Prompt page: `prompts/for-react-r14-rereview.md` (`page_id 01a2c5be-9a11-7711-8133-bc9ee8ec78d2`, not truncated)
- Inputs read: `evidence/R14-REVIEW.md`, `evidence/R14-REVIEW-FIXES.md`, `evidence/R14-PROOF-FIX.md`,
  `evidence/R14-TABLES.md`, `plan.md`, `checks.md`, `REPORT.md`,
  `workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md`
- Code index: `not used: no graphify-out/ and no .codegraph/ in the working folder (not indexed);
  inspect the fix targets directly and their callers by grep`
- Read-only on code; no commit, push, install, worktree or delegation. Only this file was written.
- Immutable inputs read at the head: `demo/pages/ListModelPage.tsx`, `src/lib/components/table/DecafTable.tsx`,
  `src/lib/hooks/useRgxList.ts`, `src/lib/components/table/useTable.ts`,
  `tests/unit/components/{list,table}.spec.tsx`,
  `workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`.

## Verdict

**APPROVED**

## Refusing findings

None. F1, F2 and F3 from `R14-REVIEW.md` are fixed and proven at the head; N1 is fixed without
touching the sibling reference repository.

## Fix verification

### F1 - `ListModelPage` renders the sample rows (fixed)

- `demo/pages/ListModelPage.tsx:55-63` now passes `customSource` (with `model`, `data`, `limit=4`,
  `showSearchbar={false}`); `DecafList` props exist (`DecafList.tsx:93,105,139,143`).
- Unit regression case at the head: `tests/unit/components/list.spec.tsx` ->
  `✓ renders the demo ListModelPage sample rows when a model is bound` (renders the real
  `ListModelPage`, asserts 4 `ion-item.dcf-list-item` rows, no `.dcf-list-empty`, `google` present).
  Case closes C30 (`checks.md` C30 proof line matches the test name).
- Real surface: rebuilt `dist-demo` (`npm run build:demo`, exit 0, `✓ built in 23.89s`), served on
  `127.0.0.1:6141`, Playwright Chromium SPA navigation to `/list-model`:
  `items: 4`, texts `googleGemini, PaLM`, `openaiGPT-4, o1`, `anthropicClaude`,
  `mistralaiMistral Large`; `empty: false`; zero page errors. Server killed by PID.

### F2 - Recorded proofs match the head (fixed)

- `checks.md` counts now `list 6, table 6` (line 31 block) and C22/C30 carry the two new proof
  lines (`resolves the caption from tableCaption before the locale title`,
  `renders the demo ListModelPage sample rows when a model is bound`). No criterion text, scope,
  door or approved line was removed or weakened; only counts and additive proofs changed, as
  requested by F2.
- `REPORT.md:214-215` records `Run list 6 passed` / `Run table 6 passed`; line 228 records
  `294 passed / 3693 passed`; the review-fixes section records the StrictMode fix and the C34
  grep resolution. Measured at the head: list 6/6, table 6/6, full 294 suites / 3693 tests.

### F3 - `DecafTable` caption honours `tableCaption` (fixed)

- `src/lib/components/table/DecafTable.tsx:403-407` resolves `translate(tableCaption)` first, then
  `${locale}.title`; `tableCaption` default remains `component.table.title` (line 304, catalog
  `en.json` "Data table", `pt.json` "Tabela de dados"), matching door 8 (`plan.md:139`).
- `DecafTableProps.tableCaption` JSDoc (line 142) states the new resolution order.
- Caller check: `grep tableCaption src tests demo` shows only `DecafTable` (changed) and
  `DecafEditableTable` (own caption at `DecafEditableTable.tsx:613`, unchanged); no other caller
  depended on the old locale-first order.
- Regression case at the head: `✓ resolves the caption from tableCaption before the locale title`
  (default "Data table"; `tableCaption="component.table.filter.label"` -> "Filter"). It fails on
  the old code path in both assertions. Proof line added to C22.

### N1 - Program gate pinned to the roadmap reference (fixed)

- `check-program.mjs:24-40` parses `roadmap.md`'s Reference (`b618a724`) and lists/reads reference
  files via `git ls-tree` / `git show` at that commit instead of the moving checkout.
- Head run (repo root): `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
  -> `ok: 34 rows, 357 for-angular sources, 25 contracts`, exit 0 (0.72 s); same with explicit
  `../for-angular` argument, exit 0. The sibling repository was not modified by this run.
- Reference state: `../for-angular` HEAD moved again during the run (`94cd1850` -> `ab55080e`);
  `git ls-tree` at `b618a724` gives 1143 `.ts/.tsx` files vs 1172 at HEAD (context-menu added), so
  the gate now ignores that drift as intended. `b618a724` is an ancestor of the R14 row pin
  `60d5fd9b`; `git diff --name-status b618a724 60d5fd9b -- src/lib` has no added/deleted lib
  sources, so the ownership/inventory result is the same at both pins.
- Module header comment (`check-program.mjs:4-8`) documents the pin behaviour.

### StrictMode fix (preserved)

- `src/lib/hooks/useRgxList.ts:1022-1027` re-seeds `stateRef.current.data` from `optionsRef.current.data`
  on effect setup; it runs before the source snapshot effect and before consumer effects, and the
  unmount cleanup clearing `state` remains. Case `keeps customSource preloaded rows under StrictMode`
  passes at the head (and, per `R14-PROOF-FIX.md`, failed before the fix with zero rows).

## Proofs rerun at the head

Commands run from the repository root, foreground, sequentially.

| Command | Result |
| --- | --- |
| `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list.spec.tsx tests/unit/components/table.spec.tsx` | 2 suites / 12 tests passed (`list` 6, `table` 6) |
| 9 remaining R14 specs (`pagination`, `searchbar`, `filter`, `list-item`, `editable-table`, `lists-contract`, `lists-theme-parity`, `list-row-mapper`, `list-model-handlers`) | 9 suites / 35 tests passed (matches `checks.md` counts 3+5+5+5+3+4+1+5+4) |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npm run test:all` | 294 suites / 3693 tests passed (102.1 s), exit 0 |
| `npm run build:prod && npm run test:lib` | `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`, exit 0 |
| `npm run test:circular` | `no circular dependency was found in your project.`, exit 0 |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | `ok: 34 rows, 357 for-angular sources, 25 contracts`, exit 0 |
| `npm run build:demo` | `✓ built in 23.89s`, exit 0 |
| Playwright probe of `dist-demo` `/list-model` | 4 list rows, no empty state, 0 page errors |
| `grep -q "R15 route-handlers" .../plan.md` | exit 0 (4 matches) |
| `python3 .../spec-lean/scripts/validate_plan.py .../plan.md` | `0 error(s), 0 warning(s)` |
| `python3 .../spec-lean/scripts/validate_checks.py .../checks.md` | `0 error(s), 4 warning(s)` (pre-existing lone-command warnings) |
| `python3 .../code-reviewer/scripts/code_quality_checker.py src/lib/components/table/DecafTable.tsx --json` | score 81 (B), structural heuristics only (length/complexity/magic number), no critical issue |

## Notes (non-refusing)

- **N1 - `REPORT.md` proof block is historical.** Line 226 still shows the pre-pin timing (`0.08 s`;
  measured 0.72 s after the `git show` per-file pin) and line 233-234 / line 255 keep the earlier
  C34 `exit 1` / `STATUS: BLOCKED` block; the `## Review fixes - R14-REVIEW` section records the
  resolved state (`exit 0`, `STATUS: DONE`). Cosmetic only.
- **N2 - `check-program.mjs` pin maintenance.** The gate validates against the roadmap's
  `Reference` commit, while a row plan may pin a newer commit (`plan.md:6` pins `60d5fd9b`). No
  lib source differs between `b618a724` and `60d5fd9b`, so no gap today; if a future row pin adds
  lib sources, the roadmap `Reference` line must be bumped for the gate to see them.
- **N3 - `DecafTable` caption and `locale`.** With `tableCaption` defaulting to
  `component.table.title` (resolved in en/pt), a custom `locale` no longer changes the caption's
  `${locale}.title`; this conforms to door 8's `component.table.title` source and matches the
  accepted F3 fix. A literal non-key `tableCaption` string falls back to `${locale}.title`
  because `translate` returns unknown keys unchanged; the prop is a translation key by contract.
- **N4 - Untracked screenshots remain** under `evidence/` (`after-r14-*.png`,
  `review-head-*.png`); the folder is still untracked, so AC35 "no committed screenshots" holds
  only while they stay out of git.
- **N5 - Unrelated working-tree change.** `workdocs/ai/specs/features/crud/REPORT.md` is modified
  in the working tree from other work; not touched by this review.

## Documentation

No documentation fix was needed: the implementer updated
`DecafTableProps.tableCaption` JSDoc and the `check-program.mjs` module header in the same change.

## Sensitive data scan

Scanned the fix files (`demo/pages/ListModelPage.tsx`, `src/lib/components/table/DecafTable.tsx`,
`tests/unit/components/{list,table}.spec.tsx`, `check-program.mjs`) and the R14 spec/evidence text
(`checks.md`, `REPORT.md`, `R14-REVIEW.md`, `R14-REVIEW-FIXES.md`): no credential, token, key,
connection string, infrastructure detail, PII or client data. Only doc words "Tokens"/"token
report" and test fixtures appear. `workdocs/ai/project/secret-allowlist.md` does not exist. No
`.npmtoken`/`.token`/`.env*` read.

## Tokens

- reviewer: not available (harness exposes no token report for this run; not estimated)
- implementer report (`REPORT.md`, `R14-REVIEW-FIXES.md`): recorded as `not available` (present)

STATUS: DONE
