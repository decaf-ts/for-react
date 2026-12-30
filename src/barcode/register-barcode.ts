/**
 * @module module:for-react.barcode.register-barcode
 * @description Explicit registration of the barcode component in the React registry.
 * @summary Registers {@link DecafBarcode} under the `ngx-decaf-barcode` selector as a `display`
 * component. Importing the `./barcode` entry never registers the tag as a side effect; hosts call
 * {@link registerBarcodeComponents} during application boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafBarcode } from "./components/barcode/DecafBarcode.js";

/**
 * @description Registers {@link DecafBarcode} under `ngx-decaf-barcode`.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so
 * repeated calls are safe. The tag matches the for-angular selector models carry in their
 * decorators and is declared with kind `display`.
 * @return {void}
 * @function registerBarcodeComponents
 * @memberOf module:for-react.barcode
 * @example
 * ```ts
 * import { registerBarcodeComponents } from "@decaf-ts/for-react/barcode";
 * registerBarcodeComponents();
 * ```
 */
export function registerBarcodeComponents(): void {
  RgxRenderingEngine.registerComponent("ngx-decaf-barcode", DecafBarcode, {
    kind: "display",
  });
}
