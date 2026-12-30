# REPORT - R25 cron

**Base commit:** d42839210fd30e6b0f590e90489b445699e421cd

## Playbook

feature

## Decision

Chosen lens: **P2 (at the boundary)** for all six forks (`evidence/PROPOSALS.md`).

- Fork A chose P2: `DecafCronBuilder` as a React function component following the reference state model
  (`fieldValues` snapshot, `currentCron`, accumulated list, copied flash, lazy description), composing `DecafButton`,
  `DecafIcon`, `DecafSelect` and `DecafMultiSelect`, with `half-hour-step.ts` and `cronstrue-loader.ts`; no imperative
  ref handle. P1 (keep the Ionic `forwardRef` component with aliases) lost on C1/C2/C9 and I4; P3 (a shared cron field
  store or generic multi-expression editor) lost for one consumer in one entry.
- Fork B chose P2: `DecafCronSelectorField` as a function component on `IFormFieldBaseProps` resolving its control
  with `useRgxField` and composing `DecafCronBuilder`, `DecafButton`, `DecafIcon` and `DecafFieldError`, keeping the
  reference `defaultCron`/`effectiveAllowEmpty`/`cronValue`/`showSelector`/`toggleLabel`/toggle/clear/remount rules.
  P1 (keep the old `formProvider` adapter) lost because it is the pre-R03 form contract and keeps an Ionic checkbox;
  P3 (a generic toggle-field hook or a cron case in R13's `DecafCrudField`) lost because `src/lib/**` is R16
  ownership and one component does not justify it.
- Fork C chose P2: an internal `cronstrue-loader.ts` owns the only dynamic `import("cronstrue/i18n")`, the shared
  promise cleared on rejection, `describeCronExpressions`, `describeCronSync` and `resolveCronLocale`; the builder
  keeps the loaded module in state, a request id for stale results and an unmounted guard. P1 (static import) lost on
  the reference contract and POLICY P2; P3 (shared lazy-vendor loader in `src/lib`) lost on ownership and one
  consumer.
- Fork D chose P2: `public-api.ts` exports the reference barrel plus `registerCronComponents()`; runtime names
  `CRON_FIELD_KEYS`, `DEFAULT_CRON`, `DEFAULT_FIELD_VALUES`, `parseIntervalValue`, `DecafCronBuilder`,
  `cronBuilderTheme`, `DecafCronSelectorField`, `cronSelectorFieldTheme`, `registerCronComponents`; types
  `CronFieldKey`, `ICronBuilderTheme`, `DecafCronBuilderProps`, `ICronSelectorFieldTheme`,
  `DecafCronSelectorFieldProps`; `register-cron.ts` registers both tags as `kind: "field"` through
  `RgxRenderingEngine.registerComponent`; old names and `CronSelector` schedule helpers leave. P1 (keep old names and
  the legacy registry) lost on AD-001, AD-015, W6, E2/E3; P3 (program-wide entry registration convention) lost to
  R16 ownership.
- Fork E chose P2: two type-only `theme.ts` files byte-equal to for-angular `80bb2db4` (28 + 6 slots), `theme`
  override through `mergeTheme`, the three old CSS files deleted, and `src/tailwind.lib.css` `@source` +
  regenerated `src/assets/core.css` in the final shared commit. P1 (keep CSS/Ionic hooks) lost on C2/C4/I4; P3
  (per-entry stylesheet pipeline) lost to shared build infrastructure.
- Fork F chose P2: replace four legacy specs with `tests/unit/components/cron-builder.spec.tsx` (35 cases),
  `cron-builder-lazy.spec.ts` (4), `cron-selector-field.spec.tsx` (22) and `cron-theme-parity.spec.ts` (1), adapt
  `tests/integration/cron-packaging.spec.ts` (4), add `tests/integration/cron-demo.spec.tsx` (3), and migrate the
  demo Cron page/main imports. P1 (keep legacy spec paths and the untouched demo) lost because C1 sets the component
  spec path and the deleted `CronSelector`/CSS files break the demo build (W2/W5); P3 (a generic entry-contract spec
  generator) lost for lack of tooling.

DECISION FLAGGED FOR REVIEW: R25 planned and built in parallel with R16 (roadmap lists R25 depends on R16) vs waiting
for R16 - R25 has no logical dependency on R16: it touches only `src/cron/**`, its specs and the demo Cron caller
call-sites; every composed library piece, i18n key, optional peer and export-map entry already exists at the base
commit, and the owner explicitly authorizes waiting-free parallel component rows.

DECISION FLAGGED FOR REVIEW: no public imperative ref handle on either component (DOM gestures drive the behavior)
vs porting the old `CronBuilderHandle` / exposing builder methods - the reference exposes no imperative consumer API
(`changeEvent` and the two-way `value` model are the contract); the old handle is not a source of behavior.

DECISION FLAGGED FOR REVIEW: `registerCronComponents()` registers both tags with `kind: "field"` vs `display` - both
reference components declare a `formControl` input, so the reference `isDisplayOnly` rule classifies them as fields
(POLICY E3).

DECISION FLAGGED FOR REVIEW: `DecafCronSelectorField` composes `useRgxField` directly instead of extending
`DecafCrudField` or registering a new field type in R13's `src/lib/components/crud-field` - React has no class
inheritance for function components (C9), `DecafCrudField` is uncommitted R13 ownership, and `DecafFileUpload` shows
the composite field pattern.

DECISION FLAGGED FOR REVIEW: an internal `cronstrue-loader.ts` module owns the only dynamic `import("cronstrue/i18n")`
instead of importing inside the component - React has no component instance to spy on for import rejection/retry and
stale-result cases; the module keeps the vendor boundary single and testable.

DECISION FLAGGED FOR REVIEW: `src/tailwind.lib.css` (`@source "./cron/**/*.{ts,tsx}";`) and regenerated
`src/assets/core.css` in the final shared commit (both in R05 scope) vs leaving the shipped `styles.css` without the
cron utilities - the zero-setup stylesheet omits the entry's sizing/grid/disabled utilities otherwise.

DECISION FLAGGED FOR REVIEW: `demo/pages/CronPage.tsx` and `demo/main.tsx` (drop the three deleted `src/cron/*.css`
imports) receive a minimal import/call migration vs leaving the R33-owned demo untouched - W2 requires updating callers
of removed symbols and W5 keeps the branch green.

DECISION FLAGGED FOR REVIEW: `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` and `roadmap.md`
are not edited by this planning run vs the roadmap sentence that the planner records the new reference commit - the
task page allows only this row's spec folder; no `src/cron/` reference path changed between `b618a724` and `80bb2db4`
(`evidence/reference-delta.md`).

DECISION FLAGGED FOR REVIEW: the `./cron/styles.css` export and the `scripts/bundle-styles.mjs` cron entry stay
(emitting a header-only `lib/cron/styles.css` after the three CSS files are deleted) vs removing the export and the
script entry - both are W3 shared files outside the component scope and the empty bundle keeps the packaging contract
intact.

No framework-exclusive underlying library blocks R25: `cronstrue` is a framework-neutral JavaScript package already
declared as an optional peer and installed; neither reference component uses Ionic or any Angular-only runtime, so
both components are in scope with no exclusion.

## Throughput

- **Blocking first steps:** S1 (`theme.ts` x2, `half-hour-step.ts`, `register-cron.ts`, `public-api.ts`, `index.ts`)
  lands first because the components, stories and specs import the themes, helpers and registration; inside S1 the
  order is builder theme -> selector theme -> `half-hour-step` -> components -> registration/public-api.
- **Independent workstreams:** after S1, S2 (builder and lazy description) and S3 (selector field) touch disjoint
  component folders (`components/cron-builder/` vs `components/cron-selector-field/`) and could run with a second
  implementer; this row keeps one implementer and runs S2 then S3, because the selector composes the builder. S4
  (demo migration, packaging/demo specs, Tailwind source, gates) is disjoint from both component folders.
- **Shared mutable state:** the only W3 shared files are `src/tailwind.lib.css` and regenerated
  `src/assets/core.css`, edited in the final commit of the row on top of the branch tip; `package.json`,
  `package-lock.json`, `scripts/bundle-styles.mjs` and `src/lib/**` are untouched; concurrent R13-R15/R19-R21/R24 work
  is not touched.
- **Smallest safe decomposition:** one implementer, four slices (S1-S4) with one commit per slice, fixed test counts
  (builder 35, lazy 4, field 22, parity 1, demo 3, packaging 4).

## Complexity

- Score: 7
- Justification: two entry components rewritten to the for-angular contract with two type-only themes (28 and 6 slots),
  two new internal helpers (`cronstrue-loader.ts`, `half-hour-step.ts`), two READMEs, two story files, explicit
  field-kind registration and a nine-name entry surface removing the deleted `CronSelector` and all aliases; four new
  component/integration specs (35 + 4 + 22 + 1 + 3 cases) replacing four legacy specs and an updated packaging spec,
  two demo caller files, a Tailwind source line with regenerated `core.css`; 7 one-way doors and 30 criteria, no data
  migration, no dependency change and no Angular-exclusive library exclusion needed.

## Regression test

required: the existing `tests/unit/styling/styles-bundle.spec.ts` (cron bundle entry), `tests/unit/surface.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/components/theme-contract.spec.tsx`,
`tests/unit/components/theme-parity.spec.ts`, the five POLICY S2 specs (`security-f2-html-sinks`,
`security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`),
`tests/unit/engine/contract/**`, `tests/unit/hooks/**` and `tests/unit/services/**` guard the public surface, component
pattern, form hooks, services and security sinks; the new `tests/unit/components/cron-builder.spec.tsx` (35 cases),
`tests/unit/components/cron-builder-lazy.spec.ts` (4 cases),
`tests/unit/components/cron-selector-field.spec.tsx` (22 cases) and
`tests/unit/components/cron-theme-parity.spec.ts` (1 case) guard the entry surface, registration, theme parity, builder
presets/fields/accumulation/description, lazy `cronstrue` loading and the selector field binding rules; the adapted
`tests/integration/cron-packaging.spec.ts` guards the nine-name dual package and the absence of a `cronstrue` import
on entry evaluation; the new `tests/integration/cron-demo.spec.tsx` guards the migrated demo page; `npm run
build:prod && npm run test:lib`, `npm run build-storybook` and `npm run test:all` guard the emitted package, stories
and the whole suite. `checks.md` C26 is the added check whose proofs include those guard specs and gates.

## Baseline gates

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` with the R13-R15/R19-R21/R24 work preserved in
the working tree; details in `evidence/baseline-gates.md`.

- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` - exit 0 (`ok: 34 rows, 357
  for-angular sources, 25 contracts`)
- Scoped ESLint (`src/cron`, the four legacy cron specs, `tests/integration/cron-packaging.spec.ts`,
  `demo/pages/CronPage.tsx`) - exit 0, `ESLint: No issues found`
- Scoped Jest (four cron unit suites) - 4 suites / 95 tests passed (2.528 s)
- `npx tsc --noEmit -p tsconfig.json` - exit 2, 2 errors in
  `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` (concurrent R21 code-editor caller migration:
  TS2305 `CodeEditor`, TS7006 implicit `any`); no R25 path is involved. Pre-existing red gate reported to the owner;
  the implementer does not touch that file and re-runs the gate after the concurrent work lands.
- Full `npm run lint`, `npm run test:all`, `npm run test:circular` and the build-only gates were not re-run by the
  planner (concurrent delegates on the shared tree; one heavy command at a time; build commands write generated output
  outside the planning folder) - the implementer runs every row gate (`plan.md` AC30, `checks.md` C26).

## Live scenario

Pass predicate: on the `DecafCronBuilder` stories and the migrated `demo/pages/CronPage.tsx`, the default value
`0 9 * * *` renders the five raw fields (`0`, `9`, `*`, `*`, `*`) and the expression code; applying every-minutes,
stepped hour, daily-at, weekdays and monthly presets writes `*/N * * * *`, `0 */N * * *`, `0 H * * *`, the joined
weekdays and `0 0 1 * *`; with `multiple` the add-another action appends a `;`-joined expression, suppresses
duplicates, resets the grid and removes entries; a half-hour step round-trips as two expressions; copy flashes the
copied label; with `describeCron` the description shows in English and Portuguese and stays raw when `cronstrue` is not
loaded; on the selector field the eye toggle reveals or hides the builder, closing a required field keeps its cron
value, closing an optional field clears it, read-only renders the builder without header/toggle, and a required empty
control shows the translated error and blocks submit; light and dark render the `dcf-palette-dark` class with the
theme slots. On the spec route this is covered by `checks.md` C4, C7-C23 and C26.

## Tokens

- planner: not available (harness exposes no token report for this run)
- implementer: not available
- reviewer: not available

## Planner completion

Classification: spec route (feature playbook). Written planning artifacts only under
`workdocs/ai/specs/features/cron/`:

- `plan.md` - 30 EARS criteria in 4 slices, 7 one-way doors, Shape with path/flowchart/sequence drawing/`Data: none`,
  Surface `None`, Assumptions (15 rows including 7 flagged decisions), Differences from the source, Sources, Skills,
  Complexity (7) and Regression test (`required`). `validate_plan.py`: exit 0 (0 errors, 4 warnings - EARS lead
  keyword on 4 ubiquitous-criteria lines, same class as prior rows).
- `checks.md` - 26 checks in 4 slices, fixed test counts (builder 35, lazy 4, field 22, parity 1, demo 3,
  packaging 4), Coverage join (17 sets including the 30 acceptance criteria and 85 reference spec cases), Swept
  (9 dimensions), Handoff. `validate_checks.py`: exit 0 (0 errors, 6 warnings - lone command proofs for the grep and
  gate commands, same class as prior rows).
- `evidence/baseline-gates.md`, `evidence/reference-delta.md`, `evidence/PLAN.md`, `evidence/PROPOSALS.md`.
- `IMPLEMENTER-PROMPT.md` and `REVIEWER-PROMPT.md` - feature playbook steps copied as written, fixed test names,
  the `## Files to change` list (36 paths, 10 deletions) and the `## Code map` with
  `First query: no index - use the paths below.` (no Graphify/CodeGraph index).
- Dependency and library check: `cronstrue` is framework-neutral JavaScript already declared as an optional peer
  (`^3.43.0`) and devDependency; neither reference component uses Ionic or an Angular-only runtime; no component is
  excluded on library grounds; no dependency added, upgraded or removed.
- Reference: for-angular `80bb2db4`; `src/cron/` unchanged from the roadmap pin `b618a724`; inventory not edited
  (flagged, no reference change).
- Ownership and integration scope recorded in `evidence/PLAN.md`: entry files and components under `src/cron/`, four
  rewritten component specs + parity + packaging and the new demo integration spec, W2 caller edits in
  `demo/pages/CronPage.tsx` and `demo/main.tsx`, and the two shared W3 files (`src/tailwind.lib.css`,
  `src/assets/core.css`) in the final commit only.
- R13-R15 preserved (and the uncommitted R19-R21 and R24 work preserved): no concurrent or unrelated file was altered;
  only this spec folder was created. No code change, no commit, no push, no dependency install, no worktree, no other
  agent. Documented symbols: none (planning artifacts only; the implementer will document `DecafCronBuilder`,
  `DecafCronBuilderProps`, `DecafCronSelectorField`, `DecafCronSelectorFieldProps`, `ICronBuilderTheme`,
  `cronBuilderTheme`, `ICronSelectorFieldTheme`, `cronSelectorFieldTheme`, `CRON_FIELD_KEYS`, `DEFAULT_CRON`,
  `DEFAULT_FIELD_VALUES`, `parseIntervalValue`, `expandHalfStep`, `collapseHalfStep`, `loadCronstrue`,
  `importCronstrue`, `describeCronExpressions`, `describeCronSync`, `resolveCronLocale` and `registerCronComponents`).

STATUS: DONE

## Implementer completion (R25 review-fix lane)

Run: 2026-12-30, delegate `implementer`, working folder
`/home/demerson/development/pdm/decaf/decaf-ts/for-react`, branch `DECAF-895_newForReact`,
base commit `d42839210fd30e6b0f590e90489b445699e421cd`. No commit, push, install, worktree,
subagent or secrets.

Addressed `evidence/R25-REVIEW.md` findings F1-F4. N1 (demo copy) and N2 (demo styling) stay
with R33 as the review states.

### Changes

- **F1 (Blocker, door 7 / AC27 / C26):** R31 shared integration was complete
  (`workdocs/ai/specs/features/scanner/evidence/R31-INTEGRATION.md` ends with `STATUS: DONE`),
  so `src/tailwind.lib.css` now carries `@source "./cron/**/*.{ts,tsx}";` next to the other entry
  sources (plus the matching legal marker comment, mirroring the camera/scanner pattern) and
  `src/assets/core.css` was regenerated with `npm run build:lib-css`. The shipped styles now
  contain the cron utilities; no concurrent scanner/terminal/other-row line was removed.
- **F2 (Major, REPORT.md proof gap / AC25 / AC30 / C26):** this section records the implementer
  completion, the row gates rerun at this head, the Storybook visual check record and the
  React-inapplicable reference case list (copied below from `evidence/R25-COMPONENTS.md`).
- **F3 (Major, checks.md C20):** added the exact-named test
  `opens the builder blank on create when not required` to
  `tests/unit/components/cron-selector-field.spec.tsx`, asserting that a non-required
  `collapsable={false}` CREATE field opens the builder with `-`, a falsy control value and no
  default cron seed. The field spec now has 23 cases; the fixed count was updated from 22 to 23
  in `checks.md` and `plan.md` (bookkeeping only, no criterion or proof text changed).
- **F4 (Major, untranslated clear button):** added `component.cron_selector.clear_schedule` to
  `src/lib/i18n/data/en.json` (`Clear schedule`) and `src/lib/i18n/data/pt.json`
  (`Limpar agendamento`) in the existing `cron_selector` namespace. The clear-button test now
  asserts the translated `aria-label` in both languages (`Clear schedule` / `Limpar agendamento`).

Changed files in this lane:

- `src/cron/**` - unchanged in this lane (F3/F4 are spec and catalog only).
- `tests/unit/components/cron-selector-field.spec.tsx` - exact-named C20 test, bilingual
  clear-button `aria-label` assertions.
- `src/lib/i18n/data/en.json`, `src/lib/i18n/data/pt.json` - `cron_selector.clear_schedule` keys.
- `src/tailwind.lib.css`, `src/assets/core.css` - cron `@source` line, marker comment, regenerated
  shipped utilities.
- `workdocs/ai/specs/features/cron/checks.md`, `workdocs/ai/specs/features/cron/plan.md` - fixed
  field spec count 22 -> 23.
- `workdocs/ai/specs/features/cron/REPORT.md` - this completion section.
- `workdocs/ai/specs/features/cron/evidence/R25-FIX.md` - fix-lane evidence.
- `workdocs/ai/specs/features/cron/evidence/R25-FIX-storybook-builder-light-1280.png` - visual
  check screenshot (untracked, not committed).

### React-inapplicable reference cases (adapted from `evidence/R25-COMPONENTS.md:137-175`)

- Angular `IDecafComponent` signals (`className`, `uid`, `locale`, `refreshing`,
  `enableDarkMode`, writable `handlers`/`events`) -> React props/defaults and callback props;
  `handlers`/`events` are accepted props, not writable signals.
- `ngOnInit`/`ngOnChanges`/`PendingTasks`/`DestroyRef` -> React effects with request-id and
  unmounted refs; behavior asserted through DOM gestures and callbacks.
- `NgxRenderingEngine` / `RgxComponentRegistry` lookup -> `RgxRenderingEngine.components(tag)`
  assertions with `kind: "field"` through `registerCronComponents()`.
- `component.applyEveryMinutes(0)` / `applyEveryMinutes(NaN)` direct method calls are unreachable
  from the DOM (`applyStep` keeps empty/zero input as a no-op per reference contract); the
  normalization is covered by the exported internal helper `normalizeEveryMinutes` (not in
  `public-api.ts`) and the DOM preset path with `*/N`.
- `component.everyMinutesValue` / `component.dailyAtHourValue` internal fields have no DOM
  readout in the reference template; the adapted test asserts the observable defaults (daily-at
  select shows `09:00`, raw minute/hour `0`/`9`, step inputs empty).
- `component.toggleLabel` returning `remove_schedule` and `handleToggleVisibility` on an optional
  field carrying a value are not reachable through the DOM because the template/component
  renders the clear button whenever `!required && hasCronValue`; the adapted tests assert the
  observable toggle labels (`Enable schedule` / `Close schedule`) and the clear button clearing
  the value.
- `component.handleCronChange` direct invocation under READ is not reachable from the DOM (the
  read-only builder renders no editable inputs); the adapted test asserts read-only renders the
  read-only branch without writing the control.
- `component.showSelector` has no DOM readout in the reference template; the React root exposes
  `data-show-selector="true|false"` and the test asserts the predicate across required, optional
  and optional-`allowEmpty=false` states.
- `ngx-decaf-button[title]` / `ngx-decaf-*` element queries -> rendered native `button` elements,
  `aria-label`, class hooks `dcf-cron-selector-toggle` / `dcf-cron-selector-clear`, and the
  builder's accessible names (`Clear time`, `Next value`, `Previous value`, etc.).
- Angular `FormControl`/`FormGroup` + `Validators.required` + `DcfCrudFormComponent.submit` ->
  React `RgxFormControl`/`RgxFormGroup` with a required validator and the R13 `DecafCrudForm`
  submit flow (`onSubmit` / `onSubmitInvalid`).
- Angular story decorators (`darkStory`, `enterDarkMode`) -> React CSF3 stories with the
  repository dark-mode story convention (`useRgxBase().media.setColorScheme("dark")` for the
  builder, `dcf-palette-dark` decorator for the selector field).
- Lazy loader boundary adaptation: named exports delegate to the exported `cronstrueLoader`
  object so the lazy specs can spy on `importCronstrue` / `describeCronExpressions` without
  touching the component.

### Flagged decisions (fix lane)

- **DECISION FLAGGED FOR REVIEW: added a cron marker legal comment to `src/tailwind.lib.css`
  alongside the `@source` line** - mirrors the camera/scanner marker pattern and makes the cron
  marker classes (`dcf-cron-selector-field`, `dcf-cron-selector-clear`, `dcf-cron-selector-toggle`)
  visible in the shipped `core.css`; `@source` alone was the minimum required.
- **DECISION FLAGGED FOR REVIEW: updated the field spec fixed count 22 -> 23 in `checks.md` and
  `plan.md`** - F3 requires the exact C20 test name that was missing from the 22-case spec, so
  the planned count was off by one; no criterion, check or proof text changed.
- **DECISION FLAGGED FOR REVIEW: added the `component.cron_selector.clear_schedule` key to the
  shared `en.json`/`pt.json` catalogs** - outside `src/cron/**` but AC28 requires the translated
  shipped key; the task page explicitly allows `src/lib/i18n/data/{en,pt}.json` cron keys.
- **DECISION FLAGGED FOR REVIEW: `src/assets/core.css` regenerated after R31** - required by the
  concurrency rule now that `R31-INTEGRATION.md` reports `STATUS: DONE`; scanner utilities and
  marker lines are preserved.

### Proofs (R25 review-fix lane, run sequentially at this head)

- `grep -q '@source "./cron/\*\*/\*.{ts,tsx}";' src/tailwind.lib.css` -> exit 0; `grep -c cron
  src/assets/core.css` -> `1`; `grep -o dcf-cron-selector-clear src/assets/core.css` ->
  `dcf-cron-selector-clear`.
- `NODE_ENV=test npx jest --watchman=false --verbose --runInBand
  tests/unit/components/cron-selector-field.spec.tsx` -> `Test Suites: 1 passed, 1 total`;
  `Tests: 23 passed, 23 total`; includes `opens the builder blank on create when not required`.
- Cron suites (builder, lazy, field, parity, demo, packaging) -> `Test Suites: 6 passed, 6
  total`; `Tests: 70 passed, 70 total`.
- `npm run lint` -> exit 0 (`eslint .`).
- `npx tsc --noEmit -p tsconfig.json` -> exit 0.
- `npm run build:prod` -> exit 0; `npm run test:lib` -> `test:lib OK — 16 esm, 15 cjs and 62
  declared targets verified`.
- `npm run test:circular` -> `no circular dependency was found in your project`, exit 0.
- `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` -> `ok: 34
  rows, 357 for-angular sources, 25 contracts`, exit 0.
- `npm run build-storybook` -> exit 0, `Storybook build completed successfully`.
- `npm run build:demo` -> exit 0.
- `npm run test:all` -> exit 0; `Test Suites: 354 passed, 354 total`; `Tests: 3 skipped, 3924
  passed, 3927 total`; `Time: 130.293 s`.

### Storybook visual check

Storybook visual check (after core.css regeneration and `npm run build-storybook`): served
`storybook-static` locally with `python3 -m http.server` and opened
`iframe.html?id=libraries-cron-cron-builder--default&viewMode=story` at 1280 px via Playwright
MCP. The builder renders with the Tailwind theme (Quick presets cards, Daily at with `09:00`,
Monthly/Weekdays controls, raw MINUTE/HOUR/DAY/MONTH/WEEKDAY fields showing `0`, `9`, `*`, `*`,
`*`, and the expression block `0 9 * * *` + `At 09:00` + Copy button). Screenshot saved at
`evidence/R25-FIX-storybook-builder-light-1280.png` (untracked, not committed); server stopped
by task id. This complements the reviewer live check recorded in `evidence/R25-REVIEW.md:97-121`
and its `review-head-*` screenshots.

### Tokens

- implementer (R25 review-fix lane): not available (harness exposes no token report for this run)

### Implementer completion status

STATUS: DONE
