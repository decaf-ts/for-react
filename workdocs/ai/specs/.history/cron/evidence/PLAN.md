# R25 cron - implementation plan evidence

Date: 2026-12-30
Base: `d42839210fd30e6b0f590e90489b445699e421cd` with uncommitted R13-R15/R19-R21/R24 work preserved.
Reference: for-angular `80bb2db4` (read-only; no `src/cron/` delta from `b618a724`).
Code index: none (`.codegraph/` and `graphify-out/` absent); `First query: no index - use the paths below.`

## Ownership

Component-only files owned by R25:

| Path | Action |
| --- | --- |
| `src/cron/components/cron-builder/DecafCronBuilder.tsx` | create: function component, props/defaults, presets, raw fields, result block, copy, accumulation, read-only, lazy description |
| `src/cron/components/cron-builder/cronstrue-loader.ts` | create (internal): the only dynamic `import("cronstrue/i18n")`, shared promise cleared on rejection, `describeCronExpressions`, `describeCronSync`, `resolveCronLocale` |
| `src/cron/components/cron-builder/half-hour-step.ts` | create: `expandHalfStep`, `collapseHalfStep` (reference verbatim) |
| `src/cron/components/cron-builder/theme.ts` | create: `CronFieldKey`, `DEFAULT_CRON`, `CRON_FIELD_KEYS`, `DEFAULT_FIELD_VALUES`, `parseIntervalValue`, `ICronBuilderTheme` (28 slots), `cronBuilderTheme` (type-only imports) |
| `src/cron/components/cron-builder/README.md` | create: consumer guide, behavior contracts, gotchas, testing command (adapted from the reference README) |
| `src/cron/components/cron-builder/DecafCronBuilder.stories.tsx` | create: `Default`, `MultipleExpressions`, `LimitedPresets`, `Disabled`, `ReadOnly`, `ThemeOverride`, `DarkMode` |
| `src/cron/components/cron-selector-field/DecafCronSelectorField.tsx` | create: function component on `IFormFieldBaseProps` + reference cron inputs, `useRgxField`, header/toggle/clear, builder host, field error |
| `src/cron/components/cron-selector-field/theme.ts` | create: `ICronSelectorFieldTheme` (6 slots), `cronSelectorFieldTheme` (type-only imports) |
| `src/cron/components/cron-selector-field/README.md` | create: consumer guide, behavior contracts, gotchas, testing command (adapted from the reference README) |
| `src/cron/components/cron-selector-field/DecafCronSelectorField.stories.tsx` | create: `Default`, `WithValue`, `DescribeCronEnabled`, `Optional`, `ReadOnly`, `LimitedOptions`, `States`, `AlwaysOpen`, `ThemeOverride`, `DarkMode` |
| `src/cron/register-cron.ts` | create: idempotent `registerCronComponents()` -> `RgxRenderingEngine.registerComponent` for `ngx-decaf-cron-builder` and `ngx-decaf-cron-selector-field` with `kind: "field"` |
| `src/cron/public-api.ts` | update: the nine runtime exports and five types of door 1 |
| `src/cron/index.ts` | update: namespace JSDoc, `export * from "./public-api.js"` (no registration side effect) |
| `src/cron/README.md` | update: entry guide adapter to React (optional `cronstrue` peer, install, usage, API, registration) |
| `src/cron/CronBuilder.tsx` | delete (replaced by `components/cron-builder/DecafCronBuilder.tsx`) |
| `src/cron/CronSelectorField.tsx` | delete (replaced by `components/cron-selector-field/DecafCronSelectorField.tsx`) |
| `src/cron/CronSelector.tsx` | delete (AD-001; for-angular has no cron selector) |
| `src/cron/cron-utils.ts` | delete (constants moved to the builder `theme.ts`; schedule helpers leave with `CronSelector`; static `cronstrue` import removed) |
| `src/cron/CronBuilder.css` | delete (C4) |
| `src/cron/CronSelector.css` | delete (C4) |
| `src/cron/CronSelectorField.css` | delete (C4) |
| `tests/unit/cron-builder.spec.tsx` | delete (legacy spec) |
| `tests/unit/cron-selector-field.spec.tsx` | delete (legacy spec) |
| `tests/unit/cron-utils.spec.ts` | delete (module deleted) |
| `tests/unit/cron-selector.spec.tsx` | delete (component deleted) |
| `tests/unit/components/cron-builder.spec.tsx` | create: 35 cases |
| `tests/unit/components/cron-builder-lazy.spec.ts` | create: 4 cases |
| `tests/unit/components/cron-selector-field.spec.tsx` | create: 22 cases |
| `tests/unit/components/cron-theme-parity.spec.ts` | create: 1 case deep-equal to the reference themes at `80bb2db4` |
| `tests/integration/cron-packaging.spec.ts` | update: 4 cases with the nine runtime exports and no `cronstrue` evaluation on entry import |
| `tests/integration/cron-demo.spec.tsx` | create: 3 cases for the migrated demo page |

Caller updates required by W2 (minimal import/call only):

| Path | Action |
| --- | --- |
| `demo/pages/CronPage.tsx` | replace `CronSelector` with `DecafCronSelectorField` and `CronBuilder` with `DecafCronBuilder`, keeping the page controls |
| `demo/main.tsx` | remove the three deleted `../src/cron/*.css` imports (lines 9-11) |

Shared files in the final commit only (W3; flagged in `REPORT.md`):

| Path | Action |
| --- | --- |
| `src/tailwind.lib.css` | add `@source "./cron/**/*.{ts,tsx}";` (R05 scope; flagged) |
| `src/assets/core.css` | regenerate through `npm run build:lib-css` (R05 scope; flagged) |

Not changed: `package.json` (`cronstrue` already optional peer `^3.43.0` + devDependency; `./cron` export and
`./cron/styles.css` stay), `package-lock.json`, `scripts/bundle-styles.mjs` (keeps bundling `src/cron`; emits a
header-only `lib/cron/styles.css`), `src/lib/**`, `src/diagrams/**`, `workdocs/ai/specs/features/for-react-new-pattern-program/*`.

## Component contract map

- `DecafCronBuilderProps`: `node?`, `theme?`, `className` `""`, `uid` (`dcf-cron-builder-<id>` stable `useId`-based
  default instead of random per C9), `locale` `""`, `refreshing` `false`, `enableDarkMode` `true`, `formControl?`
  (structural `{ setValue(value: unknown, options?: { emitEvent?: boolean }): void }`), `cron` `DEFAULT_CRON`,
  `label` `""`, `isReadOnlyOperation` `false`, `fields` `CRON_FIELD_KEYS`, `value` `DEFAULT_CRON`, `describeCron`
  `true`, `disabled` `false`, `hideDaily` `false`, `hideInterval` `false`, `hideWeekly` `false`, `multiple` `false`,
  `hideFields` `false`, `compact` `false`, `displayedSchedule` `""`, `handlers` `{}`, `events` `{}`, `onChange`
  (`changeEvent` output: `(value: string) => void`), `onValueChange`, `onDisplayedScheduleChange`,
  `onLocaleChange`, `onRefreshingChange`, `onListen`. No `ref` handle.
- `DecafCronBuilder` DOM: root `div` with `elementClass` (`cronBuilderTheme.root` + `rootDisabled` when disabled and not
  read-only + `className` + `dcf-palette-dark` when `isDarkMode`) and `role="group"`, `dcf-cron-builder-compact` when
  compact; read-only branch with `readonlyGroup`/`readonlyLabel`/`readonlyCode`/`readonlyDescription`; presets title
  (hidden in compact), presets grid, every-step cards (hour + `compact ? day : minute`), daily-at card (`compact ?
  minute : day`) with `DecafSelect` over 24 `HH:00` options and clear button, weekdays card with `all` `DecafButton`
  and `DecafMultiSelect` over `date.weekdays.*`, monthly button; raw field grid unless `hideFields`, ids
  `cron-builder-<field>-<uid>`; result block `aria-live="polite"` with expression code (`-` when empty), copy button
  (disabled when empty, `ti-clipboard-copy`/`ti-clipboard-check`, `copied` flash 1500 ms, `copyToClipboard` helper with
  error logging) and description when `describeCron`; multiple block with accumulated rows (clock icon, raw code,
  readable description, remove button `client.cron_selector.remove`) and add-another button
  (`component.cron_builder.add_another`). Decorative icons carry `aria-hidden`.
- State: `fieldValues` record (5 keys), `everyMinutesValue`, `dailyAtHourValue`, `accumulatedCrons`, `copied`,
  `displayedSchedule` state, `cronstrueModule` state, `blank` ref/flag, request id ref, unmounted ref.
- Behavior: `currentCron` = `''` when minute and hour both empty else `expandHalfStep(fields.map(f => f || '*').join('
  '))`; `setFieldValue` trims blank to `*`; `applyStep` hour rounded to 0.5 capped 23.5, minute capped 59, day capped
  31 and clears weekday, caps > 0 else no-op; `toggleEvery` (numeric >= 1; day seeds time fallback; leaving keeps
  whole hours); `incrementTime`/`decrementTime` (`*` below 0, minute max 59, hour max 23, keeps half-hour decimals);
  `applyAt`/`clearAt` (compact keeps day step; a cron without time stays empty); `applyEveryMinutes` (`*/N * * * *`,
  NaN -> 0), `applyDailyAt` (`0 H * * *`), `handleSelectionPreset` (`all` -> `*`, else comma join), `applyMonthly`
  (`0 0 1 * *`); `isPresetHidden`; `handleAddAnother` (no-op unless multiple, not disabled, non-empty and not a
  duplicate; appends, resets grid, publishes); `handleRemoveAccumulated`; `setValue` (joins accumulated + current,
  dedupes, writes `value`, `formControl?.setValue(cron, { emitEvent: true })`, calls `onValueChange`,
  `onChange`/`node.emit("changeEvent", cron)`, refreshes description); `leaveBlankState`; `parseInitialValue` (`''` ->
  blank with empty fields; else trim, `collapseHalfStep`, split `;` when multiple, last segment fills fields when 5
  parts); `refresh` (request id + unmounted guard, raw when `describeCron` false, described else, error logs and
  falls back raw); `resolveCronLocale` `pt*` -> `pt_BR`, `en*` -> `en`, other `-` -> `_`.
- `DecafCronSelectorFieldProps`: `IFormFieldBaseProps` (`node`, `formControl`, `formGroup`, `activeFormGroupIndex`,
  `operation`, `name`, `path`, `label`, `required`, `readonly`, `disabled`, `value`, `className`, `uid`, `locale`,
  `enableDarkMode`, `onValueChange`, `onListenEvent`, ...) plus `theme?`, `refreshing?`, `handlers?`, `events?`,
  `allowEmpty` `false`, `collapsable` `true`, `hideDaily` `false`, `hideInterval` `false`, `hideWeekly` `false`,
  `hideFields` `false`, `compact` `false`, `describeCron` `false`, `multiple` `true` (overrides the base default).
- `DecafCronSelectorField` DOM: root `div` classes `${theme.field} ${operation} ${className}` trimmed (no
  `baseClassName` in React); non-read-only header with translated label, required mark (`*`, `requiredMark`), label
  `labelFixed` class when not collapsable, clear button (`dcf-cron-selector-clear`, `ti-trash`,
  `component.cron_selector.clear_schedule`) when not required and has value, else toggle button
  (`dcf-cron-selector-toggle`, `ti-eye-off`/`ti-eye`, `toggleLabel`) when collapsable and `effectiveAllowEmpty`; body
  (`theme.body`) when open with `DecafCronBuilder` keyed by `builderKey` forwarding `label`, `formControl`, `value`
  `cronValue`, `isReadOnlyOperation`, `disabled` `isReadOnlyOperation`, `describeCron`, `hideDaily`, `hideInterval`,
  `hideWeekly`, `hideFields`, `compact`, `multiple`, `onChange={handleCronChange}`; non-read-only `DecafFieldError`
  with `errorMessage || getErrors() || ''`.
- Behavior: `defaultCron = '0 9 * * *'`; `effectiveAllowEmpty = allowEmpty || !required`; `isReadOnlyOperation` =
  operation READ/DELETE or `readonly`; `hasCronValue`; `cronValue` = value if non-empty else `usesDefault ? defaultCron
  : ''`; `usesDefault = required && operation === CREATE`; `showSelector = !effectiveAllowEmpty || hasCronValue`;
  `toggleLabel` `component.cron_selector.<enable|remove|close>_schedule`; mount seeds `defaultCron` when
  `usesDefault && !hasCronValue` and sets the initial open state (read-only || not collapsable || (`required` ?
  `!effectiveAllowEmpty` : `hasCronValue`)); `handleToggleVisibility` toggles and when closing with
  `effectiveAllowEmpty` writes `required ? cronValue : ''`; `clearValue` writes `''` and bumps `builderKey`;
  `handleCronChange` writes unless read-only; `setValue` writes through `useRgxField.setValue` (control + validity)
  and calls `onValueChange`.

## Slices

- **S1 - entry surface, themes, registration and component folders (C1-C6):** `theme.ts` x2, `half-hour-step.ts`,
  `register-cron.ts`, `public-api.ts`, `index.ts`, READMEs, stories, folder/StrictMode/SSR/theme override cases.
- **S2 - builder behavior and lazy description (C7-C15):** `cronstrue-loader.ts`, `DecafCronBuilder.tsx`, builder
  spec (35) and lazy spec (4).
- **S3 - selector field and its form binding (C16-C19):** `DecafCronSelectorField.tsx`, selector spec (22).
- **S4 - callers, shared files, specs and gates (C20-C25):** demo page/main migration, `cron-demo.spec.tsx`,
  packaging spec, legacy spec deletion, final shared commit (`src/tailwind.lib.css`, `src/assets/core.css`), all row
  gates, Storybook visual check record.

## Theme parity note

`cronBuilderTheme` and `cronSelectorFieldTheme` values are copied byte for byte from for-angular
`src/cron/components/cron-builder/theme.ts` and `src/cron/components/cron-selector-field/theme.ts` at `80bb2db4`; the
parity spec reads the reference through `git -C ../for-angular show 80bb2db4:<path>` (or the file) and deep-equals both
constants. `CronFieldKey` stays `"minute" | "hour" | "day" | "month" | "weekday"`.

## React-inapplicable reference cases (for `REPORT.md`)

- Angular `IDecafComponent` signal surface (`isSignal` for `className`, `uid`, `locale`, `refreshing`,
  `enableDarkMode`; writable `handlers.set`/`events.set`) -> React props/defaults and callback props asserted through
  the DOM and types; `handlers`/`events` are accepted props, not writable signals.
- `ngOnInit`/`ngOnChanges` lifecycle hooks and `PendingTasks` stability tracking -> React effects, state and the
  request-id/unmounted guards; behavior asserted through rendering and DOM gestures.
- `NgxRenderingEngine.components(tag).constructor` lookup -> `RgxComponentRegistry` / `RgxRenderingEngine` entry
  assertions with `kind: "field"` through `registerCronComponents()`.
- `ngx-decaf-button[title]` host attribute check and `ngx-decaf-*` element queries -> the React kit components'
  rendered native elements (`button[title]`, `aria-label`, class hooks `dcf-cron-selector-toggle`/
  `dcf-cron-selector-clear`).
- `baseClassName` on the selector field -> no React prop; the root joins `theme.field`, the operation and `className`.
- Angular `FormControl`/`FormGroup` + `Validators.required` and `DcfCrudFormComponent.submit` -> React `RgxFormControl`/
  `RgxFormGroup` with a required validator and the R13 `DecafCrudForm` submit flow (or `control.setValue` +
  validity), adapted in `cron-selector-field.spec.tsx`.
- `NgxMediaService` injection and host class toggling -> `useRgxBase({ enableDarkMode })` + `RgxServicesProvider`
  media service; palette changes through `media.setColorScheme`.
- Angular story decorators (`darkStory`, `enterDarkMode`) -> React CSF3 stories with the repository's dark-mode
  story convention; stories contract asserted in the component specs.
