/**
 * @module cron/components/cron-builder/DecafCronBuilder
 * @description Visual cron expression builder component module.
 * @summary Exposes {@link DecafCronBuilder}, a React 19 function component that assembles
 * standard five-field cron expressions from quick presets or raw fields, optionally
 * accumulating several semicolon-separated expressions and loading `cronstrue/i18n` only when
 * a description is needed.
 */
import React, { useEffect, useId, useRef, useState } from "react";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import type { SelectOption } from "../../../lib/hooks/useRgxSelectorField.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import {
  useCurrentLang,
  useTranslate,
} from "../../../lib/services/RgxContext.js";
import {
  copyToClipboard,
  isNumber,
  mergeTheme,
  type ThemeOverride,
} from "../../../lib/utils/helpers.js";
import { DecafButton } from "../../../lib/components/button/DecafButton.js";
import { DecafIcon } from "../../../lib/components/icon/DecafIcon.js";
import { DecafSelect } from "../../../lib/components/form-elements/select/DecafSelect.js";
import { DecafMultiSelect } from "../../../lib/components/form-elements/multi-select/DecafMultiSelect.js";
import { collapseHalfStep, expandHalfStep } from "./half-hour-step.js";
import {
  describeCronExpressions,
  describeCronSync,
  loadCronstrue,
  type CronstrueModule,
} from "./cronstrue-loader.js";
import type { CronFieldKey, ICronBuilderTheme } from "./theme.js";
import {
  CRON_FIELD_KEYS,
  DEFAULT_CRON,
  DEFAULT_FIELD_VALUES,
  cronBuilderTheme,
  parseIntervalValue,
} from "./theme.js";

/** @description Raw value of each cron field keyed by field identifier. */
type CronFieldValues = Record<CronFieldKey, string>;

/** @description Control-like structural shape accepted by the `formControl` prop. */
export interface CronBuilderFormControl {
  /** @description Writes the generated cron expression into the bound control. */
  setValue(value: unknown, options?: { emitEvent?: boolean }): void;
}

/**
 * @description Public props accepted by {@link DecafCronBuilder}.
 * @summary Keeps every for-angular input name, default and union; Angular model and output
 * bindings become callback props and `node.emit(...)`, the theme override merges one level
 * deep over {@link cronBuilderTheme}, and the component exposes no imperative ref handle.
 * @interface DecafCronBuilderProps
 * @memberOf module:for-react.cron
 */
export interface DecafCronBuilderProps {
  /** @description Engine node handle used to emit `changeEvent`; optional. */
  node?: IRgxNode;
  /** @description Consumer theme override merged one level deep over {@link cronBuilderTheme}. */
  theme?: ThemeOverride<ICronBuilderTheme>;
  /** @description Additional CSS class names appended to the root classes; default `""`. */
  className?: string;
  /** @description Stable identifier seeding the raw-field input ids; defaults to `dcf-cron-builder-<id>`. */
  uid?: string;
  /** @description Current locale contract member; descriptions resolve from the active translation language; default `""`. */
  locale?: string;
  /** @description Refresh state contract member retained for parity; default `false`. */
  refreshing?: boolean;
  /** @description Gates the dark palette class while the media service reports dark mode; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional explicit control mirror receiving every generated cron value. */
  formControl?: CronBuilderFormControl;
  /** @description Initial cron expression contract member; default `"0 9 * * *"`. */
  cron?: string;
  /** @description Optional label rendered by the read-only view; default `""`. */
  label?: string;
  /** @description Renders the read-only view instead of the editor; default `false`. */
  isReadOnlyOperation?: boolean;
  /** @description Raw cron fields rendered by the builder; defaults to all five in cron order. */
  fields?: CronFieldKey[];
  /** @description Initial cron value parsed into the raw fields; semicolon values accumulate when `multiple` is set; default `"0 9 * * *"`. */
  value?: string;
  /** @description Whether the generated schedule is described in natural language; default `true`. */
  describeCron?: boolean;
  /** @description Disables every control of the builder; default `false`. */
  disabled?: boolean;
  /** @description Hides the daily-at preset; default `false`. */
  hideDaily?: boolean;
  /** @description Hides the every-minutes and stepped-hour presets; default `false`. */
  hideInterval?: boolean;
  /** @description Hides the weekdays preset; default `false`. */
  hideWeekly?: boolean;
  /** @description Enables the accumulate-another-expression workflow; default `false`. */
  multiple?: boolean;
  /** @description Hides the five raw cron fields; default `false`. */
  hideFields?: boolean;
  /** @description Renders the compact intake-schedule layout; default `false`. */
  compact?: boolean;
  /** @description Initial rendered schedule text contract member; default `""`. */
  displayedSchedule?: string;
  /** @description Handler callback registry accepted for rendering-engine parity; default `{}`. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Event callback registry accepted for rendering-engine parity; default `{}`. */
  events?: Record<string, UIFunctionLike>;
  /** @description Called with the generated cron expression after every internal change (`changeEvent` output). */
  onChange?: (value: string) => void;
  /** @description Called with the next `value` model after every internal change. */
  onValueChange?: (value: string) => void;
  /** @description Called when the rendered schedule text changes. */
  onDisplayedScheduleChange?: (value: string) => void;
  /** @description Accepted for model parity and not invoked by this component. */
  onLocaleChange?: (locale: string) => void;
  /** @description Accepted for model parity and not invoked by this component. */
  onRefreshingChange?: (refreshing: boolean) => void;
  /** @description Accepted for model parity and not invoked by this component. */
  onListen?: (event: unknown) => void;
}

/** @description Empty raw field map used by the blank state. */
const EMPTY_FIELD_VALUES: CronFieldValues = {
  minute: "",
  hour: "",
  day: "",
  month: "",
  weekday: "",
};

/**
 * @description Builds the bare cron expression from the five raw fields.
 * @summary Returns `""` when minute and hour are both empty (no time means no schedule), else
 * fills blank fields with `*`, joins them and expands half-hour steps.
 * @param {CronFieldValues} fields - Raw field values.
 * @return {string} The current cron expression, or `""`.
 * @function fieldsToCron
 */
function fieldsToCron(fields: CronFieldValues): string {
  return !fields.minute && !fields.hour
    ? ""
    : expandHalfStep(
        CRON_FIELD_KEYS.map((key) => fields[key] || "*").join(" ")
      );
}

/**
 * @description Parses an incoming cron value into raw fields and accumulated expressions.
 * @summary An explicitly empty value yields the blank state with every field empty; otherwise
 * the value collapses half-hour steps, splits semicolon segments when `multiple` is enabled and
 * fills the grid from the last five-part expression.
 * @param {string} value - Incoming cron value.
 * @param {boolean} multiple - Whether semicolon accumulation is enabled.
 * @return {{ fields: CronFieldValues; accumulated: string[]; blank: boolean }} The parsed state.
 * @function parseInitialValue
 */
function parseInitialValue(
  value: string,
  multiple: boolean
): { fields: CronFieldValues; accumulated: string[]; blank: boolean } {
  if (value === "") {
    return { fields: { ...EMPTY_FIELD_VALUES }, accumulated: [], blank: true };
  }
  const stored = (value || DEFAULT_CRON).trim();
  const raw = collapseHalfStep(stored) ?? stored;
  const segments = multiple
    ? raw
        .split(";")
        .map((segment) => segment.trim())
        .filter(Boolean)
    : [raw];
  const last = segments.pop() || DEFAULT_CRON;
  const parts = last.split(/\s+/);
  if (parts.length !== 5) {
    return {
      fields: { ...DEFAULT_FIELD_VALUES },
      accumulated: segments,
      blank: false,
    };
  }
  const fields = CRON_FIELD_KEYS.reduce(
    (acc, key, index) => ({ ...acc, [key]: parts[index] || "*" }),
    {} as CronFieldValues
  );
  return { fields, accumulated: segments, blank: false };
}

/**
 * @description Normalizes the every-N-minutes preset input.
 * @summary `NaN` falls back to `0`; every other number, including `0`, passes through.
 * @param {number} minutes - Requested interval in minutes.
 * @return {number} The normalized interval.
 * @function normalizeEveryMinutes
 * @memberOf module:for-react.cron
 */
export function normalizeEveryMinutes(minutes: number): number {
  return Number.isNaN(minutes) ? 0 : minutes;
}

/**
 * @description Visual cron expression builder.
 * @summary Renders quick presets (every N minutes, stepped hour, daily-at hour, weekday
 * selection and monthly), the five raw cron fields and a result block carrying the current
 * expression, a copy-to-clipboard action and an optional natural-language description. With
 * `multiple` enabled the builder accumulates every confirmed expression into a semicolon-joined
 * value. Descriptions load `cronstrue/i18n` on demand and re-render when the active language
 * changes. Safe under `StrictMode` and on the server without `window`.
 * @param {DecafCronBuilderProps} props - Initial value, flags, theme override, callbacks and node handle.
 * @returns {React.ReactElement} The rendered builder.
 * @function DecafCronBuilder
 * @memberOf module:for-react.cron
 * @example
 * ```tsx
 * <DecafCronBuilder value="0 9 * * *" onChange={setCron} />
 * ```
 */
export function DecafCronBuilder(
  props: DecafCronBuilderProps
): React.ReactElement {
  const {
    node,
    theme,
    className = "",
    uid,
    enableDarkMode = true,
    formControl,
    label = "",
    isReadOnlyOperation = false,
    fields = CRON_FIELD_KEYS,
    value = DEFAULT_CRON,
    describeCron = true,
    disabled = false,
    hideDaily = false,
    hideInterval = false,
    hideWeekly = false,
    multiple = false,
    hideFields = false,
    compact = false,
    displayedSchedule = "",
    onChange,
    onValueChange,
    onDisplayedScheduleChange,
  } = props;

  const translate = useTranslate();
  const lang = useCurrentLang();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ICronBuilderTheme>(cronBuilderTheme, theme);
  const reactUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid || `dcf-cron-builder-${reactUid}`;
  const resolvedFields = fields ?? CRON_FIELD_KEYS;

  const [initial] = useState(() => parseInitialValue(value, multiple));
  const [fieldValues, setFieldValues] = useState<CronFieldValues>(
    initial.fields
  );
  const [accumulatedCrons, setAccumulatedCrons] = useState<string[]>(
    initial.accumulated
  );
  const [internalValue, setInternalValue] = useState(value);
  const [displayed, setDisplayed] = useState(displayedSchedule);
  const [copied, setCopied] = useState(false);
  const [cronstrueModule, setCronstrueModule] = useState<
    CronstrueModule | undefined
  >(undefined);
  const [, setEveryMinutesValue] = useState(() =>
    parseIntervalValue(DEFAULT_FIELD_VALUES.minute)
  );
  const [, setDailyAtHourValue] = useState(() =>
    parseIntervalValue(DEFAULT_FIELD_VALUES.hour)
  );

  const blankRef = useRef(initial.blank);
  const fieldsRef = useRef(fieldValues);
  const accumulatedRef = useRef(accumulatedCrons);
  const internalValueRef = useRef(internalValue);
  const multipleRef = useRef(multiple);
  const langRef = useRef(lang);
  const unmountedRef = useRef(false);
  const scheduleRequestId = useRef(0);
  const previousValueProp = useRef(value);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const currentCron = fieldsToCron(fieldValues);
  const currentCronRef = useRef(currentCron);
  fieldsRef.current = fieldValues;
  accumulatedRef.current = accumulatedCrons;
  internalValueRef.current = internalValue;
  multipleRef.current = multiple;
  langRef.current = lang;
  currentCronRef.current = currentCron;

  const weekdays: SelectOption[] = [
    { text: "date.weekdays.sunday", value: "0" },
    { text: "date.weekdays.monday", value: "1" },
    { text: "date.weekdays.tuesday", value: "2" },
    { text: "date.weekdays.wednesday", value: "3" },
    { text: "date.weekdays.thursday", value: "4" },
    { text: "date.weekdays.friday", value: "5" },
    { text: "date.weekdays.saturday", value: "6" },
  ];
  const hourOptions: SelectOption[] = Array.from(
    { length: 24 },
    (_, index) => ({
      text: String(index).padStart(2, "0") + ":00",
      value: String(index),
    })
  );

  const setDisplayedValue = (next: string): void => {
    setDisplayed(next);
    onDisplayedScheduleChange?.(next);
  };

  const refresh = async (cron: string, language: string): Promise<void> => {
    const requestId = ++scheduleRequestId.current;
    if (!describeCron) {
      setDisplayedValue(cron);
      return;
    }
    try {
      const translated = await describeCronExpressions(cron, language);
      if (unmountedRef.current || requestId !== scheduleRequestId.current)
        return;
      setDisplayedValue(translated);
    } catch (error: unknown) {
      if (unmountedRef.current || requestId !== scheduleRequestId.current)
        return;
      console.error((error as Error)?.message || String(error));
      setDisplayedValue(cron);
    }
  };

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      if (copiedTimerRef.current !== undefined) {
        clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    void refresh(currentCronRef.current, lang);
  }, [lang, describeCron]);

  useEffect(() => {
    const needsModule =
      (isReadOnlyOperation && describeCron && internalValue !== "") ||
      (multiple && accumulatedCrons.length > 0);
    if (!needsModule || cronstrueModule) return;
    let cancelled = false;
    void loadCronstrue()
      .then((module) => {
        if (!cancelled && !unmountedRef.current) setCronstrueModule(module);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [
    isReadOnlyOperation,
    describeCron,
    internalValue,
    multiple,
    accumulatedCrons.length,
    cronstrueModule,
  ]);

  useEffect(() => {
    const previous = previousValueProp.current;
    previousValueProp.current = value;
    if (previous === value) return;
    if (value === internalValueRef.current) return;
    const parsed = parseInitialValue(value, multipleRef.current);
    blankRef.current = parsed.blank;
    fieldsRef.current = parsed.fields;
    accumulatedRef.current = parsed.accumulated;
    internalValueRef.current = value;
    setFieldValues(parsed.fields);
    setAccumulatedCrons(parsed.accumulated);
    setInternalValue(value);
    void refresh(fieldsToCron(parsed.fields), langRef.current);
  }, [value]);

  const commit = (
    nextFields: CronFieldValues,
    nextAccumulated: string[]
  ): void => {
    if (disabled) return;
    let fieldsToCommit = nextFields;
    if (blankRef.current) {
      if (CRON_FIELD_KEYS.every((key) => !fieldsToCommit[key])) return;
      const defaults = DEFAULT_CRON.split(" ");
      fieldsToCommit = { ...fieldsToCommit };
      CRON_FIELD_KEYS.forEach((key, index) => {
        if (!fieldsToCommit[key]) fieldsToCommit[key] = defaults[index];
      });
      blankRef.current = false;
    }
    fieldsRef.current = fieldsToCommit;
    accumulatedRef.current = nextAccumulated;
    setFieldValues(fieldsToCommit);
    setAccumulatedCrons(nextAccumulated);
    const current = fieldsToCron(fieldsToCommit);
    const cron =
      multiple && nextAccumulated.length
        ? (nextAccumulated.includes(current)
            ? nextAccumulated
            : [...nextAccumulated, current]
          ).join(";")
        : current;
    internalValueRef.current = cron;
    setInternalValue(cron);
    onValueChange?.(cron);
    formControl?.setValue(cron, { emitEvent: true });
    onChange?.(cron);
    node?.emit("changeEvent", cron);
    void refresh(current, langRef.current);
  };

  const patchFields = (partial: Partial<CronFieldValues>): void => {
    if (disabled) return;
    const next = { ...fieldsRef.current, ...partial };
    commit(next, accumulatedRef.current);
  };

  const setFieldValue = (key: CronFieldKey, raw: string): void => {
    if (disabled) return;
    const next = { ...fieldsRef.current, [key]: raw.trim() || "*" };
    commit(next, accumulatedRef.current);
  };

  const toBase = (current: string): number => {
    const half = current.match(/^\*\/(\d+\.5)$/);
    if (half) return Number(half[1]);
    const digits = current.replace(/\D/g, "");
    return digits === "" ? -1 : Number(digits);
  };

  const fromBase = (base: number): string => (base < 0 ? "*" : String(base));

  const patchValue = (
    key: CronFieldKey,
    every: boolean = false,
    raw: string
  ): void => {
    let next = raw;
    if (!every && next !== "*") {
      next = next.replace(/\D/g, "");
    }
    next = !["*", "0", 0].includes(next) && every ? `*/${next}` : String(next);
    patchFields({ [key]: next });
  };

  const isEvery = (key: CronFieldKey): boolean =>
    fieldValues[key].startsWith("*/");

  const stepValue = (key: CronFieldKey): string =>
    isEvery(key) ? fieldValues[key].slice(2) : "";

  const incrementTime = (key: CronFieldKey, every: boolean = false): void => {
    const max = key === "hour" ? 23 : 59;
    const base = toBase(fieldsRef.current[key]);
    const next = Math.min(max, base + 1);
    patchValue(key, every, fromBase(next));
  };

  const decrementTime = (key: CronFieldKey, every: boolean = false): void => {
    const base = toBase(fieldsRef.current[key]);
    const next = Math.max(-1, base - 1);
    patchValue(key, every, fromBase(next));
  };

  const timeFallback = (): Partial<CronFieldValues> => {
    if (fieldsRef.current.hour) return {};
    const [minute, hour] = DEFAULT_CRON.split(" ");
    return { minute, hour };
  };

  const applyEveryMinutes = (minutes: number): void => {
    const resolved = normalizeEveryMinutes(minutes);
    setEveryMinutesValue(resolved);
    patchFields({
      minute: `*/${resolved}`,
      hour: "*",
      day: "*",
      month: "*",
      weekday: "*",
    });
  };

  const applyDailyAt = (hour: number): void => {
    setDailyAtHourValue(hour);
    patchFields({
      minute: "0",
      hour: `${hour}`,
      day: "*",
      month: "*",
      weekday: "*",
    });
  };

  const applyAt = (hour: string | number): void => {
    if (!compact) return applyDailyAt(Number(hour));
    patchFields({ minute: "0", hour: String(hour) });
  };

  const clearAt = (): void => {
    const keepDays = isEvery("day");
    patchFields({
      minute: "",
      hour: "",
      ...(!keepDays && { day: "", month: "", weekday: "" }),
    });
  };

  const applyStep = (key: CronFieldKey, raw: string | number): void => {
    const typed = Number.parseFloat(String(raw).replace(",", ".")) || 0;
    const step =
      key === "hour"
        ? Math.min(Math.round(typed * 2) / 2, 23.5)
        : Math.min(Math.trunc(typed), key === "day" ? 31 : 59);
    if (step <= 0) return;
    if (key === "minute") return applyEveryMinutes(step);
    patchFields(
      key === "day"
        ? { ...timeFallback(), day: `*/${step}`, weekday: "*" }
        : { minute: "0", hour: `*/${step}` }
    );
  };

  const toggleEvery = (key: CronFieldKey): void => {
    if (isEvery(key)) {
      return patchValue(
        key,
        false,
        String(Math.trunc(Number(stepValue(key))))
      );
    }
    if (key === "day" && !fieldsRef.current.hour) {
      patchFields(timeFallback());
    }
    const current = fieldsRef.current[key];
    if (isNumber(current) && Number(current) >= 1) {
      patchValue(key, true, current);
    }
  };

  const handleSelectionPreset = (
    selection: (string | number)[],
    key: CronFieldKey
  ): void => {
    if (selection.length === 1 && selection.includes("all")) {
      setFieldValue(key, "*");
      return;
    }
    setFieldValue(
      key,
      selection.map((entry) => String(entry)).join(",")
    );
  };

  const handleDailyAtPreset = (
    selection: string | number | (string | number)[] | undefined
  ): void => {
    const raw = Array.isArray(selection) ? selection[0] : selection;
    applyAt(Number(raw ?? 0));
  };

  const applyMonthly = (): void => {
    patchFields({
      minute: "0",
      hour: "0",
      day: "1",
      month: "*",
      weekday: "*",
    });
  };

  const isPresetHidden = (
    preset: "minutes" | "hour" | "daily" | "weekdays" | "monthly"
  ): boolean => {
    if (preset === "minutes" || preset === "hour") return hideInterval;
    if (preset === "daily") return hideDaily;
    if (preset === "weekdays") return hideWeekly;
    return false;
  };

  const handleCopyToClipboard = async (): Promise<void> => {
    try {
      await copyToClipboard(currentCronRef.current);
      setCopied(true);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 1500);
    } catch (error: unknown) {
      console.error((error as Error)?.message || String(error));
    }
  };

  const handleAddAnother = (): void => {
    if (!multiple || disabled) return;
    const cron = currentCronRef.current;
    if (!cron || accumulatedRef.current.includes(cron)) return;
    const nextAccumulated = [...accumulatedRef.current, cron];
    setEveryMinutesValue(parseIntervalValue(DEFAULT_FIELD_VALUES.minute));
    setDailyAtHourValue(parseIntervalValue(DEFAULT_FIELD_VALUES.hour));
    commit({ ...DEFAULT_FIELD_VALUES }, nextAccumulated);
  };

  const handleRemoveAccumulated = (index: number): void => {
    const nextAccumulated = accumulatedRef.current.filter(
      (_, current) => current !== index
    );
    commit({ ...fieldsRef.current }, nextAccumulated);
  };

  const describeAccumulatedCron = (cron: string): string => {
    if (!cronstrueModule) return cron;
    return describeCronSync(cronstrueModule, cron, lang);
  };

  const describeValue = (): string =>
    internalValue
      .split(";")
      .map((expression) => expression.trim())
      .filter(Boolean)
      .map((expression) => describeAccumulatedCron(expression))
      .join("; ");

  const rootClass = [
    resolvedTheme.root,
    !isReadOnlyOperation && disabled ? resolvedTheme.rootDisabled : "",
    compact ? "dcf-cron-builder-compact" : "",
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const currentAtValue = (() => {
    const { minute, hour } = fieldValues;
    return minute === "0" && /^\d+$/.test(hour) ? hour : null;
  })();

  return (
    <div className={rootClass} role="group">
      {isReadOnlyOperation ? (
        <div className={resolvedTheme.readonlyGroup}>
          <span className={resolvedTheme.readonlyLabel}>
            {translate(label)}
          </span>
          <code className={resolvedTheme.readonlyCode}>
            {internalValue || "-"}
          </code>
          {describeCron && internalValue ? (
            <p className={resolvedTheme.readonlyDescription}>
              {describeValue()}
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <div className="dcf-cron-builder-presets">
            {!compact ? (
              <p className={resolvedTheme.presetsTitle}>
                {translate("component.cron_builder.quick_presets")}
              </p>
            ) : null}
            <div className={resolvedTheme.presetsGrid}>
              {resolvedFields.map((field) => {
                const fieldValue = fieldValues[field];
                const every = fieldValue.startsWith("*/");
                const step = every ? fieldValue.slice(2) : "";
                const cardClass = compact
                  ? resolvedTheme.presetCardCompact
                  : resolvedTheme.presetCard;
                return (
                  <React.Fragment key={field}>
                    {(field === "hour" ||
                      field === (compact ? "day" : "minute")) &&
                    !isPresetHidden(field === "minute" ? "minutes" : "hour") ? (
                      <div className={cardClass}>
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            aria-pressed={every}
                            className={
                              every
                                ? resolvedTheme.everyToggleActive
                                : resolvedTheme.everyToggle
                            }
                            onClick={() => toggleEvery(field)}
                          >
                            {translate("component.cron_builder.every")}
                          </button>
                          <span className={resolvedTheme.presetHint}>
                            {translate(
                              `component.cron_builder.${field === "day" ? "days" : field}`
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode={
                              field === "hour" ? "decimal" : "numeric"
                            }
                            pattern={
                              field === "hour" ? "[0-9.,]+" : "[0-9]+"
                            }
                            maxLength={field === "hour" ? 4 : 2}
                            className={resolvedTheme.presetInput}
                            value={step}
                            disabled={disabled}
                            aria-label={translate(
                              `component.cron_builder.step_value.${field}`
                            )}
                            onChange={(event) =>
                              applyStep(field, event.target.value)
                            }
                            onKeyDown={(event) => {
                              if (event.key === "ArrowUp") {
                                event.preventDefault();
                                incrementTime(field, every);
                              } else if (event.key === "ArrowDown") {
                                event.preventDefault();
                                decrementTime(field, every);
                              }
                            }}
                          />
                          <div className={resolvedTheme.stepper}>
                            <button
                              type="button"
                              className={resolvedTheme.stepperButton}
                              disabled={disabled}
                              aria-label={translate(
                                "component.cron_builder.increment"
                              )}
                              onClick={() => incrementTime(field, every)}
                            >
                              <DecafIcon name="ti-chevron-up" size={14} />
                            </button>
                            <button
                              type="button"
                              className={resolvedTheme.stepperButton}
                              disabled={disabled}
                              aria-label={translate(
                                "component.cron_builder.decrement"
                              )}
                              onClick={() => decrementTime(field, every)}
                            >
                              <DecafIcon name="ti-chevron-down" size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {field === (compact ? "minute" : "day") &&
                    !isPresetHidden("daily") ? (
                      <div className={cardClass}>
                        <span className={resolvedTheme.presetHint}>
                          {translate(
                            compact
                              ? "component.cron_builder.at"
                              : "component.cron_builder.daily_at"
                          )}
                        </span>
                        <div className="flex items-center gap-2">
                          <DecafSelect
                            className="min-w-0 flex-1"
                            options={hourOptions}
                            value={currentAtValue ?? ""}
                            disabled={disabled}
                            onValueChange={(next) =>
                              handleDailyAtPreset(
                                next as string | number | undefined
                              )
                            }
                          />
                          {currentAtValue !== null ? (
                            <DecafButton
                              fill="clear"
                              size="small"
                              disabled={disabled}
                              ariaLabel={translate(
                                "component.cron_builder.clear_at"
                              )}
                              onClick={clearAt}
                            >
                              <DecafIcon name="ti-x" size={16} />
                            </DecafButton>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {field === "weekday" &&
                    !compact &&
                    !isPresetHidden("weekdays") ? (
                      <div className={cardClass}>
                        <span className={resolvedTheme.presetHint}>
                          {translate(
                            "component.cron_builder.weekdays_preset"
                          )}
                        </span>
                        <div className="flex items-center gap-2">
                          <DecafButton
                            size="small"
                            fill={fieldValue === "*" ? "solid" : "clear"}
                            disabled={disabled}
                            onClick={() =>
                              handleSelectionPreset(["all"], field)
                            }
                          >
                            {translate("component.cron_builder.all")}
                          </DecafButton>
                          <DecafMultiSelect
                            className="min-w-0 flex-1"
                            options={weekdays}
                            disabled={disabled}
                            onSelectionChange={(selection) =>
                              handleSelectionPreset(selection, field)
                            }
                          />
                        </div>
                      </div>
                    ) : null}

                    {field === "month" && !compact ? (
                      <div className={cardClass}>
                        <div className="flex flex-1 items-center justify-center">
                          <DecafButton
                            fill="clear"
                            size="small"
                            disabled={disabled}
                            onClick={applyMonthly}
                          >
                            {translate("component.cron_builder.monthly")}
                          </DecafButton>
                        </div>
                      </div>
                    ) : null}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {!hideFields ? (
            <div className={resolvedTheme.fieldsGrid}>
              {resolvedFields.map((field) => (
                <div key={field} className="flex flex-col gap-1">
                  <label
                    className={resolvedTheme.fieldLabel}
                    htmlFor={`cron-builder-${field}-${resolvedUid}`}
                  >
                    {translate(`component.cron_builder.fields.${field}`)}
                  </label>
                  <input
                    id={`cron-builder-${field}-${resolvedUid}`}
                    type="text"
                    className={resolvedTheme.fieldInput}
                    value={fieldValues[field]}
                    disabled={disabled}
                    onChange={(event) =>
                      setFieldValue(field, event.target.value)
                    }
                  />
                </div>
              ))}
            </div>
          ) : null}

          <div className={resolvedTheme.resultBlock} aria-live="polite">
            <div className={resolvedTheme.expressionRow}>
              <code className={resolvedTheme.expressionCode}>
                {currentCron || "-"}
              </code>
              <DecafButton
                fill="outline"
                size="small"
                color={copied ? "primary" : "medium"}
                disabled={!currentCron}
                onClick={() => void handleCopyToClipboard()}
              >
                <DecafIcon
                  name={copied ? "ti-clipboard-check" : "ti-clipboard-copy"}
                  size={16}
                />
                <span className="ml-1">
                  {translate(
                    copied
                      ? "component.cron_builder.copied"
                      : "component.cron_builder.copy"
                  )}
                </span>
              </DecafButton>
            </div>
            {describeCron ? (
              <p className={resolvedTheme.description}>{displayed}</p>
            ) : null}
          </div>

          {multiple ? (
            <div className="flex flex-col gap-2">
              {accumulatedCrons.length ? (
                <div className={resolvedTheme.accumulatedList}>
                  {accumulatedCrons.map((cron, index) => (
                    <div
                      key={`${index}-${cron}`}
                      className={resolvedTheme.accumulatedRow}
                    >
                      <span className={resolvedTheme.accumulatedIconWrap}>
                        <DecafIcon name="ti-clock-2" size={16} />
                      </span>
                      <code className={resolvedTheme.readonlyCode}>{cron}</code>
                      <div className={resolvedTheme.accumulatedControls}>
                        <span className={resolvedTheme.accumulatedReadable}>
                          {describeAccumulatedCron(cron)}
                        </span>
                        <DecafButton
                          fill="clear"
                          size="small"
                          color="danger"
                          disabled={disabled}
                          onClick={() => handleRemoveAccumulated(index)}
                        >
                          <DecafIcon name="ti-trash" size={16} />
                          <span className="ml-1">
                            {translate("component.cron_selector.remove")}
                          </span>
                        </DecafButton>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
              <div>
                <DecafButton
                  fill="clear"
                  disabled={disabled}
                  onClick={handleAddAnother}
                >
                  {translate("component.cron_builder.add_another")}
                </DecafButton>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
