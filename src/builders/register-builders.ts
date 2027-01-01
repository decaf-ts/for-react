/**
 * @module module:for-react.builders.register-builders
 * @description Explicit registration of the builders components in the React registry.
 * @summary Registers {@link DecafModelBuilder} under the `ngx-decaf-model-builder` selector as
 * a `display` component. Importing the `./builders` entry never registers a tag as a side
 * effect; hosts call {@link registerBuilderComponents} during application boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafModelBuilder } from "./model/DecafModelBuilder.js";

/**
 * @description Registers {@link DecafModelBuilder} under `ngx-decaf-model-builder`.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so
 * repeated calls are safe. The tag matches the for-angular selector and is declared with kind
 * `display`. It replaces the deprecated legacy `RgxModelBuilder` default registration of the
 * same tag when the root package registered its defaults first.
 * @return {void}
 * @function registerBuilderComponents
 * @memberOf module:for-react.builders
 * @example
 * ```ts
 * import { registerBuilderComponents } from "@decaf-ts/for-react/builders";
 * registerBuilderComponents();
 * ```
 */
export function registerBuilderComponents(): void {
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-model-builder",
    DecafModelBuilder,
    { kind: "display", override: true }
  );
}
