/**
 * @module math/components/math-input/theme
 * @description Theme of the math input component.
 * @summary Holds the template class slots consumed by {@link DecafMathInput}. The field
 * look (border, radius, focus ring, error/success/disabled states) comes from the input field's
 * `elementClass`; the math stylesheet tunes the sizing, typography, padding and toggles for
 * MathLive's content, and this theme only adds what `<math-field>` needs on top.
 */

import type { InputFieldSize } from "../../../lib/shared/types.js";

/**
 * @description Class map describing the visual contract of the math input component.
 * @summary Every slot is a plain Tailwind class string; a class that changes between palettes
 * carries its `dark:` counterpart in the same string.
 * @property {string} field - Extra utility classes for `<math-field>`; the math stylesheet supplies MathLive styling.
 * @property {Readonly<Record<InputFieldSize, string>>} [size] - Math-specific token min-height
 * floor per field size. The field grows with MathLive's content; the formula font size, padding
 * and toggle sizing live in the math stylesheet and are overridable through `--dcf-math-*`
 * custom properties.
 * @interface IMathInputTheme
 * @memberOf module:for-react.math
 */
export interface IMathInputTheme {
  readonly field: string;
  readonly size?: Readonly<Record<InputFieldSize, string>>;
}

/**
 * @description Structural subset of the MathLive `<math-field>` custom element.
 * @summary Keeps the component typed without importing MathLive types, so no
 * MathLive symbol leaks through the public component API.
 * @interface IMathfieldElementLike
 * @memberOf module:for-react.math
 */
export interface IMathfieldElementLike {
  /** @description Current field content as a LaTeX string. */
  value: string;
  /** @description Placeholder shown when the field is empty. */
  placeholder: string;
  /** @description Whether the field rejects user edits. */
  readOnly: boolean;
  /** @description Keyboard policy; the component always pins it to `manual`. */
  mathVirtualKeyboardPolicy?: string;
}

/**
 * @description Theme of the math input component.
 * @summary Written with `as const satisfies`: literal class strings, checked against
 * {@link IMathInputTheme}. Deep-equals the for-angular `mathInputTheme` reference.
 * @const mathInputTheme
 * @type {IMathInputTheme}
 * @memberOf module:for-react.math
 */
export const mathInputTheme = {
  field: "block",
  size: {
    small: "min-h-[calc(var(--dcf-control-height)-0.25rem)]",
    default: "min-h-[calc(var(--dcf-control-height)+0.25rem)]",
    large: "min-h-[calc(var(--dcf-control-height)+0.75rem)]",
  },
} as const satisfies IMathInputTheme;
