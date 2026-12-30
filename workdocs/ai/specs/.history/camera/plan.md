# Camera

**Approved**: 2026-12-30 - user: "Plan R30 camera entry (new `./camera`) using the current for-angular reference in a dedicated `workdocs/ai/specs/features/camera/` folder. Owner authorizes up to three concurrent component rows; graph/builders excluded; page features deferred. Other agents work uncommitted on the shared tree; preserve every unrelated file, do not run heavy global gates or edit shared files. Assess Angular-exclusive library dependencies: if a library needed is Angular-exclusive with no framework-neutral core, explicitly exclude the affected component/capability and document why without substitutes; note policy mappings if they exist. Define exact ownership, slices, fixed tests and integration boundaries. Work IN PLACE in the current checkout (no worktree). No implementation, commit, push, install, worktree, subagents or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R30 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `80bb2db4` (`DECAF-26_newForAngular`; `src/camera/` is unchanged
from the roadmap pin `b618a724` and the camera catalog keys are unchanged through HEAD `9e0c2652` -
`evidence/reference-delta.md`).

**Dependency determination:** no exclusion. The reference `DcfCameraComponent` imports only Angular framework modules
(`@angular/core`, `@angular/common`), `@ngx-translate/core`, the Ionic spinner wrapper, and for-angular helpers
(`DcfTranslatePipe`, `Dynamic`, `generateRandomValue`, `NgxMediaService`, `AngularEngineKeys`, `IDecafComponent`), plus
type-only `UIFunctionLike` from `@decaf-ts/ui-decorators`. It depends on no third-party camera, barcode, scanner or media
library and on no Angular-exclusive package without a framework-neutral core: the stream, device and capture rules live
in the pure TypeScript `camera.helpers.ts` and `theme.ts`, and the browser `getUserMedia` / `enumerateDevices` /
`HTMLCanvasElement` APIs are framework-neutral. The component maps to React through the shipped `useRgxBase`,
`useTranslate`, `mergeTheme`, `ThemeOverride`, `ReactEngineKeys.DARK_PALETTE_CLASS`, `useId`, `useImperativeHandle` (React
19 `ref` prop, no `forwardRef`) and `RgxRenderingEngine.registerComponent`; nothing needs substituting. The one Angular
element in the template is `<ion-spinner>`; its policy mapping already exists in POLICY I3 (row R30 camera: spinner) and
AD-014 (`@ionic/react` 9.1 or later) as `IonSpinner` from `@ionic/react`, already used by `DecafEmptyState` and
`DecafFieldset`. The sibling scanner entry `./scanner` (R31) is not part of R30: it owns `@zxing/ngx-scanner`, which is an
Angular wrapper around the framework-neutral `@zxing/browser` / `@zxing/library` core; camera contains no `@zxing`
reference and no scanner capability. No affected component or capability is excluded.

## Problem

`@decaf-ts/for-react` has no camera entry at all. An application that needs a live camera preview, a still photo, camera
device switching, torch control or the camera error states has to write its own `getUserMedia` lifecycle, track cleanup
and `DOMException` mapping; there is no `./camera` subpath export, no `ngx-decaf-camera` registration, no `camera.*`
catalog entries in either shipped language, and no camera helper, theme, component, story or spec in this checkout. The
current for-angular library ships all of that in `src/camera/` (one component, four pure helpers, theme/constants and
three catalog translations in `src/assets/i18n`), and for-react's R02 catalog copy did not include the
`src/assets/i18n` camera section. R13-R15 do not touch any camera path, and no other row owns camera behavior; the row is
blocked by nothing outside itself.

The people who pay are every consumer that would otherwise duplicate stream ownership, error mapping and track cleanup;
kiosk and selfie screens that need the mirrored front-preview default, the `fullscreen` mode and a 480 px JPEG capture
default; camera-only devices that expose `torch`; assistive-technology users who need the accessible preview name,
loading status and error alert; dark-palette users; and R33 when it rebuilds the demo and would otherwise carry an entry
with no documented or translated camera contract.

When this ships, `@decaf-ts/for-react/camera` exports the reference `DecafCamera` function component (`ngx-decaf-camera`)
with the reference props, defaults and member surface, the four pure helpers, the byte-equal `cameraTheme` and constants,
an explicit idempotent `registerCameraComponents()`, and the shipped `camera.*` catalog keys in both languages; it owns
one `getUserMedia` stream, always releases its tracks on `stop()` and on unmount, maps every camera failure to a
translated reason, exposes device/torch/capture through a React 19 `ref` handle, renders no third-party dependency, and
never imports `@zxing/*`.

## Shape

This reuses the R02 `useRgxBase`, `useTranslate` and `ReactEngineKeys`, the R01 `mergeTheme` / `ThemeOverride` and
`RgxRenderingEngine.registerComponent`, the R05 Tailwind theme and tokens, the R06 `IonSpinner`-compatible Ionic peer
(`@ionic/react`), the R02 i18n loader/catalogs and the `decaf-react-component` component pattern; it duplicates none of
them. The rules that change an outcome (error name mapping, mirroring defaults, device index wrapping, capture size and
aspect ratio, stale-stream cancellation, state transitions and event emission) live in `camera.helpers.ts` and
`DecafCamera.tsx`, reachable by Jest through jsdom and React Testing Library with a fake `navigator.mediaDevices`.

The path:

1. input: `<DecafCamera ... />` with a React 19 `ref` renders `DecafCamera.tsx` (door 2), which merges `cameraTheme`
   (door 1) through `mergeTheme` (exists), resolves translations through `useTranslate` (exists) and the dark palette
   through `useRgxBase` (exists), and renders the reference root/frame/video/status/error markup using the `IonSpinner`
   from `@ionic/react` (exists, POLICY I3)
2. `DecafCamera.tsx` (door 2) holds one `getUserMedia` stream through `globalThis.navigator?.mediaDevices`, calls
   `getUserMedia({ video: { facingMode } | { deviceId: { exact } }, audio: false })`, waits for the video to have data
   (`readyState >= 2` or `loadeddata`), attaches it to `video.srcObject`, and exposes `state`, `devices`, `torch` and
   `hasTorch` through the React 19 imperative handle (door 2)
3. `camera.helpers.ts` (door 1) supplies `mapCameraError`, `resolveMirrored`, `nextDeviceIndex` and `captureSize` to the
   component; a rejection maps to a `CameraErrorReason`, becomes a translated message from `camera.errors.<reason>` and is
   emitted as `onFailed` plus `node.emit("failedEvent", payload)` (exists); `ready` emits `onReady` plus
   `node.emit("readyEvent")`; the filtered `videoinput` device list emits `onDevicesFound` plus
   `node.emit("devicesFoundEvent", devices)`
4. `start()`, `stop()`, `switchDevice()`, `toggleTorch()` and `capture()` run through the imperative handle; `capture()`
   draws the unflipped video frame on a canvas at `options.width ?? 480` and encodes `options.type ?? 'image/jpeg'` with
   quality `options.quality ?? 0.75`, and throws `Error('camera not ready')` outside `ready`; `stop()` and unmount stop
   every track and null `video.srcObject`, and a stream that resolves after stop or unmount is stopped immediately
5. `public-api.ts`, `index.ts` and `register-camera.ts` (door 4) export the ten runtime names and the documented types,
   and `registerCameraComponents()` calls `RgxRenderingEngine.registerComponent("ngx-decaf-camera", DecafCamera,
   { kind: "display" })` (exists) with no import side effect
6. out: the shipped catalogs gain the `camera` namespace (door 5); `package.json` declares the dual ESM+CJS `./camera`
   export and `tests/integration/camera-packaging.spec.ts` proves the built ESM/CJS surface, root isolation and absence
   of `@zxing`/Angular specifiers (door 5); `src/tailwind.lib.css` scans `src/camera/**` and `src/assets/core.css` is
   regenerated so the shipped stylesheet carries the camera utilities (door 5); the declaration-resolution guard covers
   `./camera` (door 5)

```mermaid
flowchart TD
    A["DecafCamera (door 2)"] --> B["useRgxBase + useTranslate (exists)"]
    A --> C["camera.helpers.ts (door 1)"]
    A --> D["theme.ts cameraTheme + types (door 1)"]
    A --> E["mergeTheme + ReactEngineKeys (exists)"]
    A --> F["IonSpinner from @ionic/react (exists, POLICY I3)"]
    A --> G["public-api.ts + register-camera.ts (door 4)"]
    G --> H["RgxRenderingEngine.registerComponent (exists)"]
    A --> I["en.json + pt.json camera.* keys (door 5)"]
    J["package.json export + tailwind source + packaging spec (door 5)"] --> G
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "camera" does not exist in for-react; now a new `./camera` entry ports the for-angular camera contract (live preview, device switch, torch, still capture, mapped error reasons) with the reference helper/theme/type surface |
| engine | no engine module changes; `RgxRenderingEngine.registerComponent` and `RgxComponentRegistry` (exists) register `ngx-decaf-camera` as `display` from `registerCameraComponents()` |
| hooks | `useRgxBase` and `useTranslate` (exists) are reused unchanged; the component uses React effect/ref/state/`useId`/`useImperativeHandle` hooks for the stream lifecycle and stable ids |
| components | new `src/camera/` entry with `components/camera/{DecafCamera.tsx,theme.ts,README.md,DecafCamera.stories.tsx}`, `camera.helpers.ts`, `register-camera.ts`, `public-api.ts`, `index.ts` and `README.md` |
| stored data | nothing persisted; no storage key, model or migration; the shipped catalogs gain only the `camera` namespace (7 keys per language) |
| readers | `src/lib/i18n/data/{en,pt}.json` (camera keys), `package.json` (`./camera` export), `src/tailwind.lib.css` (`@source`), `src/assets/core.css` (regenerated), `tests/integration/for-react-declaration-resolution.spec.ts` (camera declaration probe), new camera specs and docs |

Data: none - the camera keeps no stored state; the active stream lives in component memory and a captured photo is
returned to the caller as a `data:` URL; nothing is persisted, migrated or backfilled.

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> starting : autostart mount or start()
    starting --> ready : video has data (readyState >= 2 or loadeddata)
    starting --> error : getUserMedia rejects or mediaDevices unavailable
    ready --> starting : switchDevice() to the next deviceId.exact
    ready --> idle : stop() or unmount
    error --> starting : start()
    error --> idle : stop() or unmount
```

## Surface

None - no HTTP route. The exported TypeScript surface of the `./camera` subpath (component, registration, helpers,
theme constants and types) is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Helpers, theme, types and constants | `src/camera/camera.helpers.ts` exports exactly `mapCameraError(error: unknown): CameraErrorReason` (`NotAllowedError`/`SecurityError` -> `'permission-denied'`; `NotFoundError`/`OverconstrainedError` -> `'no-camera'`; `NotReadableError` -> `'in-use'`; anything else -> `'unknown'`), `resolveMirrored(mirrored: boolean \| undefined, facing: CameraFacing): boolean` (`mirrored ?? facing === 'user'`), `nextDeviceIndex(activeIndex: number, count: number): number \| null` (`count <= 1` -> `null`, else `(activeIndex + 1 + count) % count`), `captureSize(videoWidth: number, videoHeight: number, width: number): { width; height }` (height `videoWidth > 0 ? Math.round((videoHeight / videoWidth) * width) : 0`) with no framework import; `src/camera/components/camera/theme.ts` exports `CameraFacing = 'user' \| 'environment'`, `CameraState = 'idle' \| 'starting' \| 'ready' \| 'error'`, `CameraErrorReason = 'permission-denied' \| 'no-camera' \| 'in-use' \| 'not-supported' \| 'unknown'`, `ICameraError { reason; message }`, `ICameraCaptureOptions { width?; quality?; type? }`, `ITorchCapabilities { torch?: boolean \| boolean[] }`, `ITorchConstraintSet { torch: boolean }`, `ICameraTheme` with the 10 slots `root`, `frame`, `frameFullscreen`, `preview`, `previewFullscreen`, `mirrored`, `status`, `spinner`, `error`, `srOnly`, `CAMERA_CAPTURE_WIDTH = 480`, `CAMERA_CAPTURE_QUALITY = 0.75`, `CAMERA_CAPTURE_TYPE = 'image/jpeg'`, and `cameraTheme` `as const satisfies ICameraTheme` byte-equal to for-angular `80bb2db4`; `theme.ts` contains only `import type` lines; no CSS file is added | Inline helper functions or theme strings inside `DecafCamera.tsx`, adding a third-party camera helper, or substituting another camera library: the reference helpers/theme are the behaviour source (POLICY Sources of truth), their pure core is framework-neutral, and a vendor would add an unnecessary dependency (Fork A) |
| 2. Component folder, props, handle and markup | `src/camera/components/camera/{DecafCamera.tsx,theme.ts,README.md,DecafCamera.stories.tsx}`: `DecafCameraProps` keeps the reference input names/defaults (`theme?: ThemeOverride<ICameraTheme>`, `node?: IRgxNode`, `ref?: React.Ref<DecafCameraHandle>`, `autostart?: boolean` `true`, `facing?: CameraFacing` `'user'`, `mirrored?: boolean` `undefined`, `fullscreen?: boolean` `false`, `label?: string` `''`, `className?: string` `''`, `uid?: string` stable `useId` fallback, `locale?: string` `''`, `refreshing?: boolean` `false`, `enableDarkMode?: boolean` `true`, `onFailed?: (error: ICameraError) => void`, `onDevicesFound?: (devices: MediaDeviceInfo[]) => void`, `onReady?: () => void`); React 19 function component with no `forwardRef`, `StrictMode` and SSR safe; `DecafCameraHandle` exposes `state`, `devices`, `torch`, `hasTorch` (live values) and `start()`, `stop()`, `switchDevice()`, `toggleTorch()`, `capture(options?)`; root `div` holds `mergeTheme(cameraTheme, theme).root` + `className` + `dcf-palette-dark` while dark and `enableDarkMode` is not false + `data-uid` + `data-state`; frame `div` uses `theme.frame` or `theme.frameFullscreen` when `fullscreen` and is `hidden` while `state === 'error'`; `<video>` uses `theme.preview` or `theme.previewFullscreen` plus `theme.mirrored` when `resolveMirrored(mirrored, facing)`, `muted`, `autoplay`, `playsInline`, and `aria-label` translated `label \|\| 'camera.preview'`; while `starting` a `role="status"` `aria-busy="true"` region with `aria-label` translated `camera.loading`, `IonSpinner name="crescent"` `aria-hidden="true"` with `theme.spinner` and an `sr-only` span with the translated loading text; while `error` with a reason a `<p role="alert">` with `theme.error` and the translated `camera.errors.<reason>`; stories Default, RearCamera, MirroringOff, ManualStart, Fullscreen, DarkMode and ThemeOverride; README documents props, handle, states, theme slots, accessibility, i18n, no vendor and gotchas | Rewriting the old component in place or keeping Angular-style template-ref members without a React `ref` handle; using a different prop naming or alias: AD-015, W6, C1, C2, C6, C9, E8 and the reference member surface allow one name and the reference props/READY names (Fork B); the component folder follows the repository `decaf-react-component` pattern instead of the reference flat folder |
| 3. Stream lifecycle, capture and error contract | Reference behaviour in `DecafCamera.tsx`: mount effect starts once when `autostart` is true, `autostart` false stays `idle` until `start()`; `start()` is a no-op while `starting`, `ready` or unmounted and calls `open(undefined)` from `idle`/`error`; `open(deviceId?)` checks `globalThis.navigator?.mediaDevices?.getUserMedia` first and fails `not-supported` without calling when absent; increments a generation counter, sets `starting`, calls `getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: facing }, audio: false })`; a rejection on the current generation calls `fail(mapCameraError(error))`; a stream resolved after a newer generation or unmount stops every track immediately and is not attached; attaches the stream to `video.srcObject`, calls `play()` best effort, waits for `readyState >= 2` or `loadeddata`, sets `ready`, sets `hasTorch` from the active track `getCapabilities()?.torch`, emits `onReady` and `node.emit("readyEvent")`, then enumerates `videoinput` devices into `devices` and emits `onDevicesFound` and `node.emit("devicesFoundEvent", devices)` (absent/failed enumeration is non-fatal); `stop()` releases every track, nulls `video.srcObject`, clears torch/hasTorch/error and sets `idle` idempotently; unmount and a late stream use the same release; `switchDevice()` uses `nextDeviceIndex` over `devices`, returns without effect for `null` (one or no devices), releases, resets torch and restarts with `deviceId.exact`; `toggleTorch()` applies `advanced: [{ torch: next }]` on the active track when `hasTorch` and a track exists, updates `torch` on success and keeps it on a refused constraint, otherwise no-ops; `capture(options = {})` throws `Error('camera not ready')` when `state !== 'ready'` or the video is missing, draws the video on a canvas of `captureSize(videoWidth, videoHeight, options.width ?? 480)` without scale/transform/flip and returns `toDataURL(options.type ?? 'image/jpeg', options.quality ?? 0.75)`; `fail(reason)` releases, stores the reason, sets `error`, resolves `message = translate('camera.errors.<reason>')` and emits `onFailed` plus `node.emit("failedEvent", { reason, message })`; `onFailed`/`onDevicesFound`/`onReady` plus the original `node.emit` names follow E8 | Making component props the stream API instead of a ref handle (no `start`/`stop`/`switchDevice`/`toggleTorch`/`capture` parity); throwing on a rejected device or silently leaving tracks running; using `Math.random` for `uid`; rendering a timer or leaking a stream in `StrictMode`; mapping errors with hard-coded English strings: the reference README/spec and POLICY C6/C9/E8/C7 require the handle, cleanup, deterministic mapping and translated messages (Fork B) |
| 4. Entry surface, types and explicit registration | `src/camera/public-api.ts` exports exactly ten runtime names `DecafCamera`, `registerCameraComponents`, `cameraTheme`, `CAMERA_CAPTURE_WIDTH`, `CAMERA_CAPTURE_QUALITY`, `CAMERA_CAPTURE_TYPE`, `captureSize`, `mapCameraError`, `nextDeviceIndex`, `resolveMirrored`, plus types `CameraErrorReason`, `CameraFacing`, `CameraState`, `ICameraCaptureOptions`, `ICameraError`, `ICameraTheme`, `DecafCameraProps`, `DecafCameraHandle`; `src/camera/register-camera.ts` exports `registerCameraComponents(): void` calling `RgxRenderingEngine.registerComponent('ngx-decaf-camera', DecafCamera, { kind: 'display' })` (idempotent for the same component, never called at import); `src/camera/index.ts` carries the namespace JSDoc and re-exports `public-api.ts`; `ITorchCapabilities` and `ITorchConstraintSet` stay theme-internal as in the reference; no `CameraComponent`/`RgxCamera`/`Camera` alias; no `@zxing/*`, `@angular/*`, `@ionic/angular` or third-party camera import in `src/camera`; `@ionic/react` `IonSpinner` is the existing required peer (AD-014) and no dependency or peer entry is added | Exporting extra helper or alias names, registering `ngx-decaf-camera` from `src/lib/components/register-defaults.ts` or at import time, or adding a camera vendor: W6, E2/E3 and POLICY I3/P2/P3 give the entry its own explicit register function, keep `@ionic/react` as the mapped peer and keep `register-defaults.ts` (W3) untouched (Fork D) |
| 5. Catalog, packaging, styles and shared-file boundary | `src/lib/i18n/data/en.json` and `pt.json` gain only the top-level `camera` namespace copied verbatim from for-angular `src/assets/i18n/en.json` and `pt.json` (`camera.preview`, `camera.loading`, `camera.errors.{permission-denied,no-camera,in-use,not-supported,unknown}`; no `scanner` namespace); `package.json` gains `exports["./camera"]` with `import.types` `./lib/types/camera/index.d.mts`, `import.default` `./lib/esm/camera/index.js`, `require.types` `./lib/types/camera/index.d.cts`, `require.default` `./lib/cjs/camera/index.cjs` and `default` `./lib/esm/camera/index.js` (no `./camera/styles.css`, no dependency change); `src/tailwind.lib.css` gains `@source "./camera/**/*.{ts,tsx}";` and `src/assets/core.css` is regenerated with `npm run build:lib-css`; `tests/integration/for-react-declaration-resolution.spec.ts` adds the camera declaration file, consumer import and `DecafCamera` symbol; `tests/unit/camera-helpers.spec.ts`, `tests/unit/components/camera.spec.tsx`, `tests/unit/camera-theme-parity.spec.ts` and `tests/integration/camera-packaging.spec.ts` are created; all shared edits land in the final commit on top of the branch tip preserving concurrent rows' lines; no `demo/**` file is edited (page features defer to R33) | Editing no catalog (visible strings fall back to keys), shipping a camera CSS file or `./camera/styles.css`, resolving camera from the package root or registering it in the root surface, or rebuilding the demo page: C1/C2/C4/C7 and the zero-setup stylesheet contract require the catalog keys, Tailwind source and dual export; R33 owns the demo and page features are deferred (Fork C and Fork E) |

- Nothing else in this change is hard to reverse

## Criteria

### S1: Helpers, theme, translations and styles (P1)

**Acceptance Criteria**

1. The `src/camera/camera.helpers.ts` module SHALL export exactly `captureSize`, `mapCameraError`, `nextDeviceIndex` and
   `resolveMirrored` with the reference behaviour: `mapCameraError` maps `NotAllowedError`/`SecurityError` to
   `permission-denied`, `NotFoundError`/`OverconstrainedError` to `no-camera`, `NotReadableError` to `in-use` and any
   other value to `unknown`; `resolveMirrored` returns an explicit boolean or `facing === 'user'`; `nextDeviceIndex`
   returns `null` for one or zero devices and otherwise `(activeIndex + 1 + count) % count`; `captureSize` returns the
   requested width and the rounded aspect-ratio height, or `0` when `videoWidth` is not positive.
2. The `src/camera/components/camera/theme.ts` module SHALL export `CameraFacing`, `CameraState`, `CameraErrorReason`,
   `ICameraError`, `ICameraCaptureOptions`, `ITorchCapabilities`, `ITorchConstraintSet`, `ICameraTheme` with the ten
   slots `root`, `frame`, `frameFullscreen`, `preview`, `previewFullscreen`, `mirrored`, `status`, `spinner`, `error`,
   `srOnly`, the constants `CAMERA_CAPTURE_WIDTH = 480`, `CAMERA_CAPTURE_QUALITY = 0.75`,
   `CAMERA_CAPTURE_TYPE = 'image/jpeg'`, and `cameraTheme` byte-equal to for-angular `80bb2db4`; the module SHALL contain
   only `import type` lines.
3. The shipped catalogs `src/lib/i18n/data/en.json` and `src/lib/i18n/data/pt.json` SHALL include a top-level `camera`
   object with the same key set `camera.preview`, `camera.loading` and
   `camera.errors.{permission-denied,no-camera,in-use,not-supported,unknown}` copied verbatim from for-angular
   `src/assets/i18n/en.json` and `pt.json`; this row SHALL add no `scanner` key and SHALL change no other catalog key.
4. The `cameraTheme` map SHALL carry a matching `dark:` utility for every colour utility, no component `.css` file SHALL
   be added under `src/camera`, `src/tailwind.lib.css` SHALL declare `@source "./camera/**/*.{ts,tsx}";`, and
   `src/assets/core.css` SHALL be regenerated with `npm run build:lib-css` so the shipped stylesheet contains the camera
   utilities.

### S2: `DecafCamera` component and entry surface (P1)

**Acceptance Criteria**

5. The `src/camera/components/camera/` folder SHALL contain `DecafCamera.tsx`, `theme.ts`, `README.md` and
   `DecafCamera.stories.tsx`; the stories SHALL export Default, RearCamera, MirroringOff, ManualStart, Fullscreen,
   DarkMode and ThemeOverride; the component README and `src/camera/README.md` SHALL document the props, imperative handle,
   lifecycle states, capture/error contracts, theme slots, accessibility, catalog keys, no third-party dependency and
   gotchas.
6. The `DecafCamera` component SHALL be a React 19 function component with no `forwardRef`, accepting `theme`, `node`,
   `ref`, `autostart`, `facing`, `mirrored`, `fullscreen`, `label`, `className`, `uid`, `locale`, `refreshing`,
   `enableDarkMode`, `onFailed`, `onDevicesFound` and `onReady` with the reference defaults, SHALL merge `theme` through
   `mergeTheme`, SHALL use a stable `useId` fallback for `uid`, and SHALL render under `StrictMode` and on the server
   without `window`.
7. WHEN `DecafCamera` renders THEN it SHALL render the root `div` with the merged root classes, caller `className`, the
   dark palette class while the media service is dark and `enableDarkMode` is not false, `data-uid` and `data-state`;
   the frame with the embedded or fullscreen theme slot and `hidden` while `state` is `error`; the `<video>` with the
   preview theme slot, the mirrored class from `resolveMirrored`, `muted`, `autoplay`, `playsInline` and the translated
   `label || 'camera.preview'` accessible name; the `role="status"` `aria-busy="true"` loading region with the translated
   `camera.loading` name, `IonSpinner` `name="crescent"` `aria-hidden="true"` and `sr-only` text while `starting`; and
   the `<p role="alert">` with the translated `camera.errors.<reason>` while `error`.
8. WHEN `DecafCamera` mounts with `autostart` true (default) THEN it SHALL set `state` to `starting`, call
   `getUserMedia` once with `video.facingMode` equal to `facing` (`user` default; `environment` when set) and `audio: false`,
   attach the stream to `video.srcObject`, wait for `readyState >= 2` or `loadeddata`, set `state` to `ready`, set
   `hasTorch` from the active track capabilities and emit `readyEvent` through `onReady` and `node.emit("readyEvent")`;
   WHERE `autostart` is false THEN it SHALL stay `idle` without calling `getUserMedia` until `start()`; `start()` while
   `starting` or `ready` SHALL NOT call `getUserMedia` again.
9. WHEN `stop()` is called or the component unmounts THEN it SHALL stop every track, set `video.srcObject` to `null`,
   clear the torch/error state and set `state` to `idle`, a second `stop()` SHALL change nothing, and a stream resolving
   after `stop()` or unmount SHALL have every track stopped immediately without being attached; a rejected
   `getUserMedia` SHALL set `state` to `error`, emit `onFailed` and `node.emit("failedEvent", { reason, message })` with
   the mapped reason and the translated message, render the alert and hide the preview; absent `navigator.mediaDevices`
   or `getUserMedia` SHALL fail as `not-supported` without calling it.
10. WHEN the stream is `ready` THEN the component SHALL list the `videoinput` devices into the handle `devices` and
    emit `onDevicesFound` and `node.emit("devicesFoundEvent", devices)`; `switchDevice()` SHALL release the stream and
    restart with the next device's `deviceId: { exact }`, wrapping last to first, resetting torch, and SHALL change
    nothing with one device or none; enumeration absence or failure SHALL leave the ready stream usable.
11. WHERE the active track reports the `torch` capability THEN the component SHALL set `hasTorch` true and
    `toggleTorch()` SHALL apply `advanced: [{ torch: <flipped value> }]` to the track and update `torch`; WHERE the track
    does not report it or is absent THEN `hasTorch` and `torch` SHALL stay false and `toggleTorch()` SHALL leave `torch`
    false without throwing.
12. WHEN `capture()` is called while `state` is `ready` THEN it SHALL return a `data:image/jpeg;base64,` URL of the
    unflipped current frame drawn at 480 px wide with the video aspect-ratio height and JPEG quality 0.75, or use
    `options.width`, `options.quality` and `options.type` when supplied; IF `state` is not `ready` or the video is absent
    THEN it SHALL throw `Error('camera not ready')` and draw nothing.
13. WHEN `mirrored` is unset THEN the preview SHALL carry the mirrored class for `facing` `user` and not for
    `environment`, and an explicit boolean SHALL override it; `fullscreen` false SHALL use the embedded frame/preview
    slots with `aspect-[4/3]` and no `fixed`, while true SHALL use the fullscreen slots with `fixed` and `inset-0` and no
    `aspect-[4/3]`; capture output SHALL never be flipped.
14. The React 19 `ref` handle `DecafCameraHandle` SHALL expose live `state`, `devices`, `torch` and `hasTorch`, and
    `start()`, `stop()`, `switchDevice()`, `toggleTorch()` and `capture(options?)`; outputs `failedEvent`,
    `devicesFoundEvent` and `readyEvent` SHALL map to `onFailed`, `onDevicesFound` and `onReady` plus `node.emit` with the
    original event names.
15. The `src/camera/public-api.ts` module SHALL export exactly the ten runtime names `DecafCamera`,
    `registerCameraComponents`, `cameraTheme`, `CAMERA_CAPTURE_WIDTH`, `CAMERA_CAPTURE_QUALITY`, `CAMERA_CAPTURE_TYPE`,
    `captureSize`, `mapCameraError`, `nextDeviceIndex` and `resolveMirrored` plus the documented types;
    `src/camera/register-camera.ts` SHALL export `registerCameraComponents()` registering `ngx-decaf-camera` as
    `DecafCamera` with kind `display`, idempotent for the same component and never called at import; `src/camera/index.ts`
    SHALL re-export `public-api.ts`; no `@zxing/*`, `@angular/*`, `@ionic/angular` or third-party camera import SHALL
    exist under `src/camera` and no dependency SHALL be added.

### S3: Specs, packaging, documentation and row gates (P1)

**Acceptance Criteria**

16. The `tests/unit/camera-helpers.spec.ts` file SHALL carry the 6 fixed helper tests, the
    `tests/unit/components/camera.spec.tsx` file the 24 fixed component tests, the
    `tests/unit/camera-theme-parity.spec.ts` file the 2 fixed theme tests, and the
    `tests/integration/camera-packaging.spec.ts` file the 6 fixed packaging tests, with the fixed names and counts in
    `checks.md`.
17. The `package.json` manifest SHALL declare `exports["./camera"]` as a dual ESM+CJS export with `import.types`,
    `import.default`, `require.types`, `require.default` and `default` pointing at `lib/types/camera/index.d.mts`,
    `lib/esm/camera/index.js`, `lib/types/camera/index.d.cts`, `lib/cjs/camera/index.cjs` and
    `lib/esm/camera/index.js`; the packaging spec SHALL prove the ten runtime exports in plain-node ESM and CJS, no
    `@zxing` or Angular specifier resolved from the camera entry and root CJS/ESM isolation; the
    `tests/integration/for-react-declaration-resolution.spec.ts` file SHALL include the camera declaration, consumer
    import and `DecafCamera` symbol.
18. The `src/camera/README.md` and `src/camera/components/camera/README.md` files SHALL document the new API and
    contracts; the row SHALL exit 0 on `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
    `npm run build:prod && npm run test:lib`, `npm run test:circular`,
    `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook`, keep
    the five POLICY S2 specs green, record the Storybook visual check in light and dark at 375 px and 1280 px in
    `REPORT.md` with no committed screenshots, preserve the concurrent uncommitted work and add no demo page (page
    features deferred).

## Out of scope

| Excluded | Why |
| --- | --- |
| Scanner entry `./scanner` (R31), `@zxing/ngx-scanner`, `@zxing/library`, `@zxing/browser`, code decoding, format filtering, error modals and manual-entry modal | R31 owns the scanner; the contract task names R30 camera only; camera never imports `@zxing` (reference camera README and skill rule) |
| Builders, dashboard/model builder (`src/builders`, R18) and the graph editor (`src/diagrams`, AD-010/R17) | Task instruction excludes builders and graph; R30 touches only `src/camera/**`, its specs and the listed shared lines |
| Page features, a camera demo page, routes, shell and demo rebuild | Task defers page features; R15 owns routes/shell and R33 owns the demo; R30 adds no `demo/**` file |
| Recording video, uploading or storing a captured photo, image editing, file upload, QR/barcode decoding, GS1/GTIN parsing | The reference returns a `data:` URL to the caller and keeps no state; those belong to the host, R19 barcode or R31 scanner |
| Native camera bridges (Capacitor, ML Kit) or real-device hardware verification in unit tests | The reference has no native dependency; unit specs fake `navigator.mediaDevices`, and real cameras, torch and permissions are verified on a device |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md`, `roadmap.md`, root `README.md` or `workdocs/5-HowToUse.md` | Task allows only this row's spec folder; the reference paths match the inventory (`DcfCameraComponent` -> `DecafCamera`, `camera.helpers.ts` create); root docs are R33's |
| Removing or editing any dependency/peer declaration (`@ionic/react`, `@ionic/react-router`, React Router) | No dependency change is needed; `IonSpinner` uses the existing `@ionic/react` peer (POLICY I3/AD-014) and AGENTS forbids hand dependency edits |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Roadmap dependency on R16 | Plan and build R30 concurrently with R16 and the other component rows | R30 owns only `src/camera/**`, its specs, the camera catalog keys and clean shared lines; it consumes shipped R01/R02/R05/R06/R11 hooks, `mergeTheme`, `RgxRenderingEngine` and `IonSpinner` and never imports an R16-removed symbol; the owner authorizes independent component rows concurrently (`evidence/PLAN.md`) | n - flagged for review |
| Angular-exclusive dependency determination | No exclusion and no substitution; scan no Angular-exclusive library is needed | The reference camera imports no third-party camera/scan library; its helpers/theme are framework-neutral and the only Angular UI element (`ion-spinner`) is mapped by POLICY I3/AD-014 to `IonSpinner` from the existing `@ionic/react` peer (plan `## Problem`, `evidence/PROPOSALS.md` Fork A) | n - flagged for review |
| Component folder and file layout | `src/camera/components/camera/` for the component folder and entry root for `camera.helpers.ts`, `register-camera.ts`, `public-api.ts`, `index.ts` and `README.md` | The repository `decaf-react-component` skill prefers one folder per component at `src/<entry>/components/<name>/`; entry-level pure helpers follow `calendar.utils.ts`; the reference flat layout is adapted, not copied | y - `decaf-react-component`/C1 |
| Imperative API and event mapping | React 19 `ref` prop with `useImperativeHandle` exposing `DecafCameraHandle` (live `state`/`devices`/`torch`/`hasTorch` plus the five methods); outputs become `onFailed`/`onDevicesFound`/`onReady` plus `node.emit` with the original event names; `uid` defaults to a stable `useId` value | The reference template drives the component through a template ref (`start`, `stop`, `switchDevice`, `toggleTorch`, `capture`) and reads state members; React 19 allows `ref` as a prop without `forwardRef` (C9, E8, `decaf-react-component`), and `Math.random` is forbidden by C9 | n - flagged for review |
| Catalog keys | Add the top-level `camera` namespace (7 keys) to `src/lib/i18n/data/en.json` and `pt.json` copied verbatim from for-angular `src/assets/i18n/{en,pt}.json`; no `scanner` keys and no other catalog change | The shipped for-react catalogs lack `camera.*` (R02 copied `src/lib/i18n/data`, not `src/assets/i18n`); C7 requires every visible string to translate and the reference README names these keys; the catalogs are shared R02-owned data not listed in W3, so the addition is minimal and flagged | n - flagged for review |
| Registration kind | `RgxRenderingEngine.registerComponent("ngx-decaf-camera", DecafCamera, { kind: "display" })` through explicit `registerCameraComponents()`, no import side effect | POLICY E2/E3; camera is a plugin surface like barcode/calendar (not a form field); `register-defaults.ts` is a W3 shared file outside R30 ownership | y - POLICY E2/E3 |
| Spinner and styling | Use `IonSpinner` from `@ionic/react` in the loading status region; `cameraTheme` byte-equal to `80bb2db4` with a `dark:` class for every colour; no component CSS file; add `@source "./camera/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and regenerate `src/assets/core.css` in the final shared commit | POLICY I3 row R30 lists the spinner and AD-014 maps Ionic elements to `@ionic/react`; C4/C11; the shipped zero-setup stylesheet compiles only from listed `@source` paths (Fork C/E) | y - POLICY I3/AD-014/C4 |
| Shared build and guard lines | Edit `package.json` (`./camera` export), `src/tailwind.lib.css`, regenerated `src/assets/core.css` and `tests/integration/for-react-declaration-resolution.spec.ts` only in the final shared commit, preserving concurrent rows' lines | W3 lists `package.json`, `scripts/**`, `tsconfig*.json` and root files; the stylesheet source and declaration guard are shared in practice and already carry concurrent row edits; one writer per file on top of the branch tip | n - flagged for review |
| Demo and page features | No `demo/**` file is added or edited; the camera receives no demo page in R30 | Task defers page features; R33 owns the demo rebuild; there is no existing camera demo caller to migrate | y - task instruction |
| Inventory file | `inventory.md` stays unedited | Task allows only this row's spec folder; no reference path changed since the roadmap pin (`evidence/reference-delta.md`); R30 matches `DcfCameraComponent` -> `DecafCamera` and `camera.helpers.ts` create | n - flagged for review |
| Baseline gate | The tsc baseline errors in `src/gantt/**` belong to the concurrent R28 work in progress and not to R30; the implementer re-runs `npx tsc --noEmit -p tsconfig.json` after that work lands and must not repair the gantt files | Measured at base: `npx tsc --noEmit -p tsconfig.json` exit 2 with four errors in `Gantt.tsx`, `gantt-task-detail.model.ts` and `public-api.ts` only; scoped lint, i18n Jest, circular and program gates are green (`evidence/baseline-gates.md`) | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules, the task authorization and the assumptions above.

## Differences from the source

- `DecafCamera` replaces `DcfCameraComponent` per AD-015; the component folder moves from the reference flat
  `src/camera/camera/` to the recommended `src/camera/components/camera/`, and the pure `camera.helpers.ts` sits at the
  entry root beside `public-api.ts` (for-react entry pattern).
- The imperative members (`start`, `stop`, `switchDevice`, `toggleTorch`, `capture`) and read-only state (`state`,
  `devices`, `torch`, `hasTorch`) are exposed through the React 19 `ref` prop `DecafCameraHandle` via
  `useImperativeHandle` instead of an Angular template ref on the component instance.
- Angular outputs `failedEvent`, `devicesFoundEvent` and `readyEvent` become the E8 callbacks `onFailed`,
  `onDevicesFound` and `onReady` plus `node.emit` with the original event names; `handlers`/`events` registries become the
  `node` handle per E4; `uid` defaults to a stable `useId` value instead of `dcf-camera-${generateRandomValue()}` because
  POLICY C9 forbids `Math.random` during render.
- Translations use `useTranslate` with `camera.*` keys instead of `DcfTranslatePipe`/`TranslateService`, and the dark
  palette class comes from `useRgxBase`/`ReactEngineKeys.DARK_PALETTE_CLASS` instead of `NgxMediaService.toggleClass`.
- The reference `<ion-spinner>` maps to `IonSpinner` from `@ionic/react` (POLICY I3/AD-014), not `DecafSpinner`; the
  reference SCSS only sets `:host { display: block; }`, so for-react uses no component CSS file and keeps the block root
  in `cameraTheme`.
- Registration is the explicit `registerCameraComponents()` export (E2) instead of the Angular `@Dynamic()` import side
  effect; the entry exports ten runtime names (reference nine plus the register helper).
- The reference uses no Angular-exclusive library, so nothing is excluded or substituted; the scanner `@zxing/*`
  dependency is out of R30 (R31).
- Entry imports use relative `../../../lib/...` paths because the for-react build has no package self-alias; the
  `camera.*` catalog keys are added to `src/lib/i18n/data/{en,pt}.json` because for-react ships that catalog tree, not
  for-angular `src/assets/i18n`.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, S1-S2, P1-P3, I1-I7, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-002, AD-004, AD-008, AD-009, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R30 (`camera`) deliverables, dependency and `src/camera/` ownership
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R30 target `src/camera/` and reference `src/camera/`
- for-angular `80bb2db4` (read-only): `src/camera/**` (`README.md`, `public-api.ts`,
  `camera/{camera.component.ts,camera.component.html,camera.component.scss,camera.component.spec.ts,camera.helpers.ts,camera.stories.ts,theme.ts}`),
  `src/assets/i18n/{en,pt}.json` camera namespace (unchanged through HEAD `9e0c2652`),
  `workdocs/ai/specs/.history/features/camera-scanner/{plan.md,checks.md}` (camera acceptance criteria C1-C13, C34, C36-C39),
  `workdocs/ai/skills/decaf-angular-component/SKILL.md`, `decaf-angular-testing/SKILL.md`, `decaf-angular-storybook/SKILL.md`
- `workdocs/ai/specs/features/camera/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, React 19 `ref` handle, accessibility, i18n, registration, README, story and spec rules). Every
skill that suits the row, collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafCamera`, its folder, theme, README, story and spec.
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed props, handle, helper signatures and media/torch capability types.
- `context7-mcp` - current React 19 (`useId`, effects, `StrictMode`, SSR, `useImperativeHandle` with `ref` as a prop),
  `getUserMedia`/`enumerateDevices`/`applyConstraints` and `IonSpinner` facts before writing them.
- for-angular `decaf-angular-component` - secondary entry layout, `theme.ts`, README, story and registration rules
  (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - media-stack fakes, descriptor save/restore and spec coverage against the
  reference camera cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule, hardware story note and canonical story set (adapted to
  React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the component and helpers.
- for-angular `decaf-angular-renderer` - engine node handle and output/event contract (reference).
- `frontend-design` - craft and critique pass; the reference and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for the preview name, status region, error alert and contrast.
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `security-check` - confirm no HTML/URL sink is introduced by the camera entry (POLICY S1/S2).
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 5
- Justification: one new React component (`DecafCamera`) with a stream state machine, React 19 imperative handle,
  device switching, torch, canvas capture, mapped translated errors, ten-slot type-only theme, README and seven stories;
  four pure helpers, a new deduplicated entry surface with explicit registration, a 7-key catalog addition, dual
  ESM+CJS export, Tailwind source/core CSS line and declaration guard, plus four new spec files; no vendor, no demo
  migration and no data change.

## Regression test

required: the new `tests/unit/camera-helpers.spec.ts` (6 cases), `tests/unit/components/camera.spec.tsx` (24 cases),
`tests/unit/camera-theme-parity.spec.ts` (2 cases) and `tests/integration/camera-packaging.spec.ts` (6 cases) guard the
helper mappings, mirroring/device/capture rules, every component state and theme slot, the translated catalog and error
messages, capture/cleanup behavior under StrictMode, reference theme parity, the ten-name dual-format package surface and
root isolation; the updated `tests/integration/for-react-declaration-resolution.spec.ts` and
`tests/unit/i18n/loader.spec.ts` guard the emitted camera declarations and the shipped catalogs; `tests/unit/surface.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`
and the five POLICY S2 specs stay green; `npm run build:prod && npm run test:lib` and `npm run build-storybook` guard the
emitted package surface and the stories. `checks.md` C15-C17 are the added checks whose proofs include those guard specs
and gates.
