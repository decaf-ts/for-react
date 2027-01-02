/**
 * @module cron/components/cron-selector-field/DecafCronSelectorField
 * @description Cron schedule form field component module.
 * @summary Exposes {@link DecafCronSelectorField}, a CRUD form field wrapping
 * {@link DecafCronBuilder}: the schedule is required-by-default and, when `allowEmpty` is
 * set, the field renders an eye button that shows or hides the builder.
 */
import React, { useEffect, useRef, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { useRgxField } from "../../../lib/hooks/useRgxField.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { DecafButton } from "../../../lib/components/button/DecafButton.js";
import { DecafIcon } from "../../../lib/components/icon/DecafIcon.js";
import { DecafFieldError } from "../../../lib/components/form-elements/error-message/DecafFieldError.js";
import type { IFormFieldBaseProps } from "../../../lib/components/form-elements/form-field-props.js";
import { DecafCronBuilder } from "../cron-builder/DecafCronBuilder.js";
import type { ICronSelectorFieldTheme } from "./theme.js";
import { cronSelectorFieldTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafCronSelectorField}.
 * @summary Extends the shared form-field props with the reference cron inputs: `allowEmpty`,
 * `collapsable`, the builder hide flags, `compact`, `describeCron` (default `false`), `multiple`
 * (default `true`, overriding the base default), the theme override and the contract members
 * inherited from the for-angular base directive.
 * @interface DecafCronSelectorFieldProps
 * @memberOf module:for-react.cron
 */
export interface DecafCronSelectorFieldProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link cronSelectorFieldTheme}. */
  theme?: ThemeOverride<ICronSelectorFieldTheme>;
  /** @description Refresh state contract member retained for parity; default `false`. */
  refreshing?: boolean;
  /** @description Handler callback registry accepted for rendering-engine parity; default `{}`. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Event callback registry accepted for rendering-engine parity; default `{}`. */
  events?: Record<string, UIFunctionLike>;
  /** @description Renders the show-schedule button instead of showing the builder outright; default `false`. */
  allowEmpty?: boolean;
  /** @description Whether the builder can be collapsed behind the eye button; default `true`. */
  collapsable?: boolean;
  /** @description Forwards the hide-daily flag to the cron builder; default `false`. */
  hideDaily?: boolean;
  /** @description Forwards the hide-interval flag to the cron builder; default `false`. */
  hideInterval?: boolean;
  /** @description Forwards the hide-weekly flag to the cron builder; default `false`. */
  hideWeekly?: boolean;
  /** @description Forwards the hide-fields flag to the cron builder; default `false`. */
  hideFields?: boolean;
  /** @description Forwards the compact layout flag to the cron builder; default `false`. */
  compact?: boolean;
  /** @description Forwards the describe flag to the cron builder; defaults to `false` here. */
  describeCron?: boolean;
  /** @description Enables the accumulate-another-expression workflow of the builder; default `true`. */
  multiple?: boolean;
}

/**
 * @description Dynamic cron schedule form field adapter.
 * @summary Resolves its control, value and errors through `useRgxField`, renders the header
 * with the translated label, required mark and clear or eye toggle, and hosts the
 * {@link DecafCronBuilder} bound to the field. Required CREATE fields with no value seed
 * `defaultCron`; closing the builder keeps the value of required fields and clears optional
 * ones; READ, DELETE and `readonly` render the builder read-only with no header, toggle, clear
 * button or error element. Safe under `StrictMode` and on the server without `window`.
 * @param {DecafCronSelectorFieldProps} props - Field binding, cron flags, theme override and callbacks.
 * @returns {React.ReactElement} The rendered cron selector field.
 * @function DecafCronSelectorField
 * @memberOf module:for-react.cron
 * @example
 * ```tsx
 * <DecafCronSelectorField name="schedule" label="Schedule" required operation="create" />
 * ```
 */
export function DecafCronSelectorField(
  props: DecafCronSelectorFieldProps
): React.ReactElement {
  const {
    theme,
    operation = OperationKeys.CREATE,
    label,
    required = false,
    readonly = false,
    className = "",
    value,
    allowEmpty = false,
    collapsable = true,
    hideDaily = false,
    hideInterval = false,
    hideWeekly = false,
    hideFields = false,
    compact = false,
    describeCron = false,
    multiple = true,
    onValueChange,
  } = props;

  const field = useRgxField(props);
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<ICronSelectorFieldTheme>(
    cronSelectorFieldTheme,
    theme
  );

  const isReadOnlyOperation =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;

  const boundValue = field.control
    ? field.control.value
    : value !== undefined
      ? value
      : field.value;
  const normalizedValue =
    typeof boundValue === "string" ? boundValue : boundValue == null ? "" : String(boundValue);
  const hasCronValue = normalizedValue.trim().length > 0;
  const usesDefault = Boolean(required) && operation === OperationKeys.CREATE;
  const defaultCron = "0 9 * * *";
  const cronValue = hasCronValue ? normalizedValue : usesDefault ? defaultCron : "";
  const effectiveAllowEmpty = allowEmpty || !required;
  const showSelector = !effectiveAllowEmpty || hasCronValue;

  const [open, setOpen] = useState(() => {
    const initialReadOnly =
      operation === OperationKeys.READ ||
      operation === OperationKeys.DELETE ||
      readonly;
    const initialHasValue =
      typeof boundValue === "string"
        ? boundValue.trim().length > 0
        : boundValue != null && String(boundValue).trim().length > 0;
    const initialEffectiveAllowEmpty = allowEmpty || !required;
    return (
      initialReadOnly ||
      !collapsable ||
      (required ? !initialEffectiveAllowEmpty : initialHasValue)
    );
  });
  const [builderKey, setBuilderKey] = useState(0);
  const seededRef = useRef(false);

  const setValue = (next: string): void => {
    field.setValue(next);
    onValueChange?.(next);
  };

  const handleCronChange = (next: string): void => {
    if (!isReadOnlyOperation) {
      setValue(next);
    }
  };

  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    if (usesDefault && !hasCronValue) {
      handleCronChange(defaultCron);
    }
  }, []);

  const handleToggleVisibility = (): void => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (!nextOpen && effectiveAllowEmpty) {
      setValue(required ? cronValue : "");
    }
  };

  const clearValue = (): void => {
    setValue("");
    setBuilderKey((key) => key + 1);
  };

  const toggleLabel = !open
    ? "component.cron_selector.enable_schedule"
    : !required && hasCronValue
      ? "component.cron_selector.remove_schedule"
      : "component.cron_selector.close_schedule";

  const rootClass = `${resolvedTheme.field} ${operation} ${className}`.trim();
  const labelClass = collapsable
    ? resolvedTheme.label
    : `${resolvedTheme.label} ${resolvedTheme.labelFixed}`.trim();
  const errorText = field.errorMessage || field.getErrors() || "";

  return (
    <div
      className={rootClass}
      data-show-selector={showSelector ? "true" : "false"}
    >
      {!isReadOnlyOperation ? (
        <div className={resolvedTheme.header}>
          <span className={labelClass}>
            {translate(label ?? "")}
            {required ? (
              <>
                {" "}
                <span className={resolvedTheme.requiredMark}>*</span>
              </>
            ) : null}
          </span>
          {!required && hasCronValue ? (
            <DecafButton
              className="dcf-cron-selector-clear"
              fill="clear"
              size="small"
              ariaLabel={translate(
                "component.cron_selector.clear_schedule"
              )}
              onClick={clearValue}
            >
              <DecafIcon name="ti-trash" />
            </DecafButton>
          ) : collapsable && effectiveAllowEmpty ? (
            <DecafButton
              className="dcf-cron-selector-toggle"
              fill="clear"
              size="small"
              ariaLabel={translate(toggleLabel)}
              onClick={handleToggleVisibility}
            >
              <DecafIcon name={open ? "ti-eye-off" : "ti-eye"} />
            </DecafButton>
          ) : null}
        </div>
      ) : null}

      {open ? (
        <div className={resolvedTheme.body}>
          <DecafCronBuilder
            key={builderKey}
            label={label || ""}
            formControl={field.control}
            isReadOnlyOperation={isReadOnlyOperation}
            value={cronValue}
            describeCron={describeCron}
            disabled={isReadOnlyOperation}
            hideDaily={hideDaily}
            hideInterval={hideInterval}
            hideWeekly={hideWeekly}
            hideFields={hideFields}
            compact={compact}
            multiple={multiple}
            onChange={handleCronChange}
          />
        </div>
      ) : null}

      {!isReadOnlyOperation ? (
        <DecafFieldError error={errorText} errorId={field.errorDomId} />
      ) : null}
    </div>
  );
}
