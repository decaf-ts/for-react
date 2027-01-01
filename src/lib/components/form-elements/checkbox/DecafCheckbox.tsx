/**
 * @module lib/components/form-elements/checkbox
 * @description Standalone checkbox form element component.
 * @summary Exposes {@link DecafCheckbox}, a checkbox control bound to the R3 selector field
 * hook with a box appearance, a toggle-switch appearance, an options group, value-derived
 * checked state, an indeterminate state and a translated read-only badge.
 */
import React, { useEffect, useRef, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useRgxSelectorField } from "../../../hooks/useRgxSelectorField.js";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormSelectorFieldBaseProps,
} from "../form-field-props.js";
import type { ICheckboxTheme } from "./theme.js";
import { checkboxTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafCheckbox}.
 * @summary Mirrors the for-angular checkbox inputs and defaults: every selector field prop plus
 * the theme override, the inline option layout, the checked/indeterminate models, the switch
 * appearance, the color palette and the layout/alignment/justify inputs.
 * @interface DecafCheckboxProps
 * @memberOf module:for-react
 */
export interface DecafCheckboxProps extends IFormSelectorFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link checkboxTheme}. */
  theme?: ThemeOverride<ICheckboxTheme>;
  /** @description Renders the options group horizontally; default `false`. */
  inline?: boolean;
  /** @description Emits the next checked state on every toggle. */
  onCheckedChange?: (checked: boolean) => void;
  /** @description Renders the indeterminate minus mark; default `false`. */
  indeterminate?: boolean;
  /** @description Emits the next indeterminate state when a change clears it. */
  onIndeterminateChange?: (indeterminate: boolean) => void;
  /** @description Renders the toggle-switch appearance; default `false`. */
  switcher?: boolean;
  /** @description Active palette of the box or switch; default `blue`. */
  color?: "blue" | "gray";
}

/**
 * @description Standalone checkbox component.
 * @summary Renders the read-only badge branch (READ/DELETE or `readonly`), otherwise the switch
 * appearance, the options group (array value) or the single box appearance. Checked derives from
 * a non-null value, required CREATE options groups auto-select the first option once, and
 * toggling updates the value, writes and marks the control dirty and emits the string boolean
 * or full selection array change detail.
 * @param {DecafCheckboxProps} props - Field binding, state, layout, theme and event props.
 * @returns {React.ReactElement} The rendered checkbox field.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCheckbox name="terms" label="Accept terms" required />
 * ```
 */
export function DecafCheckbox(props: DecafCheckboxProps): React.ReactElement {
  const {
    theme,
    className = "",
    label,
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    name,
    for: forId,
    switcher = false,
    color = "blue",
    inline = false,
    labelPlacement = "end",
    alignment = "center",
    justify = "start",
    checked = false,
    onCheckedChange,
    indeterminate = false,
    onIndeterminateChange,
    options = [],
    value,
    error,
    hint,
    helperText,
    ariaDescribedBy,
    translatable = true,
    enableDarkMode = true,
    onValueChange,
    onListenEvent,
  } = props;
  const field = useRgxSelectorField(props);
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ICheckboxTheme>(checkboxTheme, theme);
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const isError = effectiveError(error, field.error);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;

  const hasValueProp = Object.prototype.hasOwnProperty.call(props, "value");
  const [localValue, setLocalValue] = useState<unknown>(value);
  useEffect(() => {
    setLocalValue(value);
  }, [value]);
  const currentValue = field.control
    ? field.control.value
    : hasValueProp
      ? localValue
      : field.value;

  const [localChecked, setLocalChecked] = useState<boolean>(checked);
  useEffect(() => {
    setLocalChecked(checked);
  }, [checked]);
  const derivedChecked =
    currentValue !== null && currentValue !== undefined
      ? String(currentValue) !== "false"
      : localChecked;

  const [localIndeterminate, setLocalIndeterminate] =
    useState<boolean>(indeterminate);
  useEffect(() => {
    setLocalIndeterminate(indeterminate);
  }, [indeterminate]);

  const optionList = options ?? [];
  const autoSelectedControlRef = useRef<unknown>(undefined);
  useEffect(() => {
    const controlKey = field.control ?? "unbound-checkbox-control";
    if (
      autoSelectedControlRef.current === controlKey ||
      operation !== OperationKeys.CREATE ||
      !required
    ) {
      return;
    }
    if (!optionList.length) return;
    const val = currentValue;
    if (val !== null && val !== undefined) {
      if (!Array.isArray(val) || val.length) return;
    }
    autoSelectedControlRef.current = controlKey;
    const first = [optionList[0].value];
    setLocalValue(first);
    field.setValue(first);
    field.control?.setValue(first);
  }, [
    operation,
    required,
    optionList,
    currentValue,
    field,
    setLocalValue,
  ]);

  const layoutRowClasses =
    `flex ${resolvedTheme.justify[justify]}` +
    (labelPlacement === "stacked"
      ? " flex-col items-start"
      : ` ${resolvedTheme.alignment[alignment]}`);
  const controlOrderClasses =
    labelPlacement === "end" || labelPlacement === "floating" ? "" : "order-2";
  const labelOrderClasses = (() => {
    switch (labelPlacement) {
      case "start":
        return "order-1 mr-2";
      case "stacked":
        return "order-1";
      case "fixed":
        return "order-1 w-40 shrink-0 mr-2";
      default:
        return "ml-2";
    }
  })();
  const boxColorClasses = resolvedTheme.boxChecked[color];
  const hintClasses = switcher
    ? resolvedTheme.hint.switcher
    : optionList.length
      ? resolvedTheme.hint.options
      : resolvedTheme.hint.single;
  const badgeTranslationKey = switcher
    ? derivedChecked
      ? "common.enabled"
      : "common.disabled"
    : derivedChecked
      ? "common.yes"
      : "common.no";
  const switchLabelClasses = `${
    resolvedTheme.switchLabel.base
  } ${
    disabled
      ? resolvedTheme.switchLabel.disabled
      : resolvedTheme.switchLabel.enabled
  } ${layoutRowClasses} ${className}`;
  const switchTrackClasses = disabled
    ? `${resolvedTheme.switch.trackBase} ${resolvedTheme.switch.trackDisabled}`
    : `${resolvedTheme.switch.trackBase} ${
        resolvedTheme.switchTrack[color][derivedChecked ? "on" : "off"]
      }`;
  const switchKnobClasses = `${resolvedTheme.switch.knobBase} ${
    resolvedTheme.switchKnob[derivedChecked ? "on" : "off"]
  }`;

  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(props.formControl),
    hasHelper: Boolean(hint || helperText),
  });

  const emitChangeDetail = (detail: {
    value: unknown;
    event?: Event;
  }): void => {
    field.emitChange(detail);
    onListenEvent?.({
      name: "changeEvent",
      component: "DecafCheckbox",
      ...detail,
    });
  };

  const clearIndeterminate = (): void => {
    if (!localIndeterminate) return;
    setLocalIndeterminate(false);
    onIndeterminateChange?.(false);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    if (disabled) return;
    const isChecked = event.currentTarget.checked;
    setLocalChecked(isChecked);
    if (hasValueProp) setLocalValue(isChecked);
    clearIndeterminate();
    field.setValue(isChecked);
    field.control?.setValue(isChecked);
    field.control?.markAsDirty();
    onCheckedChange?.(isChecked);
    onValueChange?.(isChecked);
    emitChangeDetail({
      value: isChecked ? "true" : "false",
      event: event.nativeEvent,
    });
  };

  const handleInput = (event: React.FormEvent<HTMLInputElement>): void => {
    const isChecked = event.currentTarget.checked;
    const detail = {
      value: isChecked ? "true" : "false",
      event: event.nativeEvent,
    };
    field.emitInput(detail);
    onListenEvent?.({
      name: "inputEvent",
      component: "DecafCheckbox",
      ...detail,
    });
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitBlur(event.nativeEvent);
    onListenEvent?.({
      name: "blurEvent",
      component: "DecafCheckbox",
      event: event.nativeEvent,
    });
  };

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitFocus(event.nativeEvent);
    onListenEvent?.({
      name: "focusEvent",
      component: "DecafCheckbox",
      event: event.nativeEvent,
    });
  };

  const isOptionChecked = (optionValue: unknown): boolean =>
    Array.isArray(currentValue) && currentValue.includes(optionValue);

  const toggleOptionSelection = (
    optionValue: unknown,
    event: React.ChangeEvent<HTMLInputElement>
  ): void => {
    if (disabled || readonly) return;
    const isChecked = event.currentTarget.checked;
    const current = Array.isArray(currentValue) ? [...currentValue] : [];
    const next = isChecked
      ? [...current, optionValue]
      : current.filter((entry) => entry !== optionValue);
    if (hasValueProp) setLocalValue(next);
    field.setValue(next);
    field.control?.setValue(next);
    field.control?.markAsDirty();
    onValueChange?.(next);
    emitChangeDetail({ value: next as (string | number)[] });
  };

  const renderMessages = (
    <React.Fragment>
      {isError && !field.inCrudField ? (
        <DecafFieldError
          error={field.getErrors() || field.errorMessage || ""}
          errorId={field.errorDomId}
        />
      ) : null}
      {hint || helperText ? (
        <p className={hintClasses} id={field.helperDomId}>
          {translate(hint || helperText || "")}
        </p>
      ) : null}
    </React.Fragment>
  );

  const checkSvg = (
    <svg
      className={resolvedTheme.checkIcon[color]}
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="none"
    >
      <path
        d="m2.5 6.25 2.1 2.1 4.9-4.9"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
  const minusSvg = (
    <svg
      className={resolvedTheme.minusIcon[color]}
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="none"
    >
      <path
        d="M2.5 6h7"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </svg>
  );

  if (isReadonlyBranch) {
    return (
      <div
        className={[resolvedTheme.readonlyGroup, darkClass]
          .filter(Boolean)
          .join(" ")
          .trim()}
      >
        {label ? (
          <div className={`${resolvedTheme.readonlyLabel} ${className}`}>
            <span>{translate(label)}</span>
          </div>
        ) : null}
        <div className={resolvedTheme.readonlyTextWrap}>
          <span
            className={
              derivedChecked
                ? resolvedTheme.badge.on
                : resolvedTheme.badge.off
            }
          >
            {translate(badgeTranslationKey)}
          </span>
        </div>
      </div>
    );
  }

  if (switcher) {
    return (
      <div
        className={[resolvedTheme.group, darkClass]
          .filter(Boolean)
          .join(" ")
          .trim()}
      >
        <label
          htmlFor={forId || name ? field.inputId : undefined}
          className={switchLabelClasses}
        >
          <input
            id={field.inputId}
            name={name || undefined}
            type="checkbox"
            role="switch"
            className={resolvedTheme.hiddenInput}
            disabled={disabled}
            checked={derivedChecked}
            onChange={handleChange}
            onInput={handleInput}
            onBlur={handleBlur}
            onFocus={handleFocus}
            aria-required={required ? "true" : undefined}
            aria-invalid={isError ? true : undefined}
            aria-describedby={describedBy}
          />
          <div
            className={`${switchTrackClasses} relative ${controlOrderClasses}`}
          >
            <div className={switchKnobClasses} />
          </div>
          {label ? (
            <span
              className={`${labelOrderClasses}${
                disabled ? ` ${resolvedTheme.optionTextDisabled}` : ""
              }`}
            >
              <span>{translate(label)}</span>
              {required ? (
                <span className={resolvedTheme.requiredMark}>*</span>
              ) : null}
            </span>
          ) : null}
        </label>
        {renderMessages}
      </div>
    );
  }

  if (optionList.length) {
    return (
      <div
        role="group"
        aria-labelledby={label ? `${field.inputId}-label` : undefined}
        className={[
          inline ? resolvedTheme.inlineGroup : resolvedTheme.optionsGroup,
          darkClass,
        ]
          .filter(Boolean)
          .join(" ")
          .trim()}
      >
        {label ? (
          <DecafLabel
            id={`${field.inputId}-label`}
            label={label}
            required={required}
            className={className}
          />
        ) : null}
        {optionList.map((option, index) => {
          const optionChecked = isOptionChecked(option.value);
          const optionDisabled = disabled || Boolean(option.disabled);
          return (
            <label
              key={`${String(option.value)}-${index}`}
              className={`${resolvedTheme.boxLabel.base} ${
                optionDisabled
                  ? resolvedTheme.boxLabel.disabled
                  : resolvedTheme.boxLabel.enabled
              } ${layoutRowClasses} ${className}`}
            >
              <div
                className={`${resolvedTheme.boxWrap} ${controlOrderClasses}`}
              >
                <input
                  type="checkbox"
                  value={option.value as string | number | undefined}
                  checked={optionChecked}
                  onChange={(event) =>
                    toggleOptionSelection(option.value, event)
                  }
                  disabled={optionDisabled}
                  className={`${resolvedTheme.boxInput} ${boxColorClasses}`}
                  aria-invalid={isError ? true : undefined}
                  aria-describedby={describedBy}
                />
                {optionChecked ? checkSvg : null}
              </div>
              <span
                className={`${resolvedTheme.optionText} ${labelOrderClasses}${
                  optionDisabled
                    ? ` ${resolvedTheme.optionTextDisabled}`
                    : ""
                }`}
              >
                {translatable
                  ? translate(String(option.text ?? ""))
                  : option.text}
              </span>
            </label>
          );
        })}
        {renderMessages}
      </div>
    );
  }

  const singleLabelClasses = `${resolvedTheme.boxLabel.base} ${
    disabled
      ? resolvedTheme.boxLabel.disabled
      : resolvedTheme.boxLabel.enabled
  } ${layoutRowClasses} ${className}`;

  return (
    <div
      className={[resolvedTheme.group, darkClass]
        .filter(Boolean)
        .join(" ")
        .trim()}
    >
      <label
        htmlFor={forId || name ? field.inputId : undefined}
        className={singleLabelClasses}
      >
        <div className={`${resolvedTheme.boxWrap} ${controlOrderClasses}`}>
          <input
            id={field.inputId}
            name={name || undefined}
            type="checkbox"
            className={`${resolvedTheme.boxInput} ${boxColorClasses}`}
            checked={derivedChecked}
            onChange={handleChange}
            onInput={handleInput}
            onBlur={handleBlur}
            onFocus={handleFocus}
            disabled={disabled}
            aria-required={required ? "true" : undefined}
            aria-invalid={isError ? true : undefined}
            aria-describedby={describedBy}
          />
          {derivedChecked && !localIndeterminate
            ? checkSvg
            : localIndeterminate
              ? minusSvg
              : null}
        </div>
        {label ? (
          <span
            className={`${resolvedTheme.optionText} ${labelOrderClasses}${
              disabled ? ` ${resolvedTheme.optionTextDisabled}` : ""
            }`}
          >
            <span>{translate(label)}</span>
            {required ? (
              <span className={resolvedTheme.requiredMark}>*</span>
            ) : null}
          </span>
        ) : null}
      </label>
      {renderMessages}
    </div>
  );
}
