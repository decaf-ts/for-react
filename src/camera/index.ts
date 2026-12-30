/**
 * @namespace camera
 * @description Named `./camera` subpath export of `@decaf-ts/for-react`.
 * @summary Live camera preview ported from the for-angular camera: one `getUserMedia` stream,
 * device switching, torch control, still capture, mapped translated error reasons and a
 * type-only ten-slot theme. The entry uses no third-party camera, barcode or scanner library and
 * never imports a scanner package. Importing this subpath is the only way to load the camera; hosts
 * that stay on the root entrypoint never evaluate it. Components register explicitly through
 * `registerCameraComponents()`. The public surface is re-exported from `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
