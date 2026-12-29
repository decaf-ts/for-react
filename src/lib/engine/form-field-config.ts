/**
 * @module engine/form-field-config
 * @description Theme and event-detail contracts for form field hooks.
 * @summary Holds the shared field class map and the local input/change detail
 * shapes emitted by the React field hooks.
 * @memberOf module:for-react
 */

/**
 * @description Class map describing the visual contract of the shared form field.
 * @summary Every state entry carries the classes appended to the base string when
 * the matching state is active; the surface belongs to the state entries, never
 * to `base`.
 * @property {string} base - Classes always applied regardless of state.
 * @property {string} disabled - State classes appended when the field is disabled.
 * @property {string} error - State classes appended when the field is in error.
 * @property {string} success - State classes appended on success.
 * @property {string} default - State classes appended when no state is active.
 * @interface IFormFieldTheme
 * @memberOf module:for-react
 */
export interface IFormFieldTheme {
  readonly base: string;
  readonly disabled: string;
  readonly error: string;
  readonly success: string;
  readonly default: string;
}

const DISABLED_TEXT_CLASSES =
  "text-gray-600! placeholder:text-gray-600! dark:text-gray-400! dark:placeholder:text-gray-400!";

const DISABLED_FIELD_CLASSES = `cursor-not-allowed bg-gray-100 border-gray-300 dark:bg-gray-800 dark:border-gray-700 ${DISABLED_TEXT_CLASSES}`;

/**
 * @description Theme of the shared form field.
 * @summary Carries the for-angular class strings verbatim, including the
 * disabled surface and text classes.
 * @const formFieldTheme
 * @type {IFormFieldTheme}
 * @memberOf module:for-react
 */
export const formFieldTheme: IFormFieldTheme = {
  base: "w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-500 focus:outline-hidden focus:ring-3 dark:text-white/90 dark:placeholder:text-white/50",
  disabled: DISABLED_FIELD_CLASSES,
  error:
    "bg-transparent border-error-500 focus:border-error-500 focus:ring-error-500/20 dark:bg-gray-900 dark:text-error-400 dark:border-error-500 dark:focus:border-error-400",
  success:
    "bg-transparent text-gray-800 border-gray-300 focus:border-primary-500 focus:ring-primary-500/20 dark:bg-gray-900 dark:border-gray-700 dark:text-white/90 dark:focus:border-primary-300",
  default:
    "bg-transparent text-gray-800 border-gray-300 focus:border-primary-500 focus:ring-primary-500/20 dark:bg-gray-900 dark:border-gray-700 dark:text-white/90 dark:focus:border-primary-300",
};

/**
 * @description Detail emitted by the field `input` event.
 * @summary Carries the current value and the optional native event.
 * @interface IRgxInputEventDetail
 * @memberOf module:for-react
 */
export interface IRgxInputEventDetail {
  value: unknown;
  event?: Event;
}

/**
 * @description Detail emitted by the field `change` event.
 * @summary Carries the committed value and the optional native event.
 * @interface IRgxChangeEventDetail
 * @memberOf module:for-react
 */
export interface IRgxChangeEventDetail {
  value: unknown;
  event?: Event;
}
