# DecafCalendar (`ngx-decaf-calendar`)

Controlled month-grid calendar in the `@decaf-ts/for-react/calendar` secondary entry
point. It renders its own fixed six-week grid, supports single-date and range selection,
disabled bounds and callback, host-supplied event markers, translated labels, an `Intl`
locale that follows the application language and the dark palette. There is no third-party
calendar or date library involved.

## Consumer API

```tsx
import {
  DecafCalendar,
  registerCalendarComponents,
  type CalendarEvent,
  type CalendarMonthChangeEvent,
  type CalendarSelectionEvent,
} from "@decaf-ts/for-react/calendar";

registerCalendarComponents();

const [year, setYear] = useState(2024);
const [month, setMonth] = useState(3);
const [selectedDate, setSelectedDate] = useState<string | null>(null);

<DecafCalendar
  year={year}
  month={month}
  selectedDate={selectedDate}
  calendarEvents={events}
  onDateSelected={(event: CalendarSelectionEvent) => setSelectedDate(event.date)}
  onMonthNavigate={(event: CalendarMonthChangeEvent) => {
    setYear(event.year);
    setMonth(event.month);
  }}
/>;
```

`registerCalendarComponents()` registers `ngx-decaf-calendar` as a `display` component and
is never called as an import side effect. `DecafCalendar` is the only component name; the
legacy calendar aliases are removed.

## Props

| Prop                 | Default          | Contract                                                                                                                                                            |
| -------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `theme`              | `calendarTheme`  | Consumer override merged one level deep over `calendarTheme` through `mergeTheme`.                                                                                  |
| `node`               | `undefined`      | Optional engine node handle; events are emitted through `node.emit` as well as the callbacks.                                                                       |
| `year`               | Current year     | Controlled calendar year.                                                                                                                                           |
| `month`              | Current month    | Controlled 1-based month; values outside 1–12 roll into adjacent years.                                                                                             |
| `selectedDate`       | `null`           | Controlled selected local date key (`YYYY-MM-DD`) in single mode.                                                                                                   |
| `selectedRange`      | `null`           | Controlled `{ start, end }` date keys in range mode; `end` stays `null` while the range is being chosen.                                                            |
| `selectionMode`      | `'single'`       | `'single'` selects one date; `'range'` enables interval selection.                                                                                                  |
| `isDateDisabled`     | `null`           | Callback returning `true` disables that local date key. Disabled dates cannot be selected, activated, focused by keyboard or used as the tab stop.                  |
| `minDate`            | `null`           | Inclusive earliest selectable local date key.                                                                                                                       |
| `maxDate`            | `null`           | Inclusive latest selectable local date key.                                                                                                                         |
| `calendarEvents`     | `[]`             | Host-owned events projected onto dates; invalid date keys are ignored and host order is preserved per date.                                                         |
| `today`              | Host clock       | Optional local date key for deterministic rendering.                                                                                                               |
| `locale`             | `''`             | BCP 47 locale for month, weekday and day names. Empty follows the application language, then `en`.                                                                  |
| `firstDayOfWeek`     | `1`              | First grid column (`0` Sunday, `1` Monday).                                                                                                                         |
| `label`              | Translated       | Accessible name of the calendar region; overrides `component.calendar.label`.                                                                                       |
| `previousMonthLabel` | Translated       | Accessible name of the previous-month control; overrides `component.calendar.previous_month`.                                                                       |
| `nextMonthLabel`     | Translated       | Accessible name of the next-month control; overrides `component.calendar.next_month`.                                                                               |
| `todayLabel`         | Translated       | Visible label of the today control; overrides `component.calendar.today`.                                                                                           |
| `instanceId`         | `''`             | Optional prefix for rendered ids; otherwise `uid` is used.                                                                                                         |
| `className`          | `''`             | Extra classes joined to the theme root.                                                                                                                             |
| `uid`                | Stable `useId`   | Stable instance id fallback; never uses randomness during render.                                                                                                  |
| `refreshing`         | `false`          | Shared component refresh-state flag.                                                                                                                                |
| `enableDarkMode`     | `true`           | Follows the media service color scheme through `useRgxBase`; when false the dark palette class is ignored.                                                          |
| `onDateSelected`     | `undefined`      | Receives `{ date, previousDate, year, month, day }` for every activated date.                                                                                       |
| `onRangeSelected`    | `undefined`      | Receives `{ start, end }` when the user completes a range.                                                                                                          |
| `onMonthNavigate`    | `undefined`      | Receives `{ year, month, previousYear, previousMonth, direction }` for previous, next, today and boundary keyboard requests.                                        |
| `onSelectedRangeChange` | `undefined`   | Receives each next controlled range state in range mode: `{ start, end: null }` on start or restart and `{ start, end }` on completion.                             |

## Controlled contract

The host owns `year`, `month`, `selectedDate`, `selectedRange`, `selectionMode` and
`calendarEvents`. The component never mutates them: clicking a date, the navigation
buttons, the today shortcut or crossing a month boundary with the keyboard only emits
callbacks and `node.emit` events. The rendered view changes when the host writes the new
values back into props. The callbacks also emit the original for-angular event names on
`node`: `dateSelectedEvent`, `rangeSelectedEvent`, `monthNavigateEvent` and
`selectedRangeChange`.

## Range rules

Range selection is opt-in through `selectionMode="range"`; the grid then exposes
`aria-multiselectable="true"`. The first activation emits `{ start, end: null }`. A second
activation on or after the start completes the range and emits `{ start, end }` plus
`onRangeSelected`. An earlier date restarts the range as `{ start, end: null }`. After a
completed range the next activation begins a fresh range. Range state stays in props while
the host changes the displayed month.

## Grid, events and keyboard

The grid always contains six rows of seven day buttons. Leading and trailing dates remain
selectable unless disabled by `isDateDisabled`, `minDate` or `maxDate`. A day shows at most
three event markers with the host color inline plus a `+N` overflow count. Event titles are
appended to the localized accessible day label, together with the translated
`component.calendar.range_start` and `component.calendar.range_end` names.

Exactly one enabled day participates in the tab order, chosen in this order: the focused
date, the selected date or range start, today, the first enabled in-month day, the first
enabled day. Arrow keys move by one day (`ArrowLeft`/`ArrowRight`) or one week
(`ArrowUp`/`ArrowDown`); `Home` and `End` move to the `firstDayOfWeek` week edges. Disabled
dates are skipped (up to 42 attempts), focus returns to the target after render and
crossing a month boundary emits a month request while preserving the controlled view. The
today shortcut does nothing when today is invalid or unavailable.

## Accessibility and theme

The region is a `<section>` named by `label` or the translated `component.calendar.label`.
The grid uses `role="grid"` with `role="columnheader"` weekday cells and six `role="row"`
rows of 42 `button role="gridcell"` days. Days expose `aria-label`, `aria-selected`,
`aria-disabled`, native `disabled`, `aria-current="date"` on today and `data-calendar-date`.
`calendarTheme` in `theme.ts` is the type-only theme map with the 23 slots `root`, `header`,
`title`, `nav`, `today`, `icon`, `grid`, `row`, `weekdays`, `weekday`, `day`, `dayDefault`,
`dayOutside`, `dayToday`, `daySelected`, `dayInRange`, `dayRangeStart`, `dayRangeEnd`,
`dayDisabled`, `dayNumber`, `markers`, `marker` and `markerMore`; it is copied byte for byte
from the reference. Override one or more slots through `theme`. The root carries
`dcf-palette-dark` while the media service reports dark and `enableDarkMode` is not
`false`. Native buttons expose translated accessible names and visible focus outlines; the
selected state paints markers white.

## Gotchas (do not regress)

- Keep month navigation and selection controlled by the host props.
- Keep default single-date mode and its `selectedDate` / `onDateSelected` contract.
- Keep range state while navigating between months and the start/complete/restart/fresh
  rules.
- Keep the fixed 42-cell grid, the roving tab stop and disabled-date keyboard skipping.
- Keep invalid date events out of the rendered grid.
- Keep translated empty label defaults, the app-language locale fallback and the dark
  palette class behavior.
- Do not add a third-party calendar vendor, an HTML string sink or a `forwardRef`.
- Do not re-introduce the removed legacy component aliases.

## Tests and story

Contract spec: `tests/unit/components/calendar.spec.tsx`.
Helpers spec: `tests/unit/calendar-utils.spec.ts`.
Theme parity spec: `tests/unit/calendar-theme-parity.spec.ts`.
Story: `src/calendar/components/calendar/DecafCalendar.stories.tsx`.
Run the contracts with
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/calendar.spec.tsx tests/unit/calendar-utils.spec.ts tests/unit/calendar-theme-parity.spec.ts`.
