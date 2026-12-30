import type { KanbanConfig } from "../../interfaces.js";

/**
 * In-flight keyboard move shown as a preview before the host commits it.
 *
 * @property {T} task - The grabbed task.
 * @property {string} taskId - Id of the grabbed task.
 * @property {string} fromColumn - Column the task is leaving.
 * @property {string} toColumn - Column the task is entering.
 * @property {number} fromVisibleIndex - Visible index the task started at.
 * @property {number} toVisibleIndex - Target visibled index within the destination column.
 * @typeParam T - Host task type.
 * @interface KanbanPreview
 * @memberOf module:for-react.kanban
 */
export interface KanbanPreview<T> {
  readonly task: T;
  readonly taskId: string;
  readonly fromColumn: string;
  readonly toColumn: string;
  readonly fromVisibleIndex: number;
  readonly toVisibleIndex: number;
}

/**
 * Result of translating a drop-list move into full-column indices.
 *
 * @property {number} previousIndex - Index within the full source column.
 * @property {number} currentIndex - Index within the full target column.
 * @interface ResolvedMove
 * @memberOf module:for-react.kanban
 */
export interface ResolvedMove {
  readonly previousIndex: number;
  readonly currentIndex: number;
}

/**
 * @description Clamps a number into the inclusive `[min, max]` range.
 * @param {number} value - Candidate value.
 * @param {number} min - Inclusive lower bound.
 * @param {number} max - Inclusive upper bound.
 * @returns {number} `value` clamped to the range.
 * @function clamp
 * @memberOf module:for-react.kanban
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * @description Groups tasks by their configured column id.
 * @summary Preserves the configured column order and, within a column, the input order of the
 * tasks. Tasks whose status matches no configured column are omitted.
 * @param {ReadonlyArray<T>} items - Host tasks to group.
 * @param {KanbanConfig<T>} config - Board configuration providing the status accessor and column order.
 * @returns {Map<string, readonly T[]>} Map of column id to the tasks currently in it (empty lists for empty columns).
 * @typeParam T - Host task type.
 * @function groupByStatus
 * @memberOf module:for-react.kanban
 */
export function groupByStatus<T>(
  items: readonly T[],
  config: KanbanConfig<T>
): Map<string, readonly T[]> {
  const grouped = new Map<string, T[]>();
  for (const column of config.columns) {
    grouped.set(column.id, []);
  }
  for (const item of items) {
    const bucket = grouped.get(config.status(item));
    if (bucket) {
      bucket.push(item);
    }
  }
  return grouped;
}

/**
 * @description Applies the optional visibility filter to each column's tasks.
 * @param {ReadonlyMap<string, readonly T[]>} grouped - Tasks grouped by column id.
 * @param {function(T): boolean | null} filter - Predicate a task must satisfy to stay visible, or `null` for no filtering.
 * @returns {Map<string, readonly T[]>} A new map with only the visible tasks per column.
 * @typeParam T - Host task type.
 * @function applyFilter
 * @memberOf module:for-react.kanban
 */
export function applyFilter<T>(
  grouped: ReadonlyMap<string, readonly T[]>,
  filter: ((item: T) => boolean) | null
): Map<string, readonly T[]> {
  const filtered = new Map<string, readonly T[]>();
  for (const [columnId, items] of grouped) {
    filtered.set(columnId, filter ? items.filter(filter) : items.slice());
  }
  return filtered;
}

/**
 * @description Applies an in-flight keyboard move preview to the grouped view.
 * @summary The moving card appears in its destination column while grabbed; the input maps are
 * never mutated.
 * @param {ReadonlyMap<string, readonly T[]>} lists - Tasks grouped by column id.
 * @param {KanbanPreview<T> | null} preview - The active preview, or `null` when nothing is grabbed.
 * @param {function(T): string} idOf - Accessor extracting a task's id.
 * @returns {Map<string, readonly T[]>} A new map reflecting the previewed position.
 * @typeParam T - Host task type.
 * @function applyPreview
 * @memberOf module:for-react.kanban
 */
export function applyPreview<T>(
  lists: ReadonlyMap<string, readonly T[]>,
  preview: KanbanPreview<T> | null,
  idOf: (item: T) => string
): Map<string, readonly T[]> {
  const result = new Map<string, readonly T[]>();
  for (const [columnId, items] of lists) {
    result.set(columnId, items);
  }
  if (!preview) {
    return result;
  }
  const source = lists.get(preview.fromColumn) ?? [];
  const sourceIndex = source.findIndex((item) => idOf(item) === preview.taskId);
  if (sourceIndex < 0) {
    return result;
  }
  const task = source[sourceIndex];
  const sourceWithoutTask = source.filter(
    (_item, index) => index !== sourceIndex
  );
  if (preview.fromColumn === preview.toColumn) {
    const target = sourceWithoutTask.slice();
    target.splice(clamp(preview.toVisibleIndex, 0, target.length), 0, task);
    result.set(preview.fromColumn, target);
    return result;
  }
  result.set(preview.fromColumn, sourceWithoutTask);
  const target = (lists.get(preview.toColumn) ?? []).slice();
  target.splice(clamp(preview.toVisibleIndex, 0, target.length), 0, task);
  result.set(preview.toColumn, target);
  return result;
}

/**
 * @description Translates visible (possibly filtered) drop indices into indices over the full,
 * unfiltered column contents so the host can commit moves on real data.
 * @param {T} task - The moved task.
 * @param {string} fromColumn - Source column id.
 * @param {string} toColumn - Target column id.
 * @param {number} previousVisibleIndex - Visible index in the source column.
 * @param {number} currentVisibleIndex - Visible index in the target column.
 * @param {ReadonlyArray<T>} fullSource - Full unfiltered task list of the source column.
 * @param {ReadonlyArray<T>} fullTarget - Full unfiltered task list of the target column.
 * @param {ReadonlyArray<T>} visibleSource - Filtered (visible) task list of the source column.
 * @param {ReadonlyArray<T>} visibleTarget - Filtered (visible) task list of the target column.
 * @param {function(T): string} idOf - Accessor extracting a task's id.
 * @returns {ResolvedMove | null} The resolved full-column indices, or `null` when the move cannot be resolved.
 * @typeParam T - Host task type.
 * @function resolveMoveIndices
 * @memberOf module:for-react.kanban
 */
export function resolveMoveIndices<T>(
  task: T,
  fromColumn: string,
  toColumn: string,
  previousVisibleIndex: number,
  currentVisibleIndex: number,
  fullSource: readonly T[],
  fullTarget: readonly T[],
  visibleSource: readonly T[],
  visibleTarget: readonly T[],
  idOf: (item: T) => string
): ResolvedMove | null {
  const taskId = idOf(task);
  const previousIndex = fullSource.findIndex((item) => idOf(item) === taskId);
  if (previousIndex < 0) {
    return null;
  }
  if (
    previousVisibleIndex < 0 ||
    previousVisibleIndex >= visibleSource.length ||
    idOf(visibleSource[previousVisibleIndex]) !== taskId
  ) {
    return null;
  }
  if (fromColumn === toColumn) {
    if (currentVisibleIndex === previousVisibleIndex || currentVisibleIndex < 0) {
      return { previousIndex, currentIndex: previousIndex };
    }
    const reordered = visibleSource.slice();
    const moved = reordered.splice(previousVisibleIndex, 1)[0];
    const safeCurrent = clamp(currentVisibleIndex, 0, reordered.length);
    reordered.splice(safeCurrent, 0, moved);
    const next = reordered[safeCurrent + 1];
    const previous = reordered[safeCurrent - 1];
    const remaining = fullSource.filter((item) => idOf(item) !== taskId);
    let insertAt = remaining.length;
    if (next) {
      const index = remaining.findIndex((item) => idOf(item) === idOf(next));
      if (index >= 0) {
        insertAt = index;
      }
    } else if (previous) {
      const index = remaining.findIndex((item) => idOf(item) === idOf(previous));
      if (index >= 0) {
        insertAt = index + 1;
      }
    }
    const target = remaining.slice();
    target.splice(insertAt, 0, task);
    return {
      previousIndex,
      currentIndex: target.findIndex((item) => idOf(item) === taskId),
    };
  }
  const safeCurrent = clamp(currentVisibleIndex, 0, visibleTarget.length);
  const remaining = fullTarget.filter((item) => idOf(item) !== taskId);
  const insertBefore = visibleTarget[safeCurrent];
  const insertAfter = visibleTarget[safeCurrent - 1];
  let insertAt = remaining.length;
  if (insertBefore) {
    const index = remaining.findIndex((item) => idOf(item) === idOf(insertBefore));
    if (index >= 0) {
      insertAt = index;
    }
  } else if (insertAfter) {
    const index = remaining.findIndex((item) => idOf(item) === idOf(insertAfter));
    if (index >= 0) {
      insertAt = index + 1;
    }
  }
  const target = remaining.slice();
  target.splice(insertAt, 0, task);
  return {
    previousIndex,
    currentIndex: target.findIndex((item) => idOf(item) === taskId),
  };
}

/**
 * @description Builds the drop-list id for a column: `${instanceId}-${columnId}-drop`.
 * @summary The instance prefix keeps several boards on one page independent and the suffix lets
 * the board map a drop-list id back to its column.
 * @param {string} instanceId - Board instance id prefix.
 * @param {string} columnId - Column id.
 * @returns {string} Drop-list id for the column.
 * @function kanbanColumnDroppableId
 * @memberOf module:for-react.kanban
 */
export function kanbanColumnDroppableId(
  instanceId: string,
  columnId: string
): string {
  return `${instanceId}-${columnId}-drop`;
}

/**
 * @description Recovers a column id from a drop-list id.
 * @summary Inverse of {@link kanbanColumnDroppableId} for the given board instance; returns `null`
 * when the id carries a different prefix or suffix or an empty column id.
 * @param {string} instanceId - Board instance id prefix to match.
 * @param {string} droppableId - Candidate drop-list id.
 * @returns {string | null} The column id, or `null` when the id is not a column drop-list of this instance.
 * @function kanbanColumnIdFromDroppableId
 * @memberOf module:for-react.kanban
 */
export function kanbanColumnIdFromDroppableId(
  instanceId: string,
  droppableId: string
): string | null {
  if (typeof droppableId !== "string") {
    return null;
  }
  const prefix = `${instanceId}-`;
  const suffix = "-drop";
  if (!droppableId.startsWith(prefix) || !droppableId.endsWith(suffix)) {
    return null;
  }
  const columnId = droppableId.slice(prefix.length, droppableId.length - suffix.length);
  return columnId.length ? columnId : null;
}

/**
 * @description Builds the sortable id for a card: `${instanceId}-${taskId}-card`.
 * @param {string} instanceId - Board instance id prefix.
 * @param {string} taskId - Task id.
 * @returns {string} Sortable id for the card.
 * @function kanbanCardDndId
 * @memberOf module:for-react.kanban
 */
export function kanbanCardDndId(instanceId: string, taskId: string): string {
  return `${instanceId}-${taskId}-card`;
}
