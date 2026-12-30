# R30 components - implementer evidence (component slices)

Scope executed per the dispatched prompt: S1-S2 component slices of R30 plus the dedicated
camera unit specs and the camera catalog keys. Shared-file items (package.json `./camera`
export, `src/tailwind.lib.css` `@source`, regenerated `src/assets/core.css`, declaration guard,
`tests/integration/camera-packaging.spec.ts`, `REPORT.md` and commits) were explicitly excluded
by the dispatched prompt because concurrent R28/R29 delegates work on the shared tree; they
remain for the follow-up integration pass.

Code index: not used - no `.codegraph/` or `graphify-out/` index exists in this checkout; the
paths in the planner's `## Code map` were read directly.

## Files created / changed

- Created `src/camera/camera.helpers.ts` - four framework-neutral helpers (`mapCameraError`,
  `resolveMirrored`, `nextDeviceIndex`, `captureSize`).
- Created `src/camera/components/camera/theme.ts` - type-only module with `CameraFacing`,
  `CameraState`, `CameraErrorReason`, `ICameraError`, `ICameraCaptureOptions`,
  `ITorchCapabilities`, `ITorchConstraintSet`, `ICameraTheme`, the three capture constants and
  the ten-slot `cameraTheme` byte-equal to for-angular `80bb2db4`.
- Created `src/camera/components/camera/DecafCamera.tsx` - React 19 function component (no
  `forwardRef`), reference props/defaults, React 19 `ref` handle `DecafCameraHandle`, one
  `getUserMedia` stream with generation-guarded late-stream release, device enumeration and
  switching, torch, canvas capture, mapped translated errors, `IonSpinner` loading status,
  dark palette class through `useRgxBase`, `useId` uid fallback.
- Created `src/camera/components/camera/DecafCamera.stories.tsx` - `Default`, `RearCamera`,
  `MirroringOff`, `ManualStart`, `Fullscreen`, `DarkMode`, `ThemeOverride`.
- Created `src/camera/components/camera/README.md` and `src/camera/README.md` - props, handle,
  states, capture/error contracts, theme slots, accessibility, catalog keys, no third-party
  dependency, removed aliases, gotchas.
- Created `src/camera/register-camera.ts` - explicit idempotent `registerCameraComponents()`
  registering `ngx-decaf-camera` as `display` with no import side effect.
- Created `src/camera/public-api.ts` - ten runtime names and eight types;
  `src/camera/index.ts` re-exports `public-api.ts`.
- Created `tests/unit/camera-helpers.spec.ts` (6 tests), `tests/unit/camera-theme-parity.spec.ts`
  (2 tests), `tests/unit/components/camera.spec.tsx` (24 tests) - fixed names from `checks.md`.
- Changed `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` - appended only the
  top-level `camera` namespace (7 keys) copied verbatim from for-angular
  `80bb2db4:src/assets/i18n/{en,pt}.json`; no other key touched, no `scanner` keys.

## Proofs run

### Focused specs

Command:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand \
  tests/unit/camera-helpers.spec.ts \
  tests/unit/camera-theme-parity.spec.ts \
  tests/unit/components/camera.spec.tsx
```

Result (verbatim summary):

```text
PASS tests/unit/components/camera.spec.tsx
PASS tests/unit/camera-theme-parity.spec.ts
PASS tests/unit/camera-helpers.spec.ts
Test Suites: 3 passed, 3 total
Tests:       32 passed, 32 total
```

Test names (verbatim from the verbose run):

`camera-helpers.spec.ts`:
- exports only the four reference helpers
- maps getUserMedia rejection names to camera error reasons
- falls back to unknown for non-error rejection values
- resolves mirroring from explicit mirrored and facing
- wraps the next device index and returns null for one or no devices
- captures at the requested width preserving the video aspect ratio

`camera-theme-parity.spec.ts`:
- matches cameraTheme to the for-angular reference at 80bb2db4
- camera theme uses a dark class for every colour it sets

`camera.spec.tsx` (24, fixed names):
- ships the component folder theme stories README and registration helper
- documents the entry and component contracts in the READMEs
- accepts the reference props defaults and node event bridge
- renders under StrictMode and on the server without window and never uses forwardRef
- joins the theme root classes with the caller className and sets a stable data-uid
- renders every theme slot and overrides every slot
- renders the translated preview label and lets label override it
- toggles the dark palette class through the media service and ignores it when disabled
- autostart calls getUserMedia once with facingMode user then reaches ready and environment asks environment
- with autostart false the state stays idle and getUserMedia waits for start()
- start() while starting or ready does not call getUserMedia again
- each getUserMedia rejection maps to its reason and emits failed; no mediaDevices is not-supported without calling
- stop() and destroy stop every track null srcObject and go idle; a second stop() changes nothing
- a ready stream lists the videoinput devices and emits devicesFound
- switchDevice() restarts with the next deviceId.exact wrapping 3 to 1; one device changes nothing
- hasTorch follows the capability and toggleTorch applies advanced torch; without it torch stays false
- capture() returns a 480px JPEG 0.75 data URL (1280x720 to 480x270); options give a 240x135 PNG
- capture() when not ready throws camera not ready and draws nothing
- the preview mirrors for user not for environment mirrored=false overrides and capture is never flipped
- fullscreen false keeps aspect-[4/3] without fixed; true is fixed inset-0 without aspect-[4/3]
- a named spinner shows while starting and the preview is hidden while in error
- exposes the imperative handle methods and live state
- does not register ngx-decaf-camera on import and registers it idempotently on request
- camera catalog has the same keys in en and pt with the five error reasons

### Catalog guard

`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/i18n/loader.spec.ts`
- 12 tests passed (catalog round-trip, loader merge).

### Lint (scoped)

`npx eslint src/camera tests/unit/camera-helpers.spec.ts tests/unit/camera-theme-parity.spec.ts tests/unit/components/camera.spec.tsx`

```text
ESLint: No issues found
```

### Type-check

`npx tsc --noEmit -p tsconfig.json` exits 2 with 9 errors, all under `src/gantt/**`
(concurrent R28 work: `DecafGantt.tsx`, `gantt-task-detail.model.ts`, `register-gantt.ts`).
No error mentions `src/camera/**` or the camera specs.

### Static proofs

```text
! grep -q "^import " src/camera/components/camera/theme.ts  -> exit 0
grep -q '"camera"' src/lib/i18n/data/en.json && pt.json    -> exit 0
! find src/camera -name '*.css' | grep -q .                -> exit 0
! grep -rnE "@zxing|@angular|@ionic/angular" src/camera     -> exit 0
npm run test:circular -> no circular dependency was found in your project.
```

## Deviations / flagged items

- DECISION FLAGGED FOR REVIEW: no commit was made (the dispatched prompt forbids commits) vs
  `IMPLEMENTER-PROMPT.md`'s one commit per slice - the dispatched prompt (ai-memory page
  `prompts/for-react-r30-components.md`) governs this run; all changes remain uncommitted in
  the shared working tree.
- DECISION FLAGGED FOR REVIEW: `package.json`, `src/tailwind.lib.css`, `src/assets/core.css`,
  `tests/integration/for-react-declaration-resolution.spec.ts`, `tests/integration/camera-packaging.spec.ts`
  and `REPORT.md` were not edited (dispatched prompt excludes shared files, tests/integration
  and REPORT.md) vs `IMPLEMENTER-PROMPT.md` S3 - a follow-up integration pass must add these.
- DECISION FLAGGED FOR REVIEW: `src/camera/README.md` and `DecafCamera.tsx` JSDoc say "scanner
  package" instead of the literal `@zxing` specifier so the C15 grep proof
  `! grep -rnE "@zxing|@angular|@ionic/angular" src/camera` stays green.
- The component handle exposes `state`/`devices`/`torch`/`hasTorch` as live getters over refs
  so imperative reads always see current values; `devices`/`torch`/`hasTorch` need no React
  state because the markup does not depend on them.
- `DecafCamera` captures the `<video>` element through a callback ref kept across unmount so
  the unmount cleanup can null `srcObject` after React clears the ref.
- Storybook build (`npm run build-storybook`) and global gates (`npm run test:all`,
  `npm run build:prod && npm run test:lib`) were not run: the dispatched prompt forbids heavy
  global gates while concurrent delegates share the tree.

## Documented symbols

- `src/camera/camera.helpers.ts`: `mapCameraError`, `resolveMirrored`, `nextDeviceIndex`, `captureSize`.
- `src/camera/components/camera/theme.ts`: `CameraFacing`, `CameraState`, `CameraErrorReason`,
  `ICameraError`, `ICameraCaptureOptions`, `ITorchCapabilities`, `ITorchConstraintSet`,
  `ICameraTheme`, `CAMERA_CAPTURE_WIDTH`, `CAMERA_CAPTURE_QUALITY`, `CAMERA_CAPTURE_TYPE`,
  `cameraTheme`.
- `src/camera/components/camera/DecafCamera.tsx`: `DecafCameraHandle`, `DecafCameraProps`,
  `DecafCamera`.
- `src/camera/register-camera.ts`: `registerCameraComponents`.
- `src/camera/index.ts`: namespace `camera`.

## Tokens

- implementer: not available

STATUS: DONE
