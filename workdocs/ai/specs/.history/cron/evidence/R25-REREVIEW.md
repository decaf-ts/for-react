# R25 cron re-review

Reviewer: independent re-review run, 2026-12-30, branch `DECAF-895_newForReact`.
Work folder: `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`HEAD == base`; R25 and its fix lane are
uncommitted in the working tree).
Reviewed fix evidence: `workdocs/ai/specs/features/cron/evidence/R25-FIX.md` against
`workdocs/ai/specs/features/cron/evidence/R25-REVIEW.md` (CHANGES REQUESTED).
Reference: `../for-angular` `80bb2db4` (read-only).

Code index: `not used: no .graphify-out/ and no .codegraph/ index in the checkout; the changed
files were opened directly.`

## Finding disposition

### F1 (Blocker, door 7 / AC27 / C26) - FIXED

- `src/tailwind.lib.css:32` carries `@source "./cron/**/*.{ts,tsx}";`; `src/tailwind.lib.css:33`
  carries the cron marker comment (matches the camera/scanner marker pattern).
- `src/assets/core.css` was regenerated (`npm run build:prod` ran `scripts/build-lib-css.mjs`,
  `[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css`); the cron
  marker line is `src/assets/core.css:6` and the compiled utilities used by `src/cron/**`
  (`flex`, `gap-2`, `dark\:text-white`) are present in the shipped file.
- Exact proofs at this head:
  - `grep -q '@source "./cron/\*\*/\*.{ts,tsx}";' src/tailwind.lib.css` -> exit 0
  - `grep -c cron src/assets/core.css` -> `1`
  - `grep -o dcf-cron-selector-clear src/assets/core.css` -> `dcf-cron-selector-clear`

### F2 (Major, REPORT.md proof gap / AC25 / AC30 / C26) - FIXED

- `workdocs/ai/specs/features/cron/REPORT.md:208-351` adds the implementer completion report:
  changed files, React-inapplicable reference case list (`:255-293`), flagged decisions
  (`:295-309`), sequential gate proofs (`:311-331`), Storybook visual check record (`:333-343`)
  and the implementer token line (`:347`, `not available`).
- Planner sections (`REPORT.md:1-206`) remain intact.
- `grep -q "Storybook visual check" workdocs/ai/specs/features/cron/REPORT.md` -> exit 0
- `grep -q "R13-R15 preserved" workdocs/ai/specs/features/cron/REPORT.md` -> exit 0

### F3 (Major, checks.md C20 fixed test name) - FIXED (one stale count note below)

- `tests/unit/components/cron-selector-field.spec.tsx:479` defines
  `it("opens the builder blank on create when not required", ...)` with the exact required name;
  `grep -c` -> `1`.
- The test asserts real behavior: a non-required `collapsable={false}` CREATE field renders the
  builder root, leaves the bound control falsy (not `0 9 * * *`), and renders expression `-`. It
  is not a tautological test; it exercises the `open` seed logic in
  `DecafCronSelectorField.tsx:130-143` and the `usesDefault`/`cronValue` branches.
- Field spec now has 23 cases (run below); fixed counts updated in `checks.md:22,25` and
  `plan.md:193,309` (23 cases). No criterion, check or proof text was weakened.
- Note (Minor): `plan.md:296` still says `(35 + 4 + 22 + 1 + 3 cases)` and the planner sections
  (`REPORT.md:42,114,127`) plus the frozen prompt files still mention the old 22-case count.
  Bookkeeping only; all normative counts and proofs are 23/accurate.

### F4 (Major, untranslated clear button) - FIXED

- `component.cron_selector.clear_schedule` added at `src/lib/i18n/data/en.json:1194`
  (`Clear schedule`) and `src/lib/i18n/data/pt.json:1194` (`Limpar agendamento`), inside the
  existing `cron_selector` namespace.
- The clear-button test asserts the translated `aria-label` in both languages
  (`tests/unit/components/cron-selector-field.spec.tsx:616-617` EN, `:638-639` PT); the test
  passes in the 23-case field suite.

## Criterion and scope review

- `checks.md` still has 26 checks in 4 slices, 7 one-way doors; `plan.md` still has 30 criteria.
  No criterion, check, proof name or scope line was removed or weakened; only the fixed field
  count 22 -> 23 was updated.
- Flagged decisions reviewed:
  - tailwind marker comment (mirrors scanner/camera pattern, no behavior change) - acceptable.
  - fixed count bump 22 -> 23 (required by the exact C20 proof name) - acceptable, subject to the
    minor stale-count note above.
  - `en.json`/`pt.json` cron key edit (required by AC28, explicitly allowed by the task page) -
    acceptable; the JSON diff adds only the cron key plus concurrent camera/scanner keys owned by
    other rows.
- Scope: fix-lane edits stay on `src/tailwind.lib.css`, `src/assets/core.css`,
  `src/lib/i18n/data/{en,pt}.json` (one cron key each), `tests/unit/components/cron-selector-field.spec.tsx`,
  `workdocs/ai/specs/features/cron/**` and the untracked screenshot
  `evidence/R25-FIX-storybook-builder-light-1280.png`. No commit, push or install was made.
- Legacy specs absent (C25 grep proof exit 0). `src/cron/**` unchanged in the fix lane.
- Sensitive-data scan of the diff, `REPORT.md`, `R25-FIX.md` and `evidence/**`: no credential,
  token, key, connection string, PII or client data (only local paths/ports and test assertions).

## Gates (run sequentially at this head)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 (`eslint .`) |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 (`No errors found`) |
| Cron suites (builder, lazy, field, parity, demo, packaging) | 6 suites / 70 tests passed (35+4+23+1+3+4); exit 0 |
| `npm run test:all` (first run, before rebuild) | exit 1: 3 failed suites / 5 failed tests, all unrelated packaging specs (`calendar-packaging`, `charts-packaging`, `math-packaging`) against a stale `lib/` (missing `lib/esm/lib/utils/helpers.js`, chart types/CSS); external to R25 |
| `npm run build:prod` | exit 0; regenerated `src/assets/core.css`; `[bundle-styles] wrote lib/cron/styles.css from 0 stylesheets` |
| `npm run test:lib` | exit 0; `test:lib OK - 16 esm, 15 cjs and 62 declared targets verified` |
| `npm run test:all` (rerun after rebuild) | exit 0; `Test Suites: 354 passed, 354 total`; `Tests: 3926 passed, 3926 total` |
| `npm run test:circular` | exit 0; no circular dependency found |
| `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0; `ok: 34 rows, 357 for-angular sources, 25 contracts` |

C25/C26 grep proofs at head:

```text
grep -q '@source "./cron/**/*.{ts,tsx}";' src/tailwind.lib.css              -> exit 0
grep -q "Storybook visual check" workdocs/ai/specs/features/cron/REPORT.md -> exit 0
grep -q "R13-R15 preserved" workdocs/ai/specs/features/cron/REPORT.md      -> exit 0
four legacy specs absent                                                   -> exit 0
grep -c 'opens the builder blank on create when not required' <field spec> -> 1
```

## Notes

- N-old1/N-old2 (demo copy, demo styling) remain with R33 as recorded in `R25-REVIEW.md`.
- `plan.md:296` and planner `REPORT.md` lines retain the pre-fix 22-case count; recommendation for
  R33/spec housekeeping only, no proof or criterion impact.

## Tokens

- reviewer: not available (harness exposes no token report for this run)

## Verdict

APPROVED - F1, F2, F3 and F4 are fixed with run proofs; all gates pass at this head; the stale
22-case mention in `plan.md:296` is a bookkeeping note only.

STATUS: DONE
