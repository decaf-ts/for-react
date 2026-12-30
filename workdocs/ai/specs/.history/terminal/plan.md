# Terminal

**Approved**: 2026-12-30 - user: "Plan R32 terminal entry (new `./terminal`: approval, emulator, question, surface) using the current for-angular reference in a dedicated `workdocs/ai/specs/features/terminal/` folder. Owner authorizes up to three concurrent component rows; graph/builders excluded; page features deferred. Other agents work uncommitted on the shared tree; preserve every unrelated file, do not run heavy global gates or edit shared files. Assess Angular-exclusive library dependencies: if a library needed is Angular-exclusive with no framework-neutral core, explicitly exclude the affected component/capability and document why without substitutes; note policy mappings if they exist. Define exact ownership, slices, fixed tests and integration boundaries. Work IN PLACE in the current checkout (no worktree). No implementation, commit, push, install, worktree, subagents or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R32 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `f359ab49` (`DECAF-26_newForAngular`; `src/terminal/` changed from the
roadmap pin `b618a724` through `dc4f7661` and `38f2762e`, with the question layout and approval type sizes updated; terminal
types, entry exports and the `agent.terminal.*` catalog keys are byte-equal through `f359ab49` - `evidence/reference-delta.md`).

**Dependency determination:** no exclusion. The four reference components import Angular framework modules
(`@angular/core`, `@angular/common`), `@ngx-translate/core`, the for-angular kit (`ngx-decaf-button`, `ngx-decaf-icon`,
`ngx-decaf-dropdown`, `ngx-decaf-dropdown-item`, `ngx-decaf-input`, `ngx-decaf-password-field`, `ngx-decaf-checkbox`,
`ngx-decaf-badge`, `ngx-decaf-empty-state`), for-angular helpers (`Dynamic`, `NgxMediaService`, `mergeTheme`,
`generateRandomValue`, `IDecafComponent`, `AgentTranslateFallbackPipe`), and for the emulator only the framework-neutral
`xterm.js` packages `@xterm/xterm` (`^6.0.0`) and `@xterm/addon-fit` (`^0.11.0`). No component imports an Angular-exclusive
third-party library without a framework-neutral core, and none uses an Ionic element (POLICY I3 has no terminal row; no Ionic
mapping is needed). The React port maps the kit to the shipped React controls `DecafButton`, `DecafIcon`, `DecafDropdown`,
`DecafDropdownItem`, `DecafInputField`, `DecafPasswordField`, `DecafCheckbox`, `DecafBadge` and `DecafEmptyState`; it uses
the shipped `mergeTheme`/`ThemeOverride`, `useRgxBase`, `useTranslate`, `ReactEngineKeys.DARK_PALETTE_CLASS`, a sanitized
`useId` fallback, React 19 `ref` with `useImperativeHandle` for the emulator and `RgxRenderingEngine.registerComponent`.
`@xterm/xterm` and `@xterm/addon-fit` are framework-neutral browser packages, so the emulator stays in scope; they are
declared as optional peer dependencies with `peerDependenciesMeta` optional and `devDependencies` (the same versions as
for-angular) and loaded only through a lazy dynamic import. They are absent from the for-react manifest and `node_modules`
at the base commit; the plan keeps `src/terminal/xterm.d.ts` as the minimal build-time module shape and a single loader
module so every row gate stays green without an install, while the real packages remain an owner install step for live xterm
rendering (`evidence/PLAN.md`). No affected component or capability is excluded.

## Problem

`@decaf-ts/for-react` has no `./terminal` entry. The current for-angular library ships four terminal components -
`TerminalApprovalComponent` (`ngx-decaf-terminal-approval`), `TerminalQuestionComponent` (`ngx-decaf-terminal-question`),
`TerminalSurfaceComponent` (`ngx-decaf-terminal-surface`) and `TerminalEmulatorComponent` (`ngx-decaf-terminal-emulator`) -
with their types, four theme modules, three emulator helpers, stories, READMEs and specs; for-react has none of those
files, no `./terminal` subpath export, no `ngx-decaf-terminal-*` registration and no terminal utility in
`src/tailwind.lib.css` or the shipped core stylesheet. Only the 36 `agent.terminal.*` catalog keys already exist in
`src/lib/i18n/data/{en,pt}.json`, copied whole by R02, so they are not a gap; every other surface of the entry is.

The people who pay are every host that renders agent terminal interactions: a host must otherwise reimplement the approval
card (numbered decisions, choices dropdown, free-text alternative, disabled guard), the question form (single/multi select,
free text, secret answers, per-question validation), the surface composition (pending rail, active resolution, empty state,
delegated answers and cancellations) and the xterm emulator (lazy loading, typed-input heuristic, resize clamping, palette,
cursor contrast and IME commits). Assistive-technology users lose the reference roles, names, keyboard paths and focus
return; dark-palette users lose the paired dark classes; R33 would otherwise carry an entry with no documented or
translated terminal contract.

When this ships, `@decaf-ts/for-react/terminal` exports `DecafTerminalApproval`, `DecafTerminalQuestion`,
`DecafTerminalSurface`, `DecafTerminalEmulator`, `registerTerminalComponents` and the four theme constants plus the
documented types; the four components keep the reference props, defaults, markup hooks, keyboard paths, decisions,
answers and emulator contract; the shipped `agent.terminal.*` keys translate every visible string in both shipped
languages; explicit registration registers all four `ngx-decaf-terminal-*` tags as `display`; the emulator loads xterm
lazily with the translated unavailable fallback; and no Angular or Ionic runtime import is added.

## Shape

This reuses the R02 `useRgxBase`, `useTranslate` and `ReactEngineKeys`, the R01 `mergeTheme`/`ThemeOverride` and
`RgxRenderingEngine.registerComponent`, the R05 Tailwind theme/tokens, the R06-R11 kit components (`DecafButton`,
`DecafIcon`, `DecafDropdown`, `DecafDropdownItem`, `DecafInputField`, `DecafPasswordField`, `DecafCheckbox`,
`DecafBadge`, `DecafEmptyState`), the existing `agent.terminal.*` catalogs and the `decaf-react-component` component
pattern; it duplicates none of them. The rules that change an outcome (approval decision mapping, row numbering, keyboard
and disabled guards, question selection/validation, surface pending/active resolution, emulator load/buffer/resize/typed
logic, palette/cursor/IME helpers) live in pure helpers, the component bodies and the theme modules, reachable by Jest
through jsdom and React Testing Library.

The path:

1. entry: a host imports `@decaf-ts/for-react/terminal` and calls `registerTerminalComponents()` once; `src/terminal/index.ts`
   (door 6) re-exports `public-api.ts` (door 6), which exports the four components (doors 2-5), four themes (door 1),
   the register helper and the types (`src/terminal/types.ts`, door 1)
2. shared types and themes: `types.ts` carries the interaction, question, approval and emulator payload types; each
   component folder's `theme.ts` (door 1) carries its `I<Name>Theme` and byte-equal theme constant; the shipped catalogs
   `src/lib/i18n/data/{en,pt}.json` (exists) resolve the 36 `agent.terminal.*` keys through `useTranslate` (exists)
3. approval: `<DecafTerminalApproval payload reason disabled onDecide onCancel ... />` (door 2) renders the card markup
   from `terminalApprovalTheme`, composes `DecafButton`, `DecafIcon`, `DecafDropdown`, `DecafDropdownItem` and
   `DecafInputField` (exists), computes decisions locally, emits `onDecide` and `node.emit("decideEvent", decision)`, and
   emits `onCancel` plus `node.emit("cancelEvent")` from Escape
4. question: `<DecafTerminalQuestion questions disabled onAnswered onCancel ... />` (door 3) renders one `fieldset` per
   question from `terminalQuestionTheme`, composes `DecafBadge`, `DecafButton`, `DecafCheckbox`, `DecafIcon`,
   `DecafInputField` and `DecafPasswordField` (exists), owns selection/custom/invalid state and emits `onAnswered` plus
   `node.emit("answeredEvent", result)` only when every question is answered
5. surface: `<DecafTerminalSurface interactions activeId title disabled onSelect onAnswer onCancel ... />` (door 4) filters
   pending interactions, resolves the active row, renders the rail with `DecafButton` and the empty rail with
   `DecafEmptyState` (exists), delegates the detail region to the approval and question components, and forwards
   `selectEvent`/`answerEvent`/`cancelEvent` through callbacks and `node.emit`
6. emulator (door 5): `<DecafTerminalEmulator ... />` exposes `write()`/`reset()` through the React 19 `ref` handle,
   loads `@xterm/xterm` and `@xterm/addon-fit`
   through `terminal-xterm-loader.ts` (door 5), opens xterm on the `[data-terminal-emulator-screen]` node, buffers
   calls, fits and emits `onResize` plus `node.emit("resizeEvent", size)`, emits `onData` plus
   `node.emit("dataEvent", payload)` with the typed heuristic, and uses `TerminalTheme`, `observeTerminalCursor` and
   `observeImeCommits` (door 5)
7. out: the terminal adapter stylesheet `src/terminal/terminal.css` (door 5) is bundled to `lib/terminal/styles.css` by
   `scripts/bundle-styles.mjs` (exists) and exported as `./terminal/styles.css`; `src/tailwind.lib.css` (exists) gains
   `@source "./terminal/**/*.{ts,tsx}";` and `src/assets/core.css` (exists) is regenerated; `package.json` (exists)
   declares the dual `./terminal` export, `./terminal/styles.css` and the optional xterm peers; the declaration guard
   (exists), styles-bundle spec (exists) and Storybook external config (exists) get the terminal lines; no catalog,
   `src/lib/**` code or `demo/**` file changes

```mermaid
flowchart TD
    A["host imports ./terminal (door 6)"] --> B["public-api.ts (door 6)"]
    B --> C["DecafTerminalApproval (door 2)"]
    B --> D["DecafTerminalQuestion (door 3)"]
    B --> E["DecafTerminalSurface (door 4)"]
    B --> F["DecafTerminalEmulator (door 5)"]
    B --> G["registerTerminalComponents (door 6)"]
    C --> H["terminalApprovalTheme (door 1)"]
    D --> I["terminalQuestionTheme (door 1)"]
    E --> J["terminalSurfaceTheme (door 1)"]
    F --> K["terminalEmulatorTheme + helpers (door 5)"]
    C --> L["DecafButton + DecafIcon + DecafDropdown + DecafDropdownItem + DecafInputField (exists)"]
    D --> M["DecafBadge + DecafButton + DecafCheckbox + DecafIcon + DecafInputField + DecafPasswordField (exists)"]
    E --> N["DecafTerminalApproval + DecafTerminalQuestion (doors 2,3) + DecafButton + DecafEmptyState (exists)"]
    C --> O["useTranslate + useRgxBase + mergeTheme (exists)"]
    D --> O
    E --> O
    F --> P["terminal-xterm-loader.ts -> @xterm/xterm + @xterm/addon-fit (door 5, optional peers)"]
    G --> Q["RgxRenderingEngine.registerComponent (exists)"]
    B --> R["src/terminal/types.ts (door 1)"]
    A --> S["terminal.css -> lib/terminal/styles.css + package.json export + tailwind source (door 6)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "terminal" does not exist in for-react; now a new `./terminal` entry ports the four for-angular terminal components (approval card, question form, interaction surface, xterm emulator) with the reference types, themes, helpers, stories, READMEs and specs |
| engine | no engine module changes; `RgxRenderingEngine.registerComponent` and `RgxComponentRegistry` (exists) register `ngx-decaf-terminal-approval`, `ngx-decaf-terminal-question`, `ngx-decaf-terminal-surface` and `ngx-decaf-terminal-emulator` as `display` from `registerTerminalComponents()` |
| hooks | `useRgxBase`, `useTranslate` and `useId` (exists) are reused unchanged; components use React state/effects/refs and the emulator uses `useImperativeHandle` through the React 19 `ref` prop |
| components | new `src/terminal/` entry with `types.ts`, `public-api.ts`, `index.ts`, `register-terminal.ts`, `README.md`, `terminal.css`, `xterm.d.ts`, and four component folders under `src/terminal/components/` (approval, question, surface, emulator with three helpers and the xterm loader) |
| stored data | nothing persisted; no storage key, model or migration; the 36 `agent.terminal.*` catalog keys already exist in both shipped catalogs and are not edited |
| readers | `package.json` (`./terminal` and `./terminal/styles.css` exports, optional xterm peers + devDependencies), `package-lock.json` (offline lock refresh), `src/tailwind.lib.css` (`@source`), `src/assets/core.css` (regenerated), `scripts/bundle-styles.mjs` (terminal adapter stylesheet), `tests/unit/styling/styles-bundle.spec.ts` (`terminal` entry), `tests/integration/for-react-declaration-resolution.spec.ts` (terminal declaration/import/symbol), `.storybook/main.ts` (xterm peers external), new terminal specs and docs |

Data: none - the terminal components keep no stored state; interactions are host-supplied snapshots, answers/decisions are
emitted to the host, and the emulator keeps only live xterm state in component memory.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> answered : question Submit emits answerEvent
    pending --> approved : approval Confirm emits {approved:true}
    pending --> rejected : approval Confirm emits {approved:false}
    pending --> cancelled : Escape emits cancelEvent
    answered --> [*]
    approved --> [*]
    rejected --> [*]
    cancelled --> [*]
```

## Surface

None - no HTTP route; the exported TypeScript surface of the `./terminal` subpath (four components, registration, four
themes and types) is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Shared types and four theme modules | `src/terminal/types.ts` copies the reference `TerminalInteractionKind = 'question' \| 'approval'`, `TerminalInteractionStatus = 'pending' \| 'answered' \| 'approved' \| 'rejected' \| 'cancelled'`, `TerminalQuestionOption`, `TerminalQuestionItem`, `TerminalQuestionPayload`, `TerminalQuestionAnswer`, `TerminalQuestionResult`, `TerminalApprovalArguments`, `TerminalApprovalPayload`, `TerminalApprovalChoice`, `TerminalApprovalTone = 'default' \| 'primary' \| 'warning' \| 'danger'`, `TerminalApprovalDecision`, `TerminalInteractionSnapshot`, `TerminalQuestionAnswerSubmission`, `TerminalApprovalAnswerSubmission`, `TerminalAnswerSubmission`, `TerminalCancelRequest`, `TerminalEmulatorDataEvent`, `TerminalEmulatorResizeEvent` and `TerminalEmulatorSnapshot` with the reference member shapes; `src/terminal/components/terminal-approval/theme.ts` exports `TerminalApprovalRow`, `ITerminalApprovalTheme` and `terminalApprovalTheme` (23 string slots plus the four-entry `tone` map), `terminal-question/theme.ts` exports `ITerminalQuestionTheme` and `terminalQuestionTheme` (22 slots), `terminal-surface/theme.ts` exports `ITerminalSurfaceTheme` and `terminalSurfaceTheme` (16 slots), `terminal-emulator/theme.ts` exports `ITerminalEmulatorTheme`, `terminalEmulatorTheme` (3 slots), `ITerminalEmulatorInputState`, `TerminalEmulatorCall`, `TYPED_INPUT_WINDOW_MS = 250`, `INPUT_GESTURES` (7 events), `FOCUS_REPORTS` (`\x1b[I`, `\x1b[O`), `TERMINAL_FONT_STACK`, `DEFAULT_FONT_SIZE = 13`, `TERMINAL_LABEL_KEY = 'agent.terminal.emulator.label'` and `TERMINAL_LABEL_FALLBACK = 'Terminal'`; all four `theme.ts` files contain only `import type` lines and their constants are byte-equal to for-angular `f359ab49`; the catalogs already carry the 36 `agent.terminal.*` keys in `en` and `pt` identical to the reference `src/lib/i18n/data`, and the row edits no catalog | Inline theme strings or types inside components, renaming slots or unions, or editing the catalogs: POLICY Sources of truth and C2/C11 require byte-equal theme constants and type-only modules; the catalogs are already complete (verified against `f359ab49`), so a catalog edit would be an unneeded shared change (Fork A/Fork C) |
| 2. Approval component folder, props, decisions and markup | `src/terminal/components/terminal-approval/{DecafTerminalApproval.tsx,theme.ts,README.md,DecafTerminalApproval.stories.tsx}`: `DecafTerminalApprovalProps` accepts `theme?: ThemeOverride<ITerminalApprovalTheme>`, `node?: IRgxNode`, `payload?: TerminalApprovalPayload \| null` (`null`), `reason?: string \| null` (`null`), `disabled?: boolean` (`false`), `className?: string` (`''`), `uid?: string` (stable sanitized `useId` fallback), `locale?: string` (`''`), `refreshing?: boolean` (`false`), `enableDarkMode?: boolean` (`true`), `onDecide?: (decision: TerminalApprovalDecision) => void`, `onCancel?: () => void`; React 19 function component (no `forwardRef`, StrictMode/SSR safe); root `section[data-terminal-approval][role="group"]` with translated `agent.terminal.approval.title` name and the dark palette class, title, `role="status"` pending line with `DecafIcon name="info-circle" size="small" aria-hidden="true"`, block `[data-terminal-approval-block]` with `$ ` command `[data-terminal-approval-command]` or translated unknown-tool fallback, gated description and reason rows, `pre[data-terminal-approval-arguments][tabindex="0"]` with two-space JSON, `role="radiogroup"` numbered rows Allow, Always (hidden by `disableAlways`, renumbering later rows), Choices (only with `choices`, `choicesLabel` override, trigger button with icon/label/chevron and tone, `DecafDropdown` panel with `DecafDropdownItem` rows with checked state and check icon), Deny and the flat free-text row `[data-terminal-approval-input]` with `DecafInputField`, footer hint and one solid Confirm `DecafButton`; all classes come from `mergeTheme(terminalApprovalTheme, theme)` and preserve the reference hook classes; stories Default, OperationChoices, WithoutAlways, NoArguments, Disabled, LongContent, DarkMode; README documents props, decisions, keyboard, disabled guard, theme slots, accessibility, catalog keys and gotchas | Keeping the Angular template/output syntax, a second Cancel/Reject/Allow-once button, random uid, or inline class strings: C1/C2/C4/C6/C8/C9/C11, E4/E8 and the reference README/spec fix the members, markup hooks and single action; `useId` avoids `Math.random` during render (Fork B) |
| 3. Question component folder, props, selection and markup | `src/terminal/components/terminal-question/{DecafTerminalQuestion.tsx,theme.ts,README.md,DecafTerminalQuestion.stories.tsx}`: `DecafTerminalQuestionProps` accepts `theme?`, `node?`, `questions?: TerminalQuestionItem[]` (`[]`), `disabled?`, `className?`, `uid?`, `locale?`, `refreshing?`, `enableDarkMode?`, `onAnswered?: (result: TerminalQuestionResult) => void`, `onCancel?: () => void`; React 19 function component; `form[data-terminal-question][novalidate]` with translated `agent.terminal.question.form` name and Escape cancel; one `fieldset[data-terminal-question-group]` per question with `sr-only` legend, outlined `DecafBadge` header, prompt, options panel (`role="group"` with arrow focus movement) holding `[data-terminal-question-options]` scroll list and the own-answer row outside it; single options are unstyled `DecafButton` rows with `aria-pressed`; multi options are rows with `DecafCheckbox` (theme `optionText` override, indented description); the free-text row uses `DecafInputField` or `DecafPasswordField` (`secret`, `autocomplete="new-password"`) with `data-terminal-question-input` on the wrapper; footer hint, `role="alert"` error `[data-terminal-question-error]`, Dismiss and Submit buttons (Submit disabled when no questions); ids and names derive from the instance `uid` (`${uid}-q<index>-<suffix>`, `${uid}-q<index>`), no static per-index id; invalid submit sets `invalid`, emits nothing and clears on the next interaction; valid submit prevents default, trims custom text and emits answers in order; changing `questions` resets selections, customs and `invalid`; disabled blocks every action; stories Default, MultiSelect, LongContent, FreeText, Secret, Disabled, DarkMode; README documents props, contracts, DOM hooks, gotchas and theme override | Static ids or radio names, dropping the own-answer row, auto-submitting a single-select click, or keeping the old truncated option row: the reference README/spec and C8/C11 require the per-instance ids, the full wrapped description and explicit Submit; the reference question layout created at `dc4f7661`/`38f2762e` is the source (Fork B) |
| 4. Surface component folder, props, pending/active logic and delegation | `src/terminal/components/terminal-surface/{DecafTerminalSurface.tsx,theme.ts,README.md,DecafTerminalSurface.stories.tsx}`: `DecafTerminalSurfaceProps` accepts `theme?`, `node?`, `interactions?: TerminalInteractionSnapshot[]` (`[]`), `activeId?: string \| null` (`null`), `title?: string` (`''`), `disabled?`, `className?`, `uid?`, `locale?`, `refreshing?`, `enableDarkMode?`, `onSelect?: (id: string) => void`, `onAnswer?: (submission: TerminalAnswerSubmission) => void`, `onCancel?: (request: TerminalCancelRequest) => void`; React 19 function component; `section[data-terminal-surface]` with translated `title \|\| agent.terminal.surface.title` name, header `h2`, `role="status" aria-live="polite"` pending count (`pendingOne`/`pendingMany`), body grid, `nav` rail with translated `listLabel`, `DecafEmptyState` when empty (`showIcon={false}`, translated `empty`/`emptyHint`) or `ul[role="list"]` with `DecafButton` rows (`className` chooses `itemActive` or `item`, `aria-pressed`, `data-terminal-surface-item`), detail `[data-terminal-surface-detail][role="region"]` delegating to `DecafTerminalQuestion` (questions from payload) or `DecafTerminalApproval` (payload and `reason`), or the select prompt text; `pending` filters `status === 'pending'` and normalizes a non-array `interactions` payload to `[]`; `active` is `activeId` when still pending else the first pending row else `null`; labels use approval `toolName` or question header/question else the id; answers and cancels wrap the active id; disabled blocks answer/decision/cancel; stories Default, Question, MultiAndSecret, Approval, QueueSelection, Empty, DarkMode; README documents props, contracts, DOM hooks, DECAF-895 guard and gotchas | Re-implementing the question/approval markup inside the surface, changing `interactions` into an error on non-array, or making rail selection answer the interaction: the reference README and surface spec define the decorator, the DECAF-895 guard and the presentation-only contract (Fork B) |
| 5. Emulator component folder, helpers, lazy xterm boundary, handle and stylesheet | `src/terminal/components/terminal-emulator/{DecafTerminalEmulator.tsx,theme.ts,README.md,DecafTerminalEmulator.stories.tsx,terminal-cursor.ts,terminal-ime.ts,terminal-theme.ts,terminal-xterm-loader.ts}`: `DecafTerminalEmulatorProps` accepts `theme?: ThemeOverride<ITerminalEmulatorTheme>` (the reference class-map only is adapted per C2), `node?`, `writable?: boolean` (`true`), `scrollback?: number` (`1000`, negative clamps to 0), `maxCols?: number`, `maxRows?: number`, `ariaLabel?: string` (`''`), `fontFamily?: string` (`''`), `fontSize?: number`, `className?`, `uid?`, `locale?`, `refreshing?`, `enableDarkMode?`, `onData?: (event: TerminalEmulatorDataEvent) => void`, `onResize?: (event: TerminalEmulatorResizeEvent) => void`, and `ref?: React.Ref<DecafTerminalEmulatorHandle>` exposing live `unavailable` plus `write(data: string)` and `reset(snapshot?: TerminalEmulatorSnapshot)`; `terminal-xterm-loader.ts` is the only module with the literal dynamic imports of `@xterm/xterm` and `@xterm/addon-fit`; `src/terminal/xterm.d.ts` declares only the minimal module shape (`Terminal`, `ITheme`, `IDisposable`, `FitAddon`) used by the lazy loader and helpers; root `div[data-terminal-emulator]` with merged `root`, caller classes and dark palette class, `div[data-terminal-emulator-screen]` with `screen`, and `p[role="status"][data-terminal-emulator-unavailable]` with translated `agent.terminal.emulator.unavailable` when the import fails; lazy load memoized and retried after failure, open options (`minimumContrastRatio: 4.5`, `cursorBlink: true`, computed font size/family, normalized scrollback), Tab/Shift+Tab released, `disableStdin` and focus gated by `writable`, font/scrollback/accessible-name inputs applied reactively, `write`/`reset` buffered before load and no-ops after destroy, resize observer fit with `maxCols`/`maxRows` clamps and deduplicated `resizeEvent`, typed heuristic (`performance.now() - gestureAt < 250` and not a focus report), dark palette refresh and palette/cursor/IME helpers ported from the reference; `src/terminal/terminal.css` starts with `@import "@xterm/xterm/css/xterm.css";` and carries the cursor/heights/font/viewport rules scoped by `[data-terminal-emulator]`/`[data-terminal-emulator-screen]`; `package.json` adds `@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0` to `peerDependencies`, `peerDependenciesMeta` (`optional: true`) and `devDependencies`; stories Default, ReadOnly, CustomLimits, StreamedOutput, DarkMode | Statically importing xterm, adding a substitute terminal renderer or another vendor, skipping the handle, omitting the unavailable fallback, class-scoping the cursor CSS to a non-existent Angular tag, or excluding the emulator: the reference emulator README/spec and POLICY P1-P3/C2/C9 require the lazy optional peer boundary, React 19 handle, translated unavailable state and an adapter stylesheet; `xterm.js` is framework-neutral, so the exclusion clause does not apply (Fork A/Fork E) |
| 6. Entry surface, registration, packaging, shared wiring and docs | `src/terminal/public-api.ts` exports exactly nine runtime names (`DecafTerminalApproval`, `DecafTerminalQuestion`, `DecafTerminalSurface`, `DecafTerminalEmulator`, `registerTerminalComponents`, `terminalApprovalTheme`, `terminalQuestionTheme`, `terminalSurfaceTheme`, `terminalEmulatorTheme`) plus the documented types (`TerminalInteractionKind`, `TerminalInteractionStatus`, `TerminalQuestionOption`, `TerminalQuestionItem`, `TerminalQuestionPayload`, `TerminalQuestionAnswer`, `TerminalQuestionResult`, `TerminalApprovalArguments`, `TerminalApprovalPayload`, `TerminalApprovalChoice`, `TerminalApprovalTone`, `TerminalApprovalDecision`, `TerminalInteractionSnapshot`, `TerminalQuestionAnswerSubmission`, `TerminalApprovalAnswerSubmission`, `TerminalAnswerSubmission`, `TerminalCancelRequest`, `TerminalEmulatorDataEvent`, `TerminalEmulatorResizeEvent`, `TerminalEmulatorSnapshot`, `TerminalApprovalRow`, `ITerminalApprovalTheme`, `ITerminalQuestionTheme`, `ITerminalSurfaceTheme`, `ITerminalEmulatorTheme`, `DecafTerminalApprovalProps`, `DecafTerminalQuestionProps`, `DecafTerminalSurfaceProps`, `DecafTerminalEmulatorProps`, `DecafTerminalEmulatorHandle`); `src/terminal/register-terminal.ts` exports idempotent `registerTerminalComponents()` registering the four tags as `display` from `RgxRenderingEngine.registerComponent` with no import side effect; `src/terminal/index.ts` carries the namespace JSDoc and re-exports `public-api.ts`; `src/terminal/README.md` and the four component READMEs document props, contracts, DOM hooks, theme overrides, optional xterm peers, no Angular/Ionic runtime and gotchas; `package.json` adds the dual ESM+CJS `./terminal` export and `./terminal/styles.css`; `src/tailwind.lib.css` adds `@source "./terminal/**/*.{ts,tsx}";` and `src/assets/core.css` is regenerated with `npm run build:lib-css`; `scripts/bundle-styles.mjs` bundles `src/terminal` to `lib/terminal/styles.css` and `tests/unit/styling/styles-bundle.spec.ts` adds `"terminal"` to `ENTRIES`; `tests/integration/for-react-declaration-resolution.spec.ts` adds the terminal declaration/import/symbol; `.storybook/main.ts` marks `@xterm/xterm` and `@xterm/addon-fit` external for the Storybook build; new specs `tests/unit/terminal-entry.spec.tsx` (8), `tests/unit/terminal-theme-parity.spec.ts` (5), `tests/unit/components/terminal-approval.spec.tsx` (14), `tests/unit/components/terminal-question.spec.tsx` (15), `tests/unit/components/terminal-surface.spec.tsx` (12), `tests/unit/components/terminal-emulator.spec.tsx` (15), `tests/unit/terminal-emulator-helpers.spec.ts` (4), `tests/integration/terminal-packaging.spec.ts` (6) and `tests/unit/terminal/xterm.stub.ts`; all shared edits land in the final shared commit on top of the branch tip preserving concurrent rows' lines; no `demo/**`, `src/lib/**` code, catalog or dependency install change | Exporting extra helper/alias names, registering at import time or in `register-defaults.ts`, shipping a `./terminal/styles.css` without the adapter CSS, omitting Tailwind/core CSS or the declaration guard, or adding a demo page: E2/E3/W2/W3/W6 and C4/C11 require explicit registration, a usable dual export, compiled utilities and shared preservation; R33 owns the demo and page features are deferred (Fork D/Fork E) |

- Nothing else in this change is hard to reverse

## Criteria

### S1: Shared types, themes and catalog verification (P1)

**Acceptance Criteria**

1. The `src/terminal/types.ts` module SHALL export `TerminalInteractionKind`, `TerminalInteractionStatus`,
   `TerminalQuestionOption`, `TerminalQuestionItem`, `TerminalQuestionPayload`, `TerminalQuestionAnswer`,
   `TerminalQuestionResult`, `TerminalApprovalArguments`, `TerminalApprovalPayload`, `TerminalApprovalChoice`,
   `TerminalApprovalTone`, `TerminalApprovalDecision`, `TerminalInteractionSnapshot`,
   `TerminalQuestionAnswerSubmission`, `TerminalApprovalAnswerSubmission`, `TerminalAnswerSubmission`,
   `TerminalCancelRequest`, `TerminalEmulatorDataEvent`, `TerminalEmulatorResizeEvent` and `TerminalEmulatorSnapshot`
   with the reference member shapes at `f359ab49`.
2. The four component `theme.ts` modules SHALL export their reference interfaces and constants byte-equal to for-angular
   `f359ab49`: `terminalApprovalTheme` with its 23 slots and four-entry `tone` map, `terminalQuestionTheme` with 22 slots,
   `terminalSurfaceTheme` with 16 slots, and `terminalEmulatorTheme` with the three slots plus
   `TYPED_INPUT_WINDOW_MS = 250`, the seven `INPUT_GESTURES`, `FOCUS_REPORTS` (`\x1b[I`, `\x1b[O`),
   `TERMINAL_FONT_STACK`, `DEFAULT_FONT_SIZE = 13`, `TERMINAL_LABEL_KEY` and `TERMINAL_LABEL_FALLBACK`; each module SHALL
   contain only `import type` lines.
3. The shipped catalogs `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` SHALL contain the same 36
   `agent.terminal.*` keys as the reference `src/lib/i18n/data` at `f359ab49`; the row SHALL NOT edit either catalog.
4. The four theme constants SHALL carry a matching `dark:` utility for every colour utility they set.

### S2: Approval and question components (P1)

**Acceptance Criteria**

5. The `src/terminal/components/terminal-approval/` folder SHALL contain `DecafTerminalApproval.tsx`, `theme.ts`,
   `README.md` and `DecafTerminalApproval.stories.tsx`; `DecafTerminalApproval` SHALL be a React 19 function component
   with no `forwardRef`, safe under `StrictMode` and server rendering, accepting `theme`, `node`, `payload`, `reason`,
   `disabled`, `className`, `uid`, `locale`, `refreshing`, `enableDarkMode`, `onDecide` and `onCancel` with the reference
   defaults, using `mergeTheme`, a sanitized `useId` uid fallback, the dark palette class from `useRgxBase`, and emitting
   `onDecide`/`onCancel` plus `node.emit("decideEvent", decision)`/`node.emit("cancelEvent")`.
6. WHEN the approval card renders THEN it SHALL render the root group with the translated title name, the translated
   status line with info icon, the monospace block with `$ ` command `[data-terminal-approval-command]` or the translated
   unknown-tool fallback, gated description/reason rows, the two-space JSON arguments `pre[data-terminal-approval-arguments][tabindex="0"]`,
   the numbered radiogroup rows Allow, Always (hidden and renumbering rows when `disableAlways`), Choices (only with
   `choices`, honoring `choicesLabel`, with dropdown trigger and items carrying icon/tone/checked check icon), Deny and
   the free-text row `[data-terminal-approval-input]`, and the footer hint with the single Confirm button; every class
   SHALL come from the merged `terminalApprovalTheme` and the reference hook classes SHALL remain.
7. WHEN the user interacts with the approval card THEN Allow SHALL confirm `{approved:true}`, Always
   `{approved:true,always:true}`, Choices `{approved:true,choice}`, Deny `{approved:false}` and a blank free-text row
   `{approved:false}` or a non-blank one `{approved:false,instead}` trimmed; Enter on a row or the free-text input SHALL
   confirm, Space SHALL only select, arrow keys SHALL move focus between rows, row click SHALL focus the input and Escape
   SHALL emit cancel once; `disabled` SHALL block every selection, choice, input, Confirm and Escape; a payload change
   SHALL reset the choice to Deny, clear the free text and pick `defaultChoice` or the first choice; the host `reason`
   SHALL win over the payload reason.
8. The `src/terminal/components/terminal-question/` folder SHALL contain `DecafTerminalQuestion.tsx`, `theme.ts`,
   `README.md` and `DecafTerminalQuestion.stories.tsx`; `DecafTerminalQuestion` SHALL be a React 19 function component
   accepting `theme`, `node`, `questions`, `disabled`, `className`, `uid`, `locale`, `refreshing`, `enableDarkMode`,
   `onAnswered` and `onCancel` with the reference defaults, and emitting `onAnswered`/`onCancel` plus
   `node.emit("answeredEvent", result)`/`node.emit("cancelEvent")`.
9. WHEN the question form renders THEN it SHALL render a `novalidate` form with the translated `agent.terminal.question.form`
   name, one `fieldset[data-terminal-question-group]` per question with `sr-only` legend, optional `DecafBadge` header,
   prompt, an options panel holding `[data-terminal-question-options]` and an own-answer row outside it, unstyled
   `DecafButton` single-select rows with `aria-pressed`, multi-select rows with `DecafCheckbox` and indented description,
   `DecafInputField` or `DecafPasswordField` (`secret`, `autocomplete="new-password"`) answer input, footer hint, Dismiss
   and Submit buttons (Submit disabled with no questions), and `role="alert"` `[data-terminal-question-error]` when
   invalid; every generated id and name SHALL derive from the instance `uid` and labels SHALL resolve.
10. WHEN the user interacts with the question form THEN single-select click SHALL replace the selection and never submit,
    multi-select SHALL toggle the label once from either checkbox or row, custom text SHALL be stored per question and
    trimmed only on submit, an unanswered question SHALL set `invalid`, show the alert and prevent emission, a valid submit
    SHALL prevent default and emit one ordered `{answers}` result, Enter in an answer input SHALL submit, arrow keys SHALL
    move focus, Dismiss and Escape SHALL emit cancel, changing `questions` SHALL reset selections/customs/invalid, and
    `disabled` SHALL block toggles, custom input, submit and cancel.

### S3: Surface and emulator components (P1)

**Acceptance Criteria**

11. The `src/terminal/components/terminal-surface/` folder SHALL contain `DecafTerminalSurface.tsx`, `theme.ts`,
    `README.md` and `DecafTerminalSurface.stories.tsx`; `DecafTerminalSurface` SHALL be a React 19 function component
    accepting `theme`, `node`, `interactions`, `activeId`, `title`, `disabled`, `className`, `uid`, `locale`, `refreshing`,
    `enableDarkMode`, `onSelect`, `onAnswer` and `onCancel` with the reference defaults and emitting `onSelect`/`onAnswer`/
    `onCancel` plus `node.emit("selectEvent", id)`/`node.emit("answerEvent", submission)`/`node.emit("cancelEvent", request)`.
12. WHEN the surface renders THEN it SHALL mount with undefined or non-array `interactions` as empty without throwing,
    filter settled rows from `pending`, resolve `active` from `activeId` when still pending else the first pending row
    else `null`, label rows by approval `toolName` or first question header/question else the id, render the rail with
    `aria-pressed` items and the empty `DecafEmptyState` when none are pending, render the detail region with the
    delegated `DecafTerminalQuestion` or `DecafTerminalApproval` or the select prompt, emit the selected id on rail click,
    wrap the active question answers and approval decisions as `answerEvent`, wrap cancels as `{id}`, and block answer,
    decision and cancel while `disabled`.
13. The `src/terminal/components/terminal-emulator/` folder SHALL contain `DecafTerminalEmulator.tsx`, `theme.ts`,
    `README.md`, `DecafTerminalEmulator.stories.tsx`, `terminal-cursor.ts`, `terminal-ime.ts`, `terminal-theme.ts` and
    `terminal-xterm-loader.ts`; `DecafTerminalEmulator` SHALL be a React 19 function component accepting `theme`, `node`,
    `writable`, `scrollback`, `maxCols`, `maxRows`, `ariaLabel`, `fontFamily`, `fontSize`, `className`, `uid`, `locale`,
    `refreshing`, `enableDarkMode`, `onData` and `onResize` with the reference defaults, exposing live `unavailable` plus
    `write(data)` and `reset(snapshot?)` through the React 19 `ref` prop `DecafTerminalEmulatorHandle`, and emitting
    `onData`/`onResize` plus `node.emit("dataEvent", payload)`/`node.emit("resizeEvent", size)`; `terminal-xterm-loader.ts`
    SHALL be the only module with literal dynamic imports of the two optional xterm peers, `src/terminal/xterm.d.ts` SHALL
    provide the minimal build-time module shape, and `package.json` SHALL declare both packages optional peers and
    devDependencies.
14. WHEN the emulator mounts or receives input changes THEN it SHALL load xterm lazily once with the reference options
    (`minimumContrastRatio: 4.5`, `cursorBlink: true`, computed font family/size, clamped scrollback), open on the
    `[data-terminal-emulator-screen]` node, release Tab/Shift+Tab to the browser, gate stdin and focus by `writable`, apply
    font/scrollback/accessible-name inputs and re-resolve the translated label on locale change, buffer `write`/`reset`
    calls before load in order, reset/resize/write a snapshot on `reset`, dispose and ignore late calls on unmount, and set
    the translated `agent.terminal.emulator.unavailable` status without throwing when the import fails.
15. WHEN the emulator emits or resizes THEN it SHALL emit `dataEvent` with `typed` true only for data within 250 ms after a
    user gesture and not a focus report, fit the grid with `FitAddon.proposeDimensions()` clamped by `maxCols`/`maxRows`,
    ignore grids below 2 columns or 1 row, emit `resizeEvent` only when the grid changes, fit in read-only mode too, and
    the `TerminalTheme`, `observeTerminalCursor` and `observeImeCommits` helpers SHALL apply base/OSC palette overrides,
    WCAG-aware cursor custom properties and non-duplicated IME commits.
16. The `src/terminal/terminal.css` stylesheet SHALL start with `@import "@xterm/xterm/css/xterm.css";` and carry the
    cursor, height, font-inheritance and viewport rules scoped by `[data-terminal-emulator]` and
    `[data-terminal-emulator-screen]`; the four component story sets SHALL match the reference story sets (approval 7,
    question 7, surface 7, emulator 5).

### S4: Entry surface, packaging, shared wiring and gates (P1)

17. The `src/terminal/public-api.ts` module SHALL export exactly the nine runtime names `DecafTerminalApproval`,
    `DecafTerminalQuestion`, `DecafTerminalSurface`, `DecafTerminalEmulator`, `registerTerminalComponents`,
    `terminalApprovalTheme`, `terminalQuestionTheme`, `terminalSurfaceTheme` and `terminalEmulatorTheme` plus the
    documented types; `src/terminal/register-terminal.ts` SHALL export idempotent `registerTerminalComponents()` registering
    the four `ngx-decaf-terminal-*` tags as `display` with no import side effect; `src/terminal/index.ts` SHALL carry the
    namespace JSDoc and re-export `public-api.ts`; `src/terminal/README.md` and the four component READMEs SHALL document
    the entry contracts.
18. The `src/terminal/` tree SHALL contain no `@angular` or `@ionic/angular` import and no non-lazy `@xterm` runtime
    import; the row SHALL add no `demo/**` file and SHALL leave the catalogs and `src/lib/**` code unchanged.
19. The `package.json` manifest SHALL declare `exports["./terminal"]` as a dual ESM+CJS export with `import.types`,
    `import.default`, `require.types`, `require.default` and `default`, `exports["./terminal/styles.css"]` pointing at
    `./lib/terminal/styles.css`, and the optional xterm peer/dev entries; `src/tailwind.lib.css` SHALL declare
    `@source "./terminal/**/*.{ts,tsx}";` and `src/assets/core.css` SHALL be regenerated with `npm run build:lib-css`;
    `scripts/bundle-styles.mjs` SHALL bundle `src/terminal` to `lib/terminal/styles.css` and
    `tests/unit/styling/styles-bundle.spec.ts` SHALL include `"terminal"`; `.storybook/main.ts` SHALL externalize the two
    xterm peers for the Storybook build; `tests/integration/for-react-declaration-resolution.spec.ts` SHALL include the
    terminal declaration, import and symbol.
20. The new specs SHALL carry the fixed test names and counts in `checks.md`: entry 8, parity 5, approval 14,
    question 15, surface 12, emulator 15, emulator helpers 4 and packaging 6.
21. The row SHALL exit 0 on `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
    `npm run build:prod && npm run test:lib`, `npm run test:circular`,
    `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook`, keep
    the five POLICY S2 specs green, record the Storybook visual check in light and dark at 375 px and 1280 px in
    `REPORT.md` with no committed screenshots, preserve the concurrent uncommitted work and add no demo page.

## Out of scope

| Excluded | Why |
| --- | --- |
| Builders and the graph editor (`src/builders`, R18; `src/diagrams`, AD-010/R17) | Task instruction excludes builders and graph; R32 touches only `src/terminal/**`, its specs and the listed shared lines |
| Page features, a terminal demo page, routes, shell and demo rebuild | Task defers page features; R15 owns routes/shell and R33 owns the demo; R32 adds no `demo/**` file |
| Scanner `./scanner` (R31), camera `./camera` (R30), agent entry removal (R17) or `src/lib/**` code changes | Other rows own those entries; R32 modifies only the terminal entry, its specs and shared lines |
| A terminal xterm substitute or an Angular-exclusive library port | `@xterm/xterm`/`@xterm/addon-fit` are framework-neutral optional peers; no Angular-exclusive third-party library exists in the reference, so nothing is excluded or substituted |
| Installing `@xterm/xterm` or `@xterm/addon-fit` | Dependency installs are forbidden to the row; the optional peer manifest, lazy loader, local xterm shape, stubbed specs and Storybook externalization keep gates green, and the owner installs the peers for real xterm rendering |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md`, `roadmap.md`, root `README.md` or `workdocs/5-HowToUse.md` | Task allows only this row's spec folder; the reference path/class set is unchanged from the inventory (`evidence/reference-delta.md`); root docs are R33's |
| Editing `src/lib/i18n/data/en.json` or `pt.json` | All 36 `agent.terminal.*` keys already exist in both catalogs and match the reference `src/lib/i18n/data` at `f359ab49`; a catalog edit is unnecessary |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Roadmap dependency on R16 | Plan and build R32 concurrently with R16 and the other component rows | R32 owns only `src/terminal/**`, its specs and clean shared lines; it consumes shipped R01/R02/R05/R06-R11 pieces (`useRgxBase`, `useTranslate`, `mergeTheme`, `ReactEngineKeys`, `RgxRenderingEngine`, the React kit) and never imports an R16-removed symbol; the owner authorizes independent component rows concurrently (`evidence/PLAN.md`) | n - flagged for review |
| Angular-exclusive dependency determination | No exclusion and no substitution; all four components are in scope | None of the reference terminal files imports an Angular-exclusive third-party library without a framework-neutral core; the only third-party packages are the framework-neutral xterm.js optional peers; no Ionic element exists in terminal (POLICY I3 has no terminal row; no Ionic mapping applies) | n - flagged for review |
| xterm peers absent at base | Declare `@xterm/xterm` `^6.0.0` and `@xterm/addon-fit` `^0.11.0` as optional peerDependencies + `peerDependenciesMeta` optional + devDependencies in `package.json` and refresh `package-lock.json` offline; add `src/terminal/xterm.d.ts` minimal module shape, one lazy loader, stubbed loader in specs and Storybook externalization; the owner installs the peers for live xterm rendering | Both packages are absent from the for-react manifest, lock and `node_modules` at base; they are framework-neutral and required by consumers of `/terminal` per the reference README; installing is forbidden to the row, so this keeps `tsc`, Jest, build and Storybook green and documents the owner install step (`evidence/PLAN.md`) | n - flagged for review |
| Component folder and helper layout | `src/terminal/components/<component>/` for the four component folders with `terminal-{cursor,ime,theme}.ts` and `terminal-xterm-loader.ts` inside `terminal-emulator/`; entry-level `types.ts`, `public-api.ts`, `index.ts`, `register-terminal.ts`, `README.md`, `terminal.css`, `xterm.d.ts` at `src/terminal/` | The repository `decaf-react-component` skill prefers one folder per component under `src/<entry>/components/<name>/`; the reference emulator helpers are co-located and the inventory expects those three helper paths; the entry root holds the shared types/barrel/CSS | y - `decaf-react-component`/C1 |
| Event and handle mapping | Angular outputs become `onDecide`/`onCancel` (approval), `onAnswered`/`onCancel` (question), `onSelect`/`onAnswer`/`onCancel` (surface), `onData`/`onResize` (emulator) plus `node.emit` with the original event names; the emulator `write`/`reset` become the React 19 `ref` handle `DecafTerminalEmulatorHandle` with live `unavailable`; `uid` uses a sanitized `useId` fallback | E8, E4, C6, C9 and the reference member surfaces require callback props, node events and an imperative handle without `forwardRef` or `Math.random` (`evidence/PROPOSALS.md` Fork B) | n - flagged for review |
| Emulator `theme` override | `DecafTerminalEmulator` accepts an optional `theme?: ThemeOverride<ITerminalEmulatorTheme>` and renders from `mergeTheme(terminalEmulatorTheme, theme)` | POLICY C2 requires every component to take a partial theme override, while the reference README says the Angular component has no public `theme` input; the React adaptation exposes the override for consistency with the other three terminal components | n - flagged for review |
| Catalog keys | Add no catalog keys; prove the 36 existing `agent.terminal.*` keys in both catalogs match the reference `src/lib/i18n/data` at `f359ab49` | R02 copied the whole `src/lib/i18n/data` catalogs and both already contain the terminal namespace; editing them would be an unnecessary shared change (`evidence/reference-delta.md`) | y - verified against the catalogs |
| Registration kind | `registerTerminalComponents()` registers the four `ngx-decaf-terminal-*` tags as kind `display` through explicit `RgxRenderingEngine.registerComponent`, idempotently, with no import side effect | POLICY E2/E3; terminal is a plugin surface like barcode/calendar/kanban; `src/lib/components/register-defaults.ts` is a W3 shared file outside R32 ownership | y - POLICY E2/E3 |
| Adapter stylesheet | `src/terminal/terminal.css` ships the xterm vendor import and cursor rules scoped by data attributes; `scripts/bundle-styles.mjs` bundles it to `lib/terminal/styles.css`; `package.json` exports `./terminal/styles.css`; `styles-bundle.spec.ts` lists `terminal` | Angular `ViewEncapsulation.None` scoped the vendor CSS by the host tag and `@use`d xterm.css; React xterm DOM is outside JSX and needs an entry stylesheet, following the gantt/math adapter stylesheet precedent; C4's Tailwind-only rule still governs component markup and no component `.css` file is added | n - flagged for review |
| Shared build, guard and Storybook lines | Edit `package.json`, `package-lock.json`, `src/tailwind.lib.css`, regenerated `src/assets/core.css`, `scripts/bundle-styles.mjs`, `tests/unit/styling/styles-bundle.spec.ts`, `tests/integration/for-react-declaration-resolution.spec.ts` and `.storybook/main.ts` only in the final shared commit, preserving concurrent rows' lines | W2/W3 allow shared edits in the last commit; those files already carry concurrent row edits; one writer per file | n - flagged for review |
| Inventory file | `inventory.md` stays unedited | Task allows only this row's spec folder; terminal reference files changed content but no path/class was added or removed and the inventory lists all terminal sources; the reference delta is recorded in `evidence/reference-delta.md` | n - flagged for review |
| Demo and page features | No `demo/**` file is added or edited; the terminal receives no demo page in R32 | Task defers page features; R33 owns the demo rebuild | y - task instruction |
| Baseline gate | The planner records scoped baseline gates (`check-program`, `test:circular`, scoped i18n Jest and scoped lint) and skips heavy global gates (`tsc`, full lint/test/build/storybook) while concurrent delegates write the shared tree | Task says not to run heavy global gates or edit shared files; the tree holds concurrent rows' uncommitted work with 555 changed/untracked entries (`evidence/baseline-gates.md`); the implementer runs every row gate | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules, the task authorization and the assumptions above.

## Differences from the source

- `DecafTerminalApproval`, `DecafTerminalQuestion`, `DecafTerminalSurface` and `DecafTerminalEmulator` replace the
  Angular `*Component` classes per AD-015; the component folders move from the reference flat
  `src/terminal/components/<component>/` to the repository `src/terminal/components/<component>/` convention (the emulator
  helpers and loader stay in the emulator folder as the inventory expects).
- Angular outputs (`decideEvent`, `cancelEvent`, `answeredEvent`, `selectEvent`, `answerEvent`, `dataEvent`,
  `resizeEvent`) become the E8 callbacks plus `node.emit` with the original event names; `handlers`/`events` registries
  become the `node` handle per E4; `uid` defaults to a sanitized `useId` value instead of
  `dcf-terminal-*-${generateRandomValue()}` because C9 forbids `Math.random` during render.
- The emulator's Angular template-ref methods `write`/`reset` and the `unavailable` signal become the React 19 `ref`
  handle `DecafTerminalEmulatorHandle`; the reference class-map `theme` property becomes the C2 optional `theme` override
  prop (`terminalEmulatorTheme` merged through `mergeTheme`).
- Translations use `useTranslate` with the existing `agent.terminal.*` keys (the reference `AgentTranslateFallbackPipe`
  English fallbacks are the shipped catalog values); the dark palette class comes from `useRgxBase`/
  `ReactEngineKeys.DARK_PALETTE_CLASS` on the root instead of `NgxMediaService.toggleClass` on the host.
- The Angular kit controls map to the React kit controls: `ngx-decaf-button` -> `DecafButton`, `ngx-decaf-icon` ->
  `DecafIcon`, `ngx-decaf-dropdown`/`ngx-decaf-dropdown-item` -> `DecafDropdown`/`DecafDropdownItem`, `ngx-decaf-input` ->
  `DecafInputField`, `ngx-decaf-password-field` -> `DecafPasswordField`, `ngx-decaf-checkbox` -> `DecafCheckbox`,
  `ngx-decaf-badge` -> `DecafBadge`, `ngx-decaf-empty-state` -> `DecafEmptyState`; host-supplied option labels pass
  `translatable={false}` so user data is never treated as a key; the multi-select row ignores the checkbox's own click
  propagation so one gesture toggles once.
- Registration is the explicit `registerTerminalComponents()` export (E2) instead of the Angular `@Dynamic()` side effect
  on each component; the entry exports nine runtime names (four components, four themes, the register helper) plus the
  documented types; the emulator helper modules stay internal.
- The reference emulator SCSS (`@use "@xterm/xterm/css/xterm.css"` with `ViewEncapsulation.None` and a host-tag scope)
  becomes the entry adapter stylesheet `src/terminal/terminal.css` imported through `./terminal/styles.css`, with the same
  rules scoped by `[data-terminal-emulator]`/`[data-terminal-emulator-screen]`; the linter scripts and styles-bundle test
  list the new entry.
- The xterm optional peers are absent from the for-react manifest and `node_modules`; the row declares them as optional
  peerDependencies and devDependencies, adds the minimal `src/terminal/xterm.d.ts` build-time module shape and a single
  lazy loader, replaces the loader in specs with `tests/unit/terminal/xterm.stub.ts`, and externalizes the peers in
  `.storybook/main.ts` until the owner installs them; no substitute terminal renderer is introduced.
- The reference terminal entry has no entry-level `README.md`; for-react adds `src/terminal/README.md`. The shipped
  catalogs already contain the 36 `agent.terminal.*` keys (R02 copied `src/lib/i18n/data`), so R32 adds no catalog edit.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, S1-S2, P1-P3, I1-I7, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-002, AD-004, AD-008, AD-009, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R32 (`terminal`) deliverables, dependency and
  `src/terminal/` ownership
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R32 target `src/terminal/` and reference `src/terminal/`
- [inventory.md](../for-react-new-pattern-program/inventory.md) - terminal component and helper entries (`:254-268`, `:366-369`)
- for-angular `f359ab49` (read-only): `src/terminal/**` (`types.ts`, `index.ts`, `public-api.ts`,
  `components/terminal-approval/*`, `components/terminal-question/*`, `components/terminal-surface/*`,
  `components/terminal-emulator/{terminal-emulator.component.ts,terminal-emulator.component.html,terminal-emulator.component.scss,terminal-emulator.component.spec.ts,terminal-emulator.stories.ts,theme.ts,terminal-cursor.ts,terminal-ime.ts,terminal-theme.ts,testing/xterm.stub.ts,README.md}`),
  `src/lib/i18n/data/{en,pt}.json` `agent.terminal` (36 keys, byte-equal to for-react catalogs),
  `package.json` lines 142-143, 227-230, 362-363 (xterm optional peers and devDependencies),
  `workdocs/ai/skills/decaf-angular-{component,styling,testing,storybook}/SKILL.md`
- `workdocs/ai/specs/features/terminal/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, React 19 `ref` handle, accessibility, i18n, registration, README, story and spec rules). Every
skill that suits the row, collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for the four components, folders, themes, READMEs, stories and specs.
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props, handle, payload types, theme unions and xterm module shape.
- `context7-mcp` - current React 19 (`useId`, effects, `StrictMode`, SSR, `useImperativeHandle` with `ref` as a prop),
  xterm.js 6 (`Terminal`, `FitAddon`, OSC handlers, `attachCustomKeyEventHandler`, `onData`, `onRender`) and `Ion*`-free
  kit facts before writing them.
- for-angular `decaf-angular-component` - secondary entry layout, `theme.ts`, README, story and registration rules
  (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - xterm stub, descriptor save/restore and reference terminal spec cases (adapted to
  Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule, vendor story note and canonical story set (adapted to
  React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the components and helpers.
- for-angular `decaf-angular-renderer` - engine node handle and output/event contract (reference).
- `frontend-design` - craft and critique pass; the reference and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for roles, names, keyboard paths, focus return and contrast.
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `security-check` - confirm no HTML/URL sink is introduced by the terminal entry (POLICY S1/S2).
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 8
- Justification: four new React components (approval card, question form, surface composition and xterm emulator) with
  four type-only themes, three emulator helpers, an optional-peer lazy xterm boundary, an adapter stylesheet, 26 stories,
  four READMEs, nine runtime exports with explicit four-tag registration, dual ESM+CJS plus styles export, optional peer
  manifest/lock lines, Tailwind source with regenerated core CSS, bundle-styles and styles-bundle updates, declaration
  guard and Storybook externalization, plus eight new spec files (79 fixed tests); no demo migration, no catalog edit,
  no Angular-exclusive dependency and no data change.

## Regression test

required: the new `tests/unit/terminal-entry.spec.tsx` (8 cases), `tests/unit/terminal-theme-parity.spec.ts` (5 cases),
`tests/unit/components/terminal-approval.spec.tsx` (14 cases), `tests/unit/components/terminal-question.spec.tsx` (15
cases), `tests/unit/components/terminal-surface.spec.tsx` (12 cases),
`tests/unit/components/terminal-emulator.spec.tsx` (15 cases), `tests/unit/terminal-emulator-helpers.spec.ts` (4 cases)
and `tests/integration/terminal-packaging.spec.ts` (6 cases) guard the shared types, theme parity and dark classes, the
existing 36-key catalog parity, approval decisions/keyboard/disabled behavior, question selection/validation/ids, surface
pending/active/delegation guards, emulator lazy load/buffer/fit/typed/helpers behavior, the nine-name dual-format package
surface and root isolation; the updated `tests/integration/for-react-declaration-resolution.spec.ts` and
`tests/unit/styling/styles-bundle.spec.ts` guard the emitted terminal declarations and the adapter stylesheet;
`tests/unit/i18n/loader.spec.ts`, `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts` and the five POLICY S2
specs stay green; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package surface
and the stories. `checks.md` C15-C21 are the checks whose proofs include those guard specs and gates.
