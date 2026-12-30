/**
 * @module kanban/components/kanban-board
 * @description Controlled Kanban board component.
 * @summary Exposes {@link DecafKanbanBoard}, a React 19 function component that renders the
 * configured columns and host-owned tasks without mutating host data. Pointer drag (dnd-kit),
 * the keyboard state machine and the per-card move buttons all converge on `handleCardDrop`.
 */
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragCancelEvent,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { DecafButton } from "../../../lib/components/button/DecafButton.js";
import { DecafCard } from "../../../lib/components/card/DecafCard.js";
import { DecafEmptyState } from "../../../lib/components/empty-state/DecafEmptyState.js";
import { DecafSpinner } from "../../../lib/components/spinner/DecafSpinner.js";
import type {
  KanbanCardKeyboardEvent,
  KanbanCardRenderer,
  KanbanCardTemplateContext,
  KanbanColumnConfig,
  KanbanColumnDropEvent,
  KanbanColumnHeaderRenderer,
  KanbanConfig,
  KanbanEmptyRenderer,
  KanbanEmptyTemplateContext,
  KanbanSelectionEvent,
  TaskMoveEvent,
  TaskMoveRejectedEvent,
  TaskReorderEvent,
} from "../../interfaces.js";
import type {
  KanbanFilter,
  KanbanMoveRejectionReason,
} from "../../types.js";
import { DecafKanbanColumn } from "../kanban-column/DecafKanbanColumn.js";
import type { KanbanCardActionEvent } from "../kanban-card/DecafKanbanCard.js";
import { kanbanCardTheme } from "../kanban-card/theme.js";
import { kanbanBoardTheme, type IKanbanBoardTheme } from "./theme.js";
import {
  applyFilter,
  applyPreview,
  clamp,
  groupByStatus,
  kanbanColumnDroppableId,
  kanbanColumnIdFromDroppableId,
  resolveMoveIndices,
  type KanbanPreview,
} from "./kanban-board.utils.js";
import { KanbanDndActiveContext } from "./kanban-dnd-context.js";

/**
 * @description Drag payload recorded on each sortable card.
 * @memberOf module:for-react.kanban
 */
interface CardDragData<T> {
  readonly type: "card";
  readonly task: T;
  readonly columnId: string;
  readonly index: number;
}

/**
 * @description Card state rendered by the drag overlay while a pointer drag is active.
 * @memberOf module:for-react.kanban
 */
interface ActiveDrag<T> {
  readonly task: T;
  readonly columnId: string;
  readonly index: number;
}

/**
 * @description Public props accepted by {@link DecafKanbanBoard}.
 * @summary Keeps the for-angular board input names and defaults as controlled React props;
 * Angular outputs become `on<Name>` callbacks plus `node.emit('<referenceOutputName>', payload)`
 * and the projected templates become the `renderCard`, `renderColumnHeader` and `renderEmpty`
 * render props.
 * @typeParam T - Host task type rendered by the board.
 * @interface DecafKanbanBoardProps
 * @memberOf module:for-react.kanban
 */
export interface DecafKanbanBoardProps<T> {
  /** @description Host-owned task collection; never mutated; default `[]`. */
  items?: readonly T[];
  /** @description Required id/title/status accessors and ordered column definitions. */
  config: KanbanConfig<T>;
  /** @description Host-controlled selected task id; default `null`. */
  selectedId?: string | null;
  /** @description Read-only mode; keeps selection, suppresses editing and moving; default `false`. */
  readOnly?: boolean;
  /** @description Suppresses all card interaction; default `false`. */
  disabled?: boolean;
  /** @description Replaces the columns with the translated loading status; default `false`. */
  loading?: boolean;
  /** @description Error text; a truthy value replaces the board with an alert and retry action; default `null`. */
  error?: string | null;
  /** @description Optional host visibility predicate; hidden tasks stay in the full lists; default `null`. */
  filter?: KanbanFilter<T> | null;
  /** @description Accessible name of the board region; blank uses `component.kanban.label`; default `""`. */
  label?: string;
  /** @description Empty board and column message; blank uses `component.kanban.empty`; default `""`. */
  emptyMessage?: string;
  /** @description Loading status text; blank uses `component.kanban.loading`; default `""`. */
  loadingMessage?: string;
  /** @description Error text override; blank uses `component.kanban.error`; default `""`. */
  errorMessage?: string;
  /** @description Retry button label; blank uses `component.kanban.retry`; default `""`. */
  retryLabel?: string;
  /** @description Keyboard instructions; blank uses `component.kanban.keyboard_help`; default `""`. */
  keyboardHelp?: string;
  /** @description Controls whether pointer drag handles render; default `true`. */
  showDragHandles?: boolean;
  /** @description Optional prefix for board, column and help ids; default `""`. */
  instanceId?: string;
  /** @description Additional classes appended to the merged board root classes; default `""`. */
  className?: string;
  /** @description Stable per-instance id fallback; defaults to a sanitized React `useId` value. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook; default `""`. */
  locale?: string;
  /** @description Refresh state accepted for API parity; default `false`. */
  refreshing?: boolean;
  /** @description Whether the board follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Consumer theme override merged one level deep over {@link kanbanBoardTheme}. */
  theme?: ThemeOverride<IKanbanBoardTheme>;
  /** @description Optional engine node handle receiving the board output events. */
  node?: IRgxNode;
  /** @description Card body render prop forwarded to every column. */
  renderCard?: KanbanCardRenderer<T>;
  /** @description Column heading render prop forwarded to every column. */
  renderColumnHeader?: KanbanColumnHeaderRenderer;
  /** @description Empty-state render prop for columns and the empty board. */
  renderEmpty?: KanbanEmptyRenderer;
  /** @description Called when a task is accepted into another column; emits `taskMovedEvent`. */
  onTaskMoved?: (event: TaskMoveEvent<T>) => void;
  /** @description Called when a task is accepted at a new position in its column; emits `taskReorderedEvent`. */
  onTaskReordered?: (event: TaskReorderEvent<T>) => void;
  /** @description Called when a task is selected; emits `taskSelectedEvent`. */
  onTaskSelected?: (event: KanbanSelectionEvent<T>) => void;
  /** @description Called when the host should open its task editor; emits `taskEditRequestedEvent`. */
  onTaskEditRequested?: (event: KanbanSelectionEvent<T>) => void;
  /** @description Called when keyboard selection is cleared; emits `selectionClearedEvent`. */
  onSelectionCleared?: () => void;
  /** @description Called when a requested move is refused; emits `taskMoveRejectedEvent`. */
  onTaskMoveRejected?: (event: TaskMoveRejectedEvent<T>) => void;
  /** @description Called when the host activates retry; emits `retryRequestedEvent`. */
  onRetryRequested?: () => void;
}

/**
 * @description Controlled Kanban board.
 * @summary Groups host tasks by `config.status`, applies the optional filter and the keyboard
 * preview, then renders the translated board region with `DecafKanbanColumn` children, one polite
 * `sr-only` live region and the loading, error and empty states. Pointer drag is wired through
 * dnd-kit (`DndContext`, `DragOverlay`, `PointerSensor` distance 4, `closestCorners`) without the
 * dnd-kit `KeyboardSensor`; the keyboard state machine handles `Space`, arrow keys, `Enter`,
 * `Escape`, `E` and `F2`. Every accepted or rejected move goes through `handleCardDrop`, emitting
 * full-list indices or a rejection reason and announcing through the `component.kanban.*` catalog.
 * @typeParam T - Host task type rendered by the board.
 * @param {DecafKanbanBoardProps<T>} props - Board data, state, theme and event props.
 * @returns {React.ReactElement} The rendered board section.
 * @function DecafKanbanBoard
 * @memberOf module:for-react.kanban
 * @example
 * ```tsx
 * <DecafKanbanBoard items={tasks} config={config} onTaskMoved={applyMove} />
 * ```
 */
export function DecafKanbanBoard<T = unknown>(
  props: DecafKanbanBoardProps<T>
): React.ReactElement {
  const {
    items = [],
    config,
    selectedId = null,
    readOnly = false,
    disabled = false,
    loading = false,
    error = null,
    filter = null,
    label = "",
    emptyMessage = "",
    loadingMessage = "",
    errorMessage = "",
    retryLabel = "",
    keyboardHelp = "",
    showDragHandles = true,
    instanceId = "",
    className = "",
    uid,
    locale = "",
    enableDarkMode = true,
    theme,
    node,
    renderCard,
    renderColumnHeader,
    renderEmpty,
    onTaskMoved,
    onTaskReordered,
    onTaskSelected,
    onTaskEditRequested,
    onSelectionCleared,
    onTaskMoveRejected,
    onRetryRequested,
  } = props;
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({
    node,
    name: "DecafKanbanBoard",
    locale,
    enableDarkMode,
  });
  const resolvedTheme = mergeTheme<IKanbanBoardTheme>(
    kanbanBoardTheme,
    theme
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedInstanceId = instanceId || uid || generatedUid;
  const helpId = `${resolvedInstanceId}-keyboard-help`;

  const rootRef = useRef<HTMLElement | null>(null);
  const [keyboardSelectedId, setKeyboardSelectedId] = useState<string | null>(
    null
  );
  const [preview, setPreview] = useState<KanbanPreview<T> | null>(null);
  const [grabbedId, setGrabbedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [activeDrag, setActiveDrag] = useState<ActiveDrag<T> | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    id: string;
    token: number;
  } | null>(null);
  const focusToken = useRef(0);

  const columns = config.columns;
  const isReadOnly = readOnly;
  const isBusy = loading || !!error;
  const dragDisabled = disabled || readOnly || isBusy;

  const grouped = useMemo(
    () => groupByStatus(items, config),
    [items, config]
  );
  const filtered = useMemo(
    () => applyFilter(grouped, filter ?? null),
    [grouped, filter]
  );
  const visible = useMemo(
    () => applyPreview(filtered, preview, (item) => config.id(item)),
    [filtered, preview, config]
  );
  const hasVisibleItems = useMemo(() => {
    for (const list of visible.values()) {
      if (list.length) return true;
    }
    return false;
  }, [visible]);
  const columnViews = useMemo(
    () =>
      columns.map((column) => ({
        column,
        items: visible.get(column.id) ?? [],
      })),
    [columns, visible]
  );

  const columnOf = (columnId: string): KanbanColumnConfig | undefined =>
    columns.find((column) => column.id === columnId);
  const taskId = (item: T): string => config.id(item);
  const titleOf = (item: T): string => config.title(item);

  const focusTaskAfterRender = (id: string): void => {
    focusToken.current += 1;
    setFocusRequest({ id, token: focusToken.current });
  };

  useEffect(() => {
    if (!focusRequest) return;
    const root = rootRef.current;
    if (!root) return;
    const cards = root.querySelectorAll<HTMLElement>("[data-kanban-task-id]");
    for (const card of Array.from(cards)) {
      if (card.dataset.kanbanTaskId === focusRequest.id) {
        card.focus();
        return;
      }
    }
  }, [focusRequest, items]);

  const translateAnnouncement = (
    key: string,
    params: Record<string, string | number>
  ): void => {
    const translated = translate(key, params);
    setAnnouncement(typeof translated === "string" ? translated : key);
  };

  const announce = (
    key: string,
    task: T,
    columnId: string,
    position: number,
    limit?: number
  ): void => {
    const column = columnOf(columnId);
    translateAnnouncement(key, {
      taskTitle: titleOf(task),
      columnTitle: column?.title ?? columnId,
      position,
      count: (grouped.get(columnId) ?? []).length,
      limit: limit ?? column?.wipLimit ?? "",
    });
  };

  const reject = (
    task: T,
    fromColumn: string,
    toColumn: string,
    previousIndex: number,
    currentIndex: number,
    reason: KanbanMoveRejectionReason,
    wipLimit?: number
  ): void => {
    const event: TaskMoveRejectedEvent<T> = {
      task,
      fromColumn,
      toColumn,
      previousIndex,
      currentIndex,
      reason,
    };
    const payload = wipLimit === undefined ? event : { ...event, wipLimit };
    onTaskMoveRejected?.(payload);
    node?.emit("taskMoveRejectedEvent", payload);
    translateAnnouncement(`component.kanban.announcement_${reason.replace("-", "_")}`, {
      taskTitle: titleOf(task),
      columnTitle: columnOf(toColumn)?.title ?? toColumn,
      position: currentIndex + 1,
      count: (grouped.get(toColumn) ?? []).length,
      limit: wipLimit ?? columnOf(toColumn)?.wipLimit ?? "",
    });
  };

  const emitSelected = (event: KanbanSelectionEvent<T>): void => {
    onTaskSelected?.(event);
    node?.emit("taskSelectedEvent", event);
  };

  const emitEditRequested = (event: KanbanSelectionEvent<T>): void => {
    onTaskEditRequested?.(event);
    node?.emit("taskEditRequestedEvent", event);
  };

  const handleCardSelected = (event: KanbanSelectionEvent<T>): void => {
    if (disabled) return;
    setKeyboardSelectedId(null);
    emitSelected(event);
  };

  const handleCardEditRequested = (event: KanbanSelectionEvent<T>): void => {
    if (disabled || isReadOnly) return;
    emitEditRequested(event);
  };

  const commitMove = (
    task: T,
    fromColumn: string,
    toColumn: string,
    resolved: { readonly previousIndex: number; readonly currentIndex: number }
  ): void => {
    if (fromColumn === toColumn) {
      const payload: TaskReorderEvent<T> = {
        task,
        column: fromColumn,
        ...resolved,
      };
      onTaskReordered?.(payload);
      node?.emit("taskReorderedEvent", payload);
    } else {
      const payload: TaskMoveEvent<T> = {
        task,
        fromColumn,
        toColumn,
        ...resolved,
      };
      onTaskMoved?.(payload);
      node?.emit("taskMovedEvent", payload);
    }
    announce(
      "component.kanban.announcement_moved",
      task,
      toColumn,
      resolved.currentIndex + 1
    );
    focusTaskAfterRender(taskId(task));
  };

  const handleCardDrop = (event: KanbanColumnDropEvent<T>): void => {
    const fromColumn = kanbanColumnIdFromDroppableId(
      resolvedInstanceId,
      event.previousDropListId
    );
    const toColumn = kanbanColumnIdFromDroppableId(
      resolvedInstanceId,
      event.dropListId
    );
    if (!fromColumn || !toColumn) {
      reject(
        event.task,
        fromColumn ?? "",
        toColumn ?? "",
        event.previousIndex,
        event.currentIndex,
        "unknown-column"
      );
      return;
    }
    if (dragDisabled) {
      reject(
        event.task,
        fromColumn,
        toColumn,
        event.previousIndex,
        event.currentIndex,
        disabled ? "disabled" : "readonly"
      );
      return;
    }
    setPreview(null);
    setGrabbedId(null);
    const fullSource = grouped.get(fromColumn);
    const fullTarget = grouped.get(toColumn);
    if (!fullSource || !fullTarget) {
      reject(
        event.task,
        fromColumn,
        toColumn,
        event.previousIndex,
        event.currentIndex,
        "unknown-column"
      );
      return;
    }
    const limit = columnOf(toColumn)?.wipLimit;
    if (
      fromColumn !== toColumn &&
      limit !== undefined &&
      fullTarget.length >= limit
    ) {
      reject(
        event.task,
        fromColumn,
        toColumn,
        event.previousIndex,
        event.currentIndex,
        "wip-limit",
        limit
      );
      return;
    }
    const resolved = resolveMoveIndices(
      event.task,
      fromColumn,
      toColumn,
      event.previousIndex,
      event.currentIndex,
      fullSource,
      fullTarget,
      filtered.get(fromColumn) ?? [],
      filtered.get(toColumn) ?? [],
      (item) => config.id(item)
    );
    if (!resolved) {
      reject(
        event.task,
        fromColumn,
        toColumn,
        event.previousIndex,
        event.currentIndex,
        "invalid-index"
      );
      return;
    }
    if (
      fromColumn === toColumn &&
      resolved.previousIndex === resolved.currentIndex
    ) {
      reject(
        event.task,
        fromColumn,
        toColumn,
        resolved.previousIndex,
        resolved.currentIndex,
        "unchanged"
      );
      return;
    }
    commitMove(event.task, fromColumn, toColumn, resolved);
  };

  const handleCardAction = (
    task: T,
    column: string,
    index: number,
    action: KanbanCardActionEvent<T>["action"]
  ): void => {
    const current = filtered.get(column) ?? [];
    const columnIndex = columns.findIndex((entry) => entry.id === column);
    const destination =
      action === "previous" || action === "next"
        ? columns[
            clamp(
              columnIndex + (action === "previous" ? -1 : 1),
              0,
              columns.length - 1
            )
          ]
        : columnOf(column);
    if (!destination) return;
    const targetItems = filtered.get(destination.id) ?? [];
    const sameColumnIndex =
      action === "up"
        ? Math.max(0, index - 1)
        : action === "down"
          ? Math.min(current.length, index + 1)
          : clamp(index, 0, targetItems.length);
    handleCardDrop({
      previousDropListId: kanbanColumnDroppableId(resolvedInstanceId, column),
      dropListId: kanbanColumnDroppableId(
        resolvedInstanceId,
        destination.id
      ),
      previousIndex: index,
      currentIndex: sameColumnIndex,
      task,
    });
  };

  const beginGrab = (task: T, columnId: string, index: number): void => {
    if (dragDisabled) {
      reject(
        task,
        columnId,
        columnId,
        -1,
        index,
        disabled ? "disabled" : "readonly"
      );
      return;
    }
    const full = grouped.get(columnId) ?? [];
    const fullIndex = full.findIndex(
      (item) => config.id(item) === config.id(task)
    );
    if (fullIndex < 0) {
      reject(task, columnId, columnId, -1, index, "invalid-index");
      return;
    }
    if (preview && preview.taskId !== config.id(task)) {
      setPreview(null);
      setGrabbedId(null);
    }
    setPreview({
      task,
      taskId: config.id(task),
      fromColumn: columnId,
      toColumn: columnId,
      fromVisibleIndex: index,
      toVisibleIndex: index,
    });
    setGrabbedId(config.id(task));
    announce(
      "component.kanban.announcement_pickup",
      task,
      columnId,
      index + 1
    );
    focusTaskAfterRender(config.id(task));
  };

  const cancelPreview = (
    reason: KanbanMoveRejectionReason,
    wipLimit?: number
  ): void => {
    if (!preview) return;
    const previousIndex = (grouped.get(preview.fromColumn) ?? []).findIndex(
      (item) => config.id(item) === preview.taskId
    );
    reject(
      preview.task,
      preview.fromColumn,
      preview.toColumn,
      previousIndex,
      preview.fromColumn === preview.toColumn ? previousIndex : -1,
      reason,
      wipLimit
    );
    setPreview(null);
    setGrabbedId(null);
    focusTaskAfterRender(preview.taskId);
  };

  const movePreview = (key: string): void => {
    if (!preview) return;
    const targetColumnIndex = columns.findIndex(
      (column) => column.id === preview.toColumn
    );
    if (targetColumnIndex < 0) {
      cancelPreview("unknown-column");
      return;
    }
    const lists = filtered;
    const currentList = lists.get(preview.toColumn) ?? [];
    if (key === "ArrowUp" || key === "ArrowDown") {
      const delta = key === "ArrowUp" ? -1 : 1;
      const max =
        preview.fromColumn === preview.toColumn
          ? Math.max(currentList.length - 1, 0)
          : currentList.length;
      const next = clamp(preview.toVisibleIndex + delta, 0, max);
      if (next === preview.toVisibleIndex) return;
      setPreview({ ...preview, toVisibleIndex: next });
      translateAnnouncement("component.kanban.announcement_position", {
        taskTitle: titleOf(preview.task),
        columnTitle: columnOf(preview.toColumn)?.title ?? preview.toColumn,
        position: next + 1,
        count: (grouped.get(preview.toColumn) ?? []).length,
        limit: columnOf(preview.toColumn)?.wipLimit ?? "",
      });
      focusTaskAfterRender(preview.taskId);
      return;
    }
    const nextColumnIndex = clamp(
      targetColumnIndex + (key === "ArrowLeft" ? -1 : 1),
      0,
      columns.length - 1
    );
    if (nextColumnIndex === targetColumnIndex) return;
    const nextColumn = columns[nextColumnIndex];
    const limit = nextColumn.wipLimit;
    const targetCount = (grouped.get(nextColumn.id) ?? []).length;
    if (
      nextColumn.id !== preview.fromColumn &&
      limit !== undefined &&
      targetCount >= limit
    ) {
      reject(
        preview.task,
        preview.fromColumn,
        nextColumn.id,
        -1,
        clamp(preview.toVisibleIndex, 0, targetCount),
        "wip-limit",
        limit
      );
      return;
    }
    const nextIndex = clamp(
      preview.toVisibleIndex,
      0,
      (lists.get(nextColumn.id) ?? []).length
    );
    setPreview({
      ...preview,
      toColumn: nextColumn.id,
      toVisibleIndex: nextIndex,
    });
    translateAnnouncement("component.kanban.announcement_position", {
      taskTitle: titleOf(preview.task),
      columnTitle: nextColumn.title,
      position: nextIndex + 1,
      count: (grouped.get(nextColumn.id) ?? []).length,
      limit: limit ?? "",
    });
    focusTaskAfterRender(preview.taskId);
  };

  const commitPreview = (): void => {
    if (!preview) return;
    const fullSource = grouped.get(preview.fromColumn);
    const fullTarget = grouped.get(preview.toColumn);
    if (!fullSource || !fullTarget) {
      cancelPreview("unknown-column");
      return;
    }
    const limit = columnOf(preview.toColumn)?.wipLimit;
    if (
      preview.fromColumn !== preview.toColumn &&
      limit !== undefined &&
      fullTarget.length >= limit
    ) {
      cancelPreview("wip-limit", limit);
      return;
    }
    const resolved = resolveMoveIndices(
      preview.task,
      preview.fromColumn,
      preview.toColumn,
      preview.fromVisibleIndex,
      preview.toVisibleIndex,
      fullSource,
      fullTarget,
      filtered.get(preview.fromColumn) ?? [],
      filtered.get(preview.toColumn) ?? [],
      (item) => config.id(item)
    );
    if (!resolved) {
      cancelPreview("invalid-index");
      return;
    }
    if (
      preview.fromColumn === preview.toColumn &&
      resolved.previousIndex === resolved.currentIndex
    ) {
      cancelPreview("unchanged");
      return;
    }
    setPreview(null);
    setGrabbedId(null);
    commitMove(preview.task, preview.fromColumn, preview.toColumn, resolved);
  };

  const focusTaskNow = (id: string): void => {
    const root = rootRef.current;
    if (!root) return;
    const cards = root.querySelectorAll<HTMLElement>("[data-kanban-task-id]");
    for (const card of Array.from(cards)) {
      if (card.dataset.kanbanTaskId === id) {
        card.focus();
        return;
      }
    }
  };

  const focusAdjacent = (
    columnId: string,
    index: number,
    key: string
  ): void => {
    const lists = visible;
    if (key === "ArrowUp" || key === "ArrowDown") {
      const list = lists.get(columnId) ?? [];
      if (!list.length) return;
      const next = clamp(
        index + (key === "ArrowUp" ? -1 : 1),
        0,
        list.length - 1
      );
      if (next !== index) focusTaskNow(config.id(list[next]));
      return;
    }
    const columnIndex = columns.findIndex((column) => column.id === columnId);
    if (columnIndex < 0) return;
    const nextColumnIndex = clamp(
      columnIndex + (key === "ArrowLeft" ? -1 : 1),
      0,
      columns.length - 1
    );
    if (nextColumnIndex === columnIndex) return;
    const nextColumn = columns[nextColumnIndex];
    const list = lists.get(nextColumn.id) ?? [];
    if (!list.length) {
      translateAnnouncement("component.kanban.announcement_empty_column", {
        taskTitle: "",
        columnTitle: nextColumn.title,
        position: 0,
        count: 0,
        limit: nextColumn.wipLimit ?? "",
      });
      return;
    }
    focusTaskNow(config.id(list[clamp(index, 0, list.length - 1)]));
  };

  const handleCardKeydown = (payload: KanbanCardKeyboardEvent<T>): void => {
    const { event, task, column, index } = payload;
    const isSpace =
      event.code === "Space" || event.key === " " || event.key === "Spacebar";
    if (disabled) {
      if (isSpace) {
        event.preventDefault();
        reject(task, column, column, -1, index, "disabled");
      }
      return;
    }
    const isEnter = event.key === "Enter";
    const isEscape = event.key === "Escape";
    const isArrow = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
      event.key
    );
    const grabbed = grabbedId === config.id(task);
    if (isSpace) {
      event.preventDefault();
      if (grabbed) cancelPreview("cancelled");
      else beginGrab(task, column, index);
      return;
    }
    if (grabbed) {
      if (isEscape) {
        event.preventDefault();
        cancelPreview("cancelled");
      } else if (isEnter) {
        event.preventDefault();
        commitPreview();
      } else if (isArrow) {
        event.preventDefault();
        movePreview(event.key);
      }
      return;
    }
    if (isEnter) {
      event.preventDefault();
      const id = config.id(task);
      if (keyboardSelectedId === id) {
        setKeyboardSelectedId(null);
        handleCardEditRequested({ task, column });
      } else {
        setKeyboardSelectedId(id);
        emitSelected({ task, column });
      }
      return;
    }
    if (isEscape) {
      event.preventDefault();
      setKeyboardSelectedId(null);
      onSelectionCleared?.();
      node?.emit("selectionClearedEvent");
      return;
    }
    if (event.key === "e" || event.key === "E" || event.key === "F2") {
      event.preventDefault();
      handleCardEditRequested({ task, column });
      return;
    }
    if (isArrow) {
      event.preventDefault();
      focusAdjacent(column, index, event.key);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );

  const onDragStart = (event: DragStartEvent): void => {
    const data = event.active.data.current as CardDragData<T> | undefined;
    if (!data || data.type !== "card") return;
    setActiveDrag({ task: data.task, columnId: data.columnId, index: data.index });
  };

  const onDragEnd = (event: DragEndEvent): void => {
    const data = event.active.data.current as CardDragData<T> | undefined;
    setActiveDrag(null);
    if (!data || data.type !== "card" || event.over) return;
    const visibleSource = filtered.get(data.columnId) ?? [];
    const previousIndex = visibleSource.findIndex(
      (item) => config.id(item) === config.id(data.task)
    );
    reject(
      data.task,
      data.columnId,
      data.columnId,
      previousIndex,
      -1,
      "cancelled"
    );
  };

  const onDragCancel = (event: DragCancelEvent): void => {
    const data = event.active.data.current as CardDragData<T> | undefined;
    setActiveDrag(null);
    if (!data || data.type !== "card") return;
    const visibleSource = filtered.get(data.columnId) ?? [];
    const previousIndex = visibleSource.findIndex(
      (item) => config.id(item) === config.id(data.task)
    );
    reject(
      data.task,
      data.columnId,
      data.columnId,
      previousIndex,
      previousIndex,
      "cancelled"
    );
  };

  const boardEmptyContext: KanbanEmptyTemplateContext = {
    $implicit: null,
    column: null,
    count: 0,
    board: true,
  };
  const overlayContext: KanbanCardTemplateContext<T> | null = activeDrag
    ? {
        $implicit: activeDrag.task,
        task: activeDrag.task,
        column: columnOf(activeDrag.columnId) ?? {
          id: activeDrag.columnId,
          title: activeDrag.columnId,
        },
        index: activeDrag.index,
        selected: selectedId === config.id(activeDrag.task),
        readOnly: dragDisabled,
      }
    : null;

  const resolvedLabel = label || translate("component.kanban.label");
  const loadingText =
    loadingMessage || translate("component.kanban.loading");
  const errorText =
    error || errorMessage || translate("component.kanban.error");
  const rootClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      ref={rootRef}
      className={rootClass}
      aria-label={resolvedLabel}
      aria-busy={loading ? "true" : undefined}
    >
      {loading ? (
        <DecafCard borders size="blank" color="light">
          <div className={resolvedTheme.loading} aria-busy="true">
            <DecafSpinner
              className={resolvedTheme.spinner}
              label={loadingText}
            />
            <span aria-hidden="true">{loadingText}</span>
          </div>
        </DecafCard>
      ) : error ? (
        <DecafCard borders size="blank" color="light">
          <div className={resolvedTheme.error} role="alert">
            <div>
              <div>{errorText}</div>
              <div className="pt-2">
                <DecafButton
                  size="small"
                  className={resolvedTheme.retry}
                  label={retryLabel || translate("component.kanban.retry")}
                  onClick={() => {
                    onRetryRequested?.();
                    node?.emit("retryRequestedEvent");
                  }}
                />
              </div>
            </div>
          </div>
        </DecafCard>
      ) : (
        <>
          <p id={helpId} className={resolvedTheme.help}>
            {keyboardHelp || translate("component.kanban.keyboard_help")}
          </p>
          {!hasVisibleItems && columnViews.length === 0 ? (
            <div
              className={resolvedTheme.emptyBoard}
              tabIndex={0}
              role="group"
              aria-label={resolvedLabel}
            >
              {renderEmpty ? (
                renderEmpty(boardEmptyContext)
              ) : (
                <DecafEmptyState
                  title={
                    emptyMessage || translate("component.kanban.empty")
                  }
                  translatable={false}
                  showIcon={false}
                />
              )}
            </div>
          ) : null}
          <KanbanDndActiveContext.Provider value={true}>
            <DndContext
              id={`${resolvedInstanceId}-dnd`}
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onDragCancel={onDragCancel}
            >
              <div
                className={[
                  resolvedTheme.board,
                  columnViews.length ? "" : "dcf-hidden",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {columnViews.map((view) => (
                  <DecafKanbanColumn<T>
                    key={view.column.id}
                    column={view.column}
                    config={config}
                    items={view.items}
                    instanceId={resolvedInstanceId}
                    selectedId={selectedId}
                    grabbedId={grabbedId}
                    readOnly={readOnly}
                    disabled={disabled}
                    showDragHandles={showDragHandles}
                    columnMoves={columns.length > 1}
                    emptyMessage={emptyMessage}
                    helpId={helpId}
                    renderCard={renderCard}
                    renderColumnHeader={renderColumnHeader}
                    renderEmpty={renderEmpty}
                    enableDarkMode={enableDarkMode}
                    onCardSelected={handleCardSelected}
                    onCardEditRequested={handleCardEditRequested}
                    onCardKeydown={handleCardKeydown}
                    onCardDropped={handleCardDrop}
                    onCardAction={(event: KanbanCardActionEvent<T>) =>
                      handleCardAction(
                        event.task,
                        event.column,
                        event.index,
                        event.action
                      )
                    }
                  />
                ))}
              </div>
              <DragOverlay>
                {activeDrag && overlayContext ? (
                  <div className={kanbanCardTheme.dragPreview}>
                    <div className={kanbanCardTheme.body}>
                      {renderCard ? (
                        renderCard(overlayContext)
                      ) : (
                        <span className={kanbanCardTheme.title}>
                          {config.title(activeDrag.task)}
                        </span>
                      )}
                    </div>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </KanbanDndActiveContext.Provider>
        </>
      )}
      {!loading && !error ? (
        <div
          className={resolvedTheme.live}
          aria-live="polite"
          aria-atomic="true"
        >
          {announcement}
        </div>
      ) : null}
    </section>
  );
}
