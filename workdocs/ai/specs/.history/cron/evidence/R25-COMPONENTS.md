# R25 cron components - execution evidence

Date: 2026-12-30
Branch: `DECAF-895_newForReact` (no commit, no push, no dependency change)
Scope executed: S1-S3 component ownership under `src/cron/**` and the dedicated cron unit specs
per `workdocs/ai/specs/features/cron/plan.md`, `checks.md` and `IMPLEMENTER-PROMPT.md`.
Deferred to final integration (per task page, not edited): `src/tailwind.lib.css`,
`src/assets/core.css`, `demo/pages/CronPage.tsx`, `demo/main.tsx`,
`tests/integration/cron-packaging.spec.ts`, new `tests/integration/cron-demo.spec.tsx`, and
`workdocs/ai/specs/features/cron/REPORT.md`.

Code index: `not used: no .codegraph/ or graphify-out/ index in the checkout; IMPLEMENTER-PROMPT.md code map paths used`.

## Files created

- `src/cron/components/cron-builder/theme.ts`
- `src/cron/components/cron-builder/half-hour-step.ts`
- `src/cron/components/cron-builder/cronstrue-loader.ts`
- `src/cron/components/cron-builder/DecafCronBuilder.tsx`
- `src/cron/components/cron-builder/README.md`
- `src/cron/components/cron-builder/DecafCronBuilder.stories.tsx`
- `src/cron/components/cron-selector-field/theme.ts`
- `src/cron/components/cron-selector-field/DecafCronSelectorField.tsx`
- `src/cron/components/cron-selector-field/README.md`
- `src/cron/components/cron-selector-field/DecafCronSelectorField.stories.tsx`
- `src/cron/register-cron.ts`
- `tests/unit/components/cron-builder.spec.tsx` (35 cases)
- `tests/unit/components/cron-builder-lazy.spec.ts` (4 cases)
- `tests/unit/components/cron-selector-field.spec.tsx` (22 cases)
- `tests/unit/components/cron-theme-parity.spec.ts` (1 case)

## Files changed

- `src/cron/public-api.ts` (nine runtime exports, five types; old names removed)
- `src/cron/index.ts` (namespace JSDoc; re-exports `./public-api.js` only)
- `src/cron/README.md` (React entry guide, optional `cronstrue` peer, API, gotchas, testing)

## Files deleted

- `src/cron/CronBuilder.tsx`, `src/cron/CronSelector.tsx`, `src/cron/CronSelectorField.tsx`,
  `src/cron/cron-utils.ts`, `src/cron/CronBuilder.css`, `src/cron/CronSelector.css`,
  `src/cron/CronSelectorField.css`
- `tests/unit/cron-builder.spec.tsx`, `tests/unit/cron-selector-field.spec.tsx`,
  `tests/unit/cron-utils.spec.ts`, `tests/unit/cron-selector.spec.tsx`

No file outside `src/cron/**`, `tests/unit/components/cron-*` and this evidence file was
modified; concurrent R13-R15, R19-R21 and R24 work was not touched.

## Implemented contract summary

- Entry runtime exports (9): `CRON_FIELD_KEYS`, `DEFAULT_CRON`, `DEFAULT_FIELD_VALUES`,
  `parseIntervalValue`, `DecafCronBuilder`, `cronBuilderTheme`, `DecafCronSelectorField`,
  `cronSelectorFieldTheme`, `registerCronComponents`; exported types: `CronFieldKey`,
  `ICronBuilderTheme`, `DecafCronBuilderProps`, `ICronSelectorFieldTheme`,
  `DecafCronSelectorFieldProps`.
- `registerCronComponents()` registers `ngx-decaf-cron-builder` and
  `ngx-decaf-cron-selector-field` as `kind: "field"` through `RgxRenderingEngine.registerComponent`;
  importing the entry registers nothing.
- `cronBuilderTheme` (28 slots) and `cronSelectorFieldTheme` (6 slots) are type-only modules and
  deep-equal the for-angular reference at `80bb2db4` (parity spec).
- Both components are React 19 function components, no `forwardRef`, no `dangerouslySetInnerHTML`,
  StrictMode and SSR safe, no Ionic element.
- Builder: presets, raw fields, half-hour expansion/collapse, accumulation, blank state, read-only
  branch, copy flash + error logging, accessible names, lazy `cronstrue/i18n` via the internal
  loader with shared promise, retry after rejection, stale-result and unmount guards.
- Selector field: `IFormFieldBaseProps` + reference cron props, `useRgxField`, seeding only for
  required CREATE, toggle/clear rules, `showSelector` (`data-show-selector` attribute for
  observability), builder remount via React `key`, `DecafFieldError` outside read-only.

## Documented symbols

`DecafCronBuilder`, `DecafCronBuilderProps`, `CronBuilderFormControl`, `normalizeEveryMinutes`,
`ICronBuilderTheme`, `cronBuilderTheme`, `CronFieldKey`, `DEFAULT_CRON`, `CRON_FIELD_KEYS`,
`DEFAULT_FIELD_VALUES`, `parseIntervalValue`, `expandHalfStep`, `collapseHalfStep`,
`CronstrueModule`, `cronstrueLoader`, `loadCronstrue`, `importCronstrue`,
`describeCronExpressions`, `describeCronSync`, `resolveCronLocale`, `resetCronstrueLoader`,
`DecafCronSelectorField`, `DecafCronSelectorFieldProps`, `ICronSelectorFieldTheme`,
`cronSelectorFieldTheme`, `registerCronComponents`.

## Proofs

Command:

```bash
NODE_ENV=test npx jest --watchman=false --runInBand tests/unit/components/cron-builder.spec.tsx tests/unit/components/cron-builder-lazy.spec.ts tests/unit/components/cron-selector-field.spec.tsx tests/unit/components/cron-theme-parity.spec.ts
```

Output (tail, verbatim):

```
Test Suites: 4 passed, 4 total
Tests:       62 passed, 62 total
Snapshots:   0 total
Time:        2.932 s, estimated 4 s
Ran all test suites matching tests/unit/components/cron-builder.spec.tsx|tests/unit/components/cron-builder-lazy.spec.ts|tests/unit/components/cron-selector-field.spec.tsx|tests/unit/components/cron-theme-parity.spec.ts.
```

Per-suite counts: `cron-builder.spec.tsx` 35 passed, `cron-builder-lazy.spec.ts` 4 passed,
`cron-selector-field.spec.tsx` 22 passed, `cron-theme-parity.spec.ts` 1 passed. Test names match
the fixed list in `checks.md` / `IMPLEMENTER-PROMPT.md` verbatim.

Scoped ESLint:

```bash
npx eslint src/cron tests/unit/components/cron-builder.spec.tsx tests/unit/components/cron-builder-lazy.spec.ts tests/unit/components/cron-selector-field.spec.tsx tests/unit/components/cron-theme-parity.spec.ts
```

Output:

```
ESLint: No issues found
eslint exit: 0
```

Scoped TypeScript:

```bash
npx tsc --noEmit -p tsconfig.json
```

Result: exit 2 with 0 errors in `src/cron/**`. Pre-existing errors outside this scope remain in
`src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx` (known R21 caller migration)
and the concurrent scrum files `src/scrum/Backlog.tsx` / `src/scrum/SprintBoard.tsx`; not touched.

Legacy spec deletion proof:

```bash
test ! -e tests/unit/cron-builder.spec.tsx && test ! -e tests/unit/cron-selector-field.spec.tsx && test ! -e tests/unit/cron-utils.spec.ts && test ! -e tests/unit/cron-selector.spec.tsx
```

Output: `legacy cron specs removed` (exit 0).

Static-import boundary proof: `grep -rn "cronstrue" src/cron --include=*.ts --include=*.tsx`
shows a single `import("cronstrue/i18n")` inside `cronstrue-loader.ts` (`importCronstrue`) plus
type references/docs; no static `cronstrue` import exists anywhere under `src/cron/**`.

## React-inapplicable / adapted reference cases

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

## Flagged decisions

DECISION FLAGGED FOR REVIEW: exported internal `normalizeEveryMinutes` from
`DecafCronBuilder.tsx` (not in `public-api.ts`) and `data-show-selector` on the selector root vs
testing `applyEveryMinutes(0)` / `showSelector` only through the DOM - the React component has
no imperative instance API, so these expose the zero/NaN normalization and the reference
`showSelector` predicate as observable/testable behavior without changing the public surface.

DECISION FLAGGED FOR REVIEW: named loader exports delegate to the exported `cronstrueLoader`
object (spy-able boundary) vs plain module-local functions - plain functions cannot be replaced
by `jest.spyOn(cronstrueLoader, ...)` from the spec, which the plan names for the lazy cases.

DECISION FLAGGED FOR REVIEW: `onDisplayedScheduleChange` is invoked whenever the rendered
schedule text changes (including the initial raw value when `describeCron` is false) vs
emitting only on internal field changes - mirrors the Angular `displayedSchedule` model write
in `refresh()`.

## Tokens

- implementer: not available (harness exposes no token report for this run)

## Status

All S1-S3 component and dedicated unit spec proofs pass. S4 shared/demo/integration files were
intentionally left untouched per the task page and must be completed in final integration
(including `demo/pages/CronPage.tsx`, `demo/main.tsx`, `tests/integration/cron-packaging.spec.ts`,
`tests/integration/cron-demo.spec.tsx`, `src/tailwind.lib.css`, `src/assets/core.css`, and the
row gates / Storybook visual check recorded in `REPORT.md`).

STATUS: DONE
