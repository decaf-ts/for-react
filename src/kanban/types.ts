/**
 * @module kanban/types
 * @description Primitive type aliases of the `@decaf-ts/for-react/kanban` entry point.
 * @summary Exposes the move rejection reasons, the retry handler and the task visibility filter.
 */

/**
 * @description Why a requested card move was refused.
 * @summary Mirrors the for-angular reference union member for member.
 * @type {string}
 * @memberOf module:for-react.kanban
 */
export type KanbanMoveRejectionReason =
  | "cancelled"
  | "disabled"
  | "invalid-index"
  | "readonly"
  | "unchanged"
  | "unknown-column"
  | "wip-limit";

/** @description Callback a host can use to retry a failed board load. @memberOf module:for-react.kanban */
export type KanbanRetryHandler = () => void;

/**
 * @description Predicate deciding whether a task is visible on the board.
 * @summary Tasks rejected by this predicate remain in host data and are hidden only in the view.
 * @typeParam T - Host task type rendered by the board.
 * @memberOf module:for-react.kanban
 */
export type KanbanFilter<T> = (item: T) => boolean;
