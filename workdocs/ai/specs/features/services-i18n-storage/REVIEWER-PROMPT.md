# Reviewer prompt - R02 services-i18n-storage

## Task

Review the row R02 delivery (`services-i18n-storage`) on branch `DECAF-895_newForReact` in
`/home/demerson/development/pdm/decaf/decaf-ts/for-react`.

- Spec: `workdocs/ai/specs/features/services-i18n-storage/plan.md`.
- Checks: `workdocs/ai/specs/features/services-i18n-storage/checks.md`.
- Report: `workdocs/ai/specs/features/services-i18n-storage/REPORT.md` - read the planner sections and `## Decision`, then
  the implementer's completion report.
- Evidence: `workdocs/ai/specs/features/services-i18n-storage/evidence/` (`baseline-gates.md`, `reference-delta.md`,
  `PROPOSALS.md`).
- Base commit from `REPORT.md`: `462883b67c50b17051768767444ce8b165f1d84a`.
- Read the whole task diff yourself: `git diff 462883b67c50b17051768767444ce8b165f1d84a..HEAD` plus anything uncommitted
  (`git status --porcelain`). Never rely on `REPORT.md` alone and never on `git diff` alone (use `git diff <base>..HEAD`).
- Rules: `AGENTS.md`, `workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md`, `scopes.json`. Reference
  for-angular `dade7939` is read-only. Branch `DECAF-895_newForReact`, in place; never push, amend, rebase, reset or
  stash. Never read, print or copy `.npmtoken`, `.token` or `.env*`. Do not add/upgrade/remove dependencies.
  `src/diagrams/**` is out of the program. One heavy command at a time. Files outside this task already in the working
  tree (handoff move under `workdocs/ai/artifacts/`, `workdocs/ai/reports/for-react-r01-review2.md`,
  `workdocs/ai/sessions/`) are left as they are. Respond in caveman mode; files you write are English.

## Reviewer steps (feature playbook, copied as written)

1. Run the live scenario at the head yourself; save `review-head-*` evidence.
2. The code follows the named data shape and `## Decision`.
3. `## Regression test` per the flow ("The regression test decision"), then the flow's review: `code-reviewer`, the
   gates of the flow's "Gates" section (and `checks.md` proofs), the refusal rule of the session contract.

## Evidence paths and reruns

- The live scenario is the `checks.md` proofs on the real surface: run every `Run ...` proof group and every lone proof
  at the head; record the outputs under `evidence/` (`review-head-*`). On the spec route the proofs are the pass
  predicate; also run the gates in `checks.md`'s `Build:` line and the gates of POLICY.md (`npm run lint`,
  `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`,
  `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`), one
  heavy command at a time.
- Re-read `plan.md` (Problem, Shape, Landing doors, Criteria) and the for-angular reference specs named in `checks.md`
  at `dade7939`; check each ported case belongs to the contract and each `C*` claim is actually proven by the named test.
- Confirm `## Regression test` (`required`): the five security specs and the four compatibility specs exist, are green at
  HEAD, and guard the behaviour the row changes.
- Compare each check's proof with its claim: a test that would still pass when the claim is false is a finding.

## Refusal rule (session contract, as written)

- A finding refuses the delivery only with proof at the head. `CHANGES REQUESTED` needs, for each refusing finding, the
  command the reviewer ran at the head under review, the output it printed and the output the task requires - a failing
  test, a repro step, a gate, or a probe. Refuse only for a failing run at this head or a bug a user would hit
  (sensitive data is the one exception, below).
- A finding without a run proof is a note: reported, never refusing.
- A problem the base already has refuses the delivery only when the change copies it or newly reaches it; otherwise it
  becomes a `BUG-*.md`/`TICKET-*.md` out-of-scope finding (flow, "Findings outside the task's scope") and the review
  goes on.
- A proof that the planner's `## Decision` was wrong goes back to the planner for a new decision, not to the
  implementer.
- Refusing findings go back to the same implementer; the same reviewer then checks only the incremental diff. At most
  3 fix-and-re-review rounds, then stop and ask the owner.
- **Documentation is the reviewer's to fix.** A doc comment, README or markdown line the change made wrong or left out
  never sends the delivery back: the reviewer corrects it in its own run (a handful of lines; only comments and
  documentation text; one `docs(<scope>)` commit of those paths, no push), lists it in the verdict as
  `DOC FIXED: <file:line>`, and the verdict stays `APPROVED` when nothing else refuses. A larger documentation change,
  or one that needs a decision about the behaviour, goes back as a finding.
- **Sensitive data in the diff refuses by presence.** A credential, token, key, connection string, infrastructure
  detail, PII or client data needs no run proof: the proof is `file:line` and a redacted description, never the value.
  The reviewer reports it first, says whether it sits in a commit or only in the working tree, and the finding goes
  back to the same implementer like any other.

## Read-only and verdict

- Read-only on code: change no code. Write only the review evidence under `evidence/`. The one exception is
  documentation: a stale doc comment or markdown line is corrected by the reviewer itself (one `docs(<scope>)` commit of
  those paths, no push), listed as `DOC FIXED: <file:line>`, and never sends the delivery back.
- End the reply with `APPROVED` or `CHANGES REQUESTED`, with refusing findings (each with its proof) apart from notes.

## Skills

There are no repository-local skills yet. Read in this order:

1. `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/spec-lean/SKILL.md` -
   Reviewer focus: claims and proofs, coverage join, refusal evidence.
2. `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/decaf-angular-renderer/SKILL.md` -
   Reviewer focus: engine/decorator contract parity where the row touches engine consumers.
3. `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/decaf-angular-testing/SKILL.md` -
   Reviewer focus: spec cases against the for-angular reference cases.
4. `/home/demerson/development/saaskit/utils/ai/skills/typescript/SKILL.md` - Reviewer focus: public types, store
   snapshots, key provider contracts.
5. `/home/demerson/development/saaskit/utils/ai/skills/security-check/SKILL.md` - Reviewer focus: HTML, SVG and URL
   sinks, storage encryption, key material, sensitive data.
6. `/home/demerson/development/saaskit/utils/ai/skills/code-reviewer/SKILL.md` - Reviewer focus: review method.
