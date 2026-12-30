/**
 * @module terminal/components/terminal-question
 * @description Question form for a batch of terminal questions.
 * @summary Exposes {@link DecafTerminalQuestion}, a React 19 function component that renders
 * one fieldset per question with single- or multi-select options plus an always-present
 * free-text (or secret) answer row, validates locally and emits one ordered
 * {@link TerminalQuestionResult} through {@link DecafTerminalQuestionProps.onAnswered} plus
 * `node.emit("answeredEvent", result)`.
 */
import React, { useEffect, useId, useState } from "react";
import { DecafBadge } from "../../../lib/components/badge/DecafBadge.js";
import { DecafButton } from "../../../lib/components/button/DecafButton.js";
import { DecafCheckbox } from "../../../lib/components/form-elements/checkbox/DecafCheckbox.js";
import { DecafIcon } from "../../../lib/components/icon/DecafIcon.js";
import { DecafInputField } from "../../../lib/components/form-elements/input-field/DecafInputField.js";
import { DecafPasswordField } from "../../../lib/components/form-elements/password-field/DecafPasswordField.js";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import type {
  TerminalQuestionAnswer,
  TerminalQuestionItem,
  TerminalQuestionResult,
} from "../../types.js";
import type { ITerminalQuestionTheme } from "./theme.js";
import { terminalQuestionTheme } from "./theme.js";

/**
 * @description Props accepted by {@link DecafTerminalQuestion}.
 * @summary Keeps the for-angular question input names and defaults. The Angular outputs
 * `answeredEvent` and `cancelEvent` become {@link onAnswered} and {@link onCancel} plus
 * `node.emit` with the original event names. The component is a plain function component,
 * safe under `StrictMode` and on the server.
 * @memberOf module:for-react.terminal
 */
export interface DecafTerminalQuestionProps {
  /** @description Consumer theme override merged one level deep over {@link terminalQuestionTheme}. */
  theme?: ThemeOverride<ITerminalQuestionTheme>;
  /** @description Optional engine node handle; events are also emitted through `node.emit`. */
  node?: IRgxNode;
  /** @description Questions to answer. Default `[]`. */
  questions?: TerminalQuestionItem[];
  /** @description Disables every control and blocks every emission. Default `false`. */
  disabled?: boolean;
  /** @description Caller-provided classes joined to the root slot. Default `''`. */
  className?: string;
  /** @description Stable instance id written to `data-uid` and used to derive control ids and names; defaults to a sanitized `useId` value. */
  uid?: string;
  /** @description Application locale. Default `''`. */
  locale?: string;
  /** @description Whether the component is refreshing. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the dark palette signal. Default `true`. */
  enableDarkMode?: boolean;
  /** @description Invoked with the collected answers when the form is submitted; also emitted as `answeredEvent`. */
  onAnswered?: (result: TerminalQuestionResult) => void;
  /** @description Invoked when the user dismisses the form; also emitted as `cancelEvent`. */
  onCancel?: () => void;
}

/**
 * @description Form that collects answers for a batch of terminal questions.
 * @summary Renders each question with its options and an own-answer row, tracks single- and
 * multi-select state per question, stores custom text per question and emits one ordered
 * result only when every question has an answer. Changing `questions` resets selections,
 * custom texts and the invalid flag.
 * @param {DecafTerminalQuestionProps} props - Questions, theme, accessibility and event props.
 * @returns {React.ReactElement} The question form.
 * @memberOf module:for-react.terminal
 * @example
 * ```tsx
 * <DecafTerminalQuestion
 *   questions={activeQuestions}
 *   disabled={busy}
 *   onAnswered={(result) => submitAnswer(result)}
 *   onCancel={() => cancelActive()}
 * />
 * ```
 */
export function DecafTerminalQuestion({
  theme,
  node,
  questions,
  disabled = false,
  className = "",
  uid,
  locale = "",
  enableDarkMode = true,
  onAnswered,
  onCancel,
}: DecafTerminalQuestionProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<ITerminalQuestionTheme>(
    terminalQuestionTheme,
    theme
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? generatedUid;
  const items = Array.isArray(questions) ? questions : [];

  const [selections, setSelections] = useState<string[][]>(() =>
    items.map(() => [])
  );
  const [customs, setCustoms] = useState<string[]>(() =>
    items.map(() => "")
  );
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    const next = Array.isArray(questions) ? questions : [];
    setSelections(next.map(() => []));
    setCustoms(next.map(() => ""));
    setInvalid(false);
  }, [questions]);

  const questionId = (index: number, suffix = "input"): string =>
    `${resolvedUid}-q${index}-${suffix}`;
  const questionName = (index: number): string => `${resolvedUid}-q${index}`;
  const selectionAt = (index: number): string[] => selections[index] ?? [];
  const customAt = (index: number): string => customs[index] ?? "";
  const isSelected = (index: number, label: string): boolean =>
    selectionAt(index).includes(label);
  const isMulti = (question: TerminalQuestionItem): boolean =>
    question.multiSelect === true;

  const toggle = (index: number, label: string, multi: boolean): void => {
    if (disabled) return;
    const next = selections.map((entry) => [...entry]);
    while (next.length <= index) next.push([]);
    if (multi) {
      const current = next[index];
      const position = current.indexOf(label);
      if (position >= 0) current.splice(position, 1);
      else current.push(label);
    } else {
      next[index] = [label];
    }
    setSelections(next);
    setInvalid(false);
  };

  const setCustom = (index: number, value: unknown): void => {
    if (disabled) return;
    const next = customs.map((entry) => entry);
    while (next.length <= index) next.push("");
    next[index] = String(value ?? "");
    setCustoms(next);
    setInvalid(false);
  };

  const emitAnswered = (result: TerminalQuestionResult): void => {
    onAnswered?.(result);
    node?.emit("answeredEvent", result);
  };

  const emitCancel = (): void => {
    if (disabled) return;
    onCancel?.();
    node?.emit("cancelEvent");
  };

  const submit = (): void => {
    if (disabled) return;
    const answers: TerminalQuestionAnswer[] = [];
    for (let index = 0; index < items.length; index += 1) {
      const selected = selectionAt(index);
      const custom = customAt(index).trim();
      if (!selected.length && !custom) {
        setInvalid(true);
        return;
      }
      answers.push(
        custom ? { selected: [...selected], custom } : { selected: [...selected] }
      );
    }
    setInvalid(false);
    emitAnswered({ answers });
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    submit();
  };

  const handleRowClick = (
    event: React.MouseEvent<HTMLElement>,
    index: number,
    label: string
  ): void => {
    if ((event.target as HTMLElement | null)?.closest(
      "[data-terminal-question-checkbox]"
    ))
      return;
    toggle(index, label, true);
  };

  const handleSingleClick = (index: number, label: string): void => {
    toggle(index, label, false);
  };

  const handleArrow = (
    event: React.KeyboardEvent<HTMLElement>,
    step: number
  ): void => {
    const list = event.currentTarget;
    const stops = Array.from(
      list.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled])'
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
    submit();
  };

  const focusField = (event: React.MouseEvent<HTMLElement>): void => {
    event.currentTarget
      .querySelector<HTMLElement>("input")
      ?.focus();
  };

  const elementClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const optionClass = (selected: boolean): string =>
    [
      resolvedTheme.option,
      selected ? resolvedTheme.optionSelected : "",
    ]
      .filter(Boolean)
      .join(" ");

  return (
    <form
      className={elementClass}
      aria-label={translate("agent.terminal.question.form")}
      noValidate
      data-terminal-question
      data-uid={resolvedUid}
      onSubmit={onSubmit}
      onKeyDown={(event) => {
        if (event.key === "Escape") emitCancel();
      }}
    >
      {items.map((question, index) => {
        const options = question.options ?? [];
        return (
          <fieldset
            key={index}
            className={resolvedTheme.group}
            data-terminal-question-group
          >
            <legend className="sr-only">
              {question.header || question.question}
            </legend>

            <div className={resolvedTheme.header}>
              {question.header ? (
                <DecafBadge
                  color="light"
                  fill="outline"
                  shape="rounded"
                  theme={{
                    size: {
                      small: resolvedTheme.badge,
                      default: resolvedTheme.badge,
                      large: resolvedTheme.badge,
                    },
                  }}
                >
                  {question.header}
                </DecafBadge>
              ) : null}
              <p className={resolvedTheme.prompt}>{question.question}</p>
            </div>

            <div
              className={resolvedTheme.optionsPanel}
              role="group"
              tabIndex={-1}
              aria-label={question.question}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") handleArrow(event, 1);
                else if (event.key === "ArrowUp") handleArrow(event, -1);
              }}
            >
              <div
                className={resolvedTheme.options}
                data-terminal-question-options
              >
                {options.map((option, n) => {
                  const selected = isSelected(index, option.label);
                  if (isMulti(question)) {
                    return (
                      <div
                        key={option.label}
                        className={optionClass(selected)}
                        role="presentation"
                        data-terminal-question-option
                        onClick={(event) =>
                          handleRowClick(event, index, option.label)
                        }
                      >
                        <span
                          className={resolvedTheme.number}
                          aria-hidden="true"
                        >
                          {n + 1}.
                        </span>
                        <span className={resolvedTheme.optionBody}>
                          <div
                            data-terminal-question-checkbox
                            className="block min-w-0"
                          >
                            <DecafCheckbox
                              name={`${questionName(index)}-${n}`}
                              theme={{
                                optionText: resolvedTheme.optionCheckboxText,
                              }}
                              className={resolvedTheme.optionCheckbox}
                              label={option.label}
                              translatable={false}
                              checked={selected}
                              value={selected}
                              disabled={disabled}
                              onCheckedChange={() =>
                                toggle(index, option.label, true)
                              }
                            />
                          </div>
                          {option.description ? (
                            <span
                              className={`${resolvedTheme.optionDescription} ${resolvedTheme.optionDescriptionIndented}`}
                            >
                              {option.description}
                            </span>
                          ) : null}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <span
                      key={option.label}
                      className="block w-full min-w-0"
                      data-terminal-question-option
                    >
                      <DecafButton
                        unstyled
                        className={optionClass(selected)}
                        ariaPressed={selected}
                        disabled={disabled}
                        onClick={() =>
                          handleSingleClick(index, option.label)
                        }
                      >
                        <span
                          className={resolvedTheme.number}
                          aria-hidden="true"
                        >
                          {n + 1}.
                        </span>
                        <span className={resolvedTheme.optionBody}>
                          <span className={resolvedTheme.optionLabel}>
                            {option.label}
                          </span>
                          {option.description ? (
                            <span className={resolvedTheme.optionDescription}>
                              {option.description}
                            </span>
                          ) : null}
                        </span>
                      </DecafButton>
                    </span>
                  );
                })}
              </div>

              <div
                className={resolvedTheme.option}
                role="presentation"
                data-terminal-question-input
                onClick={focusField}
                onKeyDown={handleEnter}
              >
                <span
                  className={`${resolvedTheme.number} ${resolvedTheme.numberAnswer}`}
                  aria-hidden="true"
                >
                  {options.length + 1}.
                </span>
                <div className={resolvedTheme.field}>
                  {question.secret ? (
                    <DecafPasswordField
                      name={questionId(index, "custom")}
                      placeholder={translate(
                        "agent.terminal.question.answerPlaceholder"
                      )}
                      autocomplete="new-password"
                      value={customAt(index)}
                      disabled={disabled}
                      onValueChange={(value) => setCustom(index, value)}
                    />
                  ) : (
                    <DecafInputField
                      name={questionId(index, "custom")}
                      placeholder={translate(
                        "agent.terminal.question.answerPlaceholder"
                      )}
                      autocomplete="off"
                      value={customAt(index)}
                      disabled={disabled}
                      onValueChange={(value) => setCustom(index, value)}
                    />
                  )}
                </div>
              </div>
            </div>
          </fieldset>
        );
      })}

      {invalid ? (
        <p
          className={resolvedTheme.error}
          role="alert"
          data-terminal-question-error
        >
          {translate("agent.terminal.question.required")}
        </p>
      ) : null}

      <div className={resolvedTheme.footer}>
        <div className={resolvedTheme.hint}>
          <DecafIcon name="info-circle" size="small" ariaLabel="" />
          {translate("agent.terminal.question.navHint")}
        </div>
        <div
          className={resolvedTheme.actions}
          role="group"
          aria-label={translate("agent.terminal.question.actions")}
        >
          <DecafButton
            color="light"
            fill="outline"
            type="button"
            disabled={disabled}
            onClick={emitCancel}
          >
            {translate("agent.terminal.question.dismiss")}
          </DecafButton>
          <DecafButton
            color="primary"
            type="submit"
            disabled={disabled || !items.length}
          >
            {translate("agent.terminal.question.submit")}
          </DecafButton>
        </div>
      </div>
    </form>
  );
}
