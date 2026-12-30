/**
 * @namespace scanner
 * @description Named `./scanner` subpath export of `@decaf-ts/for-react`.
 * @summary Barcode and QR code reader ported from the for-angular scanner: one `DecafScanner` component with camera
 * switch, torch, error modal, manual entry, format filtering, timestamp pause and a type-only twenty-slot theme,
 * seven framework-neutral helpers and a lazy vendor adapter behind `zxing-engine.ts`. The entry has no CSS file and
 * never imports an Angular package or the Angular zxing wrapper. Importing this subpath is the only way to load the
 * scanner; hosts that stay on the root entrypoint never evaluate it. Components register explicitly through
 * `registerScannerComponents()`. The public surface is re-exported from `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
