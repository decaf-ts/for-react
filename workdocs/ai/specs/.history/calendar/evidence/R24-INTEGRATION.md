# R24 calendar - integration lane evidence (S3)

**Prompt:** ai-memory page `prompts/for-react-r24-integration.md` (project `decaf-ts-for-angular`),
`page_id` `01a2c721-cc2b-720c-a410-e777d5dfefe3`, `truncated: false`, `total_chars: 777`.
**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd
**Lane scope:** S3 shared integration on top of S1-S2 (`evidence/R24-COMPONENT.md`). No commit, push,
install, worktree or delegation; secrets untouched.
**Code index:** `not used: no CodeGraph index (.codegraph/ absent) and no Graphify index (graphify-out/ absent);
the planner Code map paths were followed.`

## Files changed in this lane

- `demo/pages/CalendarPage.tsx` - `Calendar` -> `DecafCalendar`; `events` -> `calendarEvents`;
  `onMonthChange` -> `onMonthNavigate`; JSDoc `{@link Calendar}` -> `{@link DecafCalendar}`; no page features.
- `demo/main.tsx` - removed only `import "../src/calendar/calendar.css";`.
- `tests/integration/for-react-declaration-resolution.spec.ts` - `RgxCalendar` -> `DecafCalendar` (import
  and `CORE_SYMBOLS`); concurrent kanban `DecafKanbanBoard` line preserved.
- `tests/integration/calendar-packaging.spec.ts` - rewritten to the six fixed tests.
- `tests/unit/styling/styles-bundle.spec.ts` - removed `"calendar"` from `ENTRIES`.
- `scripts/bundle-styles.mjs` - removed the calendar `bundle(...)` block.
- `package.json` - removed `"./calendar/styles.css"` export only.
- `src/tailwind.lib.css` - added `@source "./calendar/**/*.{ts,tsx}";` (kanban line preserved).
- `src/assets/core.css` - regenerated via `npm run build:lib-css` (and `build:prod`).
- `workdocs/ai/specs/features/calendar/checks.md` - C11 alias proof regex corrected to word boundaries.
- `workdocs/ai/specs/features/calendar/REPORT.md` - implementer completion, visual check, preservation
  records and tokens line updated; planner sections preserved.
- `workdocs/ai/specs/features/calendar/evidence/R24-INTEGRATION.md` - this file.

Files already deleted by the S1-S2 lane and confirmed absent: `src/calendar/Calendar.tsx`,
`calendar.types.ts`, `calendar.locales.ts`, `calendar.css`, `tests/unit/calendar.spec.tsx`,
`calendar-markers.spec.tsx`, `calendar-css-parity.spec.ts`, `calendar-subpath-isolation.spec.ts`.

## Proofs

### Focused calendar specs (utils 25, component 41, parity 1)

Command:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/calendar-utils.spec.ts tests/unit/calendar-theme-parity.spec.ts tests/unit/components/calendar.spec.tsx`

```
Test Suites: 3 passed, 3 total
Tests:       67 passed, 67 total
Snapshots:   0 total
Time:        1.894 s, estimated 2 s
Ran all test suites matching tests/unit/calendar-utils.spec.ts|tests/unit/calendar-theme-parity.spec.ts|tests/unit/components/calendar.spec.tsx.
```

### Packaging spec (6 fixed tests)

Command: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/calendar-packaging.spec.ts`

```
PASS tests/integration/calendar-packaging.spec.ts
  calendar packaging
    ✓ declares ./calendar as a dual ESM+CJS export (2 ms)
    built artifacts
      ✓ resolves ./calendar through plain-node ESM and exposes the sixteen exports (193 ms)
      ✓ loads ./calendar through plain-node CJS and exposes the sixteen exports (178 ms)
      ✓ loads no react-day-picker or date-fns from the calendar entry (355 ms)
      ✓ keeps the calendar surface out of the CJS package root (302 ms)
      ✓ keeps the calendar surface out of the ESM package root (367 ms)

Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        1.839 s
```

### Guards spec set (C12)

Command:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts tests/unit/styling/styles-bundle.spec.ts tests/integration/for-react-declaration-resolution.spec.ts`

```
Test Suites: 6 passed, 6 total
Tests:       33 passed, 33 total
Snapshots:   0 total
Time:        3.482 s
Ran all test suites matching tests/unit/surface.spec.ts|tests/unit/rendering.spec.tsx|tests/unit/components/theme-contract.spec.tsx|tests/unit/components/theme-parity.spec.ts|tests/unit/styling/styles-bundle.spec.ts|tests/integration/for-react-declaration-resolution.spec.ts.
```

### POLICY S2 specs

Command:
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`

```
Test Suites: 5 passed, 5 total
Tests:       45 passed, 45 total
Snapshots:   0 total
Time:        1.449 s
Ran all test suites matching tests/unit/security-f2-html-sinks.spec.tsx|tests/unit/security-f3-url-allowlist.spec.tsx|tests/unit/barcode-sink-gate.spec.tsx|tests/integration/fa1-empty-state-xss.spec.tsx|tests/integration/fa2-svg-sanitizer.spec.tsx.
```

### Proof greps

All executed from the repository root; every proof exited 0:

- C4: `! test -e src/calendar/calendar.types.ts && ! test -e src/calendar/calendar.locales.ts && ! test -e src/calendar/calendar.css` -> exit 0
- C4: `! grep -rnE "react-day-picker|date-fns|@date-fns" src/calendar` -> exit 0
- C11: `! test -e src/calendar/Calendar.tsx` -> exit 0
- C11: `! grep -rqE "\bRgxCalendar\b|\bCalendarComponent\b" src/calendar demo/pages/CalendarPage.tsx tests/integration/for-react-declaration-resolution.spec.ts` -> exit 0
- C12: `grep -q "DecafCalendar" demo/pages/CalendarPage.tsx` -> exit 0
- C12: `grep -q "calendarEvents" demo/pages/CalendarPage.tsx` -> exit 0
- C12: `grep -q "onMonthNavigate" demo/pages/CalendarPage.tsx` -> exit 0
- C12: `! grep -q "onMonthChange" demo/pages/CalendarPage.tsx` -> exit 0
- C12: `! grep -q "calendar.css" demo/main.tsx` -> exit 0
- C12: `grep -q "DecafCalendar" tests/integration/for-react-declaration-resolution.spec.ts` -> exit 0
- C14: `grep -q 'source "./calendar' src/tailwind.lib.css` -> exit 0
- C14: `! grep -q "./calendar/styles.css" package.json` -> exit 0
- C14: `! grep -q 'src", "calendar' scripts/bundle-styles.mjs` -> exit 0
- C14: `! grep -q '"calendar"' tests/unit/styling/styles-bundle.spec.ts` -> exit 0
- Tailwind output check: every utility token from the 23-key `calendarTheme` is present in
  `src/assets/core.css` (`missing utility tokens: []`); concurrent kanban marker comment retained.

### Lint and type-check

`npm run lint` -> exit 0 (`eslint .`, no output).
`npx tsc --noEmit -p tsconfig.json` -> exit 0 (final head; earlier baseline errors from concurrent
R21/scrum/kanban files were fixed by those lanes mid-run).

### Build and built-artifact gates

`npm run build:prod` -> exit 0:

```
[fix-declaration-specifiers] repaired 2594 specifier(s) across 860 of 1200 declaration file(s); all relative specifiers resolve
[copy-json-assets] copied 2 json file(s) to lib/cjs
[build-lib-css] wrote src/assets/core.css and src/assets/theme/overrides/ionic.css
[bundle-styles] wrote lib/styles.css from 2 compiled stylesheets and 27 component stylesheets
[bundle-styles] wrote lib/gantt/styles.css from 1 stylesheets
[bundle-styles] wrote lib/diagrams/styles.css from 1 stylesheets
[bundle-styles] wrote lib/cron/styles.css from 0 stylesheets
[bundle-styles] wrote lib/scrum/styles.css from 1 stylesheets
[bundle-styles] wrote lib/storyboard/styles.css from 1 stylesheets
[bundle-styles] wrote lib/charts/styles.css from 1 stylesheets
[bundle-styles] wrote lib/agent/styles.css from 1 stylesheets
[patch-barcode-exports] marked "./barcode" ESM-only (import condition only)
```

Note: the calendar bundle block is gone from `bundle-styles` output (no `lib/calendar/styles.css` emitted).

`npm run test:lib` -> exit 0:

```
PASS  esm and cjs subpath parity

test:lib OK — 13 esm, 12 cjs and 50 declared targets verified
```

`npm run test:circular` -> exit 0:

```
• Circular Dependencies
  ✅ Congratulations, no circular dependency was found in your project.
```

`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` -> exit 0:

```
ok: 34 rows, 357 for-angular sources, 25 contracts
```

`npm run build-storybook` -> exit 0:

```
◇  Output directory:
│  /home/demerson/development/pdm/decaf/decaf-ts/for-react/storybook-static
│
└  Storybook build completed successfully
```

### Full suite and demo build (concurrent baseline failures)

`npm run test:all` -> exit 1:

```
FAIL tests/integration/agent/chat-artifact-panels.spec.tsx
FAIL tests/integration/barcode-demo.spec.tsx
FAIL tests/integration/code-editor-demo.spec.tsx
FAIL tests/integration/math-packaging.spec.ts
FAIL tests/unit/components/code-editor.spec.tsx

Test Suites: 5 failed, 317 passed, 322 total
Tests:       17 failed, 3586 passed, 3603 total
Snapshots:   0 total
Time:        118.52 s
Ran all test suites matching /tests.
```

All five failing suites belong to concurrent R19-R21 in-progress rows; calendar and guard suites passed
in the same full run (`PASS tests/unit/calendar-utils.spec.ts`, `PASS tests/unit/calendar-theme-parity.spec.ts`,
`PASS tests/unit/components/calendar.spec.tsx`, `PASS tests/integration/calendar-packaging.spec.ts`,
`PASS tests/integration/for-react-declaration-resolution.spec.ts`, `PASS tests/unit/styling/styles-bundle.spec.ts`).

`npm run build:demo` -> exit 1 (retried three times; failure unchanged):

```
error during build:
demo/pages/CodeEditorPage.tsx (3:2): "CodeEditor" is not exported by "src/code-editor/index.ts", imported by "demo/pages/CodeEditorPage.tsx".
file: /home/demerson/development/pdm/decaf/decaf-ts/for-react/demo/pages/CodeEditorPage.tsx:3:2

1: import React, { useMemo, useState } from "react";
2: import {
3:   CodeEditor,
```

This is the concurrent R21 in-progress migration (owner-forbidden for R24 to edit); `CalendarPage.tsx`
has no error in the build log.

### Storybook visual check

Served `storybook-static/` on `127.0.0.1:6107` and opened with Playwright (Chromium) at 375x800 and
1280x800, light and dark globals:

- `entries-calendar--default` light/dark at 375 px and 1280 px: header previous/today/next buttons,
  `March 2024` title, seven weekday headers MON..SUN, 6x7 grid, selected day 15 with primary background
  and white text, outside-month days lighter, dark palette background/text correct at both widths.
- `entries-calendar--with-events` light 1280 px: day 12 shows three event marker dots plus `+1` overflow,
  day 20 shows one red marker, selected day 15 renders markers white.
- Captures were written only to the git-ignored `.playwright-mcp/` directory; no screenshots committed.
- Observation: Storybook's `colorScheme` toolbar persists `dcf-color-scheme` in `localStorage`; after a
  dark capture the media singleton can hydrate dark on the next iframe load before the preview decorator
  updates the html class, making a light capture render dark-utility text on a light page. Clearing
  `localStorage` before the light capture rendered the expected light palette (preview timing artifact,
  not a calendar defect).

## Flagged decisions

- DECISION FLAGGED FOR REVIEW: corrected the C11 alias proof regex in `checks.md` from
  `RgxCalendar|CalendarComponent` to `\bRgxCalendar\b|\bCalendarComponent\b` (file outside
  `## Files to change`) vs leaving the unsatisfiable substring proof that matches the required
  `registerCalendarComponents` export - the integration prompt explicitly requests correcting the C11
  regex proof and S2 flagged it; no criterion, check, test name or proof list entry was otherwise changed.
- DECISION FLAGGED FOR REVIEW: left `demo/pages/CodeEditorPage.tsx` and the five failing concurrent
  test suites untested/unedited vs repairing them - they belong to concurrent R19-R21 lanes and the task
  forbids touching R21 files and the demo rebuild (R33).
- DECISION FLAGGED FOR REVIEW: `workdocs/ai/specs/features/calendar/REPORT.md` `## Tokens` implementer
  placeholder replaced with `not available (harness exposes no token report for this run)` - the planner
  and reviewer lines are untouched.

## Documented symbols

- No new public symbols in this lane. `CalendarPage` JSDoc in `demo/pages/CalendarPage.tsx` was updated
  to link `{@link DecafCalendar}` instead of the removed `{@link Calendar}`.

## Tokens

- implementer: not available (harness exposes no token report for this run)

---

Integration lane finished every R24-scoped change and proof; remaining gate failures are concurrent
R19-R21 working-tree work outside R24 ownership.

STATUS: BLOCKED - `npm run build:demo` fails only at concurrent R21 `demo/pages/CodeEditorPage.tsx`
(imports removed `CodeEditor`) and `npm run test:all` fails only on five concurrent R19-R21 suites
(17 failed / 3586 passed; all calendar and guard suites pass); retried while R21 progressed, editing
R21/demo files is forbidden, and lint, tsc, build:prod, test:lib, circular, check-program,
build-storybook, packaging (6/6), guards (6/6), S2 specs (5/5) and calendar specs (67/67) all pass.
