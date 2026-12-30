/**
 * @module tests/unit/barcode-theme-parity.spec
 * @description Proves the barcode component theme deep-equals the for-angular reference theme
 * entry at `../for-angular` commit `80bb2db4`.
 */
import { barcodeTheme } from "../../src/barcode/components/barcode/theme";
import { barcodeTheme as referenceBarcodeTheme } from "../../../for-angular/src/barcode/components/barcode/theme";

describe("R19 barcode theme parity with for-angular", () => {
  it("matches barcodeTheme to the for-angular reference", () => {
    expect(barcodeTheme).toEqual(referenceBarcodeTheme);
  });
});
