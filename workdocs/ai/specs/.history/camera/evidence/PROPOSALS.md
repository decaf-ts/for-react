# Proposals - R30 camera

Three shapes per fork, written before judging: **P1 minimal and local** (smallest change at the point of the symptom),
**P2 at the boundary** (port the reference contract where it enters), **P3 structural** (remove the class of problem).
No code.

## Fork A - helpers, theme, types and dependency boundary

- **P1 minimal and local:** implement the camera logic and theme strings directly inside `DecafCamera.tsx` (error
  mapping, mirroring, device index, capture size, class slots and types inline). Blast radius: one component file.
  Pros: fewer files. Cons: the pure rules that change an outcome are not reachable by a unit test without mounting the
  component, the reference has dedicated `camera.helpers.ts` and `theme.ts` modules, and the reference `theme.ts` parity
  check has no source to compare; no Angular-exclusive library exists, so nothing needs to be excluded.
- **P2 at the boundary:** port the reference modules as-is to the for-react entry: `src/camera/camera.helpers.ts` with
  the four pure helpers (`mapCameraError`, `resolveMirrored`, `nextDeviceIndex`, `captureSize`) and
  `src/camera/components/camera/theme.ts` with the reference types, constants and byte-equal `cameraTheme` (10 slots,
  type-only module). Blast radius: helpers/theme modules plus their specs. Pros: reference behaviour and parity are
  exact, the pure core is framework-neutral and testable without a browser, and no third-party or Angular package is
  added. Cons: none material - the helper test file is new.
- **P3 structural:** add a shared camera/media stream abstraction under `src/lib/` reused by future scan/terminal
  entries. Blast radius: `src/lib/**` ownership (R01/R02/R16) and all future media components. Pros: theoretical reuse.
  Cons: one consumer today (scanner R31 wraps `@zxing`, not `getUserMedia`), edits files outside R30 ownership, and is
  speculative abstraction.

**Judgement:** P2 wins (the reference helpers/theme are the behaviour source, the pure core is framework-neutral, and
nothing is excluded or substituted). P1 loses testability and parity; P3 loses on ownership and speculative reuse.
Flagged for review because the task asks for an explicit Angular-exclusive dependency assessment.

## Fork B - imperative API, event mapping and component folder

- **P1 minimal and local:** expose state and methods only through callback props (`onStart`, `onCapture`, etc.) or a
  render-prop controller, keeping the reference template-ref members unavailable; or port the flat reference folder
  `src/camera/camera/` with a service singleton. Blast radius: component API. Pros: simple props surface. Cons: the
  reference README consumers call `camera.start()`, `camera.stop()`, `camera.switchDevice()`, `camera.toggleTorch()` and
  `camera.capture()` and read `state`/`devices`/`torch`/`hasTorch`; omitting those breaks the reference member surface
  and C6/E8; a singleton stream leaks between instances.
- **P2 at the boundary:** React 19 function component (no `forwardRef`) accepting `ref?: React.Ref<DecafCameraHandle>`
  and exposing `useImperativeHandle` with live `state`, `devices`, `torch`, `hasTorch`, and `start()`, `stop()`,
  `switchDevice()`, `toggleTorch()`, `capture(options?)`; outputs `failedEvent`, `devicesFoundEvent` and `readyEvent`
  become `onFailed`, `onDevicesFound` and `onReady` plus `node.emit` with the original event names; `uid` uses a stable
  `useId` fallback; folder `src/camera/components/camera/` per the repository skill. Blast radius: component folder,
  stories, README and component spec. Pros: exact reference member/output parity with React 19 conventions, one stream
  per instance, deterministic uid, documented folder layout. Cons: hosts consume the imperative handle through `ref`.
- **P3 structural:** a generic `useCameraStream` hook in `src/lib/hooks` plus a thin component. Blast radius: shared
  hooks area and ownership outside R30. Pros: possible reuse by another media component. Cons: no second consumer in
  scope, edits `src/lib` outside R30, and hides the reference contract behind an unrequested abstraction.

**Judgement:** P2 wins (reference member surface, E8 output mapping, C1/C6/C9/E2). P1 loses required members and
directory conventions; P3 loses on ownership and YAGNI. Flagged for review because the React 19 ref handle is the
for-react adaptation of an Angular template ref.

## Fork C - Ionic spinner and translation catalog

- **P1 minimal and local:** use `DecafSpinner` for the loading state and leave the catalogs untouched, hard-coding or
  relying on app-supplied translations for `camera.*`. Blast radius: component template only. Pros: no catalog edit and
  no Ionic import. Cons: POLICY I3 row R30 explicitly lists the spinner from the Angular template, and the reference
  template uses `<ion-spinner name="crescent">`; `DecafSpinner` is not the mapped element; without the catalog keys the
  preview/loading/error strings render as keys in the shipped defaults (C7).
- **P2 at the boundary:** use `IonSpinner` from `@ionic/react` (`name="crescent"`, `aria-hidden="true"`, `theme.spinner`)
  inside the `role="status"` region as POLICY I3/AD-014 maps it (the existing required peer), and add the top-level
  `camera` namespace (7 keys: preview, loading, errors.permission-denied/no-camera/in-use/not-supported/unknown) to
  `src/lib/i18n/data/en.json` and `pt.json` copied verbatim from for-angular `src/assets/i18n/{en,pt}.json`. Blast
  radius: component template and two shared catalog files. Pros: exact reference accessibility/DOM contract, translated
  strings in both shipped languages, no new dependency. Cons: the shared R02-owned catalog files gain a small addition
  (flagged) and the final shared commit touches them.
- **P3 structural:** inline CSS spinner and literal English strings with a per-entry catalog loaded separately. Blast
  radius: component plus a new per-entry i18n loader path. Pros: none. Cons: duplicates the Ionic spinner element and
  the existing catalog loader, breaks C7 and AD-014, and adds infrastructure the library does not use.

**Judgement:** P2 wins (POLICY I3/AD-014, C7, reference DOM/accessibility, no dependency change). P1 loses the mapped
spinner and shipped translations; P3 loses on duplication and infrastructure. Flagged for review because the catalog
files are R02-owned shared data not listed in W3.

## Fork D - entry layout, public surface and registration

- **P1 minimal and local:** keep the reference flat `src/camera/camera/*` layout, export only the reference nine runtime
  names, and auto-register through an import side effect or `src/lib/components/register-defaults.ts`. Cons: violates
  the repository skill's `src/<entry>/components/<name>/` preference, E2 (no import side effect, each entry owns its
  register function) and E3 (explicit kind); `register-defaults.ts` is a W3 `src/lib` shared file outside R30
  ownership; no `registerCameraComponents` helper.
- **P2 at the boundary:** `src/camera/index.ts` -> `public-api.ts` exports exactly ten runtime names (`DecafCamera`,
  `registerCameraComponents`, `cameraTheme`, `CAMERA_CAPTURE_WIDTH`, `CAMERA_CAPTURE_QUALITY`, `CAMERA_CAPTURE_TYPE`,
  `captureSize`, `mapCameraError`, `nextDeviceIndex`, `resolveMirrored`) plus `CameraErrorReason`, `CameraFacing`,
  `CameraState`, `ICameraCaptureOptions`, `ICameraError`, `ICameraTheme`, `DecafCameraProps`, `DecafCameraHandle`;
  `src/camera/register-camera.ts` exports idempotent `registerCameraComponents()` calling
  `RgxRenderingEngine.registerComponent('ngx-decaf-camera', DecafCamera, { kind: 'display' })`; component folder
  `src/camera/components/camera/` with `camera.helpers.ts` at the entry root. Blast radius: entry files, component folder,
  specs and packaging spec. Pros: E2/E3/W6, reference exports plus the register helper, sibling entry parity
  (barcode/calendar/kanban). Cons: the public API has one extra runtime export (`registerCameraComponents`) over the
  reference.
- **P3 structural:** a shared entry-registration convention in `src/lib/shared` for every entry. Blast radius: `src/lib/**`
  and all entries. Pros: one helper. Cons: outside R30 ownership, program-wide scope, no second consumer needing it.

**Judgement:** P2 wins (E2/E3/W6, reference surface plus the mandatory register helper, repository folder pattern). P1
loses registration and layout rules; P3 loses on ownership and scope. Flagged for review because of the added register
export and the `display` kind choice.

## Fork E - packaging, styles and shared-file boundary

- **P1 minimal and local:** create `src/camera/**` and its specs only; leave `package.json`, `src/tailwind.lib.css`,
  `src/assets/core.css` and the declaration guard untouched, and do not add the catalog keys. Cons: `./camera` is not
  exported or built as a subpath, the shipped zero-setup stylesheet lacks the camera utilities, declared types are
  unguarded and the component strings do not translate in the shipped catalogs - the entry is unusable by consumers.
- **P2 at the boundary:** add the dual ESM+CJS `exports["./camera"]` map entry (no `./camera/styles.css`, no dependency
  change), add `@source "./camera/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and regenerate `src/assets/core.css` with
  `npm run build:lib-css`, add the camera declaration/import/symbol to
  `tests/integration/for-react-declaration-resolution.spec.ts`, add the catalog keys in the entry merge stage, and add
  `tests/integration/camera-packaging.spec.ts` mirroring `calendar-packaging.spec.ts`. All shared edits land in the final
  commit on top of the branch tip preserving concurrent rows' lines; no `demo/**` file is touched (page features defer to
  R33). Blast radius: entry files, specs, two catalog files, package manifest, Tailwind source, generated core CSS and
  the declaration guard. Pros: complete consumer-ready entry, zero-setup styling, guarded declarations, deterministic
  packaging proof and no dependency install. Cons: the final shared commit must be serialized after concurrent W3
  writers.
- **P3 structural:** ship a component CSS file plus a `./camera/styles.css` export and a `scripts/bundle-styles.mjs` block.
  Cons: fights C4 (Tailwind utilities, no component CSS file), duplicates the theme classes and adds a dead stylesheet
  entry for one component whose reference SCSS only sets host display.

**Judgement:** P2 wins (C4, C7, P1, zero-setup stylesheet, guarded declarations, no dependency churn). P1 leaves the entry
unusable; P3 loses the Tailwind-only contract. Flagged for review because the shared manifest/Tailwind/catalog edits must
be merged with concurrent rows.
