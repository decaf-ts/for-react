/**
 * @module lib/components/form-elements/password-field
 * @description Standalone password form element component with toggleable show/hide visibility.
 * @summary Exposes {@link DecafPasswordField}, a native password input bound to the R3 form
 * hook with an eye/eye-off visibility toggle, the masked read-only branch and no clear button.
 */
import React, { useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { formFieldTheme } from "../../../engine/form-field-config.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  effectiveSuccess,
  resolveDescribedBy,
} from "../form-field-props.js";
import type { DecafInputFieldProps } from "../input-field/DecafInputField.js";
import { inputFieldTheme, type IInputFieldTheme } from "../input-field/theme.js";
import type { IPasswordFieldTheme } from "./theme.js";
import { passwordFieldTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafPasswordField}.
 * @summary The input field props minus the clear-button effect, with the merged input and
 * password theme override, the show/hide toggle switch and the password autocomplete default.
 * @interface DecafPasswordFieldProps
 * @memberOf module:for-react
 */
export interface DecafPasswordFieldProps
  extends Omit<DecafInputFieldProps, "theme" | "autocomplete"> {
  /** @description Consumer theme override merged over the combined input and password themes. */
  theme?: ThemeOverride<IInputFieldTheme & IPasswordFieldTheme>;
  /** @description Whether the show/hide toggle renders; default `true`. */
  showToggle?: boolean;
  /** @description Autocomplete attribute; default `current-password`. */
  autocomplete?: string;
  /** @description Renders the masked read-only branch; default `false`. */
  readonly?: boolean;
}

const ERROR_PALETTE =
  "bg-transparent border-error-500 focus:border-error-500 focus:ring-error-500/20 dark:bg-gray-900 dark:text-error-400 dark:border-error-500 dark:focus:border-error-400";

const DEFAULT_PALETTE =
  "bg-transparent text-gray-800 border-gray-300 focus:border-primary-500 focus:ring-primary-500/20 dark:bg-gray-900 dark:border-gray-700 dark:text-white/90 dark:focus:border-primary-300";

/**
 * @description Builds the native password input class string for its size, state and scheme.
 * @summary Mirrors the for-angular input-field `elementClass` override that the password field
 * inherits: size slot, shared base utilities, caller `className`, one state entry and the dark
 * palette class.
 * @param {object} options - Size slot, state flags, caller classes and dark class.
 * @returns {string} The complete native input class string.
 * @function buildPasswordFieldClass
 * @memberOf module:for-react
 */
function buildPasswordFieldClass(options: {
  sizeClass: string;
  className: string;
  disabled: boolean;
  error: boolean;
  success: boolean;
  darkClass: string;
}): string {
  const { sizeClass, className, disabled, error, success, darkClass } = options;
  const parts = [
    `${sizeClass} w-full rounded-lg border appearance-none px-4 shadow-theme-xs placeholder:text-gray-500 focus:outline-hidden focus:ring-3 dark:text-white/90 dark:placeholder:text-white/50 ${className}`,
  ];
  if (disabled) parts.push(formFieldTheme.disabled);
  else if (error) parts.push(ERROR_PALETTE);
  else if (success) parts.push(DEFAULT_PALETTE);
  else parts.push(DEFAULT_PALETTE);
  if (darkClass) parts.push(darkClass);
  return parts.filter(Boolean).join(" ").trim();
}

/**
 * @description Standalone password field component with toggleable visibility.
 * @summary Renders the masked read-only branch for READ/DELETE operations or `readonly`,
 * otherwise the label, the group wrapper, the native password input with the show/hide toggle
 * overlay, the standalone field error and the translated hint. No clear button ever renders.
 * `disabled` or a disabled bound control disables the native input and the toggle and ignores
 * edit events; the bound control stays caller-owned and is never mutated.
 * @param {DecafPasswordFieldProps} props - Field binding, visibility, validation and event props.
 * @returns {React.ReactElement} The rendered password field.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafPasswordField name="password" label="Password" required />
 * ```
 */
export function DecafPasswordField(
  props: DecafPasswordFieldProps
): React.ReactElement {
  const {
    theme,
    size = "default",
    className = "",
    label,
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    name,
    placeholder = "",
    minlength,
    maxlength,
    pattern,
    showToggle = true,
    autocomplete = "current-password",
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
  const resolvedTheme = mergeTheme<IInputFieldTheme & IPasswordFieldTheme>(
    { ...inputFieldTheme, ...passwordFieldTheme },
    theme
  );
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const isError = effectiveError(error, field.error);
  const isSuccess = effectiveSuccess(success, field.success);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const [showPassword, setShowPassword] = useState(false);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const currentValue = field.control
    ? field.control.value
    : field.value !== undefined
      ? field.value
      : value;

  const togglePasswordVisibility = (): void => {
    if (!isDisabled && !readonly) setShowPassword((visible) => !visible);
  };

  if (isReadonlyBranch) {
    return (
      <div
        className={[resolvedTheme.readonlyGroup, "dcf-password-field-component", darkClass]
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
          <span>{currentValue ? "••••••••" : "-"}</span>
        </div>
      </div>
    );
  }

  const inputClasses = buildPasswordFieldClass({
    sizeClass: resolvedTheme.size[size],
    className,
    disabled: isDisabled,
    error: isError,
    success: isSuccess,
    darkClass,
  });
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
  } dcf-password-field-component`.trim();
  const displayValue =
    currentValue === null || currentValue === undefined
      ? ""
      : String(currentValue);

  const handleInput = (event: React.FormEvent<HTMLInputElement>): void => {
    if (isDisabled) return;
    const raw = event.currentTarget.value;
    field.setValue(raw);
    onValueChange?.(raw);
    field.emitInput({ value: raw, event: event.nativeEvent });
    onListenEvent?.({
      name: "inputEvent",
      component: "DecafPasswordField",
      value: raw,
      event: event.nativeEvent,
    });
  };

  const handleChange = (event: React.FormEvent<HTMLInputElement>): void => {
    if (isDisabled) return;
    const raw = event.currentTarget.value;
    field.setValue(raw);
    onValueChange?.(raw);
    field.emitChange({ value: raw, event: event.nativeEvent });
    onListenEvent?.({
      name: "changeEvent",
      component: "DecafPasswordField",
      value: raw,
      event: event.nativeEvent,
    });
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitBlur(event.nativeEvent);
    onListenEvent?.({
      name: "blurEvent",
      component: "DecafPasswordField",
      event: event.nativeEvent,
    });
  };

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitFocus(event.nativeEvent);
    onListenEvent?.({
      name: "focusEvent",
      component: "DecafPasswordField",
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
            id={field.inputId}
            name={name || undefined}
            type={showPassword ? "text" : "password"}
            placeholder={placeholder ? translate(placeholder) : ""}
            value={displayValue}
            minLength={minlength ?? undefined}
            maxLength={maxlength ?? undefined}
            pattern={pattern ?? ""}
            autoComplete={autocomplete}
            readOnly={readonly}
            disabled={isDisabled}
            aria-required={required ? "true" : undefined}
            aria-invalid={isError ? true : undefined}
            aria-describedby={describedBy}
            className={inputClasses}
            onInput={handleInput}
            onChange={handleChange}
            onBlur={handleBlur}
            onFocus={handleFocus}
          />
          <div className={resolvedTheme.actionsWrap}>
            {showToggle ? (
              <DecafIcon
                name={showPassword ? "eye-off" : "eye"}
                button
                size={18}
                disabled={isDisabled || readonly}
                className={resolvedTheme.toggleIcon}
                ariaLabel={translate(
                  showPassword ? "common.hide_password" : "common.show_password"
                )}
                onClick={togglePasswordVisibility}
              />
            ) : null}
          </div>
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
