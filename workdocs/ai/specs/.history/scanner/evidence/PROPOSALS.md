# Proposals - R31 scanner

Three shapes per fork, written before judging: **P1 minimal and local** (smallest change at the point of the symptom),
**P2 at the boundary** (port the reference contract where it enters), **P3 structural** (remove the class of problem).
No code.

## Fork A - helpers, theme, types and vendor boundary

- **P1 minimal and local:** implement format filtering, pause, manual input, device switching and the theme strings
  directly inside `DecafScanner.tsx`, and statically import `BrowserMultiFormatReader` from `@zxing/browser` there.
  Blast radius: one component file plus a vendor import. Pros: fewest files. Cons: the pure rules cannot be unit-tested
  without mounting the component, the reference has dedicated helper/theme modules with parity coverage, and a static
  vendor import requires the package installed for type-check, tests and the build (forbidden in this run).
- **P2 at the boundary:** port the reference modules as-is to the entry: `src/scanner/scanner.helpers.ts` with the seven
  pure helpers and the numeric ZXing format table (values matching `@zxing/library` `0.21.3`), and
  `src/scanner/components/scanner/theme.ts` with the reference types, constants and byte-equal `scannerTheme` (20 slots,
  type-only module); add `src/scanner/zxing-engine.ts` as the single lazy adapter that loads `@zxing/browser`
  (`BrowserMultiFormatReader`, re-exported `BarcodeFormat`) through a non-literal dynamic import and exposes the
  reference reader events (permission response, cameras found/not found, scan complete, scan error, torch compatible,
  `stop()`), with its own types so nothing at compile time depends on the vendor. Blast radius: helpers, theme, adapter
  and their specs. Pros: reference behaviour and parity are exact, helpers are framework/vendor-neutral, tests mock the
  adapter module and need no installed vendor, heavy vendor loads lazily (P2), and no capability is excluded because a
  framework-neutral core exists. Cons: helpers return numeric ZXing format codes rather than the `BarcodeFormat` enum
  type; adapter is a thin new module.
- **P3 structural:** exclude scanner because `@zxing/ngx-scanner` is Angular-exclusive, or build a shared scanner/media
  abstraction under `src/lib/`. Cons: exclusion ignores the framework-neutral `@zxing/browser` core and drops a roadmap
  row capability without cause; a shared abstraction edits `src/lib/**` outside R31 ownership with only one consumer.

**Judgement:** P2 wins (reference helper/theme contract, framework-neutral core, lazy vendor boundary, testable without
install). P1 loses testability/parity and needs the vendor installed; P3 loses on an unjustified exclusion and on
ownership/YAGNI. Flagged for review because the task asks for an explicit Angular-exclusive dependency assessment and the
adapter/lazy-load boundary is the React adaptation of the Angular wrapper.

## Fork B - component API, event mapping and component folder

- **P1 minimal and local:** expose the reference component as a props-only widget with different output names or no
  node bridge, or copy the flat reference folder `src/scanner/scanner/` and expose Angular-style template-ref members
  directly. Cons: breaks E8 output mapping and the reference input/output surface, loses the repository
  `src/<entry>/components/<name>/` layout, and requires a ref handle the reference does not have.
- **P2 at the boundary:** React 19 function component `DecafScanner` (no `forwardRef`) in
  `src/scanner/components/scanner/`, accepting the reference input names/defaults (`formats`, `pauseAfterScan` 2000,
  `showCropMask` true, `allowManualInput` true, `manualMaxLength` 256, `showClose` false, `fullscreen` false) plus the
  common props (`theme`, `node`, `className`, `uid` with stable `useId` fallback, `locale`, `refreshing`,
  `enableDarkMode`); outputs `scannedEvent`, `failedEvent`, `closedEvent` become `onScanned`, `onFailed` and `onClosed`
  plus `node.emit` with the original event names; `handlers`/`events` become the `node` handle (E4); no imperative
  handle is added because the reference README exposes none. Markup follows the reference template with `data-action`
  hooks, theme slots, `DecafIcon`, `IonModal` and `IonSpinner`. Blast radius: component folder, stories, README and
  component spec. Pros: exact reference props/defaults/markup/accessibility parity with React 19 conventions, stable
  deterministic uid, documented folder layout. Cons: none material.
- **P3 structural:** a generic `useScannerEngine` hook in `src/lib/hooks` plus a thin component, or expose an
  imperative handle for camera-like controls. Cons: no second consumer, edits `src/lib` outside R31, adds public API the
  reference does not have.

**Judgement:** P2 wins (reference surface, E8/C1/C6/C9/E2, repository folder pattern). P1 loses output/error contract and
layout; P3 loses on ownership and unrequested API. Flagged for review because the React 19 `uid`/`node`/callback
mapping is the for-react adaptation of Angular signals/template refs.

## Fork C - Ionic modals/spinner and translation catalog

- **P1 minimal and local:** use the library `DecafModal`/`DecafSpinner` instead of the reference Ionic elements and
  leave the catalogs untouched, hard-coding or relying on app-supplied translations for `scanner.*`. Cons: POLICY I3 row
  R31 names scanner modal and spinner, the reference template uses raw `<ion-modal>` and `<ion-spinner>` (not
  `dcf-modal`), and missing keys render as key strings (C7).
- **P2 at the boundary:** map the reference `<ion-modal>` and `<ion-spinner>` to `IonModal` and `IonSpinner` from the
  existing required peer `@ionic/react` (POLICY I3 row `R30, R31`, AD-014), matching `DecafEmptyState`/`DecafModal`
  usage (`isOpen`, `backdropDismiss`, presented/dismiss events; spinner `name="crescent"`, `aria-hidden="true"`), and
  add the top-level `scanner` namespace (18 leaf keys: preview, loading, actions, manual, errors) to
  `src/lib/i18n/data/en.json` and `pt.json` copied verbatim from for-angular `src/assets/i18n/{en,pt}.json`. Blast
  radius: component template and two shared catalog files. Pros: exact reference markup/accessibility/translations in
  both shipped languages, no new dependency. Cons: the shared R02-owned catalog files gain a small addition (flagged)
  and the final shared commit touches them.
- **P3 structural:** inline CSS/plain modal markup and literal English strings with a per-entry catalog loader. Cons:
  duplicates Ionic overlay behaviour and the existing catalog loader, breaks C7 and AD-014, adds infrastructure the
  library does not use.

**Judgement:** P2 wins (POLICY I3/AD-014, C7, reference DOM/accessibility, no dependency change). P1 loses the mapped
elements and shipped translations; P3 loses on duplication and infrastructure. Flagged for review because the catalog
files are R02-owned shared data not listed in W3.

## Fork D - entry layout, public surface and registration

- **P1 minimal and local:** keep the reference flat `src/scanner/scanner/*` layout, export only the reference thirteen
  runtime names and auto-register through an import side effect or `src/lib/components/register-defaults.ts`. Cons:
  violates the repository skill's `src/<entry>/components/<name>/` flow, E2 (no import side effect, each entry owns its
  register function) and E3 (explicit kind); `register-defaults.ts` is a W3 `src/lib` shared file outside R31 ownership.
- **P2 at the boundary:** `src/scanner/index.ts` -> `public-api.ts` exports exactly fourteen runtime names (the seven
  helpers, `DecafScanner`, `registerScannerComponents`, `DEFAULT_SCANNER_FORMATS`, `SCANNER_FORMATS`,
  `SCANNER_MANUAL_MAX_LENGTH`, `SCANNER_PAUSE_AFTER_SCAN`, `scannerTheme`) plus types `IScannerError`, `IScannerTheme`,
  `ScannerErrorReason`, `ScannerFormat`, `ScanResult`, `DecafScannerProps`;
  `src/scanner/register-scanner.ts` exports idempotent `registerScannerComponents()` calling
  `RgxRenderingEngine.registerComponent('ngx-decaf-scanner', DecafScanner, { kind: 'display' })`; component folder
  `src/scanner/components/scanner/` with `scanner.helpers.ts` and `zxing-engine.ts` at the entry root. Blast radius:
  entry files, component folder, specs and packaging spec. Pros: E2/E3/W6, reference exports plus the mandatory register
  helper, sibling entry parity (camera/barcode/calendar). Cons: the public API has one extra runtime export
  (`registerScannerComponents`) over the reference.
- **P3 structural:** a shared entry-registration convention in `src/lib/shared` for every entry. Cons: outside R31
  ownership, program-wide scope, no second consumer needing it.

**Judgement:** P2 wins (E2/E3/W6, reference surface plus register helper, repository folder pattern). P1 loses
registration and layout rules; P3 loses on ownership/scope. Flagged for review because of the added register export and
the `display` kind choice.

## Fork E - packaging, styles, vendor declarations and shared-file boundary

- **P1 minimal and local:** create `src/scanner/**` and its specs only; leave `package.json`, `src/tailwind.lib.css`,
  `src/assets/core.css`, the declaration guard and catalogs untouched, and declare no zxing peer. Cons: `./scanner` is
  not exported or built as a subpath, the shipped zero-setup stylesheet lacks scanner utilities, declared types are
  unguarded, strings do not translate in the shipped catalogs, and POLICY P3's optional peer is absent - the entry is
  unusable by consumers.
- **P2 at the boundary:** add the dual ESM+CJS `exports["./scanner"]` map entry (paths
  `./lib/types/scanner/index.d.mts`, `./lib/esm/scanner/index.js`, `./lib/types/scanner/index.d.cts`,
  `./lib/cjs/scanner/index.cjs`, `./lib/esm/scanner/index.js`; no styles export), declare `@zxing/browser` `^0.1.5` and
  `@zxing/library` `^0.21.3` as optional peerDependencies with `peerDependenciesMeta` optional (no
  `@zxing/ngx-scanner`, no `dependencies`/devDependencies, no install or lockfile change), add
  `@source "./scanner/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and regenerate `src/assets/core.css` with
  `npm run build:lib-css`, add the scanner declaration/import/symbol to
  `tests/integration/for-react-declaration-resolution.spec.ts`, add the `scanner` catalog keys in the entry merge stage,
  and add `tests/integration/scanner-packaging.spec.ts` mirroring `calendar-packaging.spec.ts`. All shared edits land in
  the final commit on top of the branch tip preserving concurrent rows' lines; no `demo/**` file is touched (page
  features defer to R33). Blast radius: entry files, specs, two catalog files, package manifest, Tailwind source,
  generated core CSS and the declaration guard. Pros: complete consumer-ready entry, zero-setup styling, guarded
  declarations, deterministic packaging proof, optional peer per P3 and no dependency install. Cons: the final shared
  commit must be serialized after concurrent W3 writers; peer declarations are a manifest edit flagged for owner review
  vs the for-angular devDependencies-only practice.
- **P3 structural:** ship a component CSS file plus a `./scanner/styles.css` export and a `scripts/bundle-styles.mjs`
  block, or add the vendor as devDependency/dependency like for-angular. Cons: fights C4 (Tailwind utilities, no
  component CSS), duplicates theme classes, adds a dead stylesheet entry, and the reference SCSS only sets
  `:host { display: block; }`; a devDependency needs install/lockfile changes the run forbids and contradicts POLICY P3.

**Judgement:** P2 wins (C4, C7, P1, P3, zero-setup stylesheet, guarded declarations, no install). P1 leaves the entry
unusable; P3 loses the Tailwind-only contract and/or requires forbidden install. Flagged for review because the shared
manifest/Tailwind/catalog/peer edits must be merged with concurrent rows and the optional-peer declaration differs from
the for-angular devDependencies-only practice.
