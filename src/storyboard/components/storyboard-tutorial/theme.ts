/**
 * @module storyboard/components/storyboard-tutorial/theme
 * @description Theme of the storyboard tutorial component.
 * @summary Holds the storyboard tutorial hook class contract and its Tailwind utilities. Every
 * slot starts with the stable `dcf-` hook class string copied verbatim from the for-angular
 * reference `theme.ts`, followed by Tailwind utilities ported from the reference
 * `storyboard-tutorial.component.scss` (palette tokens, dark variants over `dcf-palette-dark`,
 * focus rings and reduced-motion safe transitions). The module imports only types.
 */

/**
 * @description Class map describing the hook and utility contract of the storyboard tutorial.
 * @summary Every slot is a stable `dcf-` hook class used as a styling and test selector, followed
 * by the Tailwind utilities that carry the visual styling.
 * @property {string} root - Hook class always applied to the overlay root element.
 * @property {string} active - Hook class applied to the overlay root while a tutorial is running.
 * @property {string} overlay - Hook class of the blocking overlay element.
 * @property {string} overlayFade - Hook class the {@link FadeFocusStrategy} adds to the overlay.
 * @property {string} overlayHighlight - Hook class the {@link HighlightFocusStrategy} adds to the overlay.
 * @property {string} overlaySpotlight - Hook class the spotlight strategy adds to the overlay.
 * @property {string} targetFocused - Hook class the fade strategy adds to whitelisted targets.
 * @property {string} targetHighlighted - Hook class the highlight strategy adds to whitelisted targets.
 * @property {string} targetSpotlight - Hook class the spotlight strategy adds to whitelisted targets.
 * @property {string} spotlightLayer - Hook class of the fixed spotlight layer.
 * @property {string} spotlightOutline - Hook class of the spotlight outline around a target.
 * @property {string} spotlightBadge - Hook class of the numbered spotlight badge.
 * @property {string} spotlightArrow - Hook class of the spotlight pointer arrow.
 * @property {string} spotlightHint - Hook class of the spotlight interaction hint.
 * @property {string} calloutHead - Hook class of the callout header.
 * @property {string} calloutBadge - Hook class of the callout step badge.
 * @property {string} calloutHint - Hook class of the callout interaction hint.
 * @property {string} messageHost - Hook class of the container the message strategy renders into.
 * @property {string} bubble - Hook class of the bubble rendered by the {@link BubbleMessageStrategy}.
 * @property {string} bubbleTitle - Hook class of the bubble title.
 * @property {string} bubbleContent - Hook class of the bubble content body.
 * @property {string} bubbleFooter - Hook class of the bubble footer row.
 * @property {string} bubbleProgress - Hook class of the bubble progress indicator.
 * @property {string} bubbleActions - Hook class of the bubble control group.
 * @property {string} bubbleButton - Hook class of a bubble control button.
 * @property {string} bubbleClose - Hook class of the bubble close control.
 * @property {string} bubblePrimary - Hook class of the primary bubble control.
 * @property {string} bubbleAbort - Hook class of the abort/skip bubble control.
 * @property {string} blurLayer - Hook class of the excluded-blur layer.
 * @property {string} blurPanel - Hook class of each excluded-blur panel.
 * @interface IStoryboardTutorialTheme
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export interface IStoryboardTutorialTheme {
  readonly root: string;
  readonly active: string;
  readonly overlay: string;
  readonly overlayFade: string;
  readonly overlayHighlight: string;
  readonly overlaySpotlight: string;
  readonly targetFocused: string;
  readonly targetHighlighted: string;
  readonly targetSpotlight: string;
  readonly spotlightLayer: string;
  readonly spotlightOutline: string;
  readonly spotlightBadge: string;
  readonly spotlightArrow: string;
  readonly spotlightHint: string;
  readonly calloutHead: string;
  readonly calloutBadge: string;
  readonly calloutHint: string;
  readonly messageHost: string;
  readonly bubble: string;
  readonly bubbleTitle: string;
  readonly bubbleContent: string;
  readonly bubbleFooter: string;
  readonly bubbleProgress: string;
  readonly bubbleActions: string;
  readonly bubbleButton: string;
  readonly bubbleClose: string;
  readonly bubblePrimary: string;
  readonly bubbleAbort: string;
  readonly blurLayer: string;
  readonly blurPanel: string;
}

/**
 * @description Theme of the storyboard tutorial component.
 * @summary `as const satisfies` keeps the hook class strings literal while the compiler forces
 * every slot to be covered. Each slot preserves the reference hook token verbatim and appends
 * the Tailwind utilities ported from the reference SCSS (dark variants use the class-based
 * `dcf-palette-dark` `dark:` variant).
 * @const storyboardTutorialTheme
 * @type {IStoryboardTutorialTheme}
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const storyboardTutorialTheme = {
  root: "dcf-storyboard-tutorial fixed inset-0 z-[var(--dcf-tutorial-z-index,9998)] hidden pointer-events-none",
  active: "dcf-storyboard-tutorial--active block!",
  overlay:
    "dcf-storyboard-tutorial__overlay absolute inset-0 pointer-events-auto bg-[color-mix(in_oklab,var(--color-gray-950)_45%,transparent)] transition-[background] duration-150 ease-[ease]",
  overlayFade: "dcf-storyboard-tutorial__overlay--fade",
  overlayHighlight:
    "dcf-storyboard-tutorial__overlay--highlight bg-[color-mix(in_oklab,var(--color-gray-950)_25%,transparent)]",
  overlaySpotlight:
    "dcf-storyboard-tutorial__overlay--spotlight bg-[color-mix(in_oklab,var(--color-gray-950)_55%,transparent)]",
  targetFocused:
    "dcf-storyboard-tutorial__target--focused rounded-lg",
  targetHighlighted:
    "dcf-storyboard-tutorial__target--highlighted rounded-lg outline-2 outline-solid outline-[var(--dcf-color-primary)] outline-offset-2",
  targetSpotlight:
    "dcf-storyboard-tutorial__target--spotlight scroll-mt-12",
  spotlightLayer:
    "dcf-storyboard-tutorial__spotlight-layer fixed inset-0 z-[calc(var(--dcf-tutorial-z-index,9998)+1)] pointer-events-none [--dcf-spotlight-accent:var(--dcf-color-primary,Highlight)] dark:[--dcf-spotlight-accent:color-mix(in_srgb,var(--dcf-color-primary,#5b2ecc)_40%,white)]",
  spotlightOutline:
    "dcf-storyboard-tutorial__spotlight-outline box-border border-2 border-[var(--dcf-spotlight-accent)] rounded-[0.625rem] shadow-[0_0_0_2px_color-mix(in_oklab,var(--dcf-spotlight-accent)_35%,transparent),0_0_18px_color-mix(in_oklab,var(--dcf-spotlight-accent)_45%,transparent)]",
  spotlightBadge:
    "dcf-storyboard-tutorial__spotlight-badge inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--dcf-spotlight-accent)] text-white text-xs font-semibold leading-none shadow-[0_2px_6px_color-mix(in_oklab,var(--color-gray-950)_35%,transparent)] dark:text-gray-950",
  spotlightArrow:
    "dcf-storyboard-tutorial__spotlight-arrow w-0 h-0 border-l-[7px] border-r-[7px] border-l-transparent border-r-transparent filter-[drop-shadow(0_2px_2px_color-mix(in_oklab,var(--color-gray-950)_30%,transparent))] data-[direction=down]:border-t-[10px] data-[direction=down]:border-t-[var(--dcf-spotlight-accent)] data-[direction=up]:border-b-[10px] data-[direction=up]:border-b-[var(--dcf-spotlight-accent)]",
  spotlightHint:
    "dcf-storyboard-tutorial__spotlight-hint inline-flex items-center px-[0.55rem] py-[0.2rem] rounded-full bg-gray-900 text-white text-xs font-semibold leading-[1.2] whitespace-nowrap shadow-[0_2px_8px_color-mix(in_oklab,var(--color-gray-950)_35%,transparent)] dark:bg-gray-100 dark:text-gray-900",
  calloutHead:
    "dcf-storyboard-tutorial__callout-head flex items-center gap-[0.45rem] m-0 mb-2",
  calloutBadge:
    "dcf-storyboard-tutorial__callout-badge inline-flex items-center justify-center w-[22px] h-[22px] rounded-full bg-[var(--dcf-spotlight-accent)] text-white text-xs font-bold dark:text-gray-950",
  calloutHint:
    "dcf-storyboard-tutorial__callout-hint text-xs font-semibold tracking-[0.02em] uppercase opacity-75",
  messageHost:
    "dcf-storyboard-tutorial__message-host absolute inset-0 z-[1] pointer-events-none",
  bubble:
    "dcf-storyboard-tutorial__bubble absolute box-border min-w-[220px] max-w-[340px] px-[0.9rem] py-[0.75rem] border border-gray-200 rounded-lg bg-white text-gray-800 shadow-[0_8px_24px_color-mix(in_oklab,var(--color-gray-950)_25%,transparent)] pointer-events-auto focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--dcf-color-primary)] focus-visible:outline-offset-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100",
  bubbleTitle:
    "dcf-storyboard-tutorial__bubble-title m-0 mb-[0.35rem] text-base font-semibold",
  bubbleContent:
    "dcf-storyboard-tutorial__bubble-content m-0 mb-[0.65rem] text-sm leading-[1.4] opacity-85",
  bubbleFooter:
    "dcf-storyboard-tutorial__bubble-footer flex items-center justify-between gap-2",
  bubbleProgress:
    "dcf-storyboard-tutorial__bubble-progress text-xs text-gray-600 dark:text-gray-400",
  bubbleActions:
    "dcf-storyboard-tutorial__bubble-actions flex gap-[0.4rem]",
  bubbleButton:
    "dcf-storyboard-tutorial__bubble-button min-h-[calc(var(--dcf-control-height)-0.5rem)] px-[0.7rem] border border-gray-300 rounded-lg bg-transparent text-inherit text-xs cursor-pointer disabled:opacity-40 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--dcf-color-primary)] focus-visible:outline-offset-2 dark:border-gray-600",
  bubbleClose:
    "dcf-storyboard-tutorial__bubble-close absolute top-1 right-[0.35rem] min-h-0! px-[0.3rem]! py-0 border-0! bg-transparent text-inherit text-base! leading-none cursor-pointer opacity-60 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--dcf-color-primary)] focus-visible:outline-offset-2",
  bubblePrimary:
    "dcf-storyboard-tutorial__bubble-primary border-[var(--dcf-color-primary)]! bg-[var(--dcf-color-primary)]! text-white",
  bubbleAbort:
    "dcf-storyboard-tutorial__bubble-abort border-transparent opacity-70",
  blurLayer:
    "dcf-storyboard-tutorial__blur-layer fixed inset-0 pointer-events-none",
  blurPanel:
    "dcf-storyboard-tutorial__blur-panel fixed pointer-events-none",
} as const satisfies IStoryboardTutorialTheme;

/**
 * @description CSS class applied to the tutorial host while a tutorial is active.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_ACTIVE_CLASS = storyboardTutorialTheme.active;

/**
 * @description CSS class applied to the overlay by the fade strategy.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_FADE_CLASS = storyboardTutorialTheme.overlayFade;

/**
 * @description CSS class applied to targets by the fade strategy.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_FADE_TARGET_CLASS = storyboardTutorialTheme.targetFocused;

/**
 * @description CSS class applied to the overlay by the highlight strategy.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_HIGHLIGHT_CLASS = storyboardTutorialTheme.overlayHighlight;

/**
 * @description CSS class applied to targets by the highlight strategy.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_HIGHLIGHT_TARGET_CLASS = storyboardTutorialTheme.targetHighlighted;

/**
 * @description CSS class of the bubble root element.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_BUBBLE_CLASS = storyboardTutorialTheme.bubble;

/**
 * @description CSS class applied to the overlay by the spotlight strategy.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_SPOTLIGHT_CLASS = storyboardTutorialTheme.overlaySpotlight;

/**
 * @description CSS class applied to targets by the spotlight strategy.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_SPOTLIGHT_TARGET_CLASS = storyboardTutorialTheme.targetSpotlight;

/**
 * @description CSS class of the fixed layer that carries the spotlight outline,
 * numbered badge, pointer and hint for every highlighted target.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_SPOTLIGHT_LAYER_CLASS = storyboardTutorialTheme.spotlightLayer;

/**
 * @description CSS class of the highlighted rectangle drawn around a target.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_SPOTLIGHT_OUTLINE_CLASS = storyboardTutorialTheme.spotlightOutline;

/**
 * @description CSS class of the numbered step badge next to a highlighted target.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_SPOTLIGHT_BADGE_CLASS = storyboardTutorialTheme.spotlightBadge;

/**
 * @description CSS class of the "click here / type here" hint next to a target.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_SPOTLIGHT_HINT_CLASS = storyboardTutorialTheme.spotlightHint;

/**
 * @description CSS class of the arrow that points from the hint to the target.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_SPOTLIGHT_ARROW_CLASS = storyboardTutorialTheme.spotlightArrow;

/**
 * @description CSS class of the callout header that carries the step number and
 * the expected-interaction hint.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_CALLOUT_HEAD_CLASS = storyboardTutorialTheme.calloutHead;

/**
 * @description CSS class of the numbered step badge in the callout header.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_CALLOUT_BADGE_CLASS = storyboardTutorialTheme.calloutBadge;

/**
 * @description CSS class of the expected-interaction hint in the callout header.
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const TUTORIAL_CALLOUT_HINT_CLASS = storyboardTutorialTheme.calloutHint;

/**
 * @description i18n key prefix of the storyboard tutorial's default labels.
 * @summary The host component resolves every label omitted by the scenario/step from the
 * `component.storyboard_tutorial.*` catalog namespace through the React translation service.
 * @const storyboardTutorialLabelsKey
 * @memberOf module:storyboard/components/storyboard-tutorial/theme
 */
export const storyboardTutorialLabelsKey = "component.storyboard_tutorial";
