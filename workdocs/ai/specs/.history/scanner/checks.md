# Scanner checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run helpers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/scanner-helpers.spec.ts`
Run component: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scanner.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/scanner-theme-parity.spec.ts`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/scanner-packaging.spec.ts`
Run guards: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/for-react-declaration-resolution.spec.ts tests/unit/i18n/loader.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run storybook: `npm run build-storybook`
Plan: `workdocs/ai/specs/features/scanner/plan.md`

18 checks in 3 slices · 5 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
helpers 6, component 31, parity 2, packaging 6.

## Checks

### S1 - helpers, theme, catalog and styles

**C1** - scanner.helpers exports exactly the seven reference helpers with format normalization, ZXing code conversion, pause window, manual limit/trim and device wrap semantics (AC 1)
Proof: run helpers | ✓ exports only the seven reference helpers
Proof: run helpers | ✓ normalizes formats to known defaults without duplicates
Proof: run helpers | ✓ converts scanner formats to zxing format codes and back
Proof: run helpers | ✓ reports reads inside the pause window and allows after it
Proof: run helpers | ✓ limits manual input length and trims blank values
Proof: run helpers | ✓ wraps the next device index and returns null for one or no devices

**C2** - theme.ts exports the reference types constants and scannerTheme byte-equal to for-angular 74f36f56 with only type imports (AC 2)
Proof: run parity | ✓ matches scannerTheme to the for-angular reference at 74f36f56
Proof: run component | ✓ ships the component folder theme stories README and registration helper
Proof: `! grep -q "^import " src/scanner/components/scanner/theme.ts`

**C3** - Both catalogs carry the scanner namespace with the eighteen reference keys copied from the reference (AC 3)
Proof: run component | ✓ scanner catalog has the same keys in en and pt with the three error reasons
Proof: `grep -q '"scanner"' src/lib/i18n/data/en.json && grep -q '"scanner"' src/lib/i18n/data/pt.json`

**C4** - Every scanner theme colour has a dark counterpart and the Tailwind source and core CSS carry the scanner utilities with no component CSS file (AC 4)
Proof: run parity | ✓ scanner theme uses a dark class for every colour it sets
Proof: `grep -q 'source "./scanner' src/tailwind.lib.css`
Proof: `grep -q "dcf-scanner" src/assets/core.css`
Proof: `! find src/scanner -name '*.css' | grep -q .`

### S2 - DecafScanner component, engine boundary and entry surface

**C5** - The component folder ships component theme README stories and registration helper with the reference story set and documented contracts (AC 5)
Proof: run component | ✓ ships the component folder theme stories README and registration helper
Proof: run component | ✓ documents the entry and component contracts in the READMEs

**C6** - DecafScanner accepts the reference props/defaults merges theme uses a stable uid renders under StrictMode and SSR and never uses forwardRef (AC 6)
Proof: run component | ✓ accepts the reference props defaults and node event bridge
Proof: run component | ✓ joins the theme root classes with the caller className and sets a stable data-uid
Proof: run component | ✓ renders under StrictMode and on the server without window and never uses forwardRef

**C7** - DecafScanner renders every theme slot the translated toolbar/preview/status strings and dark palette with no HTML sink (AC 7, AC 14)
Proof: run component | ✓ renders every theme slot and overrides every slot
Proof: run component | ✓ renders the translated preview toolbar and status strings
Proof: run component | ✓ toggles the dark palette class through the media service and ignores it when disabled

**C8** - The lazy engine adapter is the only zxing reference loads the framework-neutral core dynamically and starts the reader with converted formats cover fit and a named spinner (AC 8)
Proof: run component | ✓ renders the scanner engine with converted formats and cover fit, with a named spinner until permission is granted
Proof: run packaging | ✓ loads no ngx-scanner or angular packages from the scanner entry
Proof: `test "$(grep -rl '@zxing' src/scanner --include='*.ts' --include='*.tsx' | sort)" = "src/scanner/zxing-engine.ts"`

**C9** - Reads emit once inside pauseAfterScan cover accepted formats ignore empty or unknown formats and map throwing accessors to unknown (AC 9)
Proof: run component | ✓ emits once per code inside pauseAfterScan: 0 and 1500 ms give one, 0 and 2500 ms give two
Proof: run component | ✓ default formats accept data_matrix, code_128 and qr_code only; listed formats are accepted; invalid strings are ignored
Proof: run component | ✓ a read without text emits nothing and raises no error

**C10** - Destroy stops the engine once tears down overlays leaves no timer and is StrictMode safe (AC 10)
Proof: run component | ✓ destroy stops the engine and leaves no timer of its own behind
Proof: run component | ✓ renders under StrictMode and on the server without window and never uses forwardRef

**C11** - camerasFound selects the first device the switch cycles and wraps disabled with 0 or 1 device and the torch toggles and swaps the icon only when compatible (AC 11)
Proof: run component | ✓ camerasFound selects the first device; the switch button cycles and wraps, disabled with 0 or 1 device
Proof: run component | ✓ the torch button toggles the torch and swaps the bolt icon; disabled while torchCompatible is not true

**C12** - Permission refused camerasNotFound or a scan error opens the modal with the reason message emits failed hides the preview and showClose/fullscreen follow the reference (AC 12)
Proof: run component | ✓ refused permission, camerasNotFound or a scan error opens the modal with the reason message, emits failed and hides the preview
Proof: run component | ✓ showClose renders a close button that emits closed; hidden by default
Proof: run component | ✓ fullscreen false fills the container width; true is fixed inset-0

**C13** - Try again restarts the engine no-camera offers no retry and closing the error modal keeps the error state with the toolbar usable (AC 12)
Proof: run component | ✓ Try again closes the modal and starts the engine again
Proof: run component | ✓ the no-camera reason offers no Try again
Proof: run component | ✓ closing the error modal keeps the error state with the toolbar usable

**C14** - Manual entry opens with a focused input emits trimmed manual results disables blank Confirm closes on Cancel or backdrop suppresses camera reads and limits length (AC 13)
Proof: run component | ✓ allowManualInput shows the scanner.manual.open button, opening a modal with a focused input, Confirm and Cancel
Proof: run component | ✓ Confirm or Enter emits the trimmed text with format null and source manual, then closes and clears
Proof: run component | ✓ a blank value disables Confirm and emits nothing
Proof: run component | ✓ Cancel or the backdrop closes, clears and emits nothing
Proof: run component | ✓ no camera read is emitted while the manual modal is open
Proof: run component | ✓ input beyond manualMaxLength (default 256) is not accepted

**C15** - Modals move focus in and return it to the opener icon-only buttons are named touch targets and the theme pairs every colour with a dark class (AC 14)
Proof: run component | ✓ modals take the focus and return it to the opener; icon-only buttons are named touch targets
Proof: run parity | ✓ scanner theme uses a dark class for every colour it sets

**C16** - The entry exports fourteen runtime names registers ngx-decaf-scanner explicitly as display and contains no ngx-scanner or Angular dependency (AC 15)
Proof: run component | ✓ does not register ngx-decaf-scanner on import and registers it idempotently on request
Proof: run packaging | ✓ resolves ./scanner through plain-node ESM and exposes the fourteen exports
Proof: run packaging | ✓ loads ./scanner through plain-node CJS and exposes the fourteen exports
Proof: `! grep -rnE "@zxing/ngx-scanner|@angular|@ionic/angular" src/scanner`

### S3 - specs, packaging, documentation and row gates

**C17** - The four scanner specs carry the fixed test names and counts and the packaging spec proves the dual ESM+CJS export optional zxing peers fourteen exports no ngx-scanner or angular packages and root isolation (AC 16, AC 17)
Proof: run packaging | ✓ declares ./scanner as a dual ESM+CJS export with optional zxing peers
Proof: run packaging | ✓ resolves ./scanner through plain-node ESM and exposes the fourteen exports
Proof: run packaging | ✓ loads ./scanner through plain-node CJS and exposes the fourteen exports
Proof: run packaging | ✓ loads no ngx-scanner or angular packages from the scanner entry
Proof: run packaging | ✓ keeps the scanner surface out of the CJS package root
Proof: run packaging | ✓ keeps the scanner surface out of the ESM package root
Proof: run lib | esm and cjs subpath parity

**C18** - READMEs document the new contracts every row gate exits 0 the POLICY S2 specs stay green and the visual check and concurrent-work preservation are recorded (AC 17, AC 18)
Proof: run component | ✓ documents the entry and component contracts in the READMEs
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run guards | Test Suites: 2 passed, 2 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run full | Tests:
Proof: run storybook | Storybook build completed successfully
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/scanner/REPORT.md`
Proof: `grep -q "Concurrent work preserved" workdocs/ai/specs/features/scanner/REPORT.md`
Proof: `! test -e demo/pages/ScannerPage.tsx`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (5) | helpers theme C2 · component folder C5 · engine/lifecycle C8 · entry surface C16 · catalog packaging shared C17 | - |
| acceptance criteria (18) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C7 · AC8 C8 · AC9 C9 · AC10 C10 · AC11 C11 · AC12 C12, C13 · AC13 C14 · AC14 C15 · AC15 C16 · AC16 C17 · AC17 C17 · AC18 C18 | - |
| helpers (7) | fromZxingFormat C1 · isWithinPause C1 · limitManualInput C1 · nextScannerDeviceIndex C1 · normalizeFormats C1 · normalizeManualInput C1 · toZxingFormats C1 | - |
| formats (8) | qr_code C1 · data_matrix C1 · code_128 C1 · code_39 C1 · ean_13 C1 · ean_8 C1 · upc_a C1 · upc_e C1 | - |
| error reasons (3) | permission-denied C12 · no-camera C12 · unknown C12 | - |
| theme slots (20) | root C7 · rootFullscreen C7 · toolbar C7 · iconButton C7 · textButton C7 · frame C7 · preview C7 · mask C7 · maskArea C7 · status C7 · spinner C7 · srOnly C7 · dialog C7 · dialogTitle C7 · dialogText C7 · dialogActions C7 · primaryButton C7 · secondaryButton C7 · inputLabel C7 · input C7 | - |
| component props (17) | theme C6 · node C6 · formats C9 · pauseAfterScan C9 · showCropMask C7 · allowManualInput C14 · manualMaxLength C14 · showClose C12 · fullscreen C12 · className C6 · uid C6 · locale C6 · refreshing C6 · enableDarkMode C7 · onScanned C9 · onFailed C12 · onClosed C12 | - |
| runtime exports (14) | DecafScanner C16 · registerScannerComponents C16 · scannerTheme C2 · DEFAULT_SCANNER_FORMATS C2 · SCANNER_FORMATS C2 · SCANNER_MANUAL_MAX_LENGTH C2 · SCANNER_PAUSE_AFTER_SCAN C2 · fromZxingFormat C1 · isWithinPause C1 · limitManualInput C1 · nextScannerDeviceIndex C1 · normalizeFormats C1 · normalizeManualInput C1 · toZxingFormats C1 | - |
| types (6) | IScannerError C2 · IScannerTheme C2 · ScannerErrorReason C2 · ScannerFormat C2 · ScanResult C2 · DecafScannerProps C6 | - |
| catalog keys (18) | preview C3 · loading C3 · actions.switchCamera C3 · actions.torchOn C3 · actions.torchOff C3 · actions.close C3 · manual.open C3 · manual.title C3 · manual.label C3 · manual.placeholder C3 · manual.confirm C3 · manual.cancel C3 · errors.title C3 · errors.retry C3 · errors.close C3 · errors.permission-denied C3 · errors.no-camera C3 · errors.unknown C3 | - |
| stories (8) | Default C5 · RetailFormats C5 · WithClose C5 · Minimal C5 · ShortManualEntry C5 · Fullscreen C5 · DarkMode C5 · ThemeOverride C5 | - |
| row specs (4) | scanner-helpers C1 · components/scanner C5 · scanner-theme-parity C2 · scanner-packaging C17 | - |
| updated guards (2) | for-react-declaration-resolution C18 · i18n loader C18 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C18 · security-f3-url-allowlist C18 · barcode-sink-gate C18 · fa1-empty-state-xss C18 · fa2-svg-sanitizer C18 | - |
| row gates (8) | lint C18 · tsc C18 · test:all C18 · build:prod C18 · test:lib C18 · circular C18 · check-program C18 · storybook C18 | - |

## Swept

- validation: C1, C3, C4, C14 - format normalization and conversion, catalog key parity, theme colour classes and manual input length/trim
- failure modes: C8, C9, C12, C13 - engine start failures, throwing read accessors, permission refusal, no camera, scan errors and retry
- idempotency: C10, C16 - second stop changes nothing, tag registration is idempotent and retry resets state before restart
- authorization: n/a - the browser asks the user for camera permission; the component declares no server access policy
- concurrency: C6, C10, C14 - `StrictMode` effect re-run is safe, manual modal suppresses camera reads and the final shared commit keeps one writer per shared file
- data lifecycle: n/a - nothing is persisted, migrated or stored; the stream is released on stop/unmount
- dependency failure: C8, C12, C16 - missing vendor package at import/build time (lazy adapter), no camera/permission and no ngx-scanner or Angular resolution in the scanner entry
- state transitions: C9, C11, C12, C13, C14 - permission/active/error transitions, device switch, retry, modal close and manual open/confirm/cancel
- observability: C12, C18 - failed reads and engine failures emit `failedEvent`/`onFailed`; `REPORT.md` records the Storybook visual check and gate results

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the concurrent
  work preserved (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals
  written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`); baseline tsc errors from concurrent R28 gantt
  work are flagged for the owner; the catalog addition and optional peer declaration are flagged for review
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
