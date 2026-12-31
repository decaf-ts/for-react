/**
 * @module lib/components/form-elements/text-area
 * @description Standalone multi-line text area form element component.
 * @summary Exposes {@link DecafTextArea}, a native `<textarea>` bound to the R3 form hook with
 * rows/cols sizing, autofocus support, the shared label/error elements and the standard input
 * outputs. The `autoGrow` prop is declared without changing the rendered attributes, matching
 * the for-angular reference.
 */
import React, { useEffect, useRef } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormFieldBaseProps,
} from "../form-field-props.js";
import type { ITextAreaTheme } from "./theme.js";
import { textAreaTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafTextArea}.
 * @summary Mirrors the for-angular text area inputs and defaults: every base field prop plus
 * the theme override, `rows`, `cols` and the declared-only `autoGrow` flag.
 * @interface DecafTextAreaProps
 * @memberOf module:for-react
 */
export interface DecafTextAreaProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link textAreaTheme}. */
  theme?: ThemeOverride<ITextAreaTheme>;
  /** @description Number of visible text lines; default `3`. */
  rows?: number;
  /** @description Number of visible text columns; optional. */
  cols?: number;
  /** @description Declared auto-grow flag; default `true`. Has no template effect, as in for-angular. */
  autoGrow?: boolean;
}

/**
 * @description Standalone multi-line text area component.
 * @summary Renders the read-only branch for READ/DELETE operations or `readonly`, otherwise
 * the label with required mark, the group wrapper, the native `<textarea>` with the mapped
 * attributes and the hook classes plus the dark palette class, the standalone field error and
 * the translated hint. The `autofocus` prop focuses the textarea in an effect. `disabled` or a
 * disabled bound control disables the native textarea and ignores edit events; the bound
 * control stays caller-owned and is never mutated.
 * @param {DecafTextAreaProps} props - Field binding, sizing, validation and event props.
 * @returns {React.ReactElement} The rendered text area.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafTextArea name="bio" label="Bio" rows={4} required />
 * ```
 */
export function DecafTextArea(props: DecafTextAreaProps): React.ReactElement {
  const {
    theme,
    className = "",
    label,
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    name,
    rows = 3,
    cols,
    autoGrow = true,
    placeholder = "",
    minlength,
    maxlength,
    pattern,
    autocomplete = "off",
    inputmode = "text",
    spellcheck = false,
    autofocus = false,
    hint,
    helperText,
    error,
    success,
    value,
    formControl,
    ariaDescribedBy,
    enableDarkMode = true,
    onValueChange,
    onListenEvent,
  } = props;
  void pattern;
  void autoGrow;
  void success;
  const field = useRgxField(props);
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ITextAreaTheme>(textAreaTheme, theme);
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const isError = effectiveError(error, field.error);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const currentValue = field.control
    ? field.control.value
    : field.value !== undefined
      ? field.value
      : value;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autofocus) textareaRef.current?.focus();
  }, [autofocus]);

  if (isReadonlyBranch) {
    return (
      <div
        className={[resolvedTheme.readonlyGroup, "dcf-text-area-component", darkClass]
          .filter(Boolean)
          .join(" ")
          .trim()}
      >
        {label ? (
          <DecafLabel
            for={field.inputId}
            label={label}
            className={className}
          />
        ) : null}
        <div className={resolvedTheme.readonlyText}>
          <span>{currentValue ? String(currentValue) : "-"}</span>
        </div>
      </div>
    );
  }

  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(formControl),
    hasHelper: Boolean(hint || helperText),
  });
  const groupClass = `${
    field.resolvedFormGroup
      ? resolvedTheme.group.form
      : resolvedTheme.group.standalone
  } dcf-text-area-component`.trim();
  const displayValue =
    currentValue === null || currentValue === undefined
      ? ""
      : String(currentValue);

  const handleInput = (event: React.FormEvent<HTMLTextAreaElement>): void => {
    if (isDisabled) return;
    const next = event.currentTarget.value;
    field.setValue(next);
    onValueChange?.(next);
    field.emitInput({ value: next, event: event.nativeEvent });
    onListenEvent?.({
      name: "inputEvent",
      component: "DecafTextArea",
      value: next,
      event: event.nativeEvent,
    });
  };

  const handleChange = (event: React.FormEvent<HTMLTextAreaElement>): void => {
    if (isDisabled) return;
    const next = event.currentTarget.value;
    field.setValue(next);
    onValueChange?.(next);
    field.emitChange({ value: next, event: event.nativeEvent });
    onListenEvent?.({
      name: "changeEvent",
      component: "DecafTextArea",
      value: next,
      event: event.nativeEvent,
    });
  };

  const handleBlur = (event: React.FocusEvent<HTMLTextAreaElement>): void => {
    field.emitBlur(event.nativeEvent);
    onListenEvent?.({
      name: "blurEvent",
      component: "DecafTextArea",
      event: event.nativeEvent,
    });
  };

  const handleFocus = (event: React.FocusEvent<HTMLTextAreaElement>): void => {
    field.emitFocus(event.nativeEvent);
    onListenEvent?.({
      name: "focusEvent",
      component: "DecafTextArea",
      event: event.nativeEvent,
    });
  };

  return (
    <>
      {label ? (
        <DecafLabel
          for={field.inputId}
          label={label}
          required={required}
          className={className}
        />
      ) : null}
      <div className={groupClass}>
        <textarea
          ref={textareaRef}
          id={field.inputId}
          name={name || undefined}
          placeholder={placeholder ? translate(placeholder) : ""}
          rows={rows}
          cols={cols ?? undefined}
          value={displayValue}
          minLength={minlength ?? undefined}
          maxLength={maxlength ?? undefined}
          autoComplete={autocomplete}
          inputMode={
            inputmode as React.HTMLAttributes<HTMLTextAreaElement>["inputMode"]
          }
          autoFocus={autofocus}
          spellCheck={spellcheck}
          readOnly={readonly}
          disabled={isDisabled}
          aria-required={required ? "true" : undefined}
          aria-invalid={isError ? true : undefined}
          aria-describedby={describedBy}
          className={[field.elementClass, darkClass]
            .filter(Boolean)
            .join(" ")
            .trim()}
          onInput={handleInput}
          onChange={handleChange}
          onBlur={handleBlur}
          onFocus={handleFocus}
        />
        {isError && !field.inCrudField ? (
          <DecafFieldError
            error={field.getErrors() || field.errorMessage || ""}
            errorId={field.errorDomId}
          />
        ) : null}
        {hint || helperText ? (
          <p className={resolvedTheme.hint} id={field.helperDomId}>
            {translate(hint || helperText || "")}
          </p>
        ) : null}
      </div>
    </>
  );
}
