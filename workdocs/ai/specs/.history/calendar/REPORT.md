# REPORT - R24 calendar

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **at the boundary (P2)** for all five shape forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: port the reference own-grid contract onto React - rewrite `calendar.utils.ts` to the thirteen
  reference helpers with `Intl` labels and range/disabled grid projection, merge the reference types and
  `calendarTheme` into `src/calendar/components/calendar/theme.ts`, render the reference markup in `DecafCalendar`,
  and drop `react-day-picker`/`date-fns` from the entry. P1 (extend the day-picker wrapper) lost: day-picker's table
  DOM/roles, range restart rule, selection clearing, roving focus and disabled skipping cannot hold the reference
  contract without overriding most of its internals; P3 (shared calendar engine in `src/lib`) lost: outside R24
  ownership, one consumer and a different date-picker contract. **Dependency determination:** the reference
  `DcfCalendarComponent` imports only Angular framework APIs, `@ngx-translate/core` and for-angular helpers, no
  Angular-exclusive third-party library and no calendar vendor; the framework-neutral core (`calendar.utils.ts`,
  `theme.ts`) and component logic port directly through shipped React hooks/registry, so there is no exclusion and no
  substitution.
- Fork B chose P2: `DecafCalendar` in `src/calendar/components/calendar/` with the reference props/defaults,
  type-only theme merged through `mergeTheme`, reference `<section>`/header/42-button role-grid markup, 24 theme
  slots, `useId` fallback, `node` handle plus E8 callbacks, nine stories and explicit registration; `Calendar.tsx`
  and old aliases removed. P1 (keep `Calendar`/aliases/in-place file) lost AD-015/W6/C1/C6/E8; P3 (generic calendar
  hook) lost on speculative abstraction.
- Fork C chose P2: controlled props with `selectedRange` reported through `onSelectedRangeChange`/`node.emit` and
  completion through `onRangeSelected`/`node.emit`, reference range start/complete/restart/fresh rules, disabled
  bounds, roving tabindex and keyboard skipping, focus-after-render, today shortcut and locale/language/i18n/dark
  behaviour. P1 (single mode only) lost the reference interaction contract; P3 (uncontrolled internal range state
  beside controlled props) introduced a second state model.
- Fork D chose P2: `public-api.ts` exports exactly the sixteen runtime names plus the documented types,
  `register-calendar.ts` exports idempotent `registerCalendarComponents()` registering `ngx-decaf-calendar` as
  `display` with no import side effect. P1 (keep old aliases/extra helpers and register in `register-defaults.ts`)
  lost W6/E2 and crossed `src/lib` ownership; P3 (shared entry-registration convention in `src/lib/shared`) lost
  ownership and scope.
- Fork E chose P2: delete `calendar.css`, add `@source "./calendar/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and
  regenerate `src/assets/core.css`, remove the `./calendar/styles.css` export, the calendar `bundle(...)` block and
  the `"calendar"` entry in `styles-bundle.spec.ts`, migrate the demo caller lines and leave the optional peer
  declarations untouched. P1 (no Tailwind source/export cleanup) lost shipped zero-setup styling and left a dead
  export; P3 (keep a CSS file for the reference SCSS) lost C4 and the Tailwind-only contract.

DECISION FLAGGED FOR REVIEW: R24 planned and built in parallel with R16 (roadmap lists R24 depends on R16) vs waiting
for R16 - R24 has no logical dependency on R16: it owns only `src/calendar/**`, its specs, the W2
`CalendarPage`/`demo/main.tsx` lines and clean W3 shared lines; every composed library piece, i18n key, export entry
and the registry already exist, and the owner authorizes independent component rows concurrently.

DECISION FLAGGED FOR REVIEW: the reference own-grid port drops `react-day-picker`/`date-fns` from the calendar entry
(no Angular-exclusive library exists, so no exclusion/substitution) vs keeping `react-day-picker` per POLICY P2 - the
reference has no vendor and its DOM/roles, range restart, disabled skipping, roving tabindex and 24 theme slots are the
behaviour contract; the day-picker wrapper cannot hold it. `inventory.md:447` (`calendar.locales.ts` rewrite/stays)
is superseded because the reference formats with `Intl`; `calendar.locales.ts` is deleted.

DECISION FLAGGED FOR REVIEW: the unused optional peer declarations `react-day-picker`, `date-fns` and `@date-fns/tz`
stay in `package.json`/`package-lock.json` vs removing them - AGENTS forbids dependency changes by hand and this row
runs no install; the peers are optional and unused, documented in the entry README and left for R33/manifest cleanup.

DECISION FLAGGED FOR REVIEW: `selectedRange` is a controlled React prop and the component reports each step through
`onSelectedRangeChange` plus `node.emit("selectedRangeChange", range)` (completion also `onRangeSelected` plus
`node.emit("rangeSelectedEvent", payload)`) vs self-mutating an internal range like the Angular `model` - React props
are controlled (E4/E7) and the reference README states the host owns the range; the host must apply the callback for
the range to advance.

DECISION FLAGGED FOR REVIEW: the final shared commit edits `src/tailwind.lib.css` (adds the calendar `@source`),
regenerates `src/assets/core.css`, removes the `./calendar/styles.css` export in `package.json`, removes the calendar
block in `scripts/bundle-styles.mjs` and `"calendar"` in `styles-bundle.spec.ts`, removes one import line in
`demo/main.tsx` and updates `RgxCalendar` to `DecafCalendar` in `for-react-declaration-resolution.spec.ts` on top of
the branch tip, preserving concurrent rows' lines - W3/W2 allow the shared edits only in the last commit and R20/R21
also edit some of these files; one writer per file, regenerated core CSS after all `@source` lines land.

DECISION FLAGGED FOR REVIEW: `demo/pages/CalendarPage.tsx` receives only the minimal W2 import/prop mapping
(`DecafCalendar`, `events` -> `calendarEvents`, `onMonthChange` -> `onMonthNavigate`) and `demo/main.tsx` loses only
the deleted CSS import line vs rebuilding the demo page - R33 owns the demo rebuild and the task defers page features.

DECISION FLAGGED FOR REVIEW: baseline `npx tsc --noEmit -p tsconfig.json` exit 2 on
`src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx:10,121` from the concurrent R21 code-editor
in-progress migration vs an R24 defect - R24 touches no R21 path; recorded in `evidence/baseline-gates.md` and
reported to the owner; the implementer re-runs the gate after R21's caller lands and does not repair R21 files.

## Throughput

- **Blocking first steps:** S1 (`calendar.utils.ts` port, merged `theme.ts`, deletions, utils/parity specs) lands
  first because the component, stories, specs and packaging import the helpers/theme; S2 (`DecafCalendar`, stories,
  READMEs, registration, `public-api.ts`, deletions, component spec) consumes S1; S3 (demo callers, packaging spec,
  guard updates, shared Tailwind/build lines, READMEs, gates) closes the row and edits the W3 shared files last.
- **Independent workstreams:** within one implementer the slices are serial (one component file and one shared
  theme/helper surface). The utils/theme surface and the component component could be prepared in parallel once the
  helper/type names are fixed, but the task keeps a single thread. Externally R24 is valid in parallel with R19-R21
  (disjoint entries/specs) and R13-R15 (disjoint `src/lib`/demo pages) because it imports only shipped library pieces
  and never edits `src/lib/**`; the listed shared lines are the only serialization points.
- **Shared mutable state:** W3/W2 files edited once in the final commit on the branch tip, preserving concurrent
  lines: `src/tailwind.lib.css`, `src/assets/core.css` (regenerated last), `package.json` (export removal only),
  `scripts/bundle-styles.mjs`, `tests/unit/styling/styles-bundle.spec.ts`, `demo/main.tsx`,
  `tests/integration/for-react-declaration-resolution.spec.ts`.
- **Smallest safe decomposition:** one implementer, three slices matching `checks.md` (S1 helpers/theme, S2
  component/registration/surface, S3 callers/styles/packaging/gates), one commit per slice, fixed test names and
  counts (utils 25, component 41, parity 1, packaging 6).

## Complexity

- Score: 6
- Justification: one React component rewritten to the for-angular contract (own 42-cell grid with 24 theme slots,
  controlled single/range selection, disabled bounds, roving tabindex and keyboard skipping, focus return, i18n/
  locale following the app language, dark palette, theme override, three event callbacks plus node bridge and range
  change callback), the reference types and theme merged and utils ported with `Intl` labels and range projection,
  type-only theme, README, nine stories and explicit registration, entry surface with old component, aliases, locale
  helper and CSS deleted, caller migration, shared Tailwind source/stylesheet-export cleanup, rewritten
  utils/component/packaging specs plus parity and updated guards; no new dependency, no data migration and no
  `src/lib` file touched.

## Regression test

required: the rewritten `tests/unit/calendar-utils.spec.ts` (25 cases), the new
`tests/unit/components/calendar.spec.tsx` (41 cases) and `tests/unit/calendar-theme-parity.spec.ts` (1 case), and the
rewritten `tests/integration/calendar-packaging.spec.ts` (6 cases) guard the helper surface, range/disabled grid
projection, `Intl` locale labels, component props/markup/roles/keyboard/range/disabled/i18n/dark/theme/registration,
reference theme parity and the sixteen-name dual-format package surface; the updated
`tests/integration/for-react-declaration-resolution.spec.ts` and `tests/unit/styling/styles-bundle.spec.ts` guard the
emitted declarations and stylesheet bundler; `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts` and the five POLICY S2
specs stay green; `npm run build:prod && npm run test:lib`, `npm run build-storybook` and `npm run build:demo` guard
the emitted package surface, the stories and the migrated demo. `checks.md` C12-C15 are the added checks whose proofs
include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the R13-R15 and in-progress R19-R21 work
preserved in the working tree; details in `evidence/baseline-gates.md`.

- Scoped ESLint (`src/calendar`, the six existing calendar specs and `demo/pages/CalendarPage.tsx`) - exit 0,
  `ESLint: No issues found`
- `npx tsc --noEmit -p tsconfig.json` - **exit 2, baseline red from concurrent R21 work in progress** in
  `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx:10,121` (removed `CodeEditor` export); no R24 path
  is implicated; flagged for review and re-run by the implementer after R21 lands
- Scoped Jest (six calendar unit/integration suites) - 6 suites / 70 tests passed (5.062 s)
- `npm run test:circular` - exit 0, `no circular dependency was found in your project.`
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357
  for-angular sources, 25 contracts`)
- Full `npm run lint`, `npm run test:all` and build-only gates (`build:prod && test:lib`, `build-storybook`,
  `build:demo`) were not re-run by the planner (concurrent delegates on the shared tree; build commands write
  generated output outside the planning folder) - the implementer runs every row gate.

## Live scenario

Pass predicate: on the migrated demo page (or the calendar stories), the calendar renders a `<section>` with the
translated accessible label, previous/today/next controls, `role="grid"` with 7 columnheaders and 6 rows of 42
`button role="gridcell"` days, exactly one tabbable day, today marked `aria-current="date"`, and up to three event
markers with a `+N` overflow; clicking a day emits `onDateSelected` (and `node.emit("dateSelectedEvent")`) without
moving the controlled view; in range mode the first click reports `{ start, end: null }` through
`onSelectedRangeChange`, a second on/after start completes and emits `onRangeSelected`, an earlier date restarts and a
completed range starts fresh on the next click; disabled/bounded days are `disabled`/`aria-disabled`, ignore clicks
and are skipped by arrow/Home/End movement; a boundary keyboard move or previous/next/today button emits
`onMonthNavigate`/`node.emit("monthNavigateEvent")` with normalized target, previous month and direction while the
view stays controlled; editing the locale or app language updates the month/weekday/day names and empty labels use the
`component.calendar.*` translations; enabling the dark palette adds `dcf-palette-dark`. On the spec route this is
covered by `checks.md` C5-C10 and the Storybook visual check recorded in `REPORT.md`.

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available (harness exposes no token report for this run)
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/calendar/`:

- `plan.md` - 16 EARS criteria in 3 slices, 5 one-way doors, Shape with path/drawing/`Data: none`/state diagram,
  Surface `None`, Assumptions (7 flagged decisions, 5 confirmed), Differences from the source, Sources, Skills,
  Complexity (6) and Regression test (`required`). `validate_plan.py`: exit 0 (0 errors, 0 warnings).
- `checks.md` - 15 checks in 3 slices, fixed test names and counts (utils 25, component 41, parity 1, packaging 6),
  Coverage join (14 sets including the 16 acceptance criteria), Swept (9 dimensions), Handoff. `validate_checks.py`:
  exit 0 (0 errors, 18 warnings - lone command/grep proofs, same class as prior rows).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md` and `REVIEWER-PROMPT.md` - feature playbook steps copied as written, fixed test names,
  `## Files to change` (29 paths, including deletions) and `## Code map` with
  `First query: no index - use the paths below.` (no Graphify/CodeGraph index in this checkout).
- Dependency determination: the for-angular calendar entry depends on no Angular-exclusive third-party library and no
  calendar vendor (only Angular framework, `@ngx-translate/core` and for-angular helpers with shipped React
  equivalents); its pure helper/theme core ports directly, so no row exclusion or substitution is proposed. The
  existing `react-day-picker`/`date-fns` vendor is dropped from the entry and its optional peers are left declared
  (flagged).
- R24 parallel execution with R16/R19-R21/R13-R15 documented and flagged; R13-R15 and R19-R21 working-tree files
  preserved, no code change, no commit, no push, no dependency install, no worktree, no other agent; only this spec
  folder was created.
- Reference: for-angular `80bb2db4`; `src/calendar/` unchanged from the roadmap pin `b618a724`; `inventory.md` not
  edited (inventory line 447 superseded and flagged).
- Baseline: scoped lint, scoped Jest (6 suites / 70 tests), circular and program gates green; full tsc red only on the
  concurrent R21 `ChatArtifactEditor.tsx` migration (flagged, reported). Documented symbols: none (planning artifacts
  only; the implementer will document the helpers, types, `calendarTheme`, `DecafCalendar`, `DecafCalendarProps` and
  `registerCalendarComponents`).

STATUS: DONE


## Implementer completion (R24 integration lane S3)

- **ai-memory prompt:** `prompts/for-react-r24-integration.md`, page_id `01a2c721-cc2b-720c-a410-e777d5dfefe3`, `truncated: false`, `total_chars: 777`.
- **Code index:** `not used: no CodeGraph index (.codegraph/ absent) and no Graphify index (graphify-out/ absent); the planner Code map paths were followed.`
- **Lane scope:** S3 shared integration on top of the S1-S2 component lane evidence
  (`evidence/R24-COMPONENT.md`). Full proof in `evidence/R24-INTEGRATION.md`.

### Changed files

- `demo/pages/CalendarPage.tsx` - `Calendar` -> `DecafCalendar`, `events` -> `calendarEvents`,
  `onMonthChange` -> `onMonthNavigate`; page content unchanged.
- `demo/main.tsx` - removed only `import "../src/calendar/calendar.css";`; other concurrent lines kept.
- `tests/integration/for-react-declaration-resolution.spec.ts` - calendar import/symbol `RgxCalendar` ->
  `DecafCalendar`; the concurrent kanban lane change (`DecafKanbanBoard`) was preserved.
- `tests/integration/calendar-packaging.spec.ts` - rewritten to the 6 fixed tests (dual export, ESM/CJS
  sixteen exports, no `react-day-picker`/`date-fns`/`@date-fns/tz` evaluation, CJS/ESM root isolation).
- `tests/unit/styling/styles-bundle.spec.ts` - removed `"calendar"` from `ENTRIES`.
- `scripts/bundle-styles.mjs` - removed the calendar `bundle(...)` block (kanban's concurrent removal kept).
- `package.json` - removed only `"./calendar/styles.css"` (optional peer declarations untouched).
- `src/tailwind.lib.css` - added `@source "./calendar/**/*.{ts,tsx}";` beside the concurrent kanban source line.
- `src/assets/core.css` - regenerated with `npm run build:lib-css` (and again by `build:prod`) from the merged
  Tailwind source; every calendar theme utility token is present and the concurrent kanban marker comment is kept.
- `workdocs/ai/specs/features/calendar/checks.md` - corrected the C11 alias proof regex to
  `\bRgxCalendar\b|\bCalendarComponent\b` (see flagged decision).
- `workdocs/ai/specs/features/calendar/REPORT.md` and `evidence/R24-INTEGRATION.md` - this report and evidence.

DECISION FLAGGED FOR REVIEW: edited `checks.md` C11 alias proof regex with word boundaries (file outside
`## Files to change`) vs leaving the unsatisfiable `RgxCalendar|CalendarComponent` substring proof that matched
the mandated `registerCalendarComponents` name - the ai-memory integration prompt explicitly asks to "correct
C11 regex proof" and S2 flagged the defect; the criterion holds (`! grep -rqE "\bRgxCalendar\b|\bCalendarComponent\b"`
passes). The frozen checks' criteria and names were not otherwise changed.

DECISION FLAGGED FOR REVIEW: shared-file edits above are uncommitted in the working tree (the integration prompt
forbids commits) while concurrent lanes (kanban, R19-R21) also edited `src/tailwind.lib.css`, `package.json`,
`scripts/bundle-styles.mjs`, `tests/integration/for-react-declaration-resolution.spec.ts`, `demo/main.tsx`, and
rebuilt `lib/`/`core.css`; their lines were preserved and `core.css` regenerated after both `@source` lines landed.

### Difficulty / concurrent baseline

- `npm run build:prod` initially failed on concurrent R19-R21 type errors (`ChatArtifactEditor.tsx` and
  `src/scrum/{Backlog,SprintBoard}.tsx`); the R21 lane fixed them mid-run, after which `npx tsc --noEmit`,
  `npm run build:prod` and `npm run test:lib` exited 0. A concurrent lane also emptied and rebuilt `lib/`; the
  packaging and guard specs were re-run against the rebuilt artifacts.
- `npm run build:demo` still fails only at `demo/pages/CodeEditorPage.tsx` importing the removed `CodeEditor`
  (R21 in-progress, forbidden for R24 to edit; retried three times while R21 progressed).
- `npm run test:all` exits 1 only on five concurrent suites: `tests/integration/agent/chat-artifact-panels.spec.tsx`,
  `tests/integration/barcode-demo.spec.tsx`, `tests/integration/code-editor-demo.spec.tsx`,
  `tests/integration/math-packaging.spec.ts`, `tests/unit/components/code-editor.spec.tsx` (17 failed, 3586 passed);
  every calendar and guard suite passed in the full run.

### Storybook visual check

Opened the built Storybook (`storybook-static`, `npm run build-storybook` exited 0) at
`entries-calendar--default` and `entries-calendar--with-events` in light and dark themes at 375 px and 1280 px
(Chromium via the Playwright MCP browser; no screenshots committed - captures stayed in the git-ignored
`.playwright-mcp/` folder). Results: `<section>` header with previous/today/next controls, month title
`March 2024`, seven short weekday headers (MON..SUN), fixed six-week 42-cell grid, selected day 15 painted
`bg-primary-500` with white text, event markers on days 12 (three dots `+1` overflow) and 20, dark palette
backgrounds/text legible at both widths with no overflow or clipping. Note: Storybook's `colorScheme` toolbar
stores the preference in `localStorage`, which the media service reads before the preview decorator runs, so a
fresh reload after switching dark -> light can show the previous palette on the calendar root; clearing
`localStorage` before the light capture rendered the expected light palette (preview timing artifact, not a
calendar defect).

### Concurrent work preservation

- **R13-R15 preserved:** crud, lists-and-tables and routes/page-shell working-tree files untouched by R24.
- **R19-R21 preserved:** barcode, math, code-editor and agent in-progress files untouched by R24; only the
  calendar lines in shared files and `CalendarPage`/`demo/main.tsx` were edited.

### Row gates

| Gate | Result |
| --- | --- |
| `npm run lint` | exit 0 (`eslint .`, no output) |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 (final head) |
| `npm run build:prod` | exit 0 (13:35:47Z) |
| `npm run test:lib` | exit 0 (`test:lib OK — 13 esm, 12 cjs and 50 declared targets verified`) |
| `npm run test:circular` | exit 0 (no circular dependency found) |
| `check-program.mjs` | exit 0 (`ok: 34 rows, 357 for-angular sources, 25 contracts`) |
| `npm run build-storybook` | exit 0 (`Storybook build completed successfully`) |
| `npm run build:demo` | exit 1 - concurrent R21 `demo/pages/CodeEditorPage.tsx` imports removed `CodeEditor` (flagged baseline) |
| `npm run test:all` | exit 1 - 5 concurrent R19-R21 suites (17 failed, 3586 passed); all calendar/guard suites pass |
| calendar utils/component/parity | 3 suites, 67 passed (utils 25, component 41, parity 1) |
| calendar packaging | 6 passed (6 fixed tests) |
| guards spec set | 6 suites passed, 33 tests passed |
| POLICY S2 specs | 5 suites passed, 45 tests passed |

Note: the planner sections above are unchanged; the planner's `## Tokens` lines were kept except the
`implementer:` placeholder now states the harness token report is not available.
