/**
 * @module kanban/components/kanban-card
 * @description Accessible Kanban card component.
 * @summary Exposes {@link DecafKanbanCard}, a controlled card that renders host task content,
 * a decorative pointer drag handle, selection and edit interactions and the built-in move
 * buttons. It never mutates the task or updates its position.
 */
import React from "react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { DecafButton } from "../../../lib/components/button/DecafButton.js";
import { DecafIcon } from "../../../lib/components/icon/DecafIcon.js";
import type {
  KanbanCardKeyboardEvent,
  KanbanCardRenderer,
  KanbanCardTemplateContext,
  KanbanColumnConfig,
  KanbanConfig,
  KanbanSelectionEvent,
} from "../../interfaces.js";
import type { KanbanMoveAction, IKanbanCardTheme } from "./theme.js";
import { kanbanCardTheme } from "./theme.js";
import { useKanbanCardDrag } from "./kanban-card-drag-context.js";

/**
 * @description Payload of the card move-button action callback.
 * @property {T} task - Task the action applies to.
 * @property {string} column - Current column id.
 * @property {number} index - Visible index of the card.
 * @property {KanbanMoveAction} action - Requested move direction.
 * @typeParam T - Host task type rendered by the card.
 * @interface KanbanCardActionEvent
 * @memberOf module:for-react.kanban
 */
export interface KanbanCardActionEvent<T> {
  readonly task: T;
  readonly column: string;
  readonly index: number;
  readonly action: KanbanMoveAction;
}

/**
 * @description Public props accepted by {@link DecafKanbanCard}.
 * @summary Keeps the for-angular card inputs and defaults as controlled React props; Angular
 * outputs become `on<Name>` callbacks plus `node.emit('<referenceOutputName>', payload)` and the
 * projected template becomes the `renderCard` render prop.
 * @typeParam T - Host task type rendered by the card.
 * @interface DecafKanbanCardProps
 * @memberOf module:for-react.kanban
 */
export interface DecafKanbanCardProps<T> {
  /** @description Task rendered by the card. */
  task: T;
  /** @description Task accessors and column definitions. */
  config: KanbanConfig<T>;
  /** @description Column that contains the task. */
  column: KanbanColumnConfig;
  /** @description Zero-based visible position inside the column. */
  index: number;
  /** @description Visible task count of the column. */
  count: number;
  /** @description Whether the host selected this task; default `false`. */
  selected?: boolean;
  /** @description Whether the task is grabbed for a keyboard move; default `false`. */
  grabbed?: boolean;
  /** @description Read-only mode; keeps selection and hides edit and move controls; default `false`. */
  readOnly?: boolean;
  /** @description Disabled mode; suppresses every interaction and leaves the tab order; default `false`. */
  disabled?: boolean;
  /** @description Controls whether the decorative drag handle renders; default `true`. */
  showHandle?: boolean;
  /** @description `true` renders previous/next buttons (multi-column boards); `false` renders up/down; default `true`. */
  columnMoves?: boolean;
  /** @description Render prop replacing the default card title body. */
  renderCard?: KanbanCardRenderer<T>;
  /** @description Id of the board keyboard-help element referenced by `aria-describedby`; default `null`. */
  helpId?: string | null;
  /** @description Additional classes appended to the merged card root classes; default `""`. */
  className?: string;
  /** @description Accepted for API parity with the for-angular component; the card root renders no id. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook; default `""`. */
  locale?: string;
  /** @description Refresh state accepted for API parity; default `false`. */
  refreshing?: boolean;
  /** @description Whether the card follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Consumer theme override merged one level deep over {@link kanbanCardTheme}. */
  theme?: ThemeOverride<IKanbanCardTheme>;
  /** @description Optional engine node handle receiving the card output events. */
  node?: IRgxNode;
  /** @description Called when the card is activated; emits `cardSelectedEvent` on `node`. */
  onCardSelected?: (event: KanbanSelectionEvent<T>) => void;
  /** @description Called when edit is requested; emits `cardEditRequestedEvent` on `node`. */
  onCardEditRequested?: (event: KanbanSelectionEvent<T>) => void;
  /** @description Called for keyboard events originating on the card root; emits `cardKeydownEvent`. */
  onCardKeydown?: (event: KanbanCardKeyboardEvent<T>) => void;
  /** @description Called when one of the move buttons is activated; emits `cardActionEvent`. */
  onCardAction?: (event: KanbanCardActionEvent<T>) => void;
}

/**
 * @description Controlled Kanban card.
 * @summary Renders a focusable `div role="group"` named from the `component.kanban.card_label`
 * catalog key, with mutually exclusive state styling (disabled > read-only > grabbed > selected >
 * default), the decorative drag handle while movement is available, the `renderCard` body or
 * translated title and the `DecafButton` move controls (`previous`/`next` or `up`/`down`). Click
 * selects, double-click requests edit, keydown forwards to the board state machine and move
 * buttons emit only their own action, never selection or edit.
 * @typeParam T - Host task type rendered by the card.
 * @param {DecafKanbanCardProps<T>} props - Card data, state, theme and event props.
 * @returns {React.ReactElement} The rendered card root.
 * @function DecafKanbanCard
 * @memberOf module:for-react.kanban
 * @example
 * ```tsx
 * <DecafKanbanCard task={task} config={config} column={column} index={0} count={3} />
 * ```
 */
export function DecafKanbanCard<T>(
  props: DecafKanbanCardProps<T>
): React.ReactElement {
  const {
    task,
    config,
    column,
    index,
    count,
    selected = false,
    grabbed = false,
    readOnly = false,
    disabled = false,
    showHandle = true,
    columnMoves = true,
    renderCard,
    helpId = null,
    className = "",
    locale = "",
    enableDarkMode = true,
    theme,
    node,
    onCardSelected,
    onCardEditRequested,
    onCardKeydown,
    onCardAction,
  } = props;
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({
    node,
    name: "DecafKanbanCard",
    locale,
    enableDarkMode,
  });
  const resolvedTheme = mergeTheme<IKanbanCardTheme>(kanbanCardTheme, theme);
  const drag = useKanbanCardDrag();

  const taskId = config.id(task);
  const title = config.title(task);
  const moveActions: readonly KanbanMoveAction[] = columnMoves
    ? ["previous", "next"]
    : ["up", "down"];
  const stateClass = disabled
    ? resolvedTheme.disabled
    : readOnly
      ? resolvedTheme.readOnly
      : grabbed
        ? resolvedTheme.grabbed
        : selected
          ? resolvedTheme.selected
          : resolvedTheme.defaultState;
  const ariaLabel = translate("component.kanban.card_label", {
    taskTitle: title,
    columnTitle: column.title,
    position: index + 1,
    count,
    selected: selected ? translate("component.kanban.selected") : "",
  });
  const handleTitle = translate("component.kanban.drag_handle", {
    taskTitle: title,
    columnTitle: column.title,
    position: index + 1,
    count,
  });
  const rootClass = [
    resolvedTheme.root,
    stateClass,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ");

  const context: KanbanCardTemplateContext<T> = {
    $implicit: task,
    task,
    column,
    index,
    selected,
    readOnly,
  };

  const emitSelection = (event: KanbanSelectionEvent<T>): void => {
    onCardSelected?.(event);
    node?.emit("cardSelectedEvent", event);
  };

  const emitEditRequest = (event: KanbanSelectionEvent<T>): void => {
    onCardEditRequested?.(event);
    node?.emit("cardEditRequestedEvent", event);
  };

  const handleClick = (): void => {
    if (disabled) return;
    emitSelection({ task, column: column.id });
  };

  const handleDoubleClick = (): void => {
    if (disabled || readOnly) return;
    emitEditRequest({ task, column: column.id });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.target !== event.currentTarget) return;
    const payload: KanbanCardKeyboardEvent<T> = {
      event: event.nativeEvent,
      task,
      column: column.id,
      index,
    };
    onCardKeydown?.(payload);
    node?.emit("cardKeydownEvent", payload);
  };

  const isMoveDisabled = (action: KanbanMoveAction): boolean =>
    (action === "up" && index === 0) ||
    (action === "down" && index === count - 1);

  const handleMoveAction = (action: KanbanMoveAction): void => {
    const payload: KanbanCardActionEvent<T> = {
      task,
      column: column.id,
      index,
      action,
    };
    onCardAction?.(payload);
    node?.emit("cardActionEvent", payload);
  };

  const stopMoveEvent = (event: React.MouseEvent): void => {
    event.stopPropagation();
  };

  return (
    <div
      className={rootClass}
      data-kanban-task-id={taskId}
      tabIndex={disabled ? undefined : 0}
      role="group"
      aria-label={ariaLabel}
      aria-current={selected ? "true" : undefined}
      aria-disabled={disabled ? "true" : undefined}
      aria-describedby={helpId || undefined}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
    >
      {showHandle && !disabled && !readOnly ? (
        <span
          ref={drag?.setActivatorNodeRef}
          className={resolvedTheme.handle}
          title={handleTitle}
          aria-hidden="true"
          {...((drag?.listeners ?? {}) as React.HTMLAttributes<HTMLSpanElement>)}
        >
          <DecafIcon
            name="grip-vertical"
            size="small"
          />
        </span>
      ) : null}
      <div className={resolvedTheme.body}>
        {renderCard ? (
          renderCard(context)
        ) : (
          <span className={resolvedTheme.title}>{title}</span>
        )}
      </div>
      {!readOnly && !disabled ? (
        <div
          role="presentation"
          className={resolvedTheme.moveActions}
          onClick={stopMoveEvent}
          onDoubleClick={stopMoveEvent}
        >
          {moveActions.map((action) => (
            <DecafButton
              key={action}
              fill="clear"
              shape="round"
              ariaLabel={translate(`component.kanban.move_${action}`, {
                taskTitle: title,
                position: index + 1,
              })}
              disabled={isMoveDisabled(action)}
              onClick={() => handleMoveAction(action)}
            >
              <DecafIcon
                name={resolvedTheme.moveIcons[action]}
                size="small"
              />
            </DecafButton>
          ))}
        </div>
      ) : null}
    </div>
  );
}
