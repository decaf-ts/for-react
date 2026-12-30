/**
 * @module stories/calendar
 * @description Storybook stories for DecafCalendar in the CSF3 meta pattern.
 * @summary Covers the controlled calendar through Controls: week starts, event markers,
 * selected date, range selection, locales, caller classes, the dark palette and a theme
 * override. A controlled React wrapper applies the emitted month, selection and range
 * callbacks back into props.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafCalendar, type DecafCalendarProps } from "./DecafCalendar.js";
import { calendarTheme } from "./theme.js";
import type {
  CalendarEvent,
  CalendarMonthChangeEvent,
  CalendarRangeSelectionEvent,
  CalendarSelectedRange,
  CalendarSelectionEvent,
} from "./theme.js";

function ControlledCalendar(args: DecafCalendarProps): React.ReactElement {
  const [year, setYear] = useState(args.year ?? 2024);
  const [month, setMonth] = useState(args.month ?? 3);
  const [selectedDate, setSelectedDate] = useState<string | null>(
    args.selectedDate ?? null
  );
  const [selectedRange, setSelectedRange] =
    useState<CalendarSelectedRange | null>(args.selectedRange ?? null);
  return (
    <DecafCalendar
      {...args}
      year={year}
      month={month}
      selectedDate={selectedDate}
      selectedRange={selectedRange}
      onDateSelected={(event: CalendarSelectionEvent) => {
        args.onDateSelected?.(event);
        setSelectedDate(event.date);
      }}
      onSelectedRangeChange={(range: CalendarSelectedRange) => {
        args.onSelectedRangeChange?.(range);
        setSelectedRange(range);
      }}
      onRangeSelected={(range: CalendarRangeSelectionEvent) => {
        args.onRangeSelected?.(range);
      }}
      onMonthNavigate={(event: CalendarMonthChangeEvent) => {
        args.onMonthNavigate?.(event);
        setYear(event.year);
        setMonth(event.month);
      }}
    />
  );
}

const meta = {
  title: "Entries/Calendar",
  component: DecafCalendar,
  parameters: { layout: "padded" },
  args: {
    year: 2024,
    month: 3,
    selectedDate: "2024-03-15",
    selectionMode: "single",
    selectedRange: null,
    isDateDisabled: (date: string): boolean => date === "__never__",
    minDate: null,
    maxDate: null,
    calendarEvents: [],
    today: "2024-03-15",
    locale: "",
    firstDayOfWeek: 1,
    label: "",
    previousMonthLabel: "",
    nextMonthLabel: "",
    todayLabel: "",
    instanceId: "calendar-story",
    className: "",
    uid: "calendar-story-uid",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
    onDateSelected: fn(),
    onRangeSelected: fn(),
    onMonthNavigate: fn(),
    onSelectedRangeChange: fn(),
  },
  argTypes: {
    year: { control: "number", description: "Controlled calendar year" },
    month: {
      control: "number",
      description: "Controlled 1-based month; out-of-range values roll into adjacent years",
    },
    selectedDate: {
      control: "text",
      description: "Controlled single selected local date key",
    },
    selectedRange: {
      control: "object",
      description: "Controlled range { start, end } date keys",
    },
    selectionMode: {
      control: "inline-radio",
      options: ["single", "range"],
      description: "One-date or start/end range selection",
    },
    calendarEvents: {
      control: "object",
      description: "Host events projected onto dates",
    },
    today: { control: "text", description: "Deterministic today date key" },
    locale: { control: "text", description: "BCP 47 locale; empty follows the app language" },
    firstDayOfWeek: {
      control: "select",
      options: [0, 1, 2, 3, 4, 5, 6],
      description: "First grid column (0 Sunday, 1 Monday)",
    },
    minDate: { control: "text", description: "Earliest selectable date key" },
    maxDate: { control: "text", description: "Latest selectable date key" },
    label: { control: "text", description: "Accessible name of the calendar region" },
    className: { control: "text", description: "Extra classes joined to the theme root" },
    enableDarkMode: {
      control: "boolean",
      description: "Follows the dark palette signal when enabled",
    },
    theme: { control: "object", description: "Theme override merged over calendarTheme" },
  },
} satisfies Meta<typeof DecafCalendar>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default controlled calendar driven by Controls.
 */
export const Default: Story = {
  render: (args) => <ControlledCalendar {...args} />,
};

/**
 * @description Monday-first and Sunday-first grids side by side.
 */
export const FirstDayOfWeek: Story = {
  name: "First day of week",
  render: (args) => (
    <div className="grid gap-6 md:grid-cols-2">
      <section>
        <h3 className="mb-2 font-semibold">Monday first</h3>
        <ControlledCalendar {...args} firstDayOfWeek={1} instanceId="calendar-monday" />
      </section>
      <section>
        <h3 className="mb-2 font-semibold">Sunday first</h3>
        <ControlledCalendar {...args} firstDayOfWeek={0} instanceId="calendar-sunday" />
      </section>
    </div>
  ),
};

/**
 * @description Four events on one date show three markers and a +1 overflow, plus a colored event.
 */
export const WithEvents: Story = {
  name: "With events",
  args: {
    calendarEvents: [
      { id: "design", date: "2024-03-12", title: "Design review", color: "#2563eb" },
      { id: "planning", date: "2024-03-12", title: "Planning", color: "#16a34a" },
      { id: "demo", date: "2024-03-12", title: "Demo", color: "#ea580c" },
      { id: "retro", date: "2024-03-12", title: "Retro", color: "#9333ea" },
      { id: "release", date: "2024-03-20", title: "Release", color: "#dc2626" },
    ] satisfies CalendarEvent[],
  },
  render: (args) => <ControlledCalendar {...args} />,
};

/**
 * @description Single selected date rendered with the selected day slot.
 */
export const SelectedDate: Story = {
  name: "Selected date",
  args: { selectedDate: "2024-03-21" },
  render: (args) => <ControlledCalendar {...args} />,
};

/**
 * @description Range selection with bounds and a disabled date.
 */
export const RangeSelection: Story = {
  name: "Range selection",
  args: {
    year: 2024,
    month: 4,
    selectionMode: "range",
    selectedRange: { start: "2024-03-28", end: "2024-04-03" },
    minDate: "2024-03-01",
    maxDate: "2024-04-30",
    isDateDisabled: (date: string) => date === "2024-04-15",
  },
  render: (args) => <ControlledCalendar {...args} />,
};

/**
 * @description Three explicit locales side by side.
 */
export const Locales: Story = {
  render: (args) => (
    <div className="grid gap-6 lg:grid-cols-3">
      <section>
        <h3 className="mb-2 font-semibold">en-GB</h3>
        <ControlledCalendar {...args} locale="en-GB" instanceId="calendar-en" />
      </section>
      <section>
        <h3 className="mb-2 font-semibold">pt-BR</h3>
        <ControlledCalendar {...args} locale="pt-BR" instanceId="calendar-pt" />
      </section>
      <section>
        <h3 className="mb-2 font-semibold">de-DE</h3>
        <ControlledCalendar {...args} locale="de-DE" instanceId="calendar-de" />
      </section>
    </div>
  ),
};

/**
 * @description Caller classes joined to the theme root.
 */
export const CallerClasses: Story = {
  name: "Caller classes",
  args: {
    className:
      "max-w-xl rounded-xl border border-gray-200 p-4 dark:border-gray-700",
  },
  render: (args) => <ControlledCalendar {...args} />,
};

/**
 * @description Dark palette rendering with the `dcf-palette-dark` root class.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () =>
          document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return (
        <div className="bg-gray-950 p-4">
          <Story />
        </div>
      );
    },
  ],
  render: (args) => <ControlledCalendar {...args} />,
};

/**
 * @description Theme override replacing root and selected-day slots through `theme`.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      root: `${calendarTheme.root} rounded-xl border border-gray-200 p-4 dark:border-gray-700`,
      daySelected: `${calendarTheme.daySelected} font-bold`,
    },
  },
  render: (args) => <ControlledCalendar {...args} />,
};
