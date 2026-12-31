/**
 * @namespace builders
 * @description Named `./builders` subpath export of `@decaf-ts/for-react`.
 * @summary Runtime model authoring surfaces: the {@link DecafModelBuilder} component
 * (`ngx-decaf-model-builder`), its theme and configuration types, and the explicit
 * `registerBuilderComponents()` helper. Importing this subpath is the only way to load the
 * builders entry; hosts that stay on the root entrypoint never evaluate it. The public surface
 * is re-exported from `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
