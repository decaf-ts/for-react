# DecafCamera (`ngx-decaf-camera`)

Live camera preview in the `@decaf-ts/for-react/camera` secondary entry point. It owns one
`getUserMedia` stream, renders the reference root/frame/video/status/error markup, offers
device switching, torch control and still capture through a React 19 `ref` handle, and maps
every failure to a translated reason. It has no third-party camera dependency.

## Consumer API

```tsx
import { useRef } from "react";
import {
  DecafCamera,
  registerCameraComponents,
  type DecafCameraHandle,
  type ICameraError,
} from "@decaf-ts/for-react/camera";

registerCameraComponents();

const camera = useRef<DecafCameraHandle>(null);

<DecafCamera
  ref={camera}
  facing="user"
  className="max-w-md"
  onFailed={(error: ICameraError) => console.warn(error.reason, error.message)}
  onDevicesFound={(devices) => console.log(devices.length)}
  onReady={() => console.log(camera.current?.state)}
/>;
```

`registerCameraComponents()` registers `ngx-decaf-camera` as `display` and is never called as an
import side effect. `DecafCamera` is the only component name; the legacy camera aliases are removed.

## Props

| Prop | Default | Contract |
| --- | --- | --- |
| `theme` | `cameraTheme` | Consumer override merged one level deep over `cameraTheme` through `mergeTheme`. |
| `node` | `undefined` | Optional engine node handle; events are emitted through `node.emit` as well as the callbacks. |
| `ref` | `undefined` | React 19 `ref` prop exposing `DecafCameraHandle`; no `forwardRef`. |
| `autostart` | `true` | Starts the stream on mount; `false` keeps `idle` until `start()`. |
| `facing` | `'user'` | `video.facingMode` asked: `user` (front) or `environment` (rear). |
| `mirrored` | `undefined` | Flip the preview; unset mirrors `user` and not `environment`. Captured frames are never flipped. |
| `fullscreen` | `false` | `false`: embedded kiosk look (full width, `aspect-[4/3]`, rounded, bordered); `true`: `fixed inset-0` above the page. |
| `label` | `''` | Accessible name of the preview; empty uses the translated `camera.preview`. |
| `className` | `''` | Extra classes joined to the merged root slot. |
| `uid` | Stable `useId` | Stable identifier written to the root `data-uid`; never uses randomness during render. |
| `locale` | `''` | Optional locale identifier forwarded to `useRgxBase`. |
| `refreshing` | `false` | Shared component refresh-state flag. |
| `enableDarkMode` | `true` | Follows the media service color scheme through `useRgxBase`; when false the `dcf-palette-dark` class is ignored. |
| `onFailed` | `undefined` | Receives `{ reason, message }`; `message` is the translated `camera.errors.<reason>`. |
| `onDevicesFound` | `undefined` | Receives the `videoinput` `MediaDeviceInfo[]` once the stream is ready. |
| `onReady` | `undefined` | Fires each time the preview shows its first frame, including after `switchDevice()`. |

## Imperative handle

`DecafCameraHandle` is attached through the React 19 `ref` prop:

| Member | Contract |
| --- | --- |
| `state` | Live lifecycle state (`idle`, `starting`, `ready`, `error`). |
| `devices` | Live `videoinput` device list. |
| `torch` | Live torch state. |
| `hasTorch` | Whether the active track reports the `torch` capability. |
| `start()` | Starts the stream; no-op while `starting` or `ready`. |
| `stop()` | Stops every track, sets `video.srcObject = null`, clears torch/error and returns to `idle`; idempotent. |
| `switchDevice()` | Restarts with the next `deviceId.exact`, wrapping to the first; no-op with one device or none. |
| `toggleTorch()` | Applies `advanced: [{ torch }]` when the track reports the capability. |
| `capture(options?)` | Returns a `data:` URL of the current frame; throws `Error('camera not ready')` outside `ready`. |

The Angular outputs become the `onFailed`, `onDevicesFound` and `onReady` callbacks plus
`node.emit` with the original `failedEvent`, `devicesFoundEvent` and `readyEvent` names.

## Lifecycle states

`idle` holds no stream; `starting` shows the loading status while `getUserMedia` runs or the
video waits for its first frame; `ready` shows frames and lists devices; `error` stores the
translated failure reason and hides the preview. `ready` is reached when the `<video>` has data
(`readyState >= 2` or the `loadeddata` event). `stop()` and unmount return to `idle`; `error`
restarts through `start()`.

## Capture and error contracts

- `capture()` draws the unflipped current frame on a canvas at `options.width ?? 480` px wide
  with the video aspect-ratio height and encodes `options.type ?? 'image/jpeg'` with quality
  `options.quality ?? 0.75`. Outside `ready` it throws `Error('camera not ready')` and draws
  nothing. The capture is never flipped, even when the preview is mirrored.
- Error mapping: `NotAllowedError`, `SecurityError` → `permission-denied`; `NotFoundError`,
  `OverconstrainedError` → `no-camera`; `NotReadableError` → `in-use`; absent
  `navigator.mediaDevices` → `not-supported` without calling `getUserMedia`; anything else →
  `unknown`.
- A stream that resolves after `stop()` or unmount has every track stopped immediately and is
  never attached.
- Device enumeration absence or failure is non-fatal and the ready stream keeps working.

## Accessibility and theme

While `starting` a `role="status"` `aria-busy="true"` region named by the translated
`camera.loading` shows the `IonSpinner` (`name="crescent"`, `aria-hidden="true"`) and an
`sr-only` text. While `error` the preview is hidden and the translated `camera.errors.<reason>`
renders in a `<p role="alert">`. The `<video>` is `muted`, `autoplay`, `playsInline` and named
by `label` or the translated `camera.preview`. The root carries `data-uid`, `data-state` and the
`dcf-palette-dark` class while the media service is dark.

`cameraTheme` in `theme.ts` is the type-only theme map with the ten slots `root`, `frame`,
`frameFullscreen`, `preview`, `previewFullscreen`, `mirrored`, `status`, `spinner`, `error` and
`srOnly`, copied byte for byte from the for-angular reference; every colour utility has a
matching `dark:` utility. Override one or more slots through `theme`. There is no component CSS
file.

## Catalog keys

Translations live under the top-level `camera` namespace in the shipped `en` and `pt` catalogs:
`camera.preview`, `camera.loading` and `camera.errors.{permission-denied,no-camera,in-use,not-supported,unknown}`.

## Gotchas (do not regress)

1. `capture()` is synchronous and throws outside `ready`; guard the button with
   `state !== 'ready'`.
2. The component holds no stored state: the caller owns the data URL.
3. Browsers expose `torch` only on some rear cameras; `hasTorch` is the only reliable check.
4. Real cameras, torch and permission prompts are not covered by unit tests (the media API is
   mocked); verify them on a device.
5. `uid` must come from `useId`, never `Math.random`, so server and client markup agree.

## Testing

Spec: `tests/unit/components/camera.spec.tsx` — folder, stories, READMEs, props and event
bridge, theme slots and overrides, stream lifecycle, error mapping, devices, torch, capture,
mirroring, fullscreen, StrictMode/SSR, handle and explicit registration.

Stories: `src/camera/components/camera/DecafCamera.stories.tsx` (`Default`, `RearCamera`,
`MirroringOff`, `ManualStart`, `Fullscreen`, `DarkMode`, `ThemeOverride`).
