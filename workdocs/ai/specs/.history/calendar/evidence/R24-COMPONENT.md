# R24 calendar - component lane evidence (S1-S2)

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd
**Lane scope (task prompt):** R24 slices S1-S2 only: `src/calendar/**` component/utility/entry files,
dedicated calendar unit specs and this evidence file. No commits or push, no shared integration
(demo, package.json, scripts, `src/tailwind.lib.css`, `src/assets/core.css`, packaging/guard specs)
- deferred to the integration lane.
**ai-memory prompt read:** `prompts/for-react-r24-component.md`, page_id
`01a2c70e-8fc5-7046-8b32-8a2f7ad631d0`, `truncated: false`, `total_chars: 1081`.

## Files created

- `src/calendar/components/calendar/theme.ts` - reference types and `calendarTheme` copied from
  for-angular `80bb2db4:src/calendar/components/calendar/theme.ts` (23 slots; only the JSDoc link
  `DcfCalendarComponent.selectedDate` was retargeted to `DecafCalendar`; no imports).
- `src/calendar/components/calendar/DecafCalendar.tsx` - React 19 function component (no ref
  forwarding wrapper) with the reference props/defaults, `mergeTheme`, `useId` fallback, `useRgxBase`/
  `useTranslate`/`useCurrentLang`, reference `<section>`/header/role-grid markup, roving tabstop,
  keyboard movement skipping disabled dates (42 attempts), focus-after-render effect, today shortcut,
  single/range selection with `onSelectedRangeChange`/`onRangeSelected`/`onDateSelected` plus
  `node.emit("selectedRangeChange"|"rangeSelectedEvent"|"dateSelectedEvent")`,
  `onMonthNavigate`/`node.emit("monthNavigateEvent")`, event markers with inline host colors and `+N`.
- `src/calendar/components/calendar/README.md` - component contract (props, controlled contract,
  range rules, grid/keyboard, accessibility, 23 theme slots, registration, gotchas).
- `src/calendar/components/calendar/DecafCalendar.stories.tsx` - CSF3 stories `Default`,
  `FirstDayOfWeek`, `WithEvents`, `SelectedDate`, `RangeSelection`, `Locales`, `CallerClasses`,
  `DarkMode`, `ThemeOverride` with a controlled React wrapper.
- `src/calendar/register-calendar.ts` - explicit idempotent `registerCalendarComponents()` registering
  `ngx-decaf-calendar` as `display`; never called at import.
- `tests/unit/calendar-theme-parity.spec.ts` - 1 fixed test pinned to `80bb2db4` via `git show` +
  `typescript.transpileModule`.
- `tests/unit/components/calendar.spec.tsx` - 41 fixed component tests.
- `workdocs/ai/specs/features/calendar/evidence/R24-COMPONENT.md` - this file.

## Files changed

- `src/calendar/calendar.utils.ts` - rewrote to the thirteen reference helpers (`toDateKey`,
  `parseDateKey`, `normalizeDateKey`, `normalizeYearMonth`, `addDaysToDateKey`, `compareDateKeys`,
  `dateKeyInRange`, `weekdayIndexOf`, `buildMonthGrid` with range/bounds/disabled, `groupEventsByDate`,
  `formatMonthTitle`, `formatDayLabel`, `weekdayLabels`) using `Intl.DateTimeFormat` fallbacks and
  local date keys; imports types from `./components/calendar/theme.js`.
- `src/calendar/public-api.ts` - sixteen runtime exports (`DecafCalendar`,
  `registerCalendarComponents`, `calendarTheme` + thirteen helpers) and the fourteen documented types.
- `src/calendar/index.ts` - namespace JSDoc updated for the new contract; still re-exports
  `public-api.js`.
- `src/calendar/README.md` - entry contract rewritten (no vendor, controlled/range contract, helpers,
  theme, registration, exports, no removed aliases).
- `tests/unit/calendar-utils.spec.ts` - rewritten to the 25 fixed tests.

## Files deleted

- `src/calendar/Calendar.tsx`, `src/calendar/calendar.types.ts`, `src/calendar/calendar.locales.ts`,
  `src/calendar/calendar.css`.
- `tests/unit/calendar.spec.tsx`, `tests/unit/calendar-markers.spec.tsx`,
  `tests/unit/calendar-css-parity.spec.ts`, `tests/unit/calendar-subpath-isolation.spec.ts`.
  DECISION FLAGGED FOR REVIEW: the four obsolete calendar specs are deleted by this lane although the
  prompt's S3 list names them, because they import the deleted `Calendar.tsx`/`calendar.types.ts` and
  assert the removed CSS/vendor entry; they are calendar-only dedicated specs (not shared files) and
  keeping them would leave the unit tree unable to compile. The integration lane keeps
  `tests/integration/calendar-packaging.spec.ts`, `tests/integration/for-react-declaration-resolution.spec.ts`,
  `tests/unit/styling/styles-bundle.spec.ts`, demo, manifest and shared style/build files untouched.

## Code index

`not used: no CodeGraph index (.codegraph/ absent) and no Graphify index (graphify-out/ absent); the
planner's Code map paths were followed.`

## Proofs

### Focused calendar specs (S1 + S2)

Command:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/calendar-utils.spec.ts tests/unit/calendar-theme-parity.spec.ts tests/unit/components/calendar.spec.tsx`

Result (verbatim tail):
```
PASS tests/unit/calendar-theme-parity.spec.ts
  R24 calendar theme parity
    ✓ matches calendarTheme to the for-angular reference at 80bb2db4 (51 ms)

Test Suites: 3 passed, 3 total
Tests:       67 passed, 67 total
Snapshots:   0 total
Time:        2.135 s, estimated 3 s
Ran all test suites matching /tests/unit/calendar-utils.spec.ts|tests/unit/calendar-theme-parity.spec.ts|tests/unit/components/calendar.spec.tsx/.
```
Counts: utils 25, component 41, parity 1 (total 67). All fixed test names from `checks.md` are used.

### Scoped lint

Command: `npx eslint src/calendar tests/unit/calendar-utils.spec.ts tests/unit/calendar-theme-parity.spec.ts tests/unit/components/calendar.spec.tsx`

Result (verbatim): `ESLint: No issues found` (exit 0).

### Type-check

Command: `npx tsc --noEmit -p tsconfig.json`

Result: no error on any `src/calendar/**` or calendar spec path. Remaining errors are outside R24 and
belong to concurrent work in the shared tree:
```
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10): error TS2305: Module '"../../../code-editor/public-api.js"' has no exported member 'CodeEditor'.
src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(121,26): error TS7006: Parameter 'value' implicitly has an 'any' type.
src/scrum/Backlog.tsx(3,3): error TS2305: Module '"../kanban/public-api.js"' has no exported member 'KanbanBoard'.
src/scrum/SprintBoard.tsx(3,3): error TS2305: Module '"../kanban/public-api.js"' has no exported member 'KanbanBoard'.
```
The first two are the planner-recorded R21 baseline (`evidence/baseline-gates.md`); the two
`src/scrum/*` errors are a concurrent kanban/scrum row's in-progress files (not touched by R24).

### Proof greps (S1-S2)

- `! test -e src/calendar/calendar.types.ts && ! test -e src/calendar/calendar.locales.ts && ! test -e src/calendar/calendar.css` - exit 0 (all absent).
- `! grep -rnE "react-day-picker|date-fns|@date-fns" src/calendar` - exit 1 with no matches (clean).
- `! test -e src/calendar/Calendar.tsx` - exit 0 (absent).
- `! grep -rqE "RgxCalendar|CalendarComponent" src/calendar demo/pages/CalendarPage.tsx tests/integration/for-react-declaration-resolution.spec.ts` -
  **FAILS AS WRITTEN (spec proof defect).** `grep -rnE "RgxCalendar|CalendarComponent" src/calendar`
  matches only the mandated API name `registerCalendarComponents` (5 files: `public-api.ts`,
  `register-calendar.ts`, `index.ts`, `README.md`, `components/calendar/README.md`). No legacy
  `RgxCalendar` or standalone `CalendarComponent` identifier exists in `src/calendar`:
  `grep -rnE "RgxCalendar|\bCalendarComponent\b" src/calendar` returns no matches. Separately,
  `tests/integration/for-react-declaration-resolution.spec.ts:56,58` still references `RgxCalendar`; it is
  shared integration left for the integration lane per the task prompt.
  DECISION FLAGGED FOR REVIEW: the proof regex `RgxCalendar|CalendarComponent` is unsatisfiable while
  `registerCalendarComponents` (required by Landing door 4, AC12 and the sixteen-export surface) exists
  vs a word-boundary proof such as `\bRgxCalendar\b|\bCalendarComponent\b`; the planner should amend
  the C11 grep proof to add word boundaries (the criterion itself holds: no legacy alias is exported).

### Spec bookkeeping note

Plan/Coverage prose says "24 theme slots", but the reference `calendarTheme` has 23 keys (the 24th
Coverage row is `calendarTheme parity`). The component spec asserts 23 keys and the parity spec proves
the object equals the reference.

## Deferred to the integration lane (not done here per task prompt)

- `demo/pages/CalendarPage.tsx` (`DecafCalendar`, `events` -> `calendarEvents`, `onMonthChange` ->
  `onMonthNavigate`) and `demo/main.tsx` calendar CSS import removal.
- `src/tailwind.lib.css` `@source "./calendar/**/*.{ts,tsx}";`, `npm run build:lib-css` regeneration of
  `src/assets/core.css`, `package.json` `./calendar/styles.css` removal, `scripts/bundle-styles.mjs`
  calendar block removal, `tests/unit/styling/styles-bundle.spec.ts` `"calendar"` removal.
- `tests/integration/for-react-declaration-resolution.spec.ts` `RgxCalendar` -> `DecafCalendar`.
- `tests/integration/calendar-packaging.spec.ts` rewrite (6 fixed tests, sixteen exports, no-vendor
  load probe, root CJS/ESM isolation).
- Row gates (`npm run test:all`, `build:prod && test:lib`, `test:circular`, `check-program.mjs`,
  `build-storybook`, `build:demo`) and the Storybook visual check in light/dark at 375 px and 1280 px
  (not run in this lane; no screenshots committed).

## Flagged decisions

- DECISION FLAGGED FOR REVIEW: deleted the four obsolete calendar unit specs in this lane (S3 lists
  them) vs leaving them failing against deleted sources - they are calendar-only dedicated specs.
- DECISION FLAGGED FOR REVIEW: C11 alias grep proof matches `registerCalendarComponents` vs a
  word-boundary regex; code satisfies AC12 (no legacy alias), proof needs the boundary.
- DECISION FLAGGED FOR REVIEW: README entry states the manifest keeps unused legacy optional calendar
  peer declarations (not named in the entry to keep the C4 vendor grep clean) vs removing them, which
  is forbidden here (no dependency changes/install).
- DECISION FLAGGED FOR REVIEW: `src/calendar/README.md` claims the library Tailwind source includes
  `src/calendar/**`; the `@source` line lands in the integration lane's final shared commit.

## Documented symbols

- `src/calendar/calendar.utils.ts`: `toDateKey`, `parseDateKey`, `normalizeDateKey`,
  `normalizeYearMonth`, `addDaysToDateKey`, `compareDateKeys`, `dateKeyInRange`, `weekdayIndexOf`,
  `buildMonthGrid`, `groupEventsByDate`, `formatMonthTitle`, `formatDayLabel`, `weekdayLabels`.
- `src/calendar/components/calendar/theme.ts`: `CalendarWeekday`, `CalendarMonthDirection`,
  `CalendarEvent`, `CalendarDay`, `CalendarWeek`, `CalendarSelectionEvent`, `CalendarSelectedRange`,
  `CalendarRangeSelectionEvent`, `CalendarSelectionMode`, `CalendarMonthChangeEvent`,
  `CalendarMonthGridOptions`, `CalendarWeekdayLabel`, `ICalendarTheme`, `calendarTheme`.
- `src/calendar/components/calendar/DecafCalendar.tsx`: `DecafCalendarProps`, `DecafCalendar`.
- `src/calendar/register-calendar.ts`: `registerCalendarComponents`.

## Tokens

- implementer: not available (harness exposes no token report for this run)

---

S1-S2 implementation complete; focused proofs green; shared integration and row gates deferred to the
integration lane. STATUS: DONE
