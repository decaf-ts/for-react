# Storyboard

**Approved**: 2026-12-30 - user: "Plan R29 storyboard components with the current for-angular reference in a dedicated `workdocs/ai/specs/features/storyboard/` folder. Owner authorizes up to three concurrent component rows; graph/builders excluded; page features deferred. Other agents work uncommitted on the shared tree; preserve every unrelated file, do not run heavy global gates or edit shared files. Assess Angular-exclusive library dependencies; if a library is Angular-exclusive with no framework-neutral core, explicitly exclude the affected component and document why without substitutes. Define exact file ownership, slices, fixed test names and integration boundaries. No implementation, commit, push, install, worktree, subagents or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R29 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `f76b53cf8df84b4fab73deafa1a051dd01be450e`
(`DECAF-26_newForAngular`, read-only; current committed files inspected directly from this isolated worktree -
`evidence/reference-delta.md`).

## Problem

An application that imports `@decaf-ts/for-react/storyboard` gets an older port of the guided tutorial, not the current
for-angular contract. `StoryboardTutorial` and `StoryboardTutorialComponent` keep the old names and export a 30-key
surface; the host exposes `instanceId`/`store` props but no `theme`, `locale`, `refreshing`, `enableDarkMode`, `node`
output bridge or imperative ref handle; labels and hints are resolved only from the scenario/step objects instead of
the shipped `component.storyboard_tutorial.*` catalog keys and do not follow the active language; selector lookups
throw on malformed selectors instead of degrading safely; `requireAction` and the top-level `step.action` alias do not
exist; fade blur is painted on the blocking overlay instead of target/anchor-excluding panels; `SpotlightFocusStrategy`,
`TutorialBlurExclusion`, `GuideCalloutMessageStrategy`, `tutorialActionHint`, JSON-safe serialization/validation with
payload limits and the runtime `trigger()` service API are missing; the host does not move to `document.body` while
running and does not render a service-triggered run when the scenario prop is unset; styling lives in a 130-line
`storyboard.css` with no `theme.ts`, no Tailwind utilities, no `./storyboard` source scan and a shipped
`./storyboard/styles.css` subpath; and the entry has no `registerStoryboardComponents()` registration function.

The people who pay are every application embedding guided tutorials, the R33 close-out that would otherwise carry an
old-style entry with hand-written CSS and untranslated copy, and keyboard/assistive-technology users who depend on the
reference focus trap, labels, hints and fail-safe teardown.

When this ships, `@decaf-ts/for-react/storyboard` exports `DecafStoryboardTutorial` (selector
`ngx-decaf-storyboard-tutorial`), `StoryboardTutorialService`, the framework-neutral engine/completion/strategies/
serialization/theme surface and the React hooks under `src/storyboard/components/storyboard-tutorial/`, with the
reference behavioral rules (requireAction gate, top-level `step.action`, catalog labels and hints, blur exclusion,
spotlight/callout guides, JSON validation limits, service trigger, portal host, focus restore, safe DOM lookups), the
reference hook classes extended with Tailwind utilities in `theme.ts`, an explicit idempotent
`registerStoryboardComponents()` registration, the old files/names and `storyboard.css` removed, and the storyboard
utilities shipped through the compiled `styles.css`.

## Shape

This reuses the React 19 runtime, the R01 `IRgxNode.emit` and `RgxRenderingEngine.registerComponent`, the R02
`useRgxBase`/`useTranslate` hooks and shipped `component.storyboard_tutorial.*` catalogs (already equal to for-angular
key by key; no catalog edit), the R05 `mergeTheme`/`ThemeOverride`/`expectThemeOverrideRendered`, the
`ReactEngineKeys.DARK_PALETTE_CLASS` and the R06 component pattern. The reference has no runtime vendor: its
strategies are imperative DOM code and its state machine is framework-neutral TypeScript, so they port directly to
React host wiring, `useSyncExternalStore`, `useId` and `createPortal`. The rules that change an outcome (completion
merge and `requireAction`, action detection, step chaining/history/timers, serialization validation limits, blur
exclusion geometry, focus trap and event blocking) run under Jest/RTL without a browser; only real screen geometry,
portal placement and the Storybook visual pass need a browser.

1. input: the consumer binds a `StoryboardTutorialScenario` to `DecafStoryboardTutorial` (door 5) or calls
   `storyboardTutorialService.trigger(serialized, options)` (door 3); the host binds through
   `StoryboardTutorialService` (door 3)
2. core (door 2): `storyboard-tutorial.types.ts`, `theme.ts`, `storyboard-tutorial.dom.ts`,
   `storyboard-tutorial.completion.ts` and `storyboard-tutorial.engine.ts` resolve completion policies, action
   detection, safe selector lookups, step chaining/history/restore and `requireAction` gating
3. strategies (door 4): `TutorialBlurExclusion` and `FadeFocusStrategy` paint blur as fixed panels around the union
   of targets and anchor; `HighlightFocusStrategy` marks targets; `SpotlightFocusStrategy` draws the fixed layer with
   outline/badge/arrow/hint; `BubbleMessageStrategy` renders the accessible dialog with controls/hints and
   `GuideCalloutMessageStrategy` prepends the numbered action header; all read merged theme classes from context
4. runtime (door 3): `storyboard-tutorial.serialization.ts` validates/serializes/deserializes bounded JSON scenarios;
   `storyboard-tutorial.service.ts` wraps the engine as `StoryboardTutorialService` with persistence, `trigger()`,
   `runningScenario`, snapshot subscription and React hooks
5. host (door 5): `DecafStoryboardTutorial.tsx` binds the scenario, portals the host to `document.body` while running,
   applies overlay holes/whitelist blocking/keyboard blocking, resolves labels/hints through `useTranslate`, follows
   language and dark palette, traps focus and restores the opener, emits `onStarted`/`onStepped`/`onFinished` plus
   `node.emit('startedEvent'|'steppedEvent'|'finishedEvent')`, exposes the imperative ref handle and calls
   `registerStoryboardComponents()` (door 2) for `ngx-decaf-storyboard-tutorial` as `display`
6. out: `public-api.ts` (door 2) exports the reference runtime names plus the React service/hooks/registration and
   types; `theme.ts` hook classes carry Tailwind utilities (door 1); `src/tailwind.lib.css` sources
   `./storyboard/**/*.{ts,tsx}`, `src/assets/core.css` is regenerated and `./storyboard/styles.css` is removed;
   `demo/pages/StoryboardPage.tsx`, `demo/main.tsx`, the READMEs and tests (door 6) use the new names

```mermaid
flowchart TD
    A["DecafStoryboardTutorial (door 5)"] --> B["StoryboardTutorialService (door 3)"]
    A --> C["theme.ts + mergeTheme (door 1)"]
    A --> D["useTranslate + useRgxBase (exists, R02)"]
    A --> E["node.emit + createPortal + imperative ref (exists / E4 E8 C9)"]
    B --> F["StoryboardTutorialEngine + completion (door 2)"]
    B --> G["serialization validate trigger (door 3)"]
    F --> H["types + dom helpers (door 2)"]
    G --> H
    I["focus/message strategies + blur exclusion (door 4)"] --> C
    I --> H
    A --> I
    J["register-storyboard + public-api (door 2)"] --> A
    J --> B
    J --> I
    K["src/tailwind.lib.css + src/assets/core.css (door 1)"] --> C
    L["demo StoryboardPage + READMEs + tests (door 6)"] --> A
    L --> B
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "storyboard" was the old `StoryboardTutorial`/`StoryboardTutorialStore` port with English-only labels, unsafe selectors, overlay blur and a 30-key surface; now it is the folder-pattern `DecafStoryboardTutorial` + `StoryboardTutorialService` + framework-neutral engine/completion/strategies/serialization/theme contract with catalog labels/hints, requireAction, guide spotlight/callout, bounded serialization/trigger, portal host and explicit registration - readers: `demo/pages/StoryboardPage.tsx`, `src/storyboard/README.md`, root `README.md` storyboard section, the new component/unit/integration/Playwright specs |
| styling source | `src/storyboard/storyboard.css` is deleted; `theme.ts` carries reference hook classes plus Tailwind utilities ported from the reference SCSS; `src/tailwind.lib.css` adds `@source "./storyboard/**/*.{ts,tsx}";`, `src/assets/core.css` is regenerated, `package.json` drops `./storyboard/styles.css`, `scripts/bundle-styles.mjs` drops the storyboard block and `demo/main.tsx`/READMEs drop the CSS import - readers: `scripts/build-lib-css.mjs`, `tests/integration/storyboard-packaging.spec.ts` |
| components | new `src/storyboard/components/storyboard-tutorial/` folder (`DecafStoryboardTutorial.tsx`, `theme.ts`, `README.md`, `DecafStoryboardTutorial.stories.tsx`, `storyboard-tutorial.{types,dom,completion,engine,focus,message,serialization,service}.ts`), `src/storyboard/register-storyboard.ts`, rewritten `public-api.ts`/`index.ts`; old `StoryboardTutorial.tsx`, `storyboard.store.ts`, `storyboard.engine.ts`, `storyboard.completion.ts`, `storyboard.focus.ts`, `storyboard.message.ts`, `storyboard.types.ts` and `storyboard.css` deleted |
| engine | no `src/lib` engine change; R01 `RgxRenderingEngine.registerComponent`, `IRgxNode.emit`, R02 `useRgxBase`/`useTranslate`, R05 `mergeTheme` and R01 `ReactEngineKeys` are reused; `node` replaces Angular `handlers`/`events` (E4) |
| stored data | nothing persisted outside the existing `sessionStorage` snapshot key `dcf-storyboard-tutorial`; the shipped `component.storyboard_tutorial.*` keys in `en.json` and `pt.json` are reused unchanged |

Data: none - the tutorial runs over caller-supplied scenarios and DOM targets; the only storage is the existing
sessionStorage snapshot `{ scenarioId, context, cursor, completed }` under `dcf-storyboard-tutorial`; no migration.

```mermaid
stateDiagram-v2
    [*] --> Idle : service idle, host aria-hidden
    Idle --> Running : bind(autoStart) or start() or trigger(serialized)
    Running --> Running : next() or complete(reason) advances step / previous() restores / goTo(id) jumps
    Running --> Gated : requireAction resolved (timeout off, next/complete non-action ignored)
    Gated --> Running : complete('action') after minTime advances
    Running --> Completed : end() or last step consumed
    Running --> Aborted : abort(), Escape or Skip
    Completed --> Idle : host teardown restores placement and focus
    Aborted --> Idle : host teardown restores placement and focus
    Running --> Running : trigger() aborts and replaces active run
    Running --> Running : snapshot saved to sessionStorage; reload restores completed ids
```

## Surface

None - the entry is a React module with exported components, service, engine, strategies, serialization helpers,
themes, constants and one registration function; no HTTP route, command or network contract is added.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Styling: reference hook theme with Tailwind utilities, old CSS deleted, shipped utilities | `src/storyboard/components/storyboard-tutorial/theme.ts` exports `IStoryboardTutorialTheme` and `storyboardTutorialTheme` as `as const satisfies`; it keeps the 19 reference slots (`root`, `active`, `overlay`, `overlayFade`, `overlayHighlight`, `overlaySpotlight`, `targetFocused`, `targetHighlighted`, `targetSpotlight`, `spotlightLayer`, `spotlightOutline`, `spotlightBadge`, `spotlightArrow`, `spotlightHint`, `calloutHead`, `calloutBadge`, `calloutHint`, `messageHost`, `bubble`) and adds the reference SCSS hook slots `bubbleTitle`, `bubbleContent`, `bubbleFooter`, `bubbleProgress`, `bubbleActions`, `bubbleButton`, `bubbleClose`, `bubblePrimary`, `bubbleAbort`, `blurLayer`, `blurPanel`; every reference hook class string stays verbatim at the start of its slot and Tailwind utilities ported from `storyboard-tutorial.component.scss` carry the visual styling with `dark:` over `dcf-palette-dark`, palette tokens and type-only imports; it exports the reference aliases `TUTORIAL_ACTIVE_CLASS`, `TUTORIAL_FADE_CLASS`, `TUTORIAL_FADE_TARGET_CLASS`, `TUTORIAL_HIGHLIGHT_CLASS`, `TUTORIAL_HIGHLIGHT_TARGET_CLASS`, `TUTORIAL_BUBBLE_CLASS`, `TUTORIAL_SPOTLIGHT_*_CLASS`, `TUTORIAL_CALLOUT_*_CLASS` and `storyboardTutorialLabelsKey`; `src/storyboard/storyboard.css` is deleted; `src/tailwind.lib.css` adds `@source "./storyboard/**/*.{ts,tsx}";`; `src/assets/core.css` is regenerated; `package.json` removes `"./storyboard/styles.css"`; `scripts/bundle-styles.mjs` removes the storyboard block; `demo/main.tsx`, `README.md` and `src/storyboard/README.md` remove the CSS import | Keeping `storyboard.css` and `./storyboard/styles.css` with hook-only theme modules, or a new per-entry Tailwind build - C2/C4 require Tailwind utilities and deletion of the old CSS, and the root `styles.css` carries them once sourced (`evidence/PROPOSALS.md`, Fork B) |
| 2. Entry data shape, modules, public surface and registration | `src/storyboard/public-api.ts` exports exactly the 59 runtime names: constants `DEFAULT_TUTORIAL_FOCUS`, `DEFAULT_TUTORIAL_MESSAGE`, `TUTORIAL_WHITELIST_ATTRIBUTE`, `TUTORIAL_BLUR_LAYER_ATTRIBUTE`, `TUTORIAL_BLUR_PANEL_ATTRIBUTE`, `TUTORIAL_STORAGE_KEY`, `DEFAULT_TUTORIAL_DRAG_THRESHOLD`, `DEFAULT_TUTORIAL_INPUT_LENGTH`; theme `storyboardTutorialTheme`, `TUTORIAL_ACTIVE_CLASS`, `TUTORIAL_FADE_CLASS`, `TUTORIAL_FADE_TARGET_CLASS`, `TUTORIAL_HIGHLIGHT_CLASS`, `TUTORIAL_HIGHLIGHT_TARGET_CLASS`, `TUTORIAL_BUBBLE_CLASS`, `TUTORIAL_SPOTLIGHT_CLASS`, `TUTORIAL_SPOTLIGHT_TARGET_CLASS`, `TUTORIAL_SPOTLIGHT_LAYER_CLASS`, `TUTORIAL_SPOTLIGHT_OUTLINE_CLASS`, `TUTORIAL_SPOTLIGHT_BADGE_CLASS`, `TUTORIAL_SPOTLIGHT_HINT_CLASS`, `TUTORIAL_SPOTLIGHT_ARROW_CLASS`, `TUTORIAL_CALLOUT_HEAD_CLASS`, `TUTORIAL_CALLOUT_BADGE_CLASS`, `TUTORIAL_CALLOUT_HINT_CLASS`, `storyboardTutorialLabelsKey`; focus `FadeFocusStrategy`, `HighlightFocusStrategy`, `SpotlightFocusStrategy`, `TutorialBlurExclusion`, `tutorialActionHint`; message `BubbleMessageStrategy`, `DEFAULT_LABELS`, `GuideCalloutMessageStrategy`; completion `resolveTutorialCompletion`, `resolveTutorialAction`, `StoryboardTutorialActionDetector`; serialization `MAX_TUTORIAL_SELECTOR_LENGTH`, `MAX_TUTORIAL_WHITELIST_ENTRIES`, `MAX_TUTORIAL_JSON_DEPTH`, `MAX_TUTORIAL_JSON_NODES`, `MAX_TUTORIAL_PAYLOAD_CHARS`, `MAX_TUTORIAL_DURATION_MS`, `MAX_TUTORIAL_MOUSE_BUTTON`, `validateStoryboardTutorial`, `serializeStoryboardTutorial`, `deserializeStoryboardTutorial`; engine `StoryboardTutorialEngine`, `defaultStoryboardTutorialClock`; service `StoryboardTutorialService`, `storyboardTutorialService`, `createStoryboardTutorialService`, `useStoryboardTutorial`, `useStoryboardTutorialState`, `useStoryboardTutorialStatus`, `useStoryboardTutorialActive`, `useStoryboardTutorialRunning`; component `DecafStoryboardTutorial`; registration `registerStoryboardComponents`; plus the exported types (`IStoryboardTutorialTheme`, `StoryboardTutorialClock`, `StoryboardTutorialChangeListener`, `StoryboardTutorialSnapshot`, `StoryboardTutorialListener`, `PersistedStoryboardTutorialState`, `TutorialActionContext`, `StoryboardTutorialTriggerOptions`, `StoryboardTutorialFocusName`, `StoryboardTutorialMessageName`, `StoryboardTutorialSerializedScenario`, `StoryboardTutorialSerializedStep`, `DecafStoryboardTutorialProps`, `DecafStoryboardTutorialHandle`, all reference domain types); it does not export `StoryboardTutorial`, `StoryboardTutorialComponent`, `StoryboardTutorialProps`, `StoryboardTutorialStore`, `createStoryboardTutorialStore` or `storyboardTutorialStore`; `src/storyboard/index.ts` re-exports `public-api.js` with no side effect; `src/storyboard/register-storyboard.ts` exports `registerStoryboardComponents(): void` calling `RgxRenderingEngine.registerComponent('ngx-decaf-storyboard-tutorial', DecafStoryboardTutorial, { kind: 'display' })` idempotently | Keeping the old 30-key surface and `StoryboardTutorial*` names/aliases or leaving the store class - AD-015, W6 and the inventory rename `StoryboardTutorialStore` to `StoryboardTutorialService`; POLICY E2/E3 require the entry registration function (`evidence/PROPOSALS.md`, Fork A) |
| 3. Core contracts: types, DOM helpers, completion, engine and service/serialization | `storyboard-tutorial.types.ts` carries every reference type and constant plus `requireAction` on `TutorialCompletionConfig`, top-level `action?: TutorialActionDetection` on `StoryboardTutorialStep`, hint label members, `TUTORIAL_BLUR_LAYER_ATTRIBUTE = 'data-dcf-tutorial-blur-layer'`, `TUTORIAL_BLUR_PANEL_ATTRIBUTE = 'data-dcf-tutorial-blur-panel'`, `TUTORIAL_WHITELIST_ATTRIBUTE`, `TUTORIAL_STORAGE_KEY`, `DEFAULT_TUTORIAL_*`, and optional `theme?: IStoryboardTutorialTheme` on focus/message contexts; `storyboard-tutorial.dom.ts` exports `safeQuerySelectorAll`, `safeQuerySelector`, `safeClosest`, `containsUniversalSelector` and `isValidCssSelector`; `storyboard-tutorial.completion.ts` exports `resolveTutorialCompletion` (merges scenario/step, resolves `step.completion.action` > `step.action` > `scenario.completion.action`, throws `BadRequestError` when `requireAction` has no action and is not disabled), `resolveTutorialAction` and `StoryboardTutorialActionDetector` (click/input/keys/drag, safe selector matching, disarm, unsupported type error); `storyboard-tutorial.engine.ts` keeps the reference engine and adds `currentScenario`, `actionAuthorizedStepId`, `requireAction` blocking of timeout/non-action `complete()`/`next()`, `minTime` still enforced on the action completion, and reference `complete('action')` authorization; `storyboard-tutorial.serialization.ts` exports `validateStoryboardTutorial`, `serializeStoryboardTutorial`, `deserializeStoryboardTutorial`, the seven `MAX_TUTORIAL_*` limits and the serialized/focus/message name types, rejecting invalid JSON, missing/duplicate steps, unknown strategies, malformed ids/actions, non-JSON payloads, empty/invalid/universal/overlong selectors, excessive whitelists, deep/large payloads, overlong timings and out-of-range buttons with `BadRequestError`; `storyboard-tutorial.service.ts` exports `StoryboardTutorialService` (engine wrapper with `state`/`status`/`active`/`isRunning`/`controls`/`runningScenario`, `bind`, `start`, `trigger`, `next`, `complete`, `previous`, `goTo`, `abort`, `end`, `clearPersisted`, `subscribe`/`getSnapshot`/`getServerSnapshot`), `storyboardTutorialService` singleton, `createStoryboardTutorialService` and the five `useStoryboardTutorial*` hooks; `trigger()` validates/deserializes, aborts an active run, registers/starts with optional context/persist, and leaves an active run untouched on invalid payloads | Skipping serialization/trigger or keeping the old `StoryboardTutorialStore`/no safe helpers - the current contract defines runtime triggers, bounded validation and fail-safe selectors; the service rename is the inventory target (`evidence/PROPOSALS.md`, Fork D) |
| 4. Strategies: blur exclusion, focus, message and hints | `storyboard-tutorial.focus.ts` exports `TutorialBlurExclusion` (fixed, pointer-transparent blur panels covering the viewport complement of the union of targets, anchor and resolved step target; rAF-coalesced scroll/resize repaint, cleanup, safe selector lookup), `FadeFocusStrategy` (uses `TutorialBlurExclusion` and never paints blur on the overlay or target), `HighlightFocusStrategy`, `SpotlightFocusStrategy` (fixed hidden layer appended to root, outline/badge/arrow/hint per visible target, one-based number, hint from `step.data.hint` or `tutorialActionHint(resolveTutorialAction(step), labels)`, arrow flip near top, idempotent clear) and `tutorialActionHint` (click/input/drag/keys template, English defaults); `storyboard-tutorial.message.ts` exports `BubbleMessageStrategy` (accessible dialog, focus trap including bubble focus when no enabled button, Escape abort, previous/next/finish/abort controls, close only with completion, Next/Finish/close disabled while `requireAction`, progress template, positioning, hints fallback `DEFAULT_LABELS` with all eleven label keys, text-only content), `GuideCalloutMessageStrategy` (callout header with badge and hint before title), and the theme class aliases; strategies prefer `context.theme` slots when supplied and fall back to `storyboardTutorialTheme` constants | Keeping the overlay `backdrop-filter` fade and only two focus/two message strategies, or building a generic overlay library - the reference panel-based blur, guide spotlight/callout and catalog hints are the current contract (`evidence/PROPOSALS.md`, Fork C) |
| 5. `DecafStoryboardTutorial` host contract | `src/storyboard/components/storyboard-tutorial/{DecafStoryboardTutorial.tsx,README.md,DecafStoryboardTutorial.stories.tsx}`: `DecafStoryboardTutorial<C extends TutorialContext = TutorialContext>` is a React 19 function component with no `forwardRef`; `DecafStoryboardTutorialProps<C>` keeps reference props/defaults `scenario?` (optional for triggered runs), `autoStart = false`, `persist = true`, `focusStrategy?`, `messageStrategy?` and common props `className = ''`, `locale = ''`, `uid` (stable sanitized `useId` default, never `Math.random`), `refreshing = false`, `enableDarkMode = true`, `theme?: ThemeOverride<IStoryboardTutorialTheme>`, `node?: IRgxNode`, `service?: StoryboardTutorialService<C>` (default module singleton) and callbacks `onStarted?`, `onStepped?`, `onFinished?`; `DecafStoryboardTutorialHandle` exposes `start()`, `next()`, `previous()`, `abort()`, `end()` and `complete(reason?)` through React 19 `ref` + `useImperativeHandle`; the host merges theme via `mergeTheme`, applies `dcf-palette-dark` through `useRgxBase` while `enableDarkMode` is not false, reads labels/hints via `useTranslate` over `component.storyboard_tutorial.*` and follows language changes, renders the root/overlay/message-host slots with the merged hook+utility classes, uses `createPortal` to move the host to `ownerDocument.body` while running and restores its placement on stop/destroy (SSR/strict-mode safe), resolves whitelist/target/anchor with safe DOM helpers, marks whitelisted targets with `data-dcf-tutorial-whitelisted` and `pointer-events:auto`, cuts evenodd clip-path holes, realigns them on document scroll and resize, blocks keydown outside host/whitelisted targets, renders a service-triggered run using `service.runningScenario` when `scenario` is unset, resumes on a new host, restores the opener only if connected, tears down strategies/markup/clip-path/active class/placement on failure before rethrowing, emits `onStarted`/`onStepped`/`onFinished` plus `node.emit('startedEvent'|'steppedEvent'|'finishedEvent', payload)`, and lists the 20 reference story names in `DecafStoryboardTutorial.stories.tsx` (`Placements`, `TimeoutCompletion`, `ClickAction`, `InputAction`, `KeysAction`, `DragAction`, `MinTimeFloor`, `CombinedCompletion`, `RequireAction`, `AutoStart`, `ManualStart`, `PersistEnabled`, `PersistDisabled`, `CustomFocusStrategy`, `CustomMessageStrategy`, `CustomLabels`, `OutputsLifecycle`, `ComplexWalkthrough`, `AbortFlow`, `DarkMode`) | Keeping the old `StoryboardTutorial` host/store prop/no portal/no labels catalog/no theme override - C1/C2/C6-C11/E4/E8/E11 and the reference component/service README define the contract (`evidence/PROPOSALS.md`, Fork A/C/D) |
| 6. Caller migration, specs, READMEs and shared files | `demo/pages/StoryboardPage.tsx` imports/renders `DecafStoryboardTutorial` and uses `storyboardTutorialService`/hooks (minimal W2 name/import update only; the demo page rebuild belongs to R33); `demo/main.tsx` drops `../src/storyboard/storyboard.css`; `src/storyboard/README.md` and the root `README.md` storyboard section document `DecafStoryboardTutorial`, the service/hooks, theme/hooks+utilities, security/trust notes and drop the `@decaf-ts/for-react/storyboard/styles.css` import; `tests/unit/storyboard-dom.spec.ts`, `storyboard-completion.spec.ts`, `storyboard-engine.spec.ts`, `storyboard-focus.spec.ts`, `storyboard-message.spec.ts`, `storyboard-serialization.spec.ts`, `storyboard-service.spec.tsx`, `tests/unit/components/storyboard-tutorial.spec.tsx`, `storyboard-contract.spec.tsx` and `storyboard-theme-parity.spec.ts` are created/rewritten with the fixed names and counts in `checks.md`; `tests/unit/storyboard-component.spec.tsx` and `storyboard-store.spec.tsx` are deleted; `tests/unit/storyboard-subpath-isolation.spec.ts` and `tests/integration/storyboard-packaging.spec.ts` are updated to the 59-name surface and no `./storyboard/styles.css`; the 17 Playwright storyboard cases stay green against the new DOM hooks; in the final shared commit on top of the branch tip: `src/tailwind.lib.css`, regenerated `src/assets/core.css`, `package.json` (remove `./storyboard/styles.css`; no dependency change), `scripts/bundle-styles.mjs` (remove the storyboard block), `README.md` and `demo/main.tsx` | Leaving callers/tests/READMEs on removed names/classes/styles or rebuilding the demo page - W2 requires updating import/call when a symbol is removed, W5 keeps the branch green, and R33 owns the demo rebuild (`evidence/PROPOSALS.md`, Fork E) |

- Nothing else in this change is hard to reverse.

## Ownership

R29 contains **one component** (`DecafStoryboardTutorial`) and one service (`StoryboardTutorialService`), so it is one
component row (the up-to-three concurrent component-row budget is not split into extra rows). The row owns
`src/storyboard/**`, its unit/integration/Playwright specs, its README sections and the listed W2 caller lines. It
never edits `src/lib/**`, `src/diagrams/**`, other entries (`src/kanban/**`, `src/scrum/**`, `src/calendar/**`, ...),
`tests/unit/surface.spec.ts`, `src/lib/components/register-defaults.ts` or i18n catalogs. Shared W3 files are edited
only in the final shared commit on top of the branch tip.

| Slice | Exclusive file ownership | Delivers |
| --- | --- | --- |
| S1 - entry shape, theme, DOM, completion and engine | `src/storyboard/components/storyboard-tutorial/{storyboard-tutorial.types.ts,theme.ts,storyboard-tutorial.dom.ts,storyboard-tutorial.completion.ts,storyboard-tutorial.engine.ts}`, `src/storyboard/register-storyboard.ts`, `src/storyboard/public-api.ts`, `src/storyboard/index.ts`, `tests/unit/storyboard-{dom,completion,engine}.spec.ts`, `tests/unit/components/storyboard-contract.spec.tsx` (pattern/surface checks), `tests/unit/components/storyboard-theme-parity.spec.ts` | door 1, door 2, AC1-AC10, AC24; deletes stale old files in the final commit of the slice |
| S2 - serialization, service, focus and message strategies | `src/storyboard/components/storyboard-tutorial/{storyboard-tutorial.serialization.ts,storyboard-tutorial.service.ts,storyboard-tutorial.focus.ts,storyboard-tutorial.message.ts}`, `tests/unit/storyboard-{serialization,service,focus,message}.spec.ts(x)` | door 3, door 4, AC11-AC14 |
| S3 - host component, stories, README and component specs | `src/storyboard/components/storyboard-tutorial/{DecafStoryboardTutorial.tsx,README.md,DecafStoryboardTutorial.stories.tsx}`, `src/storyboard/README.md`, `tests/unit/components/storyboard-tutorial.spec.tsx`, the registration/story assertions in `storyboard-contract.spec.tsx` | door 5, AC15-AC19 |
| S4 - callers, replacement specs, shared files and row gates | `demo/pages/StoryboardPage.tsx` (W2 lines only), `demo/main.tsx` (CSS import line), `tests/unit/storyboard-subpath-isolation.spec.ts`, `tests/integration/storyboard-packaging.spec.ts`, `tests/playwright/storyboard-*`, deletion of `tests/unit/storyboard-{component,store}.spec.tsx`, final shared commit `src/tailwind.lib.css`, `src/assets/core.css`, `package.json`, `scripts/bundle-styles.mjs`, `README.md`, and `workdocs/ai/reports/` record | door 6, AC20-AC24; gates and visual check |

S1 fixes the data/theme contract first. S2 and S3 can run concurrently after S1 because their files are disjoint and
the S1 contract is frozen; S4 integrates and runs every row gate. No implementation in this planning run.

## Criteria

### S1: Entry shape, theme, DOM helpers, completion, engine, surface and registration (P1)

**Acceptance Criteria**

1. The `src/storyboard/` entry SHALL contain `index.ts`, `public-api.ts`, `register-storyboard.ts`, `README.md` and `components/storyboard-tutorial/` with `DecafStoryboardTutorial.tsx`, `theme.ts`, `README.md`, `DecafStoryboardTutorial.stories.tsx`, `storyboard-tutorial.types.ts`, `storyboard-tutorial.dom.ts`, `storyboard-tutorial.completion.ts`, `storyboard-tutorial.engine.ts`, `storyboard-tutorial.focus.ts`, `storyboard-tutorial.message.ts`, `storyboard-tutorial.serialization.ts` and `storyboard-tutorial.service.ts`; the old `StoryboardTutorial.tsx`, `storyboard.store.ts`, `storyboard.engine.ts`, `storyboard.completion.ts`, `storyboard.focus.ts`, `storyboard.message.ts`, `storyboard.types.ts` and `storyboard.css` SHALL be deleted.
2. The `storyboard-tutorial.types.ts` module SHALL export the reference domain types and constants plus `TutorialCompletionConfig.requireAction`, `StoryboardTutorialStep.action`, the hint label members `hintClick`/`hintType`/`hintDrag`/`hintPress`/`hintPressKey`, `TUTORIAL_BLUR_LAYER_ATTRIBUTE`, `TUTORIAL_BLUR_PANEL_ATTRIBUTE`, `StoryboardTutorialTriggerOptions`, `StoryboardTutorialSerializedStep`, `StoryboardTutorialSerializedScenario`, `StoryboardTutorialFocusName`, `StoryboardTutorialMessageName` and the seven serialization limit constants.
3. The `theme.ts` module SHALL export `IStoryboardTutorialTheme` and `storyboardTutorialTheme` as an `as const satisfies` object whose slots preserve every reference hook class string verbatim and append Tailwind utilities ported from the reference SCSS (including `dark:` over `dcf-palette-dark` and palette tokens), import only types, and export the reference constant aliases and `storyboardTutorialLabelsKey`.
4. IF `src/storyboard/storyboard.css` is deleted THEN `src/tailwind.lib.css` SHALL include `@source "./storyboard/**/*.{ts,tsx}";`, `src/assets/core.css` SHALL include the compiled storyboard utilities, `package.json` SHALL NOT declare `exports["./storyboard/styles.css"]`, `scripts/bundle-styles.mjs` SHALL NOT bundle a storyboard stylesheet, and `demo/main.tsx` and both READMEs SHALL NOT import it.
5. The `public-api.ts` module SHALL export exactly the 59 runtime names listed in door 2 plus the exported types, SHALL NOT export `StoryboardTutorial`, `StoryboardTutorialComponent`, `StoryboardTutorialProps`, `StoryboardTutorialStore`, `createStoryboardTutorialStore` or `storyboardTutorialStore`, and `index.ts` SHALL re-export `public-api.js` with no registration side effect.
6. WHEN `registerStoryboardComponents()` is called THEN `RgxRenderingEngine` SHALL resolve `ngx-decaf-storyboard-tutorial` to `DecafStoryboardTutorial` with kind `display`, repeated calls SHALL be no-ops, and importing the entry SHALL NOT register any tag.
7. The `storyboard-tutorial.dom.ts` module SHALL export `safeQuerySelectorAll`, `safeQuerySelector`, `safeClosest`, `containsUniversalSelector` and `isValidCssSelector`, and every helper SHALL return an empty list, `null` or `false` without throwing for empty or malformed selectors.
8. `storyboard-tutorial.completion.ts` SHALL export `resolveTutorialCompletion`, `resolveTutorialAction` and `StoryboardTutorialActionDetector`; `resolveTutorialCompletion` SHALL merge scenario and step policies field by field, resolve `step.completion.action` before `step.action` before `scenario.completion.action`, honour `completion: false`, and throw `BadRequestError` when `requireAction` is true without a resolved action unless completion is disabled; the detector SHALL complete only matching click/input/keys/drag interactions inside the resolved selector/whitelist/target, ignore malformed selectors, disarm all listeners, re-arm without duplicates and reject an unsupported action type.
9. `storyboard-tutorial.engine.ts` SHALL keep the reference chaining, mutation, non-advancing guard, history, `goTo`, `previous`, `abort`, `end`, restore, timeout and `minTime` behavior, SHALL expose `currentScenario`, SHALL block timeout, non-action `complete()` and `next()` while `requireAction` is pending, SHALL advance on `complete('action')` after `minTime`, SHALL keep previous/abort/end available on a required-action step and SHALL reject a `requireAction` policy without a resolved action.
10. The `storyboard-tutorial.service.ts` module SHALL export the `StoryboardTutorialService` class, the `storyboardTutorialService` module singleton, `createStoryboardTutorialService` and the five `useStoryboardTutorial*` hooks; the service SHALL expose `state`/`status`/`active`/`isRunning`/`controls`/`runningScenario`, `bind`, `start`, `trigger`, `next`, `complete`, `previous`, `goTo`, `abort`, `end`, `clearPersisted`, `subscribe`/`getSnapshot`/`getServerSnapshot`, persist only `{ scenarioId, context, cursor, completed }` under `TUTORIAL_STORAGE_KEY` best-effort, restore matching snapshots, and implement `trigger(serialized, options)` that validates/deserializes, aborts an active run, applies context/persist overrides and leaves an active run untouched on invalid payloads.

### S2: Serialization, strategies and runtime world (P1)

**Acceptance Criteria**

11. The `storyboard-tutorial.serialization.ts` module SHALL export `validateStoryboardTutorial`, `serializeStoryboardTutorial`, `deserializeStoryboardTutorial`, the seven `MAX_TUTORIAL_*` constants, `StoryboardTutorialSerializedScenario`, `StoryboardTutorialSerializedStep`, `StoryboardTutorialFocusName` and `StoryboardTutorialMessageName`; serialization SHALL resolve built-in strategies to names and drop functions, reject custom strategies and `RegExp` routes, and validation/deserialization SHALL enforce every reference limit and shape rule with `BadRequestError`, resolve `fade`/`highlight`/`spotlight` and `bubble`/`callout`, and never evaluate code or inject HTML.
12. The `storyboard-tutorial.focus.ts` module SHALL export `TutorialBlurExclusion`, `FadeFocusStrategy`, `HighlightFocusStrategy`, `SpotlightFocusStrategy` and `tutorialActionHint`; `TutorialBlurExclusion` SHALL paint fixed pointer-transparent blur panels around the union of targets, anchor and resolved step target, recompute on scroll/resize coalesced through one `requestAnimationFrame` cancelled on clear, remove its layer on clear, never cover excluded elements and ignore malformed target selectors; `FadeFocusStrategy` SHALL use `TutorialBlurExclusion` instead of blurring the overlay; `SpotlightFocusStrategy` SHALL append one hidden fixed layer with outline/badge/arrow/hint per visible target, number by one-based step position, use `step.data.hint` or `tutorialActionHint(resolveTutorialAction(step), labels)`, flip the arrow near the top edge, keep zero-size targets marked without callout and clear without leaking layers; `tutorialActionHint` SHALL map click/input/drag/keys with key templates and English defaults.
13. `storyboard-tutorial.message.ts` SHALL export `BubbleMessageStrategy`, `GuideCalloutMessageStrategy`, `DEFAULT_LABELS` and the theme aliases; `BubbleMessageStrategy` SHALL render the accessible dialog with title/content/progress/controls, trap Tab (including bubble focus when no enabled button, Shift+Tab from bubble itself), abort on Escape, show Finish on final or last step, render the close control only with completion, disable close/Next/Finish while `requireAction` is active, position by placement, use all eleven labels/hints with English fallbacks and text-only content; `GuideCalloutMessageStrategy` SHALL extend it and prepend the numbered callout header with badge and hint before the title; both strategies SHALL prefer `context.theme` slots and clear rendered markup before re-rendering.
14. WHEN the host renders a running step THEN `storyboard-tutorial.focus.ts` and `storyboard-tutorial.message.ts` strategies SHALL receive the merged theme/labels/completion in their contexts and SHALL render only text from scenario/step/catalog (no `innerHTML`/`dangerouslySetInnerHTML`).

### S3: `DecafStoryboardTutorial` host component, stories and docs (P1)

**Acceptance Criteria**

15. The `DecafStoryboardTutorial` component SHALL be a React 19 function component with no `forwardRef` implementing `DecafStoryboardTutorialProps<C>` with the reference props/defaults and common props listed in door 5, `theme?: ThemeOverride<IStoryboardTutorialTheme>` merged through `mergeTheme`, `node?: IRgxNode`, optional `service?: StoryboardTutorialService<C>` defaulting to the module singleton, an imperative ref handle (`start`, `next`, `previous`, `abort`, `end`, `complete`) and `onStarted`/`onStepped`/`onFinished`; it SHALL render under `StrictMode` and on the server without `window` or `document`.
16. WHEN `DecafStoryboardTutorial` renders THEN the root SHALL carry the merged `root` slot, caller `className`, `aria-hidden` when idle, `dcf-palette-dark` through `useRgxBase` while dark and `enableDarkMode` is not false, and the `overlay`/`messageHost` slots; WHILE a step runs the host SHALL be portaled into `ownerDocument.body` and its original placement SHALL restore when the run stops or the host unmounts; WHILE a step runs it SHALL use safe DOM helpers for whitelist/target/anchor lookup, mark whitelisted targets with `TUTORIAL_WHITELIST_ATTRIBUTE` and `pointer-events:auto`, cut evenodd clip-path holes, realign holes on document scroll and window resize, block keydown outside the host or whitelisted targets, and tear down strategies/markup/clip-path/active class/placement before rethrowing when rendering fails.
17. WHEN the bubble dialog renders THEN it SHALL focus the bubble, trap Tab and Shift+Tab within enabled buttons, abort on Escape, restore the previously focused element only when connected after finish, abort, or destroy; labels SHALL resolve from scenario/step overrides then `component.storyboard_tutorial.*` catalog keys through `useTranslate`, hints through `hint_click`/`hint_type`/`hint_drag`/`hint_press`/`hint_press_key`, and translated defaults SHALL follow language changes.
18. WHEN completion or navigation runs THEN the host SHALL complete from scenario/step action, respect `requireAction` gating, emit `onStarted`/`onStepped`/`onFinished` and `node.emit('startedEvent'`/`'steppedEvent'`/`'finishedEvent'`, resume the active run on a new host against the same service, restore persisted runs, render a service-triggered run with `service.runningScenario` defaults when the `scenario` prop is unset, ignore malformed snapshots while keeping auto-start, and tear down action detection on destroy.
19. The component folder SHALL ship `DecafStoryboardTutorial.stories.tsx` with the 20 named stories from door 5 covering every placement, completion trigger (including `RequireAction`), lifecycle, walkthrough, abort, custom strategy/label, persistence and closing dark-mode entry; `src/storyboard/README.md` and the component `README.md` SHALL document the entry/component/service contracts, security/trust notes, accessibility, theme hooks+utilities and no explicit `styles.css` import.

### S4: Callers, specs, shared files and row gates (P1)

**Acceptance Criteria**

20. The `demo/pages/StoryboardPage.tsx` page SHALL use `DecafStoryboardTutorial` and `storyboardTutorialService`/hooks with no logic rewrite, `demo/main.tsx` SHALL NOT import `../src/storyboard/storyboard.css`, and `src/storyboard/README.md`, the root `README.md` storyboard section, `demo/pages/StoryboardPage.tsx` and storyboard tests SHALL NOT reference `StoryboardTutorialStore`, `StoryboardTutorialComponent`, `StoryboardTutorial.tsx`, `storyboard.css` or `./storyboard/styles.css`.
21. The new/rewritten specs `tests/unit/storyboard-{dom,completion,engine,focus,message,serialization}.spec.ts`, `tests/unit/storyboard-service.spec.tsx`, `tests/unit/components/storyboard-{tutorial,contract}.spec.tsx` and `tests/unit/components/storyboard-theme-parity.spec.ts` SHALL cover the reference cases with the fixed test names and counts in `checks.md`, `tests/unit/storyboard-{component,store}.spec.tsx` SHALL be deleted, and the updated `tests/unit/storyboard-subpath-isolation.spec.ts` (6 cases) and `tests/integration/storyboard-packaging.spec.ts` (4 cases) SHALL prove the 59-name surface and removed styles export.
22. The Playwright storyboard specs (`storyboard-a11y.spec.ts` 3, `storyboard-blocking.spec.ts` 2, `storyboard-completion.spec.ts` 4, `storyboard-labels-i18n.spec.ts` 3, `storyboard-placement.spec.ts` 1, `storyboard-tour.spec.ts` 4, plus `storyboard-helpers.ts`) SHALL keep their 17 cases green against the new DOM hooks and class strings.
23. WHEN the row is delivered THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL each exit 0, the Storybook visual check of the storyboard stories in light and dark at 375 px and 1280 px SHALL be recorded in `REPORT.md` with no committed screenshots, and unrelated concurrent work SHALL be preserved.
24. The row SHALL exclude no component and SHALL make no dependency or i18n catalog edit: every reference import maps to React 19 or a shipped for-react equivalent, no third-party Angular-exclusive library exists in the storyboard reference, `package.json` dependencies SHALL stay unchanged and `src/lib/i18n/data/{en,pt}.json` SHALL stay byte-equal to the base.

## Out of scope

| Excluded | Why |
| --- | --- |
| Rebuilding the demo layout, routes or `StoryboardPage` UI | R33 owns the demo rebuild; R29 only migrates imports/component/service names and removes the CSS import (W2) |
| Porting `for-angular/src/app/pages/storyboard` or `src/app/components/storyboard-demo` | App-specific page/demo features; the owner defers page features |
| Builders (R18) and graph editor (AD-010, `src/diagrams/**`) | Excluded by the owner authorization; `src/diagrams/**` stays untouched (W8) |
| Adding storyboard to `src/lib/components/register-defaults.ts`, `tests/unit/surface.spec.ts` or `tests/unit/rendering.spec.tsx` | The entry exports its own `registerStoryboardComponents()` (E2); those are shared/W3 files outside R29 |
| Editing `src/lib/**`, other entries, or the program `roadmap.md`/`inventory.md`/`scopes.json` | R29 owns only `src/storyboard/**` and its specs/caller lines; the plan references the existing roadmap row |
| Adding/removing dependencies or editing i18n catalogs | The reference has no runtime vendor and all `component.storyboard_tutorial.*` keys already exist in both locales equal to for-angular |
| Editing `tests/unit/styling/styles-bundle.spec.ts` | Its fixture only creates directories; no assertion depends on storyboard and the bundle block is removed in the final shared commit |
| Starting a second/third component row for R29 | The entry has one component (`DecafStoryboardTutorial`) and one service; it stays one component row |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| R29 dependency on R16 | Plan and build R29 without waiting for R16; the implementer starts after S1 file freeze and uses the existing R01/R02/R05/R06/R12 pieces from the branch tip | R29 touches no R16-owned file (`src/lib/**` barrels/register-defaults/public-apis/surface specs); every reused hook/helper/registry exists on the branch (`evidence/PLAN.md`) | n - flagged for review |
| Angular-exclusive dependencies | No component excluded and no vendor added | Reference imports only Angular framework APIs, `@decaf-ts/db-decorators`, `@decaf-ts/for-angular` helpers, `@decaf-ts/ui-decorators` types and test/story tooling; all map to React 19/shipped for-react equivalents; no third-party Angular-only library exists (`evidence/PLAN.md`) | y - POLICY E4-E13/C9/C12 |
| Theme representation | Preserve the reference hook class strings verbatim and extend each slot with Tailwind utilities ported from the reference SCSS; `storyboardTutorialTheme` exports the extended map; `storyboard.css` deleted | C4 requires Tailwind utilities and deletion of the old CSS, while the reference SCSS holds the visual styling and its `theme.ts` holds only hook selectors; the hook strings stay stable for tests/DOM and parity checks them (`evidence/PROPOSALS.md`, Fork B) | n - flagged for review |
| Full theme override into strategies | Focus/message context carries optional `theme?: IStoryboardTutorialTheme` and strategies prefer its slots; component passes the merged theme | C2/C11 require theme override to cover every slot; the reference strategies use imported constants, so React adds the optional context field (`evidence/PROPOSALS.md`, Fork B/C) | n - flagged for review |
| Component and service names | `DecafStoryboardTutorial` and `StoryboardTutorialService` (+ `storyboardTutorialService`/`createStoryboardTutorialService`/hooks); remove `StoryboardTutorial`, `StoryboardTutorialComponent`, store names and `instanceId`/`store` props; add `registerStoryboardComponents()` and optional `service` prop | AD-015/W6/E2 and the inventory target class `StoryboardTutorialService`; `service` preserves isolation while avoiding shared `RgxServicesProvider` edits | n - flagged for review |
| Host portal and imperative API | Host portals to `document.body` while running and restores placement on stop/destroy; component exposes the reference imperative API through React 19 `ref` + `useImperativeHandle` (no `forwardRef`) | Reference README viewport contract and C9/component skill imperative API rule | n - flagged for review |
| Service persistence difference | Keep the existing React `clearPersisted()` behavior that always removes the storage key even when `persist:false`, and snapshot writes guarded by `persistEnabled` | Documented improvement over the Angular baseline; never leaks stale context; does not change the wire shape | n - flagged for review |
| Stories and specs layout | One component story file in the component folder (20 named stories) and specs under `tests/unit/components/` plus `tests/unit/` for framework-neutral modules; Jest/RTL, `vitest` reference only | AD-008/C1 and the kanban/scrum precedent; specs cannot live in `src` because Jest collects `tests/` | y - POLICY C1/AGENTS.md |
| W2 caller edits in R33-owned demo | Minimal import/name edits to `demo/pages/StoryboardPage.tsx` and the `storyboard.css` import line in `demo/main.tsx`; keep page behavior/data | W2 requires updating callers of removed symbols; R33 owns the demo rebuild | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, POLICY, the
task authorization and the assumptions above.

## Differences from the source

- `DecafStoryboardTutorial` replaces `DcfStoryboardTutorialComponent` (AD-015); Angular `model()`/`input()` signals
  become controlled React props, outputs become E8 `onStarted`/`onStepped`/`onFinished` callbacks plus
  `node.emit('startedEvent'|'steppedEvent'|'finishedEvent')`; optional `node?: IRgxNode` replaces the Angular
  `handlers`/`events` registries (E4).
- `StoryboardTutorialService` replaces the Angular root-provided `StoryboardTutorialService` DI with an importable
  class, module singleton, factory and `useSyncExternalStore` hooks (E13); the optional `service` prop replaces the old
  `store` prop; `trigger()`/`runningScenario`/persistence keep the reference contract. The old `StoryboardTutorialStore`
  names are not kept (W6).
- `uid` defaults to a stable sanitized React `useId` value instead of `generateRandomValue()` (C9); `instanceId` is
  not in the reference props and is removed; `locale`/`refreshing`/`enableDarkMode` are the common React props.
- The reference `handler`/`events` registries, `@angular/core` directives and `NgxTranslateService`/`NgxMediaService`
  become React hooks (`useTranslate`, `useRgxBase`, `ReactEngineKeys.DARK_PALETTE_CLASS`) and `useId` (E7/E12).
- `theme.ts` keeps the reference hook class strings but adds the Tailwind utilities ported from the reference
  `storyboard-tutorial.component.scss` (and slots for the SCSS-only bubble/button/blur hooks); the old
  `storyboard.css`, `./storyboard/styles.css` export and `scripts/bundle-styles.mjs` block are removed (door 1).
- Focus/message contexts gain optional `theme?: IStoryboardTutorialTheme` so the component's `mergeTheme` override
  reaches the strategy slots; the reference used imported hook constants.
- `DecafStoryboardTutorial` uses `createPortal` to move the host to `document.body` while running (SSR/StrictMode
  safe) and exposes `start`/`next`/`previous`/`abort`/`end`/`complete` through a React 19 `ref` handle, matching the
  reference host placement and imperative API without `forwardRef`.
- `clearPersisted()` keeps the existing React behavior (`always remove the storage key`) instead of the Angular
  `writeSnapshot(null)` short-circuit under `persist:false`.
- The reference ships one `storyboard-tutorial.stories.ts` with 20 stories; React ships one component story file with
  the same 20 story names in the component folder (AD-008/C1).
- `demo/pages/StoryboardPage.tsx`, `demo/main.tsx`, `src/storyboard/README.md` and the root `README.md` storyboard
  section receive minimal W2 edits only; their full rewrites belong to R33.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-004, AD-005, AD-008, AD-009, AD-012, AD-014, AD-015 and the owner approval of
  remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R29 (`storyboard`) deliverables, dependency R16 and
  R33 ownership
- [inventory.md](../for-react-new-pattern-program/inventory.md) - R29 component/service/file target names
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R29 target and reference paths (`src/storyboard/`)
- for-angular `f76b53cf8df84b4fab73deafa1a051dd01be450e` (read-only): `src/storyboard/**` (public-api, README,
  component folder, theme, SCSS, types, completion, dom, engine, focus, message, serialization, service, stories and
  8 specs), `src/lib/i18n/data/{en,pt}.json` `component.storyboard_tutorial.*`
- `workdocs/ai/specs/features/storyboard/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`,
  `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, controls composition, accessibility, i18n, registration, README, story and spec rules). Every
skill that suits the row, collected from the global catalog and for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafStoryboardTutorial`, theme, README, story and spec.
- `spec-lean` - plan, checks, proofs and slice discipline of this row.
- `typescript` - typed engine generics, serialized scenario types, discriminator guards and strategy contracts.
- `context7-mcp` - current React 19 (`useId`, `useImperativeHandle`, `createPortal`, `StrictMode`, SSR) facts before
  writing them.
- for-angular `decaf-angular-component` - secondary entry layout, theme, README and story rules (reference; Angular
  syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant, forced-colors and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the host/strategies/helpers.
- for-angular `decaf-angular-renderer` - engine node handler contract for `node.emit` outputs (reference).
- `frontend-design` - craft and critique pass; the reference analog and kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for dialog role, focus trap, Escape, focus return and live progress.
- `playwright-cli` and `playwright-tests` - Playwright selector maintenance and the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's method; not used by the implementer.
