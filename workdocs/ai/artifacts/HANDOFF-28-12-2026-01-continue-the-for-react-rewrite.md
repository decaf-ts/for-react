---
author: claude-code/claude-sonnet-5-6
session: 7c98e41e-76c8-4bd4-ade7-25a2e767765a
date: 2026-12-28
status: open
---

# Handoff: continue the for-react rewrite (next row: R02)

## Goal of next session

Rewrite `for-react` to the `for-angular` pattern, following the roadmap, `src/lib` first (R02 to R16).

## State of play

- Branch `DECAF-895_newForReact`, local only (nothing pushed).
- R00 and R01 (engine core, 63 checks) are built. A separate reviewer asked for changes
  (`workdocs/ai/reports/for-react-r01-review.md`, 12 findings); all were fixed in `076f807` and
  `e2fdafa` (`workdocs/ai/reports/for-react-r01-fix.md`). **The fixes were not reviewed again.**
- Last check: `npm run lint` exit 0, `npm run test:all` run again after the fixes (see the commit of this file).
- Dependencies are installed (`npm run do-install`); `package-lock.json` did not change.

## Open decisions

- None blocking. The owner approved all remaining row plans in advance (`POLICY.md`, "Approval"): each row
  writes `plan.md` and `checks.md`, builds and verifies without waiting. A choice that changes scope,
  public API or behaviour and is not already decided is still asked.
- The `ngx-decaf-*` tags were kept on a recommendation the owner accepted; no note from the original author
  explains them.

## How the owner wants it run

- `claudep` only: it implements, and a second `claudep` session reviews.
- Work silently; report each delivery in a few lines. Save the orchestrator's tokens.
- The owner speaks Portuguese. No push unless the owner orders it.

## Running claudep

- `claude` does not trust the `for-react` folder yet, and only the owner may accept that prompt. Until then,
  launch from the parent `decaf-ts` folder (already trusted) and make the prompt `cd` into `for-react`.
- One closed prompt per run, as an ai-memory page; runs of one to three slices; watch with one Monitor.

## Skills to use

- `runner`: launch and follow `claudep`.
- `spec-lean` (in `for-angular/workdocs/ai/skills`): plan, checks, build, verify for each row.
- The skills `POLICY.md` lists for the row.

## Artifacts

- `workdocs/ai/specs/features/for-react-new-pattern-program/` (`roadmap.md`, `inventory.md`, `POLICY.md`)
- `workdocs/ai/specs/features/react-engine-core/` (`plan.md`, `checks.md`)
- `workdocs/ai/reports/for-react-r01-*.md`
- `AGENTS.md`
