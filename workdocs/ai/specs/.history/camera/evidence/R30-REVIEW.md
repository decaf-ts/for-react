# R30 camera - independent reviewer report

- Base commit / head: `d42839210fd30e6b0f590e90489b445699e421cd` (R30 is uncommitted in the
  shared working tree, as the implementer lane prompts directed).
- Spec folder: `workdocs/ai/specs/features/camera/` (`plan.md`, `checks.md`, `REPORT.md`,
  `evidence/`), reference `../for-angular` at `80bb2db4` (read-only).
- Code index: not used - no `.codegraph/` and no `graphify-out/` index exists in this checkout;
  the planner `## Code map` paths were followed and callers of the reused pieces (`useRgxBase`,
  `useTranslate`, `mergeTheme`, `RgxRenderingEngine.registerComponent`, `IonSpinner`) were
  inspected directly.
- Sensitive data: none in the R30 diff, `REPORT.md`, `evidence/`, catalogs or new specs
  (scanned for credentials, tokens, keys, connection strings, IPs and zero-width characters; no
  `workdocs/ai/project/secret-allowlist.md` exists).

## Verdict: APPROVED

No refusing findings. Notes below only.

## Findings

None refusing.

Notes (non-blocking):

- NOTE: `tests/unit/components/camera.spec.tsx` prints React `act(...)` console errors in
  `stop() and destroy ...` (lines around 820 and 840) when the late stream resolves after
  `start()`; the suite still passes (32/32) and no assertion depends on it.
- NOTE: the implementer's `REPORT.md` gate table records `npm run lint` exit 1 and
  `npm run build-storybook` exit 1 due to concurrent R32 `src/terminal/**` work, and
  `test:all` 352 suites / 3911 tests, `test:lib` 14 esm / 13 cjs / 54 targets. At the review
  head the concurrent fixes/rows have landed: `npm run lint` exit 0, `npm run build-storybook`
  exit 0, `test:all` 354 suites / 3928 tests, `test:lib` 16 esm / 15 cjs / 62 targets. The R30
  proofs themselves match (camera unit specs 32 tests, packaging+declaration guard 12 tests,
  POLICY S2 45 tests, `./camera` esm/cjs/import-types/require-types targets PASS).
- NOTE: root `README.md` received the `./camera` subpath bullet and `### Camera` section while
  `plan.md` Out of scope lists root `README.md` as R33's; the implementer flagged it, the
  reviewer prompt scopes `README` as a shared integration change, and the wording is accurate.
- NOTE: `C15` grep proof `! grep -rnE "@zxing|@angular|@ionic/angular" src/camera` is satisfied
  by the docs saying "scanner package" instead of a literal `@zxing` name; the code imports no
  vendor/Angular package (the packaging spec proves no `@zxing/`/`@angular/` package loads).
- NOTE: code-reviewer structural script (supporting evidence only): `code_quality_checker.py
  src/camera` score 92.4 / grade A (0 SOLID violations); `DecafCamera` function length and
  complexity are heuristic observations, not defects. `pr_analyzer.py` sees an empty commit
  range because R30 is uncommitted, so it contributes nothing to this row.
- NOTE: spec folder is untracked at the base commit (no committed prior spec version to diff);
  the `**Approved**` line is present and the 18 checks, 5 doors and fixed test counts match
  the implemented specs.

## Implementation check (doors 1-5, AC1-AC18)

- Door 1: `src/camera/camera.helpers.ts` exports exactly the four reference helpers with the
  reference semantics; `src/camera/components/camera/theme.ts` exports the reference types,
  constants (`480`, `0.75`, `image/jpeg`) and 10-slot `cameraTheme` deep-equal to for-angular
  `80bb2db4` (parity spec compares against `git show 80bb2db4`), no runtime import.
- Door 2: `src/camera/components/camera/{DecafCamera.tsx,theme.ts,README.md,DecafCamera.stories.tsx}`
  present; React 19 function component, no `forwardRef`, `ref` prop via `useImperativeHandle`
  with live `state`/`devices`/`torch`/`hasTorch` and the five methods; reference props and
  defaults; `mergeTheme`; `useId` uid fallback; reference root/frame/video/status/error markup;
  `IonSpinner name="crescent" aria-hidden="true"` in the `role="status" aria-busy="true"`
  region with `sr-only` text; `role="alert"` translated error; frame hidden in error; no HTML
  sink; StrictMode/SSR tested.
- Door 3: stream lifecycle matches the reference (autostart, `facingMode`/`deviceId.exact`,
  generation-guarded stale-stream release, `readyState >= 2`/`loadeddata`, track cleanup on
  stop/unmount, idempotent stop, device list + wrap switch, torch capability/applyConstraints,
  capture defaults/options/`camera not ready`, mirroring/fullscreen, E8 callbacks plus
  `node.emit` with `failedEvent`/`devicesFoundEvent`/`readyEvent`).
- Door 4: `src/camera/public-api.ts` exports exactly the ten runtime names and eight types;
  `src/camera/register-camera.ts` calls
  `RgxRenderingEngine.registerComponent("ngx-decaf-camera", DecafCamera, { kind: "display" })`
  idempotently with no import side effect; `src/camera/index.ts` re-exports `public-api.ts`; no
  `@zxing`/`@angular`/`@ionic/angular` or third-party camera import; no dependency change.
- Door 5: catalogs `src/lib/i18n/data/{en,pt}.json` carry the `camera` namespace equal to
  for-angular `src/assets/i18n/{en,pt}.json`; `package.json` adds only the dual ESM+CJS
  `exports["./camera"]` (no styles export); `src/tailwind.lib.css` has
  `@source "./camera/**/*.{ts,tsx}";`; `src/assets/core.css` regenerated and carries camera
  utilities; `tests/integration/for-react-declaration-resolution.spec.ts` covers `DecafCamera`;
  camera READMEs document contracts, no-vendor and gotchas; no `demo/**` camera page exists.
- Flagged decisions in `REPORT.md` were spot-checked against the code: R16 parallel, dependency
  determination/no exclusion (no vendor, no Angular package), React 19 ref handle/E8 mapping,
  catalog addition, folder layout/registration, shared commit, no demo page, baseline tsc.
  The concurrent baseline tsc errors in `src/gantt/**` are gone at head.

## Fixed test names and counts

- `tests/unit/camera-helpers.spec.ts`: 6 tests, all six `checks.md` names matched.
- `tests/unit/components/camera.spec.tsx`: 24 tests, all 24 `checks.md` names matched.
- `tests/unit/camera-theme-parity.spec.ts`: 2 tests, both names matched.
- `tests/integration/camera-packaging.spec.ts`: 6 tests, all six names matched.

## Proof reruns at head (sequential, foreground)

| Proof / gate | Command | Result |
| --- | --- | --- |
| helpers + component + parity | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/camera-helpers.spec.ts tests/unit/camera-theme-parity.spec.ts tests/unit/components/camera.spec.tsx` | exit 0, 3 suites, 32 tests passed (1.6s) |
| packaging + declaration guard + i18n loader | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/camera-packaging.spec.ts tests/integration/for-react-declaration-resolution.spec.ts tests/unit/i18n/loader.spec.ts` | exit 0, 3 suites, 27 tests passed (4.8s) |
| POLICY S2 specs | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx` | exit 0, 5 suites, 45 tests passed (1.3s) |
| lint | `npm run lint` | exit 0 (7.9s) |
| type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0 (6.6s) |
| full tests | `npm run test:all` | exit 0, 354 suites, 3928 tests passed (2m17s) |
| library build + built-artifact gate | `npm run build:prod && npm run test:lib` | exit 0; `build-lib-css` wrote `src/assets/core.css`; `test:lib OK - 16 esm, 15 cjs and 62 declared targets verified`; `./camera` esm/cjs/import-types/require-types PASS (26s) |
| circular | `npm run test:circular` | exit 0, no circular dependency (1.3s) |
| program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| storybook | `npm run build-storybook` | exit 0, Storybook build completed successfully (18s) |
| demo | `npm run build:demo` | exit 0 (18.7s) |

Static proofs (`C2`, `C3`, `C4`, `C15`, `C17`, `C18`): all green (`theme.ts` has no `^import`;
`camera` key in both catalogs; `@source "./camera` in `src/tailwind.lib.css`; `dcf-camera` in
`src/assets/core.css`; no CSS file under `src/camera`; no `@zxing`/`@angular`/`@ionic/angular`
under `src/camera`; `"./camera"` in `package.json` with no `./camera/styles.css`; `DecafCamera`
in the declaration guard; `Storybook visual check` and `Concurrent work preserved` in
`REPORT.md`; no `demo/pages/CameraPage.tsx`).

## Live scenario

See `review-head-live-notes.md` and the four `review-head-*.png` captures. Storybook story
`Entries/Camera` renders the translated error alert without camera permission, the manual-start
frame and controls at 375 px and 1280 px, the dark panel, the mirroring on/off classes, the
fullscreen slots and the theme override. Real camera/torch/permission behavior stays a device
check, as documented.

## Token report (manual caveat)

The implementer's `## Tokens` line is present (`not available`); the harness exposes no token
counts to this reviewer either.

STATUS: DONE
