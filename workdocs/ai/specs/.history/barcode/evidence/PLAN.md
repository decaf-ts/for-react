# Planner trace - R19 barcode

## Classification and route

- Route: **spec** (`plan.md` + `checks.md`). R19 is a roadmap feature row touching more than 10 files: the barcode
  renderer folder (4 modules + README), the component folder (component, theme, README, story), entry barrels and
  registration, 4 unit specs, 2 integration specs, the entry README and the demo call-site. No data migration, no
  breaking public contract outside this entry (the old entry surface is replaced by the reference surface per W6), and
  no completed spec exists for R19.
- Playbook: **feature** (new/changed behaviour built from a named data shape, proven on the real surface).
- R13 (`crud`), R14 (`lists-and-tables`) and R15 (`routes-page-shell`) work is uncommitted in the working tree; other
  delegates work concurrently. This planning run writes only `workdocs/ai/specs/features/barcode/`.

## Dependency check (roadmap says R19 depends on R16)

- The roadmap lists R19 after R16 (`lib-close`). The owner authorizes component rows to run concurrently "without waiting
  for R15/R16 when no logical dependency exists".
- R19 has no logical dependency on R16: it touches only `src/barcode/**`, its specs and the barcode demo call-site.
  - `DecafEmptyState` (R07, done), `useTranslate` (R02, done), `useRgxBase` (R02, done), `mergeTheme` (R05, done),
    `ReactEngineKeys.DARK_PALETTE_CLASS` (R01, done), `RgxRenderingEngine.registerComponent` / `RgxComponentRegistry`
    (R01, done) and `expectThemeOverrideRendered` (R05, done) already exist at the base commit.
  - the shipped i18n catalogs already contain `component.barcode.label`, `component.barcode.error` and
    `component.barcode.empty` in `en.json` and `pt.json` (R02 copied them whole).
  - the `./barcode` export, the ESM-only patch script, the optional `@bwip-js/browser` peer and
    `tests/integration/barcode-packaging.spec.ts` already exist.
  - R19 touches no R16-owned file (`src/lib/**` barrels, `register-defaults.ts`, `public-apis.ts`, `surface.spec.ts`,
    `rendering.spec.tsx`, legacy `Rgx*Directive` classes, `DynamicModule`).
- Flagged for review: planning/implementing R19 without waiting for R16 vs waiting for R16 - no logical dependency exists.

## Trace: what exists today

- Entry: `src/barcode/index.ts` -> `src/barcode/public-api.ts` -> `src/barcode/components/index.ts` ->
  `barcode-renderer.ts` + `Barcode.tsx`.
- Renderer (`src/barcode/components/barcode-renderer.ts`, 645 lines): `BarcodeTypes`, `BarcodeType`,
  `DEFAULT_BARCODE_OPTIONS` (with `height: 16`), `BarcodeRenderOptions` (`options?: Partial<BwippOptions>`), all allowlists
  inline, `validateBarcodeSvg`, `validateBarcodeOptions`, `validateBarcodeOption`, `renderBarcodeSvg` (synchronous,
  static `import BwipJs from '@bwip-js/browser'`, allows `backgroundcolor` override and zero padding),
  `validateBarcodeDimension`, `createBarcodeContainer` (synchronous).
- Component (`src/barcode/components/Barcode.tsx`, 101 lines): sync `useMemo` over `renderBarcodeSvg` + explicit
  `validateBarcodeSvg` gate, binds via `dangerouslySetInnerHTML` on a wrapper div; props `text`, `bcid`, `options`,
  `className`, `style`, `ariaLabel`, `role`; returns `null` on failure; alias `BarcodeComponent`; no empty/error state,
  no theme, no README folder, no story, no folder under `components/<name>/`, no registration, no dark palette handling.
- Callers: `demo/pages/BarcodePage.tsx` (imports `Barcode`, `BarcodeTypes`, `BarcodeType`, `renderBarcodeSvg`; uses a
  synchronous `useMemo` for its own preview/error/empty state); `tests/unit/barcode.spec.tsx` (SAA-1630 probe),
  `tests/unit/barcode-sink-gate.spec.tsx` (SAA-1915 AC#2), `tests/unit/barcode-renderer.spec.ts`,
  `tests/integration/barcode-demo.spec.tsx`, `tests/integration/barcode-packaging.spec.ts`. No other importer in `src/`.
- Entry docs: `src/barcode/README.md` (documents the old sync API and `Barcode` component). `package.json` exports
  `./barcode` with only `import` (`types` + `default`), patched ESM-only by `scripts/patch-barcode-exports.mjs`.
- Options/i18n: `@bwip-js/browser` `^4.11.4` optional peer installed; `component.barcode.*` translations shipped.
- Reference at `80bb2db4`: `src/barcode/barcode-renderer/{constants,interfaces,types,barcode-renderer}.ts`,
  `barcode-renderer/README.md`, `src/barcode/components/barcode/{barcode.component.ts,barcode.component.html,theme.ts,README.md,barcode.stories.ts,barcode.component.spec.ts}`,
  `public-api.ts`, `README.md`, security probe `barcode-payload.probe.spec.ts`.

## Data shape named first

- Barcode render input: `{ text: string, options?: { bcid?: BarcodeType, options?: BarcodeOverrides } }` with the
  reference allowlists and bounds (`BarcodeTypes` 3 values, 4096-character payload limit, numeric/boolean/colour/font/
  enum/text option sets and inclusive ranges, `MIN_BARCODE_PADDING = 1`, white background `ffffff`, dimension pattern
  `^\d{1,5}(px)?$`).
- Render output: validated SVG markup string (single SVG-namespace `<svg>` root; elements `svg, defs, clippath, rect,
  path`; 16 allowlisted attributes; no text nodes, comments, CDATA, PIs, doctype; no scheme URIs) produced by a lazy
  dynamic import of `@bwip-js/browser`.
- Component state machine: `Empty` (value empty/whitespace -> `DecafEmptyState` + hidden container) -> `Loading`
  (effect runs on non-empty value/type/options change, container cleared, error cleared) -> `Rendered` (validated SVG
  imported as DOM node and placed with `replaceChildren`) | `Error` (`role="alert"` translated message, container
  cleared, `onRenderError` callback and `node.emit('renderErrorEvent', message)`). Superseded async results are dropped
  by a stale flag; a new input retries from any state.
- Registration surface: tag `ngx-decaf-barcode` -> `DecafBarcode` (`kind: 'display'`), explicit
  `registerBarcodeComponents()` with no import side effect (POLICY E2).

## File ownership (component-only, no W3 shared file)

R19 writes only these paths (`scopes.json` target `src/barcode/`, plus the barcode specs and the demo call-site that
W2 requires when a renamed symbol's import/call is updated):

- New/changed in the entry: `src/barcode/index.ts`, `src/barcode/public-api.ts`, `src/barcode/register-barcode.ts`,
  `src/barcode/README.md`,
  `src/barcode/barcode-renderer/{constants.ts,types.ts,interfaces.ts,barcode-renderer.ts,README.md}`,
  `src/barcode/components/barcode/{DecafBarcode.tsx,theme.ts,README.md,DecafBarcode.stories.tsx}`.
- Deleted: `src/barcode/components/Barcode.tsx`, `src/barcode/components/barcode-renderer.ts`,
  `src/barcode/components/index.ts`.
- Unit specs: `tests/unit/barcode-renderer.spec.ts`, `tests/unit/components/barcode.spec.tsx` (new),
  `tests/unit/barcode.spec.tsx`, `tests/unit/barcode-sink-gate.spec.tsx`,
  `tests/unit/barcode-theme-parity.spec.ts` (new).
- Integration specs: `tests/integration/barcode-demo.spec.tsx`, `tests/integration/barcode-packaging.spec.ts`.
- Caller migration (W2, import/call only): `demo/pages/BarcodePage.tsx`.

No W3 shared file (`package.json`, `package-lock.json`, `tsconfig*.json`, `src/lib/shared/**`,
`src/lib/engine/RgxRenderingEngine.tsx`, barrels, `register-defaults.ts`, `scripts/**`, `tests/unit/surface.spec.ts`,
`demo/App.tsx`, `demo/constants.ts`, `README.md`, `workdocs/*.md`) is edited. No i18n catalog edit. No dependency
edit. No work outside `workdocs/ai/specs/features/barcode/` by this planning run.

## Baseline and reference

- Baseline gates green (`evidence/baseline-gates.md`): tsc, scoped eslint, 3 barcode unit suites (226 tests), 2 barcode
  integration suites (11 tests), the four sibling POLICY S2 specs (41 tests), `check-program.mjs` (`ok: 34 rows, 357
  for-angular sources, 25 contracts`).
- Reference: for-angular `80bb2db4`; `src/barcode/` unchanged from `b618a724` (`evidence/reference-delta.md`).
- Base commit `d42839210fd30e6b0f590e90489b445699e421cd`; R13-R15 uncommitted work preserved.
