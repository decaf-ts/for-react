/**
 * @namespace ascii-core
 * @description Named `./ascii-core` subpath export of `@decaf-ts/for-react`.
 * @summary Lowest-level shared piece contract (`Category`, `Env`, `Frame`, `Meta`, `Options`,
 * `Piece`) and the `banner()` builder plus its types, extracted from the `ascii` entry so the
 * `./ascii-kit` entry can build pieces without pulling in the full piece registry or the React
 * components. Part of the browser-targeted port of `bas3line/ascii` (`ascii.rest` v0.4.0, MIT).
 * The public surface is re-exported from `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
