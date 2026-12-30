# Reference delta - R29 storyboard

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `f76b53cf8df84b4fab73deafa1a051dd01be450e` (read from the shared repository metadata:
  `.git/modules/for-angular/refs/heads/DECAF-26_newForAngular`), inspected 2026-12-30.
- The roadmap records the reference pin `b618a724`. A git diff between the pin and HEAD could not be run from this
  isolated worktree (git commands outside the worktree are refused by the isolation guard); the current committed
  files under `src/storyboard/**`, `src/app/pages/storyboard`, `src/app/components/storyboard-demo`, the Angular
  specs/stories and `src/lib/i18n/data/{en,pt}.json` were inspected directly. No inventory change for R29 is observed:
  the source file list matches the inventory rows (`inventory.md:235-240,359-365`).
- The reference working tree is read-only for this run; no file under `../for-angular` was modified.

## Reference paths inspected at HEAD `f76b53c`

- `src/storyboard/public-api.ts` - `export * from './components/storyboard-tutorial/index'`; `README.md` documents the
  entry and exported surface; `ng-package.json` declares the secondary entry.
- `src/storyboard/components/storyboard-tutorial/index.ts` - re-exports `types`, `focus`, `message`, `completion`,
  `serialization`, `engine`, `service`, `component`, `theme`.
- `src/storyboard/components/storyboard-tutorial/theme.ts` - `IStoryboardTutorialTheme` with 19 hook slots
  (`root`, `active`, `overlay`, `overlayFade`, `overlayHighlight`, `overlaySpotlight`, `targetFocused`,
  `targetHighlighted`, `targetSpotlight`, `spotlightLayer`, `spotlightOutline`, `spotlightBadge`, `spotlightArrow`,
  `spotlightHint`, `calloutHead`, `calloutBadge`, `calloutHint`, `messageHost`, `bubble`),
  `storyboardTutorialTheme` as `as const satisfies`, the `TUTORIAL_*_CLASS` aliases and
  `storyboardTutorialLabelsKey = 'component.storyboard_tutorial'`.
- `src/storyboard/components/storyboard-tutorial/storyboard-tutorial.component.scss` - 281 lines of rebuilt Tailwind
  token styling (not upstream SCSS) using `color-mix` over `--color-gray-*`, `--dcf-color-primary`, `--text-*`,
  `--dcf-control-height`, style hooks for bubble children/buttons, spotlight/callout, blur panels and the one
  sanctioned `:root.dcf-palette-dark` dark selector.
- `src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts` - all domain types/constants plus
  `requireAction`, top-level `step.action`, hint label members, blur attributes and the seven `MAX_TUTORIAL_*`
  constants.
- `storyboard-tutorial.dom.ts` - `safeQuerySelectorAll`, `safeQuerySelector`, `safeClosest`,
  `containsUniversalSelector`, `isValidCssSelector` (fail-safe malformed selector handling and syntax probe).
- `storyboard-tutorial.completion.ts` - `resolveTutorialCompletion` (field merge, `step.completion.action` >
  `step.action` > `scenario.completion.action`, `requireAction` validation), `resolveTutorialAction`,
  `StoryboardTutorialActionDetector` (click/input/keys/drag capture-phase detection, safe selector matching,
  unsupported action `BadRequestError`).
- `storyboard-tutorial.engine.ts` - framework-agnostic engine with chaining/history/restore/timers, `currentScenario`,
  `actionAuthorizedStepId`, `requireAction` blocking of timeout/non-action `complete()`/`next()`, `minTime` floor and
  `complete('action')` authorization.
- `storyboard-tutorial.service.ts` - root-provided service over the engine with `state`/`status`/`active`/`isRunning`/
  `controls`/`runningScenario`, `bind`, `start`, `trigger`, `next`, `complete`, `previous`, `goTo`, `abort`, `end`,
  `clearPersisted`, best-effort plain sessionStorage snapshot `{ scenarioId, context, cursor, completed }` under
  `TUTORIAL_STORAGE_KEY`, `StoryboardTutorialTriggerOptions`, and `trigger` validation/abort/replace semantics.
- `storyboard-tutorial.serialization.ts` - `StoryboardTutorialSerializedScenario/Step`,
  `StoryboardTutorialFocusName = 'fade'|'highlight'|'spotlight'`, `StoryboardTutorialMessageName = 'bubble'|'callout'`,
  seven `MAX_TUTORIAL_*` limits, `validateStoryboardTutorial`, `serializeStoryboardTutorial`,
  `deserializeStoryboardTutorial`; rejects invalid JSON/shape/strategies/selectors/numbers/limits with
  `BadRequestError`, never evaluates code or injects HTML.
- `storyboard-tutorial.focus.ts` - `TutorialBlurExclusion` (fixed pointer-transparent blur panels around the union of
  targets/anchor/resolved step target, rAF-coalesced scroll/resize repaint, cleanup), `FadeFocusStrategy`,
  `HighlightFocusStrategy`, `SpotlightFocusStrategy` (fixed layer with outline/badge/arrow/hint per visible target,
  one-based number, hint from `data.hint` or `tutorialActionHint(resolveTutorialAction(step), labels)`, arrow flip near
  top, idempotent clear) and `tutorialActionHint`.
- `storyboard-tutorial.message.ts` - `BubbleMessageStrategy` (accessible dialog, focus trap including bubble focus
  when no enabled button, Escape abort, title/content/progress/controls, close only with completion, Next/Finish/close
  disabled under `requireAction`, placement, eleven `DEFAULT_LABELS`), `GuideCalloutMessageStrategy` (numbered action
  header before the title) and theme class aliases.
- `storyboard-tutorial.component.ts` / `.html` - `DcfStoryboardTutorialComponent` selector
  `ngx-decaf-storyboard-tutorial`: `scenario` model, `autoStart` (false), `persist` (true), `focusStrategy`,
  `messageStrategy`, outputs `startedEvent`/`steppedEvent`/`finishedEvent`, common `className`/`uid`/`locale`/
  `refreshing`; host portal to `document.body` while running and placement restore; label/hint resolution from the
  `component.storyboard_tutorial.*` catalog via `NgxTranslateService`; `useEffect`-like render on state + after-view
  init; safe selector helpers; whitelist target marking + evenodd clip-path holes on scroll/resize; keydown blocking;
  focus restore only when connected; fail-safe teardown/rethrow; imperative `start`, `next`, `complete`, `previous`,
  `abort`, `end`; dark palette switch through `NgxMediaService`; `handlers`/`events` model registries for the Angular
  renderer.
- `storyboard-tutorial.stories.ts` - 20 exported story names: `Placements`, `TimeoutCompletion`, `ClickAction`,
  `InputAction`, `KeysAction`, `DragAction`, `MinTimeFloor`, `CombinedCompletion`, `RequireAction`, `AutoStart`,
  `ManualStart`, `PersistEnabled`, `PersistDisabled`, `CustomFocusStrategy`, `CustomMessageStrategy`, `CustomLabels`,
  `OutputsLifecycle`, `ComplexWalkthrough`, `AbortFlow`, `DarkMode`.
- Component/service READMEs and entry README - document the consumer API, behavior contracts (portal, primary token,
  step chaining, interaction blocking, target-safe blur, fail-safe DOM, bubble accessibility, completion/requireAction,
  strategy precedence, step action/hints, persistence/trigger, labels) and gotchas.
- Specs: 8 files, 171 cases (`completion` 28, `component` 54, `dom` 3, `engine` 25, `focus` 28, `message` 11,
  `serialization` 15, `service` 7).
- `src/app/pages/storyboard` (empty/page) and `src/app/components/storyboard-demo` (`AppStoryboardDemoComponent`,
  app-specific live status panel) - deferred page features, not ported.
- `src/lib/i18n/data/{en,pt}.json` - `component.storyboard_tutorial.*` keys:
  `previous`, `next`, `finish`, `abort`, `close`, `progress`, `hint_click`, `hint_type`, `hint_drag`, `hint_press`,
  `hint_press_key`; values equal in for-react `src/lib/i18n/data/{en,pt}.json` (verified key by key), so no catalog
  edit.

## for-react current state

- `src/storyboard/` (base `d428392` branch `DECAF-895_newForReact`) contains `index.ts`, `public-api.ts`,
  `StoryboardTutorial.tsx`, `storyboard.store.ts`, `storyboard.engine.ts`, `storyboard.completion.ts`,
  `storyboard.focus.ts`, `storyboard.message.ts`, `storyboard.types.ts`, `storyboard.css` (130 lines) and `README.md`
  (2,805 total source lines).
- Old exports (30 runtime names, asserted by old isolation/packaging specs): `StoryboardTutorial`,
  `StoryboardTutorialComponent`, `StoryboardTutorialStore`, `createStoryboardTutorialStore`,
  `storyboardTutorialStore`, five `useStoryboardTutorial*` hooks, `StoryboardTutorialEngine`,
  `defaultStoryboardTutorialClock`, `StoryboardTutorialActionDetector`, `resolveTutorialCompletion`,
  `FadeFocusStrategy`, `HighlightFocusStrategy`, `BubbleMessageStrategy`, `DEFAULT_LABELS`, old class constants and
  `DEFAULT_TUTORIAL_*` constants.
- Package surface: `exports["./storyboard"]` dual ESM+CJS, `exports["./storyboard/styles.css"] ->
  ./lib/storyboard/styles.css`; `scripts/bundle-styles.mjs` bundles `src/storyboard/*.css`.
- Old specs: unit `storyboard-completion` 23, `storyboard-component` 30, `storyboard-engine` 29, `storyboard-store`
  20, `storyboard-subpath-isolation` 6; integration `storyboard-packaging` 6; Playwright `storyboard-a11y` 3,
  `storyboard-blocking` 2, `storyboard-completion` 4, `storyboard-labels-i18n` 3, `storyboard-placement` 1,
  `storyboard-tour` 4 (total 17).
- Old behavior gaps: no theme.ts/Tailwind utilities/theme override; labels/hints from scenario only, no catalog
  resolution or language following; unsafe `querySelector` calls; no `requireAction`; no top-level `step.action`; no
  serialization/validation/trigger; no `SpotlightFocusStrategy`/`GuideCalloutMessageStrategy`/`TutorialBlurExclusion`/
  `tutorialActionHint`; fade blur on overlay CSS; no `document.body` portal; no node emit bridge; no imperative ref
  handle; `clearPersisted` differs (always removes key); `StoryboardTutorialProps` has `instanceId`/`store` but no
  `theme`/`locale`/`refreshing`/`enableDarkMode`/`node`.
- Demo callers: `demo/pages/StoryboardPage.tsx` imports `StoryboardTutorial`, `storyboardTutorialStore`,
  `useStoryboardTutorial` and old types; `demo/main.tsx` imports `../src/storyboard/storyboard.css`; root `README.md`
  documents `StoryboardTutorial`, `StoryboardTutorialStore` and `@decaf-ts/for-react/storyboard/styles.css`.

## Differences and drift notes

- Reference `theme.ts` is hook-only with visual styling in SCSS; for-react requirement C4 requires Tailwind utilities
  and deleting the component CSS, so the target theme adds utilities while preserving every reference hook class
  string (flagged in `REPORT.md`).
- Reference service uses Angular DI (`providedIn: 'root'`); for-react target exposes the class + module singleton +
  factory + `useSyncExternalStore` hooks and optional `service` host prop without editing shared
  `src/lib/services/RgxContext.tsx` (flagged).
- Reference component implements Angular `handlers`/`events` models; for-react uses optional `node?: IRgxNode` and
  `node.emit` (POLICY E4/E8).
- Reference component uses `generateRandomValue()` for `uid`; for-react uses stable sanitized `useId` (POLICY C9).
- Reference service `clearPersisted()` delegates to `writeSnapshot(null)` which short-circuits when `persistEnabled`
  is false; the existing for-react store deliberately always removes the key; the target keeps that improvement
  (flagged).
- No new dependency or i18n catalog key is needed.
