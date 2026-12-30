# R27 independent review - scrum

**Reviewed at:** `d42839210fd30e6b0f590e90489b445699e421cd` + uncommitted working tree
(HEAD == base; R27 is uncommitted). **Work folder:**
`/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
**Code index:** not used - no Graphify index (`graphify-out/` absent) and no CodeGraph index
(`.codegraph/` absent); mapped from the code map.

## Verdict

**CHANGES REQUESTED**

The implementation itself matches plan doors 1-6 and AC1-AC23, and every scrum proof
group and gate rerun is green (18/14/25/6/1/6/6/4, Playwright 14+5, tsc, scoped lint,
test:all, build:prod/test:lib, circular, check-program, build:demo). Two refusing findings
remain:

## Refusing findings

### 1. checks.md C20 class proof is red by construction (spec conflict) - Major

- **Proof at head:**
  `! grep -rq "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests`
  exits 1. Matches:
  - `src/scrum/components/scrum-sprint-board/theme.ts:12` (`dcf-scrum-sprint-board__title`)
  - `src/scrum/components/scrum-backlog/theme.ts:15,16,17,18` (`dcf-scrum-backlog__card|title|assignment|control`)
- **Required by the task:** C20 requires no matches under `src`, `demo`, `tests`; C3 and
  AC3 require the three `theme.ts` maps byte-equal to for-angular `ea1b604e`, and the
  reference maps contain those exact class strings. Satisfying C3 makes C20 impossible;
  satisfying C20 violates C3.
- **Status:** The implementer kept C3 (byte-equal reference themes) and flagged the
  conflict in `REPORT.md` and both evidence files. No code change can satisfy both.
- **Required resolution:** Owner amends the spec: either narrow C20's class proof to
  exclude the reference theme maps (e.g. `--exclude='*/theme.ts'` under `src/scrum/components`),
  or change C3 to allow sanitized theme class names. Until one is amended, the row has a
  red `checks.md` proof and cannot be approved.

### 2. R26 start gate is not met and the row has no commits - Major

- **Proof at head:**
  - `git log --oneline -1` -> `d428392 DECAF-895: docs(handoff): hand off the for-react
    rewrite before R13 run A` (the base commit).
  - `git status --porcelain -- src/kanban` -> the R26 kanban rewrite is still uncommitted
    (`D src/kanban/KanbanBoard.tsx`, `D src/kanban/KanbanCard.tsx`, `?? src/kanban/components/`,
    `?? src/kanban/{helpers,interfaces,register-kanban,types}.ts`, `M src/kanban/public-api.ts`).
  - `git status --porcelain -- src/scrum` -> all R27 files are uncommitted (`D`/`M`/`??`).
  - `REPORT.md`/`evidence/R27-COMPONENTS.md`/`evidence/R27-INTEGRATION.md`: "No commit or
    push was made, per the prompt page."
- **Required by the task:** `IMPLEMENTER-PROMPT.md` start gate: "do not start the build
  until the in-flight R26 `kanban` implementation is committed on the branch ... If R26
  is still uncommitted when you start, report it and wait/report instead"; one commit per
  slice; the R27 shared commit follows R26's shared commit. `REVIEWER-PROMPT.md`: confirm
  R26 was committed before the R27 slices, per the flagged decision in `REPORT.md`.
- **Consequence:** The flagged R26 dependency decision in `REPORT.md` ("start only after
  R26 lands on the branch") was not honored; the R26 and R27 changes are interleaved in
  one uncommitted working tree. The gate cannot be confirmed.
- **Required resolution:** Commit R26's kanban work first (or obtain an explicit owner
  waiver of the start gate), then land R27 as its own slices/commit; otherwise the row
  stays refused.

## External gate failures (not R27)

- `npm run lint` - exit 1 at head: 4 `@typescript-eslint/no-unused-vars` errors in the
  concurrent terminal row (`src/terminal/components/terminal-approval/DecafTerminalApproval.tsx:97`,
  `terminal-emulator/DecafTerminalEmulator.tsx:165`, `terminal-question/DecafTerminalQuestion.tsx:90`,
  `terminal-surface/DecafTerminalSurface.tsx:102`, all `refreshing`). R27 scoped lint is
  clean (`ESLint: No issues found`).
- `npm run build-storybook` - exit 1 at head: Rollup failed to resolve `@xterm/xterm` from
  `src/terminal/components/terminal-emulator/terminal-xterm-loader.ts` (concurrent terminal
  row). The implementer's `REPORT.md` recorded Storybook success earlier; the tree moved
  under concurrent rows. Dark-mode/375 px Storybook visual check could not be re-run at
  head for this reason.
- `npm run build:demo` is green at head (19.0 s); the implementer's earlier failure was the
  concurrent storyboard row and has since been fixed by that row.

## Notes (non-refusing)

- REPORT record checks pass: `## Tokens` has `implementer: not available`;
  `Storybook visual check` and `R13-R15, R19-R21, R26 kanban preserved` lines present;
  no secret, credential, PII or client data found in the R27 diff or flow folder.
- Every other `checks.md` proof rerun matches the report:
  selector 18, sprint-board 14, backlog 25, contract 6, parity 1, utils 6, isolation 6,
  packaging 4, Playwright board 14, a11y 5 (19 passed). `npm run test:all` 352 suites /
  3911 tests passed; `build:prod` + `test:lib` OK; `test:circular` OK; `check-program`
  `ok: 34 rows, 357 for-angular sources, 25 contracts`; `build:demo` exit 0.
- Angular-exclusive assessment confirmed: no component excluded, no vendor added,
  `@dnd-kit/core@6.3.1` and `@dnd-kit/sortable@10.0.0` unchanged and loaded only by
  `./scrum`.
- No HTML sink in `src/scrum`; task titles stay literal in the assignment accessible name;
  no sensitive data in the diff or `workdocs/ai/specs/features/scrum/`.
- The flagged `demo/main.tsx` dead storyboard CSS import removal is reconciled by the
  concurrent storyboard row; not an R27 defect.
- Implementation code review found no behavioural defect against the plan doors 3-5;
  `evidence/review-head-notes.md` holds the rerun table.

## Reviewer token report

- reviewer: not available

STATUS: DONE
