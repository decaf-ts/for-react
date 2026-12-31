/**
 * @module lib/components/form-elements/range
 * @description Native range slider form element.
 * @summary Exposes {@link DecafRange}, a native `input[type="range"]` bound to the R3
 * selector field hook with a computed `--dcf-range-fill` gradient, the shared error/hint
 * contract and an optional live value readout.
 */
import React, { useEffect, useState } from "react";
import { useRgxSelectorField } from "../../../hooks/useRgxSelectorField.js";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import { labelTheme } from "../label/theme.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormSelectorFieldBaseProps,
} from "../form-field-props.js";
import type { IRangeTheme, RangeSize } from "./theme.js";
import { rangeTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafRange}.
 * @summary Mirrors the for-angular range inputs and defaults: every selector field prop plus
 * the theme override, the size preset, the readout switch and suffix, and the narrowed numeric
 * `min`, `max`, `step` and `value` bounds.
 * @interface DecafRangeProps
 * @memberOf module:for-react
 */
export interface DecafRangeProps
  extends Omit<
    IFormSelectorFieldBaseProps,
    "min" | "max" | "value" | "onValueChange"
  > {
  /** @description Consumer theme override merged one level deep over {@link rangeTheme}. */
  theme?: ThemeOverride<IRangeTheme>;
  /** @description Track height preset; default `default`. */
  size?: RangeSize;
  /** @description Renders the live value readout below the track; default `false`. */
  showValue?: boolean;
  /** @description Suffix appended verbatim to the readout value; default `""`. */
  valueSuffix?: string;
  /** @description Inclusive lower bound; default `0`. */
  min?: number;
  /** @description Inclusive upper bound; default `100`. */
  max?: number;
  /** @description Value increment; default `1`. */
  step?: number;
  /** @description Current numeric value; default `0`. */
  value?: number;
  /** @description Emits the next numeric value on input and change. */
  onValueChange?: (value: number) => void;
}

/**
 * @description Resolves the numeric thumb position drawn by the native range.
 * @summary Reads the bound control value when a control is attached, otherwise the local or
 * caller value (numeric strings parsed). An absent or non-numeric value falls back to the
 * midpoint `min + span / 2` without writing it anywhere, matching the browser thumb.
 * @param {unknown} raw - Raw value source.
 * @param {number} min - Inclusive lower bound.
 * @param {number} max - Inclusive upper bound.
 * @returns {number} The effective numeric thumb position.
 * @function resolveEffectiveValue
 * @memberOf module:for-react
 */
function resolveEffectiveValue(
  raw: unknown,
  min: number,
  max: number
): number {
  const span = max - min;
  const midpoint = min + (Number.isFinite(span) && span > 0 ? span / 2 : 0);
  const parsed =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && raw.trim() !== ""
        ? Number(raw)
        : Number.NaN;
  return Number.isFinite(parsed) ? parsed : midpoint;
}

/**
 * @description Computes the filled percentage of the range track.
 * @summary Returns `0%` while disabled or when the span is not positive, else the clamped
 * `(effectiveValue - min) / span * 100` percentage written to `--dcf-range-fill`.
 * @param {object} options - Effective value, bounds and disabled flag.
 * @returns {string} The CSS percentage length.
 * @function resolveFillPercent
 * @memberOf module:for-react
 */
function resolveFillPercent(options: {
  effectiveValue: number;
  min: number;
  max: number;
  disabled: boolean;
}): string {
  const { effectiveValue, min, max, disabled } = options;
  if (disabled) return "0%";
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) return "0%";
  const percent = ((effectiveValue - min) / span) * 100;
  return `${Math.min(100, Math.max(0, percent))}%`;
}

/**
 * @description Native range slider component.
 * @summary Renders the inline label (with required mark) or the translated fallback
 * `aria-label`, the native range input with `--dcf-range-fill`, the optional readout, the
 * standalone field error and the hint. The bound control drives the displayed value and is
 * never written during render. `disabled` or a disabled bound control disables the native
 * input, drops the fill and ignores edit events; the bound control stays caller-owned and is
 * never mutated.
 * @param {DecafRangeProps} props - Slider binding, bounds, readout, theme and event props.
 * @returns {React.ReactElement} The rendered range field.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafRange name="volume" label="Volume" min={0} max={100} step={5} showValue valueSuffix="%" />
 * ```
 */
export function DecafRange(props: DecafRangeProps): React.ReactElement {
  const {
    theme,
    className = "",
    label,
    required = false,
    disabled = false,
    name,
    size = "default",
    showValue = false,
    valueSuffix = "",
    min = 0,
    max = 100,
    step = 1,
    value,
    hint,
    helperText,
    error,
    formControl,
    ariaDescribedBy,
    enableDarkMode = true,
    onValueChange,
    onListenEvent,
  } = props;
  const field = useRgxSelectorField(props);
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IRangeTheme>(rangeTheme, theme);
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const hasValueProp = Object.prototype.hasOwnProperty.call(props, "value");
  const [localValue, setLocalValue] = useState<unknown>(
    hasValueProp ? value : 0
  );

  useEffect(() => {
    setLocalValue(hasValueProp ? value : 0);
  }, [value, hasValueProp]);

  const boundControl = field.control;
  const rawValue = boundControl ? boundControl.value : localValue;
  const effectiveValue = resolveEffectiveValue(rawValue, min, max);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const fillPercent = resolveFillPercent({
    effectiveValue,
    min,
    max,
    disabled: isDisabled,
  });
  const isError = effectiveError(error, field.error);
  const describedBy = resolveDescribedBy({
    callerIds: ariaDescribedBy,
    errorId: field.errorDomId,
    helperId: field.helperDomId,
    error: isError,
    inCrudField: field.inCrudField,
    hasControl: Boolean(formControl),
    hasHelper: Boolean(hint || helperText),
  });
  const stateClasses = isDisabled
    ? resolvedTheme.disabled
    : "cursor-pointer bg-gray-200 dark:bg-gray-700";
  const inputClasses = [
    "dcf-range-input",
    "w-full appearance-none rounded-full",
    resolvedTheme.size[size],
    stateClasses,
    resolvedTheme.focus,
    className,
    darkClass,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const inputValue =
    rawValue === null || rawValue === undefined ? "" : String(rawValue);

  const commit = (
    event: React.FormEvent<HTMLInputElement>
  ): { value: string; event: Event } => {
    const target = event.currentTarget;
    const next = target.valueAsNumber;
    setLocalValue(next);
    field.setValue(next);
    field.control?.markAsDirty();
    onValueChange?.(next);
    return { value: String(target.value), event: event.nativeEvent };
  };

  const handleInput = (event: React.FormEvent<HTMLInputElement>): void => {
    if (isDisabled) return;
    const detail = commit(event);
    field.emitInput(detail);
    onListenEvent?.({
      name: "inputEvent",
      component: "DecafRange",
      ...detail,
    });
  };

  const handleChange = (event: React.FormEvent<HTMLInputElement>): void => {
    if (isDisabled) return;
    const detail = commit(event);
    field.emitChange(detail);
    onListenEvent?.({
      name: "changeEvent",
      component: "DecafRange",
      ...detail,
    });
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitBlur(event.nativeEvent);
    onListenEvent?.({
      name: "blurEvent",
      component: "DecafRange",
      event: event.nativeEvent,
    });
  };

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>): void => {
    field.emitFocus(event.nativeEvent);
    onListenEvent?.({
      name: "focusEvent",
      component: "DecafRange",
      event: event.nativeEvent,
    });
  };

  return (
    <div className="space-y-1 dcf-range-component">
      {label ? (
        <label htmlFor={field.inputId} className={resolvedTheme.label}>
          {translate(label)}
          {required ? (
            <span className={labelTheme.requiredMark} aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <input
        id={field.inputId}
        name={name || undefined}
        type="range"
        min={min}
        max={max}
        step={step}
        value={inputValue}
        disabled={isDisabled}
        aria-label={
          label ? undefined : translate("component.range.aria_label")
        }
        aria-valuenow={effectiveValue}
        aria-invalid={isError ? true : undefined}
        aria-describedby={describedBy}
        className={inputClasses}
        style={
          { "--dcf-range-fill": fillPercent } as React.CSSProperties
        }
        onInput={handleInput}
        onChange={handleChange}
        onBlur={handleBlur}
        onFocus={handleFocus}
      />
      {showValue ? (
        <p
          className={resolvedTheme.feedback}
          data-testid="range-value"
          aria-hidden="true"
        >
          {localValue === null || localValue === undefined
            ? ""
            : String(localValue)}
          {valueSuffix}
        </p>
      ) : null}
      {isError && !field.inCrudField ? (
        <DecafFieldError
          error={field.getErrors() || field.errorMessage || ""}
          errorId={field.errorDomId}
        />
      ) : null}
      {hint || helperText ? (
        <p id={field.helperDomId}>{translate(hint || helperText || "")}</p>
      ) : null}
    </div>
  );
}
