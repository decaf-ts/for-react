import { createContext, useContext } from "react";

/**
 * @description Signals that the column tree renders inside the board's dnd-kit `DndContext`.
 * @summary Internal to the kanban entry: the column and card only register dnd-kit droppables and
 * sortables when this context is `true`, so they stay renderable standalone and on the server.
 * @const KanbanDndActiveContext
 * @memberOf module:for-react.kanban
 */
export const KanbanDndActiveContext = createContext(false);

/**
 * @description Reports whether the current subtree renders inside a board's dnd-kit context.
 * @returns {boolean} `true` while composing inside {@link DecafKanbanBoard}'s `DndContext`.
 * @function useKanbanDndActive
 * @memberOf module:for-react.kanban
 */
export function useKanbanDndActive(): boolean {
  return useContext(KanbanDndActiveContext);
}
