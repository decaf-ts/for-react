/**
 * @module scanner/public-api
 * @description Public surface of the `@decaf-ts/for-react/scanner` subpath.
 * @summary Exports the fourteen runtime names - {@link DecafScanner}, {@link registerScannerComponents},
 * {@link scannerTheme}, the five constants/arrays and the seven helpers - plus the scanner prop, theme and payload
 * types. The engine adapter types stay internal to `zxing-engine.ts`.
 */
export { DecafScanner } from "./components/scanner/DecafScanner.js";
export type { DecafScannerProps } from "./components/scanner/DecafScanner.js";
export { registerScannerComponents } from "./register-scanner.js";
export {
  DEFAULT_SCANNER_FORMATS,
  SCANNER_FORMATS,
  SCANNER_MANUAL_MAX_LENGTH,
  SCANNER_PAUSE_AFTER_SCAN,
  scannerTheme,
} from "./components/scanner/theme.js";
export type {
  IScannerError,
  IScannerTheme,
  ScannerErrorReason,
  ScannerFormat,
  ScanResult,
} from "./components/scanner/theme.js";
export {
  fromZxingFormat,
  isWithinPause,
  limitManualInput,
  nextScannerDeviceIndex,
  normalizeFormats,
  normalizeManualInput,
  toZxingFormats,
} from "./scanner.helpers.js";
