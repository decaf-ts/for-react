/**
 * @module lib/components/form-elements/radio
 * @description Standalone radio button form element component.
 * @summary Exposes {@link DecafRadio}, a radio control bound to the R3 selector field hook
 * rendering either a single radio or an options group in the default, checkbox or switcher
 * mode, with an empty-selection guard, a CREATE auto-select rule and a translated read-only
 * branch.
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
import type { IRadioTheme, RadioMode } from "./theme.js";
import { radioModes, radioTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafRadio}.
 * @summary Mirrors the for-angular radio inputs and defaults: every selector field prop plus
 * the theme override, the inline layout, the empty-selection guard, the size preset, the visual
 * mode, the color palette and the layout/alignment/justify inputs.
 * @interface DecafRadioProps
 * @memberOf module:for-react
 */
export interface DecafRadioProps extends IFormSelectorFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link radioTheme}. */
  theme?: ThemeOverride<IRadioTheme>;
  /** @description Renders the options group horizontally; default `false`. */
  inline?: boolean;
  /** @description Allows re-clicking the selected option to clear the value; default `false`. */
  allowEmptySelection?: boolean;
  /** @description Control and text size preset; default `md`. */
  size?: "md" | "sm";
  /** @description Visual mode of the drawn control; unknown values fall back to `default`. */
  mode?: RadioMode;
  /** @description Active palette of the control and dot; default `blue`. */
  color?: "blue" | "gray";
}

/**
 * @description Standalone radio component.
 * @summary Renders the read-only selected label branch (READ/DELETE or `readonly`), otherwise
 * the options radiogroup or the single radio branch. The `mode` changes only the drawn control:
 * every mode keeps native `input type="radio"` elements sharing the group `name`. Selecting an
 * option writes the value and control, marks the control dirty and emits the stringified value;
 * `allowEmptySelection` clears the value and sets the control to `null`.
 * @param {DecafRadioProps} props - Field binding, options, mode, layout, theme and event props.
 * @returns {React.ReactElement} The rendered radio field.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafRadio name="plan" label="Plan" options={[{ text: "Basic", value: "basic" }]} />
 * ```
 */
export function DecafRadio(props: DecafRadioProps): React.ReactElement {
  const {
    theme,
    className = "",
    label,
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    name,
    inline = false,
    allowEmptySelection = false,
    size = "md",
    mode = "default",
    color = "blue",
    labelPlacement = "end",
    alignment = "center",
    justify = "start",
    checked = false,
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
  const resolvedTheme = mergeTheme<IRadioTheme>(radioTheme, theme);
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const isError = effectiveError(error, field.error);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const resolvedMode: RadioMode = (radioModes as readonly string[]).includes(
    String(mode)
  )
    ? mode
    : "default";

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

  const optionList = options ?? [];
  const autoSelectedControlRef = useRef<unknown>(undefined);
  useEffect(() => {
    const controlKey = field.control ?? "unbound-radio-control";
    if (
      autoSelectedControlRef.current === controlKey ||
      operation !== OperationKeys.CREATE ||
      !required
    ) {
      return;
    }
    if (!optionList.length) return;
    if (currentValue !== null && currentValue !== undefined && currentValue !== "") {
      return;
    }
    autoSelectedControlRef.current = controlKey;
    const first = optionList[0].value;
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
      ? ` flex-col ${resolvedTheme.alignment[alignment]}`
      : ` ${resolvedTheme.alignment[alignment]}`);
  const controlOrderClasses =
    labelPlacement === "end" || labelPlacement === "floating" ? "" : "order-2";
  const labelOrderClasses = (() => {
    switch (labelPlacement) {
      case "start":
      case "stacked":
        return "order-1";
      case "fixed":
        return "order-1 w-40 shrink-0";
      default:
        return "";
    }
  })();
  const controlColorClasses = resolvedTheme.controlChecked[color];
  const dotColorClasses = resolvedTheme.dotEnabled[color];
  const sizeKey = size === "sm" ? "sm" : "md";
  const modeInputClasses =
    resolvedMode === "checkbox"
      ? `${resolvedTheme.modeInput.checkbox} ${resolvedTheme.modeChecked[color]}`
      : resolvedMode === "switcher"
        ? resolvedTheme.modeInput.switcher
        : resolvedTheme.input;
  const modeSwitchTrackClasses = (isChecked: boolean): string =>
    disabled
      ? `${resolvedTheme.modeControl.switcher} ${resolvedTheme.modeSwitchTrackDisabled}`
      : `${resolvedTheme.modeControl.switcher} ${
          resolvedTheme.modeSwitchTrack[color][isChecked ? "on" : "off"]
        }`;
  const modeSwitchKnobClasses = (isChecked: boolean): string =>
    `${resolvedTheme.modeSwitchKnobBase} ${
      resolvedTheme.modeSwitchKnob[isChecked ? "on" : "off"]
    }`;
  const hintClasses = optionList.length
    ? resolvedTheme.hint.options
    : resolvedTheme.hint.single;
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
      component: "DecafRadio",
      ...detail,
    });
  };

  const handleChange = (
    event?: React.ChangeEvent<HTMLInputElement>
  ): void => {
    if (disabled) return;
    const val = currentValue;
    field.control?.setValue(val);
    field.control?.markAsDirty();
    emitChangeDetail({
      value: val !== null && val !== undefined ? String(val) : undefined,
      event: event?.nativeEvent,
    });
  };

  const handleSelectOption = (
    optionValue: unknown,
    event?: React.ChangeEvent<HTMLInputElement>
  ): void => {
    if (disabled || readonly) return;
    if (allowEmptySelection && field.compareValues(currentValue, optionValue)) {
      setLocalValue(undefined);
      field.setValue(undefined);
      field.control?.setValue(null);
      onValueChange?.(undefined);
    } else {
      setLocalValue(optionValue);
      field.setValue(optionValue);
      field.control?.setValue(optionValue);
      onValueChange?.(optionValue);
    }
    field.control?.markAsDirty();
    emitChangeDetail({
      value:
        optionValue !== null && optionValue !== undefined
          ? String(optionValue)
          : undefined,
      event: event?.nativeEvent,
    });
  };

  const handleOptionClick = (
    optionValue: unknown,
    selected: boolean,
    optionDisabled: boolean,
    event: React.MouseEvent<HTMLLabelElement>
  ): void => {
    if (disabled || readonly || optionDisabled) return;
    if (allowEmptySelection && selected) {
      event.preventDefault();
      handleSelectOption(optionValue);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitBlur(event.nativeEvent);
    onListenEvent?.({
      name: "blurEvent",
      component: "DecafRadio",
      event: event.nativeEvent,
    });
  };

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitFocus(event.nativeEvent);
    onListenEvent?.({
      name: "focusEvent",
      component: "DecafRadio",
      event: event.nativeEvent,
    });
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

  const modeCheckSvg = (
    <svg
      className={resolvedTheme.modeCheckIcon[color]}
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

  if (isReadonlyBranch) {
    const matchedLabel = field.getSelectedOptionLabel(currentValue);
    const display =
      translatable && field.hasSelectedOption(currentValue)
        ? translate(matchedLabel)
        : matchedLabel ||
          (currentValue !== null && currentValue !== undefined
            ? String(currentValue)
            : "") ||
          "-";
    return (
      <div
        className={[resolvedTheme.readonlyGroup, darkClass]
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
          <span>{display}</span>
        </div>
      </div>
    );
  }

  if (optionList.length) {
    const optionsGroupSize = resolvedTheme.optionsGroup[sizeKey];
    return (
      <div
        role="radiogroup"
        aria-labelledby={`${field.inputId}-label`}
        aria-required={required ? "true" : undefined}
        className={[
          resolvedTheme.optionsGroup.base,
          optionsGroupSize,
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
        <div
          className={`${
            inline
              ? resolvedTheme.optionsGroup.inline
              : resolvedTheme.optionsGroup.base
          } ${optionsGroupSize}`}
        >
          {optionList.map((option, index) => {
            const selected = field.compareValues(currentValue, option.value);
            const optionDisabled = disabled || Boolean(option.disabled);
            return (
              <label
                key={`${String(option.value)}-${index}`}
                htmlFor={`${field.inputId}-${index}`}
                className={`${resolvedTheme.optionLabel.base} ${
                  resolvedTheme.optionLabel[sizeKey]
                } ${
                  optionDisabled
                    ? resolvedTheme.optionLabel.disabled
                    : resolvedTheme.optionLabel.enabled
                } ${layoutRowClasses}`}
                onClick={(event) =>
                  handleOptionClick(
                    option.value,
                    selected,
                    optionDisabled,
                    event
                  )
                }
              >
                {resolvedMode === "checkbox" ? (
                  <div
                    className={`${resolvedTheme.modeControl.checkbox} ${controlOrderClasses}`}
                  >
                    <input
                      type="radio"
                      id={`${field.inputId}-${index}`}
                      name={name || undefined}
                      value={option.value as string | number | undefined}
                      checked={selected}
                      onChange={(event) => {
                        if (optionDisabled) return;
                        handleSelectOption(option.value, event);
                      }}
                      className={modeInputClasses}
                      disabled={optionDisabled}
                      aria-invalid={isError ? true : undefined}
                      aria-describedby={describedBy}
                    />
                    {selected ? modeCheckSvg : null}
                  </div>
                ) : (
                  <React.Fragment>
                    <input
                      type="radio"
                      id={`${field.inputId}-${index}`}
                      name={name || undefined}
                      value={option.value as string | number | undefined}
                      checked={selected}
                      onChange={(event) => {
                        if (optionDisabled) return;
                        handleSelectOption(option.value, event);
                      }}
                      className={modeInputClasses}
                      disabled={optionDisabled}
                      aria-invalid={isError ? true : undefined}
                      aria-describedby={describedBy}
                    />
                    {resolvedMode === "switcher" ? (
                      <div
                        className={`${modeSwitchTrackClasses(
                          selected
                        )} ${controlOrderClasses}`}
                      >
                        <div className={modeSwitchKnobClasses(selected)} />
                      </div>
                    ) : (
                      <span
                        className={`${resolvedTheme.control.base} ${
                          resolvedTheme.control[sizeKey]
                        } ${
                          optionDisabled
                            ? resolvedTheme.control.disabled
                            : selected
                              ? controlColorClasses
                              : resolvedTheme.control.unchecked
                        } ${controlOrderClasses}`}
                      >
                        <span
                          className={`${resolvedTheme.dot.base} ${
                            resolvedTheme.dot[sizeKey]
                          } ${
                            optionDisabled
                              ? resolvedTheme.dot.disabled
                              : dotColorClasses
                          }`}
                        />
                      </span>
                    )}
                  </React.Fragment>
                )}
                <span className={labelOrderClasses}>
                  {translatable
                    ? translate(String(option.text ?? ""))
                    : option.text}
                </span>
              </label>
            );
          })}
        </div>
        {renderMessages}
      </div>
    );
  }

  const singleLabelClasses = `${resolvedTheme.label.base} ${
    resolvedTheme.label[sizeKey]
  } ${
    disabled
      ? resolvedTheme.label.disabled
      : resolvedTheme.label.enabled
  } ${layoutRowClasses} ${className}`;

  return (
    <div
      className={[resolvedTheme.group, darkClass]
        .filter(Boolean)
        .join(" ")
        .trim()}
    >
      <label htmlFor={field.inputId} className={singleLabelClasses}>
        {resolvedMode === "checkbox" ? (
          <div
            className={`${resolvedTheme.modeControl.checkbox} ${controlOrderClasses}`}
          >
            <input
              id={field.inputId}
              name={name || undefined}
              type="radio"
              value={(currentValue ?? "") as string | number}
              checked={checked}
              onChange={handleChange}
              onBlur={handleBlur}
              onFocus={handleFocus}
              className={modeInputClasses}
              disabled={disabled}
              aria-required={required ? "true" : undefined}
              aria-invalid={isError ? true : undefined}
              aria-describedby={describedBy}
            />
            {checked ? modeCheckSvg : null}
          </div>
        ) : (
          <React.Fragment>
            <input
              id={field.inputId}
              name={name || undefined}
              type="radio"
              value={(currentValue ?? "") as string | number}
              checked={checked}
              onChange={handleChange}
              onBlur={handleBlur}
              onFocus={handleFocus}
              className={modeInputClasses}
              disabled={disabled}
              aria-required={required ? "true" : undefined}
              aria-invalid={isError ? true : undefined}
              aria-describedby={describedBy}
            />
            {resolvedMode === "switcher" ? (
              <div
                className={`${modeSwitchTrackClasses(
                  checked
                )} ${controlOrderClasses}`}
              >
                <div className={modeSwitchKnobClasses(checked)} />
              </div>
            ) : (
              <span
                className={`${resolvedTheme.control.base} ${
                  resolvedTheme.control[sizeKey]
                } ${
                  disabled
                    ? resolvedTheme.control.disabled
                    : checked
                      ? controlColorClasses
                      : resolvedTheme.control.unchecked
                } ${controlOrderClasses}`}
              >
                <span
                  className={`${resolvedTheme.dot.base} ${
                    resolvedTheme.dot[sizeKey]
                  } ${
                    disabled
                      ? resolvedTheme.dot.disabled
                      : dotColorClasses
                  }`}
                />
              </span>
            )}
          </React.Fragment>
        )}
        {label ? (
          <span className={labelOrderClasses}>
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
