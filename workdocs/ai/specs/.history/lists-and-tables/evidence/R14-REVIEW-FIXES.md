# R14 review fixes

- Date: 2026-12-30
- Branch: `DECAF-895_newForReact`, working tree only (no commits, no push, no installs, no
  worktrees, no other agents; base `d42839210fd30e6b0f590e90489b445699e421cd` plus the uncommitted
  R14 row).
- Prompt page: `prompts/for-react-r14-review-fixes.md` (`page_id 01a2c5b7-2d80-762b-9424-c3273f72333b`, not
  truncated).
- Input: `evidence/R14-REVIEW.md` refusing findings F1, F2, F3 and note N1.

## Findings fixed

### F1 - Demo `ListModelPage` rendered the empty state

- Cause: `DecafList` received `model` and `data` without `customSource`, so `useRgxList` took the
  repository path (`hasModelSource` true) and queried the empty repository.
- Fix: `demo/pages/ListModelPage.tsx` now passes `customSource` to `DecafList` (props-only
  migration, matching the reference demo). No other demo prop changed.
- Regression proof: new list spec case `renders the demo ListModelPage sample rows when a model
  is bound` renders the real `ListModelPage`, waits for 4 `ion-item.dcf-list-item` rows, asserts no
  `.dcf-list-empty` and the first vendor (`google`) is present.

### F2 - Recorded proofs out of date after `R14-PROOF-FIX`

- `checks.md` test counts corrected: list `4` -> `6`, table `5` -> `6`; proof lines added for the
  demo case (C30) and the caption case (C22). No criterion weakened or removed.
- `REPORT.md` updated: list proof `6 passed`, table proof `6 passed`, full suite `294 suites /
  3693 tests`, the StrictMode fix from `evidence/R14-PROOF-FIX.md` and its regression case
  recorded, the C34 plan-wording deviation marked resolved (`grep` now exits 0), and a
  `## Review fixes - R14-REVIEW` section added.

### F3 - `DecafTable` caption ignored `tableCaption`

- Cause: `DecafTable.tsx` translated `${locale}.title` first, which resolves to
  `component.list.title` ("Data list"), so the `tableCaption` branch was unreachable.
- Fix: caption resolves `tableCaption` first (default `component.table.title`), falling back to
  `${locale}.title` when the key does not resolve:
  ```tsx
  const captionTranslated = translate(tableCaption);
  const caption =
    captionTranslated && captionTranslated !== tableCaption
      ? captionTranslated
      : translate(`${locale}.title`);
  ```
  Default caption is now "Data table" (`component.table.title`), matching door 8. Editable table
  caption was already `translate(tableCaption)` and is unchanged.
- Regression proof: new table spec case `resolves the caption from tableCaption before the locale
  title` asserts the default caption is "Data table" and a custom
  `tableCaption="component.table.filter.label"` renders "Filter".
- Documented symbol updated: `DecafTableProps.tableCaption` JSDoc records the resolution order.

### N1 - Program gate reference drift

- Cause: `check-program.mjs` read the reference working tree (`git ls-files src`, file contents
  from disk), so `../for-angular` HEAD moving to `94cd1850` (context-menu, owned by no row) turned
  the gate red with four errors.
- Fix: the script now reads `roadmap.md`'s pinned reference commit
  (`- **Reference.** for-angular \`b618a724\``) and lists/reads reference files via `git ls-tree`
  at that commit and `git show <commit>:<file>`. The moving checkout and its uncommitted edits no
  longer affect the gate. Verified the same gate body passes at `b618a724` and at the R14 pinned
  `60d5fd9b` (both `ok: 34 rows, 357 for-angular sources, 25 contracts`); the sibling repository
  was not altered.
- Documented symbol updated: script module header.

## Command results (run sequentially from the repository root)

```
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/list.spec.tsx
  -> Test Suites: 1 passed, 1 total / Tests: 6 passed, 6 total (3.707 s)
     ✓ renders the demo ListModelPage sample rows when a model is bound
     ✓ keeps customSource preloaded rows under StrictMode

NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/table.spec.tsx
  -> Test Suites: 1 passed, 1 total / Tests: 6 passed, 6 total (1.56 s)
     ✓ resolves the caption from tableCaption before the locale title

NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/editable-table.spec.tsx tests/unit/surface.spec.ts
  -> Test Suites: 2 passed, 2 total / Tests: 12 passed, 12 total (1.411 s)

npm run lint
  -> exit 0

npx tsc --noEmit -p tsconfig.json
  -> TypeScript: No errors found, exit 0

npm run test:all
  -> Test Suites: 294 passed, 294 total / Tests: 3693 passed, 3693 total (105.519 s), exit 0

npm run build:prod && npm run test:lib
  -> test:lib OK — 13 esm, 12 cjs and 50 declared targets verified, exit 0 (25.33 s)

npm run test:circular
  -> no circular dependency was found in your project., exit 0

node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
  -> ok: 34 rows, 357 for-angular sources, 25 contracts, exit 0

npm run build:demo
  -> ✓ built in 21.34s, exit 0 (21.96 s)

grep -q "R15 route-handlers" workdocs/ai/specs/features/lists-and-tables/plan.md
  -> exit 0

python3 .../spec-lean/scripts/validate_plan.py workdocs/ai/specs/features/lists-and-tables/plan.md
  -> 0 error(s), 0 warning(s), exit 0

python3 .../spec-lean/scripts/validate_checks.py workdocs/ai/specs/features/lists-and-tables/checks.md
  -> 0 error(s), 4 warning(s) (pre-existing lone-command warnings), exit 0
```

Before the fixes, `check-program.mjs` failed with:

```
for-angular src/lib/components/context-menu/context-menu.component.ts: owned by 0 rows
for-angular src/lib/components/context-menu/context-menu.component.ts: not in inventory.md
for-angular DcfContextMenuComponent: not in inventory.md
for-angular src/lib/components/context-menu/theme.ts: owned by 0 rows
exit=1
```

After the fix it exits 0 as shown above.

## Files changed

- `demo/pages/ListModelPage.tsx` - added `customSource` to the `DecafList` call.
- `src/lib/components/table/DecafTable.tsx` - caption resolves `tableCaption` first with
  `${locale}.title` fallback; `tableCaption` JSDoc updated.
- `tests/unit/components/list.spec.tsx` - imported `ListModelPage` and added the demo data
  regression case.
- `tests/unit/components/table.spec.tsx` - added the custom caption regression case.
- `workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - reference pinned
  to the roadmap commit via `git ls-tree`/`git show`.
- `workdocs/ai/specs/features/lists-and-tables/checks.md` - counts and proofs updated.
- `workdocs/ai/specs/features/lists-and-tables/REPORT.md` - proofs, StrictMode record and review
  fixes updated.
- `workdocs/ai/specs/features/lists-and-tables/evidence/R14-REVIEW-FIXES.md` - this file.

## Flagged decisions

- DECISION FLAGGED FOR REVIEW: pin `check-program.mjs` to the roadmap reference commit
  `b618a724` parsed from `roadmap.md` vs adding `context-menu` to `scopes.json`/`inventory.md` -
  the roadmap defines the program reference and states the branch is moving; pinning keeps the
  gate stable and consistent with the recorded reference, and both `b618a724` and the R14 pinned
  `60d5fd9b` pass the gate. No sibling repo change.
- DECISION FLAGGED FOR REVIEW: `DecafTable` caption resolves `tableCaption` before
  `${locale}.title`, falling back to `${locale}.title` when the key does not resolve (reviewer
  suggested order) vs keeping the previous locale-first fallback - door 8 fixes the source at
  `component.table.title` (default "Data table") and the regression test proves a custom catalog
  key overrides it.

## Documented symbols

- `DecafTableProps.tableCaption` (`src/lib/components/table/DecafTable.tsx`).
- `check-program.mjs` module header comment.

## Tokens

- implementer: not available (harness exposes no token report for this run)

STATUS: DONE
