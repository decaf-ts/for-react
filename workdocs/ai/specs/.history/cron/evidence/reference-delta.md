# Reference delta - R25 cron

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (`80bb2db4 DECAF-26 fix(graph): address reviewer notes on port-field
  teardown and docs`), inspected 2026-12-30.
- The roadmap records `b618a724`; R15 pinned `ab55080e`; R19 and R21 pinned `80bb2db4`.
  `git -C ../for-angular diff --stat b618a724..HEAD -- src/cron/` printed no diff: the R25 reference paths are
  unchanged since the roadmap pin. No inventory entry changes for R25.
- The reference working tree is read-only for this run; the committed state at `80bb2db4` was inspected.
- R25 reference paths inspected at `80bb2db4`:
  - `src/cron/public-api.ts` (barrel: exports the cron builder component and theme, the cron selector field
    component and theme)
  - `src/cron/README.md` (entry docs: optional `cronstrue` peer `^3.27.0`, install, compatibility, usage, API table)
  - `src/cron/ng-package.json` (Angular packaging only; not ported)
  - `src/cron/components/cron-builder/cron-builder.component.ts` (938 lines: `DcfCronBuilderComponent`), `.html`
    (310 lines), `.scss` (only `:host { display: block; }`), `theme.ts` (269 lines: `CronFieldKey`, `DEFAULT_CRON`,
    `CRON_FIELD_KEYS`, `DEFAULT_FIELD_VALUES`, `parseIntervalValue`, `ICronBuilderTheme` 28 slots, `cronBuilderTheme`),
    `half-hour-step.ts` (`expandHalfStep`, `collapseHalfStep`), `cron-builder.component.spec.ts` (52 cases),
    `cron-builder.lazy.spec.ts` (4 cases), `cron-builder.stories.ts` (6 stories), `cron-builder.stories.spec.ts`
    (3 cases), `README.md`
  - `src/cron/components/cron-selector-field/cron-selector-field.component.ts` (`DcfCronSelectorFieldComponent`,
    extends `DcfCrudFieldComponent`), `.html`, `.scss` (only `:host { display: block; }`), `theme.ts`
    (`ICronSelectorFieldTheme` 6 slots, `cronSelectorFieldTheme`), `cron-selector-field.component.spec.ts`
    (27 `it` cases + `it.each` over READ, DELETE = 29), `cron-selector-field.stories.ts` (9 stories),
    `cron-selector-field.stories.spec.ts` (3 cases), `README.md`
  - `src/lib/i18n/data/{en,pt}.json` keys `component.cron_builder.*` and `component.cron_selector.*`
  - `workdocs/ai/skills/decaf-angular-component/SKILL.md` (secondary-entry layout, `theme.ts`, README, story,
    `@Dynamic()` registration, lazy vendor loading)
- Reference shapes observed (committed `80bb2db4` files):
  - `cron-builder.component.ts`: selector `ngx-decaf-cron-builder`, `@Dynamic()`, `IDecafComponent`, implements
    `OnInit`; inputs/models `theme` property (`cronBuilderTheme`), `className` `''`, `uid` `dcf-cron-builder-<8 random>`,
    `locale` model `''`, `refreshing` model `false`, `enableDarkMode` `true`, `formControl` `FormControl<string> |
    undefined`, `cron` `DEFAULT_CRON`, `label` `''`, `isReadOnlyOperation` `false`, `fields` `CRON_FIELD_KEYS`, `value`
    model `DEFAULT_CRON`, `describeCron` `true`, `disabled` `false`, `hideDaily` `false`, `hideInterval` `false`,
    `hideWeekly` `false`, `multiple` `false`, `hideFields` `false`, `compact` `false`, `displayedSchedule` model `''`,
    output `changeEvent: string`, `handlers`/`events` models. `weekdays` options
    (`date.weekdays.sunday..saturday` -> `0..6`), `hourOptions` 24 entries `HH:00` -> hour; `everyMinutesValue`,
    `dailyAtHourValue` initialized from `parseIntervalValue`; `accumulatedCrons`, `copied` signals; `currentCron`
    computed returns `''` when minute and hour are both empty, else `expandHalfStep(CRON_FIELD_KEYS joined with '*'
    fallback)`; `elementClass` joins `theme.root`, `theme.rootDisabled` when disabled and not read-only, `className`.
    Methods: `getFieldValue`, `setFieldValue` (blank -> `*`), `incrementTime`/`decrementTime` (max 59 minute / 23 hour,
    `*` one below `0`, half-hour decimals kept via `/^\*\/(\d+\.5)$/`), `isEvery` (`*/` prefix), `stepValue`, `atValue`
    (`minute === '0'` and numeric hour), `applyAt`, `clearAt` (keeps a day step; otherwise clears minute/hour twice),
    `applyStep` (hour rounded to 0.5, cap 23.5; day cap 31; minute cap 59; day step clears weekday), `toggleEvery`
    (day step seeds time fallback), `patchValue` (strips non-digits unless `*`; `*/N` unless `*`/`0`), `applyEveryMinutes`
    (`*/N * * * *`), `applyDailyAt` (`0 H * * *`), `handleSelectionPreset` (`all` -> `*`, else comma join),
    `handleDailyAtPreset`, `applyMonthly` (`0 0 1 * *`), `isPresetHidden` (minutes/hour -> hideInterval, daily ->
    hideDaily, weekdays -> hideWeekly, monthly never), `handleCopyToClipBoard` (clipboard + `copied` flash 1500 ms,
    logs error message), `handleAddAnother` (no-op unless multiple and not disabled; ignores empty and duplicates;
    appends, resets grid, publishes), `handleRemoveAccumulated`, `describeAccumulatedCron` (sync with loaded module,
    else triggers lazy load and returns raw), `describeValue` (split `;`, trim, filter, describe, join `; `),
    `setValue` (disabled no-op; blank state; joins accumulated + current, dedupes; sets `value`, formControl
    `setValue(cron, { emitEvent: true })`, emits `changeEvent`, refreshes description), `leaveBlankState` (all fields
    empty -> false; else fills missing with `DEFAULT_CRON`), `parseInitialValue` (`''` -> blank with empty fields;
    else trim, `collapseHalfStep`, split `;` when multiple, last segment fills fields when 5 parts), `refresh` (request
    id stale guard, destroyed guard, `describeCron` false -> raw cron, `cronstrue` described, failure logs and falls
    back raw), `describeCronExpression` (split `;`, map `cronstrue.default.toString(expr, { locale,
    throwExceptionOnParseError: false, use24HourTimeFormat: true })`, join `; `), `loadCronstrue` (shared promise,
    cleared on rejection, publishes loaded module signal), `importCronstrue` (`import('cronstrue/i18n')`),
    `resolveLocale` (`pt*` -> `pt_BR`, `en*` -> `en`, other `-` -> `_`). Constructor effects: dark palette class through
    `NgxMediaService.toggleClass` with `AngularEngineKeys.DARK_PALETTE_CLASS`; disabled state sync; form valueChanges
    publish snapshot + `setValue`; `onLangChange` refresh.
  - `cron-builder.component.html`: root `div` with `elementClass`, `dcf-cron-builder-compact` class when compact,
    `role="group"`; read-only branch (`theme.readonlyGroup`, `theme.readonlyLabel`, `theme.readonlyCode` value or `-`,
    `theme.readonlyDescription` with `describeValue()` when `describeCron` and value); editor branch: presets title
    (`component.cron_builder.quick_presets`, hidden in compact), presets grid iterating `fields()`: every-step card for
    `hour` and (`compact ? day : minute`) when the matching preset is not hidden (`button[aria-pressed]` with
    `everyToggle`/`everyToggleActive`, hint `component.cron_builder.<field|days>`, input with `maxlength` 4 hour / 2
    others, `aria-label` `component.cron_builder.step_value.<field>`, inputmode decimal hour / numeric, pattern,
    input applies step, ArrowUp/ArrowDown step; stepper chevron buttons `increment`/`decrement` translated); daily-at
    card for (`compact ? minute : day`) when not hidden (`component.cron_builder.at` compact else `daily_at`,
    `ngx-decaf-select` with `hourOptions`, `value` `atValue() ?? ''`, `changeEvent`; clear-at button with
    `component.cron_builder.clear_at` when `atValue() !== null`); weekdays card for `weekday` when not compact and not
    hidden (`weekdays_preset`, `all` button solid when `*`, `ngx-decaf-multi-select` `selectionChangeEvent`); monthly
    button for `month` when not compact (`monthly`); raw fields grid when not `hideFields` (`fields()` labels
    `component.cron_builder.fields.<field>`, input ids `cron-builder-<field>-<uid>`, text inputs bound to snapshot);
    result block `aria-live="polite"` (`expressionRow`: `code` currentCron or `-`, copy button disabled when empty,
    icon `ti-clipboard-copy`/`ti-clipboard-check`, label `copy`/`copied`; `describeCron` -> `theme.description`
    `displayedSchedule`); multiple block: accumulated list rows (clock icon `ti-clock-2`, raw code, readable
    `describeAccumulatedCron`, remove button `color danger` with `component.cron_selector.remove`), add-another button
    `component.cron_builder.add_another`. Icons render `aria-hidden="true"`.
  - `cron-selector-field.component.ts`: selector `ngx-decaf-cron-selector-field`, `@Dynamic()`, extends
    `DcfCrudFieldComponent`, implements `IDecafComponent`, `OnInit`; `theme` input cast; `resolvedTheme` merges
    `crudFieldTheme` + `cronSelectorFieldTheme` + override; `elementClass` is `${baseClassName} ${className}` trimmed;
    `defaultCron = '0 9 * * *'`; inputs `allowEmpty` `false`, `collapsable` `true`, `hideDaily`, `hideInterval`,
    `hideWeekly`, `hideFields`, `compact` `false`, `describeCron` `false`, `multiple` `true` (overrides base);
    `effectiveAllowEmpty = allowEmpty || !required`; `builderKey` signal; `open` signal; `isReadOnlyOperation` =
    READ | DELETE | readonly; `hasCronValue`; `cronValue` = value if set, else `usesDefault ? defaultCron : ''`;
    `usesDefault = required && operation === CREATE`; `showSelector = !effectiveAllowEmpty || hasCronValue`;
    `toggleLabel = component.cron_selector.<enable|remove|close>_schedule` (`enable` when closed; `remove` when open,
    not required and has value; else `close`); `ngOnInit` calls `super.ngOnInit()`, seeds `defaultCron` when
    `usesDefault && !hasCronValue`, opens when read-only or not collapsable or (`required ? !effectiveAllowEmpty :
    hasCronValue`); `handleToggleVisibility` toggles and when closing with `effectiveAllowEmpty` sets
    `required ? cronValue : ''`; `clearValue` sets `''` and bumps `builderKey`; `handleCronChange` sets value unless
    read-only.
  - `cron-selector-field.component.html`: root `div` class `resolvedTheme.field + ' ' + operation() + ' ' +
    elementClass`; non-read-only header: translated label + required mark (`*`, `theme.requiredMark`), label gets
    `theme.labelFixed` when not collapsable; clear button (`dcf-cron-selector-clear`, trash icon, `clear_schedule`) when
    not required and has value; else eye toggle (`dcf-cron-selector-toggle`, `ti-eye-off`/`ti-eye`, `toggleLabel`) when
    collapsable and effectiveAllowEmpty; body (`theme.body`) when open renders `ngx-decaf-cron-builder` inside a
    `@for (key of [builderKey()])` re-creation loop forwarding label, formControl, isReadOnlyOperation, value cronValue,
    describeCron, disabled isReadOnlyOperation, hideDaily, hideInterval, hideWeekly, hideFields, compact, multiple,
    changeEvent -> `handleCronChange`; non-read-only `ngx-decaf-field-error` with `errorMessage || getErrors() || ''`.
  - `theme.ts` (builder): 28 slots; strings as inspected, e.g. `root: 'flex flex-col gap-4'`, `rootDisabled:
    'pointer-events-none opacity-50'`, `presetsGrid: 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5'`, `presetInput:
    'w-full rounded-lg border border-gray-300 bg-white px-3 h-(--dcf-control-height) text-sm ...'`, `stepperButton:
    'flex h-[calc(var(--dcf-control-height)*4/9)] w-[calc(var(--dcf-control-height)*2/3)] ...'`, etc.
  - `theme.ts` (selector): 6 slots `field: 'dcf-cron-selector-field flex flex-col gap-2'`, `header: 'flex
    items-center justify-between gap-3'`, `label: 'text-sm font-medium text-gray-800 dark:text-gray-200'`, `labelFixed:
    'py-4'`, `body: 'rounded-lg border border-gray-200 p-3 dark:border-gray-700'`, `requiredMark:
    'ml-0.5 text-error-500'`.
  - `half-hour-step.ts`: `expandHalfStep(cron)` turns `*/N.5` hour into `;`-joined minute/hour expressions (`*/30`
    shortcut for 0.5) and `collapseHalfStep(value)` is its reverse or `null` (reference source of truth; port verbatim,
    documented).
  - Stories: builder `Default`, `MultipleExpressions`, `LimitedPresets`, `Disabled`, `ReadOnly`, `DarkMode` (title
    `Libraries/Cron/Cron Builder`); selector `Default`, `WithValue`, `DescribeCronEnabled`, `Optional`, `ReadOnly`,
    `LimitedOptions`, `States`, `AlwaysOpen`, `DarkMode` (title `Libraries/Cron/Cron Selector Field`).
  - No Ionic elements exist in either reference template or component. `cronstrue` is a framework-neutral JavaScript
    package (`cronstrue/i18n`), imported only dynamically inside the component; already an optional peer of for-react.
- For-react current state (base `d428392`, uncommitted work preserved): `src/cron/` holds `CronBuilder.tsx` (1016
  lines, Ionic `IonButton/IonItem/IonLabel/IonList/IonSelect/IonSelectOption`), `CronSelectorField.tsx` (332 lines,
  Ionic `IonButton/IonCheckbox/IonLabel`, legacy `RgxComponentRegistry.register`, `app-cron-selector-field`), `CronSelector.tsx`
  (539 lines, Ionic datetime, deleted per AD-001), `cron-utils.ts` (412 lines, static `cronstrue/i18n.js` import),
  three CSS files, `README.md`, `index.ts`, `public-api.ts`, and legacy specs under `tests/unit/`.
