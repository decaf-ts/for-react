/**
 * @module lib/components/form-elements/input-field
 * @description Standalone general-purpose text/number input form element component.
 * @summary Exposes {@link DecafInputField}, a native input bound to the R3 form hook with
 * validation styling, the clear button of the browser date and time picker types, the
 * read-only branch, the shared label/error elements and the standard input outputs.
 */
import React, { useEffect, useRef } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { formFieldTheme } from "../../../engine/form-field-config.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { InputFieldSize } from "../../../shared/types.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  effectiveSuccess,
  matchesFieldValue,
  resolveDescribedBy,
  type IFormFieldBaseProps,
} from "../form-field-props.js";
import type { IInputFieldTheme } from "./theme.js";
import {
  INPUT_FIELD_CLEAR_BUTTON_TYPES,
  inputFieldTheme,
} from "./theme.js";

/**
 * @description Public props accepted by {@link DecafInputField}.
 * @summary Mirrors the for-angular input-field inputs and defaults: every base field prop plus
 * the field size, the theme override and the described-by ids.
 * @interface DecafInputFieldProps
 * @memberOf module:for-react
 */
export interface DecafInputFieldProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link inputFieldTheme}. */
  theme?: ThemeOverride<IInputFieldTheme>;
  /** @description Control height, font size and line height preset; default `default`. */
  size?: InputFieldSize;
}

const ERROR_PALETTE =
  "bg-transparent border-error-500 focus:border-error-500 focus:ring-error-500/20 dark:bg-gray-900 dark:text-error-400 dark:border-error-500 dark:focus:border-error-400";

const DEFAULT_PALETTE =
  "bg-transparent text-gray-800 border-gray-300 focus:border-primary-500 focus:ring-primary-500/20 dark:bg-gray-900 dark:border-gray-700 dark:text-white/90 dark:focus:border-primary-300";

/**
 * @description Builds the native input class string for its size, state and dark scheme.
 * @summary Mirrors the for-angular `elementClass` override: the size slot, the shared base
 * utilities, the caller `className`, then exactly one state entry (disabled, error, or the
 * default palette that success also paints). The dark palette class is appended last.
 * @param {object} options - Size slot, state flags, caller classes and dark class.
 * @returns {string} The complete native input class string.
 * @function buildInputFieldClass
 * @memberOf module:for-react
 */
function buildInputFieldClass(options: {
  sizeClass: string;
  className: string;
  disabled: boolean;
  error: boolean;
  success: boolean;
  clearable: boolean;
  controlClearable: string;
  darkClass: string;
}): string {
  const {
    sizeClass,
    className,
    disabled,
    error,
    success,
    clearable,
    controlClearable,
    darkClass,
  } = options;
  const parts = [
    `${sizeClass} w-full rounded-lg border appearance-none px-4 shadow-theme-xs placeholder:text-gray-500 focus:outline-hidden focus:ring-3 dark:text-white/90 dark:placeholder:text-white/50 ${className}`,
  ];
  if (disabled) parts.push(formFieldTheme.disabled);
  else if (error) parts.push(ERROR_PALETTE);
  else if (success) parts.push(DEFAULT_PALETTE);
  else parts.push(DEFAULT_PALETTE);
  if (clearable) parts.push(controlClearable);
  if (darkClass) parts.push(darkClass);
  return parts.filter(Boolean).join(" ").trim();
}

/**
 * @description Standalone form input field component.
 * @summary Renders the read-only branch for READ/DELETE operations or `readonly`, otherwise
 * the label with required mark, the group wrapper, the native input with its mapped
 * attributes, the inline clear button of the browser picker types, the standalone field error
 * and the translated hint. The native input text is the single writer: external value or
 * control changes write the DOM only when `matchesFieldValue` is false. `disabled` or a
 * disabled bound control disables the native input and ignores edit and clear events; the
 * bound control stays caller-owned and is never mutated.
 * @param {DecafInputFieldProps} props - Field binding, layout, validation and event props.
 * @returns {React.ReactElement} The rendered input field.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafInputField name="email" type="email" label="Email" required />
 * ```
 */
export function DecafInputField(props: DecafInputFieldProps): React.ReactElement {
  const {
    theme,
    size = "default",
    className = "",
    label,
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    type = "text",
    name,
    placeholder = "",
    min,
    max,
    step,
    minlength,
    maxlength,
    pattern,
    autocomplete = "off",
    inputmode = "text",
    spellcheck = false,
    autofocus = false,
    clearInput = false,
    disableClear = false,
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
  const field = useRgxField(props);
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IInputFieldTheme>(inputFieldTheme, theme);
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const isError = effectiveError(error, field.error);
  const isSuccess = effectiveSuccess(success, field.success);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const currentValue = value !== undefined ? value : field.value;
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingEchoRef = useRef<{
    raw: string;
    parsed: unknown;
  } | null>(null);
  const boundControl = field.control;
  const incoming = boundControl
    ? boundControl.value
    : value !== undefined
      ? value
      : field.value;
  const initialValue = useRef(
    incoming === null || incoming === undefined ? "" : String(incoming)
  ).current;

  useEffect(() => {
    const element = inputRef.current;
    if (!element) return;
    const pending = pendingEchoRef.current;
    if (pending) {
      pendingEchoRef.current = null;
      if (
        element.value === pending.raw ||
        matchesFieldValue(incoming, pending.parsed, type)
      ) {
        return;
      }
    }
    if (!matchesFieldValue(incoming, element.value, type)) {
      element.value =
        incoming === null || incoming === undefined ? "" : String(incoming);
    }
  }, [incoming, type]);

  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(formControl),
    hasHelper: Boolean(hint || helperText),
  });
  const clearableType = (
    INPUT_FIELD_CLEAR_BUTTON_TYPES as readonly string[]
  ).includes(String(type ?? "").toLowerCase());
  const showClear =
    !disableClear &&
    clearableType &&
    (clearInput || (!required && !!currentValue)) &&
    !!currentValue &&
    !isDisabled &&
    !readonly;

  if (isReadonlyBranch) {
    return (
      <div
        className={[resolvedTheme.readonlyGroup, "dcf-input-field-component", darkClass]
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
          {type === "password" ? (
            <span>••••••••</span>
          ) : (
            <span>{currentValue ? String(currentValue) : "-"}</span>
          )}
        </div>
      </div>
    );
  }

  const inputClasses = buildInputFieldClass({
    sizeClass: resolvedTheme.size[size],
    className,
    disabled: isDisabled,
    error: isError,
    success: isSuccess,
    clearable: showClear,
    controlClearable: resolvedTheme.controlClearable,
    darkClass,
  });
  const groupClass = `${
    field.resolvedFormGroup
      ? resolvedTheme.group.form
      : resolvedTheme.group.standalone
  } dcf-input-field-component`.trim();

  const parseValue = (raw: string): unknown =>
    type === "number" ? (raw === "" ? null : +raw) : raw;

  const handleInput = (event: React.FormEvent<HTMLInputElement>): void => {
    if (isDisabled) return;
    const raw = event.currentTarget.value;
    const parsed = parseValue(raw);
    pendingEchoRef.current = { raw, parsed };
    field.setValue(parsed);
    onValueChange?.(parsed);
    field.emitInput({ value: raw, event: event.nativeEvent });
    onListenEvent?.({
      name: "inputEvent",
      component: "DecafInputField",
      value: raw,
      event: event.nativeEvent,
    });
  };

  const handleChange = (event: React.FormEvent<HTMLInputElement>): void => {
    if (isDisabled) return;
    const raw = event.currentTarget.value;
    const parsed = parseValue(raw);
    pendingEchoRef.current = { raw, parsed };
    field.setValue(parsed);
    onValueChange?.(parsed);
    field.emitChange({ value: raw, event: event.nativeEvent });
    onListenEvent?.({
      name: "changeEvent",
      component: "DecafInputField",
      value: raw,
      event: event.nativeEvent,
    });
  };

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (isDisabled) return;
    field.handleClearValue(event.nativeEvent);
    if (inputRef.current) inputRef.current.value = "";
    onValueChange?.(undefined);
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitBlur(event.nativeEvent);
    onListenEvent?.({
      name: "blurEvent",
      component: "DecafInputField",
      event: event.nativeEvent,
    });
  };

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitFocus(event.nativeEvent);
    onListenEvent?.({
      name: "focusEvent",
      component: "DecafInputField",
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
        <div className={resolvedTheme.inputWrap}>
          <input
            ref={inputRef}
            id={field.inputId}
            name={name || undefined}
            type={type}
            placeholder={placeholder ? translate(placeholder) : ""}
            min={min || undefined}
            max={max || undefined}
            step={step ?? undefined}
            minLength={minlength ?? undefined}
            maxLength={maxlength ?? undefined}
            pattern={pattern ?? ""}
            autoComplete={autocomplete}
            inputMode={
              inputmode as React.HTMLAttributes<HTMLInputElement>["inputMode"]
            }
            spellCheck={spellcheck}
            readOnly={readonly}
            disabled={isDisabled}
            autoFocus={autofocus}
            aria-required={required ? "true" : undefined}
            aria-invalid={isError ? true : undefined}
            aria-describedby={describedBy}
            className={inputClasses}
            defaultValue={initialValue}
            onInput={handleInput}
            onChange={handleChange}
            onBlur={handleBlur}
            onFocus={handleFocus}
          />
          {showClear ? (
            <button
              type="button"
              onClick={handleClear}
              className={resolvedTheme.clearButton}
              aria-label={translate("component.input_field.clear")}
            >
              <DecafIcon
                name="x"
                size={18}
                className={resolvedTheme.clearIcon}
              />
            </button>
          ) : null}
        </div>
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
