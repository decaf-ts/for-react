/**
 * @module camera/public-api
 * @description Public surface of the `@decaf-ts/for-react/camera` subpath.
 * @summary Exports the ten runtime names - {@link DecafCamera}, {@link registerCameraComponents},
 * {@link cameraTheme}, the three capture constants and the four pure helpers - plus the camera
 * prop, handle, theme and payload types. `ITorchCapabilities` and `ITorchConstraintSet` stay
 * theme-internal.
 */
export { DecafCamera } from "./components/camera/DecafCamera.js";
export type {
  DecafCameraHandle,
  DecafCameraProps,
} from "./components/camera/DecafCamera.js";
export { registerCameraComponents } from "./register-camera.js";
export {
  CAMERA_CAPTURE_QUALITY,
  CAMERA_CAPTURE_TYPE,
  CAMERA_CAPTURE_WIDTH,
  cameraTheme,
} from "./components/camera/theme.js";
export type {
  CameraErrorReason,
  CameraFacing,
  CameraState,
  ICameraCaptureOptions,
  ICameraError,
  ICameraTheme,
} from "./components/camera/theme.js";
export {
  captureSize,
  mapCameraError,
  nextDeviceIndex,
  resolveMirrored,
} from "./camera.helpers.js";
