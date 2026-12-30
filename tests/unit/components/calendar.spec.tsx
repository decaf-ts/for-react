/**
 * @module tests/unit/components/calendar.spec
 * @description Component contract for the R24 calendar: folder, theme parity files, stories
 * and docs; grid/day rendering, controlled single and range selection, month navigation,
 * today, bounds and disabled skipping, roving tabindex keyboard movement, markers, i18n and
 * locale, dark palette, theme slots and overrides, accessibility, StrictMode/SSR and explicit
 * registration.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import * as calendarEntry from "../../../src/calendar";
import {
  DecafCalendar,
  type DecafCalendarProps,
} from "../../../src/calendar/components/calendar/DecafCalendar";
import {
  calendarTheme,
  type CalendarEvent,
  type CalendarMonthChangeEvent,
  type CalendarRangeSelectionEvent,
  type CalendarSelectedRange,
  type CalendarSelectionEvent,
  type ICalendarTheme,
} from "../../../src/calendar/components/calendar/theme";

const originalCache = I18nLoader.cache;

const BASE_CACHE: Record<string, Record<string, string>> = {
  en: {
    "component.calendar.label": "Calendar",
    "component.calendar.previous_month": "Previous month",
    "component.calendar.next_month": "Next month",
    "component.calendar.today": "Today",
    "component.calendar.range_start": "Range start",
    "component.calendar.range_end": "Range end",
  },
  pt: {
    "component.calendar.label": "Calendário",
    "component.calendar.previous_month": "Mês anterior",
    "component.calendar.next_month": "Próximo mês",
    "component.calendar.today": "Hoje",
    "component.calendar.range_start": "Início do intervalo",
    "component.calendar.range_end": "Fim do intervalo",
  },
};

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

function renderCalendar(
  inputs: DecafCalendarProps = {},
  options: {
    currentLang?: string;
    translations?: Record<string, string>;
    media?: RgxMediaService;
  } = {}
) {
  if (options.translations) {
    const lang = options.currentLang ?? "en";
    I18nLoader.cache[lang] = {
      ...(I18nLoader.cache[lang] ?? {}),
      ...options.translations,
    };
  }
  const lang = Object.hasOwn(options, "currentLang")
    ? options.currentLang
    : "en";
  const translate = new RgxTranslateService(lang as string, "en");
  const defaults: DecafCalendarProps = {
    year: 2024,
    month: 3,
    selectedDate: null,
    calendarEvents: [],
    today: "2024-03-15",
    locale: "en-GB",
    firstDayOfWeek: 1,
  };
  let current: DecafCalendarProps = { ...defaults, ...inputs };
  const wrap = (props: DecafCalendarProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafCalendar {...props} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: DecafCalendarProps = {}) => {
    current = { ...current, ...next };
    result.rerender(wrap(current));
  };
  return { ...result, rerender, translate };
}

function dayButton(
  container: HTMLElement,
  key: string
): HTMLButtonElement {
  const button = container.querySelector<HTMLButtonElement>(
    `[data-calendar-date="${key}"]`
  );
  if (!button) {
    throw new Error(`No day button rendered for ${key}`);
  }
  return button;
}

function tabbable(container: HTMLElement): string | null {
  const stops = container.querySelectorAll<HTMLButtonElement>(
    '[role="gridcell"][tabindex="0"]'
  );
  expect(stops).toHaveLength(1);
  return stops[0].getAttribute("data-calendar-date");
}

function press(key: string, button: HTMLButtonElement): void {
  fireEvent.keyDown(button, { key, bubbles: true, cancelable: true });
}

function title(container: HTMLElement): string {
  return container.querySelector("h2")?.textContent ?? "";
}

function navButton(
  container: HTMLElement,
  name: "previous" | "next" | "today"
): HTMLButtonElement {
  return container.querySelector(
    `[data-calendar-nav="${name}"]`
  ) as HTMLButtonElement;
}

function expectSlotRendered(classes: string, root: HTMLElement): void {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const rendered = Array.from(
    root.querySelectorAll<HTMLElement>("*")
  ).find((element) => tokens.every((token) => element.classList.contains(token)));
  if (!rendered) {
    throw new Error(`theme slot classes not rendered: ${classes}`);
  }
  for (const token of tokens) {
    if (!rendered.classList.contains(token)) {
      throw new Error(`theme slot token not rendered: ${classes} -> ${token}`);
    }
  }
}

function hasAllTokens(element: Element | null, classes: string): boolean {
  if (!element) return false;
  return classes
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => element.classList.contains(token));
}

function backgroundOf(marker: Element | null): string {
  const element = marker as HTMLElement | null;
  return (element?.style.background || element?.style.backgroundColor || "")
    .replace(/\s/g, "")
    .toLowerCase();
}

describe("DecafCalendar", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { ...BASE_CACHE.en },
      pt: { ...BASE_CACHE.pt },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("ships the component folder theme stories README and registration helper", () => {
    const folder = path.resolve(
      __dirname,
      "../../../src/calendar/components/calendar"
    );
    for (const file of [
      "DecafCalendar.tsx",
      "theme.ts",
      "README.md",
      "DecafCalendar.stories.tsx",
    ]) {
      expect(fs.existsSync(path.join(folder, file))).toBe(true);
    }
    const themeSource = fs.readFileSync(path.join(folder, "theme.ts"), "utf8");
    expect(themeSource).not.toMatch(/^\s*import\s+(?!type)/m);
    expect(Object.keys(calendarTheme)).toHaveLength(23);
    const storiesSource = fs.readFileSync(
      path.join(folder, "DecafCalendar.stories.tsx"),
      "utf8"
    );
    for (const story of [
      "Default",
      "FirstDayOfWeek",
      "WithEvents",
      "SelectedDate",
      "RangeSelection",
      "Locales",
      "CallerClasses",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect(storiesSource).toMatch(new RegExp(`export const ${story}\\b`));
    }
    expect(
      fs.readFileSync(path.join(folder, "README.md"), "utf8")
    ).toContain("Gotchas (do not regress)");
    expect(
      fs.existsSync(
        path.resolve(__dirname, "../../../src/calendar/register-calendar.ts")
      )
    ).toBe(true);
    for (const oldFile of [
      "../../../src/calendar/Calendar.tsx",
      "../../../src/calendar/calendar.types.ts",
      "../../../src/calendar/calendar.locales.ts",
      "../../../src/calendar/calendar.css",
    ]) {
      expect(fs.existsSync(path.resolve(__dirname, oldFile))).toBe(false);
    }
  });

  it("renders seven weekday headers and a fixed forty-two-cell grid", () => {
    const { container } = renderCalendar();

    expect(container.querySelectorAll('[role="columnheader"]')).toHaveLength(7);
    expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
    expect(container.querySelectorAll(".dcf-calendar__week")).toHaveLength(6);
    expect(container.querySelector(".dcf-calendar__title")?.textContent).toContain(
      "March 2024"
    );
    expect(
      container.querySelector(".dcf-calendar__title")?.getAttribute("aria-live")
    ).toBe("polite");
    expect(
      container.querySelector(".dcf-calendar__grid")?.getAttribute("role")
    ).toBe("grid");
  });

  it("normalizes an out-of-range month into the adjacent year", () => {
    const { container, rerender } = renderCalendar({
      year: 2024,
      month: 13,
      today: "2025-01-10",
    });

    expect(title(container)).toContain("January 2025");
    expect(container.querySelector('[role="gridcell"]')).not.toBeNull();

    rerender({ year: 2025, month: 0 });
    expect(title(container)).toContain("December 2024");
    expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
  });

  it("emits the selection with the previous date and marks the selected day", () => {
    const emitted: CalendarSelectionEvent[] = [];
    const { container } = renderCalendar({
      selectedDate: "2024-03-01",
      onDateSelected: (event) => emitted.push(event),
    });

    expect(dayButton(container, "2024-03-01").getAttribute("aria-selected")).toBe(
      "true"
    );

    fireEvent.click(dayButton(container, "2024-03-05"));

    expect(emitted).toEqual([
      {
        date: "2024-03-05",
        previousDate: "2024-03-01",
        year: 2024,
        month: 3,
        day: 5,
      },
    ]);
  });

  it("keeps single-date selection as the default and does not mark a range grid multi-selectable", () => {
    const selected: CalendarSelectionEvent[] = [];
    const changes: CalendarSelectedRange[] = [];
    const { container } = renderCalendar({
      onDateSelected: (event) => selected.push(event),
      onSelectedRangeChange: (range) => changes.push(range),
    });
    const grid = container.querySelector('[role="grid"]');

    expect(grid?.hasAttribute("aria-multiselectable")).toBe(false);
    fireEvent.click(dayButton(container, "2024-03-05"));
    expect(selected.map((event) => event.date)).toEqual(["2024-03-05"]);
    expect(changes).toEqual([]);
  });

  it("starts completes restarts and then begins a new range", () => {
    const changes: CalendarSelectedRange[] = [];
    const completed: CalendarRangeSelectionEvent[] = [];
    const { container, rerender } = renderCalendar({
      selectionMode: "range",
      selectedRange: null,
      onSelectedRangeChange: (range) => changes.push(range),
      onRangeSelected: (range) => completed.push(range),
    });
    const click = (key: string) => {
      fireEvent.click(dayButton(container, key));
      rerender({ selectedRange: changes.at(-1) });
    };

    click("2024-03-12");
    expect(changes.at(-1)).toEqual({ start: "2024-03-12", end: null });
    click("2024-03-10");
    expect(changes.at(-1)).toEqual({ start: "2024-03-10", end: null });
    click("2024-03-20");
    expect(changes.at(-1)).toEqual({ start: "2024-03-10", end: "2024-03-20" });
    expect(completed).toEqual([{ start: "2024-03-10", end: "2024-03-20" }]);
    click("2024-03-22");
    expect(changes.at(-1)).toEqual({ start: "2024-03-22", end: null });
    expect(completed).toEqual([{ start: "2024-03-10", end: "2024-03-20" }]);
  });

  it("marks every date in the range selected and announces its endpoints", () => {
    const { container } = renderCalendar({
      selectionMode: "range",
      selectedRange: { start: "2024-03-12", end: "2024-03-15" },
    });
    const grid = container.querySelector('[role="grid"]');

    expect(grid?.getAttribute("aria-multiselectable")).toBe("true");
    for (const date of [
      "2024-03-12",
      "2024-03-13",
      "2024-03-14",
      "2024-03-15",
    ]) {
      expect(dayButton(container, date).getAttribute("aria-selected")).toBe(
        "true"
      );
    }
    expect(
      dayButton(container, "2024-03-12").getAttribute("aria-label")
    ).toContain("Range start");
    expect(
      dayButton(container, "2024-03-15").getAttribute("aria-label")
    ).toContain("Range end");
  });

  it("retains controlled range selection while the host changes months", () => {
    const { container, rerender } = renderCalendar({
      selectionMode: "range",
      selectedRange: { start: "2024-03-28", end: "2024-04-03" },
    });
    rerender({ month: 4 });

    expect(dayButton(container, "2024-04-01").getAttribute("aria-selected")).toBe(
      "true"
    );
    expect(
      dayButton(container, "2024-04-03").classList.contains(
        "dcf-calendar__day--range-end"
      )
    ).toBe(true);
  });

  it("disables dates outside bounds or matching the callback and skips them by keyboard", () => {
    const emitted: CalendarSelectionEvent[] = [];
    const { container } = renderCalendar({
      selectedDate: "2024-03-13",
      minDate: "2024-03-10",
      maxDate: "2024-03-20",
      isDateDisabled: (date) => date === "2024-03-14",
      onDateSelected: (event) => emitted.push(event),
    });

    expect(dayButton(container, "2024-03-09").disabled).toBe(true);
    expect(
      dayButton(container, "2024-03-14").getAttribute("aria-disabled")
    ).toBe("true");
    fireEvent.click(dayButton(container, "2024-03-14"));
    expect(emitted).toHaveLength(0);
    press("ArrowRight", dayButton(container, "2024-03-13"));
    expect(tabbable(container)).toBe("2024-03-15");
    expect(document.activeElement).toBe(dayButton(container, "2024-03-15"));
  });

  it("activates a range exactly once with Enter and Space", () => {
    const changes: CalendarSelectedRange[] = [];
    const completed: CalendarRangeSelectionEvent[] = [];
    const { container, rerender } = renderCalendar({
      selectionMode: "range",
      onSelectedRangeChange: (range) => changes.push(range),
      onRangeSelected: (range) => completed.push(range),
    });

    const start = dayButton(container, "2024-03-12");
    press("Enter", start);
    expect(changes).toHaveLength(0);
    fireEvent.click(start);
    expect(changes).toHaveLength(1);
    rerender({ selectedRange: changes.at(-1) });

    const end = dayButton(container, "2024-03-15");
    press(" ", end);
    expect(changes).toHaveLength(1);
    fireEvent.click(end);
    rerender({ selectedRange: changes.at(-1) });

    expect(completed).toEqual([{ start: "2024-03-12", end: "2024-03-15" }]);
  });

  it("emits normalized month changes without changing the controlled view", () => {
    const emitted: CalendarMonthChangeEvent[] = [];
    const { container } = renderCalendar({
      year: 2024,
      month: 1,
      onMonthNavigate: (event) => emitted.push(event),
    });

    fireEvent.click(navButton(container, "previous"));
    expect(emitted.at(-1)).toEqual({
      year: 2023,
      month: 12,
      previousYear: 2024,
      previousMonth: 1,
      direction: "previous",
    });
    expect(title(container)).toContain("January 2024");

    fireEvent.click(navButton(container, "next"));
    expect(emitted.at(-1)).toEqual({
      year: 2024,
      month: 2,
      previousYear: 2024,
      previousMonth: 1,
      direction: "next",
    });
    expect(title(container)).toContain("January 2024");
  });

  it("today requests the today month and selects the today date", () => {
    const monthEvents: CalendarMonthChangeEvent[] = [];
    const selectionEvents: CalendarSelectionEvent[] = [];
    const { container } = renderCalendar({
      year: 2024,
      month: 1,
      today: "2024-03-15",
      onMonthNavigate: (event) => monthEvents.push(event),
      onDateSelected: (event) => selectionEvents.push(event),
    });

    fireEvent.click(navButton(container, "today"));

    expect(monthEvents.at(-1)).toEqual({
      year: 2024,
      month: 3,
      previousYear: 2024,
      previousMonth: 1,
      direction: "today",
    });
    expect(selectionEvents.at(-1)?.date).toBe("2024-03-15");
    // The component is controlled: the host must apply the emitted month.
    expect(title(container)).toContain("January 2024");

    const blocked: unknown[] = [];
    const unavailable = renderCalendar({
      year: 2024,
      month: 3,
      today: "2024-03-15",
      maxDate: "2024-03-10",
      onMonthNavigate: (event) => blocked.push(event),
      onDateSelected: (event) => blocked.push(event),
    });
    fireEvent.click(navButton(unavailable.container, "today"));
    expect(blocked).toHaveLength(0);
  });

  it("marks the today cell with aria-current", () => {
    const { container } = renderCalendar({
      year: 2024,
      month: 3,
      today: "2024-03-15",
    });

    expect(dayButton(container, "2024-03-15").getAttribute("aria-current")).toBe(
      "date"
    );
    expect(
      container.querySelectorAll('[role="gridcell"][aria-current="date"]')
    ).toHaveLength(1);
  });

  it("renders at most three event markers plus an overflow count", () => {
    const events: CalendarEvent[] = [
      { id: "one", date: "2024-03-10", title: "One" },
      { id: "two", date: "2024-03-10", title: "Two" },
      { id: "three", date: "2024-03-10", title: "Three" },
      { id: "four", date: "2024-03-10", title: "Four" },
      { id: "invalid", date: "2024-02-30", title: "Invalid" },
    ];
    const { container } = renderCalendar({ calendarEvents: events });
    const cell = dayButton(container, "2024-03-10");

    expect(cell.querySelectorAll(".dcf-calendar__marker")).toHaveLength(3);
    expect(
      cell.querySelector(".dcf-calendar__marker-more")?.textContent
    ).toContain("+1");
    expect(cell.getAttribute("aria-label")).toContain(
      "One, Two, Three, Four"
    );
    expect(
      container.querySelectorAll(".dcf-calendar__marker")
    ).toHaveLength(3);
  });

  it("keeps exactly one day in the tab order using the selected date", () => {
    const { container } = renderCalendar({ selectedDate: "2024-03-12" });

    expect(tabbable(container)).toBe("2024-03-12");
    expect(
      container.querySelectorAll('[role="gridcell"][tabindex="-1"]')
    ).toHaveLength(41);
  });

  it("falls back to today then the first in-month day for the tab stop", () => {
    const { container, rerender } = renderCalendar({ today: "2024-03-15" });
    expect(tabbable(container)).toBe("2024-03-15");

    rerender({ today: "2024-01-01" });
    expect(tabbable(container)).toBe("2024-03-01");
  });

  it("moves the roving tab stop with arrow Home and End keys", () => {
    const { container } = renderCalendar({ selectedDate: "2024-03-13" });

    press("ArrowRight", dayButton(container, "2024-03-13"));
    expect(tabbable(container)).toBe("2024-03-14");

    press("ArrowDown", dayButton(container, "2024-03-14"));
    expect(tabbable(container)).toBe("2024-03-21");

    press("Home", dayButton(container, "2024-03-21"));
    expect(tabbable(container)).toBe("2024-03-18");

    press("End", dayButton(container, "2024-03-18"));
    expect(tabbable(container)).toBe("2024-03-24");

    press("ArrowUp", dayButton(container, "2024-03-24"));
    expect(tabbable(container)).toBe("2024-03-17");

    press("ArrowLeft", dayButton(container, "2024-03-17"));
    expect(tabbable(container)).toBe("2024-03-16");
  });

  it("requests the adjacent month when keyboard navigation crosses a boundary", () => {
    const emitted: CalendarMonthChangeEvent[] = [];
    const { container, rerender } = renderCalendar({
      selectedDate: "2024-03-31",
      onMonthNavigate: (event) => emitted.push(event),
    });

    press("ArrowRight", dayButton(container, "2024-03-31"));
    expect(emitted.at(-1)).toEqual({
      year: 2024,
      month: 4,
      previousYear: 2024,
      previousMonth: 3,
      direction: "next",
    });

    rerender({ selectedDate: "2024-03-01" });
    press("ArrowLeft", dayButton(container, "2024-03-01"));
    expect(emitted.at(-1)).toEqual({
      year: 2024,
      month: 2,
      previousYear: 2024,
      previousMonth: 3,
      direction: "previous",
    });
  });

  it("builds the accessible day label from the date and event titles", () => {
    const { container } = renderCalendar({
      calendarEvents: [
        { id: "e", date: "2024-03-10", title: "Design review" },
      ],
    });
    const label = dayButton(container, "2024-03-10").getAttribute("aria-label");

    expect(label).toContain("10 March 2024");
    expect(label).toContain("Design review");
  });

  it("joins the theme root classes with the caller className and prefixes ids", () => {
    const { container, rerender } = renderCalendar();
    const section = () => container.querySelector("section") as HTMLElement;
    const generated = container.querySelector("h2")?.id ?? "";
    expect(generated).toMatch(/^[A-Za-z0-9_-]+-title$/);
    expect(generated.length).toBeGreaterThan("-title".length);

    rerender({ className: "caller-calendar custom-width" });
    expect(hasAllTokens(section(), calendarTheme.root)).toBe(true);
    expect(section().classList.contains("caller-calendar")).toBe(true);
    expect(section().classList.contains("custom-width")).toBe(true);

    rerender({ uid: "calendar-uid" });
    expect(container.querySelector("h2")?.id).toBe("calendar-uid-title");

    rerender({ instanceId: "calendar-instance" });
    expect(container.querySelector("h2")?.id).toBe("calendar-instance-title");
    expect(container.querySelector('[role="grid"]')?.id).toBe(
      "calendar-instance-grid"
    );
  });

  it("accepts the reference props defaults and node event bridge", () => {
    const defaults = renderCalendar();
    expect(defaults.container.querySelectorAll('[role="gridcell"]')).toHaveLength(
      42
    );
    expect(
      defaults.container
        .querySelector('[role="grid"]')
        ?.hasAttribute("aria-multiselectable")
    ).toBe(false);
    defaults.unmount();

    const emit = jest.fn();
    const onDateSelected = jest.fn();
    const onSelectedRangeChange = jest.fn();
    const onRangeSelected = jest.fn();
    const onMonthNavigate = jest.fn();
    const { container, rerender } = renderCalendar({
      node: { emit } as never,
      theme: undefined,
      refreshing: false,
      enableDarkMode: true,
      selectionMode: "range",
      onDateSelected,
      onSelectedRangeChange,
      onRangeSelected,
      onMonthNavigate,
    });

    fireEvent.click(dayButton(container, "2024-03-12"));
    const selection = {
      date: "2024-03-12",
      previousDate: null,
      year: 2024,
      month: 3,
      day: 12,
    };
    expect(onDateSelected).toHaveBeenCalledWith(selection);
    expect(emit).toHaveBeenCalledWith("dateSelectedEvent", selection);
    const startRange = { start: "2024-03-12", end: null };
    expect(onSelectedRangeChange).toHaveBeenCalledWith(startRange);
    expect(emit).toHaveBeenCalledWith("selectedRangeChange", startRange);

    rerender({ selectedRange: startRange });
    fireEvent.click(dayButton(container, "2024-03-15"));
    const completed = { start: "2024-03-12", end: "2024-03-15" };
    expect(onRangeSelected).toHaveBeenCalledWith(completed);
    expect(emit).toHaveBeenCalledWith("selectedRangeChange", completed);
    expect(emit).toHaveBeenCalledWith("rangeSelectedEvent", completed);

    fireEvent.click(navButton(container, "next"));
    expect(onMonthNavigate).toHaveBeenCalledWith({
      year: 2024,
      month: 4,
      previousYear: 2024,
      previousMonth: 3,
      direction: "next",
    });
    expect(emit).toHaveBeenCalledWith("monthNavigateEvent", {
      year: 2024,
      month: 4,
      previousYear: 2024,
      previousMonth: 3,
      direction: "next",
    });
  });

  it("emits monthChanges with direction previous next and today", () => {
    const emitted: CalendarMonthChangeEvent[] = [];
    const { container } = renderCalendar({
      year: 2024,
      month: 3,
      today: "2024-07-12",
      onMonthNavigate: (event) => emitted.push(event),
    });
    fireEvent.click(navButton(container, "previous"));
    fireEvent.click(navButton(container, "next"));
    fireEvent.click(navButton(container, "today"));
    expect(
      emitted.map(({ year, month, direction }) => ({
        year,
        month,
        direction,
      }))
    ).toEqual([
      { year: 2024, month: 2, direction: "previous" },
      { year: 2024, month: 4, direction: "next" },
      { year: 2024, month: 7, direction: "today" },
    ]);
  });

  it("ignores events with an invalid date", () => {
    const { container } = renderCalendar({
      calendarEvents: [{ id: "invalid", date: "2024-02-30", title: "Invalid" }],
    });
    expect(container.querySelectorAll(".dcf-calendar__marker")).toHaveLength(0);
    expect(container.querySelectorAll(".dcf-calendar__markers")).toHaveLength(
      0
    );
    expect(
      Array.from(container.querySelectorAll('[role="gridcell"]')).some((cell) =>
        (cell.getAttribute("aria-label") ?? "").includes("Invalid")
      )
    ).toBe(false);
  });

  it("shows the translated default labels from a catalog that differs from the literals", () => {
    const { container } = renderCalendar(
      {},
      {
        translations: {
          "component.calendar.label": "[[pt] Calendário]",
          "component.calendar.previous_month": "[[pt] Mês anterior]",
          "component.calendar.next_month": "[[pt] Próximo mês]",
          "component.calendar.today": "[[pt] Hoje]",
        },
      }
    );

    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("[[pt] Calendário]");
    expect(navButton(container, "previous").getAttribute("aria-label")).toBe(
      "[[pt] Mês anterior]"
    );
    expect(navButton(container, "next").getAttribute("aria-label")).toBe(
      "[[pt] Próximo mês]"
    );
    expect(navButton(container, "today").textContent?.trim()).toBe(
      "[[pt] Hoje]"
    );
  });

  it("lets a label input override its translation", () => {
    const { container, rerender } = renderCalendar();
    rerender({
      label: "Reservations",
      previousMonthLabel: "Back",
      nextMonthLabel: "Forward",
      todayLabel: "Current date",
    });
    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Reservations");
    expect(navButton(container, "previous").getAttribute("aria-label")).toBe(
      "Back"
    );
    expect(navButton(container, "next").getAttribute("aria-label")).toBe(
      "Forward"
    );
    expect(navButton(container, "today").textContent?.trim()).toBe(
      "Current date"
    );
  });

  it("follows pt when the app language is pt before mount", () => {
    const { container } = renderCalendar(
      { locale: "" },
      { currentLang: "pt" }
    );
    expect(title(container)).toBe("março de 2024");
    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Calendário");
  });

  it("falls back to en when the app language is undefined", () => {
    const { container } = renderCalendar(
      { locale: "" },
      { currentLang: undefined }
    );
    expect(title(container)).toBe("March 2024");
  });

  it("follows the app language when empty", () => {
    const { container, translate } = renderCalendar({ locale: "" });
    expect(title(container)).toBe("March 2024");
    act(() => translate.use("pt"));
    expect(title(container)).toBe("março de 2024");
  });

  it("updates month and weekday names when the language changes", () => {
    const { container, translate } = renderCalendar({ locale: "" });
    expect(title(container)).toBe("March 2024");
    act(() => translate.use("pt"));
    expect(title(container)).toBe("março de 2024");
    expect(
      container
        .querySelectorAll('[role="columnheader"]')[0]
        .getAttribute("aria-label")
    ).toBe("segunda-feira");
  });

  it("uses the set locale over the app language", () => {
    const { container, translate } = renderCalendar({ locale: "de-DE" });
    act(() => translate.use("pt"));
    expect(title(container)).toBe("März 2024");
  });

  it("receives the dark palette class through the media service", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container } = renderCalendar({}, { media });
      const section = () =>
        container.querySelector("section") as HTMLElement;
      expect(section().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(section().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("ignores the media service color scheme when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderCalendar(
        { enableDarkMode: false },
        { media }
      );
      const section = () =>
        container.querySelector("section") as HTMLElement;
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(section().classList.contains("dcf-palette-dark")).toBe(false);
      rerender({ enableDarkMode: true });
      expect(section().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("renders every theme slot and overrides every slot", () => {
    const events: CalendarEvent[] = ["One", "Two", "Three", "Four"].map(
      (eventTitle, index) => ({
        id: `slot-${index}`,
        date: "2024-03-16",
        title: eventTitle,
        color: "#2563eb",
      })
    );
    const rendered = renderCalendar({
      selectedDate: "2024-03-16",
      today: "2024-03-15",
      isDateDisabled: (date) => date === "2024-03-14",
      calendarEvents: events,
    });
    const rangeSlots = new Set<string>([
      calendarTheme.dayInRange,
      calendarTheme.dayRangeStart,
      calendarTheme.dayRangeEnd,
    ]);
    for (const slot of Object.values(calendarTheme)) {
      if (!rangeSlots.has(slot)) {
        expectSlotRendered(slot, rendered.container);
      }
    }
    expectThemeOverrideRendered<ICalendarTheme>({
      theme: calendarTheme,
      rerender: (theme) => rendered.rerender({ theme }),
      container: rendered.container,
    });

    rendered.rerender({
      selectionMode: "range",
      selectedRange: { start: "2024-03-12", end: "2024-03-15" },
    });
    for (const slot of rangeSlots) {
      expectSlotRendered(slot, rendered.container);
    }
    expectThemeOverrideRendered<ICalendarTheme>({
      theme: calendarTheme,
      rerender: (theme) => rendered.rerender({ theme }),
      container: rendered.container,
    });
  });

  it("renders the day variants outside today and selected from the theme", () => {
    const { container } = renderCalendar({
      selectedDate: "2024-03-16",
      today: "2024-03-15",
    });
    expectSlotRendered(calendarTheme.dayOutside, container);
    expectSlotRendered(calendarTheme.dayToday, container);
    expectSlotRendered(calendarTheme.daySelected, container);
  });

  it("applies exactly one border background and text colour utility per state", () => {
    const { container, rerender } = renderCalendar({
      selectedDate: "2024-03-16",
      today: "2024-03-15",
    });
    const states = [
      {
        date: "2024-03-14",
        colors: [
          "border-transparent",
          "bg-transparent",
          "text-gray-900",
          "dark:text-white",
        ],
      },
      {
        date: "2024-03-15",
        colors: [
          "border-primary-500",
          "bg-transparent",
          "text-gray-900",
          "dark:text-white",
        ],
      },
      {
        date: "2024-03-16",
        colors: ["border-primary-500", "bg-primary-500", "text-white"],
      },
      {
        date: "2024-02-26",
        colors: [
          "border-transparent",
          "bg-transparent",
          "text-gray-600",
          "dark:text-gray-400",
        ],
      },
    ];
    for (const state of states) {
      const tokens = dayButton(container, state.date).className
        .split(/\s+/)
        .filter(Boolean);
      const baseColors = tokens.filter((token) =>
        /^(border-(?:transparent|primary-500)|bg-(?:transparent|primary-500)|text-(?:gray-900|gray-600|white))$/.test(
          token
        )
      );
      const darkColors = tokens.filter((token) =>
        /^dark:text-(?:white|gray-400)$/.test(token)
      );
      expect([...baseColors, ...darkColors]).toEqual(state.colors);
    }

    rerender({ selectedDate: "2024-03-15", today: "2024-03-15" });
    const selectedToday = dayButton(container, "2024-03-15");
    expect(selectedToday.classList.contains("dcf-calendar__day--selected")).toBe(
      true
    );
    expect(selectedToday.classList.contains("dcf-calendar__day--today")).toBe(
      false
    );

    rerender({ selectedDate: "2024-02-26", today: "2024-03-15" });
    const selectedOutside = dayButton(container, "2024-02-26");
    expect(
      selectedOutside.classList.contains("dcf-calendar__day--selected")
    ).toBe(true);
    expect(
      selectedOutside.classList.contains("dcf-calendar__day--outside")
    ).toBe(false);

    rerender({ selectedDate: null, today: "2024-02-26" });
    const todayOutside = dayButton(container, "2024-02-26");
    expect(todayOutside.classList.contains("dcf-calendar__day--today")).toBe(
      true
    );
    expect(todayOutside.classList.contains("dcf-calendar__day--outside")).toBe(
      false
    );
  });

  it("keeps white markers on the selected day and applies host marker colors", () => {
    const { container } = renderCalendar({
      selectedDate: "2024-03-15",
      calendarEvents: [
        {
          id: "selected-marker",
          date: "2024-03-15",
          title: "Selected marker",
        },
        { id: "colored", date: "2024-03-10", title: "Colored", color: "#e11d48" },
        { id: "plain", date: "2024-03-11", title: "Plain" },
      ],
    });
    const selected = dayButton(container, "2024-03-15");
    expect(selected.className).toContain(
      "[&_.dcf-calendar__marker]:bg-white!"
    );
    expect(
      selected.querySelector(".dcf-calendar__marker")?.className
    ).toContain("dcf-calendar__marker");
    expect(calendarTheme.day).toContain("focus-visible:outline-offset-2");
    expect(calendarTheme.day).toContain("forced-colors:");
    expect(calendarTheme.day).toContain("motion-reduce:");
    expect(calendarTheme.day).toContain("min-h-(--dcf-control-height)");
    expect(calendarTheme.day).not.toContain("dcf-touch-target");
    expect(calendarTheme.weekday).toContain("text-xs");
    expect(calendarTheme.weekday).not.toContain("max-[640px]:text-[0.65rem]");
    expect(calendarTheme.title).toContain("text-lg");
    expect(calendarTheme.title).not.toContain("max-[640px]:text-base");
    expect(calendarTheme.markerMore).toContain("text-xs");

    expect(
      ["#e11d48", "rgb(225,29,72)"].map((value) => value.replace(/\s/g, ""))
    ).toContain(
      backgroundOf(
        dayButton(container, "2024-03-10").querySelector(
          ".dcf-calendar__marker"
        )
      )
    );
    expect(
      backgroundOf(
        dayButton(container, "2024-03-11").querySelector(
          ".dcf-calendar__marker"
        )
      )
    ).toBe("");
  });

  it("names the region with the label input the translated default and grid roles", () => {
    const { container, rerender } = renderCalendar();
    const region = container.querySelector("section") as HTMLElement;
    expect(region.getAttribute("aria-label")).toBe("Calendar");
    expect(region.hasAttribute("aria-labelledby")).toBe(false);
    rerender({ label: "Bookings" });
    expect(region.getAttribute("aria-label")).toBe("Bookings");
    expect(region.hasAttribute("aria-labelledby")).toBe(false);

    for (const button of Array.from(container.querySelectorAll("button"))) {
      expect(
        button.getAttribute("aria-label") || button.textContent?.trim()
      ).toBeTruthy();
    }
    expect(container.querySelector('[role="grid"]')).toBeTruthy();
    expect(container.querySelectorAll('[role="row"]')).toHaveLength(7);
    expect(container.querySelectorAll('[role="columnheader"]')).toHaveLength(7);
    expect(
      container.querySelectorAll('[role="gridcell"][aria-selected]')
    ).toHaveLength(42);
  });

  it("has no dangling id references", () => {
    const { container } = renderCalendar();
    const ids = new Set(
      Array.from(container.querySelectorAll<HTMLElement>("[id]")).map(
        (element) => element.id
      )
    );
    for (const element of Array.from(
      container.querySelectorAll<HTMLElement>(
        "[for], [aria-describedby], [aria-labelledby]"
      )
    )) {
      for (const attribute of [
        "for",
        "aria-describedby",
        "aria-labelledby",
      ]) {
        const value = element.getAttribute(attribute);
        if (value) {
          for (const id of value.split(/\s+/)) {
            if (!ids.has(id)) {
              throw new Error(`${attribute} -> ${id} is dangling`);
            }
          }
        }
      }
    }
  });

  it("renders under StrictMode and on the server without window and never uses forwardRef", () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/calendar/components/calendar/DecafCalendar.tsx"
      ),
      "utf8"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");

    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafCalendar
            year={2024}
            month={3}
            today="2024-03-15"
            locale="en-GB"
          />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    expect(strict.container.querySelectorAll('[role="gridcell"]')).toHaveLength(
      42
    );
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafCalendar
          year={2024}
          month={3}
          today="2024-03-15"
          locale="en-GB"
          uid="server-uid"
        />
      );
      expect(html).toContain('id="server-uid-title"');
      expect(html).toContain('id="server-uid-grid"');
      expect(html).toContain('role="grid"');
      expect(html).toContain('aria-label="Calendar"');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("does not register ngx-decaf-calendar on import and registers it idempotently on request", () => {
    expect(calendarEntry.DecafCalendar).toBe(DecafCalendar);
    expect(RgxComponentRegistry.get("ngx-decaf-calendar")).toBeUndefined();

    calendarEntry.registerCalendarComponents();
    const entry = RgxRenderingEngine.components("ngx-decaf-calendar");
    expect(entry.component).toBe(DecafCalendar);
    expect(entry.kind).toBe("display");

    expect(() => calendarEntry.registerCalendarComponents()).not.toThrow();
    expect(RgxRenderingEngine.components("ngx-decaf-calendar").component).toBe(
      DecafCalendar
    );
  });

  it("documents the entry and component contracts in the READMEs", () => {
    const entryReadme = fs.readFileSync(
      path.resolve(__dirname, "../../../src/calendar/README.md"),
      "utf8"
    );
    const componentReadme = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/calendar/components/calendar/README.md"
      ),
      "utf8"
    );

    for (const token of [
      "DecafCalendar",
      "registerCalendarComponents",
      "calendarTheme",
      "toDateKey",
      "parseDateKey",
      "normalizeDateKey",
      "normalizeYearMonth",
      "addDaysToDateKey",
      "compareDateKeys",
      "dateKeyInRange",
      "weekdayIndexOf",
      "buildMonthGrid",
      "groupEventsByDate",
      "formatMonthTitle",
      "formatDayLabel",
      "weekdayLabels",
      "Controlled contract",
      "range",
      "no third-party calendar or date library dependency",
      "aliases are removed",
      "ngx-decaf-calendar",
    ]) {
      expect(entryReadme).toContain(token);
    }
    expect(entryReadme).not.toMatch(/\|\s*`Calendar`\s*\|/);

    for (const token of [
      "DecafCalendar",
      "ngx-decaf-calendar",
      "registerCalendarComponents",
      "Gotchas (do not regress)",
      'role="grid"',
      'role="gridcell"',
      "aria-selected",
      "aria-current",
      "dcf-palette-dark",
      "selectionMode",
      "selectedRange",
      "onSelectedRangeChange",
      "onRangeSelected",
      "onDateSelected",
      "onMonthNavigate",
      "calendarTheme",
      "controlled",
      "aliases are removed",
      "no third-party",
      "theme",
      "component.calendar.range_start",
    ]) {
      expect(componentReadme).toContain(token);
    }
  });
});
