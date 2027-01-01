/**
 * @module scrum/components/scrum-sprint-board
 * @description Sprint-scoped Kanban view component.
 * @summary Exposes {@link DecafScrumSprintBoard}, a React 19 function component that composes the
 * published {@link DecafKanbanBoard} and scopes its task events to one sprint.
 */
import React, { useId, useMemo } from "react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import {
  DecafKanbanBoard,
  type KanbanCardRenderer,
  type KanbanFilter,
  type KanbanSelectionEvent,
  type TaskMoveEvent,
  type TaskMoveRejectedEvent,
  type TaskReorderEvent,
} from "../../../kanban/public-api.js";
import { scrumSprintIdOf } from "../../helpers.js";
import type {
  ScrumConfig,
  SprintBoardMoveEvent,
  SprintBoardMoveRejectedEvent,
  SprintBoardReorderEvent,
  SprintBoardSelectionEvent,
} from "../../interfaces.js";
import type { IScrumSprintBoardTheme } from "./theme.js";
import { scrumSprintBoardTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafScrumSprintBoard}.
 * @summary Keeps the for-angular input names, defaults and unions as controlled React props.
 * Angular outputs become `on<Name>` callbacks plus `node.emit('<referenceOutputName>', payload)`
 * and the projected card template becomes the `renderCard` render prop.
 * @template T - Host task type rendered by the board.
 * @interface DecafScrumSprintBoardProps
 * @memberOf module:for-react.scrum
 */
export interface DecafScrumSprintBoardProps<T = unknown> {
  /** @description Host-owned task collection; never mutated; default `[]`. */
  items?: readonly T[];
  /** @description Required task accessors, sprint lookup and column definitions. */
  config: ScrumConfig<T>;
  /** @description Identifier of the sprint displayed by the board. */
  sprintId: string;
  /** @description Host-controlled selected task id; default `null`. */
  selectedId?: string | null;
  /** @description Read-only mode; keeps selection and suppresses edit and move; default `false`. */
  readonly?: boolean;
  /** @description Suppresses all card interaction; default `false`. */
  disabled?: boolean;
  /** @description Replaces the columns with the translated loading status; default `false`. */
  loading?: boolean;
  /** @description Error text; a truthy value replaces the board with an alert and retry; default `null`. */
  error?: string | null;
  /** @description Optional host visibility predicate forwarded verbatim; default `null`. */
  filter?: KanbanFilter<T> | null;
  /** @description Accessible name; blank uses `component.scrum.sprint_board.label`; default `""`. */
  label?: string;
  /** @description Empty message; blank uses `component.scrum.sprint_board.empty`; default `""`. */
  emptyMessage?: string;
  /** @description Loading text; blank uses `component.scrum.sprint_board.loading`; default `""`. */
  loadingMessage?: string;
  /** @description Error text override; blank uses `component.scrum.sprint_board.error`; default `""`. */
  errorMessage?: string;
  /** @description Retry label; blank uses `component.scrum.sprint_board.retry`; default `""`. */
  retryLabel?: string;
  /** @description Controls whether pointer drag handles render; default `true`. */
  showDragHandles?: boolean;
  /** @description Optional id prefix for board ids; defaults to `uid`. */
  instanceId?: string;
  /** @description Additional classes appended to the merged root classes; default `""`. */
  className?: string;
  /** @description Stable per-instance id fallback; defaults to a sanitized React `useId` value. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook; default `""`. */
  locale?: string;
  /** @description Refresh state accepted for API parity; default `false`. */
  refreshing?: boolean;
  /** @description Whether the board follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Consumer theme override merged one level deep over {@link scrumSprintBoardTheme}. */
  theme?: ThemeOverride<IScrumSprintBoardTheme>;
  /** @description Optional engine node handle receiving the sprint-board output events. */
  node?: IRgxNode;
  /** @description Card body render prop; omitted renders the themed `config.title(task)` span. */
  renderCard?: KanbanCardRenderer<T>;
  /** @description Called with the accepted move plus `sprintId`; emits `taskMovedEvent`. */
  onTaskMoved?: (event: SprintBoardMoveEvent<T>) => void;
  /** @description Called with the accepted reorder plus `sprintId`; emits `taskReorderedEvent`. */
  onTaskReordered?: (event: SprintBoardReorderEvent<T>) => void;
  /** @description Called with the selection plus `sprintId`; emits `taskSelectedEvent`. */
  onTaskSelected?: (event: SprintBoardSelectionEvent<T>) => void;
  /** @description Called with the edit request plus `sprintId`; emits `taskEditRequestedEvent`. */
  onTaskEditRequested?: (event: SprintBoardSelectionEvent<T>) => void;
  /** @description Called when keyboard selection is cleared; emits `selectionClearedEvent`. */
  onSelectionCleared?: () => void;
  /** @description Called with the rejected move plus `sprintId`; emits `taskMoveRejectedEvent`. */
  onTaskMoveRejected?: (event: SprintBoardMoveRejectedEvent<T>) => void;
  /** @description Called when the host activates retry; emits `retryRequestedEvent`. */
  onRetryRequested?: () => void;
}

/**
 * @description Sprint-scoped Kanban view.
 * @summary Filters `items` through `scrumSprintIdOf` to `sprintId`, renders the composed
 * `DecafKanbanBoard` with the same `config`, the forwarded state props and the translated
 * `component.scrum.sprint_board.*` defaults, and re-emits every task callback with `sprintId`
 * added to the Kanban payload plus the matching `node.emit` output. Selection-clear and retry
 * callbacks pass through unchanged. The root exposes `data-sprint-id` and the merged root theme.
 * @template T - Host task type rendered by the board.
 * @param {DecafScrumSprintBoardProps<T>} props - Board data, state, theme and event props.
 * @returns {React.ReactElement} The rendered sprint-board wrapper.
 * @function DecafScrumSprintBoard
 * @memberOf module:for-react.scrum
 * @example
 * ```tsx
 * <DecafScrumSprintBoard items={tasks} config={config} sprintId="sprint-1" />
 * ```
 */
export function DecafScrumSprintBoard<T = unknown>(
  props: DecafScrumSprintBoardProps<T>
): React.ReactElement {
  const {
    items = [],
    config,
    sprintId,
    selectedId = null,
    readonly = false,
    disabled = false,
    loading = false,
    error = null,
    filter = null,
    label = "",
    emptyMessage = "",
    loadingMessage = "",
    errorMessage = "",
    retryLabel = "",
    showDragHandles = true,
    instanceId = "",
    className = "",
    uid,
    locale = "",
    enableDarkMode = true,
    theme,
    node,
    renderCard,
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
    name: "DecafScrumSprintBoard",
    locale,
    enableDarkMode,
  });
  const resolvedTheme = mergeTheme<IScrumSprintBoardTheme>(
    scrumSprintBoardTheme,
    theme
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const idPrefix = instanceId || uid || generatedUid;
  const scopedItems = useMemo(
    () =>
      items.filter((item) => scrumSprintIdOf(config, item) === sprintId),
    [items, config, sprintId]
  );
  const rootClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ");

  const handleMoved = (event: TaskMoveEvent<T>): void => {
    const payload: SprintBoardMoveEvent<T> = { ...event, sprintId };
    onTaskMoved?.(payload);
    node?.emit("taskMovedEvent", payload);
  };
  const handleReordered = (event: TaskReorderEvent<T>): void => {
    const payload: SprintBoardReorderEvent<T> = { ...event, sprintId };
    onTaskReordered?.(payload);
    node?.emit("taskReorderedEvent", payload);
  };
  const handleSelected = (event: KanbanSelectionEvent<T>): void => {
    const payload: SprintBoardSelectionEvent<T> = { ...event, sprintId };
    onTaskSelected?.(payload);
    node?.emit("taskSelectedEvent", payload);
  };
  const handleEditRequested = (event: KanbanSelectionEvent<T>): void => {
    const payload: SprintBoardSelectionEvent<T> = { ...event, sprintId };
    onTaskEditRequested?.(payload);
    node?.emit("taskEditRequestedEvent", payload);
  };
  const handleRejected = (event: TaskMoveRejectedEvent<T>): void => {
    const payload: SprintBoardMoveRejectedEvent<T> = { ...event, sprintId };
    onTaskMoveRejected?.(payload);
    node?.emit("taskMoveRejectedEvent", payload);
  };
  const handleSelectionCleared = (): void => {
    onSelectionCleared?.();
    node?.emit("selectionClearedEvent");
  };
  const handleRetryRequested = (): void => {
    onRetryRequested?.();
    node?.emit("retryRequestedEvent");
  };

  const resolvedRenderCard: KanbanCardRenderer<T> = (context) =>
    renderCard ? (
      renderCard(context)
    ) : (
      <span className={resolvedTheme.title}>{config.title(context.task)}</span>
    );

  return (
    <div className={rootClass} data-sprint-id={sprintId}>
      <DecafKanbanBoard<T>
        items={scopedItems}
        config={config}
        selectedId={selectedId}
        readOnly={readonly}
        disabled={disabled}
        loading={loading}
        error={error}
        filter={filter}
        label={translate(label || "component.scrum.sprint_board.label")}
        emptyMessage={translate(
          emptyMessage || "component.scrum.sprint_board.empty"
        )}
        loadingMessage={translate(
          loadingMessage || "component.scrum.sprint_board.loading"
        )}
        errorMessage={translate(
          errorMessage || "component.scrum.sprint_board.error"
        )}
        retryLabel={translate(
          retryLabel || "component.scrum.sprint_board.retry"
        )}
        showDragHandles={showDragHandles}
        instanceId={idPrefix}
        renderCard={resolvedRenderCard}
        onTaskMoved={handleMoved}
        onTaskReordered={handleReordered}
        onTaskSelected={handleSelected}
        onTaskEditRequested={handleEditRequested}
        onSelectionCleared={handleSelectionCleared}
        onTaskMoveRejected={handleRejected}
        onRetryRequested={handleRetryRequested}
      />
    </div>
  );
}
