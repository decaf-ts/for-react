/**
 * @module scrum/register-scrum
 * @description Explicit registration of the scrum components in the React registry.
 * @summary Registers {@link DecafSprintSelector}, {@link DecafScrumSprintBoard} and
 * {@link DecafScrumBacklog} under their `ngx-decaf-*` selectors as `display` components. Importing
 * the `./scrum` entry never registers any tag as a side effect; hosts call
 * {@link registerScrumComponents} during boot.
 */
import type { ComponentType } from "react";
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafSprintSelector } from "./components/sprint-selector/DecafSprintSelector.js";
import { DecafScrumSprintBoard } from "./components/scrum-sprint-board/DecafScrumSprintBoard.js";
import { DecafScrumBacklog } from "./components/scrum-backlog/DecafScrumBacklog.js";

/**
 * @description Registers the three scrum components under their `ngx-decaf-*` tags.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so repeated
 * calls are safe. The tags match the for-angular selectors models carry in their decorators and are
 * declared with kind `display`.
 * @returns {void}
 * @function registerScrumComponents
 * @memberOf module:for-react.scrum
 * @example
 * ```ts
 * import { registerScrumComponents } from "@decaf-ts/for-react/scrum";
 * registerScrumComponents();
 * ```
 */
export function registerScrumComponents(): void {
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-sprint-selector",
    DecafSprintSelector as unknown as ComponentType,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-scrum-sprint-board",
    DecafScrumSprintBoard as unknown as ComponentType,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-scrum-backlog",
    DecafScrumBacklog as unknown as ComponentType,
    { kind: "display" }
  );
}
