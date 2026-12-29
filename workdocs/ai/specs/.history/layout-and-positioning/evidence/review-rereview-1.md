# Review - R08 re-review 1 (fix round for R1)

**Verdict: APPROVED**

- Scope: incremental diff `039a2bb..4760c57` only (2 code/test commits + report; `git diff --stat`: 3 files,
  +169/-50):
  - `a9a30ea` - `DECAF-895: fix(visible-when): evaluate access rules once per dependency state`
    (`src/lib/directives/visible-when/DecafVisibleWhen.tsx`, `tests/unit/components/visible-when.spec.tsx`).
  - `4760c57` - `DECAF-895: docs(specs): record the R08 fix round 1 report` (`REPORT.md`, new "Fix round 1" section).
- Head under review: `4760c57807b0242b240f7101c264535f1edd0b10`; working tree had no tracked modifications.
- Code index: not used - no CodeGraph/Graphify index in this checkout (same as round 1).

## R1 resolution (refusing finding from `REVIEW.md`)

R1 was: `DecafVisibleWhen` re-invoked an async access rule on every render and left the extra Promise unobserved
(`unhandledRejection` on a rejecting async rule). Status: **RESOLVED**.

Incremental change reviewed:
- `evaluateRule` now runs inside `useMemo` keyed on `[rules, ruleName, requires, operation, data]`
  (`DecafVisibleWhen.tsx:107-110`), so the rule runs once per dependency identity - not on the re-render caused by an
  async resolution and not on unrelated parent re-renders.
- Every created Promise gets an immediate no-op rejection handler at creation (`:66-70`), so no Promise is left
  unhandled even before the effect attaches; the effect then subscribes with the `active` flag and stores the settled
  value keyed to its dependency array, discarding stale resolutions on dependency change or unmount
  (`:113-138`).
- Synchronous rules still decide during render (SSR without effects); the missing-rule warning still runs once per
  state in the effect. JSDoc of `DecafVisibleWhen` updated to "once per dependency identity".
- `tests/unit/components/visible-when.spec.tsx` adds call-count assertions to the async resolution test and a new
  spec proving one call per input state, no re-call on an unrelated re-render, one re-evaluation on input change,
  the `else` branch on rejection and no `unhandledRejection` event.

Probe rerun at the new head (`npm run build:prod` exit 0, probe against `lib/cjs/index.cjs` + jsdom, same commands as
`review-head-proofs.md`):

Rejecting async rule:
```
calls 1 text "Denied" unhandled []
```
(was `calls 2 text "Denied" unhandled [ 'rule backend failed' ]` at `29223ae`)

Resolving async rule:
```
calls after resolve 1 text "Allowed" unhandled 0
```
(was `calls after resolve 2 text Allowed`)

Task requirement (plan AC 44/45, checks C44/C45): rule evaluated once per input/rules state, resolved value drives
the branch, stale results discarded, no unhandled rejection. Met at head `4760c57`.

## Gates rerun at the new head

| Command | Result |
| --- | --- |
| `npm run lint` | exit 0 |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/visible-when.spec.tsx` | exit 0, 1 suite / 14 tests passed |
| `npm run test:all` | exit 0, `Test Suites: 234 passed, 234 total`, `Tests: 3189 passed, 3189 total` (66.207 s) |
| `npm run build:prod` | exit 0 |
| `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |

## Notes (not refusing)

1. `evaluateRule` types `rules` structurally instead of reusing the exported `AccessRules` type; cosmetic.
2. The new spec registers a `process.on("unhandledRejection")` listener inside the test and removes it in `finally`;
   clean.
3. `REPORT.md` fix-round section records the same probe outputs (`calls 1 text "Denied" unhandled []`) and the affected
   gates; consistent with this rerun.

## Tokens

reviewer: not available (harness exposes no token counters).
