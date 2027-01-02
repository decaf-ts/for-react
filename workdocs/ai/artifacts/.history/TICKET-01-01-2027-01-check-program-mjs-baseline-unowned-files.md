---
author: claude/neutron
session: 62e9d8ea-def3-4ff3-9a8a-05c90b3a7a63
date: 2027-01-01
---

# TICKET-01-01-2027-01 — Program gate baseline: 306 for-react source files owned by no row

Found on 2027-01-01 while executing the charts/dashboard parity task
(`workdocs/ai/specs/angular-parity/REPORT-charts-dashboard.md`) and its review
(`workdocs/ai/specs/angular-parity/REVIEW-charts-dashboard.md`, finding M5). Per the root
`AGENTS.md` governance ("Baseline test failures are owned and fixed, not carried"), a red gate
must have a tree-wide owner ticket; this ticket owns the pre-existing red baseline so other rows
can cite it until it lands.

## What is missing

`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` exits 1 on an
untouched tree because 306 tracked `src/**/*.ts(x)` files match no row in
`workdocs/ai/specs/features/for-react-new-pattern-program/scopes.json`. No open artifact in
`workdocs/ai/artifacts/` covered this baseline before this ticket.

Reproduction from the repository root:

```bash
node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
echo exit:$?
# exit:1
# stdout: 306 lines, e.g.
# for-react src/ascii-core/banner.ts: owned by 0 rows
# for-react src/ascii-core/index.ts: owned by 0 rows
# ...
# for-react src/lib/components/skeleton/theme.ts: owned by 0 rows
```

`grep -c "owned by 0 rows"` on the output is 306. Categories observed in the output:

- `src/ascii-core/**`, `src/ascii-kit/**`, `src/ascii/**`
- `src/lib/components/context-menu/**`, `dialog/**`, `dialog-section/**`, `skeleton/**`

None of the charts, builders or dashboard-builder files appears in the list: the gate itself runs
to completion and reports only the unowned-file errors above.

## Suggested fix / starting point

1. Decide per category in `workdocs/ai/specs/features/for-react-new-pattern-program/` whether the
   files belong to an existing row (assign prefixes in `scopes.json`) or to the program's
   `excluded` pseudo-row (source `check-program.mjs:22`), and keep `inventory.md` in sync for the
   for-angular counterparts if the row inventory changes.
2. Re-run the command above and expect exit 0 before closing this ticket.
3. Any other row that sees the gate red may cite this ticket as the baseline owner until then.

The agent that resolves this MUST move this file to `workdocs/ai/artifacts/.history/` in the same
change that completes it; in a team-mode session the orchestrator's closing commit does it, after
the reviewer approves.
