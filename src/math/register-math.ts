/**
 * @module math/register-math
 * @description Registration of the math entry components in the React rendering engine.
 * @summary Exposes {@link registerMathComponents}, the explicit per-entry registration required
 * by POLICY E2. It has no import side effect; hosts call it during application boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafMathInput } from "./components/math-input/DecafMathInput.js";

/**
 * @description Registers the math entry component tags in the React rendering engine.
 * @summary Registers `ngx-decaf-math-input` as {@link DecafMathInput} with kind `field`.
 * Idempotent: calling it again with the same component is a no-op.
 * @return {void} Nothing.
 * @function registerMathComponents
 * @memberOf module:for-react.math
 * @example
 * ```tsx
 * import { registerMathComponents } from "@decaf-ts/for-react/math";
 *
 * registerMathComponents();
 * ```
 */
export function registerMathComponents(): void {
  RgxRenderingEngine.registerComponent("ngx-decaf-math-input", DecafMathInput, {
    kind: "field",
  });
}
