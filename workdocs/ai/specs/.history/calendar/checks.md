# Calendar checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run utils: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/calendar-utils.spec.ts`
Run component: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/calendar.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/calendar-theme-parity.spec.ts`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/calendar-packaging.spec.ts`
Run guards: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts tests/unit/styling/styles-bundle.spec.ts tests/integration/for-react-declaration-resolution.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run storybook: `npm run build-storybook`
Run demo: `npm run build:demo`
Plan: `workdocs/ai/specs/features/calendar/plan.md`

15 checks in 3 slices · 5 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
utils 25, component 41, parity 1, packaging 6.

## Checks

### S1 - helpers, theme and types

**C1** - calendar.utils exports exactly the thirteen reference helpers with local date semantics, normalization and comparisons (AC 1)
Proof: run utils | ✓ exports only the reference helper names
Proof: run utils | ✓ zero-pads the local calendar date
Proof: run utils | ✓ reads local fields so a late-evening date does not shift
Proof: run utils | ✓ parses a real local date key at midnight
Proof: run utils | ✓ trims surrounding whitespace
Proof: run utils | ✓ rejects empty malformed and impossible dates
Proof: run utils | ✓ normalizes a Date and a valid key to the same value
Proof: run utils | ✓ returns null for invalid or empty input
Proof: run utils | ✓ keeps an in-range month unchanged
Proof: run utils | ✓ rolls across year boundaries in both directions
Proof: run utils | ✓ truncates fractions and falls back for non-finite values
Proof: run utils | ✓ moves forward and backward across month and year boundaries
Proof: run utils | ✓ returns null for an invalid key
Proof: run utils | ✓ compares date keys and tests inclusive date ranges in either order
Proof: run utils | ✓ positions days according to the first column
Proof: run utils | ✓ returns -1 for an invalid key

**C2** - buildMonthGrid builds the fixed 42-cell grid and projects today, selection, range endpoints, interior, bounds and disabled dates while ignoring invalid events (AC 2)
Proof: run utils | ✓ always builds a fixed six-week grid of seven cells
Proof: run utils | ✓ starts on the configured weekday and marks outside-month cells
Proof: run utils | ✓ honours a Sunday-first grid
Proof: run utils | ✓ projects today selection and grouped events onto the cells
Proof: run utils | ✓ marks inclusive range endpoints interior and applies date bounds plus disabled callback
Proof: run utils | ✓ preserves host order within a date and ignores invalid dates

**C3** - formatMonthTitle, formatDayLabel and weekdayLabels format with Intl and fall back on invalid locale or key (AC 1)
Proof: run utils | ✓ formats the month heading and falls back for an invalid locale
Proof: run utils | ✓ formats a full accessible day label and falls back for the raw key
Proof: run utils | ✓ returns seven short/long weekday pairs in grid order

**C4** - theme.ts exports the reference types and calendarTheme byte-equal to for-angular 80bb2db4 with only type imports and the old types, locales helper, CSS and vendor imports are gone (AC 3, AC 4)
Proof: run parity | ✓ matches calendarTheme to the for-angular reference at 80bb2db4
Proof: run component | ✓ ships the component folder theme stories README and registration helper
Proof: `! test -e src/calendar/calendar.types.ts && ! test -e src/calendar/calendar.locales.ts && ! test -e src/calendar/calendar.css`
Proof: `! grep -rnE "react-day-picker|date-fns|@date-fns" src/calendar`

### S2 - DecafCalendar component and entry surface

**C5** - The component folder, README, stories and registration helper ship with the reference story set and documented contracts (AC 5)
Proof: run component | ✓ ships the component folder theme stories README and registration helper
Proof: run component | ✓ documents the entry and component contracts in the READMEs

**C6** - DecafCalendar accepts the reference props/defaults, merges theme, uses a stable uid, renders under StrictMode and SSR and never uses forwardRef (AC 6)
Proof: run component | ✓ joins the theme root classes with the caller className and prefixes ids
Proof: run component | ✓ accepts the reference props defaults and node event bridge
Proof: run component | ✓ renders under StrictMode and on the server without window and never uses forwardRef

**C7** - DecafCalendar renders the reference section header grid roles day buttons theme slots markers and accessible labels with no HTML sink (AC 7)
Proof: run component | ✓ renders seven weekday headers and a fixed forty-two-cell grid
Proof: run component | ✓ renders at most three event markers plus an overflow count
Proof: run component | ✓ renders every theme slot and overrides every slot
Proof: run component | ✓ renders the day variants outside today and selected from the theme
Proof: run component | ✓ applies exactly one border background and text colour utility per state
Proof: run component | ✓ keeps white markers on the selected day and applies host marker colors
Proof: run component | ✓ names the region with the label input the translated default and grid roles
Proof: run component | ✓ has no dangling id references

**C8** - Locale follows explicit locale, app language and en fallback, translated label defaults update on language change, label props override and the dark palette class follows enableDarkMode (AC 8)
Proof: run component | ✓ shows the translated default labels from a catalog that differs from the literals
Proof: run component | ✓ lets a label input override its translation
Proof: run component | ✓ follows pt when the app language is pt before mount
Proof: run component | ✓ falls back to en when the app language is undefined
Proof: run component | ✓ follows the app language when empty
Proof: run component | ✓ updates month and weekday names when the language changes
Proof: run component | ✓ uses the set locale over the app language
Proof: run component | ✓ receives the dark palette class through the media service
Proof: run component | ✓ ignores the media service color scheme when enableDarkMode is false

**C9** - Single selection emits dateSelectedEvent and range selection follows start, complete, restart and fresh-start rules with callbacks and node events (AC 9)
Proof: run component | ✓ emits the selection with the previous date and marks the selected day
Proof: run component | ✓ keeps single-date selection as the default and does not mark a range grid multi-selectable
Proof: run component | ✓ starts completes restarts and then begins a new range
Proof: run component | ✓ marks every date in the range selected and announces its endpoints
Proof: run component | ✓ retains controlled range selection while the host changes months
Proof: run component | ✓ accepts the reference props defaults and node event bridge

**C10** - Month navigation, today, disabled bounds, roving tabindex, keyboard movement, focus return and accessible day labels match the reference (AC 10, AC 11)
Proof: run component | ✓ normalizes an out-of-range month into the adjacent year
Proof: run component | ✓ disables dates outside bounds or matching the callback and skips them by keyboard
Proof: run component | ✓ activates a range exactly once with Enter and Space
Proof: run component | ✓ emits normalized month changes without changing the controlled view
Proof: run component | ✓ today requests the today month and selects the today date
Proof: run component | ✓ marks the today cell with aria-current
Proof: run component | ✓ keeps exactly one day in the tab order using the selected date
Proof: run component | ✓ falls back to today then the first in-month day for the tab stop
Proof: run component | ✓ moves the roving tab stop with arrow Home and End keys
Proof: run component | ✓ requests the adjacent month when keyboard navigation crosses a boundary
Proof: run component | ✓ builds the accessible day label from the date and event titles
Proof: run component | ✓ emits monthChanges with direction previous next and today
Proof: run component | ✓ ignores events with an invalid date

**C11** - The entry exports exactly sixteen runtime names and the documented types, registers ngx-decaf-calendar explicitly as display and removes the old files and aliases (AC 12)
Proof: run component | ✓ does not register ngx-decaf-calendar on import and registers it idempotently on request
Proof: run packaging | ✓ resolves ./calendar through plain-node ESM and exposes the sixteen exports
Proof: run packaging | ✓ loads ./calendar through plain-node CJS and exposes the sixteen exports
Proof: run utils | ✓ exports only the reference helper names
Proof: `! test -e src/calendar/Calendar.tsx`
Proof: `! grep -rqE "\bRgxCalendar\b|\bCalendarComponent\b" src/calendar demo/pages/CalendarPage.tsx tests/integration/for-react-declaration-resolution.spec.ts`

### S3 - callers, styles, packaging and row gates

**C12** - The demo page and main entry are migrated to DecafCalendar and the updated guard specs stay green (AC 13)
Proof: `grep -q "DecafCalendar" demo/pages/CalendarPage.tsx`
Proof: `grep -q "calendarEvents" demo/pages/CalendarPage.tsx`
Proof: `grep -q "onMonthNavigate" demo/pages/CalendarPage.tsx`
Proof: `! grep -q "onMonthChange" demo/pages/CalendarPage.tsx`
Proof: `! grep -q "calendar.css" demo/main.tsx`
Proof: `grep -q "DecafCalendar" tests/integration/for-react-declaration-resolution.spec.ts`
Proof: run guards | Test Suites: 6 passed, 6 total

**C13** - The packaging spec proves the dual ESM+CJS subpath, sixteen runtime exports, no optional vendor evaluation and root isolation (AC 14)
Proof: run packaging | ✓ declares ./calendar as a dual ESM+CJS export
Proof: run packaging | ✓ resolves ./calendar through plain-node ESM and exposes the sixteen exports
Proof: run packaging | ✓ loads ./calendar through plain-node CJS and exposes the sixteen exports
Proof: run packaging | ✓ loads no react-day-picker or date-fns from the calendar entry
Proof: run packaging | ✓ keeps the calendar surface out of the CJS package root
Proof: run packaging | ✓ keeps the calendar surface out of the ESM package root

**C14** - Tailwind source, regenerated core CSS and shared stylesheet exports follow the Tailwind-only component (AC 14, AC 15)
Proof: `grep -q 'source "./calendar' src/tailwind.lib.css`
Proof: `! grep -q "./calendar/styles.css" package.json`
Proof: `! grep -q 'src", "calendar' scripts/bundle-styles.mjs`
Proof: `! grep -q '"calendar"' tests/unit/styling/styles-bundle.spec.ts`

**C15** - READMEs document the new contracts, every row gate exits 0, the POLICY S2 specs stay green and the visual check and concurrent work preservation are recorded (AC 15, AC 16)
Proof: run component | ✓ documents the entry and component contracts in the READMEs
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Tests:
Proof: run storybook | Storybook build completed successfully
Proof: run demo | built in
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/calendar/REPORT.md`
Proof: `grep -q "R13-R15 preserved" workdocs/ai/specs/features/calendar/REPORT.md`
Proof: `grep -q "R19-R21 preserved" workdocs/ai/specs/features/calendar/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (5) | helpers theme C4 · component folder C5 · interaction C9 · entry surface C11 · caller and styles C12 | - |
| acceptance criteria (16) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C7 · AC8 C8 · AC9 C9 · AC10 C10 · AC11 C10 · AC12 C11 · AC13 C12 · AC14 C13 · AC15 C14 · AC16 C15 | - |
| theme slots (24) | root C7 · header C7 · title C7 · nav C7 · today C7 · icon C7 · grid C7 · row C7 · weekdays C7 · weekday C7 · day C7 · dayDefault C7 · dayOutside C7 · dayToday C7 · daySelected C7 · dayInRange C7 · dayRangeStart C7 · dayRangeEnd C7 · dayDisabled C7 · dayNumber C7 · markers C7 · marker C7 · markerMore C7 · calendarTheme parity C4 | - |
| component props (27) | theme C6 · node C9 · year C6 · month C6 · selectedDate C6 · selectedRange C9 · selectionMode C9 · isDateDisabled C10 · minDate C10 · maxDate C10 · calendarEvents C6 · today C6 · locale C8 · firstDayOfWeek C10 · label C8 · previousMonthLabel C8 · nextMonthLabel C8 · todayLabel C8 · instanceId C6 · className C6 · uid C6 · refreshing C6 · enableDarkMode C8 · onDateSelected C9 · onRangeSelected C9 · onMonthNavigate C10 · onSelectedRangeChange C9 | - |
| stories (9) | Default C5 · FirstDayOfWeek C5 · WithEvents C5 · SelectedDate C5 · RangeSelection C5 · Locales C5 · CallerClasses C5 · DarkMode C5 · ThemeOverride C5 | - |
| runtime exports (16) | DecafCalendar C11 · registerCalendarComponents C11 · calendarTheme C4 · toDateKey C1 · parseDateKey C1 · normalizeDateKey C1 · normalizeYearMonth C1 · addDaysToDateKey C1 · compareDateKeys C1 · dateKeyInRange C1 · weekdayIndexOf C1 · buildMonthGrid C2 · groupEventsByDate C2 · formatMonthTitle C3 · formatDayLabel C3 · weekdayLabels C3 | - |
| types (14) | CalendarEvent C4 · CalendarDay C4 · CalendarWeek C4 · CalendarSelectionEvent C4 · CalendarSelectedRange C4 · CalendarRangeSelectionEvent C4 · CalendarSelectionMode C4 · CalendarMonthChangeEvent C4 · CalendarMonthDirection C4 · CalendarMonthGridOptions C4 · CalendarWeekday C4 · CalendarWeekdayLabel C4 · ICalendarTheme C4 · DecafCalendarProps C6 | - |
| removed symbols and files (6) | Calendar C11 · CalendarComponent C11 · RgxCalendar C11 · calendar.locales.ts C4 · calendar.types.ts C4 · calendar.css C4 | - |
| row specs (4) | calendar-utils C1 · components/calendar C5 · calendar-theme-parity C4 · calendar-packaging C13 | - |
| updated guards (2) | for-react-declaration-resolution C12 · styles-bundle C14 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C15 · security-f3-url-allowlist C15 · barcode-sink-gate C15 · fa1-empty-state-xss C15 · fa2-svg-sanitizer C15 | - |
| row gates (9) | lint C15 · tsc C15 · test:all C15 · build:prod C15 · test:lib C15 · circular C15 · check-program C15 · storybook C15 · build:demo C15 | - |

## Swept

- validation: C1, C2, C8, C10 - local date keys, impossible dates, month rolling, disabled bounds and range/date option validation
- failure modes: C1, C10 - invalid locales, invalid event dates, unavailable today, keyboard attempts over disabled dates
- idempotency: C9, C10, C11 - range restart/fresh-start rules, controlled view unchanged, idempotent tag registration
- authorization: n/a - the calendar renders caller-supplied props and declares no access policy; operation gating belongs to form/engine rows
- concurrency: C6, C9 - StrictMode double render is safe and a stale focus effect never mutates controlled props; one writer per shared file in the final commit
- data lifecycle: n/a - nothing is persisted, migrated or stored; the grid and event payloads are derived in memory from props
- dependency failure: C4, C13 - no optional vendor is loaded by the calendar entry and root isolation stays proven
- state transitions: C9, C10 - single selection, range start/complete/restart/fresh, month navigation and today shortcut
- observability: n/a - the calendar has no logging or metrics requirement; `REPORT.md` records the Storybook visual check and gate output

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the R13-R15
  and in-progress R19-R21 work preserved (`evidence/baseline-gates.md`); reference delta recorded
  (`evidence/reference-delta.md`); shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`);
  the baseline tsc error from the concurrent R21 `ChatArtifactEditor.tsx` work is flagged for the owner
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
