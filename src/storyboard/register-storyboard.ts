/**
 * @module storyboard/register-storyboard
 * @description Explicit registration of the storyboard tutorial component in the React registry.
 * @summary Registers {@link DecafStoryboardTutorial} under the `ngx-decaf-storyboard-tutorial`
 * selector as a `display` component. Importing the `./storyboard` entry never registers any tag
 * as a side effect; hosts call {@link registerStoryboardComponents} during boot.
 */
import type { ComponentType } from "react";
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafStoryboardTutorial } from "./components/storyboard-tutorial/DecafStoryboardTutorial.js";

/**
 * @description Registers the storyboard tutorial under its `ngx-decaf-*` tag.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so repeated
 * calls are safe. The tag matches the for-angular selector models carry in their decorators and
 * is declared with kind `display`.
 * @returns {void}
 * @function registerStoryboardComponents
 * @memberOf module:for-react.storyboard
 * @example
 * ```ts
 * import { registerStoryboardComponents } from "@decaf-ts/for-react/storyboard";
 * registerStoryboardComponents();
 * ```
 */
export function registerStoryboardComponents(): void {
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-storyboard-tutorial",
    DecafStoryboardTutorial as unknown as ComponentType,
    { kind: "display" }
  );
}
