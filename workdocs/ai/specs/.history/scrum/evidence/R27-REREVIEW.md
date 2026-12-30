# R27 scrum re-review of the proof-fix lane

**Re-reviewed at:** uncommitted working tree on branch `DECAF-895_newForReact`
(HEAD `d42839210fd30e6b0f590e90489b445699e421cd`; R26 and R27 are uncommitted by owner
instruction). **Work folder:** `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
**Code index:** not used - no `.codegraph/` and no `graphify-out/` in this checkout; targets
located by path and grep. **Task page:** `prompts/for-react-r27-rereview.md`
(`page_id 01a2c861-7000-7102-848b-2a7698647dd4`, not truncated).

## Verdict

**APPROVED**

Both refusing findings of `R27-REVIEW.md` are dispositioned: finding 1 (C20 class grep vs C3
byte-equal reference themes) is resolved by the owner-authorized proof narrowing; finding 2 (R26
start gate) is deferred to the orchestrator commit phase by owner instruction and is recorded
below as a commit-order obligation.

## Finding 1 - C20 class proof narrowed (verified)

- `workdocs/ai/specs/features/scrum/checks.md:158` now reads:
  `Proof: ! grep -rq --exclude='theme.ts' "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests`
- The C20 criterion text is unchanged (no old name class or stylesheet reference). C3 criterion
  text is intact ("byte-equal to the for-angular reference") and its proofs still pass.
- **C3 byte-equality (direct file comparison at head):**
  `cmp -s src/scrum/components/{sprint-selector,scrum-sprint-board,scrum-backlog}/theme.ts ../for-angular/src/scrum/components/<same>` -> exit 0 for all three.
  `scrum-theme-parity.spec.ts` passes (1 test, deep-equal against the pinned `ea1b604e` reference).
- **C20 proofs rerun at head (all exit 0):**
  - `grep -q "DecafSprintSelector" demo/pages/ScrumPage.tsx && grep -q "DecafScrumBacklog" demo/pages/ScrumPage.tsx && grep -q "DecafScrumSprintBoard" demo/pages/ScrumPage.tsx` -> 0
  - `! grep -q "scrum.css" demo/main.tsx` -> 0
  - `! grep -q "scrum/styles.css" README.md src/scrum/README.md` -> 0
  - `! grep -rq "BacklogComponent\|SprintBoardComponent\|SprintSelectorComponent" src/scrum demo/pages/ScrumPage.tsx tests/unit/scrum* tests/unit/components/*scrum* tests/playwright/scrum-*` -> 0
  - `! grep -rq --exclude='theme.ts' "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests` -> 0
  - `! grep -rqE "(^|[^A-Za-z])(Backlog|SprintBoard|SprintSelector)([^A-Za-z]|$)" src/scrum demo/pages/ScrumPage.tsx` -> 0
- **Proof still real:** without the exclusion the grep exits 1 (`!` -> fail), matching exactly the
  five adds in `scrum-sprint-board/theme.ts:12` and `scrum-backlog/theme.ts:15-18`; no other file
  carries those strings. `grep -rq --exclude='theme.ts' "dcf-scrum-backlog" src demo tests` exits 0,
  so the search still visits non-`theme.ts` files under `src`, `demo` and `tests` (e.g. `core.css`,
  tests). The exclusion removes only `theme.ts` basenames.
- **No other criterion changed:** folder mtimes show only
  `checks.md`, `REPORT.md` and `evidence/R27-PROOF-FIX.md` touched at 14:40 after the review
  (14:38); every component, spec and shared file predates it. The pre-fix C20 line quoted in
  `R27-REVIEW.md:23` differs from line 158 only by `--exclude='theme.ts'`.

## Finding 2 - R26 dependency (deferred, orchestrator obligation)

- `workdocs/ai/specs/features/kanban/evidence/R26-REREVIEW.md` carries **Verdict: APPROVED**
  (base `d428392`, R26 work uncommitted there too).
- R26 and R27 remain uncommitted (`git status --porcelain -- src/kanban src/scrum` shows both
  trees modified/untracked). Per the task page this read-only pass does not require a commit.
- **Orchestrator commit-order obligation:** commit R26 kanban first, then R27 scrum as its own
  slice(s), per `IMPLEMENTER-PROMPT.md` start gate and `REVIEWER-PROMPT.md`. No other open
  dependency was found.

## Row state and gates at head (sequential)

| Gate / proof | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| scrum unit suites (selector, sprint-board, backlog, contract, parity, utils, isolation, packaging) | `Test Suites: 8 passed, 8 total`; `Tests: 80 passed, 80 total` (4.67 s) |
| isolation + packaging rerun after `build:prod` | exit 0 (4 tests) |
| `npm run test:all` | `Test Suites: 354 passed, 354 total`; `Tests: 3929 passed, 3929 total` |
| `npm run build:prod && npm run test:lib` | build exit 0; `test:lib OK - 16 esm, 15 cjs and 62 declared targets verified` |
| `npm run test:circular` | no circular dependency found (260 files) |
| `node .../for-react-new-pattern-program/check-program.mjs` | `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| `npm run build-storybook` | `Storybook build completed successfully` |
| `npm run build:demo` | exit 0 (built in 19.86 s) |

The earlier external failures in `R27-REVIEW.md` (concurrent terminal lint, `@xterm/xterm`
Storybook resolve) no longer reproduce at this head.

Row surface checks:
- C1: old files (`Backlog.tsx`, `SprintBoard.tsx`, `SprintSelector.tsx`, `scrum.types.ts`,
  `scrum.css`) deleted; `types.ts`, `interfaces.ts`, `helpers.ts`, `constants.ts`,
  `register-scrum.ts` present.
- C4: `@source "./scrum/**/*.{ts,tsx}"` in `src/tailwind.lib.css`; `dcf-scrum-backlog` in
  `src/assets/core.css`; `scrum/styles.css` removed from `package.json`; `"src", "scrum"` removed
  from `scripts/bundle-styles.mjs`.
- C21: new spec files present, `tests/unit/scrum.spec.tsx` deleted, `scrum-utils.spec.ts` present,
  Playwright counts 14 / 5 and helper DOM assertions present.
- i18n: `component.scrum.*` keys exist in both `src/lib/i18n/data/en.json` and `pt.json`; the
  selector language-change test passes.
- Dark palette: `enableDarkMode` wired in the selector/board/backlog with palette tests and dark
  stories; Storybook build passes.
- Dependencies: no `@angular` import in `src/scrum`; `@dnd-kit/core@6.3.1` and
  `@dnd-kit/sortable@10.0.0` unchanged in `package.json`, loaded only by `./scrum`.

## Sensitive data

None. Scanned the flow folder (`workdocs/ai/specs/features/scrum/`) and the R27 delta
(`src/scrum`, tests, shared files) for credentials, tokens, keys, connection strings, hosts, PII
and client data; only non-secret prose ("no secret ...") matched. No allowlist entry needed.

## Notes (non-refusing)

- `plan.md:195` (AC22) and the C20 criterion prose still state the absolute class-name
  prohibition while C3 requires the byte-equal reference theme maps containing those strings. The
  proof now reflects the owner-authorized narrow reading; the owner may reword AC22 to except the
  byte-equal reference theme maps.
- `--exclude='theme.ts'` excludes any `theme.ts` basename under `src`, `demo`, `tests`, not only
  the three scrum reference maps; no current impact (only those five matches exist; the selector
  `theme.ts` holds none).
- Quality gate scripts skipped: review delta is 3 documentation files (`checks.md`, `REPORT.md`,
  `R27-PROOF-FIX.md`), under the 4-file rule.

## Tokens

- reviewer: not available (harness exposes no token report for this run; not estimated)

STATUS: DONE
