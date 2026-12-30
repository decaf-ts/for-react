/**
 * Public API for the `@decaf-ts/for-react/barcode` secondary entry point.
 *
 * Barcode rendering helpers and the `DecafBarcode` React component backed by
 * `@bwip-js/browser`. Install `@bwip-js/browser` in the consumer before
 * importing this entry point.
 */
export {
  createBarcodeContainer,
  renderBarcodeSvg,
  validateBarcodeSvg,
} from "./barcode-renderer/barcode-renderer.js";
export {
  BarcodeTypes,
  DEFAULT_BARCODE_OPTIONS,
} from "./barcode-renderer/constants.js";
export type { BarcodeRenderOptions } from "./barcode-renderer/interfaces.js";
export type { BarcodeType } from "./barcode-renderer/types.js";
export { DecafBarcode } from "./components/barcode/DecafBarcode.js";
export type { DecafBarcodeProps } from "./components/barcode/DecafBarcode.js";
export type { IBarcodeTheme } from "./components/barcode/theme.js";
export { registerBarcodeComponents } from "./register-barcode.js";
