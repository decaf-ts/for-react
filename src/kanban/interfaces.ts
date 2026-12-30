import type { ReactNode } from "react";
import type { KanbanMoveRejectionReason } from "./types.js";

/**
 * @description Static definition of one Kanban column.
 * @property {string} id - Stable identifier returned by the task status accessor.
 * @property {string} title - Human-readable column heading.
 * @property {number} wipLimit - Optional maximum task count.
 * @interface KanbanColumnConfig
 * @memberOf module:for-react.kanban
 */
export interface KanbanColumnConfig {
  readonly id: string;
  readonly title: string;
  readonly wipLimit?: number;
}

/**
 * @description Typed configuration for a controlled Kanban board.
 * @property {function} id - Returns a stable unique task id.
 * @property {function} title - Returns the task's display title.
 * @property {function} status - Returns the configured column id for a task.
 * @property {ReadonlyArray<KanbanColumnConfig>} columns - Columns in display order.
 * @property {function} swimlane - Optional host-defined swimlane accessor.
 * @typeParam T - Host task type rendered by the board.
 * @interface KanbanConfig
 * @memberOf module:for-react.kanban
 */
export interface KanbanConfig<T> {
  readonly id: (item: T) => string;
  readonly title: (item: T) => string;
  readonly status: (item: T) => string;
  readonly columns: readonly KanbanColumnConfig[];
  readonly swimlane?: (item: T) => string | undefined;
}

/** @description Successful move payload. @property {T} task - Moved host task. @property {string} fromColumn - Source id. @property {string} toColumn - Destination id. @property {number} previousIndex - Source index in the full list. @property {number} currentIndex - Destination index in the full list. @typeParam T - Host task type. @interface TaskMoveEvent @memberOf module:for-react.kanban */
export interface TaskMoveEvent<T> {
  readonly task: T;
  readonly fromColumn: string;
  readonly toColumn: string;
  readonly previousIndex: number;
  readonly currentIndex: number;
}

/** @description Successful reorder payload. @property {T} task - Reordered host task. @property {string} column - Column id. @property {number} previousIndex - Previous full-list index. @property {number} currentIndex - New full-list index. @typeParam T - Host task type. @interface TaskReorderEvent @memberOf module:for-react.kanban */
export interface TaskReorderEvent<T> {
  readonly task: T;
  readonly column: string;
  readonly previousIndex: number;
  readonly currentIndex: number;
}

/** @description Selection or edit request payload. @property {T} task - Selected host task. @property {string} column - Current column id. @typeParam T - Host task type. @interface KanbanSelectionEvent @memberOf module:for-react.kanban */
export interface KanbanSelectionEvent<T> {
  readonly task: T;
  readonly column: string;
}

/** @description Rejected move payload. @property {T} task - Attempted task. @property {string} fromColumn - Source id. @property {string} toColumn - Requested destination id. @property {number} previousIndex - Source index. @property {number} currentIndex - Requested destination index. @property {KanbanMoveRejectionReason} reason - Refusal reason. @property {number} wipLimit - Configured limit when exceeded. @typeParam T - Host task type. @interface TaskMoveRejectedEvent @memberOf module:for-react.kanban */
export interface TaskMoveRejectedEvent<T> {
  readonly task: T;
  readonly fromColumn: string;
  readonly toColumn: string;
  readonly previousIndex: number;
  readonly currentIndex: number;
  readonly reason: KanbanMoveRejectionReason;
  readonly wipLimit?: number;
}

/** @description Projected card render context. @property {T} $implicit - Task for `let-task`. @property {T} task - Same task by name. @property {KanbanColumnConfig} column - Rendered column. @property {number} index - Visible zero-based position. @property {boolean} selected - Whether the host selected the task. @property {boolean} readOnly - Whether edit and move actions are unavailable. @typeParam T - Host task type. @interface KanbanCardTemplateContext @memberOf module:for-react.kanban */
export interface KanbanCardTemplateContext<T> {
  readonly $implicit: T;
  readonly task: T;
  readonly column: KanbanColumnConfig;
  readonly index: number;
  readonly selected: boolean;
  readonly readOnly: boolean;
}

/** @description Projected column heading render context. @property {KanbanColumnConfig} $implicit - Column for `let-column`. @property {KanbanColumnConfig} column - Same column by name. @property {number} count - Visible task count. @property {number} wipLimit - Optional configured limit. @property {boolean} readOnly - Whether move actions are unavailable. @interface KanbanColumnHeaderTemplateContext @memberOf module:for-react.kanban */
export interface KanbanColumnHeaderTemplateContext {
  readonly $implicit: KanbanColumnConfig;
  readonly column: KanbanColumnConfig;
  readonly count: number;
  readonly wipLimit?: number;
  readonly readOnly: boolean;
}

/** @description Projected empty-state render context. @property {KanbanColumnConfig|null} $implicit - Empty column or null for board-level state. @property {KanbanColumnConfig|null} column - Same column by name. @property {number} count - Visible task count, zero in the board-level state. @property {boolean} board - True for the board-level state. @interface KanbanEmptyTemplateContext @memberOf module:for-react.kanban */
export interface KanbanEmptyTemplateContext {
  readonly $implicit: KanbanColumnConfig | null;
  readonly column: KanbanColumnConfig | null;
  readonly count: number;
  readonly board: boolean;
}

/** @description Keyboard event forwarded from a focused card. @property {KeyboardEvent} event - Original key event. @property {T} task - Focused task. @property {string} column - Current column id. @property {number} index - Visible card index. @typeParam T - Host task type. @interface KanbanCardKeyboardEvent @memberOf module:for-react.kanban */
export interface KanbanCardKeyboardEvent<T> {
  readonly event: KeyboardEvent;
  readonly task: T;
  readonly column: string;
  readonly index: number;
}

/** @description Internal drop-list event consumed by the board. @property {string} previousDropListId - Source drop-list id. @property {string} dropListId - Target drop-list id. @property {number} previousIndex - Visible source index. @property {number} currentIndex - Visible destination index. @property {T} task - Dragged task. @typeParam T - Host task type. @interface KanbanColumnDropEvent @memberOf module:for-react.kanban */
export interface KanbanColumnDropEvent<T> {
  readonly previousDropListId: string;
  readonly dropListId: string;
  readonly previousIndex: number;
  readonly currentIndex: number;
  readonly task: T;
}

/**
 * @description Declarative property mapping for {@link kanbanConfigFromFields}.
 * @property {string} id - Property that supplies a task id.
 * @property {string} title - Property that supplies a title.
 * @property {string} status - Property that supplies a column id.
 * @property {string} swimlane - Optional property that supplies a swimlane id.
 * @typeParam T - Host task type rendered by the board.
 * @interface KanbanFieldMap
 * @memberOf module:for-react.kanban
 */
export interface KanbanFieldMap<T> {
  readonly id: keyof T;
  readonly title: keyof T;
  readonly status: keyof T;
  readonly swimlane?: keyof T;
}

/**
 * @description Render prop that replaces the default card body.
 * @param {KanbanCardTemplateContext<T>} context - Task, column, position and selection state.
 * @returns {ReactNode} The rendered card body.
 * @typeParam T - Host task type rendered by the board.
 * @memberOf module:for-react.kanban
 */
export type KanbanCardRenderer<T> = (
  context: KanbanCardTemplateContext<T>
) => ReactNode;

/**
 * @description Render prop that replaces the default column heading.
 * @param {KanbanColumnHeaderTemplateContext} context - Column, visible count, WIP limit and read-only state.
 * @returns {ReactNode} The rendered column heading content.
 * @memberOf module:for-react.kanban
 */
export type KanbanColumnHeaderRenderer = (
  context: KanbanColumnHeaderTemplateContext
) => ReactNode;

/**
 * @description Render prop that replaces the default empty state.
 * @param {KanbanEmptyTemplateContext} context - Empty column (or `null` for the board) and its count.
 * @returns {ReactNode} The rendered empty-state content.
 * @memberOf module:for-react.kanban
 */
export type KanbanEmptyRenderer = (
  context: KanbanEmptyTemplateContext
) => ReactNode;
