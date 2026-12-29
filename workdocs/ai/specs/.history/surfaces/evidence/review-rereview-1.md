# R07 surfaces - re-review 1 (F1 fix)

- **Verdict:** APPROVED
- **Head under review:** `6838e2b` (`DECAF-895_newForReact`), fix commit `6908b10`, previous review head
  `63b0331` (evidence commit of the first review; code head `2fb42c6`).
- Incremental diff inspected: `git diff 63b0331..6838e2b` - two files only: `demo/main.tsx` (2 lines removed) and
  `workdocs/ai/specs/features/surfaces/REPORT.md` (the "Fix round 1 - F1" section). No other code changed.
- Working tree: only the pre-existing untracked files (`workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`, archived prompt files under `workdocs/ai/specs/.history/`). No uncommitted code.
- Code index: not used - no Graphify (`graphify-out/` absent) and no CodeGraph (`.codegraph/` absent) index in
  this checkout.

## Refusing finding F1 - resolved

- `demo/main.tsx` now drops `import "../src/lib/components/card/card.component.css";` and
  `import "../src/lib/components/empty-state/empty-state.component.css";` (the two deleted stylesheets). No other
  code touched by the fix.
- Proof at head `6838e2b`:
  - `npm run build:demo` (`vite build`) exits 0: `✓ built in 22.40s` (the only messages are the existing
    chunk-size warning and dynamic-import notices; this replaces the previous exit 1
    `Could not resolve "../src/lib/components/card/card.component.css" from "demo/main.tsx"`).
  - `npx tsc --noEmit -p tsconfig.demo.json` exits 0, no output.
  - `grep -rn "card\.component\.css\|empty-state\.component\.css\|RgxCard\|RgxContainer\|RgxEmptyState" demo`
    returns no matches (`NO_LEGACY_REFS_IN_DEMO`).
  - `git status --porcelain` after the build shows only the pre-existing untracked files (`dist-demo` is ignored).
- F1 is resolved with proof at the new head. No remaining refusing finding.

## Notes

- The non-refusing notes of `evidence/REVIEW.md` (unported `dcf-flex*` utilities, parity spec reading the live
  sibling checkout, card getter class strings, list/table `empty` option title/subtitle, inert `dcf-color-*`,
  async Storybook dark hydration) are unchanged by this fix round.
- The `REPORT.md` fix-round notes quote the same fix command results the reviewer reproduced (`build:demo` 0,
  demo tsc 0, lint 0, tsc 0); no new claim to verify.

## Verdict on flagged decision introduced by the fix round

- **Implementer: `demo/main.tsx` edited outside the prompt's `## Files to change` list** - HOLDS. S6 deleted the
  two stylesheets and `demo/main.tsx` imported them; POLICY W2 requires updating `demo/` importers with the
  deletion, and the fix is the two removed import lines.

## Commands run

| Command | Result |
| --- | --- |
| `git diff --stat 63b0331..6838e2b` | `2 files changed, 22 insertions(+), 2 deletions(-)` (`demo/main.tsx` 2 deletions, `REPORT.md` 22 insertions) |
| `grep -rn "card\.component\.css\|empty-state\.component\.css\|RgxCard\|RgxContainer\|RgxEmptyState" demo` | no matches |
| `npm run build:demo` | exit 0, `✓ built in 22.40s` |
| `npx tsc --noEmit -p tsconfig.demo.json` | exit 0, no output |

## Tokens

reviewer: not available (harness exposes no token counters)

APPROVED
