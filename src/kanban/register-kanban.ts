/**
 * @module kanban/register-kanban
 * @description Explicit registration of the kanban components in the React registry.
 * @summary Registers {@link DecafKanbanBoard}, {@link DecafKanbanCard} and {@link DecafKanbanColumn}
 * under their `ngx-decaf-kanban-*` selectors as `display` components. Importing the `./kanban` entry
 * never registers any tag as a side effect; hosts call {@link registerKanbanComponents} during boot.
 */
import type { ComponentType } from "react";
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafKanbanBoard } from "./components/kanban-board/DecafKanbanBoard.js";
import { DecafKanbanCard } from "./components/kanban-card/DecafKanbanCard.js";
import { DecafKanbanColumn } from "./components/kanban-column/DecafKanbanColumn.js";

/**
 * @description Registers the three kanban components under their `ngx-decaf-kanban-*` tags.
 * @summary Idempotent: registering the same component under the same tag is a no-op, so repeated
 * calls are safe. The tags match the for-angular selectors models carry in their decorators and are
 * declared with kind `display`.
 * @return {void}
 * @function registerKanbanComponents
 * @memberOf module:for-react.kanban
 * @example
 * ```ts
 * import { registerKanbanComponents } from "@decaf-ts/for-react/kanban";
 * registerKanbanComponents();
 * ```
 */
export function registerKanbanComponents(): void {
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-kanban-board",
    DecafKanbanBoard as unknown as ComponentType,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-kanban-card",
    DecafKanbanCard as unknown as ComponentType,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-kanban-column",
    DecafKanbanColumn as unknown as ComponentType,
    { kind: "display" }
  );
}
