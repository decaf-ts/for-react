# `DecafStoryboardTutorial`

React 19 host component for scripted storyboard tutorials. It drives a
`StoryboardTutorialScenario`, paints the active step through the pluggable focus/message
strategies, blocks page interaction except the step's whitelisted targets, portals itself
to `document.body` while running, traps and restores focus, and exposes the imperative
`start`/`next`/`previous`/`abort`/`end`/`complete` handle through a React 19 `ref`.

Registered as `ngx-decaf-storyboard-tutorial` by
`registerStoryboardComponents()` (kind `display`, idempotent, no import side effect).

## Props

| Prop              | Default                 | Purpose                                                                  |
| ----------------- | ----------------------- | ------------------------------------------------------------------------ |
| `scenario`        | `undefined`             | Scenario to bind. Optional when a run is triggered through the service.  |
| `autoStart`       | `false`                 | Starts the bound scenario when nothing is running.                       |
| `persist`         | `true`                  | Persists the run to `sessionStorage` for hard-reload survival.           |
| `focusStrategy`   | `FadeFocusStrategy`     | Host-level focus strategy; step/scenario override it.                    |
| `messageStrategy` | `BubbleMessageStrategy` | Host-level message strategy; step/scenario override it.                  |
| `className`       | `""`                    | Extra classes appended to the merged root classes.                       |
| `locale`          | `""`                    | Locale forwarded to `useRgxBase`.                                        |
| `uid`             | sanitized `useId()`     | Stable host id, never `Math.random`.                                     |
| `refreshing`      | `false`                 | Accepted for API parity; exposed as `data-refreshing`.                   |
| `enableDarkMode`  | `true`                  | Follows the dark palette signal and applies `dcf-palette-dark`.          |
| `theme`           | `undefined`             | One-level `ThemeOverride<IStoryboardTutorialTheme>` merged with `mergeTheme`. |
| `node`            | `undefined`             | Emits `startedEvent`, `steppedEvent`, `finishedEvent`.                   |
| `service`         | module singleton        | Isolated `StoryboardTutorialService` instance.                           |
| `onStarted`       | `undefined`             | Called when a run starts or resumes.                                     |
| `onStepped`       | `undefined`             | Called on every step transition.                                         |
| `onFinished`      | `undefined`             | Called with the terminal `TutorialStatus` when the run stops.            |
| `ref`             | `undefined`             | `DecafStoryboardTutorialHandle` with imperative methods.                 |

`scenario`/`autoStart`/`persist`/`focusStrategy`/`messageStrategy` keep the for-angular
input names and defaults. Outputs become `on*` callbacks plus `node.emit` with the
reference event names (`startedEvent`, `steppedEvent`, `finishedEvent`). Common React
props (`className`, `locale`, `uid`, `refreshing`, `enableDarkMode`, `theme`, `node`)
follow the component skill; `service` replaces the old `store` prop and the `instanceId`
prop is removed in favour of `uid`.

## Behaviour

- While a step runs the host renders through a portal into `ownerDocument.body` and
  returns to its original placement when the run stops or the host unmounts (safe under
  `StrictMode` and on the server without `window`/`document`).
- Whitelisted selectors are resolved with fail-safe DOM helpers, marked with
  `data-dcf-tutorial-whitelisted` plus `pointer-events: auto`, and cut as evenodd
  clip-path holes on the blocking overlay, realigned on document scroll and window
  resize. Malformed selectors degrade safely instead of throwing.
- Keyboard events outside the host and whitelisted targets are prevented while a step
  runs.
- Labels and hints resolve from step labels, scenario labels and finally the shipped
  `component.storyboard_tutorial.*` catalog keys through `useTranslate`, following
  language changes. Missing catalog values fall back to the strategies' English
  defaults.
- Completion resolves `step.completion.action` > `step.action` > `scenario.completion.action`
  and gates timeout, bubble controls, `complete()` and `next()` while `requireAction` is
  pending.
- A rendering failure tears down strategy markup, target marks, clip-path and the active
  class before rethrowing. An unmount tears down visuals and restores focus while keeping
  the run alive on the service so a new host resumes the same step.

## Theme

`theme.ts` exports `IStoryboardTutorialTheme` and `storyboardTutorialTheme` (`as const
satisfies`) with 30 slots: the 19 reference hook slots plus the bubble/button/blur hooks.
Every slot starts with the reference `dcf-` hook class string and appends the Tailwind
utilities ported from the reference SCSS (palette tokens, `dark:` over `dcf-palette-dark`,
focus rings). The module imports only types. Consumers style with the shipped
`@decaf-ts/for-react/styles.css` and may override any slot through the `theme` prop; the
merged slots reach both strategies through their context.

## Accessibility

The bubble renders as an accessible dialog (`role="dialog"`, `aria-modal="true"`,
`aria-live="polite"`, `tabIndex=-1`). It receives focus when rendered, traps `Tab` and
`Shift+Tab` across its enabled buttons (keeping focus on the bubble when no button is
enabled), aborts on `Escape` and restores the opener focus after finish, abort or destroy
only while the opener stays connected. Idle hosts carry `aria-hidden`.

## Security and trust

Selectors are trusted app content; every lookup is fail-safe and nothing is evaluated as
code or injected as HTML. Titles, content and labels are rendered as text. A runtime
trigger validates payloads with `BadRequestError` and applies bounded limits for selector
length, whitelist size, JSON depth/nodes and payload size. With `persist` enabled the
scenario context is stored in `sessionStorage` under `dcf-storyboard-tutorial`; keep
secrets out of the tutorial context. The `data-dcf-tutorial-*` attributes and
`dcf-storyboard-tutorial*` classes are reserved names.

## Stories

`DecafStoryboardTutorial.stories.tsx` ships the 20 reference stories: `Placements`,
`TimeoutCompletion`, `ClickAction`, `InputAction`, `KeysAction`, `DragAction`,
`MinTimeFloor`, `CombinedCompletion`, `RequireAction`, `AutoStart`, `ManualStart`,
`PersistEnabled`, `PersistDisabled`, `CustomFocusStrategy`, `CustomMessageStrategy`,
`CustomLabels`, `OutputsLifecycle`, `ComplexWalkthrough`, `AbortFlow` and `DarkMode`.
