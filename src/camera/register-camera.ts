/**
 * @module module:for-react.camera.register-camera
 * @description Explicit registration of the camera component in the React registry.
 * @summary Registers {@link DecafCamera} under the `ngx-decaf-camera` selector as a
 * `display` component. Importing the `./camera` entry never registers the tag as a side
 * effect; hosts call {@link registerCameraComponents} during application boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafCamera } from "./components/camera/DecafCamera.js";

/**
 * @description Registers {@link DecafCamera} under `ngx-decaf-camera`.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so
 * repeated calls are safe. The tag matches the for-angular selector models carry in their
 * decorators and is declared with kind `display`.
 * @return {void}
 * @function registerCameraComponents
 * @memberOf module:for-react.camera
 * @example
 * ```ts
 * import { registerCameraComponents } from "@decaf-ts/for-react/camera";
 * registerCameraComponents();
 * ```
 */
export function registerCameraComponents(): void {
  RgxRenderingEngine.registerComponent("ngx-decaf-camera", DecafCamera, {
    kind: "display",
  });
}
