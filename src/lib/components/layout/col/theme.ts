/**
 * @module lib/components/layout/col/theme
 * @description Theme constants for the layout column component.
 * @summary Holds the breakpoint suffix map consumed by `DecafCol` at
 * `lib/components/layout/col`.
 */

/**
 * @description Maps a named breakpoint onto the suffix used in the `@` media class.
 * @summary `small`→`s`, `medium`→`m`, `large`→`l` and `xlarge`→`xl`; unknown values are used
 * verbatim by the component.
 * @const ColBreakPointSuffix
 * @type {Readonly<Record<string, string>>}
 * @memberOf module:lib/components/layout/col/theme
 */
export const ColBreakPointSuffix: Readonly<Record<string, string>> = {
  small: "s",
  medium: "m",
  large: "l",
  xlarge: "xl",
};

/**
 * @description Class map of the column component.
 * @summary The single slot is the base column class copied byte for byte from the for-angular
 * `col/theme.ts` at the pinned reference commit.
 * @interface IColTheme
 * @memberOf module:lib/components/layout/col/theme
 */
export interface IColTheme {
  readonly base: string;
}

/**
 * @description Default theme of the column component.
 * @const colTheme
 * @type {IColTheme}
 * @memberOf module:lib/components/layout/col/theme
 */
export const colTheme: IColTheme = {
  base: "",
};
