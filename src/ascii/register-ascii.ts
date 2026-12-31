/**
 * @module module:for-react.ascii.register-ascii
 * @description Explicit registration of the ascii components in the React registry.
 * @summary Registers {@link DecafAscii} under the `ngx-decaf-ascii` selector and
 * {@link DecafAsciiBanner} under `ngx-decaf-ascii-banner`, both as `display` components.
 * Importing the `./ascii` entry never registers a tag as a side effect; hosts call
 * {@link registerAsciiComponents} during application boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafAscii } from "./components/ascii/DecafAscii.js";
import { DecafAsciiBanner } from "./components/ascii-banner/DecafAsciiBanner.js";

/**
 * @description Registers {@link DecafAscii} under `ngx-decaf-ascii` and
 * {@link DecafAsciiBanner} under `ngx-decaf-ascii-banner`.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so
 * repeated calls are safe. Both tags match the for-angular selectors and are declared with
 * kind `display`.
 * @return {void}
 * @function registerAsciiComponents
 * @memberOf module:for-react.ascii
 * @example
 * ```ts
 * import { registerAsciiComponents } from "@decaf-ts/for-react/ascii";
 * registerAsciiComponents();
 * ```
 */
export function registerAsciiComponents(): void {
  RgxRenderingEngine.registerComponent("ngx-decaf-ascii", DecafAscii, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-ascii-banner",
    DecafAsciiBanner,
    { kind: "display" }
  );
}
