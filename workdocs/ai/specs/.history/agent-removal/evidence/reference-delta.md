# Reference delta - R17 agent-removal

- Reference: for-angular `DECAF-26_newForAngular` HEAD `285fee53321e29ddbbb66ff312ebe9fd149a1342` (read-only;
  moved from the roadmap pin `b618a724`).
- Paths: the program roadmap row R17 has no for-angular reference paths (`R17 agent-removal | target src/agent/ |
  reference [] | contracts []` in `scopes.json`).
- Reference state: `find ../for-angular/src -iname "*agent*"` returns only
  `src/lib/i18n/agent-translate-fallback.pipe.ts` and its spec; there is no `../for-angular/src/agent` or agent
  subpath. `inventory.md` section 3.1 records that the `agent` entry left for-angular on 2026-12-26
  (`5229227c`, "it belongs to the harness") and lists the agent components as removed under AD-001.
- Consequence: the R17 removal deletes the for-react-only `./agent` surface retired by AD-011; no reference file
  changes apply to this row. The for-react `src/lib/i18n/agent-translate-fallback.ts` helper is a React helper
  used by `/terminal`, not the for-angular pipe, and stays (E16).
