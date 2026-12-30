/**
 * @module gantt/register-gantt
 * @description Explicit registration of the Gantt component in the React component registry.
 * @summary Registers {@link DecafGantt} under the `ngx-decaf-gantt` selector as a `display`
 * component. Importing the `./gantt` entry never registers the tag as a side effect; hosts
 * call {@link registerGanttComponents} during application boot.
 */
import type { ComponentType } from "react";
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafGantt } from "./components/gantt/DecafGantt.js";

/**
 * @description Registers {@link DecafGantt} under `ngx-decaf-gantt`.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so
 * repeated calls are safe. The tag matches the for-angular selector models carry in their
 * decorators and is declared with kind `display`.
 * @return {void}
 * @function registerGanttComponents
 * @memberOf module:for-react.gantt
 * @example
 * ```ts
 * import { registerGanttComponents } from "@decaf-ts/for-react/gantt";
 * registerGanttComponents();
 * ```
 */
export function registerGanttComponents(): void {
  RgxRenderingEngine.registerComponent("ngx-decaf-gantt", DecafGantt as unknown as ComponentType, {
    kind: "display",
  });
}
