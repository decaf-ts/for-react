# R27 components evidence

**Page prompt:** `prompts/for-react-r27-components.md` (`01a2c778-6dd1-774f-aae9-329a38b73e80`)
**Scope executed:** `src/scrum/**` entry/component files, the dedicated scrum unit specs under
`tests/unit/components/`, deletion of the legacy scrum files and `tests/unit/scrum.spec.tsx`.
No commit, push, install, worktree, subagent, shared-file edit or heavy global gate was run.

## Files created or changed

Created:
- `src/scrum/types.ts`, `src/scrum/constants.ts`, `src/scrum/helpers.ts`,
  `src/scrum/interfaces.ts`, `src/scrum/register-scrum.ts`, `src/scrum/public-api.ts`
  (rewritten), `src/scrum/index.ts` (rewritten), `src/scrum/README.md` (rewritten)
- `src/scrum/components/sprint-selector/{DecafSprintSelector.tsx,theme.ts,README.md,DecafSprintSelector.stories.tsx}`
- `src/scrum/components/scrum-sprint-board/{DecafScrumSprintBoard.tsx,theme.ts,README.md,DecafScrumSprintBoard.stories.tsx}`
- `src/scrum/components/scrum-backlog/{DecafScrumBacklog.tsx,theme.ts,README.md,DecafScrumBacklog.stories.tsx}`
- `tests/unit/components/sprint-selector.spec.tsx` (18), `scrum-sprint-board.spec.tsx` (14),
  `scrum-backlog.spec.tsx` (25), `scrum-contract.spec.tsx` (6), `scrum-theme-parity.spec.ts` (1)

Deleted:
- `src/scrum/Backlog.tsx`, `src/scrum/SprintBoard.tsx`, `src/scrum/SprintSelector.tsx`,
  `src/scrum/scrum.types.ts`, `src/scrum/scrum.css`, `tests/unit/scrum.spec.tsx`

Theme files are byte copies of `../for-angular` `ea1b604e`
`src/scrum/components/{sprint-selector,scrum-sprint-board,scrum-backlog}/theme.ts`.

## Proofs (exact results)

- Selector spec:
  `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/sprint-selector.spec.tsx`
  -> `Tests: 18 passed, 18 total`
- Sprint-board spec:
  `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scrum-sprint-board.spec.tsx`
  -> `Tests: 14 passed, 14 total`
- Backlog spec:
  `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scrum-backlog.spec.tsx`
  -> `Tests: 25 passed, 25 total`
- Contract spec:
  `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scrum-contract.spec.tsx`
  -> `Tests: 6 passed, 6 total`
- Theme parity spec:
  `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scrum-theme-parity.spec.ts`
  -> `Tests: 1 passed, 1 total`
- Utils spec:
  `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/scrum-utils.spec.ts`
  -> `Tests: 6 passed, 6 total`
- Combined scrum run (all six above):
  `Test Suites: 6 passed, 6 total` / `Tests: 70 passed, 70 total`
- Type-check: `npx tsc --noEmit -p tsconfig.json` -> exit 0, no output
- Scoped lint:
  `npx eslint src/scrum tests/unit/components/sprint-selector.spec.tsx tests/unit/components/scrum-sprint-board.spec.tsx tests/unit/components/scrum-backlog.spec.tsx tests/unit/components/scrum-contract.spec.tsx tests/unit/components/scrum-theme-parity.spec.ts`
  -> `ESLint: No issues found`
- Grep checks on the executed scope:
  - `grep -rnE "(^|[^A-Za-z])(Backlog|SprintBoard|SprintSelector)([^A-Za-z]|$)" src/scrum`
    -> no matches
  - `grep -rn "BacklogComponent\|SprintBoardComponent\|SprintSelectorComponent" src/scrum tests/unit/components/...`
    -> no matches
  - `grep -rn "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host"`
    outside the byte-equal reference `theme.ts` files -> no matches

## Deviations and flagged decisions

DECISION FLAGGED FOR REVIEW: leave the W3 shared files, demo callers, packaging/subpath probe specs,
Playwright specs and `REPORT.md` untouched in this run vs executing S4 of `IMPLEMENTER-PROMPT.md` -
the page prompt explicitly forbids editing `package.json`, `scripts/bundle-styles.mjs`,
`src/tailwind.lib.css`, `src/assets/core.css`, demo files, `tests/integration`, shared guards and
`REPORT.md` (parallel R19-R21 delegate owns them). Remaining S4 work: `@source` line + regenerated
core CSS, `./scrum/styles.css` removal, demo/ScrumPage + demo/main + README root migration,
`tests/unit/scrum-subpath-isolation.spec.ts`, `tests/integration/scrum-packaging.spec.ts`,
`tests/playwright/scrum-*`.

DECISION FLAGGED FOR REVIEW: `checks.md` C20 proof forbids `dcf-scrum-backlog__` /
`dcf-scrum-sprint-board__` under `src`, while C3/AC3 require the three `theme.ts` class maps byte-equal
to the for-angular reference, whose strings contain `dcf-scrum-backlog__card|title|assignment|control`
and `dcf-scrum-sprint-board__title`. The themes were kept byte-equal per C3; component files, READMEs
and specs avoid those literals. C20's demo-file proof also assumes the S4 demo edits this prompt
forbids.

DECISION FLAGGED FOR REVIEW: exported `scrumAssignmentRejectionReason` (plus `ScrumAssignmentState`)
from `DecafScrumBacklog.tsx` (not re-exported from `public-api.ts`; runtime surface stays the 9 names)
vs keeping the ladder private - `DecafSelect` blocks option selection while disabled/loading/error/
readonly, so the `disabled`/`readonly`/`loading`/`error`/empty-placeholder/`unknown-sprint` ladder
branches cannot be triggered through the rendered control; the pure helper lets the spec prove the
exact ladder order and C16. The component calls the same helper.

DECISION FLAGGED FOR REVIEW: `DecafSprintSelector` also handles `DecafSelect`'s `onValueChange`
clear path to emit `{ sprintId: null }` via `onSprintSelected` and `sprintSelectedEvent` - the
reference template allowed an empty value; `DecafSelect` has no blank option, so its clear button is
the only UI path to the placeholder/empty value. Option selection still uses `onChange`.

DECISION FLAGGED FOR REVIEW: the backlog assignment wrapper stops events with React bubble handlers
(`onClick`, `onDoubleClick`, `onMouseDown`, `onPointerDown`, `onKeyDown`, `onTouchStart`), matching
the reference event list. Capture-phase/native stopping would also block `DecafSelect`'s own
interactive handlers because React delegates at the root.

No browser/Storybook visual check was run: the page prompt excludes heavy global gates; stories are
type-checked (`tsc`) and linted only.

## Documented symbols

JSDoc/TSDoc updated or added in the same change: `DecafSprintSelector`, `DecafSprintSelectorProps`,
`sprintSelectorTheme`, `ISprintSelectorTheme`, `DecafScrumSprintBoard`,
`DecafScrumSprintBoardProps`, `scrumSprintBoardTheme`, `IScrumSprintBoardTheme`, `DecafScrumBacklog`,
`DecafScrumBacklogProps`, `ScrumAssignmentState`, `scrumAssignmentRejectionReason`,
`scrumBacklogTheme`, `IScrumBacklogTheme`, `registerScrumComponents`, `scrumSprintIdOf`,
`SCRUM_BACKLOG_COLUMN_ID`, `ScrumAssignmentRejectionReason`, `ScrumSprint`, `ScrumConfig`,
`SprintSelectionEvent`, `BacklogReorderEvent`, `BacklogReorderRejectedEvent`,
`SprintAssignmentRequestedEvent`, `SprintAssignmentRejectedEvent`, `SprintBoardMoveEvent`,
`SprintBoardReorderEvent`, `SprintBoardSelectionEvent`, `SprintBoardMoveRejectedEvent`.

## Tokens

- implementer: not available

STATUS: DONE
