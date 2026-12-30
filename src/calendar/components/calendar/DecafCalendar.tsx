/**
 * @module calendar/components/calendar
 * @description Controlled month-grid calendar component.
 * @summary Exposes {@link DecafCalendar}, a React 19 function component that renders the
 * reference own-grid calendar: a fixed six-week grid of day buttons, single or range
 * selection, disabled bounds and callback, roving tab stop, keyboard date movement, event
 * markers, `Intl` labels, translated defaults, dark palette and explicit node/event bridge.
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useCurrentLang, useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import type {
  CalendarDay,
  CalendarEvent,
  CalendarMonthChangeEvent,
  CalendarMonthDirection,
  CalendarRangeSelectionEvent,
  CalendarSelectedRange,
  CalendarSelectionEvent,
  CalendarSelectionMode,
  CalendarWeekday,
  ICalendarTheme,
} from "./theme.js";
import { calendarTheme } from "./theme.js";
import {
  addDaysToDateKey,
  buildMonthGrid,
  compareDateKeys,
  formatDayLabel,
  formatMonthTitle,
  normalizeDateKey,
  normalizeYearMonth,
  parseDateKey,
  toDateKey,
  weekdayIndexOf,
  weekdayLabels,
} from "../../calendar.utils.js";

const MAX_EVENT_MARKERS = 3;
const MAX_KEYBOARD_ATTEMPTS = 42;

/**
 * @description Props accepted by {@link DecafCalendar}.
 * @summary Keeps the for-angular calendar input names and defaults. Angular outputs become
 * the {@link onDateSelected}, {@link onRangeSelected}, {@link onMonthNavigate} and
 * {@link onSelectedRangeChange} callbacks plus `node.emit` with the original event names.
 * `year`, `month`, `selectedDate`, `selectedRange` and `calendarEvents` are controlled props.
 * @typeParam T - Host payload type carried in {@link CalendarEvent.data}.
 * @memberOf module:for-react.calendar
 */
export interface DecafCalendarProps<T = unknown> {
  /** @description Consumer theme override merged one level deep over {@link calendarTheme}. */
  theme?: ThemeOverride<ICalendarTheme>;
  /** @description Optional engine node handle; events are also emitted through `node.emit`. */
  node?: IRgxNode;
  /** @description Calendar year to render; defaults to the current year. */
  year?: number;
  /** @description Calendar month to render, 1-based; out-of-range values roll into adjacent years. Defaults to the current month. */
  month?: number;
  /** @description Selected local date key (`YYYY-MM-DD`) in single mode, or `null`. Default `null`. */
  selectedDate?: string | null;
  /** @description Controlled `{ start, end }` date keys in range mode; `end` stays `null` while the range is open. Default `null`. */
  selectedRange?: CalendarSelectedRange | null;
  /** @description Select one date or a start/end range. Default `'single'`. */
  selectionMode?: CalendarSelectionMode;
  /** @description Callback returning `true` disables that local date key. Default `null`. */
  isDateDisabled?: ((date: string) => boolean) | null;
  /** @description Inclusive earliest selectable local date key. Default `null`. */
  minDate?: string | null;
  /** @description Inclusive latest selectable local date key. Default `null`. */
  maxDate?: string | null;
  /** @description Events and markers projected onto dates; invalid date keys are ignored. Default `[]`. */
  calendarEvents?: readonly CalendarEvent<T>[];
  /** @description Local date considered today (`YYYY-MM-DD`); defaults to the host clock. */
  today?: string | null;
  /** @description BCP 47 locale used for month and weekday names; empty follows the app language. Default `''`. */
  locale?: string;
  /** @description First column of the week grid (`0` Sunday, `1` Monday). Default `1`. */
  firstDayOfWeek?: CalendarWeekday;
  /** @description Accessible name of the calendar region; empty uses the translated default. Default `''`. */
  label?: string;
  /** @description Accessible name of the previous-month button; empty uses the translated default. Default `''`. */
  previousMonthLabel?: string;
  /** @description Accessible name of the next-month button; empty uses the translated default. Default `''`. */
  nextMonthLabel?: string;
  /** @description Visible label of the today button; empty uses the translated default. Default `''`. */
  todayLabel?: string;
  /** @description Optional prefix for rendered ids; otherwise `uid` is used. Default `''`. */
  instanceId?: string;
  /** @description Extra classes joined to the theme root. Default `''`. */
  className?: string;
  /** @description Stable instance id fallback; defaults to a `useId` value. */
  uid?: string;
  /** @description Refresh-state flag shared with other Decaf components. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the dark palette signal. Default `true`. */
  enableDarkMode?: boolean;
  /** @description Invoked for every activated date with the normalized selection payload. */
  onDateSelected?: (event: CalendarSelectionEvent) => void;
  /** @description Invoked after the range end is chosen. */
  onRangeSelected?: (event: CalendarRangeSelectionEvent) => void;
  /** @description Invoked when the user requests a different month; the controlled view is unchanged. */
  onMonthNavigate?: (event: CalendarMonthChangeEvent) => void;
  /** @description Invoked with each next controlled range state in range mode. */
  onSelectedRangeChange?: (range: CalendarSelectedRange) => void;
}

/**
 * @description Controlled month-grid calendar with host-owned selection and events.
 * @summary Renders a fixed six-week grid with single or range selection, disabled bounds and
 * callback, event markers, roving tabindex keyboard movement, translated labels, a locale
 * that follows the application language, the dark palette class and the node event bridge.
 * The controlled `year`, `month`, `selectedDate`, `selectedRange`, `calendarEvents` and
 * `selectionMode` props never mutate internally; callers apply the emitted callbacks. The
 * component is a plain function component and is safe under `StrictMode` and on the server.
 * @typeParam T - Host payload type carried in {@link CalendarEvent.data}.
 * @param {DecafCalendarProps<T>} props - Controlled month/selection, bounds, events, theme, locale and event callbacks.
 * @returns {React.ReactElement} The calendar section, header controls and role grid.
 * @memberOf module:for-react.calendar
 * @example
 * ```tsx
 * <DecafCalendar
 *   year={year}
 *   month={month}
 *   selectedDate={selectedDate}
 *   calendarEvents={events}
 *   onDateSelected={(event) => setSelectedDate(event.date)}
 *   onMonthNavigate={(event) => {
 *     setYear(event.year);
 *     setMonth(event.month);
 *   }}
 * />
 * ```
 */
export function DecafCalendar<T = unknown>({
  theme,
  node,
  year,
  month,
  selectedDate = null,
  selectedRange = null,
  selectionMode = "single",
  isDateDisabled = null,
  minDate = null,
  maxDate = null,
  calendarEvents = [],
  today = null,
  locale = "",
  firstDayOfWeek = 1,
  label = "",
  previousMonthLabel = "",
  nextMonthLabel = "",
  todayLabel = "",
  instanceId = "",
  className = "",
  uid,
  enableDarkMode = true,
  onDateSelected,
  onRangeSelected,
  onMonthNavigate,
  onSelectedRangeChange,
}: DecafCalendarProps<T>): React.ReactElement {
  const translate = useTranslate();
  const appLanguage = useCurrentLang();
  const { isDarkMode } = useRgxBase({ node, enableDarkMode });
  const resolvedTheme = mergeTheme<ICalendarTheme>(calendarTheme, theme);
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? generatedUid;
  const idPrefix = instanceId || resolvedUid;
  const rootRef = useRef<HTMLElement | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ date: string } | null>(
    null
  );

  const now = new Date();
  const yearInput = year ?? now.getFullYear();
  const monthInput = month ?? now.getMonth() + 1;
  const view = normalizeYearMonth(
    Number.isFinite(yearInput) ? yearInput : now.getFullYear(),
    Number.isFinite(monthInput) ? monthInput : now.getMonth() + 1
  );
  const effectiveLocale = locale || appLanguage || "en";
  const todayKey = normalizeDateKey(today) ?? toDateKey(now);
  const monthTitle = formatMonthTitle(
    view.year,
    view.month,
    effectiveLocale
  );
  const weekdays = weekdayLabels(firstDayOfWeek, effectiveLocale);
  const normalizedRange: CalendarSelectedRange | null = (() => {
    const start = normalizeDateKey(selectedRange?.start);
    return start ? { start, end: normalizeDateKey(selectedRange?.end) } : null;
  })();
  const weeks = buildMonthGrid({
    year: view.year,
    month: view.month,
    firstDayOfWeek,
    today: todayKey,
    selected:
      selectionMode === "single" ? normalizeDateKey(selectedDate) : null,
    selectedRange: selectionMode === "range" ? normalizedRange : null,
    isDateDisabled: isDateDisabled ?? undefined,
    minDate,
    maxDate,
    events: calendarEvents,
  });

  const days = weeks.flatMap((week) => week.days);
  const isEnabled = (key: string | null): boolean =>
    !!key && days.some((day) => day.date === key && !day.isDisabled);
  const tabbableDate = (() => {
    const focus = focusRequest?.date ?? null;
    if (isEnabled(focus)) return focus;
    const selected =
      selectionMode === "range"
        ? (normalizedRange?.start ?? null)
        : normalizeDateKey(selectedDate);
    if (isEnabled(selected)) return selected;
    if (isEnabled(todayKey)) return todayKey;
    return (
      days.find((day) => day.inMonth && !day.isDisabled)?.date ??
      days.find((day) => !day.isDisabled)?.date ??
      null
    );
  })();

  useEffect(() => {
    if (!focusRequest) return;
    const button = rootRef.current?.querySelector<HTMLElement>(
      `[data-calendar-date="${focusRequest.date}"]`
    );
    button?.focus();
  }, [focusRequest]);

  const requestFocus = (key: string): void => {
    setFocusRequest({ date: key });
  };

  const isDateUnavailable = (key: string): boolean => {
    const min = normalizeDateKey(minDate);
    const max = normalizeDateKey(maxDate);
    return (
      (!!min && key < min) ||
      (!!max && key > max) ||
      (isDateDisabled?.(key) ?? false)
    );
  };

  const emitMonthChange = (
    targetYear: number,
    targetMonth: number,
    direction: CalendarMonthDirection
  ): void => {
    const target = normalizeYearMonth(targetYear, targetMonth);
    const payload: CalendarMonthChangeEvent = {
      year: target.year,
      month: target.month,
      previousYear: view.year,
      previousMonth: view.month,
      direction,
    };
    onMonthNavigate?.(payload);
    node?.emit("monthNavigateEvent", payload);
  };

  const emitDateSelected = (key: string): void => {
    const date = parseDateKey(key);
    if (!date) return;
    const payload: CalendarSelectionEvent = {
      date: key,
      previousDate: normalizeDateKey(selectedDate),
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    };
    onDateSelected?.(payload);
    node?.emit("dateSelectedEvent", payload);
  };

  const emitRangeChange = (range: CalendarSelectedRange): void => {
    onSelectedRangeChange?.(range);
    node?.emit("selectedRangeChange", range);
  };

  const selectRangeDate = (key: string): void => {
    if (selectionMode !== "range") return;
    if (!normalizedRange || normalizedRange.end) {
      emitRangeChange({ start: key, end: null });
      return;
    }
    if (compareDateKeys(key, normalizedRange.start) < 0) {
      emitRangeChange({ start: key, end: null });
      return;
    }
    const completed: CalendarRangeSelectionEvent = {
      start: normalizedRange.start,
      end: key,
    };
    emitRangeChange(completed);
    onRangeSelected?.(completed);
    node?.emit("rangeSelectedEvent", completed);
  };

  const handleSelect = (day: CalendarDay): void => {
    if (day.isDisabled) return;
    requestFocus(day.date);
    emitDateSelected(day.date);
    selectRangeDate(day.date);
  };

  const handlePreviousMonth = (): void => {
    emitMonthChange(view.year, view.month - 1, "previous");
  };

  const handleNextMonth = (): void => {
    emitMonthChange(view.year, view.month + 1, "next");
  };

  const handleGoToToday = (): void => {
    const date = parseDateKey(todayKey);
    if (!date || isDateUnavailable(todayKey)) return;
    requestFocus(todayKey);
    emitMonthChange(date.getFullYear(), date.getMonth() + 1, "today");
    const todayDay = days.find((day) => day.date === todayKey);
    if (todayDay) {
      handleSelect(todayDay);
    } else {
      emitDateSelected(todayKey);
      selectRangeDate(todayKey);
    }
  };

  const handleDayKeydown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    day: CalendarDay
  ): void => {
    let offset: number | null = null;
    switch (event.key) {
      case "ArrowLeft":
        offset = -1;
        break;
      case "ArrowRight":
        offset = 1;
        break;
      case "ArrowUp":
        offset = -7;
        break;
      case "ArrowDown":
        offset = 7;
        break;
      case "Home":
        offset = -weekdayIndexOf(day.date, firstDayOfWeek);
        break;
      case "End":
        offset = 6 - weekdayIndexOf(day.date, firstDayOfWeek);
        break;
      default:
        return;
    }
    event.preventDefault();
    let target = addDaysToDateKey(day.date, offset);
    let attempts = 0;
    const step = Math.sign(offset);
    while (
      target &&
      step !== 0 &&
      isDateUnavailable(target) &&
      attempts < MAX_KEYBOARD_ATTEMPTS
    ) {
      target = addDaysToDateKey(target, step);
      attempts += 1;
    }
    if (!target) return;
    if (isDateUnavailable(target)) return;
    requestFocus(target);
    const targetDate = parseDateKey(target);
    if (
      targetDate &&
      (targetDate.getFullYear() !== view.year ||
        targetDate.getMonth() + 1 !== view.month)
    ) {
      const direction: CalendarMonthDirection =
        targetDate.getFullYear() < view.year ||
        (targetDate.getFullYear() === view.year &&
          targetDate.getMonth() + 1 < view.month)
          ? "previous"
          : "next";
      emitMonthChange(
        targetDate.getFullYear(),
        targetDate.getMonth() + 1,
        direction
      );
    }
  };

  const dayAriaLabel = (day: CalendarDay): string => {
    const dateLabel = formatDayLabel(day.date, effectiveLocale);
    const titles = day.events.map((event) => event.title).filter(Boolean);
    const rangeLabels = [
      day.isRangeStart ? translate("component.calendar.range_start") : "",
      day.isRangeEnd ? translate("component.calendar.range_end") : "",
    ].filter(Boolean);
    return [
      dateLabel,
      ...rangeLabels,
      titles.length ? titles.join(", ") : "",
    ]
      .filter(Boolean)
      .join(": ");
  };

  const resolvedLabel = label || translate("component.calendar.label");
  const resolvedPreviousLabel =
    previousMonthLabel || translate("component.calendar.previous_month");
  const resolvedNextLabel =
    nextMonthLabel || translate("component.calendar.next_month");
  const resolvedTodayLabel =
    todayLabel || translate("component.calendar.today");
  const rootClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <section
      ref={rootRef}
      className={rootClass}
      aria-label={resolvedLabel}
    >
      <header className={resolvedTheme.header}>
        <button
          type="button"
          className={resolvedTheme.nav}
          data-calendar-nav="previous"
          aria-label={resolvedPreviousLabel}
          onClick={handlePreviousMonth}
        >
          <svg
            className={resolvedTheme.icon}
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M15 18l-6-6 6-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <h2
          className={resolvedTheme.title}
          id={`${idPrefix}-title`}
          aria-live="polite"
        >
          {monthTitle}
        </h2>
        <button
          type="button"
          className={resolvedTheme.nav}
          data-calendar-nav="next"
          aria-label={resolvedNextLabel}
          onClick={handleNextMonth}
        >
          <svg
            className={resolvedTheme.icon}
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M9 18l6-6-6-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          className={resolvedTheme.today}
          data-calendar-nav="today"
          onClick={handleGoToToday}
        >
          {resolvedTodayLabel}
        </button>
      </header>

      <div
        className={resolvedTheme.grid}
        id={`${idPrefix}-grid`}
        role="grid"
        aria-label={monthTitle}
        aria-multiselectable={
          selectionMode === "range" ? true : undefined
        }
      >
        <div
          className={`${resolvedTheme.row} ${resolvedTheme.weekdays}`}
          role="row"
        >
          {weekdays.map((weekday) => (
            <span
              key={weekday.long}
              className={resolvedTheme.weekday}
              role="columnheader"
              aria-label={weekday.long}
            >
              {weekday.short}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div
            key={week.key}
            className={`${resolvedTheme.row} dcf-calendar__week`}
            role="row"
          >
            {week.days.map((day) => {
              const variant =
                day.isRangeStart && day.isRangeEnd
                  ? resolvedTheme.daySelected
                  : day.isRangeStart
                    ? resolvedTheme.dayRangeStart
                    : day.isRangeEnd
                      ? resolvedTheme.dayRangeEnd
                      : day.isInRange
                        ? resolvedTheme.dayInRange
                        : day.isSelected
                          ? resolvedTheme.daySelected
                          : day.isToday
                            ? resolvedTheme.dayToday
                            : !day.inMonth
                              ? resolvedTheme.dayOutside
                              : resolvedTheme.dayDefault;
              const dayClass = [
                resolvedTheme.day,
                variant,
                day.isDisabled ? resolvedTheme.dayDisabled : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <button
                  key={day.date}
                  type="button"
                  role="gridcell"
                  className={dayClass}
                  data-calendar-date={day.date}
                  aria-label={dayAriaLabel(day)}
                  aria-selected={day.isSelected}
                  aria-disabled={day.isDisabled}
                  disabled={day.isDisabled}
                  aria-current={day.isToday ? "date" : undefined}
                  tabIndex={day.date === tabbableDate ? 0 : -1}
                  onClick={() => handleSelect(day)}
                  onKeyDown={(event) => handleDayKeydown(event, day)}
                >
                  <span className={resolvedTheme.dayNumber}>{day.day}</span>
                  {day.events.length ? (
                    <span
                      className={resolvedTheme.markers}
                      aria-hidden="true"
                    >
                      {day.events
                        .slice(0, MAX_EVENT_MARKERS)
                        .map((marker) => (
                          <span
                            key={marker.id}
                            className={resolvedTheme.marker}
                            style={
                              marker.color
                                ? { background: marker.color }
                                : undefined
                            }
                          />
                        ))}
                      {day.events.length > MAX_EVENT_MARKERS ? (
                        <span className={resolvedTheme.markerMore}>
                          +{day.events.length - MAX_EVENT_MARKERS}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
