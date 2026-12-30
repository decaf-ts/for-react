# Baseline gates - R19 barcode

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: carries the approved R13 `crud`, R14 `lists-and-tables` and R15 `routes-page-shell` planning/implementation
  work uncommitted, plus other delegates' files - preserved as-is, not committed and not altered by this planning run.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent; `codegraph explore`
  answered `no .codegraph/ index exists`). Mapping used the source files and the for-angular reference tree.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (read-only; the `src/barcode/`
  paths are unchanged from the roadmap pin `b618a724` - `evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Scoped lint (R19 area) | `npx eslint src/barcode tests/unit/barcode-renderer.spec.ts tests/unit/barcode.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/barcode-demo.spec.tsx tests/integration/barcode-packaging.spec.ts demo/pages/BarcodePage.tsx` | exit 0, `ESLint: No issues found` |
| Scoped Jest (barcode unit) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/barcode-renderer.spec.ts tests/unit/barcode.spec.tsx tests/unit/barcode-sink-gate.spec.tsx` | exit 0, `Test Suites: 3 passed, 3 total`, `Tests: 226 passed, 226 total`, 1.796 s |
| Scoped Jest (barcode integration) | `NODE_ENV=test npx jest --watchman=false --runInBand tests/integration/barcode-demo.spec.tsx tests/integration/barcode-packaging.spec.ts` | exit 0, `Test Suites: 2 passed, 2 total`, `Tests: 11 passed, 11 total`, 2.456 s |
| POLICY S2 sibling specs | `NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx` | exit 0, `Test Suites: 4 passed, 4 total`, `Tests: 41 passed, 41 total`, 1.197 s |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

The full `npm run lint`, `npm run test:all`, `npm run test:circular` and the build-only gates (`npm run build:prod`,
`npm run test:lib`, `npm run build-storybook`, `npm run build:demo`) were not re-run by the planner: the role records
the scoped baseline gates, the working tree is shared with concurrent delegates, and the build commands write generated
output outside the allowed planning folder. The implementer runs every row gate (`plan.md` AC21, `checks.md` C17).

No gate is red before the change.

Existing behaviour the row touches (included in the scoped runs, all green):

- `src/barcode/components/Barcode.tsx` (`Barcode`, `BarcodeComponent`, `BarcodeProps`), `src/barcode/components/barcode-renderer.ts`
  (`BarcodeTypes`, `DEFAULT_BARCODE_OPTIONS`, `BarcodeRenderOptions`, `validateBarcodeSvg`, `renderBarcodeSvg`,
  `createBarcodeContainer`), `src/barcode/public-api.ts`, `src/barcode/index.ts`, `src/barcode/components/index.ts`
- `tests/unit/barcode-renderer.spec.ts` (226-test unit run covers the renderer, component and SAA-1915 sink gate
  together), `tests/unit/barcode.spec.tsx` (SAA-1630 probe), `tests/unit/barcode-sink-gate.spec.tsx` (SAA-1915 AC#2),
  `tests/integration/barcode-demo.spec.tsx`, `tests/integration/barcode-packaging.spec.ts`
- `demo/pages/BarcodePage.tsx` call-site of `Barcode` and `renderBarcodeSvg`
- library pieces the new component composes (already shipped): `DecafEmptyState`
  (`src/lib/components/empty-state/DecafEmptyState.tsx:112`), `useTranslate` (`src/lib/services/RgxContext.tsx:161`),
  `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`), `mergeTheme` (`src/lib/utils/helpers.ts:1005`),
  `ReactEngineKeys.DARK_PALETTE_CLASS` (`src/lib/engine/constants.ts:27`),
  `RgxRenderingEngine.registerComponent` (`src/lib/engine/RgxRenderingEngine.tsx:236`),
  `expectThemeOverrideRendered` (`src/lib/shared/theme-testing.ts:65`)
- shipped i18n keys `component.barcode.label`, `component.barcode.error` and `component.barcode.empty` exist in both
  `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` and equal the for-angular catalog values (R02 copied the
  catalogs whole; no catalog edit is needed)
- optional peer `@bwip-js/browser` `^4.11.4` is already declared in `package.json` `peerDependencies` (optional in
  `peerDependenciesMeta`) and installed in `node_modules`; `scripts/patch-barcode-exports.mjs` keeps `exports["./barcode"]`
  ESM-only (import condition only) and `scripts/test-lib.mjs` excludes `./barcode` from the CJS parity set - both stay
  unchanged
- POLICY S2 specs: `security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
  `fa2-svg-sanitizer`; the barcode probe (for-angular `src/lib/security-probes/barcode-payload.probe.spec.ts`, SAA-1630)
  is ported in `tests/unit/barcode.spec.tsx` and the for-react sink gate (SAA-1915 AC#2) in
  `tests/unit/barcode-sink-gate.spec.tsx`
