# `@decaf-ts/for-react/scanner`

Barcode and QR code reader for Decaf React screens, exposed as the `./scanner` subpath export of
`@decaf-ts/for-react`. `DecafScanner` (`ngx-decaf-scanner`) reads codes from the device camera and
emits their raw text: format filtering, a pause after each read, camera switch, torch control, a
translated error modal and a manual-entry modal are built in. It does not parse GS1 or any payload;
the consumer receives the raw text.

The component renders its own preview `<video>` and mounts the optional framework-neutral
`@zxing/browser` core through the local lazy adapter `zxing-engine.ts`; the Angular-only zxing
wrapper package is neither declared nor imported. The entry has no CSS file and no route, page,
storage or model state. For the component API see
[`components/scanner/README.md`](./components/scanner/README.md).

## Install

```bash
npm install @decaf-ts/for-react react react-dom @ionic/react
npm install @zxing/browser@^0.1.5 @zxing/library@^0.21.3
```

`@zxing/browser` and `@zxing/library` are optional peer packages consumed only by applications
that import `./scanner`; the manifest declares them as optional peers (`peerDependencies` plus
`peerDependenciesMeta` `optional: true`) and an empty install leaves the entry loadable. The
adapter loads `@zxing/browser` lazily on the first engine start, so importing the
entry never loads the vendor and the entry stays usable without it installed (the scanner then
reports the translated `unknown` error). `/camera` never needs these packages.

## Usage

```tsx
import {
  DecafScanner,
  registerScannerComponents,
  type IScannerError,
  type ScanResult,
} from "@decaf-ts/for-react/scanner";

registerScannerComponents();

export function PackingStation() {
  return (
    <DecafScanner
      formats={["ean_13", "qr_code"]}
      pauseAfterScan={2000}
      className="max-w-md"
      onScanned={(result: ScanResult) =>
        console.log(result.text, result.format, result.source)
      }
      onFailed={(error: IScannerError) =>
        console.warn(error.reason, error.message)
      }
    />
  );
}
```

## Entry exports

The entry exports exactly fourteen runtime names: `DecafScanner`, `registerScannerComponents`,
`scannerTheme`, `DEFAULT_SCANNER_FORMATS`, `SCANNER_FORMATS`, `SCANNER_MANUAL_MAX_LENGTH`,
`SCANNER_PAUSE_AFTER_SCAN`, `fromZxingFormat`, `isWithinPause`, `limitManualInput`,
`nextScannerDeviceIndex`, `normalizeFormats`, `normalizeManualInput` and `toZxingFormats`. The
types exported alongside them are `DecafScannerProps`, `IScannerError`, `IScannerTheme`,
`ScannerErrorReason`, `ScannerFormat` and `ScanResult`. The legacy scanner aliases are removed;
`DecafScanner` is the only component name.

`registerScannerComponents()` registers `ngx-decaf-scanner` as a `display` component in
`RgxRenderingEngine`; it is idempotent for the same component and is never called as an import side
effect.

### Pure helpers

`src/scanner/scanner.helpers.ts` exports only these seven framework- and vendor-neutral helpers:

| Helper | Behaviour |
| --- | --- |
| `normalizeFormats` | Keeps known formats without duplicates in input order; unset or all-unknown yields `data_matrix`, `code_128`, `qr_code`. |
| `toZxingFormats` | Maps scanner formats to numeric ZXing `BarcodeFormat` codes (`qr_code` 11, `data_matrix` 5, `code_128` 4, `code_39` 2, `ean_13` 7, `ean_8` 6, `upc_a` 14, `upc_e` 15). |
| `fromZxingFormat` | Maps a numeric ZXing code back to a scanner format, or `null` when unsupported. |
| `isWithinPause` | True while `lastEmittedAt !== null && now - lastEmittedAt < pauseMs`. |
| `limitManualInput` | Cuts a typed value to `Math.max(0, maxLength)` characters. |
| `normalizeManualInput` | Trims the typed value. |
| `nextScannerDeviceIndex` | `null` for one device or none; otherwise `(selectedIndex + 1 + count) % count`. |

## Translations

The shipped catalogs carry a top-level `scanner` namespace with eighteen leaf keys in `en` and
`pt`: `scanner.preview`, `scanner.loading`, `scanner.actions.{switchCamera,torchOn,torchOff,close}`,
`scanner.manual.{open,title,label,placeholder,confirm,cancel}` and
`scanner.errors.{title,retry,close,permission-denied,no-camera,unknown}`.

## Gotchas (do not regress)

- `zxing-engine.ts` is the only module under `src/scanner` that names `@zxing/browser`; the vendor
  is loaded through a non-literal dynamic import with no static vendor import or compile-time vendor
  type. Real cameras, permission prompts, torch and decoding are not covered by unit tests (the
  engine is stubbed in the component spec); verify them on a device.
- The entry has no stylesheet file; the library Tailwind source scans `src/scanner/**` and the
  shipped `core.css` carries the scanner utilities.
- The timestamp pause creates no timer; the engine stops once on unmount and overlays are torn down.
- `uid` comes from `useId`, never from `Math.random`, so server and client markup agree.
- `@zxing/browser` and `@zxing/library` must be installed in the consumer before live camera
  decoding; they are optional peers and are never installed with `@decaf-ts/for-react`.

## Tests

- `tests/unit/scanner-helpers.spec.ts` - the 6 helper contracts.
- `tests/unit/scanner-theme-parity.spec.ts` - `scannerTheme` parity with the reference at `74f36f56`.
- `tests/unit/components/scanner.spec.tsx` - the 31 component contracts.
- `tests/integration/scanner-packaging.spec.ts` - the built `./scanner` packaging surface.
- `tests/integration/for-react-declaration-resolution.spec.ts` - the emitted `./scanner` declaration
target and consumer `DecafScanner` import.
