/**
 * @module terminal/components/terminal-approval
 * @description Approval card for one pending tool call.
 * @summary Exposes {@link DecafTerminalApproval}, a React 19 function component that renders
 * the reference approval card: tool details, command block, arguments JSON, numbered decision
 * rows with the optional choices picker and free-text alternative, and a single Confirm action.
 * The component is presentation-only: it owns the local choice state and emits the decision
 * through {@link DecafTerminalApprovalProps.onDecide} plus `node.emit("decideEvent", decision)`
 * (and the dismissal through `onCancel` plus `node.emit("cancelEvent")`).
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { DecafButton } from "../../../lib/components/button/DecafButton.js";
import { DecafIcon } from "../../../lib/components/icon/DecafIcon.js";
import { DecafDropdown } from "../../../lib/components/dropdown/DecafDropdown.js";
import { DecafDropdownItem } from "../../../lib/components/dropdown/item/DecafDropdownItem.js";
import { DecafInputField } from "../../../lib/components/form-elements/input-field/DecafInputField.js";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import type {
  TerminalApprovalChoice,
  TerminalApprovalDecision,
  TerminalApprovalPayload,
} from "../../types.js";
import type {
  ITerminalApprovalTheme,
  TerminalApprovalRow,
} from "./theme.js";
import { terminalApprovalTheme } from "./theme.js";

/**
 * @description Props accepted by {@link DecafTerminalApproval}.
 * @summary Keeps the for-angular approval input names and defaults. The Angular outputs
 * `decideEvent` and `cancelEvent` become {@link onDecide} and {@link onCancel} plus `node.emit`
 * with the original event names. The component is a plain function component, safe under
 * `StrictMode` and on the server.
 * @memberOf module:for-react.terminal
 */
export interface DecafTerminalApprovalProps {
  /** @description Consumer theme override merged one level deep over {@link terminalApprovalTheme}. */
  theme?: ThemeOverride<ITerminalApprovalTheme>;
  /** @description Optional engine node handle; events are also emitted through `node.emit`. */
  node?: IRgxNode;
  /** @description Approval payload of the pending tool call, or `null`. Default `null`. */
  payload?: TerminalApprovalPayload | null;
  /** @description Optional reason supplied by the host, overriding the payload reason. Default `null`. */
  reason?: string | null;
  /** @description Disables every control and blocks every emission. Default `false`. */
  disabled?: boolean;
  /** @description Caller-provided classes joined to the root slot. Default `''`. */
  className?: string;
  /** @description Stable instance id written to `data-uid` and the input name; defaults to a sanitized `useId` value. */
  uid?: string;
  /** @description Application locale. Default `''`. */
  locale?: string;
  /** @description Whether the component is refreshing. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the dark palette signal. Default `true`. */
  enableDarkMode?: boolean;
  /** @description Invoked with the approval decision; also emitted as `decideEvent`. */
  onDecide?: (decision: TerminalApprovalDecision) => void;
  /** @description Invoked when the user dismisses the card; also emitted as `cancelEvent`. */
  onCancel?: () => void;
}

/**
 * @description Approval card for one pending tool call.
 * @summary Renders the tool name, description, shell command, reason and arguments, a
 * radiogroup of numbered decisions (Allow, optional Always, optional choices picker, Deny and
 * a free-text alternative) and a single Confirm button. Deny is selected by default; Escape
 * emits cancel. A payload change resets the choice to Deny, clears the free text and selects
 * `defaultChoice` or the first choice.
 * @param {DecafTerminalApprovalProps} props - Payload, theme, accessibility and event props.
 * @returns {React.ReactElement} The approval card section.
 * @memberOf module:for-react.terminal
 * @example
 * ```tsx
 * <DecafTerminalApproval
 *   payload={activeApproval}
 *   disabled={busy}
 *   onDecide={(decision) => decide(decision)}
 *   onCancel={() => cancelActive()}
 * />
 * ```
 */
export function DecafTerminalApproval({
  theme,
  node,
  payload = null,
  reason = null,
  disabled = false,
  className = "",
  uid,
  locale = "",
  enableDarkMode = true,
  onDecide,
  onCancel,
}: DecafTerminalApprovalProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<ITerminalApprovalTheme>(
    terminalApprovalTheme,
    theme
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? generatedUid;

  const initialChoice = payload?.defaultChoice ?? payload?.choices?.[0]?.value ?? "";
  const [choice, setChoice] = useState<TerminalApprovalRow>("deny");
  const [instead, setInstead] = useState("");
  const [selectedChoice, setSelectedChoice] = useState(initialChoice);
  const [choicesOpen, setChoicesOpen] = useState(false);
  const choiceRef = useRef<TerminalApprovalRow>("deny");
  const insteadRef = useRef("");
  const selectedChoiceRef = useRef(initialChoice);

  useEffect(() => {
    const selected = payload?.defaultChoice ?? payload?.choices?.[0]?.value ?? "";
    choiceRef.current = "deny";
    insteadRef.current = "";
    selectedChoiceRef.current = selected;
    setChoice("deny");
    setInstead("");
    setSelectedChoice(selected);
  }, [payload]);

  const toolName = payload?.toolName || "";
  const toolDescription = payload?.toolDescription || "";
  const command =
    typeof payload?.arguments?.command === "string"
      ? payload.arguments.command
      : "";
  const requestReason = reason || payload?.reason || "";
  const hasArguments = (() => {
    const args = payload?.arguments;
    return !!args && Object.keys(args).length > 0;
  })();
  const argumentsText = stringifyArguments(payload?.arguments);
  const choices = payload?.choices ?? [];
  const choicesLabel = payload?.choicesLabel ?? "";
  const alwaysAllowed = !payload?.disableAlways;
  const choicesNumber = alwaysAllowed ? 3 : 2;
  const denyNumber = choicesNumber + (choices.length ? 1 : 0);
  const insteadNumber = denyNumber + 1;
  const currentChoice = ():
    | TerminalApprovalChoice
    | undefined =>
    choices.find((entry) => entry.value === selectedChoice) ?? choices[0];
  const toneClass = (entry: TerminalApprovalChoice | undefined): string =>
    resolvedTheme.tone[entry?.tone ?? "default"];
  const elementClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const select = (row: TerminalApprovalRow): void => {
    if (disabled) return;
    choiceRef.current = row;
    setChoice(row);
  };

  const emitDecision = (decision: TerminalApprovalDecision): void => {
    onDecide?.(decision);
    node?.emit("decideEvent", decision);
  };

  const emitCancel = (): void => {
    if (disabled) return;
    onCancel?.();
    node?.emit("cancelEvent");
  };

  const toggleChoices = (event?: React.MouseEvent): void => {
    event?.stopPropagation();
    if (disabled) return;
    select("choices");
    setChoicesOpen((open) => !open);
  };

  const setChoiceValue = (value: unknown): void => {
    const next = String(value ?? "");
    selectedChoiceRef.current = next;
    setSelectedChoice(next);
    select("choices");
  };

  const chooseChoice = (value: string): void => {
    setChoiceValue(value);
    setChoicesOpen(false);
  };

  const setInsteadValue = (value: unknown): void => {
    const next = String(value ?? "");
    insteadRef.current = next;
    setInstead(next);
    select("instead");
  };

  const confirm = (): void => {
    if (disabled) return;
    switch (choiceRef.current) {
      case "allow":
        emitDecision({ approved: true });
        return;
      case "always":
        emitDecision({ approved: true, always: true });
        return;
      case "choices":
        emitDecision({ approved: true, choice: selectedChoiceRef.current });
        return;
      case "instead": {
        const text = insteadRef.current.trim();
        emitDecision(
          text ? { approved: false, instead: text } : { approved: false }
        );
        return;
      }
      default:
        emitDecision({ approved: false });
    }
  };

  const handleRowKey = (
    event: React.KeyboardEvent<HTMLElement>,
    row: TerminalApprovalRow
  ): void => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar")
      return;
    event.preventDefault();
    select(row);
    if (event.key === "Enter") confirm();
  };

  const handleArrow = (
    event: React.KeyboardEvent<HTMLElement>,
    step: number
  ): void => {
    const list = event.currentTarget;
    if ((event.target as HTMLElement).tagName === "SELECT") return;
    const stops = Array.from(
      list.querySelectorAll<HTMLElement>(
        '[role="radio"], input:not([disabled])'
      )
    );
    const at = stops.indexOf(document.activeElement as HTMLElement);
    const next = stops[at + step];
    if (at < 0 || !next) return;
    event.preventDefault();
    next.focus();
  };

  const handleEnter = (event: React.KeyboardEvent<HTMLElement>): void => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    if (event.keyCode === 229) return;
    event.preventDefault();
    confirm();
  };

  const focusField = (event: React.MouseEvent<HTMLElement>): void => {
    event.currentTarget
      .querySelector<HTMLElement>("input")
      ?.focus();
  };

  const rowClass = (row: TerminalApprovalRow): string =>
    [
      resolvedTheme.option,
      choice === row ? resolvedTheme.optionSelected : "",
    ]
      .filter(Boolean)
      .join(" ");

  const title = translate("agent.terminal.approval.title");

  return (
    <section
      className={elementClass}
      role="group"
      aria-label={title}
      data-terminal-approval
      data-uid={resolvedUid}
      onKeyDown={(event) => {
        if (event.key === "Escape") emitCancel();
      }}
    >
      <h3 className={resolvedTheme.title}>{title}</h3>
      <div className={resolvedTheme.status} role="status">
        <DecafIcon name="info-circle" size="small" ariaLabel="" />
        {translate("agent.terminal.approval.pending")}
      </div>

      <div className={resolvedTheme.block} data-terminal-approval-block>
        {command ? (
          <p className={resolvedTheme.blockLine} data-terminal-approval-row>
            <code data-terminal-approval-command>
              <span className={resolvedTheme.prompt}>{"$ "}</span>
              {command}
            </code>
          </p>
        ) : (
          <p className={resolvedTheme.blockLine} data-terminal-approval-row>
            {toolName || translate("agent.terminal.approval.unknownTool")}
          </p>
        )}
        {toolDescription ? (
          <p className={resolvedTheme.blockMuted} data-terminal-approval-row>
            {toolDescription}
          </p>
        ) : null}
        {requestReason ? (
          <p className={resolvedTheme.blockMuted} data-terminal-approval-row>
            {requestReason}
          </p>
        ) : null}
        {hasArguments ? (
          <pre
            className={resolvedTheme.arguments}
            data-terminal-approval-arguments
            tabIndex={0}
          >
            {argumentsText}
          </pre>
        ) : null}
      </div>

      <div
        className={resolvedTheme.options}
        role="radiogroup"
        tabIndex={-1}
        aria-label={translate("agent.terminal.approval.options")}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") handleArrow(event, 1);
          else if (event.key === "ArrowUp") handleArrow(event, -1);
        }}
      >
        <div
          role="radio"
          tabIndex={0}
          className={rowClass("allow")}
          aria-checked={choice === "allow"}
          data-terminal-approval-option
          onClick={() => select("allow")}
          onKeyDown={(event) => handleRowKey(event, "allow")}
        >
          <span className={resolvedTheme.number} aria-hidden="true">
            1.
          </span>
          <span className={resolvedTheme.optionLabel}>
            {translate("agent.terminal.approval.allow")}
          </span>
          <span className={resolvedTheme.optionDescription}>
            {translate("agent.terminal.approval.allowHint")}
          </span>
        </div>

        {alwaysAllowed ? (
          <div
            role="radio"
            tabIndex={0}
            className={rowClass("always")}
            aria-checked={choice === "always"}
            data-terminal-approval-option
            onClick={() => select("always")}
            onKeyDown={(event) => handleRowKey(event, "always")}
          >
            <span className={resolvedTheme.number} aria-hidden="true">
              2.
            </span>
            <span className={resolvedTheme.optionLabel}>
              {translate("agent.terminal.approval.always")}
            </span>
            <span className={resolvedTheme.optionDescription}>
              {translate("agent.terminal.approval.alwaysHint")}
            </span>
          </div>
        ) : null}

        {choices.length ? (
          <div
            role="radio"
            tabIndex={0}
            className={rowClass("choices")}
            aria-checked={choice === "choices"}
            data-terminal-approval-option
            onClick={() => select("choices")}
            onKeyDown={(event) => handleRowKey(event, "choices")}
          >
            <span className={resolvedTheme.number} aria-hidden="true">
              {choicesNumber}.
            </span>
            <span className={resolvedTheme.optionLabel}>
              {choicesLabel || translate("agent.terminal.approval.switchTo")}
            </span>
            <div className={resolvedTheme.select}>
              <span data-terminal-approval-choices>
                <DecafButton
                  unstyled
                  className={`${resolvedTheme.trigger} ${toneClass(
                    currentChoice()
                  )}`}
                  ariaExpanded={choicesOpen}
                  ariaHasPopup="menu"
                  disabled={disabled}
                  onClick={toggleChoices}
                >
                  {currentChoice()?.icon ? (
                    <DecafIcon
                      name={currentChoice()?.icon}
                      size="small"
                      ariaLabel=""
                    />
                  ) : null}
                  <span>{currentChoice()?.label}</span>
                  <DecafIcon
                    name="chevron-down"
                    size="small"
                    ariaLabel=""
                  />
                </DecafButton>
              </span>
              <DecafDropdown
                isOpen={choicesOpen}
                baseClassName={resolvedTheme.panel}
                ariaLabel={translate("agent.terminal.approval.choices")}
                onClose={() => setChoicesOpen(false)}
              >
                {choices.map((entry) => (
                  <DecafDropdownItem
                    key={entry.value}
                    checked={entry.value === selectedChoice}
                    className={toneClass(entry)}
                    onClick={() => chooseChoice(entry.value)}
                  >
                    <span className={resolvedTheme.choiceItem}>
                      {entry.icon ? (
                        <DecafIcon
                          name={entry.icon}
                          size="small"
                          ariaLabel=""
                        />
                      ) : null}
                      <span>{entry.label}</span>
                      {entry.value === selectedChoice ? (
                        <DecafIcon
                          className="ml-auto"
                          name="check"
                          size="small"
                          ariaLabel=""
                        />
                      ) : null}
                    </span>
                  </DecafDropdownItem>
                ))}
              </DecafDropdown>
            </div>
            <span className={resolvedTheme.optionDescription}>
              {translate("agent.terminal.approval.switchHint")}
            </span>
          </div>
        ) : null}

        <div
          role="radio"
          tabIndex={0}
          className={rowClass("deny")}
          aria-checked={choice === "deny"}
          data-terminal-approval-option
          onClick={() => select("deny")}
          onKeyDown={(event) => handleRowKey(event, "deny")}
        >
          <span className={resolvedTheme.number} aria-hidden="true">
            {denyNumber}.
          </span>
          <span className={resolvedTheme.optionLabel}>
            {translate("agent.terminal.approval.deny")}
          </span>
          <span className={resolvedTheme.optionDescription}>
            {translate("agent.terminal.approval.denyHint")}
          </span>
        </div>

        <div
          className={rowClass("instead")}
          role="presentation"
          data-terminal-approval-input
          onClick={focusField}
          onKeyDown={handleEnter}
        >
          <span className={resolvedTheme.number} aria-hidden="true">
            {insteadNumber}.
          </span>
          <div className={resolvedTheme.field}>
            <DecafInputField
              name={`${resolvedUid}-instead`}
              placeholder={translate(
                "agent.terminal.approval.insteadPlaceholder"
              )}
              autocomplete="off"
              value={instead}
              disabled={disabled}
              onValueChange={setInsteadValue}
            />
          </div>
        </div>
      </div>

      <div className={resolvedTheme.footer}>
        <div className={resolvedTheme.hint}>
          <DecafIcon name="info-circle" size="small" ariaLabel="" />
          {translate("agent.terminal.approval.navHint")}
        </div>
        <div
          className={resolvedTheme.actions}
          role="group"
          aria-label={translate("agent.terminal.approval.actions")}
        >
          <DecafButton
            color="primary"
            disabled={disabled}
            onClick={confirm}
          >
            {translate("agent.terminal.approval.confirm")}
          </DecafButton>
        </div>
      </div>
    </section>
  );
}

function stringifyArguments(value: unknown): string {
  if (value === undefined || value === null) return "";
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}
