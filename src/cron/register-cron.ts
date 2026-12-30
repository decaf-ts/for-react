/**
 * @module module:for-react.cron.register-cron
 * @description Explicit registration of the cron components in the React registry.
 * @summary Registers {@link DecafCronBuilder} under `ngx-decaf-cron-builder` and
 * {@link DecafCronSelectorField} under `ngx-decaf-cron-selector-field`, both as `field`
 * components. Importing the `./cron` entry never registers a tag as a side effect; hosts call
 * {@link registerCronComponents} during application boot.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafCronBuilder } from "./components/cron-builder/DecafCronBuilder.js";
import { DecafCronSelectorField } from "./components/cron-selector-field/DecafCronSelectorField.js";

/**
 * @description Registers {@link DecafCronBuilder} and {@link DecafCronSelectorField}.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so
 * repeated calls are safe. Both components declare a `formControl` input, so both tags are
 * declared with kind `field`.
 * @return {void}
 * @function registerCronComponents
 * @memberOf module:for-react.cron
 * @example
 * ```ts
 * import { registerCronComponents } from "@decaf-ts/for-react/cron";
 * registerCronComponents();
 * ```
 */
export function registerCronComponents(): void {
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-cron-builder",
    DecafCronBuilder,
    { kind: "field" }
  );
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-cron-selector-field",
    DecafCronSelectorField,
    { kind: "field" }
  );
}
