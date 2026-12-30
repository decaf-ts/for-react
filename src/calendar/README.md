# `@decaf-ts/for-react/calendar`

Presentation-only month-grid calendar for embedding in Decaf React screens, exposed as
the `./calendar` subpath export of `@decaf-ts/for-react`. It renders its own fixed
six-week grid with single-date or range selection, disabled bounds and callback,
host-owned event markers, `Intl` month/weekday/day labels and translated label defaults.
It has **no third-party calendar or date library dependency**: the entry formats labels
with `Intl.DateTimeFormat` and renders its own grid.

The calendar does not schedule, persist, load or validate events, and it owns no month or
selection state. Timeline scheduling lives in [`/gantt`](../gantt); `/calendar` only shows
what the host supplies. For the component API see
[`components/calendar/README.md`](./components/calendar/README.md).

## Install

```bash
npm install @decaf-ts/for-react react react-dom
```

No extra package is required for this entry. The manifest still carries unused legacy
optional calendar peer declarations until a manifest cleanup; the calendar entry imports
none of them. Styling uses the shipped Tailwind utilities:

```ts
import "@decaf-ts/for-react/styles.css";
```

## Usage

```tsx
import { useState } from "react";
import {
  DecafCalendar,
  registerCalendarComponents,
  type CalendarEvent,
  type CalendarMonthChangeEvent,
  type CalendarSelectionEvent,
} from "@decaf-ts/for-react/calendar";

registerCalendarComponents();

export function BookingsCalendar() {
  const [year, setYear] = useState(2024);
  const [month, setMonth] = useState(3);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const events: CalendarEvent<{ reference: string }>[] = [
    {
      id: "booking-1",
      date: "2024-03-12",
      title: "Site visit",
      color: "#2563eb",
      data: { reference: "B-1042" },
    },
  ];

  return (
    <DecafCalendar
      year={year}
      month={month}
      selectedDate={selectedDate}
      calendarEvents={events}
      locale="en-GB"
      label="Bookings"
      onDateSelected={(event: CalendarSelectionEvent) =>
        setSelectedDate(event.date)
      }
      onMonthNavigate={(event: CalendarMonthChangeEvent) => {
        setYear(event.year);
        setMonth(event.month);
      }}
    />
  );
}
```

## Controlled contract

The host owns the rendered `year` and `month`, the single `selectedDate`, the controlled
`selectedRange`, `selectionMode` and the `calendarEvents` projected onto dates.
`onDateSelected`, `onMonthNavigate`, `onRangeSelected` and `onSelectedRangeChange` are
notifications, never internal mutations: the same payloads are also emitted on the optional
`node` handle as `dateSelectedEvent`, `monthNavigateEvent`, `rangeSelectedEvent` and
`selectedRangeChange`. Advancing the month in the UI requires the host to apply the emitted
`year`/`month` back to the component. This keeps URL state, data loading and permission
policy in the application.

Range selection is opt-in through `selectionMode="range"`. The first activation reports
`{ start, end: null }`; a second activation on or after the start completes `{ start, end }`
and calls `onRangeSelected`; an earlier date restarts at `{ start, end: null }`; after a
completed range the next activation begins a fresh range. Range state remains in props
while the host changes the displayed month.

The today shortcut requests the today month (`direction: "today"`), selects today and
focuses its cell. It does nothing when today is invalid or disabled by `minDate`, `maxDate`
or `isDateDisabled`.

## Entry exports

The entry exports exactly sixteen runtime names: `DecafCalendar`,
`registerCalendarComponents`, `calendarTheme` and the thirteen date helpers below. The
types exported alongside them are `DecafCalendarProps`, `CalendarEvent`, `CalendarDay`,
`CalendarWeek`, `CalendarSelectionEvent`, `CalendarSelectedRange`,
`CalendarRangeSelectionEvent`, `CalendarSelectionMode`, `CalendarMonthChangeEvent`,
`CalendarMonthDirection`, `CalendarMonthGridOptions`, `CalendarWeekday`,
`CalendarWeekdayLabel` and `ICalendarTheme`. The legacy calendar component aliases are removed;
`DecafCalendar` is the only component name.

### Date helpers

`src/calendar/calendar.utils.ts` exports only these pure helpers, using local date
semantics and BCP 47 locales:

| Helper | Purpose |
| --- | --- |
| `toDateKey` | Formats a `Date` as a local `YYYY-MM-DD` key without UTC drift. |
| `parseDateKey` | Parses a strict `YYYY-MM-DD` key to local midnight; rejects impossible dates. |
| `normalizeDateKey` | Normalizes a `Date` or valid key to `YYYY-MM-DD`, or `null`. |
| `normalizeYearMonth` | Rolls a year/month pair into the 1-based month range. |
| `addDaysToDateKey` | Moves a date key forward or backward across month/year boundaries. |
| `compareDateKeys` | Compares two valid date keys chronologically. |
| `dateKeyInRange` | Tests an inclusive range in either endpoint order. |
| `weekdayIndexOf` | Positions a date in its week for `firstDayOfWeek`, or `-1`. |
| `buildMonthGrid` | Builds the fixed six-week grid with today, selection, range, bounds, disabled and event projection. |
| `groupEventsByDate` | Groups events by date key in host order, ignoring invalid dates. |
| `formatMonthTitle` | Formats the month heading with `Intl`, falling back to `YYYY-MM`. |
| `formatDayLabel` | Formats a full accessible date label with `Intl`, falling back to the raw key. |
| `weekdayLabels` | Returns seven short/long weekday label pairs in grid order. |

## Theme, styling and registration

`calendarTheme` in `components/calendar/theme.ts` holds the 23 Tailwind class slots used by
the component (`root`, `header`, `title`, `nav`, `today`, `icon`, `grid`, `row`,
`weekdays`, `weekday`, `day`, `dayDefault`, `dayOutside`, `dayToday`, `daySelected`,
`dayInRange`, `dayRangeStart`, `dayRangeEnd`, `dayDisabled`, `dayNumber`, `markers`,
`marker`, `markerMore`); it is byte-equal to the reference. Override slots through the
`theme` prop; caller classes join the root through `className`. The library Tailwind source
includes `src/calendar/**` so the shipped stylesheet contains the calendar utilities.

`registerCalendarComponents()` registers `ngx-decaf-calendar` as a `display` component in
`RgxRenderingEngine`; it is idempotent for the same component and is never called as an
import side effect.

Locale, labels and palette: `locale` accepts a BCP 47 string; while empty the component
follows the application language (`useCurrentLang`), then `en`. Empty label props use the
shipped `component.calendar.label`, `component.calendar.previous_month`,
`component.calendar.next_month`, `component.calendar.today`,
`component.calendar.range_start` and `component.calendar.range_end` translations; the
range endpoint names are appended to the accessible day label. The root carries
`dcf-palette-dark` while the media service reports dark and `enableDarkMode` is not false.

## Tests

- `tests/unit/calendar-utils.spec.ts` - the 25 helper contracts.
- `tests/unit/calendar-theme-parity.spec.ts` - `calendarTheme` parity with the reference.
- `tests/unit/components/calendar.spec.tsx` - the 41 component contracts.
- `tests/integration/calendar-packaging.spec.ts` - the built `./calendar` packaging surface.
