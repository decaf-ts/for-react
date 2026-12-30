/**
 * @module calendar/calendar.utils
 * @description Pure date-grid helpers for the calendar entry point.
 * @summary Ports the for-angular calendar helpers with local `YYYY-MM-DD` date keys,
 * year/month rolling, fixed 42-cell grid projection (today, selection, range, bounds and
 * disabled dates), event grouping and `Intl.DateTimeFormat` labels. The module exports only
 * the thirteen reference helpers.
 */
import type {
  CalendarDay,
  CalendarEvent,
  CalendarMonthGridOptions,
  CalendarWeek,
  CalendarWeekday,
  CalendarWeekdayLabel,
} from "./components/calendar/theme.js";

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const REFERENCE_SUNDAY = new Date(2021, 7, 1);
const DAYS_PER_WEEK = 7;
const WEEKS_PER_GRID = 6;

/**
 * @description Formats a `Date` as a local calendar date key (`YYYY-MM-DD`).
 * @summary Local field access is intentional: `toISOString()` would shift the date for
 * hosts east or west of UTC, so a late-evening or early-morning local time still maps to
 * the same calendar day.
 * @param {Date} date - Date to format.
 * @returns {string} The local calendar date in `YYYY-MM-DD` form.
 * @function toDateKey
 * @memberOf module:for-react.calendar
 */
export function toDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * @description Parses a local calendar date key (`YYYY-MM-DD`) without UTC conversion.
 * @summary Accepts only the strict zero-padded form, trims surrounding whitespace and
 * rejects empty, malformed and impossible dates such as `2023-02-29` or `2024-04-31`.
 * The returned date is local midnight.
 * @param {string|null|undefined} value - Candidate `YYYY-MM-DD` value.
 * @returns {Date|null} A local `Date` at midnight, or `null` when the value is not a real date.
 * @function parseDateKey
 * @memberOf module:for-react.calendar
 */
export function parseDateKey(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const match = DATE_KEY_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * @description Normalizes a date key or `Date` to a local `YYYY-MM-DD` key.
 * @summary Valid `Date` instances use their local fields; invalid `Date` instances and
 * invalid keys return `null`, as does empty input.
 * @param {Date|string|null|undefined} value - Date, date key or empty value.
 * @returns {string|null} The normalized key, or `null` for empty or invalid input.
 * @function normalizeDateKey
 * @memberOf module:for-react.calendar
 */
export function normalizeDateKey(
  value: Date | string | null | undefined
): string | null {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : toDateKey(value);
  }
  const parsed = parseDateKey(value);
  return parsed ? toDateKey(parsed) : null;
}

/**
 * @description Rolls a year/month pair into the valid 1-based month range.
 * @summary Months outside `1..12` roll into adjacent years in both directions.
 * Fractional values are truncated; non-finite values fall back to `1`, independently for
 * each argument.
 * @param {number} year - Calendar year, which may be any integer.
 * @param {number} month - Calendar month, 1-based; values outside `1..12` roll into adjacent years.
 * @returns {{year: number, month: number}} The normalized year and 1-based month.
 * @function normalizeYearMonth
 * @memberOf module:for-react.calendar
 */
export function normalizeYearMonth(
  year: number,
  month: number
): { year: number; month: number } {
  const safeMonth = Number.isFinite(month) ? Math.trunc(month) : 1;
  const safeYear = Number.isFinite(year) ? Math.trunc(year) : 1;
  const totalMonths = safeYear * 12 + (safeMonth - 1);
  const normalizedYear = Math.floor(totalMonths / 12);
  const normalizedMonth = (((totalMonths % 12) + 12) % 12) + 1;
  return { year: normalizedYear, month: normalizedMonth };
}

/**
 * @description Adds a number of days to a local date key.
 * @summary Moves forward for positive values and backwards for negative values across
 * month and year boundaries without UTC conversion.
 * @param {string} key - Starting `YYYY-MM-DD` key.
 * @param {number} days - Number of days to add; negative values move backwards.
 * @returns {string|null} The resulting local date key, or `null` when the input is invalid.
 * @function addDaysToDateKey
 * @memberOf module:for-react.calendar
 */
export function addDaysToDateKey(key: string, days: number): string | null {
  const date = parseDateKey(key);
  if (!date) {
    return null;
  }
  return toDateKey(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
  );
}

/**
 * @description Compares two valid local date keys chronologically.
 * @summary Uses lexicographic comparison, which matches chronological order for the
 * zero-padded `YYYY-MM-DD` form.
 * @param {string} left - First local date key.
 * @param {string} right - Second local date key.
 * @returns {number} Negative when `left` is earlier, positive when later and `0` when equal.
 * @function compareDateKeys
 * @memberOf module:for-react.calendar
 */
export function compareDateKeys(left: string, right: string): number {
  return left.localeCompare(right);
}

/**
 * @description Tests whether a date lies within an inclusive range with either endpoint order.
 * @summary Both endpoints are inclusive and the call is order-independent: passing the
 * endpoints in either order checks the same closed interval.
 * @param {string} key - Local date key to test.
 * @param {string} start - One endpoint of the range.
 * @param {string} end - The other endpoint of the range.
 * @returns {boolean} `true` when `key` lies between the two endpoints, inclusive.
 * @function dateKeyInRange
 * @memberOf module:for-react.calendar
 */
export function dateKeyInRange(
  key: string,
  start: string,
  end: string
): boolean {
  const lower = start <= end ? start : end;
  const upper = start <= end ? end : start;
  return key >= lower && key <= upper;
}

/**
 * @description Position of a date inside its week for the configured first column.
 * @summary `0` Sunday and `1` Monday match `Date.prototype.getDay()`; the result is
 * shifted so the configured first column is index `0`.
 * @param {string} key - Local date key.
 * @param {CalendarWeekday} firstDayOfWeek - First column of the grid (`0` Sunday, `1` Monday).
 * @returns {number} Index in the range `0..6`, or `-1` when the key is invalid.
 * @function weekdayIndexOf
 * @memberOf module:for-react.calendar
 */
export function weekdayIndexOf(
  key: string,
  firstDayOfWeek: CalendarWeekday
): number {
  const date = parseDateKey(key);
  if (!date) {
    return -1;
  }
  return (date.getDay() - firstDayOfWeek + DAYS_PER_WEEK) % DAYS_PER_WEEK;
}

/**
 * @description Builds the fixed six-week month grid.
 * @summary The grid always has 42 cells so month navigation does not change the rendered
 * height. Leading and trailing cells come from adjacent months and are marked with
 * `inMonth: false`. Today, the selected date, inclusive range endpoints/interior, date
 * bounds and the disabled callback are projected onto the cells; invalid event dates are
 * ignored.
 * @param {CalendarMonthGridOptions} options - Month, selection, today, bounds, disabled callback and host events to project.
 * @returns {CalendarWeek[]} Six rows of seven {@link CalendarWeek} cells.
 * @function buildMonthGrid
 * @memberOf module:for-react.calendar
 */
export function buildMonthGrid(
  options: CalendarMonthGridOptions
): CalendarWeek[] {
  const { year, month, firstDayOfWeek, today, selected, events } = options;
  const rangeStart = normalizeDateKey(options.selectedRange?.start);
  const rangeEnd = normalizeDateKey(options.selectedRange?.end);
  const minDate = normalizeDateKey(options.minDate);
  const maxDate = normalizeDateKey(options.maxDate);
  const firstOfMonth = new Date(year, month - 1, 1);
  const offset =
    (firstOfMonth.getDay() - firstDayOfWeek + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  const eventsByDate = groupEventsByDate(events);
  const weeks: CalendarWeek[] = [];

  for (let week = 0; week < WEEKS_PER_GRID; week += 1) {
    const days: CalendarDay[] = [];
    for (let column = 0; column < DAYS_PER_WEEK; column += 1) {
      const dayOffset = week * DAYS_PER_WEEK + column - offset;
      const date = new Date(year, month - 1, 1 + dayOffset);
      const key = toDateKey(date);
      const isRangeStart = rangeStart === key;
      const isRangeEnd = rangeEnd === key;
      const isInRange =
        !!rangeStart && !!rangeEnd && dateKeyInRange(key, rangeStart, rangeEnd);
      const isDisabled =
        (!!minDate && key < minDate) ||
        (!!maxDate && key > maxDate) ||
        (options.isDateDisabled?.(key) ?? false);
      days.push({
        date: key,
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        inMonth: date.getFullYear() === year && date.getMonth() === month - 1,
        isToday: key === today,
        isSelected: key === selected || isRangeStart || isRangeEnd || isInRange,
        isRangeStart,
        isRangeEnd,
        isInRange,
        isDisabled,
        events: eventsByDate.get(key) ?? [],
      });
    }
    weeks.push({ key: days[0].date, days });
  }

  return weeks;
}

/**
 * @description Groups host events by their local date key, preserving host order.
 * @summary Events whose `date` is not a valid `YYYY-MM-DD` key are ignored; within a date
 * the host list order is preserved.
 * @param {readonly CalendarEvent[]} events - Events to group.
 * @returns {Map<string, CalendarEvent[]>} A map keyed by `YYYY-MM-DD`.
 * @function groupEventsByDate
 * @memberOf module:for-react.calendar
 */
export function groupEventsByDate(
  events: readonly CalendarEvent[]
): Map<string, CalendarEvent[]> {
  const grouped = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const key = normalizeDateKey(event.date);
    if (!key) {
      continue;
    }
    const bucket = grouped.get(key);
    if (bucket) {
      bucket.push(event);
    } else {
      grouped.set(key, [event]);
    }
  }
  return grouped;
}

/**
 * @description Formats a month heading with the host locale.
 * @summary Uses `Intl.DateTimeFormat` with the BCP 47 `locale`; an invalid locale falls
 * back to the `YYYY-MM` form.
 * @param {number} year - Calendar year.
 * @param {number} month - Calendar month, 1-based.
 * @param {string} locale - BCP 47 locale used for the month name.
 * @returns {string} The localized month and year heading, or `YYYY-MM` when the locale is invalid.
 * @function formatMonthTitle
 * @memberOf module:for-react.calendar
 */
export function formatMonthTitle(
  year: number,
  month: number,
  locale: string
): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric",
    }).format(new Date(year, month - 1, 1));
  } catch {
    return `${year}-${String(month).padStart(2, "0")}`;
  }
}

/**
 * @description Formats a date key as a full localized date for accessible labels.
 * @summary Uses `Intl.DateTimeFormat` with `dateStyle: full`; an unparseable key or an
 * invalid locale falls back to the raw key.
 * @param {string} key - Local date key.
 * @param {string} locale - BCP 47 locale used for the labels.
 * @returns {string} The localized full date, or the raw key when it cannot be formatted.
 * @function formatDayLabel
 * @memberOf module:for-react.calendar
 */
export function formatDayLabel(key: string, locale: string): string {
  const date = parseDateKey(key);
  if (!date) {
    return key;
  }
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date);
  } catch {
    return key;
  }
}

/**
 * @description Resolves the seven weekday labels for the configured first column.
 * @summary Uses `Intl.DateTimeFormat` with the BCP 47 `locale`; an invalid locale falls
 * back to `en-GB`.
 * @param {CalendarWeekday} firstDayOfWeek - First column of the grid (`0` Sunday, `1` Monday).
 * @param {string} locale - BCP 47 locale used for the labels.
 * @returns {CalendarWeekdayLabel[]} Short and full labels in grid order.
 * @function weekdayLabels
 * @memberOf module:for-react.calendar
 */
export function weekdayLabels(
  firstDayOfWeek: CalendarWeekday,
  locale: string
): CalendarWeekdayLabel[] {
  const labels: CalendarWeekdayLabel[] = [];
  for (let index = 0; index < DAYS_PER_WEEK; index += 1) {
    const date = new Date(
      REFERENCE_SUNDAY.getFullYear(),
      REFERENCE_SUNDAY.getMonth(),
      REFERENCE_SUNDAY.getDate() + ((firstDayOfWeek + index) % DAYS_PER_WEEK)
    );
    labels.push({
      short: formatWeekday(date, locale, "short"),
      long: formatWeekday(date, locale, "long"),
    });
  }
  return labels;
}

function formatWeekday(
  date: Date,
  locale: string,
  style: "short" | "long"
): string {
  try {
    return new Intl.DateTimeFormat(locale, { weekday: style }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-GB", { weekday: style }).format(date);
  }
}
