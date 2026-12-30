/**
 * @namespace math
 * @description Named `./math` subpath export of `@decaf-ts/for-react`.
 * @summary LaTeX input surface exposing {@link DecafMathInput}, the MathLive
 * `<math-field>` wrapper with the input-field theme, accessibility, i18n,
 * virtual-keyboard handling and explicit `ngx-decaf-math-input` registration.
 * Importing this subpath is the only way to load MathLive; hosts that stay on
 * the root entrypoint never download or evaluate it. The public surface is
 * re-exported from `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
