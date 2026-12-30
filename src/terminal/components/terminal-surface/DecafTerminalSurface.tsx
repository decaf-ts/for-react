/**
 * @module terminal/components/terminal-surface
 * @description Composition root of the terminal interaction surface.
 * @summary Exposes {@link DecafTerminalSurface}, a React 19 function component that lists the
 * pending interactions of one session in a rail, resolves the active row and delegates its
 * detail region to {@link DecafTerminalQuestion} or {@link DecafTerminalApproval}. The
 * component is presentation-only: it emits the selected id, the wrapped answer or decision and
 * the cancellation request through callbacks plus `node.emit` with the original event names.
 */
import React, { useId } from "react";
import { DecafButton } from "../../../lib/components/button/DecafButton.js";
import { DecafEmptyState } from "../../../lib/components/empty-state/DecafEmptyState.js";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import type {
  TerminalAnswerSubmission,
  TerminalApprovalDecision,
  TerminalApprovalPayload,
  TerminalCancelRequest,
  TerminalInteractionSnapshot,
  TerminalQuestionItem,
  TerminalQuestionPayload,
  TerminalQuestionResult,
} from "../../types.js";
import type { ITerminalSurfaceTheme } from "./theme.js";
import { terminalSurfaceTheme } from "./theme.js";
import { DecafTerminalApproval } from "../terminal-approval/DecafTerminalApproval.js";
import { DecafTerminalQuestion } from "../terminal-question/DecafTerminalQuestion.js";

/**
 * @description Props accepted by {@link DecafTerminalSurface}.
 * @summary Keeps the for-angular surface input names and defaults. The Angular outputs
 * `selectEvent`, `answerEvent` and `cancelEvent` become {@link onSelect}, {@link onAnswer} and
 * {@link onCancel} plus `node.emit` with the original event names. The component is a plain
 * function component, safe under `StrictMode` and on the server.
 * @memberOf module:for-react.terminal
 */
export interface DecafTerminalSurfaceProps {
  /** @description Consumer theme override merged one level deep over {@link terminalSurfaceTheme}. */
  theme?: ThemeOverride<ITerminalSurfaceTheme>;
  /** @description Optional engine node handle; events are also emitted through `node.emit`. */
  node?: IRgxNode;
  /** @description Interactions to render; settled rows are filtered out of the pending list. Default `[]`. */
  interactions?: TerminalInteractionSnapshot[];
  /** @description Id of the interaction to show first when it is still pending. Default `null`. */
  activeId?: string | null;
  /** @description Heading shown above the surface; empty uses the translated default. Default `''`. */
  title?: string;
  /** @description Disables every action and blocks answers, decisions and cancellations. Default `false`. */
  disabled?: boolean;
  /** @description Caller-provided classes joined to the root slot. Default `''`. */
  className?: string;
  /** @description Stable instance id written to `data-uid`; defaults to a sanitized `useId` value. */
  uid?: string;
  /** @description Application locale. Default `''`. */
  locale?: string;
  /** @description Whether the component is refreshing. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the dark palette signal. Default `true`. */
  enableDarkMode?: boolean;
  /** @description Invoked with the id of a selected rail item; also emitted as `selectEvent`. */
  onSelect?: (id: string) => void;
  /** @description Invoked with the wrapped answer or decision; also emitted as `answerEvent`. */
  onAnswer?: (submission: TerminalAnswerSubmission) => void;
  /** @description Invoked with the cancellation request of the active row; also emitted as `cancelEvent`. */
  onCancel?: (request: TerminalCancelRequest) => void;
}

/**
 * @description Standalone composition root of the terminal surface.
 * @summary Filters pending interactions (normalizing a non-array payload to an empty list),
 * resolves the active interaction from `activeId` else the first pending row, labels rail
 * rows, renders the empty `DecafEmptyState` or the rail list and delegates the detail region
 * to the question form or approval card. Answers and cancellations wrap the active row id.
 * @param {DecafTerminalSurfaceProps} props - Interactions, active id, theme and event props.
 * @returns {React.ReactElement} The terminal surface section.
 * @memberOf module:for-react.terminal
 * @example
 * ```tsx
 * <DecafTerminalSurface
 *   interactions={interactions}
 *   activeId={activeId}
 *   onSelect={(id) => setActiveId(id)}
 *   onAnswer={(submission) => settle(submission)}
 *   onCancel={(request) => cancel(request)}
 * />
 * ```
 */
export function DecafTerminalSurface({
  theme,
  node,
  interactions = [],
  activeId = null,
  title = "",
  disabled = false,
  className = "",
  uid,
  locale = "",
  enableDarkMode = true,
  onSelect,
  onAnswer,
  onCancel,
}: DecafTerminalSurfaceProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<ITerminalSurfaceTheme>(
    terminalSurfaceTheme,
    theme
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? generatedUid;

  const list = Array.isArray(interactions) ? interactions : [];
  const pending = list.filter(
    (interaction) => interaction?.status === "pending"
  );
  const pendingCount = pending.length;
  const requested = activeId
    ? pending.find((interaction) => interaction.id === activeId)
    : undefined;
  const active = requested ?? pending[0] ?? null;
  const activeQuestions: TerminalQuestionItem[] = (() => {
    if (!active || active.kind !== "question") return [];
    const payload = active.payload as unknown as TerminalQuestionPayload;
    return Array.isArray(payload?.questions) ? payload.questions : [];
  })();
  const activeApproval: TerminalApprovalPayload | null =
    active && active.kind === "approval"
      ? (active.payload as unknown as TerminalApprovalPayload)
      : null;

  const elementClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const label = (interaction: TerminalInteractionSnapshot): string => {
    if (interaction.kind === "approval") {
      const payload =
        interaction.payload as unknown as TerminalApprovalPayload;
      return payload?.toolName || interaction.id;
    }
    const payload =
      interaction.payload as unknown as TerminalQuestionPayload;
    const first = Array.isArray(payload?.questions)
      ? payload.questions[0]
      : undefined;
    return first?.header || first?.question || interaction.id;
  };

  const emitSelect = (id: string): void => {
    onSelect?.(id);
    node?.emit("selectEvent", id);
  };

  const emitAnswer = (submission: TerminalAnswerSubmission): void => {
    onAnswer?.(submission);
    node?.emit("answerEvent", submission);
  };

  const onQuestionSubmit = (result: TerminalQuestionResult): void => {
    if (!active || disabled) return;
    emitAnswer({ id: active.id, answer: result });
  };

  const onApprovalDecide = (decision: TerminalApprovalDecision): void => {
    if (!active || disabled) return;
    emitAnswer({ id: active.id, answer: decision });
  };

  const emitCancel = (): void => {
    if (!active || disabled) return;
    const request: TerminalCancelRequest = { id: active.id };
    onCancel?.(request);
    node?.emit("cancelEvent", request);
  };

  const heading = title || translate("agent.terminal.surface.title");

  return (
    <section
      className={elementClass}
      aria-label={heading}
      data-terminal-surface
      data-uid={resolvedUid}
    >
      <header className={resolvedTheme.header}>
        <div className={resolvedTheme.heading}>
          <h2 className={resolvedTheme.title}>{heading}</h2>
          <p
            className={resolvedTheme.count}
            role="status"
            aria-live="polite"
          >
            <span className={resolvedTheme.countValue}>{pendingCount}</span>{" "}
            {translate(
              pendingCount === 1
                ? "agent.terminal.surface.pendingOne"
                : "agent.terminal.surface.pendingMany"
            )}
          </p>
        </div>
      </header>

      <div className={resolvedTheme.body}>
        <nav
          className={resolvedTheme.rail}
          aria-label={translate("agent.terminal.surface.listLabel")}
        >
          {pendingCount === 0 ? (
            <DecafEmptyState
              showIcon={false}
              title={translate("agent.terminal.surface.empty")}
              subtitle={translate("agent.terminal.surface.emptyHint")}
              translatable={false}
              enableDarkMode={enableDarkMode}
            />
          ) : (
            <ul className={resolvedTheme.list} role="list">
              {pending.map((interaction) => {
                const isActive = active?.id === interaction.id;
                return (
                  <li key={interaction.id} className={resolvedTheme.listItem}>
                    <span data-terminal-surface-item className="block">
                      <DecafButton
                        unstyled
                        className={
                          isActive
                            ? resolvedTheme.itemActive
                            : resolvedTheme.item
                        }
                        ariaPressed={isActive}
                        onClick={() => emitSelect(interaction.id)}
                      >
                        <span className={resolvedTheme.itemKind}>
                          {translate(
                            interaction.kind === "approval"
                              ? "agent.terminal.surface.approval"
                              : "agent.terminal.surface.question"
                          )}
                        </span>
                        <span className={resolvedTheme.itemLabel}>
                          {label(interaction)}
                        </span>
                      </DecafButton>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        <div
          className={resolvedTheme.detail}
          role="region"
          aria-label={translate("agent.terminal.surface.detailLabel")}
          data-terminal-surface-detail
        >
          {active ? (
            active.kind === "question" ? (
              <DecafTerminalQuestion
                questions={activeQuestions}
                disabled={disabled}
                onAnswered={onQuestionSubmit}
                onCancel={emitCancel}
                enableDarkMode={enableDarkMode}
              />
            ) : (
              <DecafTerminalApproval
                payload={activeApproval}
                reason={active.reason ?? null}
                disabled={disabled}
                onDecide={onApprovalDecide}
                onCancel={emitCancel}
                enableDarkMode={enableDarkMode}
              />
            )
          ) : (
            <p className={resolvedTheme.selectPrompt}>
              {translate("agent.terminal.surface.selectPrompt")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
