/**
 * @module calendar/public-api
 * @description Public surface of the `@decaf-ts/for-react/calendar` subpath.
 * @summary Exports the sixteen runtime names - {@link DecafCalendar},
 * {@link registerCalendarComponents}, {@link calendarTheme} and the thirteen date helpers -
 * plus the calendar prop, theme and payload types.
 */
export { DecafCalendar } from "./components/calendar/DecafCalendar.js";
export type { DecafCalendarProps } from "./components/calendar/DecafCalendar.js";
export { registerCalendarComponents } from "./register-calendar.js";
export { calendarTheme } from "./components/calendar/theme.js";
export type {
  CalendarDay,
  CalendarEvent,
  CalendarMonthChangeEvent,
  CalendarMonthDirection,
  CalendarMonthGridOptions,
  CalendarRangeSelectionEvent,
  CalendarSelectedRange,
  CalendarSelectionEvent,
  CalendarSelectionMode,
  CalendarWeek,
  CalendarWeekday,
  CalendarWeekdayLabel,
  ICalendarTheme,
} from "./components/calendar/theme.js";
export {
  addDaysToDateKey,
  buildMonthGrid,
  compareDateKeys,
  dateKeyInRange,
  formatDayLabel,
  formatMonthTitle,
  groupEventsByDate,
  normalizeDateKey,
  normalizeYearMonth,
  parseDateKey,
  toDateKey,
  weekdayIndexOf,
  weekdayLabels,
} from "./calendar.utils.js";
