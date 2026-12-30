# Terminal checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run entry: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/terminal-entry.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/terminal-theme-parity.spec.ts`
Run approval: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/terminal-approval.spec.tsx`
Run question: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/terminal-question.spec.tsx`
Run surface: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/terminal-surface.spec.tsx`
Run emulator: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/terminal-emulator.spec.tsx`
Run helpers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/terminal-emulator-helpers.spec.ts`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/terminal-packaging.spec.ts`
Run guards: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/for-react-declaration-resolution.spec.ts tests/unit/i18n/loader.spec.ts tests/unit/styling/styles-bundle.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run storybook: `npm run build-storybook`
Plan: `workdocs/ai/specs/features/terminal/plan.md`

21 checks in 4 slices · 6 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
entry 8, parity 5, approval 14, question 15, surface 12, emulator 15, helpers 4, packaging 6.

## Checks

### S1 - shared types, themes and catalog verification

**C1** - types.ts exports the reference interaction, question, approval and emulator types with the reference shapes (AC 1)
Proof: run entry | ✓ exports the nine runtime names and the documented types

**C2** - the four theme modules export byte-equal reference themes/constants at f359ab49 with only type imports (AC 2)
Proof: run parity | ✓ matches terminalApprovalTheme to the for-angular reference at f359ab49
Proof: run parity | ✓ matches terminalQuestionTheme to the for-angular reference at f359ab49
Proof: run parity | ✓ matches terminalSurfaceTheme to the for-angular reference at f359ab49
Proof: run parity | ✓ matches terminalEmulatorTheme to the for-angular reference at f359ab49
Proof: run entry | ✓ terminal theme modules contain only type imports

**C3** - both shipped catalogs already carry the same thirty-six agent.terminal keys and the row edits neither (AC 3)
Proof: run entry | ✓ agent.terminal catalog has the same thirty-six keys in en and pt
Proof: run guards | Test Suites: 3 passed, 3 total

**C4** - every colour utility in the four terminal themes has a matching dark class (AC 4)
Proof: run parity | ✓ terminal themes use a dark class for every colour it sets

### S2 - approval and question components

**C5** - approval folder, props/defaults, uid/dark class, StrictMode/SSR and node events match the reference (AC 5)
Proof: run entry | ✓ ships the terminal entry folders themes stories and READMEs
Proof: run approval | ✓ accepts the reference props defaults and emits decisions plus node events
Proof: run approval | ✓ joins the root classes with className sets a stable uid follows the dark palette and renders under StrictMode and SSR

**C6** - approval renders every theme slot, the title/status/block rows, numbered options and footer with merged theme classes (AC 6)
Proof: run approval | ✓ renders every approval theme slot and overrides every slot
Proof: run approval | ✓ renders the title status and command block with the $ prefix and unknown tool fallback
Proof: run approval | ✓ gates the description reason and arguments rows and lets the host reason override
Proof: run approval | ✓ renders the numbered rows without choices and hides the always row when disableAlways
Proof: run approval | ✓ renders the choices row with the choices dropdown and choicesLabel override

**C7** - approval decisions, keyboard, disabled guard, payload reset and choices popup follow the reference contract (AC 7)
Proof: run approval | ✓ opens the choices menu picks a choice and selects its row
Proof: run approval | ✓ selects Deny by default and maps every row to its decision on Confirm
Proof: run approval | ✓ emits a plain deny when the free-text row is selected but blank
Proof: run approval | ✓ confirms with Enter on a row and the free-text input while Space only selects
Proof: run approval | ✓ moves focus between rows with arrow keys and focuses the input on row click
Proof: run approval | ✓ emits cancel from Escape only and blocks every action while disabled
Proof: run approval | ✓ resets the choice free text and choice selection when the payload changes

**C8** - question folder, props/defaults, uid/dark class, StrictMode/SSR and node events match the reference (AC 8)
Proof: run entry | ✓ ships the terminal entry folders themes stories and READMEs
Proof: run question | ✓ accepts the reference props defaults and emits answers plus node events
Proof: run question | ✓ joins the root classes with className sets a stable uid follows the dark palette and renders under StrictMode and SSR

**C9** - question renders every theme slot, wrapped options, per-question ids/names, secret field and footer with merged theme classes (AC 9)
Proof: run question | ✓ renders every question theme slot and overrides every slot
Proof: run question | ✓ renders the header badge question text and flat numbered rows for single and multi select
Proof: run question | ✓ stacks each option label and full description without truncation in single and multi
Proof: run question | ✓ marks the selected row and aria-pressed for single select and a checked box for multi
Proof: run question | ✓ keeps the free-text row always present stores text per question and focuses it on row click
Proof: run question | ✓ renders the footer with hint Dismiss and Submit and emits cancel from Dismiss and Escape
Proof: run question | ✓ renders a password field for a secret question derives ids and names from uid and blocks actions while disabled

**C10** - question selection, custom text, validation, ordered submit, reset and disabled guard follow the reference contract (AC 10)
Proof: run question | ✓ single-select click only selects and never submits
Proof: run question | ✓ toggles a multi-select label once from the checkbox and from the row
Proof: run question | ✓ submits when Enter is pressed in the free-text input and moves focus with arrow keys
Proof: run question | ✓ sets invalid and emits nothing when a question is unanswered
Proof: run question | ✓ prevents the default and emits one ordered result with the custom text trimmed
Proof: run question | ✓ resets selections custom texts and invalid when the questions change

### S3 - surface and emulator components

**C11** - surface folder, props/defaults, uid/dark class, StrictMode/SSR and node events match the reference (AC 11)
Proof: run entry | ✓ ships the terminal entry folders themes stories and READMEs
Proof: run surface | ✓ accepts the reference props defaults and emits select answer and cancel plus node events
Proof: run surface | ✓ joins the root classes with className sets a stable uid follows the dark palette and renders under StrictMode and SSR

**C12** - surface renders every theme slot, filters pending, resolves active, labels rows, delegates detail and guards disabled (AC 12)
Proof: run surface | ✓ renders every surface theme slot and overrides every slot
Proof: run surface | ✓ mounts with undefined interactions and treats a non-array payload as empty without throwing
Proof: run surface | ✓ filters settled interactions out of the pending list
Proof: run surface | ✓ resolves the active interaction from the requested id else the first pending row
Proof: run surface | ✓ falls back from the tool name and the question header to the interaction id
Proof: run surface | ✓ renders rail items with aria-pressed and the detail region for question and approval
Proof: run surface | ✓ emits the selected interaction id when a rail item is clicked
Proof: run surface | ✓ emits the collected answers of the active question and the decision of the active approval
Proof: run surface | ✓ emits a cancellation for the active interaction
Proof: run surface | ✓ blocks the question answer the approval decision and the cancel while disabled

**C13** - emulator folder, props/defaults, React 19 handle, lazy xterm loader boundary and node events match the reference (AC 13)
Proof: run entry | ✓ ships the terminal entry folders themes stories and READMEs
Proof: run entry | ✓ contains no Angular Ionic or non-lazy xterm runtime import
Proof: run emulator | ✓ accepts the reference props defaults and emits data and resize plus node events
Proof: run emulator | ✓ loads xterm lazily and opens it on the screen node with the reference options
Proof: run emulator | ✓ exposes the write and reset handle and toggles the dark palette class through the media service

**C14** - emulator lifecycle, options, buffering, reset, destroy and unavailable fallback follow the reference contract (AC 14)
Proof: run emulator | ✓ renders every emulator theme slot and overrides every slot
Proof: run emulator | ✓ releases Tab and Shift+Tab to the browser and keeps other keys for xterm
Proof: run emulator | ✓ applies font scrollback accessible name and locale inputs and clamps negative scrollback
Proof: run emulator | ✓ disables stdin and skips focus when writable is false and re-enables it when true
Proof: run emulator | ✓ writes streamed output once open and buffers write and reset calls in call order
Proof: run emulator | ✓ resets the screen and restores the snapshot size and screen when given
Proof: run emulator | ✓ disposes on unmount and ignores calls after destroy
Proof: run emulator | ✓ stays inert with the translated unavailable status when the xterm import fails

**C15** - emulator data/resize heuristics and palette/cursor/IME helpers follow the reference contract (AC 15)
Proof: run emulator | ✓ emits dataEvent with the 250 ms typed heuristic and filters focus reports
Proof: run emulator | ✓ emits resizeEvent clamped to the limits deduplicated and ignores grids below the minimum
Proof: run emulator | ✓ fits the grid and emits resizeEvent in read-only mode
Proof: run emulator | ✓ joins the root classes with className sets a stable uid renders under StrictMode and SSR and never uses forwardRef
Proof: run helpers | ✓ applies base defaults and layers OSC 4/10/12 overrides without dropping application entries
Proof: run helpers | ✓ writes contrast-aware cursor custom properties on render and restores the cursor class
Proof: run helpers | ✓ forwards an IME commit that the emulator did not send
Proof: run helpers | ✓ ignores IME commits that do not follow a composition key and does not repeat delivered text

**C16** - terminal.css carries the vendor import and scoped cursor rules and the four story sets match the reference sets (AC 16)
Proof: run entry | ✓ terminal adapter stylesheet carries the xterm import cursor rules and scoped selectors
Proof: run entry | ✓ ships the terminal entry folders themes stories and READMEs

### S4 - entry surface, packaging, shared wiring and gates

**C17** - the entry exports nine runtime names plus types, registers four tags explicitly/idempotently and documents the contracts (AC 17)
Proof: run entry | ✓ exports the nine runtime names and the documented types
Proof: run entry | ✓ does not register terminal tags on import and registers all four idempotently on request
Proof: run entry | ✓ documents the entry contracts optional peers and gotchas in the README

**C18** - no Angular/Ionic or non-lazy xterm import, no catalog edit and no demo page (AC 18)
Proof: run entry | ✓ contains no Angular Ionic or non-lazy xterm runtime import
Proof: run entry | ✓ agent.terminal catalog has the same thirty-six keys in en and pt
Proof: `! test -e demo/pages/TerminalPage.tsx`

**C19** - package exports, optional xterm peers, Tailwind source/core CSS, bundle-styles, declaration guard and Storybook external cover ./terminal (AC 19)
Proof: run packaging | ✓ declares ./terminal as a dual ESM+CJS export and ./terminal/styles.css
Proof: run packaging | ✓ resolves ./terminal through plain-node ESM and exposes the nine exports
Proof: run packaging | ✓ loads ./terminal through plain-node CJS and exposes the nine exports
Proof: run packaging | ✓ loads no xterm or Angular packages from the terminal entry
Proof: run guards | Test Suites: 3 passed, 3 total
Proof: `grep -q '"./terminal"' package.json`
Proof: `grep -q '"./terminal/styles.css"' package.json`
Proof: `grep -q '"@xterm/xterm"' package.json`
Proof: `grep -q 'source "./terminal' src/tailwind.lib.css`
Proof: `grep -q "45dvh" src/assets/core.css`
Proof: `grep -q 'terminal adapter styles' scripts/bundle-styles.mjs`
Proof: `grep -q 'terminal' tests/unit/styling/styles-bundle.spec.ts`
Proof: `grep -q "DecafTerminalSurface" tests/integration/for-react-declaration-resolution.spec.ts`
Proof: `grep -q "@xterm/xterm" .storybook/main.ts`

**C20** - the eight new specs carry the fixed test names and counts (AC 20)
Proof: run entry | Tests:
Proof: run parity | Tests:
Proof: run approval | Tests:
Proof: run question | Tests:
Proof: run surface | Tests:
Proof: run emulator | Tests:
Proof: run helpers | Tests:
Proof: run packaging | Tests:

**C21** - READMEs document the new contracts, every row gate exits 0, the POLICY S2 specs stay green and the visual check plus concurrent-work preservation are recorded (AC 21)
Proof: run entry | ✓ documents the entry contracts optional peers and gotchas in the README
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run guards | Test Suites: 3 passed, 3 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run full | Tests:
Proof: run lib | esm and cjs subpath parity
Proof: run storybook | Storybook build completed successfully
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/terminal/REPORT.md`
Proof: `grep -q "Concurrent work preserved" workdocs/ai/specs/features/terminal/REPORT.md`
Proof: `! test -e demo/pages/TerminalPage.tsx`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (6) | types/themes C2 · approval C5 · question C8 · surface C11 · emulator C13 · entry/packaging C17 | - |
| acceptance criteria (21) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C7 · AC8 C8 · AC9 C9 · AC10 C10 · AC11 C11 · AC12 C12 · AC13 C13 · AC14 C14 · AC15 C15 · AC16 C16 · AC17 C17 · AC18 C18 · AC19 C19 · AC20 C20 · AC21 C21 | - |
| types (20) | TerminalInteractionKind C1 · TerminalInteractionStatus C1 · TerminalQuestionOption C1 · TerminalQuestionItem C1 · TerminalQuestionPayload C1 · TerminalQuestionAnswer C1 · TerminalQuestionResult C1 · TerminalApprovalArguments C1 · TerminalApprovalPayload C1 · TerminalApprovalChoice C1 · TerminalApprovalTone C1 · TerminalApprovalDecision C1 · TerminalInteractionSnapshot C1 · TerminalQuestionAnswerSubmission C1 · TerminalApprovalAnswerSubmission C1 · TerminalAnswerSubmission C1 · TerminalCancelRequest C1 · TerminalEmulatorDataEvent C1 · TerminalEmulatorResizeEvent C1 · TerminalEmulatorSnapshot C1 | - |
| approval theme slots (23) | root C6 · title C6 · status C6 · block C6 · blockLine C6 · blockMuted C6 · prompt C6 · arguments C6 · options C6 · option C6 · optionSelected C6 · number C6 · optionLabel C6 · optionDescription C6 · select C6 · trigger C6 · panel C6 · choiceItem C6 · tone C6 · field C6 · footer C6 · hint C6 · actions C6 | - |
| approval tones (4) | default C6 · primary C6 · warning C6 · danger C6 | - |
| question theme slots (22) | root C9 · group C9 · header C9 · prompt C9 · badge C9 · optionsPanel C9 · options C9 · option C9 · optionSelected C9 · number C9 · numberAnswer C9 · optionBody C9 · optionCheckbox C9 · optionCheckboxText C9 · optionLabel C9 · optionDescription C9 · optionDescriptionIndented C9 · field C9 · footer C9 · hint C9 · error C9 · actions C9 | - |
| surface theme slots (16) | root C12 · header C12 · heading C12 · title C12 · count C12 · countValue C12 · body C12 · rail C12 · list C12 · listItem C12 · item C12 · itemActive C12 · itemKind C12 · itemLabel C12 · detail C12 · selectPrompt C12 | - |
| emulator theme slots (3) | root C14 · screen C14 · unavailable C14 | - |
| approval props (12) | theme C5 · node C5 · payload C6 · reason C6 · disabled C7 · className C5 · uid C5 · locale C5 · refreshing C5 · enableDarkMode C5 · onDecide C7 · onCancel C7 | - |
| question props (11) | theme C8 · node C8 · questions C9 · disabled C10 · className C8 · uid C8 · locale C8 · refreshing C8 · enableDarkMode C8 · onAnswered C10 · onCancel C10 | - |
| surface props (14) | theme C11 · node C11 · interactions C12 · activeId C12 · title C12 · disabled C12 · className C11 · uid C11 · locale C11 · refreshing C11 · enableDarkMode C11 · onSelect C12 · onAnswer C12 · onCancel C12 | - |
| emulator props (16) | theme C14 · node C13 · writable C14 · scrollback C14 · maxCols C15 · maxRows C15 · ariaLabel C14 · fontFamily C14 · fontSize C14 · className C15 · uid C15 · locale C14 · refreshing C13 · enableDarkMode C13 · onData C15 · onResize C15 | - |
| emulator handle (3) | unavailable C14 · write C13 · reset C14 | - |
| catalog keys (36) | agent.terminal.surface.title C3 · agent.terminal.surface.pendingOne C3 · agent.terminal.surface.pendingMany C3 · agent.terminal.surface.listLabel C3 · agent.terminal.surface.empty C3 · agent.terminal.surface.emptyHint C3 · agent.terminal.surface.approval C3 · agent.terminal.surface.question C3 · agent.terminal.surface.detailLabel C3 · agent.terminal.surface.selectPrompt C3 · agent.terminal.emulator.label C3 · agent.terminal.emulator.unavailable C3 · agent.terminal.question.form C3 · agent.terminal.question.answerPlaceholder C3 · agent.terminal.question.required C3 · agent.terminal.question.navHint C3 · agent.terminal.question.actions C3 · agent.terminal.question.dismiss C3 · agent.terminal.question.submit C3 · agent.terminal.approval.title C3 · agent.terminal.approval.pending C3 · agent.terminal.approval.unknownTool C3 · agent.terminal.approval.actions C3 · agent.terminal.approval.options C3 · agent.terminal.approval.choices C3 · agent.terminal.approval.allow C3 · agent.terminal.approval.allowHint C3 · agent.terminal.approval.always C3 · agent.terminal.approval.alwaysHint C3 · agent.terminal.approval.switchTo C3 · agent.terminal.approval.switchHint C3 · agent.terminal.approval.deny C3 · agent.terminal.approval.denyHint C3 · agent.terminal.approval.confirm C3 · agent.terminal.approval.insteadPlaceholder C3 · agent.terminal.approval.navHint C3 | - |
| runtime exports (9) | DecafTerminalApproval C17 · DecafTerminalQuestion C17 · DecafTerminalSurface C17 · DecafTerminalEmulator C17 · registerTerminalComponents C17 · terminalApprovalTheme C2 · terminalQuestionTheme C2 · terminalSurfaceTheme C2 · terminalEmulatorTheme C2 | - |
| stories (26) | approval Default C16 · approval OperationChoices C16 · approval WithoutAlways C16 · approval NoArguments C16 · approval Disabled C16 · approval LongContent C16 · approval DarkMode C16 · question Default C16 · question MultiSelect C16 · question LongContent C16 · question FreeText C16 · question Secret C16 · question Disabled C16 · question DarkMode C16 · surface Default C16 · surface Question C16 · surface MultiAndSecret C16 · surface Approval C16 · surface QueueSelection C16 · surface Empty C16 · surface DarkMode C16 · emulator Default C16 · emulator ReadOnly C16 · emulator CustomLimits C16 · emulator StreamedOutput C16 · emulator DarkMode C16 | - |
| row specs (8) | terminal-entry C20 · terminal-theme-parity C20 · terminal-approval C20 · terminal-question C20 · terminal-surface C20 · terminal-emulator C20 · terminal-emulator-helpers C20 · terminal-packaging C20 | - |
| updated guards (2) | for-react-declaration-resolution C19 · styling/styles-bundle C19 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C21 · security-f3-url-allowlist C21 · barcode-sink-gate C21 · fa1-empty-state-xss C21 · fa2-svg-sanitizer C21 | - |
| row gates (8) | lint C21 · tsc C21 · test:all C21 · build:prod C21 · test:lib C21 · circular C21 · check-program C21 · storybook C21 | - |

## Swept

- validation: C1, C3, C6, C9 - payload/member shapes, catalog key parity, gated row rendering, question validation and secret field
- failure modes: C7, C10, C12, C14 - unanswered question, disabled guards, non-array interactions, failed xterm import fallback
- idempotency: C7, C10, C13, C14 - payload/questions reset, idempotent tag registration, single toggle, repeated destroy/reset no-ops
- authorization: n/a - terminal components are presentation-only and declare no server access policy; hosts own API calls
- concurrency: C13, C14, C21 - StrictMode/SSR safety, lazy load and destroy guards, final shared commit keeps one writer per shared file
- data lifecycle: n/a - nothing persisted, migrated or stored; interactions and answers live in host props and callbacks
- dependency failure: C13, C14, C19 - missing xterm optional peer falls back to the translated unavailable status; no Angular/Ionic dependency in the entry
- state transitions: C7, C10, C12, C14 - approval decisions, question submit/cancel, surface pending/active transitions and emulator load/buffer/destroy
- observability: C12, C14, C21 - translated status/count/error regions, data/resize/failed-path emissions and recorded gate/visual evidence in `REPORT.md`

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the concurrent
  work preserved (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals
  written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`); the xterm peer install prerequisite and the
  emulator theme override are flagged for the owner
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
