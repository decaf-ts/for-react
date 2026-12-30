# R27 proof correction

- Date: 2026-12-30
- Branch: `DECAF-895_newForReact`, in place (no commit, no push, no install, no worktree, no subagent; per task page)
- Task page: `prompts/for-react-r27-proof-fix.md` (`page_id 01a2c808-80a9-7697-a679-32ac81f4ccbe`, not truncated)
- Inputs read: `workdocs/ai/specs/features/scrum/evidence/R27-REVIEW.md`,
  `workdocs/ai/specs/features/scrum/checks.md`, `workdocs/ai/specs/features/scrum/REPORT.md`

## Finding 1 - C20 class proof narrowed (owner-authorized)

The refusing finding in `evidence/R27-REVIEW.md` recorded that the C20 class grep exited 1 because
the three byte-equal for-angular reference theme maps (`C3`/`AC3`) contain
`dcf-scrum-backlog__*` and `dcf-scrum-sprint-board__*` class strings.

Owner authorized narrowing only the C20 proof grep to exclude the reference `theme.ts` maps:

- `workdocs/ai/specs/features/scrum/checks.md` C20 proof line 158:
  - before: ``! grep -rq "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests``
  - after: ``! grep -rq --exclude='theme.ts' "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests``

Unchanged: the C20 criterion text, C3 and its parity proof, all other checks, component code,
shared files, other rows and specs. The class grep still covers `src`, `demo` and `tests` except
`theme.ts` basenames; C3's parity spec proves the three theme maps stay byte-equal to the
for-angular reference.

Remaining matches excluded by the proof are the reference theme map strings only:

```
src/scrum/components/scrum-sprint-board/theme.ts:12:  title: 'dcf-scrum-sprint-board__title break-words font-semibold leading-snug text-gray-900 dark:text-white',
src/scrum/components/scrum-backlog/theme.ts:15:  card: 'dcf-scrum-backlog__card flex min-w-0 flex-col gap-2',
src/scrum/components/scrum-backlog/theme.ts:16:  title: 'dcf-scrum-backlog__title break-words font-semibold leading-snug text-gray-900 dark:text-white',
src/scrum/components/scrum-backlog/theme.ts:17:  assignment: 'dcf-scrum-backlog__assignment min-w-0',
src/scrum/components/scrum-backlog/theme.ts:18:  control: 'dcf-scrum-backlog__control w-full',
```

Finding 2 (R26 commit/start gate) is deferred to the orchestrator's commit phase, per the task page.

## C20 proofs rerun (verbatim)

```
$ grep -q "DecafSprintSelector" demo/pages/ScrumPage.tsx && grep -q "DecafScrumBacklog" demo/pages/ScrumPage.tsx && grep -q "DecafScrumSprintBoard" demo/pages/ScrumPage.tsx
exit=0
$ ! grep -q "scrum.css" demo/main.tsx
exit=0
$ ! grep -q "scrum/styles.css" README.md src/scrum/README.md
exit=0
$ ! grep -rq "BacklogComponent\|SprintBoardComponent\|SprintSelectorComponent" src/scrum demo/pages/ScrumPage.tsx tests/unit/scrum* tests/unit/components/*scrum* tests/playwright/scrum-*
exit=0
$ ! grep -rq --exclude='theme.ts' "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests
exit=0
$ ! grep -rqE "(^|[^A-Za-z])(Backlog|SprintBoard|SprintSelector)([^A-Za-z]|$)" src/scrum demo/pages/ScrumPage.tsx
exit=0
```

## Run scrum (C20 final proof, includes C3 parity)

```
Test Suites: 8 passed, 8 total
Tests:       80 passed, 80 total
Snapshots:   0 total
Time:        4.758 s, estimated 5 s
```

Suites: `sprint-selector.spec.tsx` (18), `scrum-sprint-board.spec.tsx` (14),
`scrum-backlog.spec.tsx` (25), `scrum-contract.spec.tsx` (6), `scrum-theme-parity.spec.ts` (1),
`scrum-utils.spec.ts` (6), `scrum-subpath-isolation.spec.ts` (6),
`scrum-packaging.spec.ts` (4).

## Changed paths

- `workdocs/ai/specs/features/scrum/checks.md` (C20 proof grep narrowed to exclude `theme.ts`)
- `workdocs/ai/specs/features/scrum/REPORT.md` (`## Review fixes - R27-REVIEW` section added)
- `workdocs/ai/specs/features/scrum/evidence/R27-PROOF-FIX.md` (this file)

No component code, shared files, other rows or specs were changed. No sensitive data read,
printed or written.

## Tokens

- implementer: not available (harness exposes no token report for this run; not estimated)

STATUS: DONE
