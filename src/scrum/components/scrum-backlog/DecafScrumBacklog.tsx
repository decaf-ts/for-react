/**
 * @module scrum/components/scrum-backlog
 * @description The backlog view component composed from the Kanban board.
 * @summary Exposes {@link DecafScrumBacklog}, a React 19 function component that renders
 * unassigned tasks in one column and emits controlled reorder and sprint-assignment requests.
 */
import React, { useId, useMemo } from "react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import type { IRgxChangeEventDetail } from "../../../lib/engine/form-field-config.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { DecafSelect } from "../../../lib/components/form-elements/select/DecafSelect.js";
import {
  DecafKanbanBoard,
  type KanbanCardRenderer,
  type KanbanConfig,
  type KanbanFilter,
  type KanbanSelectionEvent,
  type TaskMoveRejectedEvent,
  type TaskReorderEvent,
} from "../../../kanban/public-api.js";
import { SCRUM_BACKLOG_COLUMN_ID } from "../../constants.js";
import { scrumSprintIdOf } from "../../helpers.js";
import type {
  BacklogReorderEvent,
  BacklogReorderRejectedEvent,
  ScrumConfig,
  ScrumSprint,
  SprintAssignmentRejectedEvent,
  SprintAssignmentRequestedEvent,
} from "../../interfaces.js";
import type { ScrumAssignmentRejectionReason } from "../../types.js";
import type { IScrumBacklogTheme } from "./theme.js";
import { scrumBacklogTheme } from "./theme.js";

/**
 * @description State evaluated by the assignment rejection ladder.
 * @summary Carries the view flags and the host sprint list in the order the ladder checks them.
 * @property {boolean} disabled - View is disabled.
 * @property {boolean} readonly - View is read-only.
 * @property {boolean} loading - View is loading.
 * @property {string | null} error - View error text or `null`.
 * @property {ReadonlyArray<ScrumSprint>} sprints - Host sprint allowlist.
 * @interface ScrumAssignmentState
 * @memberOf module:for-react.scrum
 */
export interface ScrumAssignmentState {
  readonly disabled: boolean;
  readonly readonly: boolean;
  readonly loading: boolean;
  readonly error: string | null;
  readonly sprints: readonly ScrumSprint[];
}

/**
 * @description Computes why a requested backlog assignment is refused.
 * @summary Applies the reference ladder in order: `disabled`, `readonly`, `loading`, `error`,
 * `unchanged` (empty or equal to the current sprint) and `unknown-sprint` (id absent from the
 * host `sprints`). Returns `null` when the request is allowed.
 * @param {ScrumAssignmentState} state - View flags and host sprint allowlist.
 * @param {string} requested - Requested sprint id (empty for the placeholder).
 * @param {string | null} previousSprintId - The task's current normalized sprint id.
 * @returns {ScrumAssignmentRejectionReason | null} Rejection reason, or `null` when allowed.
 * @function scrumAssignmentRejectionReason
 * @memberOf module:for-react.scrum
 */
export function scrumAssignmentRejectionReason(
  state: ScrumAssignmentState,
  requested: string,
  previousSprintId: string | null
): ScrumAssignmentRejectionReason | null {
  if (state.disabled) return "disabled";
  if (state.readonly) return "readonly";
  if (state.loading) return "loading";
  if (state.error) return "error";
  if (!requested || requested === previousSprintId) return "unchanged";
  if (!state.sprints.some((sprint) => sprint.id === requested)) {
    return "unknown-sprint";
  }
  return null;
}

/**
 * @description Public props accepted by {@link DecafScrumBacklog}.
 * @summary Keeps the for-angular input names, defaults and unions as controlled React props.
 * Angular outputs become `on<Name>` callbacks plus `node.emit('<referenceOutputName>', payload)`
 * and the projected card template becomes the `renderCard` render prop.
 * @template T - Host task type rendered by the backlog.
 * @interface DecafScrumBacklogProps
 * @memberOf module:for-react.scrum
 */
export interface DecafScrumBacklogProps<T = unknown> {
  /** @description Host-owned task collection; never mutated; default `[]`. */
  items?: readonly T[];
  /** @description Required task accessors, sprint lookup and column definitions. */
  config: ScrumConfig<T>;
  /** @description Sprints available to the assignment controls; default `[]`. */
  sprints?: readonly ScrumSprint[];
  /** @description Host-controlled selected task id; default `null`. */
  selectedId?: string | null;
  /** @description Read-only mode; keeps selection and suppresses edit, reorder and assignment; default `false`. */
  readonly?: boolean;
  /** @description Suppresses all card and assignment interaction; default `false`. */
  disabled?: boolean;
  /** @description Replaces the columns with the translated loading status; default `false`. */
  loading?: boolean;
  /** @description Error text; a truthy value replaces the board with an alert and retry; default `null`. */
  error?: string | null;
  /** @description Optional host visibility predicate forwarded verbatim; default `null`. */
  filter?: KanbanFilter<T> | null;
  /** @description Accessible name; blank uses `component.scrum.backlog.label`; default `""`. */
  label?: string;
  /** @description Heading of the backlog column; blank uses `component.scrum.backlog.column_title`; default `""`. */
  columnTitle?: string;
  /** @description Empty message; blank uses `component.scrum.backlog.empty`; default `""`. */
  emptyMessage?: string;
  /** @description Loading text; blank uses `component.scrum.backlog.loading`; default `""`. */
  loadingMessage?: string;
  /** @description Error text override; blank uses `component.scrum.backlog.error`; default `""`. */
  errorMessage?: string;
  /** @description Retry label; blank uses `component.scrum.backlog.retry`; default `""`. */
  retryLabel?: string;
  /** @description Assignment control label; blank uses `component.scrum.backlog.assignment_label`; default `""`. */
  assignmentLabel?: string;
  /** @description Assignment placeholder; blank uses `component.scrum.backlog.assignment_placeholder`; default `""`. */
  assignmentPlaceholder?: string;
  /** @description Controls whether pointer drag handles render; default `true`. */
  showDragHandles?: boolean;
  /** @description Optional id prefix for board and assignment ids; defaults to `uid`. */
  instanceId?: string;
  /** @description Additional classes appended to the merged root classes; default `""`. */
  className?: string;
  /** @description Stable per-instance id fallback; defaults to a sanitized React `useId` value. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook; default `""`. */
  locale?: string;
  /** @description Refresh state accepted for API parity; default `false`. */
  refreshing?: boolean;
  /** @description Whether the backlog follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Consumer theme override merged one level deep over {@link scrumBacklogTheme}. */
  theme?: ThemeOverride<IScrumBacklogTheme>;
  /** @description Optional engine node handle receiving the backlog output events. */
  node?: IRgxNode;
  /** @description Card body render prop; omitted renders the themed `config.title(task)` span. */
  renderCard?: KanbanCardRenderer<T>;
  /** @description Called with the accepted reorder; emits `backlogReorderedEvent`. */
  onBacklogReordered?: (event: BacklogReorderEvent<T>) => void;
  /** @description Called with the refused reorder; emits `backlogReorderRejectedEvent`. */
  onBacklogReorderRejected?: (event: BacklogReorderRejectedEvent<T>) => void;
  /** @description Called with the accepted assignment request; emits `sprintAssignmentRequestedEvent`. */
  onSprintAssignmentRequested?: (
    event: SprintAssignmentRequestedEvent<T>
  ) => void;
  /** @description Called with the refused assignment; emits `sprintAssignmentRejectedEvent`. */
  onSprintAssignmentRejected?: (
    event: SprintAssignmentRejectedEvent<T>
  ) => void;
  /** @description Called when a task is selected; emits `taskSelectedEvent`. */
  onTaskSelected?: (event: KanbanSelectionEvent<T>) => void;
  /** @description Called when editing is requested; emits `taskEditRequestedEvent`. */
  onTaskEditRequested?: (event: KanbanSelectionEvent<T>) => void;
  /** @description Called when keyboard selection is cleared; emits `selectionClearedEvent`. */
  onSelectionCleared?: () => void;
  /** @description Called when the host activates retry; emits `retryRequestedEvent`. */
  onRetryRequested?: () => void;
}

/**
 * @description Ordered backlog view composed from `DecafKanbanBoard`.
 * @summary Renders the tasks whose normalized sprint id is `null` in the synthetic
 * `SCRUM_BACKLOG_COLUMN_ID` column, wraps each card in the themed card shell with
 * `data-scrum-backlog-task-id` and a controlled `DecafSelect` showing the task's current sprint.
 * Assignment changes run the rejection ladder and emit either a request or a rejection; the
 * displayed value stays on the task's current sprint. Assignment-control pointer, mouse, touch
 * and keyboard events stop at the card boundary.
 * @template T - Host task type rendered by the backlog.
 * @param {DecafScrumBacklogProps<T>} props - backlog task data, state, theme and event props.
 * @returns {React.ReactElement} The rendered backlog wrapper.
 * @function DecafScrumBacklog
 * @memberOf module:for-react.scrum
 * @example
 * ```tsx
 * <DecafScrumBacklog items={tasks} config={config} sprints={sprints} />
 * ```
 */
export function DecafScrumBacklog<T = unknown>(
  props: DecafScrumBacklogProps<T>
): React.ReactElement {
  const {
    items = [],
    config,
    sprints = [],
    selectedId = null,
    readonly = false,
    disabled = false,
    loading = false,
    error = null,
    filter = null,
    label = "",
    columnTitle = "",
    emptyMessage = "",
    loadingMessage = "",
    errorMessage = "",
    retryLabel = "",
    assignmentLabel = "",
    assignmentPlaceholder = "",
    showDragHandles = true,
    instanceId = "",
    className = "",
    uid,
    locale = "",
    enableDarkMode = true,
    theme,
    node,
    renderCard,
    onBacklogReordered,
    onBacklogReorderRejected,
    onSprintAssignmentRequested,
    onSprintAssignmentRejected,
    onTaskSelected,
    onTaskEditRequested,
    onSelectionCleared,
    onRetryRequested,
  } = props;
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({
    node,
    name: "DecafScrumBacklog",
    locale,
    enableDarkMode,
  });
  const resolvedTheme = mergeTheme<IScrumBacklogTheme>(
    scrumBacklogTheme,
    theme
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const idPrefix = instanceId || uid || generatedUid;
  const resolvedLabel = translate(
    label || "component.scrum.backlog.label"
  );
  const resolvedColumnTitle = translate(
    columnTitle || "component.scrum.backlog.column_title"
  );
  const resolvedEmptyMessage = translate(
    emptyMessage || "component.scrum.backlog.empty"
  );
  const resolvedLoadingMessage = translate(
    loadingMessage || "component.scrum.backlog.loading"
  );
  const resolvedErrorMessage = translate(
    errorMessage || "component.scrum.backlog.error"
  );
  const resolvedRetryLabel = translate(
    retryLabel || "component.scrum.backlog.retry"
  );
  const resolvedAssignmentLabel = translate(
    assignmentLabel || "component.scrum.backlog.assignment_label"
  );
  const resolvedAssignmentPlaceholder = translate(
    assignmentPlaceholder ||
      "component.scrum.backlog.assignment_placeholder"
  );
  const canAssign =
    !disabled &&
    !readonly &&
    !loading &&
    !error &&
    sprints.length > 0;
  const rootClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ");
  const backlogItems = items.filter(
    (item) => scrumSprintIdOf(config, item) === null
  );
  const boardConfig = useMemo<KanbanConfig<T>>(
    () => ({
      id: (item: T) => config.id(item),
      title: (item: T) => config.title(item),
      status: () => SCRUM_BACKLOG_COLUMN_ID,
      columns: [
        { id: SCRUM_BACKLOG_COLUMN_ID, title: resolvedColumnTitle },
      ],
    }),
    [config, resolvedColumnTitle]
  );
  const assignmentOptions = sprints.map((sprint) => ({
    value: sprint.id,
    text: sprint.title,
  }));

  const handleReordered = (event: TaskReorderEvent<T>): void => {
    const payload: BacklogReorderEvent<T> = {
      task: event.task,
      previousIndex: event.previousIndex,
      currentIndex: event.currentIndex,
    };
    onBacklogReordered?.(payload);
    node?.emit("backlogReorderedEvent", payload);
  };
  const handleRejected = (event: TaskMoveRejectedEvent<T>): void => {
    const payload: BacklogReorderRejectedEvent<T> = {
      task: event.task,
      previousIndex: event.previousIndex,
      currentIndex: event.currentIndex,
      reason: event.reason,
    };
    onBacklogReorderRejected?.(payload);
    node?.emit("backlogReorderRejectedEvent", payload);
  };
  const handleSelected = (event: KanbanSelectionEvent<T>): void => {
    onTaskSelected?.(event);
    node?.emit("taskSelectedEvent", event);
  };
  const handleEditRequested = (event: KanbanSelectionEvent<T>): void => {
    onTaskEditRequested?.(event);
    node?.emit("taskEditRequestedEvent", event);
  };
  const handleSelectionCleared = (): void => {
    onSelectionCleared?.();
    node?.emit("selectionClearedEvent");
  };
  const handleRetryRequested = (): void => {
    onRetryRequested?.();
    node?.emit("retryRequestedEvent");
  };
  const handleAssignment = (task: T, detail: IRgxChangeEventDetail): void => {
    const requested =
      typeof detail.value === "string"
        ? detail.value
        : String(detail.value ?? "");
    const previousSprintId = scrumSprintIdOf(config, task);
    const reason = scrumAssignmentRejectionReason(
      { disabled, readonly, loading, error, sprints },
      requested,
      previousSprintId
    );
    if (reason) {
      const event: SprintAssignmentRejectedEvent<T> = {
        task,
        sprintId: requested,
        previousSprintId,
        reason,
      };
      onSprintAssignmentRejected?.(event);
      node?.emit("sprintAssignmentRejectedEvent", event);
      return;
    }
    const event: SprintAssignmentRequestedEvent<T> = {
      task,
      sprintId: requested,
      previousSprintId,
    };
    onSprintAssignmentRequested?.(event);
    node?.emit("sprintAssignmentRequestedEvent", event);
  };
  const stopInteractivePropagation = (event: React.SyntheticEvent): void => {
    event.stopPropagation();
  };

  const resolvedRenderCard: KanbanCardRenderer<T> = (context) => {
    const { task } = context;
    const taskId = String(config.id(task));
    const title = config.title(task);
    const assignmentName = translate(
      "component.scrum.backlog.assignment_name",
      { label: resolvedAssignmentLabel, taskTitle: title }
    );
    const controlName = `${idPrefix}-assignment-${taskId}`;
    return (
      <div
        className={resolvedTheme.card}
        data-scrum-backlog-task-id={taskId}
      >
        {renderCard ? (
          renderCard(context)
        ) : (
          <span className={resolvedTheme.title}>{title}</span>
        )}
        <div className={resolvedTheme.assignment}>
          <div
            className={resolvedTheme.control}
            onClick={stopInteractivePropagation}
            onDoubleClick={stopInteractivePropagation}
            onMouseDown={stopInteractivePropagation}
            onPointerDown={stopInteractivePropagation}
            onKeyDown={stopInteractivePropagation}
            onTouchStart={stopInteractivePropagation}
          >
            <DecafSelect
              name={controlName}
              for={controlName}
              label={assignmentName}
              placeholder={resolvedAssignmentPlaceholder}
              options={assignmentOptions}
              value={scrumSprintIdOf(config, task) ?? ""}
              controlled
              disabled={!canAssign}
              translatable={false}
              className=""
              onChange={(detail) => handleAssignment(task, detail)}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={rootClass}>
      <DecafKanbanBoard<T>
        items={backlogItems}
        config={boardConfig}
        selectedId={selectedId}
        readOnly={readonly}
        disabled={disabled}
        loading={loading}
        error={error}
        filter={filter}
        label={resolvedLabel}
        emptyMessage={resolvedEmptyMessage}
        loadingMessage={resolvedLoadingMessage}
        errorMessage={resolvedErrorMessage}
        retryLabel={resolvedRetryLabel}
        showDragHandles={showDragHandles}
        instanceId={idPrefix}
        renderCard={resolvedRenderCard}
        onTaskReordered={handleReordered}
        onTaskMoveRejected={handleRejected}
        onTaskSelected={handleSelected}
        onTaskEditRequested={handleEditRequested}
        onSelectionCleared={handleSelectionCleared}
        onRetryRequested={handleRetryRequested}
      />
    </div>
  );
}
