# Reference delta - R24 calendar

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (`80bb2db4 DECAF-26 fix(graph): address reviewer notes on port-field
  teardown and docs`), inspected 2026-12-30.
- The roadmap records `b618a724`. `git -C ../for-angular diff --name-only b618a724..80bb2db4 -- src/calendar/` prints
  no path and `git diff --stat` is empty: every R24 reference path is unchanged from the roadmap pin. No inventory
  entry changes for R24. The reference working tree is read-only for this run; the committed state at `80bb2db4` was
  inspected.
- Dependency determination: the reference `src/calendar/components/calendar/calendar.component.ts` imports only
  `@angular/common`, `@angular/core`, `@ngx-translate/core`, and for-angular helpers (`AngularEngineKeys`,
  `DcfTranslatePipe`, `Dynamic`, `generateRandomValue`, `NgxMediaService`, `IDecafComponent`); it imports no
  Angular-exclusive third-party library and no third-party calendar library. `calendar.utils.ts` is pure
  framework-neutral TypeScript and `theme.ts` is data/types; the component logic is portable to React through the
  shipped `useRgxBase`, `useTranslate`, `useCurrentLang`, `mergeTheme`, `ReactEngineKeys.DARK_PALETTE_CLASS`,
  `useId` and `RgxRenderingEngine.registerComponent`. No row exclusion and no vendor substitution is proposed.
- R24 reference paths inspected at `80bb2db4` (read-only):
  - `src/calendar/README.md` (controlled contract, inputs, outputs, helpers, component details)
  - `src/calendar/public-api.ts` (exports component, utils and theme)
  - `src/calendar/ng-package.json`
  - `src/calendar/components/calendar/calendar.component.ts` (350+ lines; `DcfCalendarComponent`):
    inputs/models `year` current year, `month` current 1-based month, `selectedDate` `null`, `selectedRange` `null`,
    `selectionMode` `'single'`, `isDateDisabled` `null`, `minDate` `null`, `maxDate` `null`, `calendarEvents` `[]`,
    `today` `null`, `locale` `''`, `firstDayOfWeek` `1`, `label` `''`, `previousMonthLabel` `''`, `nextMonthLabel` `''`,
    `todayLabel` `''`, `instanceId` `''`, `className` `''`, `uid` `dcf-calendar-${generateRandomValue()}`,
    `refreshing` `false`, `enableDarkMode` `true`; outputs `dateSelectedEvent`, `rangeSelectedEvent`,
    `monthNavigateEvent`; computed `elementClass`, `resolvedInstanceId`, `effectiveLocale`, `todayKey`, `view`,
    `monthTitle`, `weekdays`, `weeks`, `tabbableDate`; handlers `dayAriaLabel`, `handlePreviousMonth`,
    `handleNextMonth`, `handleGoToToday`, `handleSelect`, `handleDayKeydown`, `selectRangeDate`, `emitDateSelected`,
    `normalizedRange`, `isDateUnavailable`, `emitMonthChange`, `focusAfterRender`, `focusDay`
  - `src/calendar/components/calendar/calendar.component.html` (`<section>` + header previous/title/next/today,
    `role="grid"` with `aria-multiselectable` only in range mode, seven `columnheader` spans, six `role="row"` week
    rows of 42 `button role="gridcell"` days with theme class precedence, `data-calendar-date`, accessible label,
    `aria-selected`, `aria-disabled`, `disabled`, `aria-current="date"`, `tabindex` 0 only on `tabbableDate`, day
    number, up to three `marker` spans with inline `marker.color` and `+N` `markerMore` overflow)
  - `src/calendar/components/calendar/calendar.component.scss` (`:host { display: block; min-width: 0; }` only)
  - `src/calendar/components/calendar/calendar.utils.ts` (13 exported helpers: `toDateKey`, `parseDateKey`,
    `normalizeDateKey`, `normalizeYearMonth`, `addDaysToDateKey`, `compareDateKeys`, `dateKeyInRange`,
    `weekdayIndexOf`, `buildMonthGrid`, `groupEventsByDate`, `formatMonthTitle`, `formatDayLabel`, `weekdayLabels`;
    `Intl.DateTimeFormat(locale)` formatting with `YYYY-MM`/raw-key fallbacks; `buildMonthGrid` accepts
    `selectedRange`, `isDateDisabled`, `minDate`, `maxDate`)
  - `src/calendar/components/calendar/calendar.utils.spec.ts` (23 cases)
  - `src/calendar/components/calendar/calendar.component.spec.ts` (43 cases)
  - `src/calendar/components/calendar/calendar.stories.ts` (Default, FirstDayOfWeek, WithEvents, SelectedDate,
    RangeSelection, Locales, CallerClasses, DarkMode)
  - `src/calendar/components/calendar/theme.ts` (all calendar types plus `ICalendarTheme`/`calendarTheme` with 24
    slots: `root`, `header`, `title`, `nav`, `today`, `icon`, `grid`, `row`, `weekdays`, `weekday`, `day`,
    `dayDefault`, `dayOutside`, `dayToday`, `daySelected`, `dayInRange`, `dayRangeStart`, `dayRangeEnd`, `dayDisabled`,
    `dayNumber`, `markers`, `marker`, `markerMore`)
  - `src/calendar/components/calendar/README.md` (inputs table, outputs table, grid/event behaviour, theme and
    accessibility, date helpers, "Do not regress" list)
- Supporting for-angular docs inspected (read-only): `workdocs/ai/specs/features/entry-component-contract-port-program/roadmap.md`
  row 16 (`calendar`, `DcfCalendarComponent`, `ngx-decaf-calendar`, ported 2026-12-10 at `946806ba`) and
  `workdocs/ai/specs/features/decaf-angular-ui-skill/batch-small-a.md` (calendar entry points), and
  `workdocs/ai/project/instructions.md` decisions (no calendar-specific decision).
- for-react state inspected at base: `src/calendar/Calendar.tsx` (572 lines, `react-day-picker` + `date-fns` wrapper,
  `Calendar`, `CalendarComponent`/`RgxCalendar` aliases, single selection only, English label defaults, `locale`
  default `en-GB`, `events`/`onDateSelected`/`onMonthChange` props), `src/calendar/calendar.types.ts` (10 types,
  missing `CalendarSelectedRange`, `CalendarRangeSelectionEvent`, `CalendarSelectionMode`, disabled/range fields),
  `src/calendar/calendar.utils.ts` (date-fns formatting, no `compareDateKeys`/`dateKeyInRange`, extra
  `MAX_EVENT_MARKERS`/`dayAriaLabel`/`eventMarkers` exports, grid without range/disabled projection),
  `src/calendar/calendar.locales.ts` (date-fns locale table for day-picker), `src/calendar/calendar.css` (199 lines
  legacy CSS), `src/calendar/{index.ts,public-api.ts,README.md}`, six existing calendar specs, `demo/pages/CalendarPage.tsx`,
  `demo/main.tsx:12` (`import "../src/calendar/calendar.css";`), `package.json`/`package-lock.json`
  (`react-day-picker`, `date-fns`, `@date-fns/tz` optional peers), `scripts/bundle-styles.mjs:169-171`,
  `src/tailwind.lib.css` (`@source "./lib/**/*.{ts,tsx}"` only), `src/assets/core.css`.
- Inventory impact: `inventory.md:198` (`DcfCalendarComponent` -> `DecafCalendar`, R24) and `:276`
  (`calendar/calendar.utils.ts` rewrite, R24) stay true; `:447` (`calendar/calendar.locales.ts` rewrite/stays) and
  `:448` (`calendar.types.ts` merge into theme.ts) are superseded by the vendor-drop decision - the locales helper is
  deleted because the reference formats with `Intl`, and the types merge into `theme.ts` as planned. The task allows
  only this row's spec folder, so `inventory.md` is not edited and the superseded line is flagged in `REPORT.md`.
