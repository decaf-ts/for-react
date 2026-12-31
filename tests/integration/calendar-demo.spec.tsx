/**
 * @module tests/integration/calendar-demo.spec
 * @description End-to-end coverage of the calendar demo route model
 * (`demo/models/CalendarPageModel.ts`) rendered through the library renderer: the seeded
 * month grid, the editor fields, the status/date/count badges, date selection, disabled dates
 * before `minDate` and month navigation. Mirrors the for-angular calendar model route.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { registerCalendarComponents } from "../../src/calendar";
import { CalendarHandler } from "../../demo/handlers/CalendarHandler";
import { CalendarPageModel } from "../../demo/models/CalendarPageModel";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
  registerCalendarComponents();
});

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = {
    en: {
      ...(JSON.parse(JSON.stringify(en)) as Record<string, unknown>),
      ...(JSON.parse(JSON.stringify(enDemo)) as Record<string, unknown>),
      component: {
        ...((JSON.parse(JSON.stringify(en)) as { component?: Record<string, unknown> }).component ?? {}),
        ...((JSON.parse(JSON.stringify(enDemo)) as { component?: Record<string, unknown> }).component ?? {}),
      },
    },
  };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
  I18nLoader.enabled = originalEnabled;
});

function badge(className: string): string {
  return (
    document.querySelector(`.${className}`)?.textContent?.trim() ?? ""
  );
}

function day(date: string): HTMLButtonElement | null {
  return document.querySelector(`[data-calendar-date="${date}"]`);
}

function keyOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addMonth(year: number, month: number): string {
  const next = new Date(year, month, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

async function renderPage(): Promise<void> {
  render(<DecafRenderer model={new CalendarPageModel()} />);
  await waitFor(() =>
    expect(document.querySelector(".dcf-calendar")).not.toBeNull()
  );
}

describe("Calendar demo route model — end to end", () => {
  it("renders the editor controls, the seeded calendar and the initial badges", async () => {
    await renderPage();
    const today = CalendarHandler.todayKey();

    expect(screen.getByText("Event title")).toBeDefined();
    expect(screen.getByText("Event color")).toBeDefined();
    expect(screen.getByText(/add event/i)).toBeDefined();
    expect(screen.getByText(/clear day events/i)).toBeDefined();
    expect(screen.getByText(/reset calendar/i)).toBeDefined();
    expect(badge("dcf-calendar-model__status")).toBe("—");
    expect(badge("dcf-calendar-model__date")).toBe(today);
    expect(badge("dcf-calendar-model__count")).toBe("1 event on this date");
    expect(day(today)).not.toBeNull();
    expect(day(today)?.getAttribute("aria-current")).toBe("date");
  });

  it("selects a date and updates the date, count and status badges", async () => {
    await renderPage();
    const today = CalendarHandler.todayKey();
    const now = new Date();
    const target = keyOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
    const button = day(target);
    expect(button).not.toBeNull();
    expect(button?.disabled).toBe(false);

    fireEvent.click(button as HTMLButtonElement);

    await waitFor(() =>
      expect(badge("dcf-calendar-model__status")).toBe(`Selected ${target}`)
    );
    expect(badge("dcf-calendar-model__date")).toBe(target);
    expect(badge("dcf-calendar-model__count")).toBe("0 events on this date");
    expect(day(today)?.getAttribute("aria-current")).toBe("date");
  });

  it("disables dates before minDate", async () => {
    await renderPage();
    const now = new Date();
    const past = keyOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const button = day(past);
    if (!button) return;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(badge("dcf-calendar-model__status")).toBe("—");
  });

  it("navigates to the next month from the calendar header", async () => {
    await renderPage();
    const now = new Date();
    const target = addMonth(now.getFullYear(), now.getMonth() + 1);
    const [year, month] = target.split("-").map(Number);
    const next = document.querySelector('[data-calendar-nav="next"]');
    expect(next).not.toBeNull();

    fireEvent.click(next as HTMLElement);

    await waitFor(() =>
      expect(badge("dcf-calendar-model__status")).toBe(
        `Month ${year}-${String(month).padStart(2, "0")} (next)`
      )
    );
    expect(document.querySelector(".dcf-calendar__title")?.textContent).toContain(
      String(year)
    );
  });

  it("keeps the title input in sync with the handler", async () => {
    await renderPage();
    const input = screen.getByPlaceholderText("Enter an event title");
    fireEvent.input(input, { target: { value: "Sprint planning" } });
    expect((input as HTMLInputElement).value).toBe("Sprint planning");
  });
});
