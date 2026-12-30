# Reference delta - R31 scanner

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `74f36f562e7ed76230725ea867f045b682b91eb7`, inspected 2026-12-30.
- The roadmap records `b618a724`. `git -C ../for-angular diff --stat b618a724..HEAD -- src/scanner` prints no diff:
  every R31 reference source path is unchanged from the roadmap pin (last commit touching `src/scanner` is
  `fa042729`). The scanner namespace in `src/assets/i18n/en.json` and `pt.json` is deep-equal across `b618a724`,
  `74f36f56` and HEAD (5 top-level keys / 18 leaf keys per language; the `src/assets/i18n` changes since the pin are
  other namespaces). No inventory entry changes for R31 (`inventory.md:248-252`, `:354`).
- Reference working tree is read-only for this run; the committed state was inspected.
- Dependency determination: `src/scanner/scanner/scanner.component.ts` imports `@angular/common`, `@angular/core`,
  `@decaf-ts/for-angular`, type-only `UIFunctionLike` from `@decaf-ts/ui-decorators`, type-only
  `OverlayEventDetail` from `@ionic/core/components`, `IonModal`/`IonSpinner` from `@ionic/angular`,
  `TranslateService` from `@ngx-translate/core`, type-only `Result` from `@zxing/library` and
  `ZXingScannerModule`/type `ZXingScannerComponent` from `@zxing/ngx-scanner`. `scanner.helpers.ts` imports
  `BarcodeFormat` from `@zxing/library`; `theme.ts` imports nothing; `testing/zxing-scanner.stub.ts` is an Angular
  test double. The only third-party library is the ZXing family. `@zxing/ngx-scanner` is an Angular wrapper
  (depends on `@angular/core`); its core is framework-neutral: `@zxing/browser` (0.1.5, peer `@zxing/library`
  `^0.21.0`) exposes `BrowserMultiFormatReader`/`BrowserCodeReader` with `decodeFromVideoDevice`,
  `listVideoInputDevices`, `IScannerControls.stop`/`switchTorch`, and re-exports `BarcodeFormat` from
  `@zxing/library` (0.21.3). The `BarcodeFormat` enum values were verified in
  `../for-angular/node_modules/@zxing/library/esm/core/BarcodeFormat.js`: `AZTEC` 0, `CODABAR` 1, `CODE_39` 2,
  `CODE_93` 3, `CODE_128` 4, `DATA_MATRIX` 5, `EAN_8` 6, `EAN_13` 7, `ITF` 8, `MAXICODE` 9, `PDF_417` 10,
  `QR_CODE` 11, `RSS_14` 12, `RSS_EXPANDED` 13, `UPC_A` 14, `UPC_E` 15, `UPC_EAN_EXTENSION` 16.
  Therefore a framework-neutral core exists and no scanner component or capability is excluded. POLICY P2 allows the
  entry vendor to differ and heavy vendors to load lazily; POLICY P3 makes an optional vendor an optional peer of its
  entry. The Angular wrapper is replaced by its framework-neutral `@zxing/browser` core behind a local lazy adapter
  (door 3); `@zxing/ngx-scanner` is not declared or imported. The two Angular template elements map through POLICY I3
  row `R30, R31` (scanner: modal, spinner) and AD-014 to `IonModal` and `IonSpinner` from the existing required peer
  `@ionic/react`. `@zxing/browser` and `@zxing/library` are declared optional peers (no install, no lockfile edit);
  consumers install them when importing `./scanner`.
- R31 reference paths inspected at `b618a724` (unchanged at HEAD `74f36f56`):
  - `src/scanner/README.md` - consumer API, install (`@zxing/ngx-scanner@^21.0.0 @zxing/library@^0.21.3
    @zxing/browser@^0.1.5`; consumers install themselves; `/camera` never needs them), inputs table (`formats` unset,
    `pauseAfterScan` 2000, `showCropMask` true, `allowManualInput` true, `manualMaxLength` 256, `showClose` false,
    `fullscreen` false, common `IDecafComponent` members), outputs (`scannedEvent: ScanResult`,
    `failedEvent: IScannerError`, `closedEvent: void`), `ScannerFormat` union (8), exported helpers (7), behavior
    contracts (controls follow `--dcf-control-height`; no `.dcf-touch-target`; reader renders converted formats with
    `previewFitMode="cover"` and named spinner until `permissionResponse` true; time-stamp pause with no timer; camera
    switch/torch rules; error mapping `permission-denied`/`no-camera`/`unknown`, preview removed, failed event, modal
    translated `scanner.errors.<reason>`, Try again absent for `no-camera`; manual modal focus/confirm/cancel rules;
    focus moved into modals and returned; destroy calls `scanStop()` and tears down presented overlays), catalog keys
    under `scanner.*` in `src/assets/i18n/{en,pt}.json`, gotchas (`zxing-scanner` not standalone, specs stub with
    `vi.mock`, Ionic modals render on `ionMount`), spec reference C14-C33, C38, C39.
  - `src/scanner/public-api.ts` - 13 runtime exports: `fromZxingFormat`, `isWithinPause`, `limitManualInput`,
    `nextScannerDeviceIndex`, `normalizeFormats`, `normalizeManualInput`, `toZxingFormats`, `DcfScannerComponent`,
    `DEFAULT_SCANNER_FORMATS`, `SCANNER_FORMATS`, `SCANNER_MANUAL_MAX_LENGTH`, `SCANNER_PAUSE_AFTER_SCAN`,
    `scannerTheme`; types `IScannerError`, `IScannerTheme`, `ScannerErrorReason`, `ScannerFormat`, `ScanResult`.
  - `src/scanner/scanner/scanner.helpers.ts` - `ZXING_FORMATS` map (`qr_code: QR_CODE`, `data_matrix: DATA_MATRIX`,
    `code_128: CODE_128`, `code_39: CODE_39`, `ean_13: EAN_13`, `ean_8: EAN_8`, `upc_a: UPC_A`, `upc_e: UPC_E`);
    `normalizeFormats` (known formats, dedupe in order, unset/empty -> defaults); `toZxingFormats`;
    `fromZxingFormat` (null when unsupported); `isWithinPause(lastEmittedAt, now, pauseMs)` (`lastEmittedAt !== null
    && now - lastEmittedAt < pauseMs`); `limitManualInput` (slice to max length, zero/negative -> empty);
    `normalizeManualInput` (`trim`); `nextScannerDeviceIndex` (`count <= 1` -> null, else
    `(selectedIndex + 1 + count) % count`).
  - `src/scanner/scanner/theme.ts` - `ScannerFormat`, `ScanResult { text; format: ScannerFormat | null; source:
    'camera' | 'manual' }`, `ScannerErrorReason`, `IScannerError { reason; message }`, `SCANNER_FORMATS` order
    (`qr_code`, `data_matrix`, `code_128`, `code_39`, `ean_13`, `ean_8`, `upc_a`, `upc_e`),
    `DEFAULT_SCANNER_FORMATS` (`data_matrix`, `code_128`, `qr_code`), `SCANNER_PAUSE_AFTER_SCAN = 2000`,
    `SCANNER_MANUAL_MAX_LENGTH = 256`, `IScannerTheme` and `scannerTheme` with 20 slots (`root`, `rootFullscreen`,
    `toolbar`, `iconButton`, `textButton`, `frame`, `preview`, `mask`, `maskArea`, `status`, `spinner`, `srOnly`,
    `dialog`, `dialogTitle`, `dialogText`, `dialogActions`, `primaryButton`, `secondaryButton`, `inputLabel`, `input`);
    no imports.
  - `src/scanner/scanner/scanner.component.ts` - selector `ngx-decaf-scanner`, `@Dynamic()`; inputs
    `formats`, `pauseAfterScan` (2000), `showCropMask` (true), `allowManualInput` (true), `manualMaxLength` (256),
    `showClose` (false), `fullscreen` (false), `className` `''`, `uid` `dcf-scanner-${generateRandomValue()}`,
    `locale` model `''`, `refreshing` model false, `enableDarkMode` true, `handlers`/`events` models; outputs
    `scannedEvent: ScanResult`, `failedEvent: IScannerError`, `closedEvent: void`; state signals `permission`,
    `devices`, `selectedDevice`, `torch`, `torchCompatible`, `errorReason`, `errorModalOpen`, `manualOpen`,
    `manualValue`; computed `acceptedFormats`, `zxingFormats`, `elementClass`, `canSwitchCamera`, `canToggleTorch`,
    `canConfirmManual`; methods `handleScanComplete` (ignores missing/destroyed/error/manual-open; try getText/format
    else `fail('unknown')`; ignores empty text or unaccepted format; timestamp pause; emits `{text, format,
    source:'camera'}`), `handlePermissionResponse` (false -> `fail('permission-denied')`), `handleCamerasFound`
    (empty -> `fail('no-camera')`, else keep list/select first), `handleCamerasNotFound`, `handleScanError`,
    `handleTorchCompatible` (false clears torch), `handleSwitchCamera` (next index, reset torch, select device),
    `handleToggleTorch`, `handleClose`, `handleRetry` (close modal; clear error/permission/torch/torchCompatible/
    devices/selectedDevice), `closeErrorModal`/`handleErrorModalDismiss`, `openManual` (record opener, clear value,
    open), `handleManualInput` (limit), `handleManualConfirm` (prevent default, trim, ignore blank, emit
    `{text, format:null, source:'manual'}`, close), `closeManual` (clear, restore focus), `handleModalPresented`,
    `handleManualDismiss`; `fail(reason)` stops scanner, sets errorReason, permission false on permission-denied, torch
    false, emits translated `scanner.errors.<reason>` (fallback key), opens error modal recording focus opener; destroy
    sets destroyed, calls `scanStop()`, tears down open modals (isOpen false, dismiss, neutralize deferred present,
    remove on next animation frame), clears focus target; dark palette effect via `NgxMediaService`.
  - `src/scanner/scanner/scanner.component.html` - root `div` with `elementClass()`/`data-uid`; toolbar
    `role="toolbar"` `aria-label` `scanner.preview`; switch-camera button `data-action="switch-camera"` disabled
    `!canSwitchCamera`, `aria-label` `scanner.actions.switchCamera`, icon `ti-camera-rotate`; torch button
    `data-action="torch"` disabled `!canToggleTorch`, `aria-pressed`, `aria-label` `scanner.actions.torchOff`/`torchOn`,
    icon `ti-bolt-off`/`ti-bolt`; manual button `data-action="manual"` when `allowManualInput` with icon `ti-keyboard`
    and `scanner.manual.open`; close button `data-action="close"` when `showClose`, `aria-label`
    `scanner.actions.close`, icon `ti-x`; frame `div`; `zxing-scanner` with `zxingFormats`, `selectedDevice`, `torch`,
    `previewFitMode="cover"`, `aria-label` `scanner.preview` and events; mask `div` when `showCropMask` (aria-hidden,
    `pointer-events-none`, no scanner inside) with `maskArea`; status `div` `role="status"` `aria-busy="true"`
    `aria-label` `scanner.loading` with `ion-spinner name="crescent"` and `sr-only` text when permission !== true;
    error `ion-modal` (`isOpen` `errorModalOpen`, backdrop dismiss, `didPresent`, `didDismiss`) with section
    `data-modal="error"` `aria-labelledby` `uid-error-title`, title `scanner.errors.title`, error message
    `scanner.errors.<reason>`, close `data-action="error-close"` `scanner.errors.close`, retry `data-action="retry"`
    hidden for `no-camera`; manual `ion-modal` with form `data-modal="manual"`, title `scanner.manual.title`, label
    `scanner.manual.label`, input `id` `uid-manual-input` maxlength `manualMaxLength` placeholder
    `scanner.manual.placeholder`, cancel `data-action="manual-cancel"` `scanner.manual.cancel`, submit
    `data-action="manual-confirm"` `scanner.manual.confirm` disabled `!canConfirmManual`, Enter submits.
  - `src/scanner/scanner/scanner.component.scss` - only `:host { display: block; }`.
  - `src/scanner/scanner/scanner.component.spec.ts` - cases `[C14]`-`[C33]`, `[C38]`, `[C39]` (formats/fit/spinner,
    pause, format filter, empty read, destroy/no timers, mask, cameras/switch, torch, close, fullscreen, three error
    reasons + pt, retry, no-camera, close modal keeps state, manual open/confirm/blank/cancel/no camera read while open/
    max length, focus + touch targets, dark classes); stub `testing/zxing-scanner.stub.ts` mirrors `zxing-scanner`
    inputs/outputs plus `scanStopCalls` and static `instances`.
  - `src/scanner/scanner/scanner.stories.ts` - stories Default, RetailFormats, WithClose, Minimal, ShortManualEntry,
    Fullscreen, DarkMode; notes the canvas needs a real camera, browser permission and `@zxing/browser`.
  - `src/assets/i18n/en.json:1355-1380` and `pt.json:1355-1380` - `scanner` namespace (5 top-level keys, 18 leaf
    keys): `preview`, `loading`, `actions.{switchCamera,torchOn,torchOff,close}`,
    `manual.{open,title,label,placeholder,confirm,cancel}`,
    `errors.{title,retry,close,permission-denied,no-camera,unknown}`.
  - `../for-angular/package.json:364-366` - `@zxing/browser` `^0.1.5`, `@zxing/library` `^0.21.3`,
    `@zxing/ngx-scanner` `^21.0.0` as devDependencies only; reference plan decisions 2 and 35 and scanner README record
    that consumers install them and the library declares no dependency/peer entry.
  - `workdocs/ai/specs/.history/features/camera-scanner/plan.md` and `checks.md` - scanner AC14-AC33, AC37-AC39 and
    C14-C33, C37-C39 (entry build, zxing devDependencies only, theme/README/story/spec, catalog key set, dark classes,
    accessibility, focus return, no `.dcf-touch-target`).
  - `workdocs/ai/skills/decaf-angular-component/SKILL.md` - secondary entry rules; optional third-party packages belong
    to their own entry; `decaf-angular-testing/SKILL.md` - media stack fakes and stub pattern;
    `decaf-angular-storybook/SKILL.md` - hardware story note.
- For-react state inspected at base `d42839210fd30e6b0f590e90489b445699e421cd`:
  - no `src/scanner/` folder; `package.json` has no `./scanner` export (exports list has `.`, `./code-editor`,
    `./gantt`, `./diagrams`, `./barcode`, `./math`, `./cron`, `./calendar`, `./kanban`, `./scrum`, `./storyboard`,
    `./charts`, `./agent` and styles) and no `@zxing` dependency or peer; no `@zxing` in `node_modules`
  - `src/lib/i18n/data/{en,pt}.json` have no top-level `scanner` namespace (the catalog copy came from for-angular
    `src/lib/i18n/data`, not `src/assets/i18n`; for-angular's `src/lib/i18n/data` also lacks scanner)
  - no scanner helpers, engine, component, story, README, spec or demo page (`demo/pages` has no `ScannerPage.tsx`)
  - shipped React pieces available: `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`), `useTranslate`
    (`src/lib/services/RgxContext.tsx:161`), `mergeTheme` (`src/lib/utils/helpers.ts:1005`), `ThemeOverride`
    (`src/lib/utils/helpers.ts:35`), `ReactEngineKeys.DARK_PALETTE_CLASS` (`src/lib/engine/constants.ts:27`),
    `RgxRenderingEngine.registerComponent` (`src/lib/engine/RgxRenderingEngine.tsx:236`), `ComponentRegistry.registerStrict`
    (`src/lib/engine/ComponentRegistry.ts:70`), `expectThemeOverrideRendered` (`src/lib/shared/theme-testing.ts:65`),
    `DecafIcon` (`src/lib/components/icon/DecafIcon.tsx:95`), `IonModal` from `@ionic/react`
    (`src/lib/components/modal/DecafModal.tsx:16,829`), `IonSpinner` from `@ionic/react`
    (`src/lib/components/empty-state/DecafEmptyState.tsx:9`)
  - existing entry patterns to mirror: `src/calendar/{public-api.ts,index.ts,register-calendar.ts,README.md}`,
    `src/calendar/components/calendar/{DecafCalendar.tsx,theme.ts,README.md,DecafCalendar.stories.tsx}`, and the
    calendar/barcode packaging and theme-parity specs; the concurrent camera row (`src/camera/`) follows the same
    sibling-entry pattern
  - shared files already modified by concurrent rows and to be preserved: `package.json`, `src/tailwind.lib.css`
    (currently `@source` lines for lib, calendar, kanban, scrum, code-editor, storyboard), `src/assets/core.css`,
    `tests/integration/for-react-declaration-resolution.spec.ts`, `src/lib/i18n/data/{en,pt}.json`; working tree has
    552 changed/untracked entries.
- Inventory impact: none - `inventory.md:248-252` expects `DcfScannerComponent` -> `DecafScanner` on `ngx-decaf-scanner`
  create, and `inventory.md:354` expects `scanner/scanner/scanner.helpers.ts` create (for-react places it at
  `src/scanner/scanner.helpers.ts`); no reference path changed, so the inventory is not edited.
