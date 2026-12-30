/**
 * @module scanner/scanner.helpers
 * @description Plain functions holding the scanner rules that change an outcome, testable without a browser.
 * @summary Framework-neutral helpers ported from the for-angular scanner: format normalization, numeric ZXing format
 * conversion, pause window, manual-entry limit and trim, and next-device wrapping. The module has no framework or
 * vendor import.
 */
import type { ScannerFormat } from "./components/scanner/theme.js";
import {
  DEFAULT_SCANNER_FORMATS,
  SCANNER_FORMATS,
} from "./components/scanner/theme.js";

/**
 * @description ZXing `BarcodeFormat` numeric code of each supported scanner format.
 * @summary Matches `zxing/library` 0.21.3 numeric enum values without importing the vendor enum, so the helpers stay
 * framework- and vendor-neutral at compile time.
 * @const ZXING_FORMATS
 * @memberOf module:for-react.scanner
 */
const ZXING_FORMATS: Readonly<Record<ScannerFormat, number>> = {
  qr_code: 11,
  data_matrix: 5,
  code_128: 4,
  code_39: 2,
  ean_13: 7,
  ean_8: 6,
  upc_a: 14,
  upc_e: 15,
};

/**
 * @description Normalizes the `formats` input.
 * @summary Keeps only known {@link ScannerFormat} strings, without duplicates and in the given order. An unset input,
 * or one with no known format, yields the default set (`data_matrix`, `code_128`, `qr_code`).
 * @param {readonly string[] | null | undefined} formats - Caller formats.
 * @return {ScannerFormat[]} Accepted formats.
 * @function normalizeFormats
 * @memberOf module:for-react.scanner
 */
export function normalizeFormats(
  formats: readonly string[] | null | undefined
): ScannerFormat[] {
  const known = (formats ?? []).filter(
    (format, index, list): format is ScannerFormat =>
      (SCANNER_FORMATS as readonly string[]).includes(format) &&
      list.indexOf(format) === index
  );
  return known.length ? known : [...DEFAULT_SCANNER_FORMATS];
}

/**
 * @description Converts scanner formats to numeric ZXing format codes.
 * @param {readonly ScannerFormat[]} formats - Scanner formats.
 * @return {number[]} ZXing format codes in the same order.
 * @function toZxingFormats
 * @memberOf module:for-react.scanner
 */
export function toZxingFormats(formats: readonly ScannerFormat[]): number[] {
  return formats.map((format) => ZXING_FORMATS[format]);
}

/**
 * @description Converts a numeric ZXing format code back to a scanner format.
 * @param {number | null | undefined} format - Format code reported by the decoder.
 * @return {ScannerFormat | null} The scanner format, or `null` when it is not one of the eight supported.
 * @function fromZxingFormat
 * @memberOf module:for-react.scanner
 */
export function fromZxingFormat(
  format: number | null | undefined
): ScannerFormat | null {
  const entry = (
    Object.entries(ZXING_FORMATS) as [ScannerFormat, number][]
  ).find(([, value]) => value === format);
  return entry ? entry[0] : null;
}

/**
 * @description Tells whether a read falls inside the pause that follows an emission.
 * @summary A read at `now` is ignored while less than `pauseMs` have passed since the last emission.
 * @param {number | null} lastEmittedAt - Time of the last emission, `null` when nothing was emitted.
 * @param {number} now - Time of the read.
 * @param {number} pauseMs - Length of the pause.
 * @return {boolean} True when the read must be ignored.
 * @function isWithinPause
 * @memberOf module:for-react.scanner
 */
export function isWithinPause(
  lastEmittedAt: number | null,
  now: number,
  pauseMs: number
): boolean {
  return lastEmittedAt !== null && now - lastEmittedAt < pauseMs;
}

/**
 * @description Cuts a manual entry to its maximum length.
 * @param {string} value - Typed value.
 * @param {number} maxLength - Maximum number of characters.
 * @return {string} The value with the extra characters dropped.
 * @function limitManualInput
 * @memberOf module:for-react.scanner
 */
export function limitManualInput(value: string, maxLength: number): string {
  return value.length > maxLength
    ? value.slice(0, Math.max(0, maxLength))
    : value;
}

/**
 * @description Returns the manual entry to emit.
 * @param {string} value - Typed value.
 * @return {string} The trimmed value; empty when the value is blank.
 * @function normalizeManualInput
 * @memberOf module:for-react.scanner
 */
export function normalizeManualInput(value: string): string {
  return value.trim();
}

/**
 * @description Returns the index of the device that follows the selected one.
 * @summary Wraps from the last to the first; `null` when the list has one entry or none.
 * @param {number} selectedIndex - Index of the selected device, `-1` when unknown.
 * @param {number} count - Number of devices.
 * @return {number | null} Next index, or `null` when switching changes nothing.
 * @function nextScannerDeviceIndex
 * @memberOf module:for-react.scanner
 */
export function nextScannerDeviceIndex(
  selectedIndex: number,
  count: number
): number | null {
  if (count <= 1) return null;
  return (selectedIndex + 1 + count) % count;
}
