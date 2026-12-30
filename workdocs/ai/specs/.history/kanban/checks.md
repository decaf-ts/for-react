# Kanban checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run board: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/kanban-board.spec.tsx`
Run card: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/kanban-card.spec.tsx`
Run column: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/kanban-column.spec.tsx`
Run utils: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/kanban-board-utils.spec.ts`
Run contract: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/kanban-contract.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/kanban-theme-parity.spec.ts`
Run dnd: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/kanban-dnd-rejections.spec.tsx`
Run isolation: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/kanban-subpath-isolation.spec.ts`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/kanban-packaging.spec.ts`
Run scrum: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/scrum.spec.tsx tests/unit/scrum-subpath-isolation.spec.ts tests/unit/scrum-utils.spec.ts tests/integration/scrum-packaging.spec.ts`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run build:prod && npm run test:lib`
Run storybook: `npm run build-storybook`
Plan: `workdocs/ai/specs/features/kanban/plan.md`

23 checks in 4 slices · 5 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
board 26, card 12, column 10, utils 10, contract 6, parity 1, dnd 3, isolation 6, packaging 4. The isolation and
packaging specs run against the emitted `lib/` bundles: run them after `npm run build:prod` so they prove the new
8-name surface (the old `lib/` still exposes the old 14 names until the build).

## Checks

### S1 - entry data shape, helpers, themes and registration

**C1** - The entry ships the reference layout types interfaces helpers and deletes the old files (AC 1, AC 2)
Proof: run contract | ✓ ships the folder pattern files type-only themes READMEs and stories for the three components
Proof: run utils | ✓ builds accessors from the field map and stringifies values with optional swimlane
Proof: `test ! -e src/kanban/KanbanBoard.tsx && test ! -e src/kanban/KanbanCard.tsx && test ! -e src/kanban/KanbanColumn.tsx && test ! -e src/kanban/kanban.types.ts && test ! -e src/kanban/kanban.utils.ts && test ! -e src/kanban/kanban.css`

**C2** - Internal move helpers stay unexported and round-trip the reference drop-list ids (AC 3)
Proof: run utils | ✓ clamps a value into the inclusive range
Proof: run utils | ✓ keeps host order inside each column and drops unknown statuses
Proof: run utils | ✓ seeds an empty bucket for every configured column in order
Proof: run utils | ✓ filters into new arrays without mutating host lists
Proof: run utils | ✓ shows a keyboard preview within a column without changing the input groups
Proof: run utils | ✓ shows a keyboard preview across columns without changing the input groups
Proof: run utils | ✓ maps visible indices to full-list indices across columns
Proof: run utils | ✓ maps a same-column reorder to full-list indices and rejects an unchanged or invalid move
Proof: run utils | ✓ round-trips the instance column drop-list ids

**C3** - The three theme modules are type-only and byte-equal to the for-angular reference (AC 4)
Proof: run parity | ✓ matches kanbanBoardTheme kanbanCardTheme and kanbanColumnTheme to the for-angular reference
Proof: run contract | ✓ ships the folder pattern files type-only themes READMEs and stories for the three components

**C4** - The old stylesheet is deleted the entry is sourced into the shipped core CSS and the styles export is removed (AC 5)
Proof: `grep -q '@source "./kanban/\*\*/\*.{ts,tsx}"' src/tailwind.lib.css`
Proof: `grep -q "dcf-kanban-board" src/assets/core.css`
Proof: `! grep -q "kanban/styles.css" package.json`
Proof: `! grep -q '"src", "kanban"' scripts/bundle-styles.mjs`

**C5** - The entry exports exactly the eight runtime names without old aliases or internal helpers (AC 6)
Proof: run contract | ✓ exports the eight runtime names plus types without the old aliases or internal helpers
Proof: run isolation | ✓ maps the ./kanban subpath to the emitted ESM and CJS entrypoints
Proof: run isolation | ✓ loads @dnd-kit from ./kanban and exports the 8-key surface (CJS)
Proof: run isolation | ✓ loads @dnd-kit from ./kanban and exports the 8-key surface (ESM)
Proof: run isolation | ✓ keeps the kanban surface out of the package root export
Proof: run packaging | ✓ resolves ./kanban through plain-node ESM and exposes the 8 exports
Proof: run packaging | ✓ loads ./kanban through plain-node CJS and exposes the 8 exports

**C6** - registerKanbanComponents registers the three tags as display idempotently without an import side effect (AC 7)
Proof: run contract | ✓ registers the three ngx-decaf-kanban tags as display idempotently without an import side effect

### S2 - DecafKanbanBoard component

**C7** - The board is a function component with the reference props theme merge no forwardRef and StrictMode and SSR safety (AC 8)
Proof: run contract | ✓ renders the three components under StrictMode and on the server without window and never uses forwardRef
Proof: run contract | ✓ merges the theme override into every slot with undefined restoring the defaults
Proof: run board | ✓ renders every theme slot and merges the caller className

**C8** - The board renders the labelled section and the translated loading status with the spinner (AC 9)
Proof: run board | ✓ renders the labelled region columns cards and keyboard help from the catalog
Proof: run board | ✓ shows the loading status with the spinner and hides the live region
Proof: run board | ✓ exposes loading as status error as alert and makes a zero-column board a focusable group

**C9** - The error branch renders the alert and the retry button emits onRetryRequested and retryRequestedEvent (AC 10)
Proof: run board | ✓ shows the error alert and emits onRetryRequested from the retry button

**C10** - The help paragraph columns live region and empty-board group render with the catalog defaults and render props (AC 11)
Proof: run board | ✓ renders the labelled region columns cards and keyboard help from the catalog
Proof: run board | ✓ renders the projected card column header and empty templates with their contexts
Proof: run board | ✓ keeps list listitem ownership unique ids and one polite live region without aria-grabbed

**C11** - Drop validation applies the rejection table in order resolves full-list indices and emits or rejects without mutating items (AC 12, AC 15)
Proof: run board | ✓ emits onTaskMoved with full-list indices when a card is dropped on another column
Proof: run board | ✓ emits onTaskReordered when a card is dropped in its own column at another index
Proof: run board | ✓ resolves indices against the unfiltered lists while a filter hides cards
Proof: run board | ✓ rejects with each rejection reason and emits no accepted move output
Proof: run board | ✓ never mutates the items input across a move
Proof: run dnd | ✓ rejects dropping a card back on itself with the unchanged reason
Proof: run dnd | ✓ rejects a drop on a target bucket that does not exist
Proof: run dnd | ✓ rejects an over id that cannot be mapped back to a column

**C12** - The keyboard state machine grabs previews commits cancels selects edits clears and moves focus through the same path (AC 13)
Proof: run board | ✓ Space picks a card up Enter drops it at the previewed position and announces from the catalog
Proof: run board | ✓ arrow keys move the preview by position and by column and clamp at the edges
Proof: run board | ✓ refuses to preview into a column at its wip limit
Proof: run board | ✓ Escape and Space cancel a grab and restore focus to the card
Proof: run board | ✓ Enter selects a second Enter requests edit and E or F2 request edit
Proof: run board | ✓ Escape clears selection and arrow keys move focus between cards and columns

**C13** - Outputs reach callbacks and node.emit filtered states suppress actions focus restores and palette and ids follow the contract (AC 14)
Proof: run board | ✓ emits the reference output names through node.emit alongside each callback and does not register on import
Proof: run board | ✓ allows selection refuses edit and hides drag handles while readonly
Proof: run board | ✓ suppresses selection edit and drag while disabled
Proof: run board | ✓ restores focus to the moved card after a host commits the move
Proof: run board | ✓ renders translated defaults overridable by each message prop
Proof: run board | ✓ toggles the dark palette class through the media service and ignores it when disabled
Proof: run board | ✓ prefixes template ids with instanceId when set and with the stable uid otherwise
Proof: run board | ✓ groups seven items into four configured columns in order and omits unknown statuses

**C14** - dnd-kit is the only drag vendor loaded from ./kanban and never from the package root (AC 15)
Proof: run isolation | ✓ does not load @dnd-kit from the CJS package root
Proof: run isolation | ✓ does not load @dnd-kit from the ESM package root
Proof: run isolation | ✓ loads @dnd-kit from ./kanban and exports the 8-key surface (CJS)

### S3 - DecafKanbanCard and DecafKanbanColumn components

**C15** - The card accepts the reference props and switches move actions by columnMoves (AC 16)
Proof: run card | ✓ accepts the reference props and emits onCardSelected and onCardEditRequested unless disabled or readonly
Proof: run card | ✓ renders previous and next move buttons on a multi-column board and up and down on a single-column board

**C16** - The card root exposes the role name state semantics theme slots and dark palette class (AC 17)
Proof: run card | ✓ builds the translated accessible label from the catalog and updates on language change
Proof: run card | ✓ renders every theme slot including the selected grabbed read-only and disabled states
Proof: run card | ✓ applies exactly one border background and text colour utility per state
Proof: run card | ✓ exposes selected and disabled state through aria-current and aria-disabled
Proof: run card | ✓ removes drag and move controls in read-only and disabled modes
Proof: run card | ✓ toggles the dark palette class through the media service and ignores it when disabled

**C17** - Card click edit handle and move-button controls emit only their own events and hide when movement is unavailable (AC 18, AC 19)
Proof: run card | ✓ emits onCardAction per button and never emits selection or edit even on double click
Proof: run card | ✓ maps every move action to its arrow icon in the theme
Proof: run card | ✓ disables up on the first card and down on the last card and never disables previous and next
Proof: run card | ✓ keeps the drag handle decorative with the translated tooltip and hidden from assistive technology

**C18** - The column composes DecafCard exposes the group data hooks count names list ownership drop ids forwarded events and palette (AC 20)
Proof: run column | ✓ exposes the column id and title data attributes on the named group
Proof: run column | ✓ composes DecafCard and renders the heading badge list and empty state slots
Proof: run column | ✓ shows the count and the count over the wip limit and marks an over-limit column
Proof: run column | ✓ names the count from the catalog for unlimited and limited columns
Proof: run column | ✓ keeps the drop list laid out and droppable when the column is empty
Proof: run column | ✓ forwards card selection edit keyboard and action events and emits onCardDropped with drop-list ids
Proof: run column | ✓ renders the projected card column header and empty templates with their contexts
Proof: run column | ✓ renders every theme slot including the over-limit read-only and empty states
Proof: run column | ✓ emits the reference output names through node.emit alongside each callback
Proof: run column | ✓ toggles the dark palette class through the media service and ignores it when disabled

**C19** - The three components ship their folders type-only themes READMEs stories and theme override (AC 21)
Proof: run contract | ✓ ships the folder pattern files type-only themes READMEs and stories for the three components
Proof: run contract | ✓ merges the theme override into every slot with undefined restoring the defaults
Proof: run contract | ✓ documents the entry and component contracts in the READMEs

### S4 - callers, specs, shared files and row gates

**C20** - The new specs exist with the fixed counts and the three legacy kanban specs are deleted (AC 23)
Proof: `test -f tests/unit/components/kanban-board.spec.tsx && test -f tests/unit/components/kanban-card.spec.tsx && test -f tests/unit/components/kanban-column.spec.tsx && test -f tests/unit/components/kanban-board-utils.spec.ts && test -f tests/unit/components/kanban-contract.spec.tsx && test -f tests/unit/components/kanban-theme-parity.spec.ts`
Proof: `test ! -e tests/unit/kanban.spec.tsx && test ! -e tests/unit/kanban-utils.spec.ts && test ! -e tests/unit/kanban-css-parity.spec.ts`
Proof: run board | Tests:
Proof: run card | Tests:
Proof: run column | Tests:
Proof: run utils | Tests:
Proof: run contract | Tests:
Proof: run parity | Tests:

**C21** - The updated probe and packaging specs prove the 8-name surface the removed styles export and the dnd rejection mapping (AC 24)
Proof: run packaging | ✓ declares ./kanban as a dual ESM+CJS export
Proof: run packaging | ✓ does not export the removed ./kanban/styles.css subpath
Proof: run dnd | ✓ rejects dropping a card back on itself with the unchanged reason
Proof: run dnd | ✓ rejects a drop on a target bucket that does not exist
Proof: run dnd | ✓ rejects an over id that cannot be mapped back to a column
Proof: run isolation | ✓ loads @dnd-kit from ./kanban and exports the 8-key surface (ESM)

**C22** - The scrum and demo callers and docs use DecafKanbanBoard and no old name class or stylesheet reference remains (AC 22, AC 24)
Proof: `grep -rq "DecafKanbanBoard" src/scrum`
Proof: `grep -q "DecafKanbanBoard" demo/pages/KanbanPage.tsx`
Proof: `! grep -q "kanban.css" demo/main.tsx`
Proof: `! grep -q "kanban/styles.css" README.md src/scrum/README.md`
Proof: `! grep -rq "KanbanBoardComponent\|RgxKanban" src/scrum demo/pages/KanbanPage.tsx tests/unit/scrum-utils.spec.ts tests/unit/scrum-subpath-isolation.spec.ts tests/playwright`
Proof: `! grep -rq "dcf-kanban-column__\|dcf-kanban__state\|dcf-kanban__retry" src demo tests`
Proof: `! grep -rwq "KanbanBoard" src/scrum demo/pages/KanbanPage.tsx`
Proof: run scrum | Tests:

**C23** - Every row gate is green the Storybook stories are visually checked and concurrent work is preserved (AC 25)
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: run full | Tests:
Proof: run lib | test:lib OK
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run storybook | Storybook build completed successfully
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/kanban/REPORT.md`
Proof: `grep -q "R13-R15 and R19-R21 preserved" workdocs/ai/specs/features/kanban/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (5) | styling C4 · entry surface C1/C5 · board C7-C14 · card/column C15-C19 · caller migration C22 | - |
| components (3) | DecafKanbanBoard C7 · DecafKanbanCard C15 · DecafKanbanColumn C18 | - |
| board props (26) | items C13 · config C10 · selectedId C8 · readOnly C13 · disabled C13 · loading C8 · error C9 · filter C11 · label C8 · emptyMessage C10 · loadingMessage C8 · errorMessage C9 · retryLabel C9 · keyboardHelp C10 · showDragHandles C13 · instanceId C13 · className C7 · uid C13 · locale C7 · refreshing C7 · enableDarkMode C13 · theme C7 · node C13 · renderCard C10 · renderColumnHeader C10 · renderEmpty C10 | - |
| board callbacks (7) | onTaskMoved C11 · onTaskReordered C11 · onTaskSelected C12 · onTaskEditRequested C12 · onSelectionCleared C12 · onTaskMoveRejected C11 · onRetryRequested C9 | - |
| rejection reasons (7) | cancelled C12 · disabled C13 · invalid-index C11 · readonly C13 · unchanged C11 · unknown-column C11 · wip-limit C12 | - |
| keyboard actions (8) | Space grab C12 · Space or Escape cancel C12 · arrow preview C12 · Enter commit C12 · Enter select C12 · Enter or E or F2 edit C12 · Escape clear selection C12 · arrow focus move C12 | - |
| board theme slots (9) | root C7 · board C10 · emptyBoard C10 · loading C8 · error C9 · retry C9 · spinner C8 · help C10 · live C10 | - |
| card theme slots (12) | root C16 · defaultState C16 · selected C16 · grabbed C16 · readOnly C16 · disabled C16 · body C16 · title C16 · handle C17 · dragPreview C14 · moveActions C17 · moveIcons C17 | - |
| column theme slots (9) | root C18 · header C18 · title C18 · count C18 · dropzone C18 · dropzoneEmpty C18 · overLimit C18 · readOnly C18 · empty C18 | - |
| card move actions (4) | up C17 · down C17 · previous C17 · next C17 | - |
| stories (23) | board Default C19 · board Empty C19 · board ReadOnly C19 · board Disabled C19 · board Loading C19 · board ErrorState C19 · board WipLimitReached C19 · board Filtered C19 · board CustomTemplates C19 · board CallerClasses C19 · board DarkMode C19 · board ThemeOverride C19 · card Default C19 · card States C19 · card MoveActions C19 · card DarkMode C19 · card ThemeOverride C19 · column Default C19 · column OverLimit C19 · column ReadOnly C19 · column Templates C19 · column DarkMode C19 · column ThemeOverride C19 | - |
| public runtime exports (8) | DecafKanbanBoard C5 · kanbanBoardTheme C5 · DecafKanbanCard C5 · kanbanCardTheme C5 · DecafKanbanColumn C5 · kanbanColumnTheme C5 · kanbanConfigFromFields C5 · registerKanbanComponents C5 | - |
| registered tags (3) | ngx-decaf-kanban-board C6 · ngx-decaf-kanban-card C6 · ngx-decaf-kanban-column C6 | - |
| row gates (8) | lint C23 · tsc C23 · test:all C23 · build:prod C23 · test:lib C23 · circular C23 · check-program C23 · storybook C23 | - |
| acceptance criteria (25) | AC1 C1 · AC2 C1 · AC3 C2 · AC4 C3 · AC5 C4 · AC6 C5 · AC7 C6 · AC8 C7 · AC9 C8 · AC10 C9 · AC11 C10 · AC12 C11 · AC13 C12 · AC14 C13 · AC15 C11/C14 · AC16 C15 · AC17 C16 · AC18 C17 · AC19 C17 · AC20 C18 · AC21 C19 · AC22 C22 · AC23 C20 · AC24 C21/C22 · AC25 C23 | - |

## Swept

- validation: C2, C11, C12
- failure modes: C9, C11
- idempotency: C6, C19
- authorization: n/a - no access policy; the board renders caller-supplied props and declares no authorization rules
- concurrency: C12, C13 - preview state, stale focus restoration and disabled/readOnly gates
- data lifecycle: n/a - nothing is persisted or migrated; `items` stay caller-owned and are never mutated (C11)
- dependency failure: C4, C14
- state transitions: C8, C9, C12
- observability: C11, C12, C13 - announcements through the one polite live region from the catalog keys

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the shared tree
  preserved (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals
  written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
