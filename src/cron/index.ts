/**
 * @namespace cron
 * @description Named `./cron` subpath export of `@decaf-ts/for-react`.
 * @summary Cron-expression authoring surfaces: the visual `DecafCronBuilder` and its
 * form-bound `DecafCronSelectorField` adapter, with lazy `cronstrue` descriptions. Importing
 * this subpath is the only way to load the cron components; hosts that stay on the root
 * entrypoint never evaluate them. The public surface is re-exported from `public-api.ts`
 * without any import-time registration side effect.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
