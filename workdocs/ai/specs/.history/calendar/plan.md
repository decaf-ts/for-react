# Calendar

**Approved**: 2026-12-30 - user: "R24 calendar planning. Owner prioritizes three independent component rows concurrently. Plan calendar R24 using current for-angular reference under its own `workdocs/ai/specs/features/` folder. R13-R15 and R19-R21 are uncommitted; other delegates actively write other areas, preserve all their files and don't run heavy global gates while concurrent. Determine whether the implementation depends on an Angular-exclusive library without a framework-neutral core; if so identify and document exclusion rather than proposing substitution. Identify precise ownership, dependencies, focused tests, integration boundaries and valid parallel execution. Exclude builders and graph; defer page features. No implementation, commit, push, install, worktree, subagent or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R24 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `80bb2db4` (`DECAF-26_newForAngular`; `src/calendar/` is unchanged
from the roadmap pin `b618a724` - `evidence/reference-delta.md`).

**Dependency determination:** no exclusion. The reference `DcfCalendarComponent` imports only Angular framework modules
(`@angular/core`, `@angular/common`), `@ngx-translate/core`, and for-angular helpers (`DcfTranslatePipe`, `Dynamic`,
`generateRandomValue`, `NgxMediaService`, `AngularEngineKeys`). It depends on no Angular-exclusive third-party library
and on no third-party calendar library at all: the month grid is rendered by the reference template from the pure
TypeScript `calendar.utils.ts` helpers and `theme.ts` data. That framework-neutral core plus the component logic maps
to React through the shipped `useRgxBase`, `useTranslate`, `useCurrentLang`, `useId`,
`ReactEngineKeys.DARK_PALETTE_CLASS` and `RgxRenderingEngine.registerComponent`; nothing needs substituting. The
existing for-react `react-day-picker` + `date-fns` wrapper is for-react's own older vendor, not a dependency of the
reference, and the reference contract (reference markup, range restart rules, disabled skipping, roving tabindex,
24 theme slots) is implemented by the reference's own grid.

## Problem

An application that imports `@decaf-ts/for-react/calendar` does not get the current for-angular calendar contract. The
entry still exports the older `Calendar` component with the forbidden `CalendarComponent`/`RgxCalendar` aliases and a
`react-day-picker` + `date-fns` wrapper that supports only single-date selection and one layout: it has no
`selectionMode`/`selectedRange`/`rangeSelectedEvent` range selection, no `isDateDisabled`/`minDate`/`maxDate` bounds,
no `theme.ts`, no `theme` override, no `refreshing`, `enableDarkMode` or `uid` props, no `ngx-decaf-calendar`
registration, no component folder, story or folder README, and no `component.calendar.*` translations: it hard-codes
English labels and defaults `locale` to `en-GB` instead of following the application language. Its styling lives in a
private `calendar.css` whose classes do not match the reference Tailwind `calendarTheme` slots, its `calendar.utils.ts`
lacks the reference range/disabled projection and `compareDateKeys`/`dateKeyInRange` helpers, and its
`calendar.types.ts` is not the reference type set. The demo page imports the old symbol and the root stylesheet
bundle still carries the old stylesheet. R13-R15 do not touch any calendar path, the shipped i18n catalogs already
carry every `component.calendar.*` key in English and Portuguese, and the row is blocked by nothing outside itself.

The people who pay are every application that embeds the calendar and every user who needs a range or a constrained
date set, assistive-technology users who lose the reference roving tabindex, disabled-date skipping, range endpoint
names and translated labels, dark-palette users, consumers that resolve `ngx-decaf-calendar` from a model, and R33 when
it rebuilds the demo and would otherwise carry an old-style entry.

When this ships, `@decaf-ts/for-react/calendar` exports one `DecafCalendar` function component with the complete
reference contract - controlled month and selection, single and range selection, disabled bounds and callback,
reference roles/names/keyboard paths/focus return, printed events with markers and overflow, translated labels,
locale that follows the application language, dark palette class, theme override and `node` event bridge - plus the
reference `calendar.utils.ts` helpers, the reference `calendarTheme` and types, and the explicit
`registerCalendarComponents()` registration for `ngx-decaf-calendar`; the old component, aliases, locale helper, CSS
file and consumer expectations are gone.

## Shape

This reuses the R02 `useRgxBase`/`useTranslate`/`useCurrentLang`/`ReactEngineKeys`, the R01 `mergeTheme`/`ThemeOverride`
and `RgxRenderingEngine.registerComponent`/`RgxComponentRegistry`, the R05 Tailwind theme and tokens, the shipped
`component.calendar.*` catalogs and the `decaf-react-component` component pattern; it duplicates none of them. The
rules that change an outcome (local date keys and week/month normalization, fixed 42-cell grid with range and bounds
projection, translated label defaults, locale fallback, roving tabindex and keyboard movement skipping disabled days,
range start/complete/restart sequencing, month/today event payloads) run in `calendar.utils.ts` and `DecafCalendar.tsx`,
reachable by Jest through jsdom and React Testing Library.

The path:

1. input: `<DecafCalendar ... />` or a model/registry lookup through `RgxRenderingEngine` (exists) renders
   `DecafCalendar.tsx` (door 2), which merges `calendarTheme` (door 1) through `mergeTheme` (exists) and resolves
   locale, language, translations and the dark palette through `useRgxBase`, `useTranslate` and `useCurrentLang`
   (exists)
2. `DecafCalendar.tsx` (door 2) computes `view` with `normalizeYearMonth` from `calendar.utils.ts` (door 1), `todayKey`,
   `effectiveLocale`, `monthTitle` and `weekdays` with `formatMonthTitle`/`weekdayLabels` (door 1), and `weeks` with
   `buildMonthGrid` (door 1) over the controlled `year`, `month`, `selectedDate`/`selectedRange`, `selectionMode`,
   `isDateDisabled`, `minDate`, `maxDate` and `calendarEvents`
3. the component renders the reference `<section>`/header/grid markup from `theme.ts` slots (door 1), with exactly one
   `tabbableDate` (focus date, selection/range start, today, first enabled in-month day, first enabled day) and the
   accessible day label from `formatDayLabel` (door 1) plus the translated `range_start`/`range_end` names and the
   day's event titles
4. a day activation emits `onDateSelected` and `node.emit("dateSelectedEvent", payload)` through the `node` handle
   (exists) and, in range mode, computes the next controlled range and emits
   `onSelectedRangeChange`/`node.emit("selectedRangeChange", range)` and on completion
   `onRangeSelected`/`node.emit("rangeSelectedEvent", payload)`; previous/next/today buttons and boundary keyboard
   movement emit `onMonthNavigate`/`node.emit("monthNavigateEvent", payload)` without changing the controlled view;
   focus moves after render to the requested day
5. `public-api.ts` and `register-calendar.ts` (door 4) export the sixteen runtime names and the types, and
   `registerCalendarComponents()` calls `RgxRenderingEngine.registerComponent("ngx-decaf-calendar", DecafCalendar,
   { kind: "display" })` (exists) with no import side effect
6. out: `CalendarPage.tsx` (door 5) is migrated to `DecafCalendar` and its renamed props; `demo/main.tsx` drops the
   deleted CSS import; `tests/integration/calendar-packaging.spec.ts` (door 5) proves the emitted `./calendar`
   entry exposes the sixteen runtime names in ESM and CJS without evaluating any optional vendor; the Tailwind source
   and shared stylesheet bundle follow the new Tailwind-only component (door 5)

```mermaid
flowchart TD
    A["DecafCalendar (door 2)"] --> B["useRgxBase + useTranslate + useCurrentLang (exists)"]
    A --> C["calendar.utils.ts (door 1)"]
    A --> D["theme.ts calendarTheme + types (door 1)"]
    A --> E["mergeTheme + ReactEngineKeys (exists)"]
    A --> F["register-calendar.ts + public-api.ts (door 4)"]
    F --> G["RgxRenderingEngine.registerComponent (exists)"]
    H["CalendarPage.tsx (door 5)"] --> A
    I["demo/main.tsx + tailwind.lib.css + bundle-styles.mjs (door 5)"] --> A
    J["calendar tests + packaging spec (door 5)"] --> A
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "calendar" is a single-select `react-day-picker` wrapper with hard-coded English labels and a private CSS sheet; now the reference own-grid calendar with controlled single/range selection, disabled bounds, reference roles/keyboard/markers, `Intl` labels and i18n defaults, plus the reference helper and theme/type surface |
| engine | no engine module changes; `RgxRenderingEngine.registerComponent` and `RgxComponentRegistry` (exists) register `ngx-decaf-calendar` as `display` from `registerCalendarComponents()` |
| hooks | `useRgxBase`, `useTranslate`, `useCurrentLang` (exists) are reused unchanged; the component uses React effect/ref/state/`useId` hooks for focus and stable ids |
| components | new `src/calendar/components/calendar/` folder (`DecafCalendar.tsx`, `theme.ts`, `README.md`, `DecafCalendar.stories.tsx`); `src/calendar/register-calendar.ts`; old `Calendar.tsx`, `calendar.types.ts`, `calendar.locales.ts` and `calendar.css` deleted |
| stored data | nothing persisted; no storage key, model or catalog changes; the shipped `component.calendar.*` keys are reused |
| readers | `src/calendar/public-api.ts`, `src/calendar/index.ts`, `src/calendar/README.md`, `src/calendar/calendar.utils.ts`, `demo/pages/CalendarPage.tsx`, `demo/main.tsx`, the four existing calendar specs, `tests/unit/styling/styles-bundle.spec.ts`, `tests/integration/for-react-declaration-resolution.spec.ts`, `package.json`, `scripts/bundle-styles.mjs`, `src/tailwind.lib.css` and `src/assets/core.css` read the new names and no-vendor surface |

Data: none - the calendar is presentation only; it reads controlled props and host events and computes the 42-cell grid
and event payloads in memory, persisting, migrating and backfilling nothing.

```mermaid
stateDiagram-v2
    [*] --> SingleMode : selectionMode single
    [*] --> RangeIdle : selectionMode range
    SingleMode --> SingleSelected : date activated -> onDateSelected
    SingleSelected --> SingleSelected : another date activated
    RangeIdle --> RangeStart : first date activated -> onSelectedRangeChange start/end null
    RangeStart --> RangeStart : date before start -> restart start/end null
    RangeStart --> RangeComplete : date on/after start -> end set + onRangeSelected
    RangeComplete --> RangeIdle : next date activated -> fresh start/end null
    SingleMode --> SingleMode : monthNavigateEvent / controlled props update view
    RangeIdle --> RangeIdle : monthNavigateEvent / controlled props update view
```

## Surface

None - no HTTP route. The exported TypeScript surface of the `./calendar` subpath (component, registration,
helpers, theme, types) is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Helpers, theme, types and vendor boundary | `src/calendar/calendar.utils.ts` exports exactly `toDateKey`, `parseDateKey`, `normalizeDateKey`, `normalizeYearMonth`, `addDaysToDateKey`, `compareDateKeys`, `dateKeyInRange`, `weekdayIndexOf`, `buildMonthGrid`, `groupEventsByDate`, `formatMonthTitle`, `formatDayLabel` and `weekdayLabels` with reference local-date semantics, `Intl.DateTimeFormat(locale)` labels (invalid locale -> `YYYY-MM` month or raw key day), `buildMonthGrid` accepting `selectedRange`, `isDateDisabled`, `minDate` and `maxDate`; `src/calendar/components/calendar/theme.ts` exports the reference types (`CalendarWeekday = 0\|1\|2\|3\|4\|5\|6`, `CalendarMonthDirection = 'previous'\|'next'\|'today'`, `CalendarEvent<T = unknown>` with `id/date/title/color?/data?`, `CalendarDay` with `date/year/month/day/inMonth/isToday/isSelected/isRangeStart/isRangeEnd/isInRange/isDisabled/events`, `CalendarWeek { key; days }`, `CalendarSelectionEvent { date; previousDate; year; month; day }`, `CalendarSelectedRange { start; end: string \| null }`, `CalendarRangeSelectionEvent { start; end }`, `CalendarSelectionMode = 'single' \| 'range'`, `CalendarMonthChangeEvent { year; month; previousYear; previousMonth; direction }`, `CalendarMonthGridOptions` with `year/month/firstDayOfWeek/today/selected/events/selectedRange?/isDateDisabled?/minDate?/maxDate?`, `CalendarWeekdayLabel { short; long }`, `ICalendarTheme` with 24 slots `root`, `header`, `title`, `nav`, `today`, `icon`, `grid`, `row`, `weekdays`, `weekday`, `day`, `dayDefault`, `dayOutside`, `dayToday`, `daySelected`, `dayInRange`, `dayRangeStart`, `dayRangeEnd`, `dayDisabled`, `dayNumber`, `markers`, `marker`, `markerMore`) and `calendarTheme` `as const satisfies ICalendarTheme` byte-equal to for-angular `80bb2db4` with only `import type` lines; `calendar.types.ts`, `calendar.locales.ts` and `calendar.css` deleted; no file under `src/calendar/` imports `react-day-picker`, `date-fns` or `@date-fns/tz` | Keeping the `react-day-picker` + `date-fns` wrapper under POLICY P2 or porting a substitute calendar library: the reference renders its own grid and is the behaviour source (POLICY Sources of truth), its range restart rule, disabled keyboard skipping, roving tabindex and 42-button role-grid DOM do not hold on the day-picker contract; the reference depends on no Angular-exclusive library (plan `## Problem`, `evidence/PROPOSALS.md` Fork A) |
| 2. `DecafCalendar` folder, props and rendering contract | `src/calendar/components/calendar/{DecafCalendar.tsx,theme.ts,README.md,DecafCalendar.stories.tsx}`: `DecafCalendarProps<T = unknown>` keeps the reference input names/defaults (`theme?: ThemeOverride<ICalendarTheme>`, `node?: IRgxNode`, `year?: number` current year, `month?: number` current month, `selectedDate?: string \| null` `null`, `selectedRange?: CalendarSelectedRange \| null` `null`, `selectionMode?: CalendarSelectionMode` `'single'`, `isDateDisabled?: ((date: string) => boolean) \| null` `null`, `minDate?: string \| null` `null`, `maxDate?: string \| null` `null`, `calendarEvents?: readonly CalendarEvent<T>[]` `[]`, `today?: string \| null` `null`, `locale?: string` `''`, `firstDayOfWeek?: CalendarWeekday` `1`, `label?: string` `''`, `previousMonthLabel?: string` `''`, `nextMonthLabel?: string` `''`, `todayLabel?: string` `''`, `instanceId?: string` `''`, `className?: string` `''`, `uid?: string` stable `useId` fallback, `refreshing?: boolean` `false`, `enableDarkMode?: boolean` `true`, `onDateSelected`, `onRangeSelected`, `onMonthNavigate`, `onSelectedRangeChange`); function component, no `forwardRef`, `StrictMode` and SSR safe; renders `section` with `mergeTheme(calendarTheme, theme)` root + `className` + `dcf-palette-dark` while dark and `enableDarkMode` is not false + `aria-label` label or translated `component.calendar.label`, header previous/next buttons (`data-calendar-nav="previous"\|"next"`, translated labels), `h2` id `<instanceId\|\|uid>-title` `aria-live="polite"` month title, today button (`data-calendar-nav="today"`, translated text), grid `div` id `<instanceId\|\|uid>-grid` `role="grid"` `aria-label` month title `aria-multiselectable` only in range mode, 7 `role="columnheader"` spans with `aria-label` long label and short text, 6 `role="row"` rows with 42 `button role="gridcell"` cells carrying the theme class precedence (`daySelected` when start/end coincide, else `dayRangeStart`, else `dayRangeEnd`, else `dayInRange`, else `daySelected`, else `dayToday`, else `dayOutside`/`dayDefault`) plus `dayDisabled`, `data-calendar-date`, accessible day label, `aria-selected`, `aria-disabled`, `disabled`, `aria-current="date"` when today, `tabIndex={0}` only on `tabbableDate`, `onClick`/`onKeyDown`, day number and up to 3 `marker` spans with inline host color plus `+N` `markerMore` overflow; stories Default, FirstDayOfWeek, WithEvents, SelectedDate, RangeSelection, Locales, CallerClasses, DarkMode and ThemeOverride; README documents props, controlled contract, range rules, accessibility, theme slots and gotchas; no HTML string sink | Keeping aliases or old props (`Calendar`, `CalendarComponent`, `RgxCalendar`, `events`, `onMonthChange`): AD-015, W6, C6 and E8 allow one name and the reference input/output names; keeping `calendar.css` or day-picker DOM: C4 deletes the old CSS sheet and the reference roles/keyboard/slots are the contract (Fork B) |
| 3. Interaction, locale and event contract | Reference behaviour in `DecafCalendar.tsx`: controlled `year`/`month`/`selectedDate`/`selectedRange`/`calendarEvents` never mutate internally; `view = normalizeYearMonth(finite year else current, finite month else current)`; `todayKey = normalizeDateKey(today) ?? toDateKey(new Date())`; `effectiveLocale = locale \|\| appLanguage \|\| 'en'` where the app language comes from `useCurrentLang` and updates on language change; labels use `label \|\| translate('component.calendar.label')`, `previousMonthLabel \|\| translate('component.calendar.previous_month')`, `nextMonthLabel \|\| translate('component.calendar.next_month')`, `todayLabel \|\| translate('component.calendar.today')`, and range endpoints use `translate('component.calendar.range_start')`/`range_end`; `tabbableDate` picks focused enabled date, then selected/range start, then today, then first enabled in-month day, then first enabled day; previous/next emit `{ year, month, previousYear, previousMonth, direction: 'previous'\|'next' }` normalized without changing the view; today no-ops when today is invalid or unavailable, otherwise emits direction `'today'`, selects today (emitting `dateSelectedEvent` and the range step) and focuses it; `handleSelect` ignores disabled days, sets focus, emits `dateSelectedEvent { date, previousDate, year, month, day }` through `onDateSelected` and `node.emit('dateSelectedEvent', payload)`, and in range mode emits `onSelectedRangeChange(next)`/`node.emit('selectedRangeChange', next)` with `{ start: key, end: null }` on first/earlier/completed activation, `{ start, end: key }` plus `onRangeSelected`/`node.emit('rangeSelectedEvent', payload)` when completing; keyboard handles `ArrowLeft`/`ArrowRight` (±1), `ArrowUp`/`ArrowDown` (±7), `Home`/`End` (week edges for `firstDayOfWeek`), prevents default, skips unavailable dates up to 42 attempts, emits `monthNavigateEvent` when crossing a month and focuses the target after render; disabled dates are unavailable for selection, today, tab stop and keyboard | Leaving labels hard-coded or locale fixed to `en-GB` (fails C7 and the reference locale cases); letting the component mutate controlled month/selection (breaks the controlled contract); range completion on a date before the start instead of restarting (contradicts the reference README/spec) (Fork C) |
| 4. Entry surface and explicit registration | `src/calendar/public-api.ts` exports exactly sixteen runtime names `DecafCalendar`, `registerCalendarComponents`, `calendarTheme`, `toDateKey`, `parseDateKey`, `normalizeDateKey`, `normalizeYearMonth`, `addDaysToDateKey`, `compareDateKeys`, `dateKeyInRange`, `weekdayIndexOf`, `buildMonthGrid`, `groupEventsByDate`, `formatMonthTitle`, `formatDayLabel`, `weekdayLabels`, plus types `CalendarEvent`, `CalendarDay`, `CalendarWeek`, `CalendarSelectionEvent`, `CalendarSelectedRange`, `CalendarRangeSelectionEvent`, `CalendarSelectionMode`, `CalendarMonthChangeEvent`, `CalendarMonthDirection`, `CalendarMonthGridOptions`, `CalendarWeekday`, `CalendarWeekdayLabel`, `ICalendarTheme`, `DecafCalendarProps`; `src/calendar/register-calendar.ts` exports `registerCalendarComponents(): void` calling `RgxRenderingEngine.registerComponent('ngx-decaf-calendar', DecafCalendar, { kind: 'display' })` (idempotent for the same component, never called at import); `src/calendar/index.ts` keeps the namespace JSDoc and re-exports `public-api.ts`; `Calendar.tsx` deleted with no `Calendar`, `CalendarComponent` or `RgxCalendar` alias | Exporting the old aliases or extra `MAX_EVENT_MARKERS`/`dayAriaLabel`/`eventMarkers`/`resolveDateFnsLocale` names, auto-registering at import or adding the tag to `src/lib/components/register-defaults.ts`: W6 forbids aliases, E2 forbids import side effects and gives each entry its own register function, and `register-defaults.ts` is a W3 shared file outside R24 ownership (Fork D) |
| 5. Caller migration, styles, packaging and shared-file boundary | `demo/pages/CalendarPage.tsx` imports `DecafCalendar` and maps `events` -> `calendarEvents`, `onMonthChange` -> `onMonthNavigate` with no page-feature additions; `demo/main.tsx` drops `import "../src/calendar/calendar.css";` keeping all other lines; `src/tailwind.lib.css` gains `@source "./calendar/**/*.{ts,tsx}";` next to existing `@source` lines and `src/assets/core.css` is regenerated with `npm run build:lib-css`; `package.json` drops the `./calendar/styles.css` export; `scripts/bundle-styles.mjs` drops the `bundle(src/calendar, lib/calendar/styles.css, ...)` block; `tests/unit/styling/styles-bundle.spec.ts` drops `"calendar"` from `ENTRIES`; `tests/integration/for-react-declaration-resolution.spec.ts` updates its calendar import/symbol from `RgxCalendar` to `DecafCalendar`; `tests/integration/calendar-packaging.spec.ts` proves the dual ESM+CJS export, sixteen runtime names, no optional vendor evaluation and root isolation; old `tests/unit/calendar.spec.tsx`, `calendar-markers.spec.tsx`, `calendar-css-parity.spec.ts` and `calendar-subpath-isolation.spec.ts` deleted; all shared edits land in the final commit on top of the branch tip, preserving concurrent rows' lines | Rebuilding the demo page, removing or editing `package.json` optional peers, or leaving the old CSS sheet/export: R33 owns the demo and root docs, dependency removal needs a fresh lockfile install forbidden in this row, and C4 deletes the old stylesheet (Fork E; `evidence/PROPOSALS.md`) |

- Nothing else in this change is hard to reverse

## Criteria

### S1: Helpers, theme and types (P1)

**Acceptance Criteria**

1. The `src/calendar/calendar.utils.ts` module SHALL export exactly the thirteen reference helpers `toDateKey`,
   `parseDateKey`, `normalizeDateKey`, `normalizeYearMonth`, `addDaysToDateKey`, `compareDateKeys`, `dateKeyInRange`,
   `weekdayIndexOf`, `buildMonthGrid`, `groupEventsByDate`, `formatMonthTitle`, `formatDayLabel` and `weekdayLabels`,
   SHALL format labels with `Intl.DateTimeFormat(locale)` from a BCP 47 string (invalid locale falls back to `YYYY-MM`
   for the month title and the raw key for the day label), and SHALL keep local `YYYY-MM-DD` keys without UTC drift.
2. WHEN `buildMonthGrid` is called with `selectedRange`, `isDateDisabled`, `minDate` or `maxDate` THEN it SHALL produce
   the fixed six-week 42-cell grid marking `isToday`, `isSelected`, `isRangeStart`, `isRangeEnd`, `isInRange` and
   `isDisabled` and SHALL ignore events with invalid date keys while preserving host order per date.
3. The `src/calendar/components/calendar/theme.ts` module SHALL export every reference calendar type (`CalendarWeekday`,
   `CalendarMonthDirection`, `CalendarEvent`, `CalendarDay`, `CalendarWeek`, `CalendarSelectionEvent`,
   `CalendarSelectedRange`, `CalendarRangeSelectionEvent`, `CalendarSelectionMode`, `CalendarMonthChangeEvent`,
   `CalendarMonthGridOptions`, `CalendarWeekdayLabel`, `ICalendarTheme`) and `calendarTheme` with the 24 reference
   slots byte-equal to for-angular `80bb2db4`, SHALL contain only `import type` lines and SHALL be the single source
   of those types after `calendar.types.ts` is deleted.
4. The files `src/calendar/calendar.types.ts`, `src/calendar/calendar.locales.ts` and `src/calendar/calendar.css` SHALL be
   deleted; no file under `src/calendar/` SHALL import `react-day-picker`, `date-fns` or `@date-fns/tz`.

### S2: `DecafCalendar` component and entry surface (P1)

**Acceptance Criteria**

5. The `src/calendar/components/calendar/` folder SHALL contain `DecafCalendar.tsx`, `theme.ts`, `README.md` and
   `DecafCalendar.stories.tsx`; the stories SHALL export Default, FirstDayOfWeek, WithEvents, SelectedDate,
   RangeSelection, Locales, CallerClasses, DarkMode and ThemeOverride; the component README SHALL document the props,
   controlled contract, range rules, accessibility, theme slots and gotchas.
6. The `DecafCalendar` component SHALL be a React 19 function component (no `forwardRef`) accepting `theme`, `node`, `year`,
   `month`, `selectedDate`, `selectedRange`, `selectionMode`, `isDateDisabled`, `minDate`, `maxDate`, `calendarEvents`,
   `today`, `locale`, `firstDayOfWeek`, `label`, `previousMonthLabel`, `nextMonthLabel`, `todayLabel`, `instanceId`,
   `className`, `uid`, `refreshing`, `enableDarkMode`, `onDateSelected`, `onRangeSelected`, `onMonthNavigate` and
   `onSelectedRangeChange` with the reference defaults, SHALL merge `theme` through `mergeTheme`, SHALL use a stable
   `useId` fallback for `uid`, and SHALL render under `StrictMode` and on the server without `window`.
7. WHEN `DecafCalendar` renders THEN it SHALL render the reference `<section>`, header controls, `role="grid"` with 7
   `role="columnheader"` cells and 6 `role="row"` rows of 42 `button role="gridcell"` days, carrying the reference theme
   slot precedence and `dayDisabled`, `data-calendar-date`, accessible day name, `aria-selected`, `aria-disabled`,
   `disabled`, `aria-current="date"` on today, exactly one tabbable day, up to three event markers with inline host
   colors and a `+N` overflow, and no HTML string sink.
8. The `DecafCalendar` component SHALL resolve `effectiveLocale` from an explicit `locale`, then the application language through
   `useCurrentLang`, then `en`, SHALL update month and weekday names when the language changes, SHALL use the
   translated `component.calendar.*` defaults for empty label props, SHALL let label props override translations, and
   SHALL add `ReactEngineKeys.DARK_PALETTE_CLASS` on the root while the media service is dark and `enableDarkMode` is
   not false (ignoring the media scheme when false).
9. WHEN a day is activated in single mode THEN `DecafCalendar` SHALL ignore disabled days and emit
   `onDateSelected` and `node.emit("dateSelectedEvent", payload)` with `{ date, previousDate, year, month, day }`
   without changing the controlled view; WHEN `selectionMode` is `'range'` THEN the grid SHALL expose
   `aria-multiselectable="true"`, the first activation SHALL emit `onSelectedRangeChange` and
   `node.emit("selectedRangeChange", range)` with `{ start, end: null }`, a second activation on or after the start
   SHALL emit `{ start, end }` plus `onRangeSelected` and `node.emit("rangeSelectedEvent", { start, end })`, an
   earlier date SHALL restart at `{ start: key, end: null }`, a completed range SHALL start fresh on the next
   activation, and range state SHALL persist while the host changes months.
10. WHEN previous, next, today or a boundary keyboard move is used THEN `DecafCalendar` SHALL emit `onMonthNavigate`
    and `node.emit("monthNavigateEvent", payload)` with normalized `{ year, month, previousYear, previousMonth,
    direction }` (`previous`, `next` or `today`) and SHALL keep rendering the controlled props until the host updates
    them; the today shortcut SHALL no-op when today is invalid or unavailable, otherwise select and focus today.
11. WHEN dates are bounded, disabled by `isDateDisabled` or reached by keyboard THEN `DecafCalendar` SHALL render
    disabled days with `aria-disabled="true"` and `disabled`, ignore their activation, keep exactly one tabbable date
    in the order focus date, selection/range start, today, first enabled in-month day, first enabled day, SHALL move
    with ArrowLeft/ArrowRight by 1 day, ArrowUp/ArrowDown by 7 days and Home/End to the `firstDayOfWeek` week edges,
    skipping unavailable dates up to 42 attempts, and SHALL focus the target after render.
12. The `src/calendar/public-api.ts` module SHALL export exactly sixteen runtime names (`DecafCalendar`,
    `registerCalendarComponents`, `calendarTheme` and the thirteen helpers) plus the documented types;
    `src/calendar/register-calendar.ts` SHALL export `registerCalendarComponents()` registering
    `ngx-decaf-calendar` as `DecafCalendar` with kind `display`, idempotent for the same component and never called at
    import; `src/calendar/index.ts` SHALL re-export `public-api.ts`; `Calendar.tsx` SHALL be deleted with no
    `Calendar`, `CalendarComponent` or `RgxCalendar` alias exported.

### S3: Callers, styles, packaging and row gates (P1)

**Acceptance Criteria**

13. The `demo/pages/CalendarPage.tsx` page SHALL import `DecafCalendar` and map its props (`events` -> `calendarEvents`,
    `onMonthChange` -> `onMonthNavigate`) while keeping its page content, and `demo/main.tsx` SHALL remove only the
    deleted `../src/calendar/calendar.css` import.
14. The `tests/unit/calendar-utils.spec.ts` spec SHALL be rewritten to the 25 fixed tests; a new
    `tests/unit/components/calendar.spec.tsx` SHALL carry the 41 fixed tests; a new
    `tests/unit/calendar-theme-parity.spec.ts` SHALL carry the parity test; `tests/integration/calendar-packaging.spec.ts`
    SHALL be rewritten to the 6 fixed tests; `tests/unit/calendar.spec.tsx`, `tests/unit/calendar-markers.spec.tsx`,
    `tests/unit/calendar-css-parity.spec.ts` and `tests/unit/calendar-subpath-isolation.spec.ts` SHALL be deleted.
15. The `tests/integration/for-react-declaration-resolution.spec.ts` spec SHALL import `DecafCalendar` in place of
    `RgxCalendar`; `src/tailwind.lib.css` SHALL include `@source "./calendar/**/*.{ts,tsx}";` and `src/assets/core.css`
    SHALL be regenerated with `npm run build:lib-css`; `package.json` SHALL drop the `./calendar/styles.css` export,
    `scripts/bundle-styles.mjs` SHALL drop the calendar bundle block and `tests/unit/styling/styles-bundle.spec.ts`
    SHALL drop `"calendar"` from `ENTRIES`.
16. The `src/calendar/README.md` and component README files SHALL document the new API (component, props, helpers, theme,
    registration, no third-party vendor, no removed aliases) and the row SHALL exit 0 on `npm run lint`,
    `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`,
    `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`,
    `npm run build-storybook` and `npm run build:demo`, keep the five POLICY S2 specs green, record the Storybook
    visual check in light and dark at 375 px and 1280 px in `REPORT.md` with no committed screenshots, and preserve
    the concurrent R13-R15 and R19-R21 working-tree changes.

## Out of scope

| Excluded | Why |
| --- | --- |
| Builders, dashboard/model builder (`src/builders`, R18) and the graph editor (`src/diagrams`, AD-010/R17) | Task instruction excludes builders and graph; R24 touches only `src/calendar/**`, its specs and listed callers/shared lines |
| Page features, routes, shell and demo rebuild | R15 owns pages/routes/shell and R33 owns the demo and root docs; R24 only migrates the `CalendarPage` import/call and removes the deleted CSS import (W2) |
| New calendar capabilities beyond the reference (scheduling, event CRUD, drag-and-drop, time zones, recurrence, separate date-picker changes) | The reference calendar is presentation only and the task defers page features; `DecafDatePicker` is R11's flatpickr component and is untouched |
| Removing `react-day-picker`, `date-fns` or `@date-fns/tz` from `package.json`/`package-lock.json` optional peers | Dependency removal needs manifest and lockfile regeneration and AGENTS forbids dependency changes by hand; the unused optional peer declarations stay harmless and are flagged for R33/cleanup |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md`, `roadmap.md` or the root `README.md`/`workdocs/5-HowToUse.md` | Task allows only this row's spec folder; no for-angular source changed on R24 paths (`evidence/reference-delta.md`); root docs are R33's |
| Keeping a `.css` sheet or `./calendar/styles.css` as a styled entry | C4 deletes the old CSS sheet and the reference SCSS only sets host display/min-width covered by the theme root utilities; the export/bundle entry is removed in the final shared commit |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Roadmap dependency on R16 | Plan and build R24 concurrently with R13-R15/R16 and R19-R21 | The row owns only `src/calendar/**`, its specs, the W2 `CalendarPage`/`demo/main.tsx` lines and clean W3 shared lines; it consumes shipped R01/R02/R05 hooks, `mergeTheme`, `RgxRenderingEngine` and catalogs and never imports an R16-removed symbol; the owner authorizes independent component rows concurrently (`evidence/PLAN.md`) | n - flagged for review |
| Grid implementation and vendor boundary | Port the reference own-grid component and helpers onto React; drop `react-day-picker`/`date-fns` from the entry; no Angular-exclusive library exists so no exclusion or substitution is proposed | Reference is the behaviour source (POLICY Sources of truth); its DOM/roles, range restart, disabled skipping, roving tabindex and theme slots are the contract; existing `react-day-picker` wrapper does not satisfy them (`evidence/PROPOSALS.md` Fork A) | n - flagged for review |
| Manifest peer cleanup | Leave `react-day-picker`, `date-fns` and `@date-fns/tz` optional peer declarations in `package.json`/`package-lock.json`; document the drop in the entry README | Removing dependencies by hand/gate installs are forbidden in this row; the peers are optional and unused, so consumers are unaffected (Fork E) | n - flagged for review |
| Component name, folder and props | `DecafCalendar` only in `src/calendar/components/calendar/`, reference props/defaults, E8 callbacks `onDateSelected`/`onRangeSelected`/`onMonthNavigate`, model write `onSelectedRangeChange`, `node` emits the same event names, `uid` from `useId`, no aliases | AD-015, W6, C6, C9, E2, E4, E8 and the reference input/output names | y - AD-015/W6/C9/E2/E8 |
| Range model in React | `selectedRange` is a controlled prop; the component reports each step through `onSelectedRangeChange` (and `node.emit("selectedRangeChange", range)`) and completion through `onRangeSelected`; the host applies the callback | Angular `model` sets its own value and emits change; React props are controlled per E4/E7 and the skill maps model writes to `on<Prop>Change` (Fork C) | n - flagged for review |
| Registration | Explicit `registerCalendarComponents()` calling `RgxRenderingEngine.registerComponent('ngx-decaf-calendar', DecafCalendar, { kind: 'display' })`, no import side effect | POLICY E2/E3; each entry exports its own register function; `register-defaults.ts` is a W3 shared file | y - POLICY E2/E3 |
| Locale, i18n and theme | `Intl` formatting from BCP 47 locale strings; empty locale follows `useCurrentLang` then `en`; shipped `component.calendar.*` keys reused; `calendarTheme` byte-equal to `80bb2db4`; old CSS deleted and Tailwind utilities emitted by adding `@source` | C2/C7, R02 copied the catalogs whole and both locales already carry the keys, C4 forbids component CSS files | y - POLICY C2/C4/C7/R02 |
| Theme source and generated core CSS | Add `@source "./calendar/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and commit regenerated `src/assets/core.css` in the final shared commit | The shipped zero-setup `styles.css` compiles only from `src/lib`, so calendar utilities would be missing without the source (Fork E) | n - flagged for review |
| Entry imports and spec locations | Relative `../../../lib/...` imports for hooks/engine/theme helpers; Jest plus React Testing Library; component spec at `tests/unit/components/calendar.spec.tsx` per C1 | The build has no package self-alias; AGENTS runner; POLICY C1 | y - POLICY C1/P1/AGENTS.md |
| Demo call-site | Minimal W2 migration of `CalendarPage.tsx` (`events` -> `calendarEvents`, `onMonthChange` -> `onMonthNavigate`) and removal of the deleted CSS import in `demo/main.tsx` | W2 updates callers of renamed/removed symbols and W5 keeps the branch green; R33 owns the demo rebuild; parallel delegates already edited `demo/main.tsx` on other lines | n - flagged for review |
| Inventory file | `inventory.md` stays unedited; its `calendar/calendar.locales.ts` row is superseded by the vendor-drop decision | Task allows only this row's spec folder; no reference path changed (`evidence/reference-delta.md`); the inventory note is recorded in `REPORT.md` | n - flagged for review |
| Baseline gate | The tsc baseline error in `ChatArtifactEditor.tsx` exists from the concurrent R21 work in progress, not from R24; the implementer re-runs the row tsc gate after R21's caller update lands | Measured at base: `npx tsc --noEmit -p tsconfig.json` exit 2 on `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx:10,121` only; scoped calendar lint and Jest are green (`evidence/baseline-gates.md`) | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules, the task authorization and the assumptions above.

## Differences from the source

- `DecafCalendar` replaces `DcfCalendarComponent` per AD-015; `year`, `month`, `selectedDate`, `selectedRange`,
  `calendarEvents` and `locale` are controlled React props instead of writable Angular signals/models. The Angular
  `selectedRange` model self-update becomes `onSelectedRangeChange` plus `node.emit("selectedRangeChange", range)` and
  the host applies it (the reference README already says the host owns the range).
- Angular outputs `dateSelectedEvent`, `rangeSelectedEvent` and `monthNavigateEvent` become the E8 callbacks
  `onDateSelected`, `onRangeSelected` and `onMonthNavigate` plus `node.emit` with the original event names; the
  `handlers`/`events` registries become the `node` handle per E4.
- `uid` defaults to a stable `useId` value instead of `dcf-calendar-${generateRandomValue()}` because POLICY C9
  forbids `Math.random` during render.
- Translations use `useTranslate`/`useCurrentLang` instead of `DcfTranslatePipe`/`TranslateService`, and the dark
  palette class comes from `useRgxBase`/`ReactEngineKeys.DARK_PALETTE_CLASS` instead of `NgxMediaService.toggleClass`.
- The reference SCSS only sets `:host { display: block; min-width: 0; }`; for-react has no component CSS file and keeps
  `min-w-0`/block layout in the theme root classes (C4).
- `DecafCalendar.stories.tsx` adds the ThemeOverride story and a React controlled-state wrapper to the eight reference
  stories (AD-008, `decaf-react-component`).
- The existing `react-day-picker`/`date-fns` dependency is dropped from the entry and its `calendar.locales.ts` helper
  removed; the reference helpers format with `Intl`. The inventory row that said `calendar/calendar.locales.ts` stays
  is superseded and flagged for review.
- Registration is the explicit `registerCalendarComponents()` export (E2) instead of the Angular `@Dynamic()` import
  side effect.
- Entry production imports use relative `../../../lib/...` paths because the for-react build has no package self-alias.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, S1-S2, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-002, AD-004, AD-008, AD-009, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R24 (`calendar`) deliverables and `src/calendar/` ownership
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R24 target `src/calendar/` and reference `src/calendar/`
- for-angular `80bb2db4` (read-only): `src/calendar/**` (`README.md`, `public-api.ts`,
  `components/calendar/{calendar.component.ts,calendar.component.html,calendar.component.scss,calendar.component.spec.ts,calendar.utils.ts,calendar.utils.spec.ts,calendar.stories.ts,theme.ts,README.md}`),
  `workdocs/ai/specs/features/entry-component-contract-port-program/roadmap.md` (row 16 calendar) and
  `workdocs/ai/project/instructions.md`
- `workdocs/ai/specs/features/calendar/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every skill that suits the row,
collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafCalendar`, its folder, theme, README, story and spec.
- `spec-lean` - plan, checks, proofs and the slice discipline of this row.
- `typescript` - typed calendar props, range/grid types, callbacks and helper signatures.
- `context7-mcp` - current React 19 (`useId`, effects, `StrictMode`, SSR), `Intl.DateTimeFormat` and ARIA grid facts
  before writing them.
- for-angular `decaf-angular-component` - secondary entry layout, `theme.ts`, README, story and registration rules
  (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference component and utils cases (adapted to
  Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the component and helpers.
- for-angular `decaf-angular-renderer` - engine node handle and output/event contract (reference).
- `frontend-design` - craft and critique pass; the reference and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for the grid roles, roving tabindex, names, focus return and contrast.
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 6
- Justification: one React component rewritten to the for-angular contract (own 42-cell grid, controlled single/range
  selection, disabled bounds, roving tabindex/keyboard skipping, focus-after-render, i18n/locale/dark palette, events
  and node bridge, theme override), the reference theme/types merged and utils ported with Intl labels and range
  projection, a type-only theme, README, nine stories and explicit registration, entry surface with old component,
  aliases, locales helper and CSS deleted, caller migration, shared Tailwind source/stylesheet export cleanup,
  rewritten utils/component/packaging specs plus one parity spec and updated guards; no new dependency, no data
  migration and no `src/lib` change.

## Regression test

required: the rewritten `tests/unit/calendar-utils.spec.ts` (25 cases), the new
`tests/unit/components/calendar.spec.tsx` (41 cases) and `tests/unit/calendar-theme-parity.spec.ts` (1 case), and the
rewritten `tests/integration/calendar-packaging.spec.ts` (6 cases) guard the helper surface, range/disabled grid
projection, Intl locale labels, component props/markup/roles/keyboard/range/disabled/i18n/dark/theme/registration,
reference theme parity and the sixteen-name dual-format package surface; the updated
`tests/integration/for-react-declaration-resolution.spec.ts` and `tests/unit/styling/styles-bundle.spec.ts` guard the
emitted declarations and stylesheet bundler; `tests/unit/surface.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/components/theme-contract.spec.tsx`,
`tests/unit/components/theme-parity.spec.ts` and the five POLICY S2 specs stay green; `npm run build:prod && npm run
test:lib`, `npm run build-storybook` and `npm run build:demo` guard the emitted package surface, the stories and the
migrated demo. `checks.md` C12-C15 are the added checks whose proofs include those guard specs and gates.
