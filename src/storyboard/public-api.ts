/**
 * @description Public surface of the `@decaf-ts/for-react/storyboard` subpath.
 * @summary Re-exports exactly the 59 runtime names — the tutorial constants, the theme map and
 * hook class aliases, the focus/message/completion/engine/serialization helpers, the
 * {@link StoryboardTutorialService} singleton, factory and hooks, the
 * {@link DecafStoryboardTutorial} component and {@link registerStoryboardComponents} — plus the
 * entry types. The legacy host name, its component alias and the old store names are not
 * exported.
 * @memberOf module:for-react.storyboard
 */
export { DecafStoryboardTutorial } from "./components/storyboard-tutorial/DecafStoryboardTutorial.js";
export { registerStoryboardComponents } from "./register-storyboard.js";
export { storyboardTutorialTheme } from "./components/storyboard-tutorial/theme.js";
export {
  DEFAULT_TUTORIAL_DRAG_THRESHOLD,
  DEFAULT_TUTORIAL_FOCUS,
  DEFAULT_TUTORIAL_INPUT_LENGTH,
  DEFAULT_TUTORIAL_MESSAGE,
  TUTORIAL_BLUR_LAYER_ATTRIBUTE,
  TUTORIAL_BLUR_PANEL_ATTRIBUTE,
  TUTORIAL_STORAGE_KEY,
  TUTORIAL_WHITELIST_ATTRIBUTE,
} from "./components/storyboard-tutorial/storyboard-tutorial.types.js";
export {
  MAX_TUTORIAL_DURATION_MS,
  MAX_TUTORIAL_JSON_DEPTH,
  MAX_TUTORIAL_JSON_NODES,
  MAX_TUTORIAL_MOUSE_BUTTON,
  MAX_TUTORIAL_PAYLOAD_CHARS,
  MAX_TUTORIAL_SELECTOR_LENGTH,
  MAX_TUTORIAL_WHITELIST_ENTRIES,
  deserializeStoryboardTutorial,
  serializeStoryboardTutorial,
  validateStoryboardTutorial,
} from "./components/storyboard-tutorial/storyboard-tutorial.serialization.js";
export {
  FadeFocusStrategy,
  HighlightFocusStrategy,
  SpotlightFocusStrategy,
  TutorialBlurExclusion,
  tutorialActionHint,
} from "./components/storyboard-tutorial/storyboard-tutorial.focus.js";
export {
  BubbleMessageStrategy,
  DEFAULT_LABELS,
  GuideCalloutMessageStrategy,
} from "./components/storyboard-tutorial/storyboard-tutorial.message.js";
export {
  resolveTutorialAction,
  resolveTutorialCompletion,
  StoryboardTutorialActionDetector,
} from "./components/storyboard-tutorial/storyboard-tutorial.completion.js";
export {
  StoryboardTutorialEngine,
  defaultStoryboardTutorialClock,
} from "./components/storyboard-tutorial/storyboard-tutorial.engine.js";
export {
  StoryboardTutorialService,
  createStoryboardTutorialService,
  storyboardTutorialService,
  useStoryboardTutorial,
  useStoryboardTutorialActive,
  useStoryboardTutorialRunning,
  useStoryboardTutorialState,
  useStoryboardTutorialStatus,
} from "./components/storyboard-tutorial/storyboard-tutorial.service.js";
export {
  TUTORIAL_ACTIVE_CLASS,
  TUTORIAL_BUBBLE_CLASS,
  TUTORIAL_CALLOUT_BADGE_CLASS,
  TUTORIAL_CALLOUT_HEAD_CLASS,
  TUTORIAL_CALLOUT_HINT_CLASS,
  TUTORIAL_FADE_CLASS,
  TUTORIAL_FADE_TARGET_CLASS,
  TUTORIAL_HIGHLIGHT_CLASS,
  TUTORIAL_HIGHLIGHT_TARGET_CLASS,
  TUTORIAL_SPOTLIGHT_ARROW_CLASS,
  TUTORIAL_SPOTLIGHT_BADGE_CLASS,
  TUTORIAL_SPOTLIGHT_CLASS,
  TUTORIAL_SPOTLIGHT_HINT_CLASS,
  TUTORIAL_SPOTLIGHT_LAYER_CLASS,
  TUTORIAL_SPOTLIGHT_OUTLINE_CLASS,
  TUTORIAL_SPOTLIGHT_TARGET_CLASS,
  storyboardTutorialLabelsKey,
} from "./components/storyboard-tutorial/theme.js";
export type { IStoryboardTutorialTheme } from "./components/storyboard-tutorial/theme.js";
export type {
  DecafStoryboardTutorialHandle,
  DecafStoryboardTutorialProps,
} from "./components/storyboard-tutorial/DecafStoryboardTutorial.js";
export type {
  StoryboardTutorialChangeListener,
  StoryboardTutorialClock,
} from "./components/storyboard-tutorial/storyboard-tutorial.engine.js";
export type {
  PersistedStoryboardTutorialState,
  StoryboardTutorialListener,
  StoryboardTutorialSnapshot,
} from "./components/storyboard-tutorial/storyboard-tutorial.service.js";
export type { TutorialActionContext } from "./components/storyboard-tutorial/storyboard-tutorial.completion.js";
export type {
  StoryboardTutorialControls,
  StoryboardTutorialFocusName,
  StoryboardTutorialLabels,
  StoryboardTutorialMessageName,
  StoryboardTutorialScenario,
  StoryboardTutorialSerializedScenario,
  StoryboardTutorialSerializedStep,
  StoryboardTutorialState,
  StoryboardTutorialStep,
  StoryboardTutorialStepInput,
  StoryboardTutorialStepResult,
  StoryboardTutorialStepRunner,
  StoryboardTutorialTriggerOptions,
  TutorialActionDetection,
  TutorialActionType,
  TutorialCompletionConfig,
  TutorialCompletionReason,
  TutorialContext,
  TutorialFocusContext,
  TutorialFocusStrategy,
  TutorialMessageContext,
  TutorialMessageStrategy,
  TutorialPlacement,
  TutorialStatus,
} from "./components/storyboard-tutorial/storyboard-tutorial.types.js";
