/**
 * @module module:for-react.math
 * @description Public API for the `@decaf-ts/for-react/math` secondary entry
 * point.
 * @summary Re-exports the MathLive-backed {@link DecafMathInput} form control,
 * its props, the math input theme, the structural `IMathfieldElementLike` shape
 * and the explicit `registerMathComponents` registration. `mathlive` is an
 * optional peer dependency resolved lazily at runtime, so no MathLive type is
 * exported or re-exported through this surface.
 * @memberOf module:for-react
 */
export { DecafMathInput } from "./components/math-input/DecafMathInput.js";
export type { DecafMathInputProps } from "./components/math-input/DecafMathInput.js";
export { mathInputTheme } from "./components/math-input/theme.js";
export type {
  IMathInputTheme,
  IMathfieldElementLike,
} from "./components/math-input/theme.js";
export { registerMathComponents } from "./register-math.js";
