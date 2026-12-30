# Scrum checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run selector: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/sprint-selector.spec.tsx`
Run sprint-board: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scrum-sprint-board.spec.tsx`
Run backlog: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scrum-backlog.spec.tsx`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scrum-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scrum-theme-parity.spec.ts`
Run utils: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/scrum-utils.spec.ts`
Run isolation: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/scrum-subpath-isolation.spec.ts`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/scrum-packaging.spec.ts`
Run scrum: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/sprint-selector.spec.tsx tests/unit/components/scrum-sprint-board.spec.tsx tests/unit/components/scrum-backlog.spec.tsx tests/unit/components/scrum-contract.spec.tsx tests/unit/components/scrum-theme-parity.spec.ts tests/unit/scrum-utils.spec.ts tests/unit/scrum-subpath-isolation.spec.ts tests/integration/scrum-packaging.spec.ts`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run build:prod && npm run test:lib`
Run storybook: `npm run build-storybook`
Plan: `workdocs/ai/specs/features/scrum/plan.md`

23 checks in 4 slices · 6 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
selector 18, sprint-board 14, backlog 25, contract 6, parity 1, utils 6, isolation 6, packaging 4, Playwright board 14, a11y 5. The isolation and packaging specs run against the emitted `lib/` bundles: run them after `npm run build:prod` so they prove the new 9-name surface (the old `lib/` still exposes the old 8 names until the build).

## Checks

### S1 - entry data shape, helpers, themes and registration

**C1** - The entry ships the reference layout types interfaces helpers constants themes and deletes the old files (AC 1, AC 2)
Proof: run contract | ✓ ships the folder pattern files type-only themes READMEs and stories for the three components
Proof: `test ! -e src/scrum/Backlog.tsx && test ! -e src/scrum/SprintBoard.tsx && test ! -e src/scrum/SprintSelector.tsx && test ! -e src/scrum/scrum.types.ts && test ! -e src/scrum/scrum.css`
Proof: `test -f src/scrum/types.ts && test -f src/scrum/interfaces.ts && test -f src/scrum/helpers.ts && test -f src/scrum/constants.ts && test -f src/scrum/register-scrum.ts`

**C2** - `scrumSprintIdOf` and `SCRUM_BACKLOG_COLUMN_ID` keep the reference contract (AC 2)
Proof: run utils | ✓ keeps the backlog column id stable
Proof: run utils | ✓ normalizes null undefined and the empty string to the backlog
Proof: run utils | ✓ returns a real sprint id unchanged
Proof: run utils | ✓ never trims or rewrites the sprint id
Proof: run utils | ✓ stringifies a numeric-ish accessor result
Proof: run utils | ✓ reads the sprint through the supplied config only

**C3** - The three theme modules are type-only and byte-equal to the for-angular reference (AC 3)
Proof: run parity | ✓ matches sprintSelectorTheme scrumSprintBoardTheme and scrumBacklogTheme to the for-angular reference
Proof: run contract | ✓ ships the folder pattern files type-only themes READMEs and stories for the three components

**C4** - The old stylesheet is deleted the entry is sourced into the shipped core CSS and the styles export is removed (AC 4)
Proof: `grep -q '@source "./scrum/\*\*/\*.{ts,tsx}"' src/tailwind.lib.css`
Proof: `grep -q "dcf-scrum-backlog" src/assets/core.css`
Proof: `! grep -q "scrum/styles.css" package.json`
Proof: `! grep -q '"src", "scrum"' scripts/bundle-styles.mjs`

**C5** - The entry exports exactly the nine runtime names without old aliases or helpers (AC 5)
Proof: run contract | ✓ exports the nine runtime names plus types without the old names or aliases
Proof: run isolation | ✓ maps the ./scrum subpath to the emitted ESM and CJS entrypoints
Proof: run isolation | ✓ loads @dnd-kit through ./scrum and exports the 9-key surface (CJS)
Proof: run isolation | ✓ loads @dnd-kit through ./scrum and exports the 9-key surface (ESM)
Proof: run isolation | ✓ keeps the scrum surface out of the package root export
Proof: run packaging | ✓ declares ./scrum as a dual ESM+CJS export
Proof: run packaging | ✓ resolves ./scrum through plain-node ESM and exposes the 9 exports
Proof: run packaging | ✓ loads ./scrum through plain-node CJS and exposes the 9 exports

**C6** - registerScrumComponents registers the three tags as display idempotently without an import side effect (AC 6)
Proof: run contract | ✓ registers the three ngx-decaf-scrum tags as display idempotently without an import side effect

### S2 - DecafSprintSelector component

**C7** - The selector is a function component with the reference props theme merge no forwardRef and StrictMode and SSR safety (AC 7)
Proof: run selector | ✓ exposes the reference props and renders every theme slot and merges the caller className
Proof: run selector | ✓ merges the theme override into every slot with undefined restoring the defaults
Proof: run selector | ✓ renders under StrictMode and on the server without window
Proof: run contract | ✓ renders the three components under StrictMode and on the server without window and never uses forwardRef

**C8** - The selector renders the controlled DecafSelect the translated label and placeholder the disabled state and the polite status wiring (AC 8, AC 10)
Proof: run selector | ✓ prefixes the select and status ids with instanceId when set and with uid otherwise
Proof: run selector | ✓ disables the control while loading or disabled
Proof: run selector | ✓ shows the loading status and the no-sprints status and references them from the control
Proof: run selector | ✓ renders the translated defaults and lets label and placeholder override them
Proof: run selector | ✓ renders DecafSelect with the sprints as options and applies the control slot to its wrapper

**C9** - The selector emits the chosen id or null through the callback and node.emit and stays controlled on the host value (AC 9)
Proof: run selector | ✓ emits onSprintSelected and sprintSelectedEvent with the chosen sprint id and null for the placeholder
Proof: run selector | ✓ keeps showing selectedSprintId until the host changes it
Proof: run selector | ✓ emits the reference output names through node.emit alongside each callback

**C10** - The selector follows the dark palette renders every theme slot and ships its stories docs and language updates (AC 10, AC 19)
Proof: run selector | ✓ toggles the dark palette class through the media service and ignores it when disabled
Proof: run selector | ✓ updates the translated defaults when the language changes
Proof: run contract | ✓ ships the folder pattern files type-only themes READMEs and stories for the three components
Proof: run contract | ✓ documents the entry and component contracts in the READMEs

### S3 - DecafScrumSprintBoard and DecafScrumBacklog components

**C11** - The sprint board is a function component with the reference props theme merge and StrictMode and SSR safety (AC 11)
Proof: run sprint-board | ✓ exposes the reference props and forwards them to the kanban board
Proof: run sprint-board | ✓ renders every theme slot and merges the theme override with undefined restoring defaults
Proof: run sprint-board | ✓ renders under StrictMode and on the server without window

**C12** - The sprint board scopes its tasks stamps its root forwards the board state and renders cards through renderCard (AC 12)
Proof: run sprint-board | ✓ shows only the items of its sprint and none without a sprint
Proof: run sprint-board | ✓ exposes the sprint id on the root with the theme root and caller className
Proof: run sprint-board | ✓ renders the default card title and prefers a custom renderCard
Proof: run sprint-board | ✓ passes the translated defaults to the board and lets each input override them
Proof: run sprint-board | ✓ forwards the exact filter function to the board

**C13** - The sprint board stamps sprintId on task events forwards clear and retry unchanged and emits node.emit outputs (AC 13)
Proof: run sprint-board | ✓ adds sprintId to onTaskMoved onTaskReordered onTaskSelected onTaskEditRequested and onTaskMoveRejected
Proof: run sprint-board | ✓ forwards selectionCleared and retryRequested without a sprint
Proof: run sprint-board | ✓ emits the reference output names through node.emit alongside each callback
Proof: run sprint-board | ✓ keeps the reference readonly input and defaults in the board contract

**C14** - The backlog is a function component with the reference props theme merge and StrictMode and SSR safety (AC 14)
Proof: run backlog | ✓ exposes the reference props joins the theme root classes with the caller className and renders under StrictMode
Proof: run backlog | ✓ renders every theme slot and merges the theme override with undefined restoring defaults
Proof: run backlog | ✓ renders on the server without window

**C15** - The backlog renders unassigned tasks in one backlog column wraps cards through renderCard and builds the assignment DecafSelect with its names and disabled rules (AC 15)
Proof: run backlog | ✓ shows only items with a null undefined or empty sprint in one column with the backlog column id
Proof: run backlog | ✓ renders the default card title and a custom renderCard with its context
Proof: run backlog | ✓ renders one DecafSelect per backlog card with the sprints as options and the translated column title
Proof: run backlog | ✓ keeps the reference readonly input and defaults in the backlog contract

**C16** - The assignment handler applies the rejection ladder in order emits the callback and node.emit payloads never mutates items and keeps the displayed sprint (AC 16)
Proof: run backlog | ✓ assignment > emits onSprintAssignmentRequested and sprintAssignmentRequestedEvent with the task the sprint and the previous sprint
Proof: run backlog | ✓ assignment > keeps the control on the task's current sprint after a request
Proof: run backlog | ✓ assignment > rejects with disabled readonly loading and error
Proof: run backlog | ✓ assignment > rejects the placeholder and the same sprint with unchanged and an unlisted sprint with unknown-sprint
Proof: run backlog | ✓ assignment > emits no request on any rejection
Proof: run backlog | ✓ assignment > disables the control when assignment is not possible or there is no sprint

**C17** - The assignment control isolates its pointer touch keyboard and markup events from the card (AC 17)
Proof: run backlog | ✓ assignment > does not select grab or move the card when the control is used
Proof: run backlog | ✓ assignment > does not start a card drag from a touch or pointer gesture on the assignment control
Proof: run backlog | ✓ accessibility contract > operates the assignment control by keyboard without triggering the card shortcuts
Proof: run backlog | ✓ accessibility contract > keeps keyboard shortcuts on the assignment control away from the card
Proof: run backlog | ✓ accessibility contract > keeps markup characters in the task title literal in the assignment name
Proof: run backlog | ✓ accessibility contract > names every assignment control with the label and the task title

**C18** - The backlog maps reorder and rejection events forwards selection edit clear and retry and emits node.emit outputs (AC 18)
Proof: run backlog | ✓ maps a kanban reorder to onBacklogReordered and a rejection to onBacklogReorderRejected
Proof: run backlog | ✓ forwards selection edit request selection cleared and retry
Proof: run backlog | ✓ emits the reference output names through node.emit alongside each callback
Proof: run backlog | ✓ toggles the dark palette class through the media service and ignores it when disabled
Proof: run backlog | ✓ accessibility contract > resolves one visible keyboard focus indicator on the assignment control only

**C19** - The three components ship their folders type-only themes READMEs stories and theme override and the board follows the palette (AC 19)
Proof: run contract | ✓ ships the folder pattern files type-only themes READMEs and stories for the three components
Proof: run contract | ✓ merges the theme override into every slot with undefined restoring the defaults
Proof: run contract | ✓ documents the entry and component contracts in the READMEs
Proof: run sprint-board | ✓ toggles the dark palette class through the media service and ignores it when disabled

### S4 - callers, specs, shared files and row gates

**C20** - The demo callers docs and sources use the Decaf names and no old name class or stylesheet reference remains (AC 20, AC 22)
Proof: `grep -q "DecafSprintSelector" demo/pages/ScrumPage.tsx && grep -q "DecafScrumBacklog" demo/pages/ScrumPage.tsx && grep -q "DecafScrumSprintBoard" demo/pages/ScrumPage.tsx`
Proof: `! grep -q "scrum.css" demo/main.tsx`
Proof: `! grep -q "scrum/styles.css" README.md src/scrum/README.md`
Proof: `! grep -rq "BacklogComponent\|SprintBoardComponent\|SprintSelectorComponent" src/scrum demo/pages/ScrumPage.tsx tests/unit/scrum* tests/unit/components/*scrum* tests/playwright/scrum-*`
Proof: `! grep -rq --exclude='theme.ts' "dcf-scrum-backlog__\|dcf-scrum-sprint-board__\|dcf-scrum-backlog-host\|dcf-sprint-selector-host" src demo tests`
Proof: `! grep -rqE "(^|[^A-Za-z])(Backlog|SprintBoard|SprintSelector)([^A-Za-z]|$)" src/scrum demo/pages/ScrumPage.tsx`
Proof: run scrum | Tests:

**C21** - The new specs exist with the fixed counts the legacy scrum spec is deleted and the Playwright specs target the new DOM (AC 21)
Proof: `test -f tests/unit/components/sprint-selector.spec.tsx && test -f tests/unit/components/scrum-sprint-board.spec.tsx && test -f tests/unit/components/scrum-backlog.spec.tsx && test -f tests/unit/components/scrum-contract.spec.tsx && test -f tests/unit/components/scrum-theme-parity.spec.ts`
Proof: `test ! -e tests/unit/scrum.spec.tsx && test -f tests/unit/scrum-utils.spec.ts`
Proof: run selector | Tests:
Proof: run sprint-board | Tests:
Proof: run backlog | Tests:
Proof: run contract | Tests:
Proof: run parity | Tests:
Proof: run utils | Tests:
Proof: `test "$(grep -c 'test("' tests/playwright/scrum-board.spec.ts)" -eq 14 && test "$(grep -c 'test("' tests/playwright/scrum-a11y.spec.ts)" -eq 5 && grep -q "data-scrum-backlog-task-id" tests/playwright/scrum-helpers.ts && grep -q 'role="combobox"' tests/playwright/scrum-helpers.ts`

**C22** - The probe and packaging specs prove the 9-name surface the old names absent and the removed styles export (AC 21)
Proof: run isolation | ✓ maps the ./scrum subpath to the emitted ESM and CJS entrypoints
Proof: run isolation | ✓ does not load scrum or @dnd-kit from the CJS package root
Proof: run isolation | ✓ does not load scrum or @dnd-kit from the ESM package root
Proof: run isolation | ✓ keeps the scrum surface out of the package root export
Proof: run packaging | ✓ does not export the removed ./scrum/styles.css subpath

**C23** - Every row gate is green the Storybook stories are visually checked and concurrent work is preserved (AC 23)
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: run full | Tests:
Proof: run lib | test:lib OK
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run storybook | Storybook build completed successfully
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/scrum/REPORT.md`
Proof: `grep -q "R13-R15, R19-R21, R26 kanban" workdocs/ai/specs/features/scrum/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (6) | styling C4 · entry surface C1/C5 · sprint selector C7-C10 · sprint board C11-C13 · backlog C14-C18 · caller migration C20 | - |
| components (3) | DecafSprintSelector C7 · DecafScrumSprintBoard C11 · DecafScrumBacklog C14 | - |
| sprint selector props (14) | sprints C8 · selectedSprintId C9 · label C8 · placeholder C8 · disabled C8 · loading C8 · instanceId C8 · className C7 · uid C8 · locale C7 · refreshing C7 · enableDarkMode C10 · theme C7 · node C9 | - |
| sprint selector callbacks (1) | onSprintSelected C9 | - |
| sprint board props (24) | items C12 · config C12 · sprintId C13 · selectedId C12 · readonly C12 · disabled C12 · loading C12 · error C12 · filter C12 · label C12 · emptyMessage C12 · loadingMessage C12 · errorMessage C12 · retryLabel C12 · showDragHandles C12 · instanceId C12 · className C12 · uid C11 · locale C11 · refreshing C11 · enableDarkMode C19 · theme C11 · node C13 · renderCard C12 | - |
| sprint board callbacks (7) | onTaskMoved C13 · onTaskReordered C13 · onTaskSelected C13 · onTaskEditRequested C13 · onSelectionCleared C13 · onTaskMoveRejected C13 · onRetryRequested C13 | - |
| backlog props (27) | items C15 · config C15 · sprints C15 · selectedId C15 · readonly C15 · disabled C15 · loading C15 · error C15 · filter C15 · label C15 · columnTitle C15 · emptyMessage C15 · loadingMessage C15 · errorMessage C15 · retryLabel C15 · assignmentLabel C15 · assignmentPlaceholder C15 · showDragHandles C15 · instanceId C15 · className C14 · uid C14 · locale C14 · refreshing C14 · enableDarkMode C19 · theme C14 · node C18 · renderCard C15 | - |
| backlog callbacks (8) | onBacklogReordered C18 · onBacklogReorderRejected C18 · onSprintAssignmentRequested C16 · onSprintAssignmentRejected C16 · onTaskSelected C18 · onTaskEditRequested C18 · onSelectionCleared C18 · onRetryRequested C18 | - |
| assignment rejection reasons (6) | disabled C16 · error C16 · loading C16 · readonly C16 · unchanged C16 · unknown-sprint C16 | - |
| theme slots (10) | selector root C10 · selector status C8 · selector control C8 · sprint-board root C19 · sprint-board title C19 · backlog root C19 · backlog card C15 · backlog title C15 · backlog assignment C15 · backlog control C15 | - |
| stories (23) | sprint-selector Default C10 · sprint-selector Loading C10 · sprint-selector Empty C10 · sprint-selector Disabled C10 · sprint-selector DarkMode C10 · sprint-selector ThemeOverride C10 · sprint-board Default C19 · sprint-board Empty C19 · sprint-board Loading C19 · sprint-board ErrorState C19 · sprint-board ReadOnly C19 · sprint-board CallerClasses C19 · sprint-board DarkMode C19 · sprint-board ThemeOverride C19 · backlog Default C19 · backlog Empty C19 · backlog Loading C19 · backlog ErrorState C19 · backlog ReadOnly C19 · backlog Disabled C19 · backlog CallerClasses C19 · backlog DarkMode C19 · backlog ThemeOverride C19 | - |
| public runtime exports (9) | DecafSprintSelector C5 · sprintSelectorTheme C5 · DecafScrumSprintBoard C5 · scrumSprintBoardTheme C5 · DecafScrumBacklog C5 · scrumBacklogTheme C5 · SCRUM_BACKLOG_COLUMN_ID C5 · scrumSprintIdOf C5 · registerScrumComponents C5 | - |
| registered tags (3) | ngx-decaf-sprint-selector C6 · ngx-decaf-scrum-sprint-board C6 · ngx-decaf-scrum-backlog C6 | - |
| row gates (8) | lint C23 · tsc C23 · test:all C23 · build:prod C23 · test:lib C23 · circular C23 · check-program C23 · storybook C23 | - |
| acceptance criteria (23) | AC1 C1 · AC2 C1/C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C7 · AC8 C8 · AC9 C9 · AC10 C10 · AC11 C11 · AC12 C12 · AC13 C13 · AC14 C14 · AC15 C15 · AC16 C16 · AC17 C17 · AC18 C18 · AC19 C19 · AC20 C20 · AC21 C21/C22 · AC22 C20 · AC23 C23 | - |

## Swept

- validation: C2, C16, C17
- failure modes: C8, C16
- idempotency: C6, C19
- authorization: n/a - no access policy; the components render caller-supplied props and declare no authorization rules
- concurrency: C9, C16, C17 - controlled select values after a request and event isolation between the assignment control and the card
- data lifecycle: n/a - nothing is persisted or migrated; `items` stay caller-owned and are never mutated (C16)
- dependency failure: C4, C12, C14 - the components degrade to the composed kanban board states and validate assignment against the supplied `sprints`
- state transitions: C8, C16
- observability: C8 - polite `role="status"` text for loading/empty selector; board announcements stay in the composed kanban board

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the shared tree
  preserved (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals
  written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`); R26 kanban implementation must land
  before the R27 build starts (`REPORT.md` flagged decision)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
