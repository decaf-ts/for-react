# DecafScanner (`ngx-decaf-scanner`)

Barcode and QR code reader in the `@decaf-ts/for-react/scanner` secondary entry point. It owns one
lazy scanner engine behind `zxing-engine.ts`, renders the reference root/toolbar/frame/mask/status
markup, filters reads by format, ignores reads inside the pause window, offers camera switch, torch,
a translated error modal and a manual-entry modal, and emits raw text. It composes `DecafIcon`,
`IonModal` and `IonSpinner` from the existing peers and has no component CSS file.

`registerScannerComponents()` registers `ngx-decaf-scanner` as `display` and is never called as an
import side effect. `DecafScanner` is the only component name; the scanner aliases are removed.

## Consumer API

```tsx
import {
  DecafScanner,
  registerScannerComponents,
  type IScannerError,
  type ScanResult,
} from "@decaf-ts/for-react/scanner";

registerScannerComponents();

<DecafScanner
  formats={["ean_13", "qr_code"]}
  pauseAfterScan={2000}
  showClose
  className="max-w-md"
  onScanned={(result: ScanResult) => console.log(result.text)}
  onFailed={(error: IScannerError) => console.warn(error.message)}
  onClosed={() => console.log("closed")}
/>;
```

## Props

Props are typed by `DecafScannerProps`:

| Prop | Default | Contract |
| --- | --- | --- |
| `theme` | `scannerTheme` | Consumer override merged one level deep over `scannerTheme` through `mergeTheme`. |
| `node` | `undefined` | Optional engine node handle; events are emitted through `node.emit` as well as the callbacks. |
| `formats` | unset | Accepted `ScannerFormat`s; unset accepts `data_matrix`, `code_128` and `qr_code`; unknown strings are ignored (all unknown falls back to the default set). |
| `pauseAfterScan` | `2000` | Milliseconds during which reads are ignored after an emission, based on `Date.now()` timestamps (no timer). |
| `showCropMask` | `true` | Decorative scan-area overlay; decoding still reads the whole frame. |
| `allowManualInput` | `true` | Shows the toolbar button (`scanner.manual.open`) that opens the manual-entry modal. |
| `manualMaxLength` | `256` | Maximum number of characters of a manual entry; extra characters are not accepted. |
| `showClose` | `false` | Shows a close button that emits `onClosed` / `closedEvent`. |
| `fullscreen` | `false` | `false`: fills the container width; `true`: `fixed inset-0` above the page. |
| `className` | `''` | Extra classes joined to the merged root slot. |
| `uid` | Stable `useId` | Stable identifier written to the root `data-uid` and used as the modal id prefix; never random during render. |
| `locale` | `''` | Optional locale identifier forwarded to `useRgxBase`. |
| `refreshing` | `false` | Shared component refresh-state flag. |
| `enableDarkMode` | `true` | Follows the media service color scheme through `useRgxBase`; when false the `dcf-palette-dark` class is ignored. |
| `onScanned` | `undefined` | Receives `{ text, format, source }`; camera reads carry their format, manual entries carry `format: null`. |
| `onFailed` | `undefined` | Receives `{ reason, message }`; `message` is the translated `scanner.errors.<reason>`. |
| `onClosed` | `undefined` | Fires when the close button is activated. |

## Outputs

The Angular outputs `scannedEvent`, `failedEvent` and `closedEvent` become the `onScanned`, `onFailed`
and `onClosed` callbacks plus `node.emit` with the original event names:

| Output | Callback | Node event | Payload |
| --- | --- | --- | --- |
| `scannedEvent` | `onScanned` | `scannedEvent` | `ScanResult` `{ text, format, source }`; manual entries carry `format: null` and `source: 'manual'`. |
| `failedEvent` | `onFailed` | `failedEvent` | `IScannerError` `{ reason, message }` with `reason` in `permission-denied`, `no-camera`, `unknown`. |
| `closedEvent` | `onClosed` | `closedEvent` | no payload. |

`ScannerFormat`: `qr_code`, `data_matrix`, `code_128`, `code_39`, `ean_13`, `ean_8`, `upc_a`, `upc_e`.

## Helpers

`src/scanner/scanner.helpers.ts` exports seven framework-neutral helpers: `normalizeFormats`,
`toZxingFormats`, `fromZxingFormat`, `isWithinPause`, `limitManualInput`, `normalizeManualInput`
and `nextScannerDeviceIndex`. See the entry README for their contracts.

## States

- **Starting**: the preview `<video>` renders and the engine starts once; a `role="status"`
  `aria-busy="true"` region named by the translated `scanner.loading` shows the `IonSpinner`
  (`name="crescent"`, `aria-hidden="true"`) and an `sr-only` loading text until permission is true.
- **Active**: permission true hides the status region; accepted reads outside the pause window emit
  `{ text, format, source: 'camera' }`.
- **Error**: the preview and status region are removed, the error `IonModal` opens with
  `scanner.errors.title` and `scanner.errors.<reason>`, and the failure is emitted. Closing the
  modal keeps the error state; the manual toolbar stays usable. `Try again` closes the modal, clears
  error/permission/torch/torchCompatible/devices/selectedDevice and starts the engine again; it is
  hidden for `no-camera`.
- **Manual entry**: `openManual` records the opener, clears the value and opens the manual
  `IonModal` with a focused input, a blank-disabled Confirm and Cancel.

## Engine adapter

`src/scanner/zxing-engine.ts` is the only module naming `@zxing/browser`. It loads the vendor through
a non-literal dynamic import, exposes local structural types (`IScannerEngineOptions`,
`IScannerEngine`, `IScannerControls`, `IScannerCode`, `IScannerEngineCallbacks`) and the default
engine factory. It starts `BrowserMultiFormatReader` with `DecodeHintType.POSSIBLE_FORMATS` from the
converted formats and `decodeFromVideoDevice` with `previewFitMode="cover"`, lists cameras with
`BrowserCodeReader.listVideoInputDevices()`, detects torch compatibility from the active track and
toggles the torch through the vendor controls or track constraints, and stops/cleans the stream on
`stop()`. Start failures map to `permission-denied` (permission refusal), `no-camera` (missing
camera or list failure) and `unknown` (any other error). Consumers install
`@zxing/browser@^0.1.5` and `@zxing/library@^0.21.3`; the component spec replaces the adapter with
`tests/unit/scanner/zxing-engine.stub.ts`.

## Error flows

`permission-denied` comes from a refused permission response; `no-camera` from an empty camera list
or `camerasNotFound`; `unknown` from a scan error or a read whose accessors throw. Every failure
stops the engine, stores the reason, sets permission false on `permission-denied`, clears the torch,
emits `{ reason, message }` through `onFailed` and `node.emit('failedEvent', payload)`, hides the
preview and opens the error modal.

## Manual entry

`allowManualInput` shows the `scanner.manual.open` button. Opening the modal focuses the input and
moves focus into the modal; Confirm or Enter trims with `normalizeManualInput`, ignores a blank
value, emits `{ text, format: null, source: 'manual' }` through `onScanned` and
`node.emit('scannedEvent', payload)`, clears and closes. Cancel or the backdrop closes, clears and
emits nothing. No camera read is emitted while the manual modal is open. Input beyond
`manualMaxLength` (default 256) is not accepted. Closing a modal returns focus to the opener.

## Theme

`scannerTheme` in `theme.ts` is the type-only theme map with the twenty slots `root`,
`rootFullscreen`, `toolbar`, `iconButton`, `textButton`, `frame`, `preview`, `mask`, `maskArea`,
`status`, `spinner`, `srOnly`, `dialog`, `dialogTitle`, `dialogText`, `dialogActions`,
`primaryButton`, `secondaryButton`, `inputLabel` and `input`, copied byte for byte from the
for-angular reference; every colour utility has a matching `dark:` utility. Override one or more
slots through `theme`. The root carries `dcf-palette-dark` while the media service reports dark and
`enableDarkMode` is not false. There is no component CSS file.

## Accessibility

The toolbar is a `role="toolbar"` named by the translated `scanner.preview`. Icon-only buttons carry
a translated `aria-label`, no visible text, a control-height class (`size-(--dcf-control-height)`
or `min-h-(--dcf-control-height)`) and no `.dcf-touch-target`; the manual button has text and a
control-height class. The torch button carries `aria-pressed` and swaps `ti-bolt` / `ti-bolt-off` and
the `torchOn` / `torchOff` label. The preview `<video>` is `muted`, `autoPlay`, `playsInline` and
named by `scanner.preview`; the status region is named by `scanner.loading` with an `sr-only` text.
Modals move focus to the manual input or the error close button and return it to the opener; icon
only actions are keyboard operable and Escape/backdrop dismissal follows Ionic.

## Catalog keys

Translations live under the top-level `scanner` namespace in the shipped `en` and `pt` catalogs:
`scanner.preview`, `scanner.loading`, `scanner.actions.{switchCamera,torchOn,torchOff,close}`,
`scanner.manual.{open,title,label,placeholder,confirm,cancel}` and
`scanner.errors.{title,retry,close,permission-denied,no-camera,unknown}`.

## Gotchas (do not regress)

1. Real cameras, permission prompts, torch and decoding are not covered by unit tests; the specs
   replace `zxing-engine.ts` with a test double. Verify on a device.
2. The entry never statically imports `@zxing/browser`; only `zxing-engine.ts` may name the vendor.
   Consumers must install `@zxing/browser` and `@zxing/library`.
3. The pause is timestamp based and creates no timer; unmount stops the engine once, tears down
   presented overlays and stays safe under `StrictMode` and on the server.
4. `uid` must come from `useId`, never `Math.random`, so server and client markup agree.
5. The component spec replaces the Ionic overlays with a deterministic double whose modal body renders
   on `ionMount`; the spec dispatches it because jsdom never presents an overlay.
6. No HTML string sink is introduced; all markup is JSX.
7. The manifest declares the dual ESM+CJS `./scanner` export and the optional `@zxing/browser` /
   `@zxing/library` peers; the library Tailwind source scans `src/scanner/**` and the shipped
   `core.css` carries the scanner utilities.

## Testing

Specs: `tests/unit/components/scanner.spec.tsx` (31 contracts),
`tests/unit/scanner-helpers.spec.ts` (6 helpers), `tests/unit/scanner-theme-parity.spec.ts`
(2 parity contracts) and `tests/unit/scanner/zxing-engine.stub.ts` (engine test double).

Stories: `DecafScanner.stories.tsx` (`Default`, `RetailFormats`, `WithClose`, `Minimal`,
`ShortManualEntry`, `Fullscreen`, `DarkMode`, `ThemeOverride`).
