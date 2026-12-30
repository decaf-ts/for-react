# Camera checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run helpers: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/camera-helpers.spec.ts`
Run component: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/camera.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/camera-theme-parity.spec.ts`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/camera-packaging.spec.ts`
Run guards: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/for-react-declaration-resolution.spec.ts tests/unit/i18n/loader.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run storybook: `npm run build-storybook`
Plan: `workdocs/ai/specs/features/camera/plan.md`

18 checks in 3 slices · 5 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
helpers 6, component 24, parity 2, packaging 6.

## Checks

### S1 - helpers, theme, catalog and styles

**C1** - camera.helpers exports exactly the four reference helpers with error mapping, mirroring, device wrap and capture size semantics (AC 1)
Proof: run helpers | ✓ exports only the four reference helpers
Proof: run helpers | ✓ maps getUserMedia rejection names to camera error reasons
Proof: run helpers | ✓ falls back to unknown for non-error rejection values
Proof: run helpers | ✓ resolves mirroring from explicit mirrored and facing
Proof: run helpers | ✓ wraps the next device index and returns null for one or no devices
Proof: run helpers | ✓ captures at the requested width preserving the video aspect ratio

**C2** - theme.ts exports the reference types constants and cameraTheme byte-equal to for-angular 80bb2db4 with only type imports (AC 2)
Proof: run parity | ✓ matches cameraTheme to the for-angular reference at 80bb2db4
Proof: run component | ✓ ships the component folder theme stories README and registration helper
Proof: `! grep -q "^import " src/camera/components/camera/theme.ts`

**C3** - Both catalogs carry the camera namespace with the seven reference keys copied from the reference (AC 3)
Proof: run component | ✓ camera catalog has the same keys in en and pt with the five error reasons
Proof: `grep -q '"camera"' src/lib/i18n/data/en.json && grep -q '"camera"' src/lib/i18n/data/pt.json`

**C4** - Every camera theme colour has a dark counterpart and the Tailwind source and core CSS carry the camera utilities with no component CSS file (AC 4)
Proof: run parity | ✓ camera theme uses a dark class for every colour it sets
Proof: `grep -q 'source "./camera' src/tailwind.lib.css`
Proof: `grep -q "dcf-camera" src/assets/core.css`
Proof: `! find src/camera -name '*.css' | grep -q .`

### S2 - DecafCamera component and entry surface

**C5** - The component folder ships component theme README stories and registration helper with the reference story set and documented contracts (AC 5)
Proof: run component | ✓ ships the component folder theme stories README and registration helper
Proof: run component | ✓ documents the entry and component contracts in the READMEs

**C6** - DecafCamera accepts the reference props/defaults merges theme uses a stable uid renders under StrictMode and SSR and never uses forwardRef (AC 6)
Proof: run component | ✓ accepts the reference props defaults and node event bridge
Proof: run component | ✓ joins the theme root classes with the caller className and sets a stable data-uid
Proof: run component | ✓ renders under StrictMode and on the server without window and never uses forwardRef

**C7** - DecafCamera renders every theme slot the translated label dark palette and accessible status and error markup with no HTML sink (AC 7)
Proof: run component | ✓ renders every theme slot and overrides every slot
Proof: run component | ✓ renders the translated preview label and lets label override it
Proof: run component | ✓ toggles the dark palette class through the media service and ignores it when disabled

**C8** - Stream lifecycle follows autostart facing start no-op stop destroy and late-stream release with StrictMode safety (AC 8, AC 9)
Proof: run component | ✓ autostart calls getUserMedia once with facingMode user then reaches ready and environment asks environment
Proof: run component | ✓ with autostart false the state stays idle and getUserMedia waits for start()
Proof: run component | ✓ start() while starting or ready does not call getUserMedia again
Proof: run component | ✓ stop() and destroy stop every track null srcObject and go idle; a second stop() changes nothing
Proof: run component | ✓ renders under StrictMode and on the server without window and never uses forwardRef

**C9** - Rejections map to their reason emit failed plus node failedEvent show the translated alert fail not-supported without mediaDevices and hide the preview in error (AC 9)
Proof: run helpers | ✓ maps getUserMedia rejection names to camera error reasons
Proof: run component | ✓ each getUserMedia rejection maps to its reason and emits failed; no mediaDevices is not-supported without calling
Proof: run component | ✓ a named spinner shows while starting and the preview is hidden while in error

**C10** - A ready stream lists videoinput devices emits devicesFound and switchDevice restarts with the next deviceId.exact wrapping 3 to 1 while one device changes nothing (AC 10)
Proof: run component | ✓ a ready stream lists the videoinput devices and emits devicesFound
Proof: run component | ✓ switchDevice() restarts with the next deviceId.exact wrapping 3 to 1; one device changes nothing

**C11** - hasTorch follows the track capability toggleTorch applies advanced torch and a capability-less track stays false (AC 11)
Proof: run component | ✓ hasTorch follows the capability and toggleTorch applies advanced torch; without it torch stays false

**C12** - capture() returns the default 480px JPEG 0.75 data URL or caller options throws camera not ready outside ready and never flips (AC 12, AC 13)
Proof: run component | ✓ capture() returns a 480px JPEG 0.75 data URL (1280x720 to 480x270); options give a 240x135 PNG
Proof: run component | ✓ capture() when not ready throws camera not ready and draws nothing
Proof: run component | ✓ the preview mirrors for user not for environment mirrored=false overrides and capture is never flipped

**C13** - Mirroring and fullscreen classes and the spinner and error states render from the reference theme slots (AC 7, AC 13)
Proof: run component | ✓ the preview mirrors for user not for environment mirrored=false overrides and capture is never flipped
Proof: run component | ✓ fullscreen false keeps aspect-[4/3] without fixed; true is fixed inset-0 without aspect-[4/3]
Proof: run component | ✓ a named spinner shows while starting and the preview is hidden while in error

**C14** - The React 19 ref handle exposes live state and the five methods and outputs emit the E8 callbacks plus node events (AC 14)
Proof: run component | ✓ exposes the imperative handle methods and live state
Proof: run component | ✓ accepts the reference props defaults and node event bridge
Proof: run component | ✓ each getUserMedia rejection maps to its reason and emits failed; no mediaDevices is not-supported without calling

**C15** - The entry exports ten runtime names registers ngx-decaf-camera explicitly as display and contains no zxing or Angular dependency (AC 15)
Proof: run component | ✓ does not register ngx-decaf-camera on import and registers it idempotently on request
Proof: run packaging | ✓ resolves ./camera through plain-node ESM and exposes the ten exports
Proof: run packaging | ✓ loads ./camera through plain-node CJS and exposes the ten exports
Proof: run packaging | ✓ loads no zxing or angular packages from the camera entry
Proof: `! grep -rnE "@zxing|@angular|@ionic/angular" src/camera`

### S3 - specs, packaging, documentation and row gates

**C16** - The four camera specs carry the fixed test names and counts and the packaging spec proves the dual ESM+CJS export ten exports no zxing or angular packages and root isolation (AC 16, AC 17)
Proof: run packaging | ✓ declares ./camera as a dual ESM+CJS export
Proof: run packaging | ✓ resolves ./camera through plain-node ESM and exposes the ten exports
Proof: run packaging | ✓ loads ./camera through plain-node CJS and exposes the ten exports
Proof: run packaging | ✓ loads no zxing or angular packages from the camera entry
Proof: run packaging | ✓ keeps the camera surface out of the CJS package root
Proof: run packaging | ✓ keeps the camera surface out of the ESM package root
Proof: run lib | esm and cjs subpath parity

**C17** - Manifest export Tailwind source regenerated core CSS and the declaration-resolution guard cover ./camera without a dependency change (AC 17, AC 4)
Proof: `grep -q '"./camera"' package.json`
Proof: `! grep -q '"./camera/styles.css"' package.json`
Proof: `grep -q 'source "./camera' src/tailwind.lib.css`
Proof: `grep -q "dcf-camera" src/assets/core.css`
Proof: `grep -q "DecafCamera" tests/integration/for-react-declaration-resolution.spec.ts`
Proof: run guards | Test Suites: 2 passed, 2 total

**C18** - READMEs document the new contracts every row gate exits 0 the POLICY S2 specs stay green and the visual check and concurrent-work preservation are recorded (AC 18)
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
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/camera/REPORT.md`
Proof: `grep -q "Concurrent work preserved" workdocs/ai/specs/features/camera/REPORT.md`
Proof: `! test -e demo/pages/CameraPage.tsx`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (5) | helpers theme C2 · component folder C5 · lifecycle capture C8 · entry surface C15 · catalog packaging shared C17 | - |
| acceptance criteria (18) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C7 · AC8 C8 · AC9 C9 · AC10 C10 · AC11 C11 · AC12 C12 · AC13 C13 · AC14 C14 · AC15 C15 · AC16 C16 · AC17 C17 · AC18 C18 | - |
| helpers (4) | captureSize C1 · mapCameraError C1 · nextDeviceIndex C1 · resolveMirrored C1 | - |
| error reasons (5) | permission-denied C9 · no-camera C9 · in-use C9 · not-supported C9 · unknown C9 | - |
| states (4) | idle C8 · starting C8 · ready C8 · error C9 | - |
| theme slots (10) | root C7 · frame C7 · frameFullscreen C13 · preview C7 · previewFullscreen C13 · mirrored C13 · status C13 · spinner C13 · error C9 · srOnly C13 | - |
| component props (16) | theme C6 · node C14 · ref C14 · autostart C6 · facing C6 · mirrored C6 · fullscreen C6 · label C7 · className C7 · uid C6 · locale C6 · refreshing C6 · enableDarkMode C7 · onFailed C9 · onDevicesFound C10 · onReady C8 | - |
| handle members (9) | state C14 · devices C14 · torch C14 · hasTorch C14 · start C14 · stop C14 · switchDevice C14 · toggleTorch C14 · capture C14 | - |
| runtime exports (10) | DecafCamera C15 · registerCameraComponents C15 · cameraTheme C2 · CAMERA_CAPTURE_WIDTH C2 · CAMERA_CAPTURE_QUALITY C2 · CAMERA_CAPTURE_TYPE C2 · captureSize C1 · mapCameraError C1 · nextDeviceIndex C1 · resolveMirrored C1 | - |
| types (8) | CameraErrorReason C2 · CameraFacing C2 · CameraState C2 · ICameraCaptureOptions C2 · ICameraError C2 · ICameraTheme C2 · DecafCameraProps C6 · DecafCameraHandle C14 | - |
| catalog keys (7) | camera.preview C3 · camera.loading C3 · camera.errors.permission-denied C3 · camera.errors.no-camera C3 · camera.errors.in-use C3 · camera.errors.not-supported C3 · camera.errors.unknown C3 | - |
| stories (7) | Default C5 · RearCamera C5 · MirroringOff C5 · ManualStart C5 · Fullscreen C5 · DarkMode C5 · ThemeOverride C5 | - |
| row specs (4) | camera-helpers C1 · components/camera C5 · camera-theme-parity C2 · camera-packaging C16 | - |
| updated guards (2) | for-react-declaration-resolution C17 · i18n loader C17 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C18 · security-f3-url-allowlist C18 · barcode-sink-gate C18 · fa1-empty-state-xss C18 · fa2-svg-sanitizer C18 | - |
| row gates (8) | lint C18 · tsc C18 · test:all C18 · build:prod C18 · test:lib C18 · circular C18 · check-program C18 · storybook C18 | - |

## Swept

- validation: C1, C3, C4 - error name mapping, catalog key parity, capture default values and theme colour classes
- failure modes: C8, C9, C10, C11, C12 - `getUserMedia` rejections, missing `mediaDevices`, optional enumeration absence or failure, torch refusal and capture outside `ready`
- idempotency: C8, C15 - repeated `stop()` changes nothing, late streams are stopped, tag registration is idempotent
- authorization: n/a - the browser asks the user for camera permission; the component declares no server access policy
- concurrency: C6, C8 - `StrictMode` effect re-run is safe, a generation counter stops stale streams and the final shared commit keeps one writer per shared file
- data lifecycle: n/a - nothing is persisted, migrated or stored; the stream is released on stop/unmount and a captured frame is returned as a data URL
- dependency failure: C9, C10, C15 - missing media API, optional device enumeration failure and no third-party/Angular/zxing dependency in the camera entry
- state transitions: C8, C9, C10, C12 - idle/starting/ready/error transitions, restart on switch, stop clears error and capture is guarded by `ready`
- observability: C9, C18 - rejected calls and stream failures emit `failedEvent`/`onFailed`; `REPORT.md` records the Storybook visual check and gate results

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the concurrent
  work preserved (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals
  written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`); baseline tsc errors from concurrent R28 gantt
  work are flagged for the owner; the catalog addition is flagged for review
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
