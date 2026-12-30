# `@decaf-ts/for-react/camera`

Live camera preview, device switching, torch control and still capture for Decaf React screens,
exposed as the `./camera` subpath export of `@decaf-ts/for-react`. It has **no third-party
camera, barcode or scanner library dependency**: the stream, device and capture rules live in
the framework-neutral `camera.helpers.ts`, the browser `getUserMedia` / `enumerateDevices` /
`HTMLCanvasElement` APIs are framework-neutral, and the loading spinner is the shipped Ionic
`IonSpinner` peer. The entry never imports a scanner package and adds no scanner capability.

The camera keeps no stored state: the active stream lives in component memory, the component
always releases its tracks on `stop()` and on unmount, and a captured photo is returned to the
caller as a `data:` URL. For the component API see
[`components/camera/README.md`](./components/camera/README.md).

## Install

```bash
npm install @decaf-ts/for-react react react-dom @ionic/react
```

No extra camera package is required for this entry. Styling uses the shipped Tailwind utilities:

```ts
import "@decaf-ts/for-react/styles.css";
```

## Usage

```tsx
import { useRef } from "react";
import {
  DecafCamera,
  registerCameraComponents,
  type DecafCameraHandle,
  type ICameraError,
} from "@decaf-ts/for-react/camera";

registerCameraComponents();

export function KioskSelfie() {
  const camera = useRef<DecafCameraHandle>(null);

  return (
    <>
      <DecafCamera
        ref={camera}
        facing="user"
        className="max-w-md"
        onFailed={(error: ICameraError) => console.warn(error.reason, error.message)}
        onReady={() => console.log("preview ready")}
      />
      <button
        type="button"
        disabled={camera.current?.state !== "ready"}
        onClick={() => {
          const photo = camera.current?.capture();
          if (photo) void save(photo);
        }}
      >
        Take photo
      </button>
    </>
  );
}
```

## Entry exports

The entry exports exactly ten runtime names: `DecafCamera`, `registerCameraComponents`,
`cameraTheme`, `CAMERA_CAPTURE_WIDTH`, `CAMERA_CAPTURE_QUALITY`, `CAMERA_CAPTURE_TYPE`,
`captureSize`, `mapCameraError`, `nextDeviceIndex` and `resolveMirrored`. The types exported
alongside them are `CameraErrorReason`, `CameraFacing`, `CameraState`, `ICameraCaptureOptions`,
`ICameraError`, `ICameraTheme`, `DecafCameraProps` and `DecafCameraHandle`.

`registerCameraComponents()` registers `ngx-decaf-camera` as a `display` component and is
idempotent; importing the entry never registers the tag as a side effect. `DecafCamera` is the
only component name; the legacy camera aliases are removed.

### Pure helpers

`src/camera/camera.helpers.ts` exports only these four framework-neutral helpers:

| Helper | Behaviour |
| --- | --- |
| `mapCameraError` | `NotAllowedError`/`SecurityError` → `permission-denied`; `NotFoundError`/`OverconstrainedError` → `no-camera`; `NotReadableError` → `in-use`; anything else → `unknown`. |
| `resolveMirrored` | Explicit `mirrored` wins; otherwise `facing === 'user'`. |
| `nextDeviceIndex` | `null` for one or zero devices; otherwise `(activeIndex + 1 + count) % count`. |
| `captureSize` | Requested width and rounded aspect-ratio height; height `0` when `videoWidth` is not positive. |

## Translations

The shipped catalogs carry a top-level `camera` namespace with seven keys in `en` and `pt`:
`camera.preview`, `camera.loading` and `camera.errors.{permission-denied,no-camera,in-use,not-supported,unknown}`.

## Gotchas (do not regress)

- Real cameras, torch and permission prompts are not covered by unit tests (the media API is
  mocked); verify them on a device.
- The component holds no stored state: the caller owns the captured `data:` URL.
- The entry has no stylesheet file; utilities compile from the shipped `core.css`.
