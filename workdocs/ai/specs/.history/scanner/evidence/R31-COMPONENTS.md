# R31 components evidence (S1-S2)

- Run: 2026-12-30, delegate `implementer`, working folder
  `/home/demerson/development/pdm/decaf/decaf-ts/for-react`.
- Scope: R31 scanner slices S1 (helpers, theme/types, lazy ZXing engine adapter, `scanner` catalog
  namespace, helper/parity specs) and S2 (`DecafScanner`, stories, READMEs, registration, entry
  surface, component spec and engine stub). S3 shared lines/packaging/gates are deferred to the
  row integration as instructed by the task prompt.
- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the
  for-react rewrite before R13 run A`, branch `DECAF-895_newForReact`).
- No commit, push, install, worktree or subagent was used. Existing concurrent work was preserved:
  no edit to `package.json`, `package-lock.json`, `scripts/**`, `src/tailwind.lib.css`,
  `src/assets/core.css`, `demo/**`, `tests/integration/**`, shared guards, other rows or
  `workdocs/ai/specs/features/scanner/REPORT.md`. `src/lib/i18n/data/{en,pt}.json` were edited only
  by adding the top-level `scanner` namespace (the pre-existing concurrent `camera` namespace was
  left untouched).

## Created / changed files

Created:

- `src/scanner/scanner.helpers.ts`
- `src/scanner/zxing-engine.ts`
- `src/scanner/register-scanner.ts`
- `src/scanner/public-api.ts`
- `src/scanner/index.ts`
- `src/scanner/README.md`
- `src/scanner/components/scanner/theme.ts`
- `src/scanner/components/scanner/DecafScanner.tsx`
- `src/scanner/components/scanner/DecafScanner.stories.tsx`
- `src/scanner/components/scanner/README.md`
- `tests/unit/scanner-helpers.spec.ts`
- `tests/unit/scanner-theme-parity.spec.ts`
- `tests/unit/scanner/zxing-engine.stub.ts`
- `tests/unit/components/scanner.spec.tsx`
- `workdocs/ai/specs/features/scanner/evidence/R31-COMPONENTS.md` (this file)

Changed:

- `src/lib/i18n/data/en.json` (+`scanner` namespace, 18 leaf keys, copied verbatim from for-angular
  `74f36f56:src/assets/i18n/en.json`; byte-for-byte JSON value equality verified)
- `src/lib/i18n/data/pt.json` (+`scanner` namespace, 18 leaf keys, copied verbatim from for-angular
  `74f36f56:src/assets/i18n/pt.json`; byte-for-byte JSON value equality verified)

## Focused proofs

All commands run from the working folder; heavy global gates/builds were not run because the task
prompt limits this delegate to focused tests and the tree holds concurrent delegates.

| Gate / proof | Command | Result |
| --- | --- | --- |
| Helpers C1 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/scanner-helpers.spec.ts` | exit 0, 6 passed |
| Parity C2/C4/C15 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/scanner-theme-parity.spec.ts` | exit 0, 2 passed |
| Component C5-C16 | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scanner.spec.tsx` | exit 0, 31 passed |
| All focused specs | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/scanner.spec.tsx tests/unit/scanner-helpers.spec.ts tests/unit/scanner-theme-parity.spec.ts` | exit 0, `Test Suites: 3 passed, 3 total`, `Tests: 39 passed, 39 total` |
| Scoped lint | `npx eslint src/scanner tests/unit/components/scanner.spec.tsx tests/unit/scanner-helpers.spec.ts tests/unit/scanner-theme-parity.spec.ts tests/unit/scanner/zxing-engine.stub.ts` | exit 0, no output |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| C2 type-only theme | `! grep -q "^import " src/scanner/components/scanner/theme.ts` | `C2-ok` |
| C3 catalogs | `grep -q '"scanner"' src/lib/i18n/data/en.json && grep -q '"scanner"' src/lib/i18n/data/pt.json` | `ok` (both 18 scanner leaves; JSON equals reference) |
| C4 no component CSS | `! find src/scanner -name '*.css' \| grep -q .` | `ok` |
| C8 vendor naming | `test "$(grep -rl '@zxing' src/scanner --include='*.ts' --include='*.tsx' \| sort)" = "src/scanner/zxing-engine.ts"` | output only `src/scanner/zxing-engine.ts` |
| C16 no Angular/ngx | `! grep -rnE '@zxing/ngx-scanner\|@angular\|@ionic/angular' src/scanner` | `C16-ok` |
| C16 entry surface test | included in component spec | 14 runtime names exact; registration idempotent and not at import |
| C18 no demo page | `test ! -e demo/pages/ScannerPage.tsx` | `ok` |

### Fixed test-name/count checks

- `grep -c '^  it(' tests/unit/components/scanner.spec.tsx` -> `31`
- `grep -c '^  it(' tests/unit/scanner-helpers.spec.ts` -> `6`
- `grep -c '^  it(' tests/unit/scanner-theme-parity.spec.ts` -> `2`

### Exact focused Jest tail

```text
PASS tests/unit/components/scanner.spec.tsx
  DecafScanner
    ✓ ships the component folder theme stories README and registration helper (61 ms)
    ✓ documents the entry and component contracts in the READMEs (58 ms)
    ✓ accepts the reference props defaults and node event bridge (104 ms)
    ✓ renders under StrictMode and on the server without window and never uses forwardRef (72 ms)
    ✓ joins the theme root classes with the caller className and sets a stable data-uid (63 ms)
    ✓ renders every theme slot and overrides every slot (227 ms)
    ✓ renders the translated preview toolbar and status strings (112 ms)
    ✓ toggles the dark palette class through the media service and ignores it when disabled (107 ms)
    ✓ renders the scanner engine with converted formats and cover fit, with a named spinner until permission is granted (67 ms)
    ✓ emits once per code inside pauseAfterScan: 0 and 1500 ms give one, 0 and 2500 ms give two (110 ms)
    ✓ default formats accept data_matrix, code_128 and qr_code only; listed formats are accepted; invalid strings are ignored (202 ms)
    ✓ a read without text emits nothing and raises no error (65 ms)
    ✓ destroy stops the engine and leaves no timer of its own behind (146 ms)
    ✓ showCropMask draws a decorative overlay over the preview; decoding still reads the whole frame (107 ms)
    ✓ camerasFound selects the first device; the switch button cycles and wraps, disabled with 0 or 1 device (158 ms)
    ✓ the torch button toggles the torch and swaps the bolt icon; disabled while torchCompatible is not true (68 ms)
    ✓ showClose renders a close button that emits closed; hidden by default (150 ms)
    ✓ fullscreen false fills the container width; true is fixed inset-0 (62 ms)
    ✓ refused permission, camerasNotFound or a scan error opens the modal with the reason message, emits failed and hides the preview (359 ms)
    ✓ Try again closes the modal and starts the engine again (93 ms)
    ✓ the no-camera reason offers no Try again (200 ms)
    ✓ closing the error modal keeps the error state with the toolbar usable (164 ms)
    ✓ allowManualInput shows the scanner.manual.open button, opening a modal with a focused input, Confirm and Cancel (92 ms)
    ✓ Confirm or Enter emits the trimmed text with format null and source manual, then closes and clears (120 ms)
    ✓ a blank value disables Confirm and emits nothing (89 ms)
    ✓ Cancel or the backdrop closes, clears and emits nothing (118 ms)
    ✓ no camera read is emitted while the manual modal is open (91 ms)
    ✓ input beyond manualMaxLength (default 256) is not accepted (169 ms)
    ✓ modals take the focus and return it to the opener; icon-only buttons are named touch targets (119 ms)
    ✓ does not register ngx-decaf-scanner on import and registers it idempotently on request (59 ms)
    ✓ scanner catalog has the same keys in en and pt with the three error reasons (58 ms)

PASS tests/unit/scanner-theme-parity.spec.ts
  R31 scanner theme parity
    ✓ matches scannerTheme to the for-angular reference at 74f36f56 (31 ms)
    ✓ scanner theme uses a dark class for every colour it sets (2 ms)

PASS tests/unit/scanner-helpers.spec.ts
  scanner helpers
    ✓ exports only the seven reference helpers (1 ms)
    ✓ normalizes formats to known defaults without duplicates (1 ms)
    ✓ converts scanner formats to zxing format codes and back (1 ms)
    ✓ reports reads inside the pause window and allows after it (1 ms)
    ✓ limits manual input length and trims blank values (1 ms)
    ✓ wraps the next device index and returns null for one or no devices (1 ms)

Test Suites: 3 passed, 3 total
Tests:       39 passed, 39 total
Snapshots:   0 total
Time:        5.012 s, estimated 5 s
Ran all test suites matching /tests\/unit\/components\/scanner.spec.tsx|tests\/unit\/scanner-helpers.spec.ts|tests\/unit\/scanner-theme-parity.spec.ts/i.
```

### Static proof outputs

```text
--- C8
src/scanner/zxing-engine.ts
--- C2
C2-ok
--- C16
C16-ok
--- helper exports
7
```

## Deviations / decisions flagged for review

- **DECISION FLAGGED FOR REVIEW: scanner component spec replaces `@ionic/react` with a deterministic
  test double vs rendering the real Ionic web components in jsdom** — real `IonModal`/`IonSpinner`
  in jsdom schedule deferred Stencil present/dismiss work that races across tests (stale
  `didDismiss`, focus trap moving focus to `Try again`, and a Node crash in Ionic `dismissNestedModals`
  on teardown). Production `DecafScanner` still imports and renders the real `IonModal`/`IonSpinner`
  from `@ionic/react`; the spec double renders the modal body on `ionMount` and forwards
  `onDidPresent`/`onDidDismiss`, matching the documented test gotcha.
- **DECISION FLAGGED FOR REVIEW: component overlay teardown uses a microtask remove plus `present`
  neutralization, not an animation frame timer** — C10 requires no timer of the component and
  StrictMode safety; the unmount cleanup sets `isOpen=false`, makes `present` a no-op, and removes
  connected modal elements in `Promise.resolve()`. Real overlays unmount with React; no timer is
  registered from `src/scanner/**`.
- **DECISION FLAGGED FOR REVIEW: shared catalogs `src/lib/i18n/data/{en,pt}.json` were edited with
  only the top-level `scanner` namespace** — required by S1/AC3 and explicitly in this delegate's
  allowed scope; the concurrent `camera` namespace already present in the working tree was preserved.
- **DECISION FLAGGED FOR REVIEW: S2 component spec does not run the S3 packaging/visual gates** —
  `tests/integration/scanner-packaging.spec.ts`, `package.json` export/peers, Tailwind `@source`,
  regenerated `core.css`, declaration guard, full suite/build/test:lib/storybook and the Storybook
  visual check belong to the row's final shared integration; this delegate was forbidden from editing
  shared files and asked to run focused tests only. C4 tailwind/core and C17/C18 proofs remain pending
  integration.
- Pending optional peers for integration: `@zxing/browser` `^0.1.5` and `@zxing/library` `^0.21.3`
  under `peerDependencies` with `peerDependenciesMeta` optional; no install or lockfile change was
  made, and no `@zxing/ngx-scanner` was added.
- Token report: `not available` (the harness exposes no token counters for this delegate run).

## Documented symbols

- `src/scanner/scanner.helpers.ts`: `normalizeFormats`, `toZxingFormats`, `fromZxingFormat`,
  `isWithinPause`, `limitManualInput`, `normalizeManualInput`, `nextScannerDeviceIndex`.
- `src/scanner/components/scanner/theme.ts`: `ScannerFormat`, `ScanResult`, `ScannerErrorReason`,
  `IScannerError`, `SCANNER_FORMATS`, `DEFAULT_SCANNER_FORMATS`, `SCANNER_PAUSE_AFTER_SCAN`,
  `SCANNER_MANUAL_MAX_LENGTH`, `IScannerTheme`, `scannerTheme`.
- `src/scanner/components/scanner/DecafScanner.tsx`: `DecafScanner`, `DecafScannerProps`.
- `src/scanner/zxing-engine.ts`: `IScannerCode`, `IScannerControls`, `IScannerEngineCallbacks`,
  `IScannerEngineOptions`, `IScannerEngine`, `createScannerEngine`, `startScannerEngine`.
- `src/scanner/register-scanner.ts`: `registerScannerComponents`.
- `src/scanner/public-api.ts` re-exports the fourteen runtime names and six public types;
  `src/scanner/index.ts` exports the namespace surface.

STATUS: DONE (S1-S2 complete; S3 shared integration pending by design)
