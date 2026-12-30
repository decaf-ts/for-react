# Proposals - R24 calendar

Three shapes per fork, written before judging: **P1 minimal and local** (smallest change at the point of the symptom),
**P2 at the boundary** (port the reference contract where it enters), **P3 structural** (remove the class of problem).
No code.

## Fork A - grid implementation and vendor boundary

- **P1 minimal and local:** extend the existing `react-day-picker` + `date-fns` `Calendar.tsx` wrapper with the
  missing props (`selectionMode`, `selectedRange`, `isDateDisabled`, `minDate`, `maxDate`, `theme`, `enableDarkMode`,
  `uid`, `refreshing`) and map the reference theme strings into day-picker `classNames`/components. Blast radius:
  `Calendar.tsx`, `calendar.types.ts`, `calendar.locales.ts`, stories/spec. Pros: keeps the installed vendor and
  `calendar.locales.ts`; smallest dependency change. Cons: day-picker renders table DOM with its own roles/keyboard and
  range rules - its `addToRange` does not restart on an earlier date, `useSingle` clears the selection on same-day
  click, its roving focus and disabled skipping are internal; matching the reference 42 `button role="gridcell"` DOM,
  `aria-multiselectable`, 24 theme slots, range endpoint announcements and boundary month emission requires overriding
  most of day-picker's internals and still risks divergence from the reference spec.
- **P2 at the boundary:** port the reference contract as-is - keep `calendar.utils.ts` as the pure core (rewritten to
  the 13 reference helpers and `Intl` labels), merge the reference types and `calendarTheme` into
  `src/calendar/components/calendar/theme.ts`, and render the reference own grid in `DecafCalendar.tsx` with React
  state/effects/`useId`, `useRgxBase`/`useTranslate`/`useCurrentLang` and the registry. Delete the day-picker wrapper,
  the date-fns locale helper and the private CSS file. Blast radius: `src/calendar/**` plus its specs/callers and the
  shared Tailwind manifest lines. Pros: exact reference DOM, roles, keyboard, range/disabled rules, theme slots and
  i18n/SSR behaviour; no Angular-exclusive library exists so nothing is excluded or substituted; removes the vendor
  load from the entry. Cons: the shared manifest cleanup of unused optional peers is deferred (dependency edits are
  forbidden by hand in this row).
- **P3 structural:** introduce a shared framework-neutral calendar engine under `src/lib/` (or a new shared package)
  used by both calendar and date-picker. Blast radius: `src/lib/**` (R01/R11/R16 ownership) and every future date
  component. Pros: theoretical reuse. Cons: speculative abstraction (YAGNI), edits files outside R24 ownership, the
  date-picker is a flatpickr field with a different contract and no second consumer today.

**Judgement:** P2 wins (the reference is the behaviour source and its core is framework-neutral; the day-picker
contract cannot hold without fighting it). P1 loses on contract fidelity and hides the vendor inside a more complex
adapter; P3 loses on ownership and speculative reuse. Flagged for review because POLICY P2 named `react-day-picker`
as for-react's own calendar vendor.

## Fork B - component folder, props, theme and markup

- **P1 minimal and local:** rewrite `Calendar.tsx` in place, keep `Calendar`/`CalendarComponent`/`RgxCalendar` aliases
  and `events`/`onMonthChange` names, add a theme object beside it. Pros: smallest path rename. Cons: violates AD-015
  (component class `Decaf<Name>`), W6 (no aliases), C1 (component folder, story, README, type-only `theme.ts`), C6
  (reference input names) and E8 (callback names); old files stay and cannot pass folder/theme/parity checks.
- **P2 at the boundary:** create `src/calendar/components/calendar/{DecafCalendar.tsx,theme.ts,README.md,
  DecafCalendar.stories.tsx}` following the R06/entry component pattern; reference prop names/defaults and union
  types; `theme` merged through `mergeTheme`; reference `<section>`/header/grid markup and all 24 theme slots;
  `useId` fallback for `uid`; `node` handle plus E8 callbacks `onDateSelected`, `onRangeSelected`, `onMonthNavigate`;
  explicit `registerCalendarComponents()`; only the reference inputs/outputs/types in `public-api.ts`. Blast radius:
  `src/calendar/**` and the component spec. Pros: one name, exact reference contract and accessibility; the pattern
  every other entry follows (R19/R20/R21). Cons: public names change - all callers/specs migrate in the row (W2/W5).
- **P3 structural:** wrap the component in a generic `useDecafCalendar` hook/service layer shared with future
  calendar-like entries. Blast radius: extra abstraction in `src/calendar` or `src/lib`. Pros: none proven. Cons:
  one consumer, no reuse, obscures the reference mapping.

**Judgement:** P2 wins (AD-015, C1/C2/C6/C8, W6, E8 and the reference markup). P1 loses the naming/folder/contract
requirements; P3 loses on speculative abstraction.

## Fork C - interaction, range model and event mapping

- **P1 minimal and local:** keep single mode only and drop range/disabled/keyboard from the first pass. Cons: misses
  the reference `selectionMode`, selectedRange, bounds, keyboard skipping, range endpoint labels and tests - fails
  S1/S2 criteria and the reference contract.
- **P2 at the boundary:** implement the reference interaction rules in React: controlled `year`/`month`/`selectedDate`/
  `selectedRange`/`calendarEvents`; `selectedRange` changes reported through `onSelectedRangeChange` (plus
  `node.emit("selectedRangeChange", range)`) because React props cannot self-mutate like an Angular model, with
  `onRangeSelected` only on completion; `onDateSelected`/`onMonthNavigate` plus `node.emit` with the original event
  names; roving `tabbableDate` order; keyboard arrows/Home/End skipping unavailable dates up to 42 attempts; focus
  after render; today shortcut; disabled click no-op. Blast radius: `DecafCalendar.tsx` and the component spec. Pros:
  reference behaviour and test cases hold; the README already states the host owns the range. Cons: the host must apply
  `onSelectedRangeChange` for the visual range to advance (standard controlled React semantics).
- **P3 structural:** let the component own an internal uncontrolled range state (mirroring Angular model self-set) and
  accept an optional controlled `selectedRange`. Blast radius: component state machine. Pros: range advances without
  host wiring. Cons: dual controlled/uncontrolled mode diverges from the controlled contract, makes SSR/tests harder
  and contradicts the component's other controlled props.

**Judgement:** P2 wins (one consistent controlled model plus the documented model-write callback). P1 loses required
behaviour; P3 introduces a second state model for no requirement.

## Fork D - entry surface and registration

- **P1 minimal and local:** keep `public-api.ts` exporting `Calendar` and aliases plus `MAX_EVENT_MARKERS`,
  `dayAriaLabel`, `eventMarkers` and `resolveDateFnsLocale`, and register the tag from `register-defaults.ts`. Cons:
  violates W6 (aliases), E2 (entry owns its register function; no import side effect) and the reference export set;
  edits a W3 shared `src/lib` file outside ownership.
- **P2 at the boundary:** `public-api.ts` exports exactly the sixteen runtime names (component, register helper,
  `calendarTheme`, thirteen helpers) plus the documented types; `register-calendar.ts` exports idempotent
  `registerCalendarComponents()` registering `ngx-decaf-calendar` as `display`; `index.ts` stays a barrel with no
  side effect. Blast radius: entry files, component spec, packaging spec and declaration-resolution guard. Pros:
  matches E2/E3, the reference surface and barcode/code-editor/math entries. Cons: packaging spec count changes from
  19 to 16 and the declaration guard symbol updates in the row.
- **P3 structural:** a shared entry-registration convention in `src/lib/shared` for every entry. Blast radius:
  `src/lib/**` and all entries. Pros: one helper. Cons: outside R24 ownership, program-wide scope, no second consumer
  needing it yet.

**Judgement:** P2 wins (E2/E3/W6, reference surface, sibling entry parity). P1 loses the alias/registration rules; P3
loses on ownership and scope.

## Fork E - styles, shared build files and manifest cleanup

- **P1 minimal and local:** delete `calendar.css`, leave `src/tailwind.lib.css` untouched (only scans `src/lib`), keep
  the `./calendar/styles.css` export and the bundle entry. Pros: no W3 shared file edit beyond deletion. Cons: the
  Tailwind utilities used by the entry are absent from the shipped `styles.css` zero-setup stylesheet, and the export
  points to an empty generated sheet - consumers get an unstyled calendar without their own Tailwind build; fails the
  R05 zero-setup promise and C4 intent.
- **P2 at the boundary:** delete `calendar.css`; add `@source "./calendar/**/*.{ts,tsx}";` to `src/tailwind.lib.css`
  and regenerate `src/assets/core.css` so the shipped `styles.css` carries the calendar utilities; remove the
  `./calendar/styles.css` export, the calendar `bundle(...)` block in `scripts/bundle-styles.mjs` and the `"calendar"`
  entry in `styles-bundle.spec.ts`; keep the optional peer declarations for `react-day-picker`/`date-fns`/`@date-fns/tz`
  untouched (dependency removal forbidden) and document them as unused in the entry README; migrate the demo caller
  lines in `demo/pages/CalendarPage.tsx` and `demo/main.tsx`. All shared edits land in the final commit on top of the
  branch tip. Blast radius: `src/calendar/**`, two shared build files, the generated stylesheet, package export map
  and caller lines. Pros: zero-setup shipped styling, no stale stylesheet export, no dependency install. Cons: the
  final shared commit must be serialized after R20/R21's W3 edits.
- **P3 structural:** keep a component CSS file and port the reference SCSS/Tailwind classes into it, keeping
  `./calendar/styles.css` as a styled entry. Cons: duplicates `theme.ts` classes in CSS, fights C4 (Tailwind
  utilities, no component CSS file), and the reference SCSS is only a `:host` rule covered by the root classes.

**Judgement:** P2 wins (C4 and the shipped zero-setup stylesheet, minimal dead surface, no dependency churn). P1 loses
shipped styling and leaves a dead export; P3 loses the Tailwind-only contract.
