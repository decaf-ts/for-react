import { createContext, useContext } from "react";
import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from "@dnd-kit/core";

/**
 * @description Drag handle wiring supplied by the column's sortable wrapper.
 * @summary Internal to the kanban entry: the card attaches these listeners and ref to its
 * decorative handle while pointer drag is available.
 * @interface KanbanCardDragHandle
 * @memberOf module:for-react.kanban
 */
export interface KanbanCardDragHandle {
  readonly attributes?: DraggableAttributes;
  readonly listeners?: DraggableSyntheticListeners;
  readonly setActivatorNodeRef?: (element: HTMLElement | null) => void;
}

/**
 * @description Context carrying the sortable handle wiring from the column to its cards.
 * @const KanbanCardDragContext
 * @memberOf module:for-react.kanban
 */
export const KanbanCardDragContext =
  createContext<KanbanCardDragHandle | null>(null);

/**
 * @description Reads the drag handle wiring for the current card.
 * @returns {KanbanCardDragHandle | null} The handle wiring, or `null` outside a board.
 * @function useKanbanCardDrag
 * @memberOf module:for-react.kanban
 */
export function useKanbanCardDrag(): KanbanCardDragHandle | null {
  return useContext(KanbanCardDragContext);
}
