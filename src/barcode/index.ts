/**
 * @namespace barcode
 * @description Named `./barcode` subpath export of `@decaf-ts/for-react`.
 * @summary Framework-agnostic async barcode helpers plus the `<DecafBarcode>` React
 * component backed by the optional `@bwip-js/browser` peer, which loads lazily on the
 * first render. Importing this subpath is the only way to load the encoder; hosts that
 * stay on the root entrypoint never download or evaluate it. Components register
 * explicitly through `registerBarcodeComponents()`. The public surface is re-exported
 * from `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
