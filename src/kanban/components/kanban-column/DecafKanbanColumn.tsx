/**
 * @module kanban/components/kanban-column
 * @description Accessible Kanban column component.
 * @summary Exposes {@link DecafKanbanColumn}, which renders one configured column: its heading and
 * count badge, the semantic card list (a dnd-kit drop target while composed inside a board) and
 * the empty state. The board owns move validation; the column only reports events.
 */
import React from "react";
import {
  useDndContext,
  useDndMonitor,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { DecafBadge } from "../../../lib/components/badge/DecafBadge.js";
import { DecafCard } from "../../../lib/components/card/DecafCard.js";
import { DecafEmptyState } from "../../../lib/components/empty-state/DecafEmptyState.js";
import type {
  KanbanCardKeyboardEvent,
  KanbanCardRenderer,
  KanbanColumnConfig,
  KanbanColumnDropEvent,
  KanbanColumnHeaderRenderer,
  KanbanColumnHeaderTemplateContext,
  KanbanConfig,
  KanbanEmptyRenderer,
  KanbanEmptyTemplateContext,
  KanbanSelectionEvent,
} from "../../interfaces.js";
import { DecafKanbanCard } from "../kanban-card/DecafKanbanCard.js";
import type { KanbanCardActionEvent } from "../kanban-card/DecafKanbanCard.js";
import { KanbanCardDragContext } from "../kanban-card/kanban-card-drag-context.js";
import {
  kanbanCardDndId,
  kanbanColumnDroppableId,
  kanbanColumnIdFromDroppableId,
} from "../kanban-board/kanban-board.utils.js";
import { useKanbanDndActive } from "../kanban-board/kanban-dnd-context.js";
import type { IKanbanColumnTheme } from "./theme.js";
import { kanbanColumnTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafKanbanColumn}.
 * @summary Keeps the for-angular column inputs and defaults as controlled React props; Angular
 * outputs become `on<Name>` callbacks plus `node.emit('<referenceOutputName>', payload)` and the
 * projected templates become the `renderCard`, `renderColumnHeader` and `renderEmpty` render props.
 * @typeParam T - Host task type rendered by the column.
 * @interface DecafKanbanColumnProps
 * @memberOf module:for-react.kanban
 */
export interface DecafKanbanColumnProps<T> {
  /** @description Column metadata and optional WIP limit. */
  column: KanbanColumnConfig;
  /** @description Task accessors and column definitions. */
  config: KanbanConfig<T>;
  /** @description Visible tasks of this column in display order. */
  items: readonly T[];
  /** @description Board instance id prefix used for heading and drop-list ids. */
  instanceId: string;
  /** @description Host-controlled selected task id; default `null`. */
  selectedId?: string | null;
  /** @description Task id currently grabbed for a keyboard move; default `null`. */
  grabbedId?: string | null;
  /** @description Read-only mode; disables moving and hides edit and drag controls; default `false`. */
  readOnly?: boolean;
  /** @description Disabled mode; suppresses every card interaction; default `false`. */
  disabled?: boolean;
  /** @description Controls whether pointer drag handles render; default `true`. */
  showDragHandles?: boolean;
  /** @description Selects the card move controls: previous/next when `true`, up/down when `false`; default `true`. */
  columnMoves?: boolean;
  /** @description Empty-state copy override; blank falls back to `component.kanban.empty`; default `""`. */
  emptyMessage?: string;
  /** @description Id of the board keyboard-help element forwarded to each card; default `null`. */
  helpId?: string | null;
  /** @description Additional classes appended to the merged `DecafCard` column classes; default `""`. */
  className?: string;
  /** @description Accepted for API parity with the for-angular component; the column renders no id. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook; default `""`. */
  locale?: string;
  /** @description Refresh state accepted for API parity; default `false`. */
  refreshing?: boolean;
  /** @description Whether the column follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Consumer theme override merged one level deep over {@link kanbanColumnTheme}. */
  theme?: ThemeOverride<IKanbanColumnTheme>;
  /** @description Optional engine node handle receiving the column output events. */
  node?: IRgxNode;
  /** @description Card body render prop forwarded to each card. */
  renderCard?: KanbanCardRenderer<T>;
  /** @description Column heading render prop. */
  renderColumnHeader?: KanbanColumnHeaderRenderer;
  /** @description Empty-column render prop. */
  renderEmpty?: KanbanEmptyRenderer;
  /** @description Forwarded card selection callback; emits `cardSelectedEvent` on `node`. */
  onCardSelected?: (event: KanbanSelectionEvent<T>) => void;
  /** @description Forwarded card edit callback; emits `cardEditRequestedEvent` on `node`. */
  onCardEditRequested?: (event: KanbanSelectionEvent<T>) => void;
  /** @description Forwarded card keyboard callback; emits `cardKeydownEvent` on `node`. */
  onCardKeydown?: (event: KanbanCardKeyboardEvent<T>) => void;
  /** @description Called when a card is dropped on this column; emits `cardDroppedEvent` on `node`. */
  onCardDropped?: (event: KanbanColumnDropEvent<T>) => void;
  /** @description Forwarded card move-button callback; emits `cardActionEvent` on `node`. */
  onCardAction?: (event: KanbanCardActionEvent<T>) => void;
}

/**
 * @description Props shared by the plain and dnd-kit dropzone branches.
 * @memberOf module:for-react.kanban
 */
interface DropzoneSharedProps {
  dropListId: string;
  className: string;
  headingId: string;
  children: React.ReactNode;
}

/**
 * @description Plain list dropzone used when the column renders outside a board's dnd-kit context.
 * @param {DropzoneSharedProps} props - List id, classes, heading id and list items.
 * @returns {React.ReactElement} The semantic list element.
 * @function PlainDropzone
 * @memberOf module:for-react.kanban
 */
function PlainDropzone({
  dropListId,
  className,
  headingId,
  children,
}: DropzoneSharedProps): React.ReactElement {
  return (
    <ul
      id={dropListId}
      className={className}
      role="list"
      aria-labelledby={headingId}
    >
      {children}
    </ul>
  );
}

/**
 * @description dnd-kit droppable list dropzone adding the reference CDK marker classes.
 * @summary Marks the source list with `cdk-drop-list-dragging` and a hovered foreign list with
 * `cdk-drop-list-receiving` so the byte-equal reference theme variants apply.
 * @param {DropzoneSharedProps & { columnId: string; dragDisabled: boolean }} props - List identity and state.
 * @returns {React.ReactElement} The droppable semantic list element.
 * @function DroppableDropzone
 * @memberOf module:for-react.kanban
 */
function DroppableDropzone({
  dropListId,
  columnId,
  dragDisabled,
  className,
  headingId,
  children,
}: DropzoneSharedProps & {
  columnId: string;
  dragDisabled: boolean;
}): React.ReactElement {
  const { setNodeRef, isOver } = useDroppable({
    id: dropListId,
    data: { type: "column", columnId },
    disabled: dragDisabled,
  });
  const { active } = useDndContext();
  const activeData = active?.data.current as
    | { type?: string; columnId?: string }
    | undefined;
  const activeColumn =
    active && activeData?.type === "card" ? activeData.columnId : undefined;
  const dragging = !!active && activeColumn === columnId;
  const receiving = !!active && isOver && activeColumn !== columnId;
  const mergedClass = [
    className,
    dragging ? "cdk-drop-list-dragging" : "",
    receiving ? "cdk-drop-list-receiving" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <ul
      ref={setNodeRef}
      id={dropListId}
      className={mergedClass}
      role="list"
      aria-labelledby={headingId}
    >
      {children}
    </ul>
  );
}

/**
 * @description Sortable list item that wires the dnd-kit handle wiring to its card.
 * @param {object} props - Sortable id, drag data and the rendered card.
 * @returns {React.ReactElement} The `role="listitem"` wrapper.
 * @typeParam T - Host task type.
 * @function SortableItem
 * @memberOf module:for-react.kanban
 */
function SortableItem<T>({
  dndId,
  task,
  columnId,
  index,
  dragDisabled,
  children,
}: {
  dndId: string;
  task: T;
  columnId: string;
  index: number;
  dragDisabled: boolean;
  children: React.ReactNode;
}): React.ReactElement {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition } =
    useSortable({
      id: dndId,
      data: { type: "card", task, columnId, index },
      disabled: dragDisabled,
    });
  const style: React.CSSProperties = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0) scaleX(${transform.scaleX}) scaleY(${transform.scaleY})`
      : undefined,
    transition,
  };
  return (
    <li ref={setNodeRef} role="listitem" style={style}>
      <KanbanCardDragContext.Provider
        value={{ attributes, listeners, setActivatorNodeRef }}
      >
        {children}
      </KanbanCardDragContext.Provider>
    </li>
  );
}

/**
 * @description Resolves dnd-kit drag-end events for this column and emits the drop event.
 * @summary Exactly one column emits per drop: the column that owns the hovered target when the
 * target is a configured column, otherwise the source column for an unmapped or unknown target so
 * the board can reject with `unknown-column`. Drag-end events without an `over` target are ignored
 * here because the board's `onDragEnd` owns the `cancelled` rejection for that gesture. It renders
 * nothing.
 * @param {object} props - Column identity, items and the drop callback.
 * @returns {null} Always `null`.
 * @typeParam T - Host task type.
 * @function ColumnDropMonitor
 * @memberOf module:for-react.kanban
 */
function ColumnDropMonitor<T>({
  instanceId,
  column,
  config,
  items,
  onDrop,
}: {
  instanceId: string;
  column: KanbanColumnConfig;
  config: KanbanConfig<T>;
  items: readonly T[];
  onDrop: (event: KanbanColumnDropEvent<T>) => void;
}): null {
  const handleDragEnd = (event: DragEndEvent): void => {
    const activeData = event.active?.data?.current as
      | { type?: string; task?: T; columnId?: string; index?: number }
      | undefined;
    if (!activeData || activeData.type !== "card" || activeData.task === undefined) {
      return;
    }
    if (!event.over) {
      return;
    }
    const sourceColumnId = activeData.columnId ?? "";
    const over = event.over;
    const overId = over ? String(over.id) : "";
    const overData = over?.data?.current as
      | { type?: string; columnId?: string; task?: T }
      | undefined;
    let targetColumnId: string | null = null;
    if (overData && (overData.type === "column" || overData.type === "card")) {
      targetColumnId = overData.columnId ?? null;
    } else if (overId) {
      targetColumnId = kanbanColumnIdFromDroppableId(instanceId, overId);
    }
    const ownsDropList = overId === kanbanColumnDroppableId(instanceId, column.id);
    const ownsCard = items.some(
      (item) => kanbanCardDndId(instanceId, config.id(item)) === overId
    );
    const overIsMine =
      (targetColumnId !== null && targetColumnId === column.id) ||
      (overId !== "" && (ownsDropList || ownsCard));
    if (overIsMine) {
      let currentIndex = items.length;
      if (overData?.type === "card" && overData.task !== undefined) {
        const overTaskId = config.id(overData.task as T);
        const found = items.findIndex((item) => config.id(item) === overTaskId);
        currentIndex = found >= 0 ? found : items.length;
      } else if (!overData) {
        const found = items.findIndex(
          (item) => kanbanCardDndId(instanceId, config.id(item)) === overId
        );
        if (found >= 0) currentIndex = found;
      }
      onDrop({
        previousDropListId: kanbanColumnDroppableId(instanceId, sourceColumnId),
        dropListId: kanbanColumnDroppableId(instanceId, column.id),
        previousIndex: activeData.index ?? 0,
        currentIndex,
        task: activeData.task,
      });
      return;
    }
    if (sourceColumnId === column.id) {
      const configured =
        targetColumnId !== null &&
        config.columns.some((entry) => entry.id === targetColumnId);
      if (!configured) {
        onDrop({
          previousDropListId: kanbanColumnDroppableId(instanceId, sourceColumnId),
          dropListId: overId,
          previousIndex: activeData.index ?? 0,
          currentIndex: -1,
          task: activeData.task,
        });
      }
    }
  };
  useDndMonitor({ onDragEnd: handleDragEnd });
  return null;
}

/**
 * @description Controlled Kanban column.
 * @summary Renders a `div role="group"` carrying `data-column-id`, `data-column-title` and
 * `aria-labelledby` around a `DecafCard` with the merged column theme, over-limit and read-only
 * state classes, the heading with `renderColumnHeader`, the `DecafBadge` count with its
 * `component.kanban.column_count`/`column_count_limited` `sr-only` name, a `<ul role="list">`
 * dropzone holding one `<li role="listitem">` per card and the empty state with `renderEmpty` or
 * `DecafEmptyState`. While composed inside a board it registers as a dnd-kit droppable and emits
 * `cardDroppedEvent` for drops targeting the column.
 * @typeParam T - Host task type rendered by the column.
 * @param {DecafKanbanColumnProps<T>} props - Column data, state, theme and event props.
 * @returns {React.ReactElement} The rendered column group.
 * @function DecafKanbanColumn
 * @memberOf module:for-react.kanban
 * @example
 * ```tsx
 * <DecafKanbanColumn column={column} config={config} items={tasks} instanceId="board" />
 * ```
 */
export function DecafKanbanColumn<T>(
  props: DecafKanbanColumnProps<T>
): React.ReactElement {
  const {
    column,
    config,
    items,
    instanceId,
    selectedId = null,
    grabbedId = null,
    readOnly = false,
    disabled = false,
    showDragHandles = true,
    columnMoves = true,
    emptyMessage = "",
    helpId = null,
    className = "",
    locale = "",
    enableDarkMode = true,
    theme,
    node,
    renderCard,
    renderColumnHeader,
    renderEmpty,
    onCardSelected,
    onCardEditRequested,
    onCardKeydown,
    onCardDropped,
    onCardAction,
  } = props;
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({
    node,
    name: "DecafKanbanColumn",
    locale,
    enableDarkMode,
  });
  const resolvedTheme = mergeTheme<IKanbanColumnTheme>(
    kanbanColumnTheme,
    theme
  );
  const dndActive = useKanbanDndActive();

  const headingId = `${instanceId}-${column.id}-heading`;
  const dropListId = kanbanColumnDroppableId(instanceId, column.id);
  const overLimit =
    column.wipLimit !== undefined &&
    items.length > (column.wipLimit ?? Infinity);
  const dragDisabled = disabled || readOnly;

  const headerContext: KanbanColumnHeaderTemplateContext = {
    $implicit: column,
    column,
    count: items.length,
    wipLimit: column.wipLimit,
    readOnly: dragDisabled,
  };
  const emptyContext: KanbanEmptyTemplateContext = {
    $implicit: column,
    column,
    count: 0,
    board: false,
  };
  const countName = translate(
    column.wipLimit === undefined
      ? "component.kanban.column_count"
      : "component.kanban.column_count_limited",
    {
      columnTitle: column.title,
      count: items.length,
      limit: column.wipLimit,
    }
  );

  const emitSelected = (event: KanbanSelectionEvent<T>): void => {
    onCardSelected?.(event);
    node?.emit("cardSelectedEvent", event);
  };
  const emitEditRequested = (event: KanbanSelectionEvent<T>): void => {
    onCardEditRequested?.(event);
    node?.emit("cardEditRequestedEvent", event);
  };
  const emitKeydown = (event: KanbanCardKeyboardEvent<T>): void => {
    onCardKeydown?.(event);
    node?.emit("cardKeydownEvent", event);
  };
  const emitAction = (event: KanbanCardActionEvent<T>): void => {
    onCardAction?.(event);
    node?.emit("cardActionEvent", event);
  };
  const emitDropped = (event: KanbanColumnDropEvent<T>): void => {
    onCardDropped?.(event);
    node?.emit("cardDroppedEvent", event);
  };

  const cardClass = [
    resolvedTheme.root,
    className,
    overLimit ? resolvedTheme.overLimit : "",
    readOnly ? resolvedTheme.readOnly : "",
  ]
    .filter(Boolean)
    .join(" ");
  const dropzoneClass = [
    resolvedTheme.dropzone,
    items.length ? "" : resolvedTheme.dropzoneEmpty,
  ]
    .filter(Boolean)
    .join(" ");

  const cardNodes = items.map((task, index) => {
    const taskId = config.id(task);
    const card = (
      <DecafKanbanCard<T>
        task={task}
        config={config}
        column={column}
        index={index}
        count={items.length}
        selected={selectedId === taskId}
        grabbed={grabbedId === taskId}
        readOnly={readOnly}
        disabled={disabled}
        showHandle={showDragHandles}
        columnMoves={columnMoves}
        renderCard={renderCard}
        helpId={helpId}
        enableDarkMode={enableDarkMode}
        onCardSelected={emitSelected}
        onCardEditRequested={emitEditRequested}
        onCardKeydown={emitKeydown}
        onCardAction={emitAction}
      />
    );
    if (!dndActive) {
      return (
        <li key={taskId} role="listitem">
          {card}
        </li>
      );
    }
    return (
      <SortableItem<T>
        key={taskId}
        dndId={kanbanCardDndId(instanceId, taskId)}
        task={task}
        columnId={column.id}
        index={index}
        dragDisabled={dragDisabled}
      >
        {card}
      </SortableItem>
    );
  });

  const listContent = dndActive ? (
    <SortableContext
      items={items.map((task) => kanbanCardDndId(instanceId, config.id(task)))}
      strategy={verticalListSortingStrategy}
    >
      {cardNodes}
    </SortableContext>
  ) : (
    cardNodes
  );

  const zoneProps: DropzoneSharedProps = {
    dropListId,
    className: dropzoneClass,
    headingId,
    children: listContent,
  };

  return (
    <div
      role="group"
      data-column-id={column.id}
      data-column-title={column.title}
      aria-labelledby={headingId}
      className={isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : undefined}
    >
      <DecafCard
        size="blank"
        borders
        divider={false}
        className={cardClass}
      >
        <header className={resolvedTheme.header}>
          <h2 id={headingId} className={resolvedTheme.title}>
            {renderColumnHeader
              ? renderColumnHeader(headerContext)
              : column.title}
          </h2>
          <DecafBadge
            size="small"
            color={overLimit ? "warning" : "light"}
            className={resolvedTheme.count}
          >
            <span aria-hidden="true">
              {`${items.length}${
                column.wipLimit !== undefined ? ` / ${column.wipLimit}` : ""
              }`}
            </span>
            <span className="sr-only">{countName}</span>
          </DecafBadge>
        </header>
        {dndActive ? (
          <DroppableDropzone
            {...zoneProps}
            columnId={column.id}
            dragDisabled={dragDisabled}
          />
        ) : (
          <PlainDropzone {...zoneProps} />
        )}
        {!items.length ? (
          <div className={resolvedTheme.empty}>
            {renderEmpty ? (
              renderEmpty(emptyContext)
            ) : (
              <DecafEmptyState
                title={emptyMessage || translate("component.kanban.empty")}
                translatable={false}
                showIcon={false}
              />
            )}
          </div>
        ) : null}
      </DecafCard>
      {dndActive ? (
        <ColumnDropMonitor<T>
          instanceId={instanceId}
          column={column}
          config={config}
          items={items}
          onDrop={emitDropped}
        />
      ) : null}
    </div>
  );
}
