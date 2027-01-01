/**
 * @module app/handlers/CalendarHandler
 * @description Handler for the calendar model route: the seeded month grid, the event editor
 * (title input, color select, add/clear-day/reset actions) and the status/date/count badges.
 * @summary Ported from `../for-angular/src/app/handlers/CalendarHandler.ts`. The React engine
 * calls handler members bound to the node handle (AD-004): the render hook captures the
 * calendar, editor fields and badges, and the calendar events write the captured nodes through
 * `setInput`. Badge strings are plain English, following the Angular handler precedent.
 */
import { RgxEventHandler } from "../../src/lib";
import type { CalendarEvent } from "../../src/calendar";

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  readonly props: Record<string, unknown>;
  readonly api?: Record<string, unknown>;
  setInput(key: string, value: unknown): void;
}

/** @description Event value shape emitted by the calendar selection and month outputs. */
interface ICalendarEventDetail {
  readonly date?: string;
  readonly year?: number;
  readonly month?: number;
  readonly direction?: string;
}

/** @description Payload seed for the demo events, relative to today. */
const SEED_EVENTS = [
  { title: "Design review", offset: 0, color: "#2563eb" },
  { title: "Release window", offset: 2, color: "#16a34a" },
  { title: "Team sync", offset: 5, color: "#d97706" },
  { title: "Retrospective", offset: -3, color: "#dc2626" },
];

/** @description Color choices mirrored by the model's select options. */
const COLOR_VALUES = ["#2563eb", "#16a34a", "#d97706", "#dc2626"];

/** @description Default color of a new event. */
const DEFAULT_COLOR = COLOR_VALUES[0];

/** @description Node names captured by the render hook. */
const BADGE_NAMES = {
  status: "status",
  date: "selectedDate",
  count: "count",
} as const;

/**
 * @description Drives the calendar model route from the handler side.
 * @class CalendarHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/CalendarHandler
 */
export class CalendarHandler extends RgxEventHandler {
  /** @description Calendar node captured by the render hook. */
  static calendar?: IRgxNodeHandle;
  /** @description Title input node captured by the render hook. */
  static titleInput?: IRgxNodeHandle;
  /** @description Color select node captured by the render hook. */
  static colorSelect?: IRgxNodeHandle;
  /** @description Status badge node captured by the render hook. */
  static statusBadge?: IRgxNodeHandle;
  /** @description Selected-date badge node captured by the render hook. */
  static dateBadge?: IRgxNodeHandle;
  /** @description Event-count badge node captured by the render hook. */
  static countBadge?: IRgxNodeHandle;

  /** @description Current event title from the input. */
  private static title = "";
  /** @description Current color choice from the select. */
  private static color = DEFAULT_COLOR;
  /** @description Selected local date, mirrored from the calendar node. */
  private static selectedDate = "";
  /** @description Current event list. */
  private static events: CalendarEvent[] = [];
  /** @description Id counter for created demo events. */
  private static nextEventId = SEED_EVENTS.length + 1;

  /**
   * @description Builds the initial seeded events for a given today key.
   * @param {string} todayKey - Local `YYYY-MM-DD` key of today.
   * @return {CalendarEvent[]} The seeded event list.
   */
  static initialEvents(todayKey: string): CalendarEvent[] {
    const base = new Date(`${todayKey}T12:00:00`);
    return SEED_EVENTS.flatMap((seed, index) => {
      const date = new Date(base);
      date.setDate(date.getDate() + seed.offset);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      return [
        {
          id: `demo-event-${index + 1}`,
          date: key,
          title: seed.title,
          color: seed.color,
        },
      ];
    });
  }

  /**
   * @description Computes the local `YYYY-MM-DD` key of today.
   * @return {string} The today key.
   */
  static todayKey(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  /**
   * @description Captures the calendar, editor fields and badges by field name.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @param {unknown} [value] - Field value.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(
    component: unknown,
    name?: unknown,
    value?: unknown
  ): Promise<void> {
    const node = component as IRgxNodeHandle;
    if (name === BADGE_NAMES.status) {
      CalendarHandler.statusBadge = node;
      return;
    }
    if (name === BADGE_NAMES.date) {
      CalendarHandler.dateBadge = node;
      CalendarHandler.setDateBadge();
      return;
    }
    if (name === BADGE_NAMES.count) {
      CalendarHandler.countBadge = node;
      CalendarHandler.syncCount();
      return;
    }
    if (name === "grid") {
      const isNew = CalendarHandler.calendar !== node;
      CalendarHandler.calendar = node;
      if (isNew) {
        CalendarHandler.applyDefaults();
        CalendarHandler.setStatus("—");
      }
      CalendarHandler.setDateBadge();
      CalendarHandler.syncCount();
      return;
    }
    if (name === "eventTitle") {
      CalendarHandler.titleInput = node;
      CalendarHandler.title = typeof value === "string" ? value : "";
      return;
    }
    if (name === "eventColor") {
      CalendarHandler.colorSelect = node;
      CalendarHandler.colorSelect.setInput("value", CalendarHandler.color);
    }
  }

  /**
   * @description Handles `inputEvent` on the event title input.
   * @param {unknown} component - Emitting node handle.
   * @param {{ value?: unknown }} [detail] - Input event detail.
   * @return {void}
   */
  inputEvent(component: unknown, detail?: { value?: unknown }): void {
    const node = component as IRgxNodeHandle;
    const value = typeof detail?.value === "string" ? detail.value : "";
    CalendarHandler.title = value;
    node.setInput("value", value);
  }

  /**
   * @description Handles `changeEvent` on the event color select.
   * @param {unknown} _component - Emitting node handle.
   * @param {{ value?: unknown }} [detail] - Change event detail.
   * @return {void}
   */
  changeEvent(_component: unknown, detail?: { value?: unknown }): void {
    void _component;
    const value = typeof detail?.value === "string" ? detail.value : "";
    if (COLOR_VALUES.includes(value)) CalendarHandler.color = value;
  }

  /**
   * @description Handles the calendar `dateSelectedEvent`.
   * @param {unknown} _component - Emitting calendar node handle.
   * @param {ICalendarEventDetail} [detail] - Selection payload.
   * @return {void}
   */
  dateSelectedEvent(_component: unknown, detail?: ICalendarEventDetail): void {
    void _component;
    const date = typeof detail?.date === "string" ? detail.date : "";
    if (!date) return;
    CalendarHandler.selectedDate = date;
    CalendarHandler.calendar?.setInput("selectedDate", date);
    CalendarHandler.setDateBadge();
    CalendarHandler.syncCount();
    CalendarHandler.setStatus(`Selected ${date}`);
  }

  /**
   * @description Handles the calendar `monthNavigateEvent`.
   * @param {unknown} _component - Emitting calendar node handle.
   * @param {ICalendarEventDetail} [detail] - Month navigation payload.
   * @return {void}
   */
  monthNavigateEvent(_component: unknown, detail?: ICalendarEventDetail): void {
    void _component;
    const year = Number(detail?.year);
    const month = Number(detail?.month);
    const direction = String(detail?.direction ?? "");
    CalendarHandler.calendar?.setInput("year", year);
    CalendarHandler.calendar?.setInput("month", month);
    CalendarHandler.setStatus(
      `Month ${year}-${String(month).padStart(2, "0")} (${direction})`
    );
  }

  /**
   * @description Runs the model-route actions: add event, clear the selected day, reset the demo.
   * @param {unknown} _component - Component that emitted the click.
   * @param {unknown} _event - Original click event.
   * @param {unknown} prop - Property that owns the click.
   * @return {Promise<void>} Resolves after the action.
   */
  override async handleClick(
    _component: unknown,
    _event: unknown,
    prop: unknown
  ): Promise<void> {
    if (prop === "addEvent") CalendarHandler.addEvent();
    else if (prop === "clearDateEvents") CalendarHandler.clearDateEvents();
    else if (prop === "reset") CalendarHandler.reset();
  }

  /**
   * @description Adds one event on the selected date from the current title and color.
   * @return {void}
   */
  static addEvent(): void {
    const title = CalendarHandler.title.trim();
    if (!title || !CalendarHandler.calendar || !CalendarHandler.selectedDate) return;
    const id = `demo-event-${CalendarHandler.nextEventId++}`;
    CalendarHandler.events = [
      ...CalendarHandler.events,
      { id, date: CalendarHandler.selectedDate, title, color: CalendarHandler.color },
    ];
    CalendarHandler.calendar.setInput("calendarEvents", CalendarHandler.events);
    CalendarHandler.title = "";
    CalendarHandler.titleInput?.setInput("value", "");
    CalendarHandler.syncCount();
    CalendarHandler.setStatus(`Added "${title}"`);
  }

  /**
   * @description Removes every event of the selected date.
   * @return {void}
   */
  static clearDateEvents(): void {
    if (!CalendarHandler.calendar || !CalendarHandler.selectedDate) return;
    CalendarHandler.events = CalendarHandler.events.filter(
      (event) => event.date !== CalendarHandler.selectedDate
    );
    CalendarHandler.calendar.setInput("calendarEvents", CalendarHandler.events);
    CalendarHandler.syncCount();
    CalendarHandler.setStatus(
      `Cleared events on ${CalendarHandler.selectedDate}`
    );
  }

  /**
   * @description Restores the demo defaults: today's view, seeded events and cleared inputs.
   * @return {void}
   */
  static reset(): void {
    CalendarHandler.applyDefaults();
    CalendarHandler.setStatus("Calendar demo reset.");
  }

  /**
   * @description Applies the demo defaults to the calendar node and the editor state.
   * @return {void}
   */
  private static applyDefaults(): void {
    const calendar = CalendarHandler.calendar;
    const todayKey = CalendarHandler.todayKey();
    const now = new Date();
    CalendarHandler.events = CalendarHandler.initialEvents(todayKey);
    if (calendar) {
      calendar.setInput("year", now.getFullYear());
      calendar.setInput("month", now.getMonth() + 1);
      calendar.setInput("selectedDate", todayKey);
      calendar.setInput("calendarEvents", CalendarHandler.events);
    }
    CalendarHandler.selectedDate = todayKey;
    CalendarHandler.title = "";
    CalendarHandler.titleInput?.setInput("value", "");
    CalendarHandler.color = DEFAULT_COLOR;
    const selectColor = CalendarHandler.colorSelect?.api?.["handleSelect"] as
      | ((value: unknown) => void)
      | undefined;
    if (selectColor) selectColor.call(CalendarHandler.colorSelect, DEFAULT_COLOR);
    else CalendarHandler.colorSelect?.setInput("value", DEFAULT_COLOR);
    CalendarHandler.nextEventId = SEED_EVENTS.length + 1;
    CalendarHandler.setDateBadge();
    CalendarHandler.syncCount();
  }

  /** @description Writes the selected-date badge. */
  private static setDateBadge(): void {
    CalendarHandler.dateBadge?.setInput("content", CalendarHandler.selectedDate || "—");
  }

  /** @description Writes the event-count badge for the selected date. */
  private static syncCount(): void {
    const count = CalendarHandler.events.filter(
      (event) => event.date === CalendarHandler.selectedDate
    ).length;
    CalendarHandler.countBadge?.setInput(
      "content",
      `${count} event${count === 1 ? "" : "s"} on this date`
    );
  }

  /**
   * @description Writes the status badge with a plain diagnostic string.
   * @param {string} text - The status text.
   * @return {void}
   */
  private static setStatus(text: string): void {
    CalendarHandler.statusBadge?.setInput("content", text);
  }
}
