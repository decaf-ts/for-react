/**
 * @module tests/unit/scanner-helpers.spec
 * @description Helper contract for the R31 scanner: the seven framework-neutral helpers exported by
 * `src/scanner/scanner.helpers.ts` (format normalization, numeric ZXing conversion, pause window, manual input
 * limit and trim, and next-device wrapping).
 */
import {
  fromZxingFormat,
  isWithinPause,
  limitManualInput,
  nextScannerDeviceIndex,
  normalizeFormats,
  normalizeManualInput,
  toZxingFormats,
} from "../../src/scanner/scanner.helpers";
import * as helpers from "../../src/scanner/scanner.helpers";
import {
  DEFAULT_SCANNER_FORMATS,
  SCANNER_FORMATS,
  type ScannerFormat,
} from "../../src/scanner/components/scanner/theme";

const ZXING_CODES: Record<ScannerFormat, number> = {
  qr_code: 11,
  data_matrix: 5,
  code_128: 4,
  code_39: 2,
  ean_13: 7,
  ean_8: 6,
  upc_a: 14,
  upc_e: 15,
};

describe("scanner helpers", () => {
  it("exports only the seven reference helpers", () => {
    expect(Object.keys(helpers).sort()).toEqual([
      "fromZxingFormat",
      "isWithinPause",
      "limitManualInput",
      "nextScannerDeviceIndex",
      "normalizeFormats",
      "normalizeManualInput",
      "toZxingFormats",
    ]);
    expect(Object.keys(helpers)).toHaveLength(7);
  });

  it("normalizes formats to known defaults without duplicates", () => {
    expect(normalizeFormats(undefined)).toEqual([
      "data_matrix",
      "code_128",
      "qr_code",
    ]);
    expect(normalizeFormats(null)).toEqual([...DEFAULT_SCANNER_FORMATS]);
    expect(normalizeFormats([])).toEqual([...DEFAULT_SCANNER_FORMATS]);
    expect(normalizeFormats(["unknown", "nope"])).toEqual([
      ...DEFAULT_SCANNER_FORMATS,
    ]);
    expect(
      normalizeFormats(["qr_code", "ean_13", "qr_code", "nope", "ean_13"])
    ).toEqual(["qr_code", "ean_13"]);
    expect(normalizeFormats(["nope", "upc_e", "code_39"])).toEqual([
      "upc_e",
      "code_39",
    ]);
    const result = normalizeFormats(undefined);
    expect(result).not.toBe(DEFAULT_SCANNER_FORMATS);
    result.push("qr_code");
    expect(normalizeFormats(undefined)).toEqual([
      "data_matrix",
      "code_128",
      "qr_code",
    ]);
  });

  it("converts scanner formats to zxing format codes and back", () => {
    expect(toZxingFormats(SCANNER_FORMATS)).toEqual([
      11, 5, 4, 2, 7, 6, 14, 15,
    ]);
    expect(toZxingFormats([])).toEqual([]);
    for (const format of SCANNER_FORMATS) {
      expect({
        format,
        code: toZxingFormats([format])[0],
        back: fromZxingFormat(ZXING_CODES[format]),
      }).toEqual({ format, code: ZXING_CODES[format], back: format });
    }
    for (const unsupported of [null, undefined, 0, 1, 3, 8, 9, 10, 12, 13, 16, 99]) {
      expect(fromZxingFormat(unsupported)).toBeNull();
    }
  });

  it("reports reads inside the pause window and allows after it", () => {
    expect(isWithinPause(null, 1000, 2000)).toBe(false);
    expect(isWithinPause(1000, 1000, 2000)).toBe(true);
    expect(isWithinPause(1000, 2999, 2000)).toBe(true);
    expect(isWithinPause(1000, 3000, 2000)).toBe(false);
    expect(isWithinPause(1000, 3001, 2000)).toBe(false);
    expect(isWithinPause(1000, 1000, 0)).toBe(false);
    expect(isWithinPause(1000, 999, 2000)).toBe(true);
  });

  it("limits manual input length and trims blank values", () => {
    expect(limitManualInput("abcdef", 3)).toBe("abc");
    expect(limitManualInput("abc", 3)).toBe("abc");
    expect(limitManualInput("abc", 10)).toBe("abc");
    expect(limitManualInput("abc", 0)).toBe("");
    expect(limitManualInput("abc", -2)).toBe("");
    expect(limitManualInput("", 5)).toBe("");
    expect(normalizeManualInput("  x-1 \n")).toBe("x-1");
    expect(normalizeManualInput("   ")).toBe("");
    expect(normalizeManualInput("")).toBe("");
    expect(normalizeManualInput(" 4006381333931 ")).toBe("4006381333931");
  });

  it("wraps the next device index and returns null for one or no devices", () => {
    expect(nextScannerDeviceIndex(0, 3)).toBe(1);
    expect(nextScannerDeviceIndex(1, 3)).toBe(2);
    expect(nextScannerDeviceIndex(2, 3)).toBe(0);
    expect(nextScannerDeviceIndex(-1, 3)).toBe(0);
    expect(nextScannerDeviceIndex(-1, 2)).toBe(0);
    expect(nextScannerDeviceIndex(5, 3)).toBe(0);
    expect(nextScannerDeviceIndex(0, 1)).toBeNull();
    expect(nextScannerDeviceIndex(-1, 1)).toBeNull();
    expect(nextScannerDeviceIndex(0, 0)).toBeNull();
    expect(nextScannerDeviceIndex(2, 0)).toBeNull();
  });
});
