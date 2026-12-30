/**
 * @module module:for-react.scanner.register-scanner
 * @description Explicit registration of the scanner component in the React registry.
 * @summary Registers {@link DecafScanner} under the `ngx-decaf-scanner` selector as a `display` component. Importing
 * the `./scanner` entry never registers the tag as a side effect; hosts call {@link registerScannerComponents} during
 * application boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafScanner } from "./components/scanner/DecafScanner.js";

/**
 * @description Registers {@link DecafScanner} under `ngx-decaf-scanner`.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so repeated calls are safe.
 * The tag matches the for-angular selector models carry in their decorators and is declared with kind `display`.
 * @return {void}
 * @function registerScannerComponents
 * @memberOf module:for-react.scanner
 * @example
 * ```ts
 * import { registerScannerComponents } from "@decaf-ts/for-react/scanner";
 * registerScannerComponents();
 * ```
 */
export function registerScannerComponents(): void {
  RgxRenderingEngine.registerComponent("ngx-decaf-scanner", DecafScanner, {
    kind: "display",
  });
}
