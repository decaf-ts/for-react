/**
 * @namespace ascii
 * @description Named `./ascii` subpath export of `@decaf-ts/for-react`.
 * @summary Animated ASCII art: a faithful browser-targeted port of `bas3line/ascii`
 * (`ascii.rest` v0.4.0, MIT) with pieces, `load`/`names`/`canvas`/`isPiece`, `mount`, `svg`,
 * `banner`, `UPSTREAM`, and the two React components {@link DecafAscii} (`ngx-decaf-ascii`) and
 * {@link DecafAsciiBanner} (`ngx-decaf-ascii-banner`). Components register explicitly through
 * `registerAsciiComponents()`. Importing this subpath is the only way to load the ascii entries;
 * hosts that stay on the root entrypoint never evaluate them. The public surface is re-exported
 * from `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
