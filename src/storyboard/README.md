# `@decaf-ts/for-react/storyboard`

Guided storyboard tutorial surface: the `DecafStoryboardTutorial` React host component
(registered as `ngx-decaf-storyboard-tutorial`), the `StoryboardTutorialService` class,
module singleton, factory and `useSyncExternalStore` hooks, the framework-agnostic
`StoryboardTutorialEngine`, completion resolution and the pluggable focus/message
strategies with their JSON-safe serialization helpers.

The entry point adds **no runtime dependency** of its own. It uses only `react`,
`react-dom`, `@decaf-ts/for-react` core helpers and `@decaf-ts/db-decorators` (already a
dependency of the package). Styling is Tailwind-first: the theme map in `theme.ts` carries
both the stable `dcf-` hook classes and their Tailwind utilities, shipped through
`@decaf-ts/for-react/styles.css`. There is no separate storyboard stylesheet to import.

## Install

```bash
npm install @decaf-ts/for-react
```

## Usage

```tsx
import {
  DecafStoryboardTutorial,
  registerStoryboardComponents,
  type StoryboardTutorialScenario,
} from "@decaf-ts/for-react/storyboard";

registerStoryboardComponents();

const scenario: StoryboardTutorialScenario = {
  id: "first-run",
  persist: true,
  steps: [
    {
      id: "welcome",
      title: "Welcome",
      content: "This button opens the next step.",
      target: '[data-tutorial="start"]',
      whitelist: ['[data-tutorial="start"]'],
      placement: "bottom",
      final: true,
    },
  ],
};

export function Onboarding() {
  return <DecafStoryboardTutorial scenario={scenario} autoStart />;
}
```

### Service and hooks

The run lives in a module singleton (`storyboardTutorialService`), so it survives host
unmounts and route navigation: a new host instance re-binds and resumes the same step.
Snapshots are persisted to `sessionStorage` under `dcf-storyboard-tutorial` when `persist`
is enabled.

```tsx
import {
  storyboardTutorialService,
  useStoryboardTutorial,
} from "@decaf-ts/for-react/storyboard";

function Toolbar() {
  const { state, status } = useStoryboardTutorial();
  return (
    <button
      type="button"
      disabled={status === "running"}
      onClick={() => storyboardTutorialService.start("first-run")}
    >
      Start tour
    </button>
  );
}
```

`useStoryboardTutorialState`, `useStoryboardTutorialStatus`,
`useStoryboardTutorialActive` and `useStoryboardTutorialRunning` are narrower selectors
over the same service. `createStoryboardTutorialService(clock)` creates an isolated
service, which the host can pass through the `service` prop for test or multi-instance
isolation.

### Runtime trigger

`storyboardTutorialService.trigger(serialized, options)` validates and deserializes a
JSON string or plain serialized scenario, aborts and replaces any active run, and starts
the new run. Built-in focus (`fade`, `highlight`, `spotlight`) and message (`bubble`,
`callout`) names resolve to strategy instances. Invalid payloads throw `BadRequestError`
without disturbing the active run.

```ts
storyboardTutorialService.trigger(
  {
    id: "quick-tour",
    focus: "spotlight",
    message: "callout",
    completion: { requireAction: true, action: { type: "click", selector: "#go" } },
    steps: [{ id: "go", title: "Go", target: "#go", whitelist: ["#go"] }],
  },
  { persist: false }
);
```

### API

| Member          | Type                                   | Purpose                                                                 |
| --------------- | -------------------------------------- | ----------------------------------------------------------------------- |
| `scenario`      | `StoryboardTutorialScenario`           | Ordered tutorial steps, context and scenario-level defaults.            |
| `autoStart`     | `boolean` (default `false`)            | Starts the scenario when nothing is running.                            |
| `persist`       | `boolean` (default `true`)             | Persists the run to `sessionStorage` for hard-reload survival.          |
| `focusStrategy` | `TutorialFocusStrategy`                | Overrides the scenario default focus strategy.                          |
| `messageStrategy` | `TutorialMessageStrategy`            | Overrides the scenario default message strategy.                        |
| `className`     | `string`                               | Extra class applied to the host element.                                |
| `locale`        | `string`                               | Locale forwarded to `useRgxBase`.                                       |
| `uid`           | `string`                               | Stable host id; defaults to a sanitized React `useId` value.            |
| `refreshing`    | `boolean` (default `false`)            | Accepted for API parity.                                                |
| `enableDarkMode` | `boolean` (default `true`)            | Follows the dark palette signal.                                        |
| `theme`         | `ThemeOverride<IStoryboardTutorialTheme>` | One-level override merged over `storyboardTutorialTheme`.             |
| `node`          | `IRgxNode`                             | Receives `startedEvent`/`steppedEvent`/`finishedEvent` outputs.         |
| `service`       | `StoryboardTutorialService`            | Isolated service; defaults to the module singleton.                     |
| `onStarted`     | `(state) => void`                      | Fires when a tutorial starts or resumes.                                |
| `onStepped`     | `(state) => void`                      | Fires on every step transition.                                         |
| `onFinished`    | `(status) => void`                     | Fires with the terminal `TutorialStatus` when the run ends or aborts.   |
| `ref`           | `Ref<DecafStoryboardTutorialHandle>`   | Imperative `start`/`next`/`previous`/`abort`/`end`/`complete` handle.   |

The host portals itself to `document.body` while a step runs and restores its original
placement when the run stops or the host unmounts. Labels are resolved from the scenario
(`scenario.labels`), the step (`step.labels`) and finally the shipped
`component.storyboard_tutorial.*` catalog keys (`previous`, `next`, `finish`, `abort`,
`close`, `progress`, `hint_click`, `hint_type`, `hint_drag`, `hint_press`,
`hint_press_key`), following the active language. Unknown catalog values fall back to the
strategies' English `DEFAULT_LABELS`.

### Export surface

- `DecafStoryboardTutorial`, `DecafStoryboardTutorialProps`, `DecafStoryboardTutorialHandle`
- `registerStoryboardComponents`
- `StoryboardTutorialService`, `createStoryboardTutorialService`,
  `storyboardTutorialService` and the five `useStoryboardTutorial*` hooks
- `StoryboardTutorialEngine`, `defaultStoryboardTutorialClock`
- `resolveTutorialCompletion`, `resolveTutorialAction`, `StoryboardTutorialActionDetector`
- `FadeFocusStrategy`, `HighlightFocusStrategy`, `SpotlightFocusStrategy`,
  `TutorialBlurExclusion`, `tutorialActionHint`
- `BubbleMessageStrategy`, `GuideCalloutMessageStrategy`, `DEFAULT_LABELS`
- `validateStoryboardTutorial`, `serializeStoryboardTutorial`,
  `deserializeStoryboardTutorial` and the seven `MAX_TUTORIAL_*` limits
- `storyboardTutorialTheme`, the `TUTORIAL_*_CLASS` aliases and
  `storyboardTutorialLabelsKey`
- `DEFAULT_TUTORIAL_*`, `TUTORIAL_WHITELIST_ATTRIBUTE`, `TUTORIAL_BLUR_LAYER_ATTRIBUTE`,
  `TUTORIAL_BLUR_PANEL_ATTRIBUTE`, `TUTORIAL_STORAGE_KEY` and the domain types

### Behaviour notes

- The overlay blocks pointer and keyboard interaction for the whole page except the
  active step's `whitelist` selectors (marked with `data-dcf-tutorial-whitelisted`); an
  `evenodd` clip-path cuts holes over the whitelisted elements.
- Completion supports `timeout`, `minTime`, an `action` (`click`/`drag`/`input`/`keys`)
  and `requireAction`. A step field overrides the scenario default field by field,
  `step.action` aliases `completion.action` (`completion.action` wins), and
  `completion: false` disables the default for that step. `requireAction: true` without
  a resolved action is rejected with `BadRequestError`.
- `FadeFocusStrategy` paints blur as fixed, pointer-transparent panels around the targets
  and the message anchor, so blur never covers a highlighted element.
- A host unmount tears down the visuals but never aborts the run.

### Security and trust notes

- `whitelist`, `target` and completion-action `selector` strings are **trusted app
  content**: every lookup goes through fail-safe helpers (`safeQuerySelector`,
  `safeQuerySelectorAll`, `safeClosest`) that degrade to empty values on malformed
  selectors, and every matching element is made interactive and keyboard-exempt while the
  step is active. Never derive selectors from user input.
- Runtime triggers validate the payload with Decaf `BadRequestError`s: selectors must be
  non-empty, syntactically valid, at most `MAX_TUTORIAL_SELECTOR_LENGTH`, free of
  universal selectors and listed at most `MAX_TUTORIAL_WHITELIST_ENTRIES` times; context
  and data are bounded in JSON depth, node count and payload size; timings and mouse
  buttons are range-checked. Payloads are never evaluated as code and titles/content are
  rendered as text only.
- With `persist` enabled (the component default) the scenario `context` is serialized to
  `sessionStorage` under `dcf-storyboard-tutorial` and restored after a reload. Keep
  credentials, tokens and PII out of the tutorial context, or run those scenarios with
  `persist: false`. Corrupt or tampered snapshots fail closed (they are never restored).
- `data-dcf-tutorial-whitelisted`, `data-dcf-tutorial-blur-layer`,
  `data-dcf-tutorial-blur-panel` and the `dcf-storyboard-tutorial*` hook classes are
  **reserved names**. Do not use them for your own state.
- Keep one mounted host per service. `bind()` will not start a second scenario while a
  run is active (it re-binds to the running one), but two hosts on the same service each
  render their own overlay and keyboard blocker.

### Accessibility

The bubble is an accessible dialog (`role="dialog"`, `aria-modal`, `aria-live`) that
receives focus, traps `Tab`/`Shift+Tab` across its enabled buttons (or keeps focus on the
bubble when none is enabled) and aborts on `Escape`. The opener focus is restored after
finish, abort or host destroy only while the opener stays connected. The active tutorial
host is visible to assistive technology while idle hosts carry `aria-hidden`.
