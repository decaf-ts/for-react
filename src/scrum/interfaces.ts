/** @module scrum/interfaces */
import type {
  KanbanConfig,
  KanbanMoveRejectionReason,
  KanbanSelectionEvent,
  TaskMoveEvent,
  TaskMoveRejectedEvent,
  TaskReorderEvent,
} from "../kanban/public-api.js";
import type { ScrumAssignmentRejectionReason } from "./types.js";

/**
 * @description Host-owned sprint descriptor; lifecycle policy stays in the host application.
 * @property {string} id - Stable sprint identifier.
 * @property {string} title - Human-readable sprint title.
 * @property {string} [description] - Optional supporting copy.
 * @interface ScrumSprint
 * @memberOf module:for-react.scrum
 */
export interface ScrumSprint {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
}

/**
 * @description Scrum task accessors extend the Kanban contract with a sprint lookup.
 * @template T - Host task type.
 * @interface ScrumConfig
 * @memberOf module:for-react.scrum
 */
export interface ScrumConfig<T> extends KanbanConfig<T> {
  /** @description Returns the task's sprint id; `null`, `undefined` or empty mean backlog. */
  readonly sprint: (item: T) => string | null | undefined;
}

/**
 * @description Emitted when the host-controlled sprint selection changes.
 * @property {string | null} sprintId - Chosen sprint id, or `null` for the placeholder.
 * @interface SprintSelectionEvent
 * @memberOf module:for-react.scrum
 */
export interface SprintSelectionEvent {
  readonly sprintId: string | null;
}

/**
 * @description Emitted when a backlog task is reordered.
 * @template T - Host task type.
 * @interface BacklogReorderEvent
 * @memberOf module:for-react.scrum
 */
export interface BacklogReorderEvent<T> {
  readonly task: T;
  readonly previousIndex: number;
  readonly currentIndex: number;
}

/**
 * @description Rejection details for a refused backlog reorder.
 * @template T - Host task type.
 * @interface BacklogReorderRejectedEvent
 * @memberOf module:for-react.scrum
 */
export interface BacklogReorderRejectedEvent<T> {
  readonly task: T;
  readonly previousIndex: number;
  readonly currentIndex: number;
  readonly reason: KanbanMoveRejectionReason;
}

/**
 * @description Emitted when the host is asked to assign a backlog task to a sprint.
 * @template T - Host task type.
 * @interface SprintAssignmentRequestedEvent
 * @memberOf module:for-react.scrum
 */
export interface SprintAssignmentRequestedEvent<T> {
  readonly task: T;
  readonly sprintId: string;
  readonly previousSprintId: string | null;
}

/**
 * @description Emitted when the assignment control requests a disallowed sprint change.
 * @template T - Host task type.
 * @interface SprintAssignmentRejectedEvent
 * @memberOf module:for-react.scrum
 */
export interface SprintAssignmentRejectedEvent<T> {
  readonly task: T;
  readonly sprintId: string;
  readonly previousSprintId: string | null;
  readonly reason: ScrumAssignmentRejectionReason;
}

/**
 * @description Sprint-board move event scoped to the sprint being displayed.
 * @template T - Host task type.
 * @interface SprintBoardMoveEvent
 * @memberOf module:for-react.scrum
 */
export interface SprintBoardMoveEvent<T> extends TaskMoveEvent<T> {
  readonly sprintId: string;
}

/**
 * @description Sprint-board reorder event scoped to the sprint being displayed.
 * @template T - Host task type.
 * @interface SprintBoardReorderEvent
 * @memberOf module:for-react.scrum
 */
export interface SprintBoardReorderEvent<T> extends TaskReorderEvent<T> {
  readonly sprintId: string;
}

/**
 * @description Sprint-board selection event scoped to the sprint being displayed.
 * @template T - Host task type.
 * @interface SprintBoardSelectionEvent
 * @memberOf module:for-react.scrum
 */
export interface SprintBoardSelectionEvent<T> extends KanbanSelectionEvent<T> {
  readonly sprintId: string;
}

/**
 * @description Sprint-board move rejection scoped to the sprint being displayed.
 * @template T - Host task type.
 * @interface SprintBoardMoveRejectedEvent
 * @memberOf module:for-react.scrum
 */
export interface SprintBoardMoveRejectedEvent<T>
  extends TaskMoveRejectedEvent<T> {
  readonly sprintId: string;
}
