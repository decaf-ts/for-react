# Baseline gates - R24 calendar

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: holds 375 changed/untracked entries - the uncommitted R13 `crud`, R14 `lists-and-tables` and R15
  `routes-page-shell` work plus the concurrent R19-R21 in-progress files (`src/barcode/**`, `src/math/**`,
  `src/code-editor/**`, their specs and demo callers) - preserved as-is, not committed and not altered by this planning
  run. R24 paths are clean: `git status --short -- src/calendar tests/unit/calendar* tests/integration/calendar-packaging.spec.ts
  demo/pages/CalendarPage.tsx tests/unit/styling/styles-bundle.spec.ts tests/integration/for-react-declaration-resolution.spec.ts`
  lists only `M demo/main.tsx` (the R13 delegate removed four unrelated CSS imports on other lines).
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent) in this
  checkout; mapping used the source tree and the for-angular reference checkout. (`../for-angular` has indexes but is
  the read-only reference and is not the project being changed.)
- Reference: for-angular `DECAF-26_newForAngular` HEAD `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (read-only). The
  roadmap pin is `b618a724`; `git diff --stat b618a724..HEAD -- src/calendar` is empty
  (`evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Lint (scoped, R24 paths) | `npx eslint src/calendar tests/unit/calendar.spec.tsx tests/unit/calendar-utils.spec.ts tests/unit/calendar-markers.spec.tsx tests/unit/calendar-css-parity.spec.ts tests/unit/calendar-subpath-isolation.spec.ts tests/integration/calendar-packaging.spec.ts demo/pages/CalendarPage.tsx` | exit 0, `ESLint: No issues found` |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | **exit 2 - baseline red from concurrent R21 work in progress**, not from R24: `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(10,10): error TS2305: Module '"../../../code-editor/public-api.js"' has no exported member 'CodeEditor'.` and `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx(121,26): error TS7006: Parameter 'value' implicitly has an 'any' type.` |
| Scoped Jest (R24 area) | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/calendar.spec.tsx tests/unit/calendar-utils.spec.ts tests/unit/calendar-markers.spec.tsx tests/unit/calendar-css-parity.spec.ts tests/unit/calendar-subpath-isolation.spec.ts tests/integration/calendar-packaging.spec.ts` | exit 0, `Test Suites: 6 passed, 6 total`, `Tests: 70 passed, 70 total`, 5.062 s |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Full `npm run lint`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run build-storybook` and
`npm run build:demo` were not run by the planner: concurrent delegates are writing the shared tree and the build
commands write generated output (`lib/`, `storybook-static/`, `dist-demo/`, refreshed `src/assets/core.css`) outside
the allowed planning folder.

The type-check baseline is red because the concurrent R21 code-editor delegate has already removed
`CodeEditor` from `src/code-editor/public-api.ts` while its `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx`
caller update is still in progress in the same working tree. R24 touches no file on that path. This is reported to the
owner as a flagged decision; the implementer re-runs `npx tsc --noEmit -p tsconfig.json` once R21's caller update lands
and must not repair the R21 files. No other gate is red before the change.

Existing behaviour the row touches (all included in the scoped Jest run, green):

- old component and entry: `src/calendar/Calendar.tsx:249` (`Calendar`), `:561` (`CalendarComponent`), `:572`
  (`RgxCalendar`); `src/calendar/calendar.types.ts:8,37,64,105,129,152,244`; `src/calendar/calendar.utils.ts:26,42,61,
  97,124,148,171,194,227,275,304,335,371,395`; `src/calendar/calendar.locales.ts:110,128`;
  `src/calendar/{public-api.ts,index.ts,README.md,calendar.css}`
- callers the row updates under W2: `demo/pages/CalendarPage.tsx:8,15,32,118`, `demo/main.tsx:12`,
  `tests/integration/for-react-declaration-resolution.spec.ts:53-58`, `tests/unit/styling/styles-bundle.spec.ts:16-20`
- existing calendar specs the row rewrites or deletes: `tests/unit/calendar.spec.tsx` (15 cases),
  `tests/unit/calendar-utils.spec.ts` (30 cases), `tests/unit/calendar-markers.spec.tsx` (3 cases),
  `tests/unit/calendar-css-parity.spec.ts` (7x2 cases across `src/calendar/calendar.css` and `lib/calendar/styles.css`),
  `tests/unit/calendar-subpath-isolation.spec.ts` (6 cases), `tests/integration/calendar-packaging.spec.ts` (4 cases)
- reused library surface: `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:161,181`,
  `src/lib/utils/helpers.ts:1005` (`mergeTheme`), `src/lib/engine/constants.ts:27` (`DARK_PALETTE_CLASS`),
  `src/lib/engine/RgxRenderingEngine.tsx:236`, `src/lib/engine/ComponentRegistry.ts:70`,
  `src/lib/shared/theme-testing.ts:65`
- shipped i18n keys already present in both catalogs: `component.calendar.label`, `component.calendar.previous_month`,
  `component.calendar.next_month`, `component.calendar.today`, `component.calendar.range_start`,
  `component.calendar.range_end` (`src/lib/i18n/data/en.json` and `pt.json`; no catalog edit)
- W3 shared files the row will touch only in its final commit: `src/tailwind.lib.css`, `src/assets/core.css` (generated),
  `package.json` (`./calendar/styles.css` export removal only; no dependency change), `scripts/bundle-styles.mjs`,
  `tests/unit/styling/styles-bundle.spec.ts`, `demo/main.tsx` (one import-line removal, preserving the R13 delegate's
  four unrelated removals in the same file) and `tests/integration/for-react-declaration-resolution.spec.ts` (one
  symbol update)
