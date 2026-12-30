# Scanner

**Approved**: 2026-12-30 - user: "Plan R31 scanner entry (new `./scanner`) using the current for-angular reference in a dedicated `workdocs/ai/specs/features/scanner/` folder. Owner authorizes up to three concurrent component rows; graph/builders excluded; page features deferred. Other agents work uncommitted on the shared tree; preserve every unrelated file, do not run heavy global gates or edit shared files. Assess Angular-exclusive library dependencies: if a library needed is Angular-exclusive with no framework-neutral core, explicitly exclude the affected component/capability and document why without substitutes; note policy mappings if they exist. Define exact ownership, slices, fixed tests and integration boundaries. Work IN PLACE in the current checkout (no worktree). No implementation, commit, push, install, worktree, subagents or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R31 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `74f36f56` (`DECAF-26_newForAngular`; `src/scanner/` is unchanged
from the roadmap pin `b618a724` and the scanner catalog keys are unchanged through HEAD
`74f36f562e7ed76230725ea867f045b682b91eb7` - `evidence/reference-delta.md`).

**Dependency determination:** no exclusion and no capability dropped. The reference `DcfScannerComponent` imports Angular
framework modules (`@angular/core`, `@angular/common`), `@ngx-translate/core`, `IonModal`/`IonSpinner` from
`@ionic/angular`, for-angular helpers (`DcfTranslatePipe`, `Dynamic`, `generateRandomValue`, `NgxMediaService`,
`AngularEngineKeys`, `IDecafComponent`), type-only `UIFunctionLike` from `@decaf-ts/ui-decorators` and type-only
`OverlayEventDetail` from `@ionic/core/components`, plus the ZXing family: `ZXingScannerModule` and type
`ZXingScannerComponent` from `@zxing/ngx-scanner` and `BarcodeFormat`/`Result` from `@zxing/library`. `@zxing/ngx-scanner`
is an Angular-exclusive wrapper over the framework-neutral `@zxing/browser` core (`BrowserMultiFormatReader`/
`BrowserCodeReader` with `decodeFromVideoDevice`, `listVideoInputDevices`, `IScannerControls.stop`/`switchTorch`, and
the re-exported `BarcodeFormat`), whose peer is `@zxing/library` `^0.21.3`; `scanner.helpers.ts` and `theme.ts` hold
all rules except camera-stream wiring. The framework-neutral core exists, so scanner is ported rather than excluded:
POLICY P2 allows the entry vendor to differ (`@zxing/browser` instead of the Angular wrapper; heavy vendor loads
lazily) and P3 makes it an optional peer of this entry. `@zxing/ngx-scanner` is not declared or imported. The adapter
`src/scanner/zxing-engine.ts` is the only module naming the vendor, loads `@zxing/browser` through a non-literal dynamic
import and exposes local types, so the entry compiles, builds and tests without the vendor installed; consumers install
`@zxing/browser@^0.1.5` and `@zxing/library@^0.21.3` when importing `./scanner`. The two Angular template elements map
through POLICY I3 row `R30, R31` (scanner: modal, spinner) and AD-014 to `IonModal` and `IonSpinner` from the existing
required peer `@ionic/react` (`>=9.1 <10`), already used by `DecafModal`/`DecafEmptyState`. The React port uses the
shipped `useRgxBase`, `useTranslate`, `mergeTheme`, `ThemeOverride`, `ReactEngineKeys.DARK_PALETTE_CLASS`, `DecafIcon`,
`useId`, effects/state and `RgxRenderingEngine.registerComponent`. No affected component or capability is excluded and
no substitute library is introduced.

## Problem

`@decaf-ts/for-react` has no scanner entry at all. An application that needs to read barcodes and QR codes from the
device camera and receive their raw text has to write its own camera stream, format filtering, pause-after-read,
permission/no-camera/decoder error handling, camera switching, torch control and manual-entry fallback; there is no
`./scanner` subpath export, no `ngx-decaf-scanner` registration, no `scanner.*` catalog entries in either shipped
language, and no scanner helper, engine adapter, theme, component, story or spec in this checkout. The current
for-angular library ships all of that in `src/scanner/` (one component, seven pure helpers, theme/constants with 20 class
slots, three catalog translations groups and one story set), and for-react's R02 catalog copy did not include the
`src/assets/i18n` scanner section. R13-R15 do not touch any scanner path, and no other row owns scanner behavior; the
row is blocked by nothing outside itself.

The people who pay are every consumer that would otherwise duplicate camera permission handling, code decoding,
format validation, pause throttling and error dialogs; point-of-sale and warehouse screens that need camera switch,
torch and manual entry; assistive-technology users who need named toolbar actions, status regions, modal focus return
and keyboard submission; dark-palette users; and R33 when it rebuilds the demo and would otherwise carry an entry with
no documented or translated scanner contract.

When this ships, `@decaf-ts/for-react/scanner` exports the reference `DecafScanner` function component
(`ngx-decaf-scanner`) with the reference props, defaults and output payloads, the seven pure helpers, the byte-equal
`scannerTheme` and constants, an explicit idempotent `registerScannerComponents()`, and the shipped `scanner.*` catalog
keys in both languages; it owns one lazy `@zxing/browser` engine behind a local adapter, stops it on unmount, maps every
scanner failure to a translated reason, suppresses camera reads while manual entry is open, and never imports an
Angular package or `@zxing/ngx-scanner`.

## Shape

This reuses the R02 `useRgxBase` and `useTranslate`, the R01 `mergeTheme` / `ThemeOverride` and
`RgxRenderingEngine.registerComponent`, the R05 Tailwind theme and tokens, the R06 `DecafIcon` and Ionic peer
(`@ionic/react`), the R02 i18n loader/catalogs and the `decaf-react-component` component pattern; it duplicates none of
them. The rules that change an outcome (format normalization, zxing format conversion, pause window, manual input
limits, device index wrapping, camera-read acceptance, error reason mapping, modal focus and pause/suppression) live in
`scanner.helpers.ts` and `DecafScanner.tsx`, reachable by Jest through jsdom and React Testing Library with a stub
engine replacing `zxing-engine.ts`.

The path:

1. input: `<DecafScanner ... />` renders `DecafScanner.tsx` (door 2), which merges `scannerTheme` (door 1) through
   `mergeTheme` (exists), resolves translations through `useTranslate` (exists) and the dark palette through
   `useRgxBase` (exists), and renders the reference root/toolbar/frame/mask/status markup with `DecafIcon` (exists) and
   `IonModal`/`IonSpinner` from `@ionic/react` (exists, POLICY I3)
2. `DecafScanner.tsx` (door 2) renders the preview `<video>` and mounts the scanner engine from `zxing-engine.ts`
   (door 3) with the converted formats, selected device, torch state and `previewFitMode="cover"`; the adapter owns the
   stream and decoder, never the component
3. `zxing-engine.ts` (door 3) is the only module that names `@zxing/browser`; it lazily imports `BrowserMultiFormatReader`
   and `BarcodeFormat` through a non-literal dynamic import, starts `decodeFromVideoDevice`, lists cameras with
   `listVideoInputDevices`, drives the torch through the active track constraints/controls and forwards the reference
   events (permission response, cameras found/not found, scan complete, scan error, torch compatible) to the component;
   `scanner.helpers.ts` (door 1) supplies the pure format, pause, manual and device rules
4. reads reach `handleScanComplete`: a read with text, an accepted format, no error, the manual modal closed and outside
   the `pauseAfterScan` window emits `{ text, format, source: 'camera' }` through `onScanned` and
   `node.emit('scannedEvent', payload)` (exists); manual confirmation emits `{ text, format: null, source: 'manual' }`
   the same way; failure starts `fail(reason)`, which stops the engine, resolves `scanner.errors.<reason>`, emits
   `onFailed` plus `node.emit('failedEvent', payload)` and opens the error modal
5. `public-api.ts`, `index.ts` and `register-scanner.ts` (door 4) export the fourteen runtime names and documented types,
   and `registerScannerComponents()` calls
   `RgxRenderingEngine.registerComponent('ngx-decaf-scanner', DecafScanner, { kind: 'display' })` (exists) with no
   import side effect
6. out: the shipped catalogs gain the `scanner` namespace (door 5); `package.json` declares the dual ESM+CJS `./scanner`
   export and the optional `@zxing/browser`/`@zxing/library` peers, and `tests/integration/scanner-packaging.spec.ts`
   proves the built ESM/CJS surface, root isolation and absence of `@zxing/ngx-scanner`/Angular resolution (door 5);
   `src/tailwind.lib.css` scans `src/scanner/**` and `src/assets/core.css` is regenerated so the shipped stylesheet
   carries the scanner utilities (door 5); the declaration-resolution guard covers `./scanner` (door 5)

```mermaid
flowchart TD
    A["DecafScanner (door 2)"] --> B["useRgxBase + useTranslate (exists)"]
    A --> C["scanner.helpers.ts (door 1)"]
    A --> D["theme.ts scannerTheme + types (door 1)"]
    A --> E["mergeTheme + ReactEngineKeys (exists)"]
    A --> F["DecafIcon + IonModal + IonSpinner (exists, POLICY I3)"]
    A --> G["zxing-engine.ts lazy adapter (door 3)"]
    G --> H["@zxing/browser core (door 3)"]
    A --> I["public-api.ts + register-scanner.ts (door 4)"]
    I --> J["RgxRenderingEngine.registerComponent (exists)"]
    A --> K["en.json + pt.json scanner.* keys (door 5)"]
    L["package.json export + optional peers + tailwind source + packaging spec (door 5)"] --> I
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "scanner" does not exist in for-react; now a new `./scanner` entry ports the for-angular scanner contract (camera code reading, format filtering, pause, camera switch, torch, error modal, manual entry) with the reference helper/theme/type surface and a lazy framework-neutral zxing adapter |
| engine | no engine module changes; `RgxRenderingEngine.registerComponent` and `RgxComponentRegistry` (exists) register `ngx-decaf-scanner` as `display` from `registerScannerComponents()` |
| hooks | `useRgxBase` and `useTranslate` (exists) are reused unchanged; the component uses React effect/state/`useId` hooks for the engine lifecycle and stable ids |
| components | new `src/scanner/` entry with `components/scanner/{DecafScanner.tsx,theme.ts,README.md,DecafScanner.stories.tsx}`, `scanner.helpers.ts`, `zxing-engine.ts`, `register-scanner.ts`, `public-api.ts`, `index.ts` and `README.md` |
| stored data | nothing persisted; no storage key, model or migration; the shipped catalogs gain only the `scanner` namespace (18 keys per language) |
| readers | `src/lib/i18n/data/{en,pt}.json` (scanner keys), `package.json` (`./scanner` export + optional zxing peers), `src/tailwind.lib.css` (`@source`), `src/assets/core.css` (regenerated), `tests/integration/for-react-declaration-resolution.spec.ts` (scanner declaration probe), new scanner specs and docs |

Data: none - the scanner keeps no stored state; the active camera stream and decoder live in engine memory and are
released on stop/unmount; emitted results are returned to the caller; nothing is persisted, migrated or backfilled.

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> starting : mount or Try again starts the engine
    starting --> active : permission granted
    starting --> error : permission refused, no camera or engine error
    active --> active : accepted read outside pause window emits scanned
    active --> idle : unmount stops the engine
    error --> starting : Try again (absent for no-camera)
    error --> error : close modal keeps the error state
    error --> idle : unmount stops the engine
```

## Surface

None - no HTTP route. The exported TypeScript surface of the `./scanner` subpath (component, registration, helpers,
theme constants and types) is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Helpers, theme, types and constants | `src/scanner/scanner.helpers.ts` exports exactly `normalizeFormats(formats: readonly string[] \| null \| undefined): ScannerFormat[]` (known formats only, no duplicates, input order; unset or all-unknown -> `['data_matrix','code_128','qr_code']`), `toZxingFormats(formats: readonly ScannerFormat[]): number[]` (ZXing `BarcodeFormat` numeric codes: `qr_code` 11, `data_matrix` 5, `code_128` 4, `code_39` 2, `ean_13` 7, `ean_8` 6, `upc_a` 14, `upc_e` 15), `fromZxingFormat(format: number \| null \| undefined): ScannerFormat \| null` (`null` for any other code), `isWithinPause(lastEmittedAt: number \| null, now: number, pauseMs: number): boolean` (`lastEmittedAt !== null && now - lastEmittedAt < pauseMs`), `limitManualInput(value: string, maxLength: number): string` (slice to `Math.max(0, maxLength)`), `normalizeManualInput(value: string): string` (trim), `nextScannerDeviceIndex(selectedIndex: number, count: number): number \| null` (`count <= 1` -> `null`, else `(selectedIndex + 1 + count) % count`), with no framework or vendor import; `src/scanner/components/scanner/theme.ts` exports `ScannerFormat = 'qr_code' \| 'data_matrix' \| 'code_128' \| 'code_39' \| 'ean_13' \| 'ean_8' \| 'upc_a' \| 'upc_e'`, `ScanResult { text; format: ScannerFormat \| null; source: 'camera' \| 'manual' }`, `ScannerErrorReason = 'permission-denied' \| 'no-camera' \| 'unknown'`, `IScannerError { readonly reason; readonly message }`, `SCANNER_FORMATS` (that order), `DEFAULT_SCANNER_FORMATS = ['data_matrix','code_128','qr_code']`, `SCANNER_PAUSE_AFTER_SCAN = 2000`, `SCANNER_MANUAL_MAX_LENGTH = 256`, `IScannerTheme` with the 20 slots `root`, `rootFullscreen`, `toolbar`, `iconButton`, `textButton`, `frame`, `preview`, `mask`, `maskArea`, `status`, `spinner`, `srOnly`, `dialog`, `dialogTitle`, `dialogText`, `dialogActions`, `primaryButton`, `secondaryButton`, `inputLabel`, `input`, and `scannerTheme` `as const satisfies IScannerTheme` byte-equal to for-angular `74f36f56`; `theme.ts` contains only `import type` lines; no CSS file is added | Inline helper functions or theme strings inside `DecafScanner.tsx`, importing `BarcodeFormat` from `@zxing/library` in helpers, adding a third-party scanner helper, or excluding the entry because the Angular wrapper is Angular-exclusive: the reference helpers/theme are the behaviour source (POLICY Sources of truth), their pure core is framework-neutral, the numeric codes match the pinned `@zxing/library` 0.21.3 enum, and the framework-neutral `@zxing/browser` core exists (Fork A) |
| 2. Component folder, props and markup | `src/scanner/components/scanner/{DecafScanner.tsx,theme.ts,README.md,DecafScanner.stories.tsx}`: `DecafScannerProps` keeps the reference input names/defaults (`theme?: ThemeOverride<IScannerTheme>`, `node?: IRgxNode`, `formats?: readonly string[]`, `pauseAfterScan?: number` `2000`, `showCropMask?: boolean` `true`, `allowManualInput?: boolean` `true`, `manualMaxLength?: number` `256`, `showClose?: boolean` `false`, `fullscreen?: boolean` `false`, `className?: string` `''`, `uid?: string` stable `useId` fallback, `locale?: string` `''`, `refreshing?: boolean` `false`, `enableDarkMode?: boolean` `true`, `onScanned?: (result: ScanResult) => void`, `onFailed?: (error: IScannerError) => void`, `onClosed?: () => void`); React 19 function component with no `forwardRef`, no imperative handle (the reference exposes none), `StrictMode` and SSR safe; root `div` holds `mergeTheme(scannerTheme, theme).root` or `.rootFullscreen` when `fullscreen`, plus `className`, `dcf-palette-dark` while dark and `enableDarkMode` is not false, `data-uid`; toolbar `div` `role="toolbar"` `aria-label` translated `scanner.preview` with `data-action="switch-camera"` button (DecafIcon `ti-camera-rotate`, translated `scanner.actions.switchCamera`, disabled when `devices.length <= 1` or error), `data-action="torch"` button (DecafIcon `ti-bolt`/`ti-bolt-off`, `aria-pressed`, translated `scanner.actions.torchOn`/`scanner.actions.torchOff`, disabled while `torchCompatible !== true` or error), `data-action="manual"` button (DecafIcon `ti-keyboard`, translated `scanner.manual.open`) only when `allowManualInput`, `data-action="close"` button (DecafIcon `ti-x`, translated `scanner.actions.close`) only when `showClose`; frame `div` with `theme.frame` and a `<video>` with `theme.preview` plus `object-cover`, `muted`, `autoPlay`, `playsInline`, translated `aria-label` `scanner.preview` while no error; mask `div` with `theme.mask`/`theme.maskArea` (`aria-hidden="true"`, `pointer-events-none`, no preview inside) when `showCropMask`; status `div` `role="status"` `aria-busy="true"` `aria-label` translated `scanner.loading`, `IonSpinner name="crescent" aria-hidden="true"` and `sr-only` translated text until permission true; error and manual modals are `IonModal` (backdrop dismiss, presented/dismiss events) with the reference `data-modal`, `data-action`, translated labels and ids prefixed by `uid`; whose `uid` fallback, error modal and manual dialog markup are in door 2; stories Default, RetailFormats, WithClose, Minimal, ShortManualEntry, Fullscreen, DarkMode, ThemeOverride; README documents props, outputs, helpers, theme slots, accessibility, i18n, vendor boundary and gotchas | Rewriting an old component in place, adding Angular template-ref members or an imperative handle the reference does not have, using different prop/output names, or keeping a component CSS file: AD-015, W6, C1, C2, C6, C9, E8 and the reference member surface allow one name and these props/outputs (Fork B); the component folder follows the repository `decaf-react-component` pattern instead of the reference flat folder |
| 3. Engine boundary, device lifecycle and scanner rules | `src/scanner/zxing-engine.ts` is the only module that names `@zxing/browser`; exports types `IScannerCode { getText(): string; getBarcodeFormat(): number }`, `IScannerControls { stop(): void; switchTorch?(onOff: boolean): Promise<void> }`, `IScannerEngineCallbacks { onPermissionResponse(granted: boolean): void; onCamerasFound(devices: MediaDeviceInfo[]): void; onCamerasNotFound(): void; onScanComplete(result: IScannerCode \| null \| undefined): void; onScanError(error: unknown): void; onTorchCompatible(compatible: boolean \| undefined): void }`, `IScannerEngineOptions { video: HTMLVideoElement; formats: readonly number[]; device?: MediaDeviceInfo; torch: boolean; previewFitMode: 'cover'; callbacks: IScannerEngineCallbacks }`, `IScannerEngine { start(options: IScannerEngineOptions): Promise<IScannerControls> }`, and a default engine factory (`createScannerEngine()` / `startScannerEngine(options)`) that lazily loads `@zxing/browser` through a non-literal dynamic import (no static vendor import, no compile-time vendor type), uses `BrowserMultiFormatReader` with `DecodeHintType.POSSIBLE_FORMATS` from the converted formats, `BrowserCodeReader.listVideoInputDevices()` for cameras, `decodeFromVideoDevice(deviceId, video, callback)` for decoding, reads torch capability from the active track capabilities and toggles through the controls/track constraints, maps start failures (permission refusal -> `onPermissionResponse(false)`, no device/list failure -> `onCamerasNotFound`, other errors -> `onScanError`) and stops/cleans the stream on `stop()`; component rules: mount starts the engine once; open manual modal suppresses camera reads; `handleScanComplete` (ignores absent/destroyed/error/manual-open; tries `getText()`/`fromZxingFormat(getBarcodeFormat())`, throw -> `fail('unknown')`; ignores empty text or unaccepted format; timestamp `pauseAfterScan` -> emits `{ text, format, source: 'camera' }`); permission false -> `fail('permission-denied')`; camerasFound empty/camerasNotFound -> `fail('no-camera')`; camerasFound selects first device; switch cycles via `nextScannerDeviceIndex`, resets torch, disabled with 0/1; torchCompatible false clears torch; toggle torch only when compatible; `fail(reason)` stops engine, stores reason, sets permission false on permission-denied, clears torch, resolves translated `scanner.errors.<reason>` (fallback key), emits `onFailed` + `node.emit('failedEvent', payload)`, records focus opener and opens error modal; Try again closes modal, clears error/permission/torch/torchCompatible/devices/selectedDevice and starts the engine again; close/backdrop of error modal keeps errorReason and preview hidden while manual toolbar stays usable; manual open records opener, clears value and opens; input limited by `limitManualInput`; Confirm/Enter trims with `normalizeManualInput`, ignores blank, emits `{ text, format: null, source: 'manual' }` through `onScanned` + `node.emit('scannedEvent', payload)`, clears and closes; Cancel/backdrop clears and emits nothing; focus moves into the open modal and returns to the opener on close; on unmount stops the engine once, tears down any presented overlay and leaves no timer of its own; `onScanned`/`onFailed`/`onClosed` plus original `node.emit` names (`scannedEvent`, `failedEvent`, `closedEvent`) follow E8 | Making component props the engine or static-importing `@zxing/browser` into the component, keeping the Angular `@zxing/ngx-scanner` wrapper or excluding scanner, throwing on a failed read, using `Math.random` for `uid`, rendering a timer or leaking the stream in `StrictMode`, or hard-coding English messages: the reference README/spec and POLICY C6/C9/E8/C7/P2/P3 require the adapter boundary, cleanup, deterministic mapping, lazy vendor and translated messages (Fork A and Fork B) |
| 4. Entry surface, types and explicit registration | `src/scanner/public-api.ts` exports exactly fourteen runtime names `DecafScanner`, `registerScannerComponents`, `scannerTheme`, `DEFAULT_SCANNER_FORMATS`, `SCANNER_FORMATS`, `SCANNER_MANUAL_MAX_LENGTH`, `SCANNER_PAUSE_AFTER_SCAN`, `fromZxingFormat`, `isWithinPause`, `limitManualInput`, `nextScannerDeviceIndex`, `normalizeFormats`, `normalizeManualInput`, `toZxingFormats`, plus types `IScannerError`, `IScannerTheme`, `ScannerErrorReason`, `ScannerFormat`, `ScanResult`, `DecafScannerProps`; `src/scanner/register-scanner.ts` exports `registerScannerComponents(): void` calling `RgxRenderingEngine.registerComponent('ngx-decaf-scanner', DecafScanner, { kind: 'display' })` (idempotent for the same component, never called at import); `src/scanner/index.ts` carries the namespace JSDoc and re-exports `public-api.ts`; `IScannerCode`, `IScannerControls`, `IScannerEngineCallbacks`, `IScannerEngineOptions` and `IScannerEngine` stay internal to `zxing-engine.ts`; no `ScannerComponent`/`RgxScanner`/`Scanner` alias; no `@zxing/ngx-scanner`, `@angular/*`, `@ionic/angular` or static `@zxing/browser` import in `src/scanner`; `@ionic/react` `IonModal`/`IonSpinner` is the existing required peer (AD-014) | Exporting extra helper, engine or alias names, registering `ngx-decaf-scanner` from `src/lib/components/register-defaults.ts` or at import time, or importing the vendor statically: W6, E2/E3 and POLICY I3/P2/P3 give the entry its own explicit register function, keep `@ionic/react` as the mapped peer and keep `register-defaults.ts` (W3) untouched (Fork D) |
| 5. Catalog, packaging, styles and shared-file boundary | `src/lib/i18n/data/en.json` and `pt.json` gain only the top-level `scanner` namespace copied verbatim from for-angular `src/assets/i18n/en.json` and `pt.json` (`preview`, `loading`, `actions.{switchCamera,torchOn,torchOff,close}`, `manual.{open,title,label,placeholder,confirm,cancel}`, `errors.{title,retry,close,permission-denied,no-camera,unknown}`; no `camera` change); `package.json` gains `exports["./scanner"]` with `import.types` `./lib/types/scanner/index.d.mts`, `import.default` `./lib/esm/scanner/index.js`, `require.types` `./lib/types/scanner/index.d.cts`, `require.default` `./lib/cjs/scanner/index.cjs` and `default` `./lib/esm/scanner/index.js` (no `./scanner/styles.css`), and declares `@zxing/browser` `^0.1.5` and `@zxing/library` `^0.21.3` under `peerDependencies` with `peerDependenciesMeta` `optional: true` (no `@zxing/ngx-scanner`, no `dependencies`/devDependencies, no lockfile change); `src/tailwind.lib.css` gains `@source "./scanner/**/*.{ts,tsx}";` and `src/assets/core.css` is regenerated with `npm run build:lib-css`; `tests/integration/for-react-declaration-resolution.spec.ts` adds the scanner declaration file, consumer import and `DecafScanner` symbol; `tests/unit/scanner-helpers.spec.ts`, `tests/unit/components/scanner.spec.tsx`, `tests/unit/scanner-theme-parity.spec.ts`, `tests/unit/scanner/zxing-engine.stub.ts` and `tests/integration/scanner-packaging.spec.ts` are created; all shared edits land in the final commit on top of the branch tip preserving concurrent rows' lines; no `demo/**` file is edited (page features defer to R33) | Editing no catalog (visible strings fall back to keys), shipping a scanner CSS file or `./scanner/styles.css`, resolving scanner from the package root or registering it in the root surface, declaring `@zxing/ngx-scanner`, installing the vendor in this run, or rebuilding the demo page: C1/C2/C4/C7, P2/P3 and the zero-setup stylesheet contract require the catalog keys, Tailwind source, dual export and optional peer declarations; R33 owns the demo and page features are deferred (Fork C and Fork E) |

- Nothing else in this change is hard to reverse

## Criteria

### S1: Helpers, theme, translations and styles (P1)

**Acceptance Criteria**

1. The `src/scanner/scanner.helpers.ts` module SHALL export exactly `fromZxingFormat`, `isWithinPause`,
   `limitManualInput`, `nextScannerDeviceIndex`, `normalizeFormats`, `normalizeManualInput` and `toZxingFormats` with the
   reference behaviour: `normalizeFormats` keeps known formats without duplicates in input order and returns
   `['data_matrix', 'code_128', 'qr_code']` for unset or all-unknown input; `toZxingFormats` maps to the ZXing codes
   `qr_code` 11, `data_matrix` 5, `code_128` 4, `code_39` 2, `ean_13` 7, `ean_8` 6, `upc_a` 14, `upc_e` 15;
   `fromZxingFormat` returns the matching format or `null`; `isWithinPause` is true while
   `lastEmittedAt !== null && now - lastEmittedAt < pauseMs`; `limitManualInput` slices at `Math.max(0, maxLength)`;
   `normalizeManualInput` trims; `nextScannerDeviceIndex` returns `null` for one or zero devices and otherwise
   `(selectedIndex + 1 + count) % count`; the module SHALL contain no framework or vendor import.
2. The `src/scanner/components/scanner/theme.ts` module SHALL export `ScannerFormat`, `ScanResult`,
   `ScannerErrorReason`, `IScannerError`, `SCANNER_FORMATS` in the order `qr_code`, `data_matrix`, `code_128`,
   `code_39`, `ean_13`, `ean_8`, `upc_a`, `upc_e`, `DEFAULT_SCANNER_FORMATS` as `data_matrix`, `code_128`, `qr_code`,
   `SCANNER_PAUSE_AFTER_SCAN = 2000`, `SCANNER_MANUAL_MAX_LENGTH = 256`, `IScannerTheme` with the twenty slots `root`,
   `rootFullscreen`, `toolbar`, `iconButton`, `textButton`, `frame`, `preview`, `mask`, `maskArea`, `status`, `spinner`,
   `srOnly`, `dialog`, `dialogTitle`, `dialogText`, `dialogActions`, `primaryButton`, `secondaryButton`, `inputLabel`,
   `input`, and `scannerTheme` byte-equal to for-angular `74f36f56`; the module SHALL contain only `import type` lines.
3. The shipped catalogs `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` SHALL include a top-level `scanner`
   object copied verbatim from for-angular `src/assets/i18n/en.json` and `pt.json` with the key set `preview`, `loading`,
   `actions.switchCamera`, `actions.torchOn`, `actions.torchOff`, `actions.close`, `manual.open`, `manual.title`,
   `manual.label`, `manual.placeholder`, `manual.confirm`, `manual.cancel`, `errors.title`, `errors.retry`,
   `errors.close`, `errors.permission-denied`, `errors.no-camera` and `errors.unknown`; this row SHALL change no other
   catalog key.
4. The `scannerTheme` map SHALL carry a matching `dark:` utility for every colour utility, no component `.css` file SHALL
   be added under `src/scanner`, `src/tailwind.lib.css` SHALL declare `@source "./scanner/**/*.{ts,tsx}";`, and
   `src/assets/core.css` SHALL be regenerated with `npm run build-lib-css` so the shipped stylesheet contains the
   scanner utilities.

### S2: `DecafScanner` component, engine boundary and entry surface (P1)

**Acceptance Criteria**

5. The `src/scanner/components/scanner/` folder SHALL contain `DecafScanner.tsx`, `theme.ts`, `README.md` and
   `DecafScanner.stories.tsx`; the stories SHALL export Default, RetailFormats, WithClose, Minimal, ShortManualEntry,
   Fullscreen, DarkMode and ThemeOverride; the component README and `src/scanner/README.md` SHALL document the props,
   outputs, helpers, theme slots, accessibility, catalog keys, lazy vendor boundary and gotchas.
6. The `DecafScanner` component SHALL be a React 19 function component with no `forwardRef` and no imperative handle,
   accepting `theme`, `node`, `formats`, `pauseAfterScan`, `showCropMask`, `allowManualInput`, `manualMaxLength`,
   `showClose`, `fullscreen`, `className`, `uid`, `locale`, `refreshing`, `enableDarkMode`, `onScanned`, `onFailed` and
   `onClosed` with the reference defaults, SHALL merge `theme` through `mergeTheme`, SHALL use a stable `useId` fallback
   for `uid` rendered in `data-uid`, and SHALL render under `StrictMode` and on the server without `window`.
7. WHEN `DecafScanner` renders THEN it SHALL render the root `div` with the merged root slot (or `rootFullscreen` when
   `fullscreen`), caller `className`, the dark palette class while the media service is dark and `enableDarkMode` is not
   false, and `data-uid`; a `role="toolbar"` with the translated `scanner.preview` name; the switch-camera button with
   `data-action="switch-camera"`, translated `scanner.actions.switchCamera` name and `ti-camera-rotate` icon, disabled
   while the device list has one entry or none or in error; the torch button with `data-action="torch"`,
   `aria-pressed`, translated `scanner.actions.torchOn`/`torchOff` name, `ti-bolt`/`ti-bolt-off` icon and disabled while
   `torchCompatible` is not true or in error; the `scanner.manual.open` button with `data-action="manual"` only when
   `allowManualInput`; the close button with `data-action="close"` and translated `scanner.actions.close` only when
   `showClose`; the frame and `<video>` with the preview slot, cover-fit class, `muted`, `autoPlay`, `playsInline` and
   translated `scanner.preview` name; the decorative mask when `showCropMask`; a `role="status"` `aria-busy="true"`
   region with translated `scanner.loading` name, `IonSpinner name="crescent" aria-hidden="true"` and `sr-only` text
   until permission true; and the error and manual `IonModal` dialogs; no HTML string sink SHALL be introduced.
8. The `src/scanner/zxing-engine.ts` module SHALL be the only module under `src/scanner` naming `@zxing/browser`, SHALL
   load its core lazily through a non-literal dynamic import with no static vendor import or compile-time vendor type,
   SHALL expose the internal engine types (`IScannerEngineOptions`, `IScannerEngine`, `IScannerControls`,
   `IScannerCode`, `IScannerEngineCallbacks`) and the default engine factory; WHEN the scanner mounts without an error
   THEN it SHALL render the preview `<video>` and start the engine with the converted formats, selected device, torch
   state and `previewFitMode` `cover`; the spinner/status region SHALL hide once permission is true; the default engine
   SHALL use `BrowserMultiFormatReader`/`BrowserCodeReader` (`listVideoInputDevices`, `decodeFromVideoDevice`), report
   camera/torch events and stop the stream on `stop()`.
9. WHEN the engine reports a read with text and an accepted format THEN the component SHALL emit it only when the
   scanner is not destroyed, has no error and the manual modal is closed, emitting `{ text, format, source: 'camera' }`
   through `onScanned` and
   `node.emit('scannedEvent', payload)`, ignoring further reads for `pauseAfterScan` milliseconds based on timestamps
   (0 and 1500 ms give one emission; 0 and 2500 ms give two); reads with empty text or an unaccepted format SHALL emit
   nothing and raise no error; a read whose accessors throw SHALL fail with reason `unknown`; unset formats SHALL accept
   `data_matrix`, `code_128` and `qr_code` only; listed known formats SHALL be accepted and unknown strings ignored.
10. WHEN the scanner unmounts or is destroyed THEN it SHALL stop the engine once, tear down any presented overlay, leave
    no timer of its own behind and remain safe under `StrictMode` double effect invocation; a second stop SHALL change
    nothing.
11. WHEN the engine reports cameras THEN `camerasFound` SHALL keep the list and select the first device; the switch
    button SHALL select the next device, wrapping last to first, reset the torch and be disabled with one entry or none;
    an empty list or `camerasNotFound` SHALL fail with `no-camera`; WHEN the torch button is used THEN it SHALL toggle the
    torch and swap `ti-bolt`/`ti-bolt-off`, and SHALL be disabled and turn the torch off while `torchCompatible` is not
    true.
12. WHEN permission is refused THEN the scanner SHALL fail with `permission-denied`; a scan error SHALL fail with
    `unknown`; each failure SHALL stop the engine, store the reason, remove the preview, open the error `IonModal` with
    translated `scanner.errors.title` and `scanner.errors.<reason>`, and emit `{ reason, message }` through `onFailed` and
    `node.emit('failedEvent', payload)` in the active language; the `no-camera` reason SHALL NOT offer Try again; Try
    again SHALL close the modal, clear error/permission/torch/torchCompatible/devices/selectedDevice and start the engine
    again; closing the error modal by its close button or backdrop SHALL keep the error state, hide the preview and keep
    the manual toolbar usable; `showClose` SHALL emit `closed` through `onClosed` and `node.emit('closedEvent')`;
    `fullscreen` false SHALL fill the container width and true SHALL be `fixed inset-0`.
13. WHERE `allowManualInput` is true THEN the toolbar SHALL show the `scanner.manual.open` button opening the manual
    `IonModal` with translated `scanner.manual.title`, `scanner.manual.label`, `scanner.manual.placeholder`,
    `scanner.manual.confirm` and `scanner.manual.cancel`, a focused input and Confirm disabled while blank; Confirm or
    Enter SHALL emit `{ text: <trimmed>, format: null, source: 'manual' }` through `onScanned` and
    `node.emit('scannedEvent', payload)`, clear the input and close the modal; Cancel or the backdrop SHALL close, clear
    and emit nothing; WHILE the manual modal is open THEN no camera read SHALL be emitted; input beyond
    `manualMaxLength` (default 256) SHALL NOT be accepted.
14. WHEN a modal opens or closes THEN focus SHALL move inside it (manual input or error close button) and return to the
    opener; every icon-only token action SHALL carry a translated `aria-label`, no visible text, and a control height
    class (`min-h-(--dcf-control-height)` or `size-(--dcf-control-height)`) without `.dcf-touch-target`; theme colour
    utilities SHALL carry `dark:` counterparts.
15. The `src/scanner/public-api.ts` module SHALL export exactly the fourteen runtime names `DecafScanner`,
    `registerScannerComponents`, `scannerTheme`, `DEFAULT_SCANNER_FORMATS`, `SCANNER_FORMATS`,
    `SCANNER_MANUAL_MAX_LENGTH`, `SCANNER_PAUSE_AFTER_SCAN`, `fromZxingFormat`, `isWithinPause`, `limitManualInput`,
    `nextScannerDeviceIndex`, `normalizeFormats`, `normalizeManualInput` and `toZxingFormats`, plus types `IScannerError`,
    `IScannerTheme`, `ScannerErrorReason`, `ScannerFormat`, `ScanResult` and `DecafScannerProps`;
    `src/scanner/register-scanner.ts` SHALL export `registerScannerComponents()` registering `ngx-decaf-scanner` as
    `DecafScanner` with kind `display`, idempotent for the same component and never called at import;
    `src/scanner/index.ts` SHALL re-export `public-api.ts`; no `@zxing/ngx-scanner`, `@angular/*`, `@ionic/angular` or
    static `@zxing/browser` import SHALL exist under `src/scanner` and no dependency SHALL be installed.

### S3: Specs, packaging, documentation and row gates (P1)

**Acceptance Criteria**

16. The `tests/unit/scanner-helpers.spec.ts` file SHALL carry the 6 fixed helper tests, the
    `tests/unit/components/scanner.spec.tsx` file the 31 fixed component tests, the
    `tests/unit/scanner-theme-parity.spec.ts` file the 2 fixed theme tests, and the
    `tests/integration/scanner-packaging.spec.ts` file the 6 fixed packaging tests, with the fixed names and counts in
    `checks.md`; the component spec SHALL replace `zxing-engine.ts` with the test double in
    `tests/unit/scanner/zxing-engine.stub.ts`, so no installed `@zxing` package is needed.
17. The `package.json` manifest SHALL declare `exports["./scanner"]` as a dual ESM+CJS export with `import.types`,
    `import.default`, `require.types`, `require.default` and `default` pointing at `lib/types/scanner/index.d.mts`,
    `lib/esm/scanner/index.js`, `lib/types/scanner/index.d.cts`, `lib/cjs/scanner/index.cjs` and
    `lib/esm/scanner/index.js`; SHALL declare `@zxing/browser` `^0.1.5` and `@zxing/library` `^0.21.3` as optional peer
    dependencies (`peerDependencies` plus `peerDependenciesMeta` optional) with no `@zxing/ngx-scanner`, no
    `dependencies`/devDependency entry and no lockfile edit; the packaging spec SHALL prove the fourteen runtime exports
    in plain-node ESM and CJS, no `@zxing/ngx-scanner` or Angular specifier resolved from the scanner entry, optional
    zxing peers in the manifest and root CJS/ESM isolation; the
    `tests/integration/for-react-declaration-resolution.spec.ts` file SHALL include the scanner declaration, consumer
    import and `DecafScanner` symbol.
18. The `src/scanner/README.md` and `src/scanner/components/scanner/README.md` files SHALL document the new API and
    contracts; the row SHALL exit 0 on `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
    `npm run build:prod && npm run test:lib`, `npm run test:circular`,
    `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook`, keep
    the five POLICY S2 specs green, record the Storybook visual check in light and dark at 375 px and 1280 px in
    `REPORT.md` with no committed screenshots, preserve the concurrent uncommitted work and add no demo page (page
    features deferred).

## Out of scope

| Excluded | Why |
| --- | --- |
| Camera entry `./camera` (R30), `src/camera/**`, camera firmware/photo capture | R30 owns the camera entry; scanner reads codes through its own ZXing engine and never renders or imports the camera component (reference camera README and `decaf-angular-component` skill rule) |
| `@zxing/ngx-scanner` (Angular wrapper), Angular imports, static `@zxing/browser` imports | The Angular wrapper is Angular-exclusive; its framework-neutral core `@zxing/browser` is used lazily behind `zxing-engine.ts`; static imports or installs are forbidden in this run |
| Builders, dashboard/model builder (`src/builders`, R18) and the graph editor (`src/diagrams`, AD-010/R17) | Task instruction excludes builders and graph; R31 touches only `src/scanner/**`, its specs and the listed shared lines |
| Page features, a scanner demo page, routes, shell and demo rebuild | Task defers page features; R15 owns routes/shell and R33 owns the demo; R31 adds no `demo/**` file |
| GS1/GTIN/payload parsing, native ML Kit/Capacitor bridges, real-device decoding/torch/permission verification in unit tests | The reference emits raw text and keeps no state; unit specs stub the engine, and real cameras, torch and decoding are verified on a device (the Storybook note records it) |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md`, `roadmap.md`, root `README.md` or `workdocs/5-HowToUse.md` | Task allows only this row's spec folder; the reference paths match the inventory (`DcfScannerComponent` -> `DecafScanner`, `scanner.helpers.ts` create); root docs are R33's |
| Installing `@zxing` packages, editing `package-lock.json`, changing `@ionic/react`, React Router or React peer declarations | No install or lockfile edit is allowed in this run; only the two optional zxing peer declarations are added, and `IonModal`/`IonSpinner` use the existing `@ionic/react` peer (POLICY I3/AD-014/P3) |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Roadmap dependency on R16 | Plan and build R31 concurrently with R16 and the other component rows | R31 owns only `src/scanner/**`, its specs, the scanner catalog keys and clean shared lines; it consumes shipped R01/R02/R05/R06 hooks, `mergeTheme`, `DecafIcon`, `IonModal`/`IonSpinner`, `RgxRenderingEngine` and never imports an R16-removed symbol; the owner authorizes independent component rows concurrently (`evidence/PLAN.md`) | n - flagged for review |
| Angular-exclusive dependency determination | No exclusion and no capability dropped; replace the Angular wrapper with its framework-neutral `@zxing/browser` core behind `zxing-engine.ts`; no substitute library | `@zxing/ngx-scanner` wraps the framework-neutral `@zxing/browser`/`@zxing/library` core (verified in the reference checkout); POLICY P2 allows vendor divergence and lazy loading and P3 makes the optional vendor an optional peer; the only Angular UI elements map by POLICY I3 row R30,R31 and AD-014 to the existing `IonModal`/`IonSpinner` peers (plan `## Problem`, `evidence/PROPOSALS.md` Fork A) | n - flagged for review |
| Vendor isolation and format codes | `src/scanner/zxing-engine.ts` lazily loads `@zxing/browser` through a non-literal dynamic import; helpers use numeric ZXing format codes matching `@zxing/library` 0.21.3; specs replace the adapter with `tests/unit/scanner/zxing-engine.stub.ts` | No `@zxing` package is installed in this checkout and no install is allowed; a static import would break tsc, Jest and the build; the numeric enum values were verified in the reference checkout; the adapter mirrors the reference `zxing-scanner` event surface | n - flagged for review |
| Vendor declaration | Add `@zxing/browser` `^0.1.5` and `@zxing/library` `^0.21.3` to `peerDependencies` with `peerDependenciesMeta` optional; no `@zxing/ngx-scanner`, no `dependencies`, no devDependency and no lockfile change | POLICY P3: "An optional vendor belongs to its entry only and is an optional peer dependency"; the reference README tells consumers to install the zxing packages; no install or hand dependency edit is possible in this run, so the manifest declares only the optional peers in the final shared commit | n - flagged for review |
| Component folder, props, outputs and uid | `src/scanner/components/scanner/` component folder; entry root for `scanner.helpers.ts` and `zxing-engine.ts`; React 19 function component with no `forwardRef` or imperative handle; outputs become `onScanned`/`onFailed`/`onClosed` plus `node.emit` with original event names; `uid` uses a `useId` fallback | The repository `decaf-react-component` skill prefers one folder per component at `src/<entry>/components/<name>/`; E8 maps outputs to `on` + name without `Event`; the reference README exposes only inputs/outputs (no imperative members); C9 forbids `Math.random` | y - `decaf-react-component`/C1/C6/C9/E8 |
| Engine adapter location and story double | Entry-root `src/scanner/zxing-engine.ts` (not public) and test double `tests/unit/scanner/zxing-engine.stub.ts` | Matches entry-level pure helper placement (`calendar.utils.ts`, `camera.helpers.ts`) and keeps test code out of `src/`; the reference stub lives in `src` only because Angular modules need a testing module | n - flagged for review |
| Catalog keys | Add the top-level `scanner` namespace (18 leaf keys) to `src/lib/i18n/data/en.json` and `pt.json` copied verbatim from for-angular `src/assets/i18n/{en,pt}.json`; no `camera` change and no other catalog change | The shipped for-react catalogs lack `scanner.*` (R02 copied `src/lib/i18n/data`, not `src/assets/i18n`); C7 requires every visible string to translate and the reference README names these keys; the catalogs are shared R02-owned data not listed in W3, so the addition is minimal and flagged | n - flagged for review |
| Ionic modals and spinner | Use `IonModal` and `IonSpinner` from `@ionic/react` for the error/manual modals and status spinner; `DecafIcon` for toolbar/modal icons; no component CSS file | POLICY I3 row `R30, R31` lists scanner modal and spinner and AD-014 maps them to `@ionic/react`; the reference template uses raw `<ion-modal>`/`<ion-spinner>`/`<ngx-decaf-icon>`; the reference SCSS only sets `:host { display: block; }` | y - POLICY I3/AD-014/C4/C5 |
| Registration kind | `RgxRenderingEngine.registerComponent("ngx-decaf-scanner", DecafScanner, { kind: "display" })` through explicit `registerScannerComponents()`, no import side effect | POLICY E2/E3; scanner is a plugin display surface like camera/barcode/calendar (not a form field); `register-defaults.ts` is a W3 shared file outside R31 ownership | y - POLICY E2/E3 |
| Shared build and guard lines | Edit `package.json` (`./scanner` export + two optional zxing peers), `src/tailwind.lib.css`, regenerated `src/assets/core.css`, `tests/integration/for-react-declaration-resolution.spec.ts` and the two catalogs only in the final shared commit, preserving concurrent rows' lines | W3 lists `package.json`, `scripts/**`, `tsconfig*.json` and root files; the stylesheet source, declaration guard and catalogs are shared in practice and already carry concurrent row edits; one writer per file on top of the branch tip | n - flagged for review |
| Demo and page features | No `demo/**` file is added or edited; the scanner receives no demo page in R31 | Task defers page features; R33 owns the demo rebuild; there is no existing scanner demo caller to migrate | y - task instruction |
| Inventory file | `inventory.md` stays unedited | Task allows only this row's spec folder; no reference path changed since the roadmap pin (`evidence/reference-delta.md`); R31 matches `DcfScannerComponent` -> `DecafScanner` and `scanner.helpers.ts` create | n - flagged for review |
| Baseline gate | The tsc baseline errors in `src/gantt/**` belong to the concurrent R28 work in progress and not to R31; the implementer re-runs `npx tsc --noEmit -p tsconfig.json` after that work lands and must not repair the gantt files | Measured at base: `npx tsc --noEmit -p tsconfig.json` exit 2 with six errors in `DecafGantt.tsx`, `gantt-task-detail.model.ts` and `register-gantt.ts` only; scoped lint, i18n Jest, circular and program gates are green (`evidence/baseline-gates.md`) | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules, the task authorization and the assumptions above.

## Differences from the source

- `DecafScanner` replaces `DcfScannerComponent` per AD-015; the component folder moves from the reference flat
  `src/scanner/scanner/` to the recommended `src/scanner/components/scanner/`, and `scanner.helpers.ts` and the lazy
  `zxing-engine.ts` sit at the entry root beside `public-api.ts` (for-react entry pattern).
- The Angular component wraps `@zxing/ngx-scanner` and its `zxing-scanner` template element; the React component renders
  its own preview `<video>` and mounts the framework-neutral `@zxing/browser` core through the local lazy
  `zxing-engine.ts` adapter (POLICY P2/P3). The Angular wrapper `@zxing/ngx-scanner` is not declared or imported.
- The helper `toZxingFormats` returns the ZXing `BarcodeFormat` numeric codes and `fromZxingFormat` accepts a number,
  using a local table with the pinned `@zxing/library` 0.21.3 enum values instead of importing the enum type, so the
  entry has no compile-time vendor dependency.
- Angular outputs `scannedEvent`, `failedEvent` and `closedEvent` become the E8 callbacks `onScanned`, `onFailed` and
  `onClosed` plus `node.emit` with the original event names; `handlers`/`events` registries become the `node` handle per
  E4; `uid` defaults to a stable `useId` value instead of `dcf-scanner-${generateRandomValue()}` because POLICY C9
  forbids `Math.random` during render. The component exposes no imperative handle because the reference README exposes
  none.
- Translations use `useTranslate` with `scanner.*` keys instead of `DcfTranslatePipe`/`TranslateService`, and the dark
  palette class comes from `useRgxBase`/`ReactEngineKeys.DARK_PALETTE_CLASS` instead of `NgxMediaService.toggleClass`.
- The reference `<ion-modal>`, `<ion-spinner>` and `<ngx-decaf-icon>` map to `IonModal` and `IonSpinner` from
  `@ionic/react` (POLICY I3/AD-014) and `DecafIcon`; the reference SCSS only sets `:host { display: block; }`, so
  for-react uses no component CSS file and keeps the block root in `scannerTheme`.
- Registration is the explicit `registerScannerComponents()` export (E2) instead of the Angular `@Dynamic()` import side
  effect; the entry exports fourteen runtime names (reference thirteen plus the register helper).
- Vendor declaration follows POLICY P3 (optional peer `@zxing/browser` + `@zxing/library`) instead of the reference's
  devDependencies-only practice (the reference README tells consumers to install them). Specs replace the engine adapter
  with a local test double instead of Angular's `vi.mock` on `@zxing/ngx-scanner`; real decoding/cameras/torch are not
  covered by unit tests.
- Entry imports use relative `../../../lib/...` paths because the for-react build has no package self-alias; the
  `scanner.*` catalog keys are added to `src/lib/i18n/data/{en,pt}.json` because for-react ships that catalog tree, not
  for-angular `src/assets/i18n`.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, S1-S2, P1-P3, I1-I7, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-002, AD-004, AD-008, AD-009, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R31 (`scanner`) deliverables, dependency and
  `src/scanner/` ownership
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R31 target `src/scanner/` and reference `src/scanner/`
- for-angular `74f36f56` (read-only): `src/scanner/**` (`README.md`, `public-api.ts`,
  `scanner/{scanner.component.ts,scanner.component.html,scanner.component.scss,scanner.component.spec.ts,scanner.helpers.ts,scanner.stories.ts,theme.ts,testing/zxing-scanner.stub.ts}`),
  `src/assets/i18n/{en,pt}.json` scanner namespace (unchanged through HEAD `74f36f56`),
  `package.json:364-366` (zxing devDependencies),
  `workdocs/ai/specs/.history/features/camera-scanner/{plan.md,checks.md}` (scanner acceptance criteria AC14-AC33,
  AC37-AC39 and C14-C33, C37-C39), `workdocs/ai/skills/decaf-angular-component/SKILL.md`,
  `decaf-angular-testing/SKILL.md`, `decaf-angular-storybook/SKILL.md`
- `workdocs/ai/specs/features/scanner/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every skill that suits the row,
collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafScanner`, its folder, theme, README, story and spec.
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props, helper signatures, engine adapter types, numeric format codes and event payloads.
- `context7-mcp` - current React 19 (`useId`, effects, `StrictMode`, SSR, callback props), `@zxing/browser` /
  `@zxing/library` facts (`BrowserMultiFormatReader`, `BrowserCodeReader`, `IScannerControls`, `BarcodeFormat`), Ionic
  `IonModal`/`IonSpinner` and `DecafIcon` facts before writing them.
- for-angular `decaf-angular-component` - secondary entry layout, `theme.ts`, README, story and registration rules
  (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - media stack fakes, stub pattern and spec coverage against the reference scanner
  cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule, hardware story note and canonical story set (adapted to
  React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the component, helpers and adapter.
- for-angular `decaf-angular-renderer` - engine node handle and output/event contract (reference).
- `frontend-design` - craft and critique pass; the reference and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for the toolbar, named actions, status region, modals, focus return and
  contrast.
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `security-check` - confirm no HTML/URL sink is introduced by the scanner entry (POLICY S1/S2).
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 6
- Justification: one new React component (`DecafScanner`) with a lazy vendor adapter boundary, format filtering,
  timestamp pause, camera switch, torch, error and manual-entry Ionic modals, modal focus return, mapped translated
  errors, twenty-slot type-only theme, README and eight stories; seven pure helpers with numeric ZXing codes; a lazy
  dynamic-import adapter with internal engine types; a new fourteen-name entry surface with explicit registration,
  optional zxing peer declarations, an 18-key catalog addition, dual ESM+CJS export, Tailwind source/core CSS line and
  declaration guard, plus four new spec files and a test double; no install, no demo migration and no data change.

## Regression test

required: the new `tests/unit/scanner-helpers.spec.ts` (6 cases), `tests/unit/components/scanner.spec.tsx` (31 cases),
`tests/unit/scanner-theme-parity.spec.ts` (2 cases) and `tests/integration/scanner-packaging.spec.ts` (6 cases) guard the
helper format/pause/manual/device rules, every component state, theme slot, output payload, modal focus rule and engine
lifecycle, the translated catalog and error messages, `StrictMode`/SSR rendering, reference theme parity, the
fourteen-name dual-format package surface, optional zxing peers and root isolation; the updated
`tests/integration/for-react-declaration-resolution.spec.ts` and `tests/unit/i18n/loader.spec.ts` guard the emitted
scanner declarations and the shipped catalogs; `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts` and the five POLICY S2
specs stay green; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the emitted package
surface and the stories. `checks.md` C16-C18 are the added checks whose proofs include those guard specs and gates.
