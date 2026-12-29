/**
 * @module lib/components/form-elements/range/theme
 * @description Theme contract for the native range slider.
 * @summary Defines the size and state class slots used by {@link DecafRange}; native thumb
 * rendering stays in the component stylesheet. Class strings are copied byte for byte from the
 * for-angular `range/theme.ts` at the pinned reference commit.
 */

/**
 * @description Supported visual sizes for the range track.
 * @summary Restricts the control to the shared small/default/large size vocabulary.
 * @typedef RangeSize
 * @memberOf module:lib/components/form-elements/range/theme
 */
export type RangeSize = "small" | "default" | "large";

/**
 * @description Class slots describing the range slider's visual states.
 * @summary Tailwind classes define track heights and disabled track styling. The native thumb is
 * styled in the bundled stylesheet because appearance resets remove the browser thumb.
 * @property {Readonly<Record<RangeSize, string>>} size - Track height classes keyed by supported size.
 * @property {string} disabled - Muted track and non-interactive cursor classes for disabled state.
 * @property {string} focus - Keyboard focus indicator used by the custom-drawn controls.
 * @property {string} feedback - Live value readout below the track.
 * @property {string} label - Inline label above the track.
 * @interface IRangeTheme
 * @memberOf module:lib/components/form-elements/range/theme
 */
export interface IRangeTheme {
  readonly size: Readonly<Record<RangeSize, string>>;
  readonly disabled: string;
  readonly focus: string;
  readonly feedback: string;
  readonly label: string;
}

/**
 * @description Tailwind class slots used by the range slider.
 * @summary Keeps the size variants and disabled presentation in one immutable component theme;
 * thumb pseudo-elements remain stylesheet-owned.
 * @property {Readonly<Record<RangeSize, string>>} size - Track height for each supported size.
 * @property {string} disabled - Disabled track classes, including muted light and dark surfaces.
 * @property {string} focus - Keyboard focus indicator classes.
 * @property {string} feedback - Live value readout classes.
 * @property {string} label - Inline label classes.
 * @const rangeTheme
 * @type {IRangeTheme}
 * @memberOf module:lib/components/form-elements/range/theme
 */
export const rangeTheme = {
  size: {
    small: "h-[calc(var(--dcf-control-height)/9)]",
    default: "h-[calc(var(--dcf-control-height)*2/9)]",
    large: "h-[calc(var(--dcf-control-height)/3)]",
  },
  disabled: "cursor-not-allowed bg-gray-100 dark:bg-gray-800",
  focus:
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-shade dark:focus-visible:outline-primary-tint",
  feedback:
    "mt-1 text-[length:calc(var(--dcf-control-height)*7/18)] tabular-nums text-gray-500 dark:text-gray-400",
  label:
    "text-[length:calc(var(--dcf-control-height)*7/18)] font-medium text-gray-700 dark:text-gray-300",
} as const satisfies IRangeTheme;
