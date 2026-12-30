# Reference delta - R30 camera

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `9e0c2652bf089e262b806d5435fe25e9ba8ddbbd`, inspected 2026-12-30.
- The roadmap records `b618a724`; earlier rows pinned `80bb2db4`. `git -C ../for-angular diff --stat b618a724..HEAD -- src/camera`
  and `git -C ../for-angular diff --stat 80bb2db4..HEAD -- src/camera` both print no diff: every R30 reference source
  path is unchanged from the roadmap pin. The camera namespace in `src/assets/i18n/en.json` and `pt.json` is byte-equal
  across `b618a724`, `80bb2db4` and HEAD (the only `src/assets/i18n` changes since the pin are other namespaces). No
  inventory entry changes for R30 (`inventory.md:242-246`, `:277`).
- Reference working tree is read-only for this run; the committed state was inspected.
- Dependency determination: `src/camera/camera/camera.component.ts` imports `@angular/common`, `@angular/core`,
  `@decaf-ts/for-angular`, type-only `UIFunctionLike` from `@decaf-ts/ui-decorators`, `IonSpinner` from `@ionic/angular`,
  and `TranslateService` from `@ngx-translate/core`; `camera.helpers.ts` and `theme.ts` import nothing external. No
  third-party camera, scanner or media library is involved. `src/camera/README.md` states the entry has no third-party
  dependency and never imports `@zxing/*`. The only Angular UI element (`<ion-spinner>`) is mapped by POLICY I3 row
  `R30, R31` and AD-014 to `IonSpinner` from `@ionic/react`. No exclusion and no substitution is proposed.
- R30 reference paths inspected at `80bb2db4` (unchanged at HEAD):
  - `src/camera/README.md` - consumer API, inputs table (`autostart` true, `facing` `'user'`, `mirrored` unset,
    `fullscreen` false, `label` `''`, common `IDecafComponent` members), outputs (`failedEvent`, `devicesFoundEvent`,
    `readyEvent`), members (`state()`, `devices()`, `torch()`, `hasTorch()`, `start()`, `stop()`, `switchDevice()`,
    `toggleTorch()`, `capture(options?)`), behavior contracts (error mapping, ready on data, late stream stopped, capture
    never flipped, spinner/loading and error alert), catalog keys (`camera.preview`, `camera.loading`,
    `camera.errors.<reason>`), gotchas (capture synchronous throws outside ready, no stored state, torch capability
    check, device verification)
  - `src/camera/public-api.ts` - runtime exports `captureSize`, `mapCameraError`, `nextDeviceIndex`, `resolveMirrored`,
    `DcfCameraComponent`, `CAMERA_CAPTURE_QUALITY`, `CAMERA_CAPTURE_TYPE`, `CAMERA_CAPTURE_WIDTH`, `cameraTheme` (9);
    types `CameraErrorReason`, `CameraFacing`, `CameraState`, `ICameraCaptureOptions`, `ICameraError`, `ICameraTheme`
  - `src/camera/camera/camera.helpers.ts` - `mapCameraError` line 17 (`NotAllowedError`/`SecurityError` ->
    `permission-denied`, `NotFoundError`/`OverconstrainedError` -> `no-camera`, `NotReadableError` -> `in-use`, default
    `unknown`), `resolveMirrored` line 43 (`mirrored ?? facing === 'user'`), `nextDeviceIndex` line 57 (`count <= 1` ->
    `null`, `(activeIndex + 1 + count) % count`), `captureSize` line 72 (width, `videoWidth > 0 ?
    Math.round((videoHeight / videoWidth) * width) : 0`)
  - `src/camera/camera/theme.ts` - `CameraFacing`, `CameraState`, `CameraErrorReason`, `ICameraError`,
    `ICameraCaptureOptions`, `ITorchCapabilities`, `ITorchConstraintSet`, `CAMERA_CAPTURE_WIDTH = 480`,
    `CAMERA_CAPTURE_QUALITY = 0.75`, `CAMERA_CAPTURE_TYPE = 'image/jpeg'`, `ICameraTheme` and `cameraTheme` with the 10
    slots `root` (`dcf-camera relative block w-full`), `frame` (embedded rounded/bordered 4:3 frame),
    `frameFullscreen` (`fixed inset-0 z-[1000] ...`), `preview` (`block aspect-[4/3] w-full object-cover`),
    `previewFullscreen` (`fixed inset-0 h-full w-full object-cover`), `mirrored` (`-scale-x-100`), `status`, `spinner`,
    `error`, `srOnly`; only type-level shape, no runtime import
  - `src/camera/camera/camera.component.ts` - selector `ngx-decaf-camera`, `@Dynamic()`; inputs `autostart` true,
    `facing` `'user'`, `mirrored` undefined, `fullscreen` false, `label` `''`, `className` `''`, `uid`
    `dcf-camera-${generateRandomValue()}`, `locale` model `''`, `refreshing` model false, `enableDarkMode` true,
    `handlers`/`events` models; outputs `failedEvent: ICameraError`, `devicesFoundEvent: MediaDeviceInfo[]`,
    `readyEvent: void`; readonly state `state`, `devices`, `torch`, `hasTorch`, computed `isMirrored`/`elementClass`/
    `frameClass`/`previewClass`; methods `ngAfterViewInit` start when autostart, `start()` no-op while starting/ready or
    destroyed, `stop()` release/reset/idle, `switchDevice()` next device or no-op, `toggleTorch()` applies
    `advanced: [{ torch: next }]` when capability and track exist, `capture(options)` throws `Error('camera not ready')`
    outside ready, draws at `width` 480/quality 0.75/type JPEG with no flip; private `open(deviceId?)` handles missing
    `mediaDevices` -> `not-supported` without call, generation counter, `getUserMedia({ video, audio: false })`, stale
    stream release, `srcObject` attach, best-effort `play()`, `waitForData` (`readyState >= 2` or `loadeddata`), ready
    state, capabilities/torch, `readyEvent`, `enumerateDevices` filter `videoinput`, optional failures swallowed; `fail`
    releases, stores reason, emits translated message from `camera.errors.<reason>`
  - `src/camera/camera/camera.component.html` - root `div` with class/`data-uid`/`data-state`; frame `div` with class and
    `hidden` while error; `<video #preview>` with class, `muted`, `autoplay`, `playsinline`, translated `aria-label`
    `(label || 'camera.preview')`; `@if (state() === 'starting')` status `div` `role="status"` `aria-busy="true"`
    translated `aria-label` `camera.loading` with `<ion-spinner name="crescent" aria-hidden="true">` and `sr-only` span;
    `@if (state() === 'error' && errorReason())` `<p role="alert">` translated `camera.errors.<reason>`
  - `src/camera/camera/camera.component.scss` - only `:host { display: block; }`
  - `src/camera/camera/camera.component.spec.ts` - cases `[C1]`-`[C13]`, `[C37]`, `[C39]` (stream lifecycle, capture,
    preview, i18n catalog key parity, dark colour classes); test fakes define `navigator.mediaDevices`, stub
    `HTMLMediaElement.readyState`/`play` and `HTMLVideoElement.videoWidth`/`videoHeight`, and mock canvas context and
    `toDataURL`
  - `src/camera/camera/camera.stories.ts` - stories Default, RearCamera, MirroringOff, ManualStart, Fullscreen, DarkMode
    (Angular CSF); notes the canvas needs a real camera and browser permission and shows the error state without them
  - `src/assets/i18n/en.json:1344-1354` and `pt.json:1344-1354` - `camera` namespace: `preview`, `loading`, `errors`
    with `permission-denied`, `no-camera`, `in-use`, `not-supported`, `unknown`
  - `workdocs/ai/specs/.history/features/camera-scanner/plan.md` and `checks.md` - camera AC1-AC13 and C1-C13, C34/C36-C39
    (entry build, no zxing in camera, theme/README/story/spec, catalog key set, dark classes, accessibility)
  - `workdocs/ai/skills/decaf-angular-component/SKILL.md` - secondary entry rules (`src/camera` is a worked example),
    optional third-party packages belong to their own entry (`src/camera` contains no `@zxing` reference), camera error
    paragraph gotcha; `decaf-angular-testing/SKILL.md` - media stack fakes table; `decaf-angular-storybook/SKILL.md` -
    hardware story note
- For-react state inspected at base `d42839210fd30e6b0f590e90489b445699e421cd`:
  - no `src/camera/` folder; `package.json` has no `./camera` export (exports list has `.`, `./code-editor`, `./gantt`,
    `./diagrams`, `./barcode`, `./math`, `./cron`, `./calendar`, `./kanban`, `./scrum`, `./storyboard`, `./charts`,
    `./agent` and styles)
  - `src/lib/i18n/data/{en,pt}.json` have no top-level `camera` namespace (the catalog copy came from for-angular
    `src/lib/i18n/data`, not `src/assets/i18n`; for-angular's `src/lib/i18n/data` also lacks camera)
  - no camera helpers, component, story, README, spec or demo page (`demo/pages` has no `CameraPage.tsx`)
  - shipped React pieces available: `useRgxBase` (`src/lib/hooks/useRgxBase.ts:74`), `useTranslate`
    (`src/lib/services/RgxContext.tsx:161`), `mergeTheme` (`src/lib/utils/helpers.ts:1005`), `ThemeOverride`
    (`src/lib/utils/helpers.ts:35`), `ReactEngineKeys.DARK_PALETTE_CLASS` (`src/lib/engine/constants.ts:27`),
    `RgxRenderingEngine.registerComponent` (`src/lib/engine/RgxRenderingEngine.tsx:236`), `ComponentRegistry.registerStrict`
    (`src/lib/engine/ComponentRegistry.ts:70`), `expectThemeOverrideRendered` (`src/lib/shared/theme-testing.ts:65`),
    `IonSpinner` from `@ionic/react` (`src/lib/components/empty-state/DecafEmptyState.tsx:9`)
  - existing entry patterns to mirror: `src/calendar/{public-api.ts,index.ts,register-calendar.ts,README.md}`,
    `src/calendar/components/calendar/{DecafCalendar.tsx,theme.ts,README.md,DecafCalendar.stories.tsx}`, and the
    calendar/barcode packaging and theme-parity specs
  - shared files already modified by concurrent rows and to be preserved: `package.json`, `src/tailwind.lib.css`
    (currently `@source` lines for lib, calendar, kanban, scrum, code-editor, storyboard), `src/assets/core.css`,
    `tests/integration/for-react-declaration-resolution.spec.ts`; working tree has 529 changed/untracked entries.
- Inventory impact: none - `inventory.md:246` expects `DcfCameraComponent` -> `DecafCamera` and `inventory.md:277`
  expects `camera/camera/camera.helpers.ts` create (for-react places it at `src/camera/camera.helpers.ts`); no
  reference path changed, so the inventory is not edited.
