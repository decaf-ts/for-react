/**
 * @module app/handlers/ScrumHandler
 * @description Handler for the scrum model route: reset, search filter, state checkboxes, sprint
 * selection, backlog/board events and the last-event badge.
 * @summary Ported from `../for-angular/src/app/handlers/ScrumHandler.ts`. The React engine calls
 * handler members bound to the node handle (AD-004): the render hook captures every control by
 * its field name, the output methods update the captured nodes through `setInput`, and the
 * searchbar is cleared through the handle it exposes on `node.api`. The model route cannot
 * conditionally hide the board, so a cleared sprint keeps the previously selected sprint on the
 * board (reported divergence in the reference).
 */
import { RgxEventHandler } from "../../src/lib";
import type {
  BacklogReorderEvent,
  BacklogReorderRejectedEvent,
  SprintAssignmentRejectedEvent,
  SprintAssignmentRequestedEvent,
  SprintBoardMoveEvent,
  SprintBoardMoveRejectedEvent,
  SprintBoardReorderEvent,
  SprintSelectionEvent,
} from "../../src/scrum";

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  readonly props: Record<string, unknown>;
  readonly api: Readonly<Record<string, (...args: never[]) => unknown>>;
  setInput(key: string, value: unknown): void;
}

/** @description Demo task row. */
interface IDemoTask {
  id: string;
  title: string;
  status: string;
  sprintId: string | null;
  assignee: string;
}

/** @description State checkbox keys keyed by the model field property name. */
type ScrumCheckboxKey = "readOnly" | "loading" | "error";

/**
 * @description Owns the scrum demo state and applies every event the model route emits.
 * @class ScrumHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/ScrumHandler
 */
export class ScrumHandler extends RgxEventHandler {
  /** @description Backlog node captured by the render hook. */
  static backlog?: IRgxNodeHandle;
  /** @description Sprint board node captured by the render hook. */
  static board?: IRgxNodeHandle;
  /** @description Sprint selector node captured by the render hook. */
  static selector?: IRgxNodeHandle;
  /** @description Searchbar node captured by the render hook. */
  static searchbar?: IRgxNodeHandle;
  /** @description State checkbox nodes captured by the render hook, keyed by demo state. */
  static checkboxes: Partial<Record<ScrumCheckboxKey, IRgxNodeHandle>> = {};
  /** @description Checked state of the demo checkboxes. */
  static checked: Record<ScrumCheckboxKey, boolean> = {
    readOnly: false,
    loading: false,
    error: false,
  };
  /** @description Last-event badge node captured by the render hook. */
  static badge?: IRgxNodeHandle;
  /** @description Last event text, re-applied when the route remounts a fresh badge. */
  static lastEventText = "No scrum event yet.";
  /** @description Whether the seed tasks were bootstrap-loaded on first mount. */
  static bootstrapped = false;
  /** @description Current task rows. */
  static tasks: IDemoTask[] = [];
  /** @description Pristine rows captured from the backlog when it rendered; reset copies these. */
  static seed: IDemoTask[] = [];
  /** @description Selected sprint id; the board keeps the last value when the selector clears. */
  static selectedSprintId: string | null = "sprint-1";
  /** @description Selected task id. */
  static selectedId: string | null = null;
  /** @description Current search term. */
  static search = "";

  /**
   * @description Writes an event text into the badge.
   * @param {string} text - Badge text.
   * @return {void}
   */
  static report(text: string): void {
    ScrumHandler.lastEventText = text;
    ScrumHandler.badge?.setInput("content", text);
  }

  /**
   * @description Applies the shared demo state to the backlog, the board and the selector.
   * @return {void}
   */
  static sync(): void {
    const term = ScrumHandler.search.trim().toLowerCase();
    const filter = term
      ? (task: IDemoTask) =>
          task.title.toLowerCase().includes(term) ||
          task.assignee.toLowerCase().includes(term)
      : null;
    for (const view of [ScrumHandler.backlog, ScrumHandler.board]) {
      if (!view) continue;
      view.setInput("items", [...ScrumHandler.tasks]);
      view.setInput("selectedId", ScrumHandler.selectedId);
      view.setInput("readonly", ScrumHandler.checked.readOnly);
      view.setInput("loading", ScrumHandler.checked.loading);
      view.setInput("error", ScrumHandler.checked.error ? "error" : null);
      view.setInput("filter", filter);
    }
    ScrumHandler.selector?.setInput(
      "selectedSprintId",
      ScrumHandler.selectedSprintId
    );
    ScrumHandler.selector?.setInput("disabled", ScrumHandler.checked.loading);
    ScrumHandler.selector?.setInput("loading", ScrumHandler.checked.loading);
    if (ScrumHandler.selectedSprintId) {
      ScrumHandler.board?.setInput("sprintId", ScrumHandler.selectedSprintId);
    }
  }

  /**
   * @description Restores the demo defaults on every captured component.
   * @return {void}
   */
  static reset(): void {
    ScrumHandler.tasks = ScrumHandler.initialTasks();
    ScrumHandler.selectedSprintId = "sprint-1";
    ScrumHandler.selectedId = null;
    ScrumHandler.search = "";
    for (const key of Object.keys(ScrumHandler.checked) as ScrumCheckboxKey[]) {
      ScrumHandler.checked[key] = false;
      ScrumHandler.checkboxes[key]?.setInput("value", "false");
    }
    ScrumHandler.searchbar?.api["handleClear"]?.();
    ScrumHandler.selector?.setInput("selectedSprintId", "sprint-1");
    ScrumHandler.sync();
    ScrumHandler.report("Scrum demo reset.");
  }

  /**
   * @description Fresh copies of the seed rows captured when the backlog rendered.
   * @return {IDemoTask[]} The reset task list.
   */
  static initialTasks(): IDemoTask[] {
    return ScrumHandler.seed.map((task) => ({ ...task }));
  }

  /**
   * @description Captures a rendered control by its field name.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(component: unknown, name?: unknown): Promise<void> {
    const node = component as IRgxNodeHandle;
    switch (name) {
      case "backlog": {
        ScrumHandler.backlog = node;
        const items = node.props["items"];
        ScrumHandler.seed = Array.isArray(items)
          ? [...(items as IDemoTask[])]
          : [];
        if (!ScrumHandler.bootstrapped) {
          ScrumHandler.bootstrapped = true;
          ScrumHandler.tasks = ScrumHandler.initialTasks();
        }
        ScrumHandler.sync();
        break;
      }
      case "board":
        ScrumHandler.board = node;
        ScrumHandler.sync();
        break;
      case "selector":
        ScrumHandler.selector = node;
        ScrumHandler.selector.setInput(
          "selectedSprintId",
          ScrumHandler.selectedSprintId
        );
        ScrumHandler.sync();
        break;
      case "search":
        ScrumHandler.searchbar = node;
        break;
      case "readOnly":
      case "loading":
      case "error": {
        ScrumHandler.checkboxes[name] = node;
        node.setInput(
          "value",
          ScrumHandler.checked[name] ? "true" : "false"
        );
        ScrumHandler.sync();
        break;
      }
      case "lastEvent":
        ScrumHandler.badge = node;
        node.setInput("content", ScrumHandler.lastEventText);
        break;
      default:
        break;
    }
  }

  /**
   * @description Handles `searchEvent` on the searchbar.
   * @param {unknown} _component - Emitting node handle.
   * @param {string | undefined} [value] - Emitted search term.
   * @return {void}
   */
  searchEvent(_component: unknown, value?: string): void {
    void _component;
    ScrumHandler.search = value ?? "";
    ScrumHandler.sync();
  }

  /**
   * @description Handles `changeEvent` on the state checkboxes.
   * @param {unknown} component - Emitting checkbox node handle.
   * @param {{ value?: unknown }} [detail] - Change event detail.
   * @param {unknown} [name] - Field property name.
   * @return {void}
   */
  changeEvent(
    component: unknown,
    detail?: { value?: unknown },
    name?: unknown
  ): void {
    const key = name as ScrumCheckboxKey;
    if (key !== "readOnly" && key !== "loading" && key !== "error") return;
    const checked = detail?.value === "true";
    ScrumHandler.checked[key] = checked;
    (component as IRgxNodeHandle).setInput(
      "value",
      checked ? "true" : "false"
    );
    ScrumHandler.sync();
    ScrumHandler.report(`${key}: ${checked}`);
  }

  /**
   * @description Handles `sprintSelectedEvent` on the selector.
   * @param {unknown} _component - Emitting node handle.
   * @param {SprintSelectionEvent} [event] - Selection payload.
   * @return {void}
   */
  sprintSelectedEvent(
    _component: unknown,
    event?: SprintSelectionEvent
  ): void {
    void _component;
    // The board cannot be hidden on a model route; keep the last sprint when cleared.
    ScrumHandler.selectedSprintId =
      event?.sprintId ?? ScrumHandler.selectedSprintId;
    ScrumHandler.sync();
    ScrumHandler.report(`sprintSelected: ${event?.sprintId ?? "none"}`);
  }

  /**
   * @description Handles `backlogReorderedEvent` on the backlog.
   * @param {unknown} _component - Emitting node handle.
   * @param {BacklogReorderEvent<IDemoTask>} [event] - Reorder payload.
   * @return {void}
   */
  backlogReorderedEvent(
    _component: unknown,
    event?: BacklogReorderEvent<IDemoTask>
  ): void {
    void _component;
    if (!event) return;
    ScrumHandler.tasks = reorderWithin(
      ScrumHandler.tasks,
      event.task.id,
      (task) => !task.sprintId,
      event.currentIndex
    );
    ScrumHandler.sync();
    ScrumHandler.report(
      `backlogReordered: ${event.task.id} @ ${event.currentIndex}`
    );
  }

  /**
   * @description Handles `backlogReorderRejectedEvent` on the backlog.
   * @param {unknown} _component - Emitting node handle.
   * @param {BacklogReorderRejectedEvent<IDemoTask>} [event] - Rejection payload.
   * @return {void}
   */
  backlogReorderRejectedEvent(
    _component: unknown,
    event?: BacklogReorderRejectedEvent<IDemoTask>
  ): void {
    void _component;
    if (!event) return;
    ScrumHandler.report(
      `backlogReorderRejected: ${event.task.id} ${event.reason}`
    );
  }

  /**
   * @description Handles `sprintAssignmentRequestedEvent` on the backlog.
   * @param {unknown} _component - Emitting node handle.
   * @param {SprintAssignmentRequestedEvent<IDemoTask>} [event] - Assignment payload.
   * @return {void}
   */
  sprintAssignmentRequestedEvent(
    _component: unknown,
    event?: SprintAssignmentRequestedEvent<IDemoTask>
  ): void {
    void _component;
    if (!event) return;
    ScrumHandler.tasks = ScrumHandler.tasks.map((task) =>
      task.id === event.task.id ? { ...task, sprintId: event.sprintId } : task
    );
    ScrumHandler.sync();
    ScrumHandler.report(
      `sprintAssignmentRequested: ${event.task.id} -> ${event.sprintId}`
    );
  }

  /**
   * @description Handles `sprintAssignmentRejectedEvent` on the backlog.
   * @param {unknown} _component - Emitting node handle.
   * @param {SprintAssignmentRejectedEvent<IDemoTask>} [event] - Rejection payload.
   * @return {void}
   */
  sprintAssignmentRejectedEvent(
    _component: unknown,
    event?: SprintAssignmentRejectedEvent<IDemoTask>
  ): void {
    void _component;
    if (!event) return;
    ScrumHandler.report(
      `sprintAssignmentRejected: ${event.task.id} ${event.reason}`
    );
  }

  /**
   * @description Handles `taskMovedEvent` on the sprint board.
   * @param {unknown} _component - Emitting node handle.
   * @param {SprintBoardMoveEvent<IDemoTask>} [event] - Move payload.
   * @return {void}
   */
  taskMovedEvent(
    _component: unknown,
    event?: SprintBoardMoveEvent<IDemoTask>
  ): void {
    void _component;
    if (!event) return;
    ScrumHandler.tasks = moveWithin(
      ScrumHandler.tasks,
      event.task.id,
      event.sprintId,
      event.toColumn,
      event.currentIndex
    );
    ScrumHandler.sync();
    ScrumHandler.report(
      `taskMoved: ${event.task.id} -> ${event.toColumn} @ ${event.currentIndex}`
    );
  }

  /**
   * @description Handles `taskReorderedEvent` on the sprint board.
   * @param {unknown} _component - Emitting node handle.
   * @param {SprintBoardReorderEvent<IDemoTask>} [event] - Reorder payload.
   * @return {void}
   */
  taskReorderedEvent(
    _component: unknown,
    event?: SprintBoardReorderEvent<IDemoTask>
  ): void {
    void _component;
    if (!event) return;
    ScrumHandler.tasks = reorderWithin(
      ScrumHandler.tasks,
      event.task.id,
      (task) =>
        task.sprintId === event.sprintId && task.status === event.column,
      event.currentIndex
    );
    ScrumHandler.sync();
    ScrumHandler.report(
      `taskReordered: ${event.task.id} @ ${event.currentIndex}`
    );
  }

  /**
   * @description Handles `taskMoveRejectedEvent` on the sprint board.
   * @param {unknown} _component - Emitting node handle.
   * @param {SprintBoardMoveRejectedEvent<IDemoTask>} [event] - Rejection payload.
   * @return {void}
   */
  taskMoveRejectedEvent(
    _component: unknown,
    event?: SprintBoardMoveRejectedEvent<IDemoTask>
  ): void {
    void _component;
    if (!event) return;
    ScrumHandler.report(`taskMoveRejected: ${event.task.id} ${event.reason}`);
  }

  /**
   * @description Handles `taskSelectedEvent` on the backlog and the board.
   * @param {unknown} _component - Emitting node handle.
   * @param {{ task: IDemoTask }} [event] - Selection payload.
   * @return {void}
   */
  taskSelectedEvent(_component: unknown, event?: { task: IDemoTask }): void {
    void _component;
    if (!event) return;
    ScrumHandler.selectedId = event.task.id;
    ScrumHandler.sync();
    ScrumHandler.report(`taskSelected: ${event.task.id}`);
  }

  /**
   * @description Handles `taskEditRequestedEvent` on the backlog and the board.
   * @param {unknown} _component - Emitting node handle.
   * @param {{ task: IDemoTask }} [event] - Edit payload.
   * @return {void}
   */
  taskEditRequestedEvent(
    _component: unknown,
    event?: { task: IDemoTask }
  ): void {
    void _component;
    if (!event) return;
    ScrumHandler.report(`taskEditRequested: ${event.task.id}`);
  }

  /**
   * @description Handles `selectionClearedEvent` on the backlog and the board.
   * @param {unknown} _component - Emitting node handle.
   * @return {void}
   */
  selectionClearedEvent(_component: unknown): void {
    void _component;
    ScrumHandler.selectedId = null;
    ScrumHandler.sync();
    ScrumHandler.report("selectionCleared");
  }

  /**
   * @description Handles `retryRequestedEvent` on the backlog and the board.
   * @param {unknown} _component - Emitting node handle.
   * @return {void}
   */
  retryRequestedEvent(_component: unknown): void {
    void _component;
    ScrumHandler.checked.error = false;
    ScrumHandler.checkboxes.error?.setInput("value", "false");
    ScrumHandler.sync();
    ScrumHandler.report("retryRequested");
  }

  /**
   * @description Resets the demo when the reset button is clicked.
   * @param {unknown} _component - Component that emitted the click.
   * @param {unknown} _event - Original click event.
   * @param {unknown} prop - Property that owns the click.
   * @return {Promise<void>} Resolves after the reset.
   */
  override async handleClick(
    _component: unknown,
    _event: unknown,
    prop: unknown
  ): Promise<void> {
    if (prop === "resetButton") ScrumHandler.reset();
  }
}

/** Moves one task to another sprint and column at the requested index. */
function moveWithin(
  tasks: IDemoTask[],
  taskId: string,
  sprintId: string,
  status: string,
  currentIndex: number
): IDemoTask[] {
  const index = tasks.findIndex((task) => task.id === taskId);
  if (index < 0) {
    return tasks;
  }
  const next = tasks.slice();
  const [task] = next.splice(index, 1);
  const moved = { ...task, status };
  return insertWithin(
    next,
    moved,
    (candidate) =>
      candidate.sprintId === sprintId && candidate.status === status,
    currentIndex
  );
}

/** Reorders one task within the group matched by `matches` at the requested index. */
function reorderWithin(
  tasks: IDemoTask[],
  taskId: string,
  matches: (task: IDemoTask) => boolean,
  currentIndex: number
): IDemoTask[] {
  const index = tasks.findIndex((task) => task.id === taskId);
  if (index < 0) {
    return tasks;
  }
  const next = tasks.slice();
  const [task] = next.splice(index, 1);
  return insertWithin(next, task, matches, currentIndex);
}

/** Inserts `task` before the group member at `currentIndex`, or after the group's last member. */
function insertWithin(
  tasks: IDemoTask[],
  task: IDemoTask,
  matches: (candidate: IDemoTask) => boolean,
  currentIndex: number
): IDemoTask[] {
  const group = tasks.filter(matches);
  const insertAt = Math.min(Math.max(currentIndex, 0), group.length);
  const anchor = group[insertAt];
  const targetIndex = anchor
    ? tasks.findIndex((candidate) => candidate.id === anchor.id)
    : lastMatchingIndex(tasks, matches) + 1;
  tasks.splice(targetIndex < 0 ? tasks.length : targetIndex, 0, task);
  return tasks;
}

function lastMatchingIndex(
  tasks: IDemoTask[],
  matches: (task: IDemoTask) => boolean
): number {
  for (let index = tasks.length - 1; index >= 0; index -= 1) {
    if (matches(tasks[index])) {
      return index;
    }
  }
  return -1;
}

