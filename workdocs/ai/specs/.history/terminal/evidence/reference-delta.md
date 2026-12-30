# Reference delta - R32 terminal

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `f359ab49748e0bab7f11404ee66b77f4aceb3089`, inspected 2026-12-30 (read-only; working tree clean for `src/terminal` and
  `src/lib/i18n/data`).
- The roadmap records `b618a724`. `git -C ../for-angular log --oneline b618a724..HEAD -- src/terminal` shows two
  commits: `dc4f7661 DECAF-26 fix(terminal): wrap option descriptions and pin question actions right` and
  `38f2762e DECAF-26 fix(terminal): align question rows, space the card and set kit type sizes`.
  `git diff --stat b618a724..HEAD -- src/terminal` changes 9 files (375 insertions, 123 deletions):
  `terminal-approval/{README.md,theme.ts,terminal-approval.component.spec.ts}`,
  `terminal-question/{README.md,terminal-question.component.html,terminal-question.component.spec.ts,terminal-question.stories.ts,terminal-question.stories.spec.ts,theme.ts}`.
  `src/terminal/types.ts`, `src/terminal/index.ts`, `src/terminal/public-api.ts`, the approval/question/surface component
  TypeScript logic, the surface files and the whole emulator folder are unchanged from the roadmap pin. The terminal
  changes are content/layout updates: question card alignment, wrapped descriptions, pinned action row, badge/type token
  sizes, and approval type-token sizes; the exported class names and file paths are unchanged, so `inventory.md` needs no
  edit.
- Catalog delta: `git diff b618a724..HEAD -- src/lib/i18n/data/en.json src/lib/i18n/data/pt.json` adds only
  `component.context_menu` and `component.dialog`; the `agent.terminal` namespace is byte-equal across `b618a724` and
  `f359ab49` (en 36 keys, pt 36 keys). For-react `src/lib/i18n/data/en.json` and `pt.json` have the same 36-key
  `agent.terminal` block as for-angular `src/lib/i18n/data` at `f359ab49` (deep-equal JSON). Note for-angular
  `src/assets/i18n/{en,pt}.json` carries the older/different terminal copy; it is not the source for R32 because
  for-react ships the `src/lib/i18n/data` catalog tree copied by R02.
- Dependency determination: reference imports per file -
  `terminal-approval.component.ts`: `@angular/common`, `@angular/core`, `@ngx-translate/core`, `@decaf-ts/for-angular`
  (`AgentTranslateFallbackPipe`, `DcfButtonComponent`, `DcfIconComponent`, `DcfDropdownComponent`,
  `DcfDropdownItemComponent`, `DcfInputFieldComponent`, `AngularEngineKeys`, `Dynamic`, `NgxMediaService`,
  `generateRandomValue`, `mergeTheme`, `IDecafComponent`);
  `terminal-question.component.ts`: `@angular/common`, `@angular/core`, `@ngx-translate/core`, `@decaf-ts/for-angular`
  (`AgentTranslateFallbackPipe`, `DcfBadgeComponent`, `DcfButtonComponent`, `DcfCheckboxComponent`, `DcfIconComponent`,
  `DcfInputFieldComponent`, `DcfPasswordFieldComponent`, `AngularEngineKeys`, `Dynamic`, `NgxMediaService`,
  `generateRandomValue`, `mergeTheme`, `IDecafComponent`);
  `terminal-surface.component.ts`: `@angular/core`, `@decaf-ts/for-angular` (`AgentTranslateFallbackPipe`,
  `DcfButtonComponent`, `DcfEmptyStateComponent`, `AngularEngineKeys`, `Dynamic`, `NgxMediaService`,
  `generateRandomValue`, `mergeTheme`, `IDecafComponent`);
  `terminal-emulator.component.ts`: `@angular/core`, `@ngx-translate/core`, `@decaf-ts/for-angular`
  (`AgentTranslateFallbackPipe`, `AngularEngineKeys`, `Dynamic`, `NgxMediaService`, `generateRandomValue`,
  `IDecafComponent`), and **type-only** `@xterm/xterm` / `@xterm/addon-fit` (dynamic `import()` at runtime);
  `terminal-cursor.ts`, `terminal-ime.ts`, `terminal-theme.ts`: type-only `@xterm/xterm`. No file imports an
  Angular-exclusive third-party library without a framework-neutral core, no Ionic element exists in terminal
  (`ion-*` absent from every terminal template; POLICY I3 has no terminal row), and no camera/scanner/barcode vendor is
  involved. `xterm.js` (`@xterm/xterm` `^6.0.0`, `@xterm/addon-fit` `^0.11.0`) is framework-neutral and declared optional
  peers + devDependencies in for-angular `package.json:142-143,227-230,362-363`; for-react has neither package in
  `package.json`, `package-lock.json` or `node_modules`. No exclusion and no substitute renderer are proposed; the plan
  keeps the emulator in scope and flags the optional peer declaration/owner install (`evidence/PLAN.md`).
- Reference files inspected at `f359ab49`:
  - `src/terminal/types.ts` - 20 exported types: `TerminalInteractionKind` (`question`/`approval`), `TerminalInteractionStatus`
    (`pending`/`answered`/`approved`/`rejected`/`cancelled`), `TerminalQuestionOption`, `TerminalQuestionItem`
    (`question`, `header?`, `options?`, `multiSelect?`, `secret?`), `TerminalQuestionPayload` (`questions`),
    `TerminalQuestionAnswer` (`selected`, `custom?`), `TerminalQuestionResult` (`answers`), `TerminalApprovalArguments`
    (`command?`, index signature), `TerminalApprovalPayload` (`toolName`, `toolDescription?`, `arguments?`, `reason?`,
    `choices?`, `defaultChoice?`, `choicesLabel?`, `disableAlways?`), `TerminalApprovalChoice` (`value`, `label`, `icon?`,
    `tone?`), `TerminalApprovalTone` (`default`/`primary`/`warning`/`danger`), `TerminalApprovalDecision` (`approved`,
    `always?`, `choice?`, `instead?`), `TerminalInteractionSnapshot` (`id`, `sessionId`, `kind`, `status`, `payload`,
    `answer?`, `reason?`, `createdAt`, `updatedAt`, `expiresAt?`), `TerminalQuestionAnswerSubmission`,
    `TerminalApprovalAnswerSubmission`, `TerminalAnswerSubmission`, `TerminalCancelRequest`, `TerminalEmulatorDataEvent`
    (`data`, `typed`), `TerminalEmulatorResizeEvent` (`cols`, `rows`), `TerminalEmulatorSnapshot` (`screen`, `cols`,
    `rows`).
  - `src/terminal/components/terminal-approval/theme.ts:48,80` - `TerminalApprovalRow`
    (`allow`/`always`/`choices`/`deny`/`instead`), `ITerminalApprovalTheme` (23 slots: root, title, status, block,
    blockLine, blockMuted, prompt, arguments, options, option, optionSelected, number, optionLabel, optionDescription,
    select, trigger, panel, choiceItem, tone, field, footer, hint, actions) and `terminalApprovalTheme` with `tone` map
    (`default`, `primary`, `warning`, `danger`); type-only import of `TerminalApprovalTone`; latest type-token sizes from
    `38f2762e`.
  - `src/terminal/components/terminal-approval/terminal-approval.component.ts:64` + `.html` - inputs `payload`, `reason`,
    `disabled`, common `theme`/`className`/`uid` (`dcf-terminal-approval-*`), `locale`, `refreshing`, `enableDarkMode`;
    outputs `decideEvent`, `cancelEvent`; computed `toolName`, `toolDescription`, `command`, `requestReason`,
    `hasArguments`, `argumentsText`, `choice` (Deny default), `instead`, `selectedChoice`, `choicesLabel`, `choices`,
    `alwaysAllowed`, `choicesNumber`, `denyNumber`, `insteadNumber`, `choicesOpen`, `currentChoice`; methods
    `toneClass`, `toggleChoices`, `chooseChoice`, `stringify`, `select`, `setChoice`, `setInstead`, `handleRowKey`,
    `handleArrow`, `handleEnter`, `confirm`, `onApprove`, `onReject`, `onCancel`, `focusField`; payload effect resets
    state; template markup hooks/roles/accessibility (group/status/radiogroup/radio/checkbox rows, arguments pre
    `tabindex="0"`, single Confirm button, Escape cancel, disabled guards).
  - `src/terminal/components/terminal-question/theme.ts:41,72` - `ITerminalQuestionTheme` (22 slots: root, group, header,
    prompt, badge, optionsPanel, options, option, optionSelected, number, numberAnswer, optionBody, optionCheckbox,
    optionCheckboxText, optionLabel, optionDescription, optionDescriptionIndented, field, footer, hint, error, actions),
    `terminalQuestionTheme`; latest layout/type sizes from `dc4f7661`/`38f2762e`.
  - `src/terminal/components/terminal-question/terminal-question.component.ts:67` + `.html` - inputs `questions`,
    `disabled` + common props; outputs `answeredEvent`, `cancelEvent`; state `selections`/`customs`/`invalid`; methods
    `questionId`, `questionName`, `selectionAt`, `customAt`, `isSelected`, `isMulti`, `toggle`, `setCustom`, `onSubmit`,
    `handleRowClick`, `handleSingleClick`, `handleArrow`, `handleEnter`, `submit`, `onCancel`, `focusField`; template
    form/fieldsets/options panel/scroll list/own-answer row outside scroll/footer Dismiss+Submit/password secret/per-instance
    ids.
  - `src/terminal/components/terminal-surface/theme.ts:41,68` - `ITerminalSurfaceTheme` (16 slots: root, header, heading,
    title, count, countValue, body, rail, list, listItem, item, itemActive, itemKind, itemLabel, detail, selectPrompt),
    `terminalSurfaceTheme`.
  - `src/terminal/components/terminal-surface/terminal-surface.component.ts:58` + `.html` - inputs `interactions`,
    `activeId`, `title`, `disabled` + common props; outputs `selectEvent`, `answerEvent`, `cancelEvent`; computed
    `pending` (filters `status === 'pending'`, non-array guard), `pendingCount`, `active`, `activeQuestions`,
    `activeApproval`; methods `label`, `onSelect`, `onQuestionSubmit`, `onApprovalDecide`, `onCancel`; template rail,
    empty state, detail delegation, roles/names.
  - `src/terminal/components/terminal-emulator/theme.ts:25,39` - `ITerminalEmulatorTheme` (`root`, `screen`,
    `unavailable`), `terminalEmulatorTheme`, `ITerminalEmulatorInputState`, `TerminalEmulatorCall`,
    `TYPED_INPUT_WINDOW_MS = 250`, `INPUT_GESTURES` (keydown, beforeinput, paste, compositionend, drop, mousedown,
    touchstart), `FOCUS_REPORTS` (`\x1b[I`, `\x1b[O`), `TERMINAL_FONT_STACK`, `DEFAULT_FONT_SIZE = 13`,
    `TERMINAL_LABEL_KEY`, `TERMINAL_LABEL_FALLBACK`; type-only import of `TerminalEmulatorSnapshot`.
  - `src/terminal/components/terminal-emulator/terminal-emulator.component.ts:89` + `.html` - inputs `writable` true,
    `scrollback` 1000, `maxCols`, `maxRows`, `ariaLabel` `''`, `fontFamily` `''`, `fontSize` undefined + common props;
    outputs `dataEvent`, `resizeEvent`; public `write(data)`, `reset(snapshot?)`, `unavailable`; methods/lifecycle
    `ngAfterViewInit`, `ngOnDestroy`, `openEmulator`, `loadXterm`, `importXterm`, `flushPendingCalls`, `applyReset`,
    `emitData`, `applyWritable`, `applyInputs`, `fitScreen`, `refreshPalette`, `resolvedLabel`.
  - `src/terminal/components/terminal-emulator/terminal-cursor.ts:17` - `observeTerminalCursor` (3:1 cursor / 4.5:1 accent
    WCAG rules, `--terminal-cursor` custom properties, restores `.xterm-cursor` class); `terminal-ime.ts:25` -
    `observeImeCommits` (keyCode 229 composition commits forwarded through `terminal.input(text, true)` only when the
    emulator sent nothing carrying the text); `terminal-theme.ts:33` - `TerminalTheme` (base defaults + OSC 4/104, 10/11/12,
    110/111/112 layering without dropping application entries).
  - `src/terminal/components/terminal-emulator/terminal-emulator.component.scss` - `@use "@xterm/xterm/css/xterm.css";`
    plus `ViewEncapsulation.None`-scoped host/tag rules: host block geometry, `.xterm` height, row font inheritance,
    transparent viewport, cursor custom-property rules and blink keyframes.
  - `src/terminal/**/*.spec.ts` - reference case sets for the four components, `TerminalTheme`, `observeTerminalCursor`
    and `observeImeCommits`; `testing/xterm.stub.ts` replaces both xterm packages in tests.
  - `src/terminal/components/*/stories.ts` - reference story sets: approval 7 (`Default`, `OperationChoices`/Operation
    choices, `WithoutAlways`/Without always allow, `NoArguments`/No arguments, `Disabled`, `LongContent`/Long content,
    `DarkMode`/Dark mode); question 7 (`Default`, `MultiSelect`/Multi select, `LongContent`/Long content,
    `FreeText`/Free text, `Secret`, `Disabled`, `DarkMode`/Dark mode); surface 7 (`Default`, `Question`, `MultiAndSecret`/
    Multi-select and secret, `Approval`, `QueueSelection`/Queue selection, `Empty`, `DarkMode`/Dark mode); emulator 5
    (`Default`, `ReadOnly`/Read only, `CustomLimits`/Custom limits and typography, `StreamedOutput`/Streamed output,
    `DarkMode`/Dark mode).
  - `src/lib/i18n/data/{en,pt}.json` - 36 `agent.terminal.*` keys (surface 10, emulator 2, question 8, approval 17? exact
    split: surface.title/pendingOne/pendingMany/listLabel/empty/emptyHint/approval/question/detailLabel/selectPrompt = 10;
    emulator.label/unavailable = 2; question.form/answerPlaceholder/required/navHint/actions/dismiss/submit = 7;
    approval.title/pending/unknownTool/actions/options/choices/allow/allowHint/always/alwaysHint/switchTo/switchHint/deny/
    denyHint/confirm/insteadPlaceholder/navHint = 17; total 36 per language).
- For-react state inspected at base `d42839210fd30e6b0f590e90489b445699e421cd`:
  - no `src/terminal/` folder; `package.json` exports list has `.`, `./code-editor`, `./gantt`, `./diagrams`,
    `./barcode`, `./math`, `./math/styles.css`, `./cron`, `./calendar`, `./kanban`, `./scrum`, `./storyboard`, `./charts`,
    `./agent`, `./charts/styles.css`, `./agent/styles.css`, `./diagrams/styles.css`, `./gantt/styles.css`,
    `./cron/styles.css`, `./assets/*`, `./styles.css` - no `./terminal` and no `./terminal/styles.css`
  - no `@xterm/xterm` or `@xterm/addon-fit` in `package.json`, `package-lock.json` or `node_modules`
  - catalogs `src/lib/i18n/data/{en,pt}.json` already carry an identical 36-key `agent.terminal` block
  - no terminal component, story, helper, theme, spec or demo page (`demo/pages` has no `TerminalPage.tsx`)
  - shipped React pieces available with lines: `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`), `useTranslate`
    (`src/lib/services/RgxContext.tsx:161`), `mergeTheme` (`src/lib/utils/helpers.ts:1005`), `ThemeOverride`
    (`src/lib/utils/helpers.ts:35`), `ReactEngineKeys.DARK_PALETTE_CLASS` (`src/lib/engine/constants.ts:27`),
    `RgxRenderingEngine.registerComponent` (`src/lib/engine/RgxRenderingEngine.tsx:236`), `expectThemeOverrideRendered`
    (`src/lib/shared/theme-testing.ts:65`), `DecafButton` (`src/lib/components/button/DecafButton.tsx:156`),
    `DecafIcon` (`src/lib/components/icon/DecafIcon.tsx:95`), `DecafDropdown`
    (`src/lib/components/dropdown/DecafDropdown.tsx:183`), `DecafDropdownItem`
    (`src/lib/components/dropdown/item/DecafDropdownItem.tsx:65`), `DecafInputField`
    (`src/lib/components/form-elements/input-field/DecafInputField.tsx:112`), `DecafPasswordField`
    (`src/lib/components/form-elements/password-field/DecafPasswordField.tsx:98`), `DecafCheckbox`
    (`src/lib/components/form-elements/checkbox/DecafCheckbox.tsx:65`), `DecafBadge`
    (`src/lib/components/badge/DecafBadge.tsx:98`), `DecafEmptyState`
    (`src/lib/components/empty-state/DecafEmptyState.tsx:112`)
  - existing entry patterns to mirror: `src/calendar/{public-api.ts,index.ts,register-calendar.ts,README.md}` and
    `src/calendar/components/calendar/{DecafCalendar.tsx,theme.ts,README.md,DecafCalendar.stories.tsx}`, plus
    `tests/unit/calendar-theme-parity.spec.ts` and `tests/integration/calendar-packaging.spec.ts`
  - shared files already modified by concurrent rows and to be preserved: `package.json`, `package-lock.json`,
    `scripts/bundle-styles.mjs`, `src/tailwind.lib.css`, `src/assets/core.css`,
    `tests/unit/styling/styles-bundle.spec.ts`, `tests/integration/for-react-declaration-resolution.spec.ts`; working
    tree has 555 changed/untracked entries.
- Inventory impact: none - `inventory.md` already lists all four components (`TerminalApprovalComponent` ->
  `DecafTerminalApproval`, `TerminalEmulatorComponent` -> `DecafTerminalEmulator`, `TerminalQuestionComponent` ->
  `DecafTerminalQuestion`, `TerminalSurfaceComponent` -> `DecafTerminalSurface`) and the four helper modules
  (`terminal-cursor.ts`, `terminal-ime.ts`, `terminal-theme.ts`, `types.ts`) under R32; no reference path was added or
  removed, so the inventory is not edited.
