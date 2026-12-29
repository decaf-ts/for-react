/**
 * @module lib/components/form-elements/error-message/theme
 * @description Theme of the field error message component.
 * @summary Holds the template class slots consumed by {@link DecafFieldError}: the wrapper
 * below the field and the error text itself. Class strings are copied byte for byte from the
 * for-angular `error-message/theme.ts` at the pinned reference commit.
 */

/**
 * @description Class map describing the visual contract of the field error message component.
 * @summary The wrapper slot is concatenated with the caller `className` classes, mirroring the
 * theme-plus-consumer composition of the sibling form elements.
 * @property {string} wrapper - Wrapper of the error message rendered under the field.
 * @property {string} text - Error text paragraph.
 * @interface IErrorMessageTheme
 * @memberOf module:lib/components/form-elements/error-message/theme
 */
export interface IErrorMessageTheme {
  readonly wrapper: string;
  readonly text: string;
}

/**
 * @description Theme of the field error message component.
 * @summary Written with `as const satisfies IErrorMessageTheme` so the literal class strings
 * survive while the compiler checks the slot set against the interface.
 * @const errorMessageTheme
 * @type {IErrorMessageTheme}
 * @memberOf module:lib/components/form-elements/error-message/theme
 */
export const errorMessageTheme = {
  wrapper: 'relative w-full mt-1 animate-slide-top',
  text: 'text-xs font-semibold break-words text-error-600 dark:text-error-400',
} as const satisfies IErrorMessageTheme;
