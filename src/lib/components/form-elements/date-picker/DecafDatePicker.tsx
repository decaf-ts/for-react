/**
 * @module lib/components/form-elements/date-picker
 * @description Standalone date picker form element component based on Flatpickr.
 * @summary Exposes {@link DecafDatePicker}, a date selection input bound to the R03 field hook
 * and Flatpickr (lazily imported inside an effect) supporting single, multiple, range and time
 * modes, localized alt formats, typed invalid-text handling, the read-only branch, the clear
 * strip, the calendar icon and the shared label/error elements.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import type flatpickrType from "flatpickr";
import type { CustomLocale } from "flatpickr/dist/types/locale";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../engine/constants.js";
import { useCurrentLang, useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafLabel } from "../label/DecafLabel.js";
import { DecafFieldError } from "../error-message/DecafFieldError.js";
import {
  effectiveError,
  resolveDescribedBy,
  type IFormFieldBaseProps,
} from "../form-field-props.js";
import type { IDatePickerTheme } from "./theme.js";
import { datePickerTheme } from "./theme.js";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * @description Public props accepted by {@link DecafDatePicker}.
 * @summary Mirrors the for-angular date-picker inputs and defaults: every base field prop plus
 * the Flatpickr mode, the initial default date, the date-change callback and the theme override.
 * @interface DecafDatePickerProps
 * @memberOf module:for-react
 */
export interface DecafDatePickerProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link datePickerTheme}. */
  theme?: ThemeOverride<IDatePickerTheme>;
  /** @description Flatpickr selection mode; default `"single"`. */
  mode?: "single" | "multiple" | "range" | "time";
  /** @description Initial default date passed to Flatpickr; falls back to `value`. */
  defaultDate?: string | Date | string[] | Date[];
  /** @description Emits `{ selectedDates, dateStr, instance }` on a committed date. */
  onDateChange?: (detail: {
    selectedDates: Date[];
    dateStr: string;
    instance: flatpickrType.Instance;
  }) => void;
}

/**
 * @description Resolves the Flatpickr locale and display format of an app language.
 * @summary `pt`/`pt-*` loads the Portuguese locale chunk lazily and uses `d/m/Y`; every other
 * language uses the default locale and `m/d/Y`.
 * @param {string} language - Current application language tag.
 * @return {Promise<{ locale: "default" | CustomLocale; altFormat: string }>} The locale configuration.
 * @memberOf module:for-react
 */
async function resolveLocale(
  language: string
): Promise<{ locale: "default" | CustomLocale; altFormat: string }> {
  const tag = language.trim().replace("_", "-").toLowerCase();
  if (tag === "pt" || tag.startsWith("pt-")) {
    const mod = (await import("flatpickr/dist/l10n/pt")) as unknown as {
      Portuguese?: CustomLocale;
      default?: CustomLocale | { Portuguese?: CustomLocale };
    };
    const fallback = mod.default;
    const Portuguese =
      mod.Portuguese ??
      (fallback && typeof fallback === "object" && "Portuguese" in fallback
        ? fallback.Portuguese
        : (fallback as CustomLocale | undefined));
    return { locale: Portuguese ?? "default", altFormat: "d/m/Y" };
  }
  return { locale: "default", altFormat: "m/d/Y" };
}

/**
 * @description Standalone date picker component backed by Flatpickr.
 * @summary Renders the read-only branch for READ/DELETE operations or `readonly`, otherwise the
 * shared label, the input wrapped with the calendar icon and clear strip, the shared field error
 * and the translated hint. The effect lazily imports Flatpickr (never at module load) and
 * initializes it with the reference config, localized `altFormat`, typed invalid-text guard,
 * destroy on cleanup and re-application of locale/altFormat on language change. A committed
 * date writes value/onValueChange and the bound control (marking it dirty) and emits
 * `onChange`/`onDateChange`, both forwarded through `onListenEvent`.
 * @param {DecafDatePickerProps} props - Field binding, mode, default date and event props.
 * @returns {React.ReactElement} The rendered date picker.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafDatePicker name="dob" label="Date of birth" mode="single" />
 * ```
 */
export function DecafDatePicker(
  props: DecafDatePickerProps
): React.ReactElement {
  const {
    theme,
    mode = "single",
    defaultDate,
    onDateChange,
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
  const currentLang = useCurrentLang();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IDatePickerTheme>(
    datePickerTheme,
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

  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const visibleInputRef = useRef<HTMLInputElement | null>(null);
  const appliedTokensRef = useRef<string[]>([]);
  const flatpickrRef = useRef<flatpickrType.Instance | null>(null);
  const pendingTypedValueRef = useRef("");
  const applyingLocaleRef = useRef(false);
  const langRef = useRef(currentLang);
  langRef.current = currentLang;
  const fieldRef = useRef(field);
  fieldRef.current = field;
  const callbacksRef = useRef({
    onValueChange,
    onDateChange,
    onListenEvent,
    defaultDate,
    mode,
    value: shownValue,
  });
  callbacksRef.current = {
    onValueChange,
    onDateChange,
    onListenEvent,
    defaultDate,
    mode,
    value: shownValue,
  };
  const [readyVersion, setReadyVersion] = useState(0);

  useIsomorphicLayoutEffect(() => {
    if (isReadonlyBranch) return;
    let cancelled = false;
    let attachedVisible: HTMLInputElement | null = null;
    const onTypedInput = (event: Event): void => {
      pendingTypedValueRef.current = (
        event.target as HTMLInputElement
      ).value;
    };
    const onInvalidEnter = (event: KeyboardEvent): void => {
      const instance = flatpickrRef.current;
      if (
        event.key !== "Enter" ||
        !instance ||
        !pendingTypedValueRef.current
      ) {
        return;
      }
      try {
        if (
          instance.parseDate(
            pendingTypedValueRef.current,
            instance.config.altFormat
          )
        ) {
          return;
        }
      } catch {
        // Flatpickr throws for malformed input; keep the text visible.
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (instance.altInput) {
        instance.altInput.value = pendingTypedValueRef.current;
      }
    };

    void (async () => {
      const mod = await import("flatpickr");
      if (cancelled) return;
      const createFlatpickr = mod.default;
      let language = langRef.current;
      let locale = await resolveLocale(language);
      if (cancelled) return;
      if (langRef.current !== language) {
        language = langRef.current;
        locale = await resolveLocale(language);
        if (cancelled) return;
      }
      const input = dateInputRef.current;
      if (!input || dateInputRef.current !== input) return;
      const instance = createFlatpickr(input, {
        mode: callbacksRef.current.mode,
        static: true,
        monthSelectorType: "static",
        dateFormat: "Y-m-d",
        altInput: true,
        altFormat: locale.altFormat,
        allowInput: true,
        locale: locale.locale,
        defaultDate:
          callbacksRef.current.defaultDate ||
          (callbacksRef.current.value as
            | string
            | Date
            | string[]
            | Date[]
            | undefined),
        onChange: (selectedDates, dateStr, changedInstance) => {
          if (applyingLocaleRef.current) return;
          if (
            selectedDates.length === 0 &&
            pendingTypedValueRef.current
          ) {
            if (changedInstance.altInput) {
              changedInstance.altInput.value =
                pendingTypedValueRef.current;
            }
            return;
          }
          pendingTypedValueRef.current = "";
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
            component: "DecafDatePicker",
            value: dateStr,
          });
          const detail = { selectedDates, dateStr, instance: changedInstance };
          callbacks.onDateChange?.(detail);
          callbacks.onListenEvent?.({
            name: "dateChangeEvent",
            component: "DecafDatePicker",
            ...detail,
          });
        },
        onReady: (_dates, _dateStr, readyInstance) => {
          const visible =
            readyInstance.altInput ?? readyInstance.input;
          visibleInputRef.current = visible;
          attachedVisible = visible;
          visible?.addEventListener("input", onTypedInput);
          visible?.addEventListener("keydown", onInvalidEnter, true);
          setReadyVersion((version) => version + 1);
        },
        onClose: (_dates, _dateStr, closedInstance) => {
          if (
            pendingTypedValueRef.current &&
            closedInstance.selectedDates.length === 0 &&
            closedInstance.altInput
          ) {
            closedInstance.altInput.value =
              pendingTypedValueRef.current;
          }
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
      if (attachedVisible) {
        attachedVisible.removeEventListener("input", onTypedInput);
        attachedVisible.removeEventListener(
          "keydown",
          onInvalidEnter,
          true
        );
      }
      visibleInputRef.current = null;
      const instance = flatpickrRef.current;
      flatpickrRef.current = null;
      instance?.destroy();
    };
  }, [isReadonlyBranch]);

  useEffect(() => {
    const instance = flatpickrRef.current;
    if (!instance) return;
    let cancelled = false;
    void (async () => {
      const locale = await resolveLocale(currentLang);
      if (cancelled || flatpickrRef.current !== instance) return;
      applyingLocaleRef.current = true;
      try {
        instance.set(
          "locale",
          locale.locale as unknown as flatpickrType.Options.Options["locale"]
        );
        instance.set("altFormat", locale.altFormat);
        if (
          pendingTypedValueRef.current &&
          instance.altInput
        ) {
          instance.altInput.value = pendingTypedValueRef.current;
        }
        setReadyVersion((version) => version + 1);
      } finally {
        applyingLocaleRef.current = false;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentLang]);

  useIsomorphicLayoutEffect(() => {
    const original = dateInputRef.current;
    const visible = visibleInputRef.current;
    if (!original || !visible) return;
    visible.id = field.inputId;
    if (original.getAttribute("id")) original.removeAttribute("id");
    visible.placeholder = placeholder ? translate(placeholder) : "";
    visible.disabled = isDisabled;
    visible.readOnly = readonly;
    visible.removeAttribute("required");
    const attributes: Record<string, string | null> = {
      "aria-required": required ? "true" : null,
      "aria-invalid": isError ? "true" : null,
      "aria-describedby": describedBy ?? null,
      "aria-label": original.getAttribute("aria-label"),
      "aria-labelledby": original.getAttribute("aria-labelledby"),
      "aria-errormessage": original.getAttribute("aria-errormessage"),
    };
    for (const [attrName, attrValue] of Object.entries(attributes)) {
      if (attrValue) visible.setAttribute(attrName, attrValue);
      else visible.removeAttribute(attrName);
    }
    appliedTokensRef.current.forEach((token) => {
      visible.classList.remove(token);
    });
    const tokens = new Set<string>();
    for (const token of (original.className ?? "")
      .split(/\s+/)
      .filter(Boolean)) {
      tokens.add(token);
    }
    for (const token of resolvedTheme.control
      .split(/\s+/)
      .filter(Boolean)) {
      tokens.add(token);
    }
    if (showClear) tokens.add(resolvedTheme.controlClearable);
    if (darkClass) tokens.add(darkClass);
    tokens.forEach((token) => visible.classList.add(token));
    appliedTokensRef.current = Array.from(tokens);
  }, [
    readyVersion,
    field.inputId,
    placeholder,
    isDisabled,
    readonly,
    required,
    isError,
    describedBy,
    showClear,
    resolvedTheme,
    darkClass,
    translate,
  ]);

  const handleClear = (
    event: React.MouseEvent<HTMLButtonElement>
  ): void => {
    if (isDisabled) return;
    pendingTypedValueRef.current = "";
    field.handleClearValue(event.nativeEvent);
    onValueChange?.(undefined);
    flatpickrRef.current?.clear();
  };

  if (isReadonlyBranch) {
    return (
      <div className={`${resolvedTheme.readonlyGroup} dcf-date-picker-component`.trim()}>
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
  } dcf-date-picker-component`.trim();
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
            ref={dateInputRef}
            type="hidden"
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
              aria-label={translate("component.date_picker.clear")}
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
              name="calendar"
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
