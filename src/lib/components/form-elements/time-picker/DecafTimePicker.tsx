/**
 * @module lib/components/form-elements/time-picker
 * @description Standalone time picker form element component based on Flatpickr.
 * @summary Exposes {@link DecafTimePicker}, a time-only Flatpickr input bound to the R03 field
 * hook emitting `H:i` values, with the read-only branch, the clear strip, the clock icon and the
 * shared label/error elements.
 */
import React, { useEffect, useRef } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import type flatpickrType from "flatpickr";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormFieldBaseProps,
} from "../form-field-props.js";
import type { ITimePickerTheme } from "./theme.js";
import { timePickerTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafTimePicker}.
 * @summary Mirrors the for-angular time-picker inputs and defaults: every base field prop plus
 * the initial default time, the time-change callback and the theme override.
 * @interface DecafTimePickerProps
 * @memberOf module:for-react
 */
export interface DecafTimePickerProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link timePickerTheme}. */
  theme?: ThemeOverride<ITimePickerTheme>;
  /** @description Initial default time read only at initialization; falls back to `value`. */
  defaultTime?: string | Date;
  /** @description Emits the selected `H:i` time string. */
  onTimeChange?: (time: string) => void;
}

/**
 * @description Standalone time picker component backed by Flatpickr.
 * @summary Renders the read-only branch for READ/DELETE operations or `readonly`, otherwise the
 * shared label, the input wrapped with the clock icon and clear strip, the shared field error
 * and the translated hint. The effect lazily imports Flatpickr (never at module load) and
 * initializes it in time-only mode with the reference config, destroying it on cleanup; a
 * selection writes the `H:i` string to value/onValueChange and the bound control (marking it
 * dirty) and emits `onChange` and `onTimeChange`, both forwarded through `onListenEvent`.
 * @param {DecafTimePickerProps} props - Field binding, default time and event props.
 * @returns {React.ReactElement} The rendered time picker.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafTimePicker name="start" label="Start time" defaultTime="09:00" />
 * ```
 */
export function DecafTimePicker(
  props: DecafTimePickerProps
): React.ReactElement {
  const {
    theme,
    defaultTime,
    onTimeChange,
    className = "",
    label,
    placeholder = "",
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    name,
    clearInput = false,
    disableClear = false,
    hint,
    helperText,
    error,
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
  const resolvedTheme = mergeTheme<ITimePickerTheme>(
    timePickerTheme,
    theme
  );
  const isError = effectiveError(error, field.error);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";

  const shownValue = field.control
    ? field.control.value
    : value !== undefined
      ? value
      : field.value;
  const showClear = Boolean(
    !disableClear &&
      (clearInput || (!required && !!shownValue)) &&
      !!shownValue &&
      !isDisabled &&
      !readonly
  );
  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(formControl),
    hasHelper: Boolean(hint || helperText),
  });

  const timeInputRef = useRef<HTMLInputElement | null>(null);
  const flatpickrRef = useRef<flatpickrType.Instance | null>(null);
  const fieldRef = useRef(field);
  fieldRef.current = field;
  const callbacksRef = useRef({
    onValueChange,
    onTimeChange,
    onListenEvent,
    defaultTime,
    value: shownValue,
  });
  callbacksRef.current = {
    onValueChange,
    onTimeChange,
    onListenEvent,
    defaultTime,
    value: shownValue,
  };

  useEffect(() => {
    if (isReadonlyBranch) return;
    let cancelled = false;
    void (async () => {
      const mod = await import("flatpickr");
      if (cancelled) return;
      const createFlatpickr = mod.default;
      const input = timeInputRef.current;
      if (!input || timeInputRef.current !== input) return;
      const initial = callbacksRef.current;
      const instance = createFlatpickr(input, {
        enableTime: true,
        noCalendar: true,
        dateFormat: "H:i",
        time_24hr: false,
        minuteIncrement: 1,
        defaultDate:
          initial.defaultTime ||
          (initial.value as string | Date | undefined),
        onChange: (_dates, dateStr) => {
          const currentField = fieldRef.current;
          const callbacks = callbacksRef.current;
          currentField.setValue(dateStr);
          callbacks.onValueChange?.(dateStr);
          const control = currentField.control;
          control?.setValue(dateStr);
          control?.markAsDirty();
          currentField.emitChange({ value: dateStr });
          callbacks.onListenEvent?.({
            name: "changeEvent",
            component: "DecafTimePicker",
            value: dateStr,
          });
          callbacks.onTimeChange?.(dateStr);
          callbacks.onListenEvent?.({
            name: "timeChangeEvent",
            component: "DecafTimePicker",
            value: dateStr,
          });
        },
      });
      if (cancelled) {
        instance.destroy();
        return;
      }
      flatpickrRef.current = instance;
    })();
    return () => {
      cancelled = true;
      const instance = flatpickrRef.current;
      flatpickrRef.current = null;
      instance?.destroy();
    };
  }, [isReadonlyBranch]);

  const handleClear = (
    event: React.MouseEvent<HTMLButtonElement>
  ): void => {
    if (isDisabled) return;
    field.handleClearValue(event.nativeEvent);
    onValueChange?.(undefined);
    flatpickrRef.current?.clear();
  };

  if (isReadonlyBranch) {
    return (
      <div className={`${resolvedTheme.readonlyGroup} dcf-time-picker-component`.trim()}>
        {label ? (
          <DecafLabel
            for={field.inputId}
            label={label}
            className={className}
          />
        ) : null}
        <div className={resolvedTheme.readonlyText}>
          <span>{shownValue ? String(shownValue) : "-"}</span>
        </div>
      </div>
    );
  }

  const groupClass = `${
    field.resolvedFormGroup
      ? resolvedTheme.group.form
      : resolvedTheme.group.standalone
  } dcf-time-picker-component`.trim();
  const inputClass = [
    field.elementClass,
    resolvedTheme.control,
    showClear ? resolvedTheme.controlClearable : "",
    darkClass,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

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
            ref={timeInputRef}
            id={field.inputId}
            name={field.resolvedFormGroup ? undefined : name}
            placeholder={placeholder ? translate(placeholder) : ""}
            className={inputClass}
            autoComplete="off"
            disabled={isDisabled}
            readOnly={readonly}
            aria-required={required ? "true" : undefined}
            aria-invalid={isError ? "true" : undefined}
            aria-describedby={describedBy}
          />
          {showClear ? (
            <button
              type="button"
              onClick={handleClear}
              className={resolvedTheme.clearButton}
              aria-label={translate("component.time_picker.clear")}
            >
              <DecafIcon
                name="x"
                size={18}
                className={resolvedTheme.clearIcon}
              />
            </button>
          ) : null}
          <span className={resolvedTheme.iconWrap}>
            <DecafIcon
              name="clock"
              size={18}
              className={resolvedTheme.icon}
            />
          </span>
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
