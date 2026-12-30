# Program archive evidence (R33)

Date: 2026-12-30

Base commit: `d42839210fd30e6b0f590e90489b445699e421cd`.

The working tree carries the uncommitted R13-R32 row work and, per the R33 task
instruction, this run made no git commit, push, reset or staging. The roadmap
and the spec folders were changed on disk only; the orchestrator commit phase
applies the commands recorded below after committing the row work.

## Roadmap reconciliation

`workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md`:

- R00 `done a985cd3` (`a985cd317386242af97c6a2d291741b00447a76d`, the
  repository guidance commit).
- R01 `done e2fdafa` (`e2fdafa`, the last R01 engine commit before the handoff
  commit `b673e62`).
- R02-R12 keep their closing commits.
- R18 `excluded - owner decision out of program`; `Out of the program` records
  the R18 exclusion and the deferred for-angular page-feature ports.
- R13-R17 and R19-R33 carry `done pending-commit`: the rows are delivered in
  the uncommitted working tree and have no closing commit yet. The orchestrator
  replaces the placeholder with the closing commit sha after committing.
- Row scope/removal text was not edited.

## Row -> status -> sha -> folder

| Row | Status | Closing sha | Spec folder |
| --- | --- | --- | --- |
| R00 | done | a985cd3 | - (no spec folder) |
| R01 | done | e2fdafa | `.history/react-engine-core` |
| R02 | done | 5c94ed3 | `.history/services-i18n-storage` |
| R03 | done | 5ef2421 | `.history/forms` |
| R04 | done | d81d383 | `.history/data-and-transactions` |
| R05 | done | a2a1e78 | `.history/styling-foundation` |
| R06 | done | f0cbb3d | `.history/primitives` |
| R07 | done | 3b93ef6 | `.history/surfaces` |
| R08 | done | 852a2ba | `.history/layout-and-positioning` |
| R09 | done | 7e16597 | `.history/overlays` |
| R10 | done | 3b2797e | `.history/form-elements-text` |
| R11 | done | 7507e58 | `.history/form-elements-pickers` |
| R12 | done | ab18c18 | `.history/renderer` |
| R13 | done pending-commit | uncommitted | `.history/crud` |
| R14 | done pending-commit | uncommitted | `.history/lists-and-tables` |
| R15 | done pending-commit | uncommitted | `.history/routes-page-shell` |
| R16 | done pending-commit | uncommitted | `.history/lib-close` |
| R17 | done pending-commit | uncommitted | `.history/agent-removal` |
| R18 | excluded - owner decision out of program | - | - (no spec folder) |
| R19 | done pending-commit | uncommitted | `.history/barcode` |
| R20 | done pending-commit | uncommitted | `.history/math` |
| R21 | done pending-commit | uncommitted | `.history/code-editor` |
| R22 | done pending-commit | uncommitted | - (no spec folder in tree) |
| R23 | done pending-commit | uncommitted | - (no spec folder in tree) |
| R24 | done pending-commit | uncommitted | `.history/calendar` |
| R25 | done pending-commit | uncommitted | `.history/cron` |
| R26 | done pending-commit | uncommitted | `.history/kanban` |
| R27 | done pending-commit | uncommitted | `.history/scrum` |
| R28 | done pending-commit | uncommitted | `.history/gantt` |
| R29 | done pending-commit | uncommitted | `.history/storyboard` |
| R30 | done pending-commit | uncommitted | `.history/camera` |
| R31 | done pending-commit | uncommitted | `.history/scanner` |
| R32 | done pending-commit | uncommitted | `.history/terminal` |
| R33 | done pending-commit | uncommitted | `features/demo-and-release-close` (archived at the close step after review) |

## Archive moves

Moved with plain `mv` (no git index change) from
`workdocs/ai/specs/features/<slug>` to `workdocs/ai/specs/.history/<slug>`:
`agent-removal`, `barcode`, `calendar`, `camera`, `code-editor`, `cron`,
`crud`, `gantt`, `kanban`, `lib-close`, `lists-and-tables`, `math`,
`react-engine-core`, `routes-page-shell`, `scanner`, `scrum`, `storyboard`,
`terminal` (18 folders). `for-react-new-pattern-program/` stays under
`features/`; `demo-and-release-close/` stays under `features/` until its review
approval.

## Command outputs

`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`:

```text
ok: 34 rows, 357 for-angular sources, 25 contracts
```

`ls workdocs/ai/specs/features/`:

```text
demo-and-release-close
for-react-new-pattern-program
```

`ls workdocs/ai/specs/.history/`:

```text
agent-removal
barcode
calendar
camera
code-editor
cron
crud
data-and-transactions
form-elements-pickers
form-elements-text
forms
gantt
kanban
layout-and-positioning
lib-close
lists-and-tables
math
overlays
primitives
react-engine-core
renderer
routes-page-shell
scanner
scrum
services-i18n-storage
storyboard
styling-foundation
surfaces
terminal
```

## Planned orchestrator commands

These commands were not run in this R33 implementer run because they act on
uncommitted R13-R32 state or need the closing commit sha:

```bash
# 1. Commit the row work (or one commit per row) and capture the closing sha.
# 2. Replace the placeholder statuses with the real closing sha(s):
node -e 'const fs=require("fs");const p="workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md";fs.writeFileSync(p,fs.readFileSync(p,"utf8").replaceAll("done pending-commit","done <closing-sha>"))'
# 3. Stage the archive moves (deletions of the two tracked folders and the new
#    .history folders) with explicit paths:
git add workdocs/ai/specs/.history/agent-removal workdocs/ai/specs/.history/barcode \
  workdocs/ai/specs/.history/calendar workdocs/ai/specs/.history/camera \
  workdocs/ai/specs/.history/code-editor workdocs/ai/specs/.history/cron \
  workdocs/ai/specs/.history/crud workdocs/ai/specs/.history/gantt \
  workdocs/ai/specs/.history/kanban workdocs/ai/specs/.history/lib-close \
  workdocs/ai/specs/.history/lists-and-tables workdocs/ai/specs/.history/math \
  workdocs/ai/specs/.history/react-engine-core workdocs/ai/specs/.history/routes-page-shell \
  workdocs/ai/specs/.history/scanner workdocs/ai/specs/.history/scrum \
  workdocs/ai/specs/.history/storyboard workdocs/ai/specs/.history/terminal \
  workdocs/ai/specs/features/react-engine-core workdocs/ai/specs/features/crud \
  ':(exclude)workdocs/ai/specs/.history/*/*PROMPT*.md' \
  ':(exclude)workdocs/ai/specs/.history/*/prompt-frontend.md' \
  ':(exclude)workdocs/ai/specs/.history/*/evidence/*.png'
git commit -m "DECAF-895: docs(specs): archive the program specs" -- \
  workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md \
  workdocs/ai/specs/features/demo-and-release-close/evidence/ARCHIVE.md
# 4. At the R33 close step, after review approval, archive the R33 own folder:
git mv workdocs/ai/specs/features/demo-and-release-close workdocs/ai/specs/.history/demo-and-release-close
# 5. Never stage IMPLEMENTER-PROMPT.md, REVIEWER-PROMPT.md or screenshots.
```
