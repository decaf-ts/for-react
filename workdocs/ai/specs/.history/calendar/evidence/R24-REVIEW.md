# R24 calendar - independent review

**Reviewer prompt:** ai-memory page `prompts/for-react-r24-review.md`, page_id
`01a2c80a-900e-72c7-b309-ce55dc084096`, `truncated: false`, `total_chars: 1129`.
**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd (working tree uncommitted).
**Scope reviewed:** the complete uncommitted R24 calendar implementation (S1-S3), against
`plan.md`, `checks.md`, `REVIEWER-PROMPT.md`, `R24-COMPONENT.md` and `R24-INTEGRATION.md`.
Concurrent rows' files (`src/terminal`, `src/scanner`, `src/camera`, `src/gantt`, kanban,
scrum, storyboard, code-editor, math, agent) excluded from fault attribution.

**Code index:** `not used: no CodeGraph index (.codegraph/ absent) and no Graphify index
(graphify-out/ absent); callers checked with grep: the calendar entry is imported only by
demo/pages/CalendarPage.tsx, tests/integration/for-react-declaration-resolution.spec.ts,
tests/integration/calendar-packaging.spec.ts and its own unit specs; no stale
`Calendar`/`RgxCalendar`/`CalendarComponent`/`calendar.types`/`calendar.locales`/
`calendar.css` reference remains outside the deleted-file assertions.`

## Verdict

APPROVED

## Sensitive data

None found in the R24 diff, `REPORT.md`, `evidence/` or the new/updated specs. Patterns
scanned: credential/token/password/key/connection-string prefixes, private-key headers and
URLs; the only hits were the word "secrets" in the prompt prose ("no secrets", "secrets
untouched"). No secret-allowlist entry needed.

## Gates rerun at head (foreground, one heavy command at a time)

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0, 8.7 s |
| `npx tsc --noEmit -p tsconfig.json` | exit 0, 6.2 s |
| calendar utils + component + parity | 3 suites / 67 tests passed (25 / 41 / 1), 1.94 s |
| `tests/integration/calendar-packaging.spec.ts` | 1 suite / 6 tests passed, 1.92 s (re-run after rebuild: pass) |
| guards spec set | 6 suites / 33 tests passed, 3.49 s |
| POLICY S2 specs | 5 suites / 45 tests passed, 1.25 s |
| `npm run test:all` | exit 0, 353 suites / 3917 tests passed, 130 s |
| `npm run build:prod && npm run test:lib` | exit 0; `test:lib OK — 16 esm, 15 cjs and 62 declared targets verified` (first attempt failed, see External) |
| `npm run test:circular` | exit 0, `no circular dependency was found` |
| `check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |
| `npm run build-storybook` | exit 0, `Storybook build completed successfully`, 19.0 s |
| `npm run build:demo` | exit 0, `built in 19.17s`, 19.8 s |

All 14 grep/`test` proofs of `checks.md` C4/C11/C12/C14 re-executed and exit 0 (including
the corrected C11 word-boundary regex `\bRgxCalendar\b|\bCalendarComponent\b`).

## Landing doors and criteria verification

- **Door 1 (helpers/theme/types):** `src/calendar/calendar.utils.ts` exports exactly the 13
  reference helpers; code diff against `80bb2db4:src/calendar/components/calendar/calendar.utils.ts`
  is formatting/comments/import path only; `Intl` fallbacks and range/bounds/disabled
  projection preserved. `theme.ts` deep-equals the reference `calendarTheme` (23 keys;
  only the JSDoc link `DcfCalendarComponent.selectedDate` retargeted to
  `DecafCalendar.selectedDate`); no imports. `calendar.types.ts`, `calendar.locales.ts`,
  `calendar.css` deleted; no `react-day-picker`/`date-fns`/`@date-fns/tz` import under
  `src/calendar`.
- **Door 2 (component/props/rendering):** `DecafCalendar` is a function component (no
  `forwardRef`), reference prop names/defaults, `mergeTheme`, `useId` fallback, `<section>`
  header, `h2` `aria-live="polite"`, previous/next/today controls with `data-calendar-nav`,
  `role="grid"` with `aria-multiselectable` only in range mode, 7 `columnheader`, 6 petal
  rows of 42 `button role="gridcell"`, reference slot precedence, `dayDisabled`,
  `data-calendar-date`, `aria-selected`/`aria-disabled`/`disabled`/`aria-current`,
  one tabbable date, ≤3 markers + `+N` with inline host colors, no HTML string sink,
  StrictMode and SSR (`renderToStaticMarkup` without `window`) covered.
- **Door 3 (interaction/locale/events):** controlled props never mutate; `view`,
  `todayKey`, `effectiveLocale` (`locale || useCurrentLang || 'en'`), translated defaults
  with overrides, dark class via `useRgxBase` gated by `enableDarkMode`; single/range
  selection emits `onDateSelected`/`onSelectedRangeChange`/`onRangeSelected`/
  `onMonthNavigate` plus `node.emit` with the original event names; range
  start/complete/restart/fresh rules; keyboard arrows/Home/End with 42-attempt disabled
  skipping, month-crossing navigation, focus-after-render; today shortcut no-ops when
  unavailable.
- **Door 4 (entry surface):** `public-api.ts` exports exactly 16 runtime names + 14 types;
  `registerCalendarComponents()` registers `ngx-decaf-calendar` as `display`, idempotent,
  no import side effect; `Calendar.tsx` deleted, no legacy alias exported.
- **Door 5 (callers/styles/packaging):** `demo/pages/CalendarPage.tsx` imports
  `DecafCalendar`, maps `events` -> `calendarEvents`, `onMonthChange` -> `onMonthNavigate`
  (page content preserved); `demo/main.tsx` drops the `calendar.css` import; `@source
  "./calendar/**/*.{ts,tsx}";` in `src/tailwind.lib.css`; `src/assets/core.css` carries the
  calendar utilities (`min-h-(--dcf-control-height)` present); `./calendar/styles.css`
  export removed from `package.json` (optional peers untouched); calendar block removed
  from `scripts/bundle-styles.mjs`; `"calendar"` removed from `styles-bundle.spec.ts`;
  packaging spec proves dual ESM+CJS 16 exports, no vendor load and root isolation.

## Live scenario (Storybook static build, Chromium via Playwright MCP)

- `entries-calendar--default` (light and dark at 375 px and 1280 px; screenshots
  `review-head-light-375.png`, `review-head-light-1280.png`, `review-head-dark-375.png`,
  `review-head-dark-1280.png`, not committed): region "Calendar", Previous/Today/Next
  controls, "March 2024", 7 columnheaders MON..SUN, 6x7 grid = 42 `gridcell` buttons,
  selected 15 purple/white, outside-month cells lighter, legible dark palette, no clipping
  at 375 px.
- `entries-calendar--with-events`: day 12 shows 3 inline-colored markers + `+1`; aria-label
  lists all 4 event titles; day 20 one marker.
- `entries-calendar--range-selection` (`aria-multiselectable="true"`, 42 cells, 7 rows):
  initial range start 2024-03-28/end 2024-04-03 marks Apr 1-3 selected; Apr 15 disabled by
  callback, May 1-12 disabled by `maxDate`; tab stop falls back to first enabled in-month
  day (Apr 1). Click Apr 10 starts a fresh range; click Apr 20 completes with "Range
  start"/"Range end" accessible names and selects 10-20 (disabled 15 stays disabled);
  click Apr 14 restarts at 14.
- Keyboard: ArrowRight from Apr 14 skips disabled Apr 15 and focuses Apr 16 (tab stop
  follows). Repeat ArrowRight from Apr 14..Apr 30 crossing to May is correctly blocked
  because `maxDate` disables every later date. On `default`, ArrowRight from Apr 7 (grid
  edge) requested April and the controlled wrapper moved the view to "April 2024" with
  focus on Apr 8. Next button moves the controlled view to "May 2024".
- Dark mode story renders dark palette at both widths (decorator adds
  `dcf-palette-dark` on the document element; the component root class follows the media
  service, covered by unit tests).
- Locales story exists (`en-GB`, `pt-BR`, `de-DE`); locale switching is covered by the
  component spec (month title, weekday long names) rather than re-opened live after the
  concurrent Storybook rebuild.

## Findings

### Notes (non-refusing)

1. **`REPORT.md` gate table is stale at head.** The implementer row records `npm run
   build:demo` exit 1 and `npm run test:all` exit 1 (17 failed / 3586 passed) from the
   concurrent R19-R21 failures. At head both are green (`build:demo` exit 0, `test:all`
   353 suites / 3917 tests exit 0) after the concurrent rows landed, as the review prompt
   noted. The rerun results above supersede the table; no R24 proof is missing.
2. **`checks.md` C11 proof regex was edited during the row** (`RgxCalendar|CalendarComponent`
   -> `\bRgxCalendar\b|\bCalendarComponent\b`; flagged in `REPORT.md` and evidence). The
   original substring matched the mandated `registerCalendarComponents` export, so it was
   unsatisfiable; the criterion (no legacy alias) holds and the proof now passes. The file
   is outside `## Files to change`; accepted as documented deviation, not a refusal.
3. **"24 theme slots" vs 23 keys.** `calendarTheme` has 23 keys and the spec asserts 23;
   the planner Coverage row's 24th item is `calendarTheme parity`. Both component and entry
   READMEs said "24 slots". **DOC FIXED** in this review (see below); `plan.md`/`checks.md`
   prose left untouched.
4. **"byte for byte" wording in component README.** `theme.ts` differs from the reference
   file in one JSDoc link retarget; the `calendarTheme` object is deep-equal (parity spec
   proves it). Cosmetic wording only.
5. **Minor test structure.** The component spec asserts theme source strings (for example
   `min-h-(--dcf-control-height)`, `forced-colors:`) alongside rendered class tokens; these
   mirror the reference CSS-intent cases in `checks.md` C7 and remain behaviour-adjacent.
   No false-confidence or regression risk identified.
6. **Story `DarkMode` decorator** adds `dcf-palette-dark` to `document.documentElement`
   instead of driving the media service; the component root class comes from the media
   service and is covered by unit tests. Preview-only observation.

### External (concurrent working tree, not R24)

- The first `npm run build:prod` attempt failed with
  `ENOENT: no such file or directory, open 'lib/types/lib/components/list/DecafList.d.ts'`
  in the build-scripts `patchFiles` step while another lane was rebuilding `lib/` (the file
  is R14 `DecafList`, not calendar). Re-running `npx build-scripts --prod --buildMode build`
  and then `npm run build:prod && npm run test:lib` both exited 0.
- During the live scenario, `storybook-static/` was rebuilt by another lane concurrently
  (a later navigation returned 404 while `iframe.html` was being regenerated). All live
  checks and screenshots used the build this reviewer produced (`npm run build-storybook`
  exited 0).

## Flagged decisions spot-check

- R16 parallel execution: `src/lib/**` shows no R24 change; calendar imports only shipped
  hooks/engine/helpers. Holds.
- Vendor boundary drop: no day-picker/date-fns in `src/calendar`; packaging proves no
  vendor load. Holds.
- Optional peers left in manifest: `package.json` diff keeps `react-day-picker`,
  `date-fns`, `@date-fns/tz`; only `./calendar/styles.css` removed. Holds.
- Controlled range callback shape: `onSelectedRangeChange({ start, end })` plus
  `node.emit("selectedRangeChange", range)`; completion also `onRangeSelected` +
  `rangeSelectedEvent`. Holds.
- Shared files edited on top of the branch tip preserving concurrent lines: verified in
  the diffs (`src/tailwind.lib.css` keeps kanban/scrum/storyboard/code-editor/gantt/camera/
  terminal sources, `styles-bundle.spec.ts` keeps concurrent entries, `demo/main.tsx` keeps
  other rows' deletions, declaration-resolution keeps `DecafKanbanBoard`/camera/terminal).
  Holds.
- Demo migration minimal: `CalendarPage.tsx` diff is import/prop/JSDoc only. Holds.
- Baseline tsc error: resolved by the concurrent R21 lane; head tsc exit 0. Holds.

## Documentation fixes made by the reviewer

- DOC FIXED: `src/calendar/README.md:132` - "24 Tailwind class slots" -> "23 Tailwind class
  slots" (the enumerated list and `calendarTheme` have 23 keys).
- DOC FIXED: `src/calendar/components/calendar/README.md:116` - "the 24 slots" -> "the 23
  slots".
- Kept uncommitted per the task prompt's no-commit rule; `npx eslint src/calendar` exit 0,
  `npx tsc --noEmit -p tsconfig.json` exit 0, `tests/unit/components/calendar.spec.tsx`
  41/41 passed after the edit.

## Documented symbols

No code symbols changed by the reviewer; only the two README lines above. The row's
documented symbols (`calendar.utils.ts` thirteen helpers, `theme.ts` types and
`calendarTheme`, `DecafCalendar`/`DecafCalendarProps`, `registerCalendarComponents`) carry
the reference JSDoc.

## Tokens

- reviewer: not available (harness exposes no token report for this run)

APPROVED

STATUS: DONE
