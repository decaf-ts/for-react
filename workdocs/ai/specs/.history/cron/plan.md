# Cron

**Approved**: 2026-12-30 - user: "Plan R25 cron components using current for-angular reference, in its own spec folder. Owner prioritizes independent component rows in parallel, excludes builders and graph, defers page features; R13-R15/R19-R21 and R24 work is uncommitted. Preserve other agents' files and do not run heavy shared gates concurrently. Identify exact ownership, dependencies, focused tests and integration scope. If required underlying library is Angular-exclusive without a framework-neutral core, explicitly exclude affected component and document why, without proposing substitutes. No implementation, commit, push, install, worktree, subagents or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R25 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules: [POLICY.md](../for-react-new-pattern-program/POLICY.md).
Checks: [checks.md](checks.md). Reference: for-angular `80bb2db4` (`DECAF-26_newForAngular`, read-only; no
`src/cron/` path changed between the roadmap pin `b618a724` and this commit - `evidence/reference-delta.md`).

## Problem

An application that imports `@decaf-ts/for-react/cron` gets the older React cron entry, not the current for-angular
cron contract. The entry exports `CronSelector` (a component for-angular no longer has, against AD-001), `CronBuilder`
and `CronSelectorField` with the `*Component` and `Rgx*` aliases (against AD-015 and W6); `CronBuilder` and
`CronSelectorField` are single-file components that render Ionic controls (`IonButton`, `IonCheckbox`, `IonLabel`,
`IonSelect`, `IonSelectOption`, `IonItem`, `IonList`) although the reference cron components have no Ionic element
(I4), ship three hand-written CSS files instead of the type-only Tailwind `theme.ts` maps (C2, C4), use no component
folder, README or story (C1), and register through the legacy `RgxComponentRegistry.register` plus a
`app-cron-selector-field` tag that exists nowhere in for-angular (E2, E3). `cron-utils.ts` statically imports
`cronstrue/i18n.js`, so the optional description vendor sits on the entry module graph instead of loading on demand;
the old builder has an imperative `ref` handle and different props; the selector adapter speaks the old
`formProvider` contract instead of the current `RgxFormControl`/`useRgxField` form model. The only specs sit at
`tests/unit/cron-*.spec.tsx`, outside the `tests/unit/components/<name>.spec.tsx` path C1 sets, and the demo page still
imports `CronBuilder`, `CronSelector` and the three CSS files.

The people who pay are every application and demo screen that authors a cron schedule through the entry, R33 when it
rebuilds the demo, and the parallel component rows whose entries copy this pattern. When this ships,
`@decaf-ts/for-react/cron` exports `DecafCronBuilder` and `DecafCronSelectorField` with the reference contract:
visual cron presets and raw fields, semicolon-joined accumulation, half-hour steps, copy to clipboard, locale-aware
descriptions loaded lazily through `cronstrue/i18n`, a read-only branch, the crud selector field with toggle/clear
and required-field rules, two type-only theme maps copied byte for byte from for-angular, explicit field-kind
registration, and the old names removed.

## Shape

This reuses the R02 services and hooks (`useRgxBase`, `useTranslate`, `RgxServicesProvider`), the R03 form hook
(`useRgxField`, `RgxFormControl`), `ReactEngineKeys.DARK_PALETTE_CLASS`, `mergeTheme` and `ThemeOverride`,
`IRgxNode.emit`, `RgxRenderingEngine.registerComponent`, the R06/R10/R11 components (`DecafButton`, `DecafIcon`,
`DecafSelect`, `DecafMultiSelect`, `DecafFieldError`), `copyToClipboard`, the R02 i18n catalogs and the already
installed optional peer `cronstrue`; it duplicates none of them. The rules that change an outcome (cron field
normalization, half-hour expansion/collapse, preset application, accumulation, lazy `cronstrue` loading and locale
resolution, selector toggle/seed rules) run in `half-hour-step.ts`, `cronstrue-loader.ts`, `DecafCronBuilder.tsx` and
`DecafCronSelectorField.tsx`, all reachable by Jest.

1. input: `<DecafCronBuilder ... />` / `<DecafCronSelectorField ... />` or the tags `ngx-decaf-cron-builder` /
   `ngx-decaf-cron-selector-field` through `DecafRenderer` (exists) and `RgxNodeView` (exists) -> `DecafCronBuilder.tsx`
   (door 2) and `DecafCronSelectorField.tsx` (door 3) receive the props, `node` handle and theme override
2. `DecafCronSelectorField.tsx` (door 3) resolves its control with `useRgxField` (exists), computes
   `effectiveAllowEmpty`, `cronValue`, `toggleLabel` and the open state, and renders the host, header, toggle/clear
   action and, while open, `DecafCronBuilder.tsx` keyed by the remount key, plus `DecafFieldError` (exists)
3. `DecafCronSelectorField.tsx` (door 3) forwards `onChange` to the builder and writes through
   `useRgxField.setValue` (exists) and `onValueChange`; READ/DELETE/`readonly` makes the write a no-op
4. `DecafCronBuilder.tsx` (door 2) normalizes edits and presets into the five raw fields, expands half-hour steps
   through `half-hour-step.ts` (door 2), joins accumulated expressions and publishes `value` (via
   `formControl.setValue` when bound), `onValueChange`, `onChange` and `node.emit("changeEvent", value)` through
   `IRgxNode` (exists)
5. `DecafCronBuilder.tsx` (door 2), when `describeCron` is true or a chip description needs the module, calls
   `cronstrue-loader.ts` (door 5) which dynamically imports `cronstrue/i18n`, resolves the locale, describes each
   `;`-separated expression and falls back to the raw expression on failure; the loaded module re-renders chips
6. out: both components render from `theme.ts` (door 4) slots through `mergeTheme` (exists), the selector joins the
   operation and caller classes, the builder carries `dcf-palette-dark` through `useRgxBase` (exists);
   `register-cron.ts` (door 6) registers both tags as `kind: "field"` through `RgxRenderingEngine` (exists);
   `public-api.ts` (door 1) exposes the barrel; the shipped `styles.css` carries the entry utilities (door 7)

```mermaid
flowchart LR
    U["Consumer / DecafRenderer"] --> S["DecafCronSelectorField.tsx (door 3)"]
    U --> B["DecafCronBuilder.tsx (door 2)"]
    F["useRgxField (exists)"] --> S
    S -->|"onChange"| B
    S --> E["DecafFieldError (exists)"]
    B --> H["half-hour-step.ts (door 2)"]
    B --> L["cronstrue-loader.ts (door 5)"]
    L -->|"dynamic import"| C["cronstrue/i18n"]
    B --> T["theme.ts (door 4)"]
    S --> T2["theme.ts (door 4)"]
    T --> M["mergeTheme (exists)"]
    T2 --> M
    B --> K["DecafButton / DecafIcon / DecafSelect / DecafMultiSelect (exists)"]
    S --> K
    R["register-cron.ts (door 6)"] -->|"kind field"| G["RgxRenderingEngine (exists)"]
    P["public-api.ts (door 1)"]
```

```mermaid
sequenceDiagram
    participant U as Consumer / host
    participant S as DecafCronSelectorField.tsx (door 3)
    participant B as DecafCronBuilder.tsx (door 2)
    participant L as cronstrue-loader.ts (door 5)
    participant CS as cronstrue/i18n
    participant N as IRgxNode (exists)
    U->>S: 1. props, theme override, formControl or value
    S->>B: 2. render while open with cronValue and onChange
    U->>B: 3. edit a field / pick a preset / accumulate
    B->>B: 4. normalize, join and compute currentCron
    B-->>S: 4. onChange(value)
    S->>S: 4. useRgxField.setValue and onValueChange
    B-->>N: 4. node.emit("changeEvent", value)
    B->>L: 5. describeCronExpressions(cron, locale)
    L->>CS: 5. first use: dynamic import("cronstrue/i18n")
    alt module loaded
        CS-->>L: module
        L-->>B: localized description or raw fallback
    else import rejected
        L-->>B: raw expression fallback, later call retries
    end
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "cron builder and cron field" meant the Ionic single-file `CronBuilder`/`CronSelectorField` plus the deleted `CronSelector`; it now means `DecafCronBuilder` and `DecafCronSelectorField` on the reference contract (presets, raw fields, accumulation, lazy description, crud selector field) - readers today: `demo/pages/CronPage.tsx`, `demo/main.tsx`, `tests/unit/cron-*.spec.tsx`, `tests/integration/cron-packaging.spec.ts`, `src/cron/README.md` |
| styling source | the three `src/cron/*.css` files are deleted; the class strings move to two type-only `theme.ts` maps copied from for-angular, and `src/tailwind.lib.css` gains `@source "./cron/**/*.{ts,tsx}";` so the regenerated `src/assets/core.css` ships the entry utilities - readers: `scripts/build-lib-css.mjs`, `src/cron/README.md` |
| dependency manifest | unchanged: `cronstrue` `^3.43.0` is already an optional peer (`peerDependenciesMeta.cronstrue.optional: true`) and a devDependency; the `./cron` and `./cron/styles.css` exports stay; `scripts/bundle-styles.mjs` keeps its `src/cron` bundle entry, which emits a header-only stylesheet - readers: `package.json`, `scripts/bundle-styles.mjs`, `tests/unit/styling/styles-bundle.spec.ts` |
| stored data | nothing to migrate - the components edit a caller-owned string and persist nothing |

Data: none - the components hold no entity, schema, storage key or repository record; the cron expression stays a
caller-owned string in the bound `RgxFormControl` or props.

## Surface

None - the entry is a React module with exported components, types and a registration function; no route, command,
network contract or navigation feature is added.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Public entry surface | `src/cron/public-api.ts` runtime exports exactly nine names: `CRON_FIELD_KEYS`, `DEFAULT_CRON`, `DEFAULT_FIELD_VALUES`, `parseIntervalValue`, `DecafCronBuilder`, `cronBuilderTheme`, `DecafCronSelectorField`, `cronSelectorFieldTheme`, `registerCronComponents`; type exports `CronFieldKey`, `ICronBuilderTheme`, `DecafCronBuilderProps`, `ICronSelectorFieldTheme`, `DecafCronSelectorFieldProps`; `src/cron/index.ts` only re-exports `./public-api.js`; the old names (`CronSelector`, `CronSelectorComponent`, `RgxCronSelector`, `CronBuilder`, `CronBuilderComponent`, `RgxCronBuilder`, `CronSelectorField`, `CronSelectorFieldComponent`, `RgxCronSelectorField`) and the schedule helpers (`DEFAULT_SCHEDULE`, `HOUR_INTERVALS`, `WEEKDAY_OPTIONS`, `buildCronFromFields`, `createTimedCron`, `describeCronValue`, `extractTime`, `fieldsFromCron`, `isModeHidden`, `resolveCronLocale`, `scheduleToCron`, `splitTime`, `visibleModes`) are deleted | Keeping compatibility aliases or the deleted `CronSelector`/schedule helpers - AD-001, AD-015 and W6 forbid them in version 0.0.1 and no consumer outside the demo and the specs uses them |
| 2. Builder component API and output contract | `DecafCronBuilderProps` keeps every for-angular input name, default and union: `value` (`"0 9 * * *"`), `cron` (`"0 9 * * *"`), `label` (`""`), `isReadOnlyOperation` (`false`), `fields` (`CRON_FIELD_KEYS`), `describeCron` (`true`), `disabled` (`false`), `hideDaily` (`false`), `hideInterval` (`false`), `hideWeekly` (`false`), `multiple` (`false`), `hideFields` (`false`), `compact` (`false`), `displayedSchedule` (`""`), `className` (`""`), `uid` (stable `useId`-based `dcf-cron-builder-<id>` instead of random per C9), `locale` (`""`), `refreshing` (`false`), `enableDarkMode` (`true`), `formControl` (structural `{ setValue(value: unknown, options?: { emitEvent?: boolean }): void }`), `handlers` (`{}`), `events` (`{}`), plus `theme`, `node`, `onChange` (`changeEvent` output), `onValueChange`, `onDisplayedScheduleChange`, `onLocaleChange`, `onRefreshingChange` and `onListen`; changes publish `onValueChange`, `formControl.setValue(cron, { emitEvent: true })`, `onChange(cron)` and `node.emit("changeEvent", cron)`; no imperative ref handle | A smaller React-only prop set, the old `CronBuilderHandle` imperative ref, or Angular model signals - POLICY C6/C9, AD-009 and E8 require reference inputs, React 19 function components and callbacks, and the reference exposes no imperative consumer API |
| 3. Selector field API and form binding | `DecafCronSelectorFieldProps` extends `IFormFieldBaseProps` with `theme`, `refreshing`, `handlers`, `events`, `allowEmpty` (`false`), `collapsable` (`true`), `hideDaily` (`false`), `hideInterval` (`false`), `hideWeekly` (`false`), `hideFields` (`false`), `compact` (`false`), `describeCron` (`false`) and `multiple` (`true`, overriding the base default); it resolves the control through `useRgxField`, writes through `field.setValue` plus `onValueChange`, seeds `defaultCron` only for required CREATE fields with no value, keeps the required value or clears the optional value on close, clears and remounts the builder via a React `key` on `clearValue`, suppresses writes on READ/DELETE/`readonly`, and renders `DecafFieldError` outside read-only operations | Extending `DcfCrudFieldComponent` as an Angular class (React has no class inheritance for function components, C9), adding a cron case to R13's uncommitted `DecafCrudField`, or keeping the old `formProvider` adapter - the current form contract is `RgxFormControl` + `useRgxField` (E9/E10) |
| 4. Theme contract and styling source | two type-only `theme.ts` files export `ICronBuilderTheme`/`cronBuilderTheme` (28 slots: `root`, `rootDisabled`, `readonlyGroup`, `readonlyLabel`, `readonlyCode`, `readonlyDescription`, `presetsTitle`, `presetsGrid`, `presetCard`, `presetCardCompact`, `everyToggle`, `everyToggleActive`, `presetInput`, `stepper`, `stepperButton`, `presetHint`, `fieldsGrid`, `fieldLabel`, `fieldInput`, `resultBlock`, `expressionRow`, `expressionCode`, `description`, `accumulatedList`, `accumulatedRow`, `accumulatedIconWrap`, `accumulatedReadable`, `accumulatedControls`) and `ICronSelectorFieldTheme`/`cronSelectorFieldTheme` (6 slots: `field`, `header`, `label`, `labelFixed`, `body`, `requiredMark`), class strings byte-equal to for-angular `80bb2db4`; both components take `theme?: ThemeOverride<...>` and render `mergeTheme`; the three old `.css` files are deleted; `src/tailwind.lib.css` adds `@source "./cron/**/*.{ts,tsx}";` and `src/assets/core.css` is regenerated in the final shared commit | Keeping the CSS files and Ionic class hooks, or a dedicated `./cron/styles.css` component sheet - C2/C4 require Tailwind-only theme maps and the shipped root `styles.css` is the zero-setup stylesheet |
| 5. Lazy optional vendor boundary | `src/cron/components/cron-builder/cronstrue-loader.ts` is the only module with `import("cronstrue/i18n")`; no static import of `cronstrue` exists anywhere under `src/cron/**`; the module shares one in-flight promise, clears it on rejection so a later description retries, exposes `describeCronExpressions(cron, locale)`, `describeCronSync(module, cron, locale)` and `resolveCronLocale(language)` (`pt*` -> `pt_BR`, `en*` -> `en`, other `-` -> `_`); a failed load logs the message and falls back to the raw expression; the builder drops stale results and results after unmount | Keeping the static `cronstrue/i18n.js` import in `cron-utils.ts` - the reference README and POLICY P2 require on-demand loading of the optional peer and the lazy cases cannot hold |
| 6. Registration boundary | `src/cron/register-cron.ts` exports an idempotent `registerCronComponents()` calling `RgxRenderingEngine.registerComponent("ngx-decaf-cron-builder", DecafCronBuilder, { kind: "field" })` and `RgxRenderingEngine.registerComponent("ngx-decaf-cron-selector-field", DecafCronSelectorField, { kind: "field" })`; importing the entry performs no registration; the legacy `RgxComponentRegistry.register` calls and the `app-cron-selector-field` tag are removed | Import-time self-registration, registering as `display`, or keeping `RgxComponentRegistry.register` and `app-cron-selector-field` - E2 forbids import side effects, E3 makes both components fields because each declares a `formControl` input, and the extra tag is not in for-angular |
| 7. Shipped styling source | `src/tailwind.lib.css` gains `@source "./cron/**/*.{ts,tsx}";` and the committed `src/assets/core.css` carries the cron entry utilities in the final shared commit | Leaving the shipped `styles.css` without the entry utilities (the zero-setup stylesheet would drop the sizing, grid and disabled classes) or adding a new per-entry build step (shared build infrastructure) |

- Nothing else in this change is hard to reverse.

## Criteria

### S1: Entry surface, themes, registration and component folders (P1)

The entry ships the new components, themes and registration, with the reference folder pattern.

**Acceptance Criteria**

1. The `src/cron/` entry SHALL export exactly the nine runtime names `CRON_FIELD_KEYS`, `DEFAULT_CRON`, `DEFAULT_FIELD_VALUES`, `parseIntervalValue`, `DecafCronBuilder`, `cronBuilderTheme`, `DecafCronSelectorField`, `cronSelectorFieldTheme` and `registerCronComponents`, and SHALL export the types `CronFieldKey`, `ICronBuilderTheme`, `DecafCronBuilderProps`, `ICronSelectorFieldTheme` and `DecafCronSelectorFieldProps`, and SHALL NOT export `CronSelector`, `CronBuilder`, `CronSelectorField` or any `*Component`/`Rgx*` alias or schedule helper (door 1, AD-001, AD-015, W6).
2. WHEN `registerCronComponents()` runs THEN `ngx-decaf-cron-builder` SHALL resolve to `DecafCronBuilder` with `kind: "field"` and `ngx-decaf-cron-selector-field` SHALL resolve to `DecafCronSelectorField` with `kind: "field"`, and importing the entry SHALL NOT register any component as an import side effect (E2, E3, door 6).
3. Each component folder SHALL contain `Decaf<Name>.tsx`, `theme.ts`, `README.md` and `Decaf<Name>.stories.tsx`, the components SHALL be function components with no `forwardRef`, and each `theme.ts` SHALL carry only `import type` statements and render under `StrictMode` and on the server without `window` (C1, C3, C9).
4. `cronBuilderTheme` SHALL expose the 28 slots listed in door 4 and `cronSelectorFieldTheme` SHALL expose its 6 slots, with class strings byte-equal to the for-angular reference at `80bb2db4` (C2, door 4).
5. WHEN a consumer passes `theme` THEN each component SHALL render classes from `mergeTheme(<name>Theme, theme)` so every active slot override reaches the DOM, and `theme={undefined}` SHALL restore the defaults (C2).
6. The story files SHALL provide `Default`, `MultipleExpressions`, `LimitedPresets`, `Disabled`, `ReadOnly`, `ThemeOverride` and `DarkMode` for the builder and `Default`, `WithValue`, `DescribeCronEnabled`, `Optional`, `ReadOnly`, `LimitedOptions`, `States`, `AlwaysOpen`, `ThemeOverride` and `DarkMode` for the selector field, and the entry and component READMEs SHALL document the consumer API, the lazy description, the gotchas and the component testing commands (AD-008, C1, reference READMEs).

### S2: Builder behavior and lazy description (P1)

The builder reproduces the reference presets, raw fields, accumulation, copy and description contract.

**Acceptance Criteria**

7. The builder root SHALL carry `role="group"`, `cronBuilderTheme.root`, the caller `className`, `cronBuilderTheme.rootDisabled` only while disabled and not read-only, `dcf-palette-dark` while the media service reports dark mode and `enableDarkMode` is true, and the compact class while `compact` is true (C2, C4, C8).
8. WHEN the builder mounts with `value` `"0 9 * * *"` THEN the five raw fields SHALL show `0`, `9`, `*`, `*`, `*`, and WHEN a raw field is edited to a blank value THEN it SHALL normalize back to `*` and the generated expression SHALL update (reference contract).
9. WHEN the user activates a preset THEN the builder SHALL write `*/N * * * *` for every-minutes (with `0` accepted and `NaN` falling back to `0`), `0 */N * * *` for a stepped hour (half hours rounded to 0.5 and capped at 23.5; the step toggle SHALL ignore values below `1`), `0 H * * *` for daily-at, comma-joined weekdays for the weekday selection (`all` normalizes to `*`) and `0 0 1 * *` for monthly (reference contract).
10. WHEN the user uses the minute or hour chevron controls THEN the value SHALL step between `*` (one below `0`) and `59` for minutes or `23` for hours without losing a half-hour decimal, and the step inputs SHALL carry `maxlength` `4` for hour and `2` for the other fields (reference contract).
11. WHILE `compact` is true the builder SHALL render only the `at hour`, `every N hours` and `every N days` cards without the presets title or the inner frame, SHALL keep a day step when `clearAt` runs, and SHALL publish `''` for a schedule without a time (reference contract).
12. WHEN `hideDaily`, `hideInterval` or `hideWeekly` is true THEN the matching presets SHALL be hidden independently while monthly stays visible, and WHEN `hideFields` is true THEN no raw field inputs SHALL render (reference contract).
13. WHILE `disabled` is true the builder SHALL suppress every value change; WHEN `formControl` is bound THEN every change SHALL call `formControl.setValue(cron, { emitEvent: true })`; and every change SHALL call `onValueChange`, `onChange` and `node.emit("changeEvent", cron)` with the generated expression (doors 2, E8).
14. WHILE `describeCron` is true the builder SHALL render the `cronstrue` description in the active translation language, SHALL update it when the active language changes, and SHALL fall back to the raw expression when the description request fails; `cronstrue` SHALL NOT be imported while `describeCron` is false and no accumulated chip needs it (C7, door 5).
15. WHEN `multiple` is true THEN adding another expression SHALL append to the semicolon list, reset the grid to the default cron, collapse a duplicate, ignore an empty expression and keep the current-cron display separate from the accumulated value; removing an accumulated expression SHALL publish the remaining list; a `;`-separated `value` SHALL parse into accumulated expressions plus the last segment on mount; each chip SHALL show its localized description after the lazy module resolves and its raw expression before (reference contract, door 5).
16. WHEN `value` is `""` THEN the builder SHALL start with empty fields, render `-` and disable copy, and the first edit SHALL complete the untouched fields with the default cron; a half-hour step SHALL expand to two `;`-joined expressions and load back as one `2.5` hour field; the read-only branch SHALL render the label, the value (or `-`) and, with `describeCron` and a value, the description of every expression (reference contract, door 2).
17. The builder SHALL copy the current expression through `copyToClipboard`, flash the copied label for 1500 ms, log the error message on a copy failure, and SHALL label the step inputs, stepper buttons and daily-at clear button with translated accessible names (C8, reference contract).

### S3: Selector field and its form binding (P1)

The selector field reproduces the reference crud form-field adapter through `useRgxField`.

**Acceptance Criteria**

18. The selector root SHALL carry `cronSelectorFieldTheme.field`, the active `operation`, the caller `className` and the resolved theme slots, the header SHALL render the translated label, the required mark when `required` is true and `cronSelectorFieldTheme.labelFixed` only when `collapsable` is false (C2, C8, door 3).
19. WHEN the field is required and not `allowEmpty` THEN the builder SHALL render with no toggle; WHEN the field is required with `allowEmpty` and empty THEN it SHALL show the eye toggle and no builder; WHEN `allowEmpty` is false on a non-required field THEN `effectiveAllowEmpty` SHALL still be true and a saved value SHALL open the builder; `showSelector` SHALL be `!effectiveAllowEmpty || hasCronValue` (reference contract).
20. WHEN the field mounts for a required CREATE field with no value THEN it SHALL seed `defaultCron` (`"0 9 * * *"`); it SHALL NOT seed the default on UPDATE or READ/DELETE, and a read-only field SHALL render the builder read-only with no header, toggle, clear button or error element (reference contract, door 3).
21. WHEN the user toggles the eye button THEN the toggle label SHALL resolve to `component.cron_selector.enable_schedule`, `remove_schedule` or `close_schedule` by state, closing a required field SHALL keep its cron value, closing an optional field SHALL clear the value to `''`, and the clear button SHALL render only for a non-required field with a value, clear the value and recreate the builder (reference contract).
22. WHEN the builder emits a change THEN a writable field SHALL write the value through `useRgxField.setValue` (control value and validity) and call `onValueChange`, and a read-only operation (`READ`, `DELETE` or `readonly`) SHALL ignore the change; an empty written value on a required control SHALL leave the control invalid and render the translated error through `DecafFieldError`, blocking a `DecafCrudForm` submit (C8, door 3).
23. The selector SHALL forward `label`, `value` (`cronValue`), `formControl`, `isReadOnlyOperation`, `disabled` (`isReadOnlyOperation`), `describeCron`, `hideDaily`, `hideInterval`, `hideWeekly`, `hideFields`, `compact` and `multiple` (default `true`, overridable) to the child builder, and the `DecafSelect`, `DecafMultiSelect`, `DecafButton` and `DecafIcon` controls SHALL render inside the builder (reference contract, C5).

### S4: Callers, shared files, tests and gates (P1)

The callers move to the new symbols, the specs follow C1, and every row gate passes.

**Acceptance Criteria**

24. WHEN the row ships THEN `demo/pages/CronPage.tsx` SHALL import and render `DecafCronBuilder` and `DecafCronSelectorField`, `demo/main.tsx` SHALL NOT import the three deleted `src/cron/*.css` files, and `tests/integration/cron-demo.spec.tsx` SHALL stay green against the migrated page (W2).
25. The four legacy specs `tests/unit/cron-builder.spec.tsx`, `tests/unit/cron-selector-field.spec.tsx`, `tests/unit/cron-utils.spec.ts` and `tests/unit/cron-selector.spec.tsx` SHALL be removed and replaced by `tests/unit/components/cron-builder.spec.tsx` (35 cases), `tests/unit/components/cron-builder-lazy.spec.ts` (4 cases), `tests/unit/components/cron-selector-field.spec.tsx` (23 cases) and `tests/unit/components/cron-theme-parity.spec.ts` (1 case), covering every for-angular spec case adapted to React, with cases that cannot apply to React listed in `REPORT.md` with their reason (C1, C11).
26. `tests/integration/cron-packaging.spec.ts` SHALL assert the dual ESM+CJS `./cron` export, the nine runtime exports on both probes, and that importing `@decaf-ts/for-react/cron` in a fresh process evaluates no `cronstrue` module (P2, door 5).
27. WHEN the row's final shared commit lands THEN `src/tailwind.lib.css` SHALL include `@source "./cron/**/*.{ts,tsx}";` and `src/assets/core.css` SHALL be regenerated from it (door 7).
28. The components SHALL NOT use Ionic (`IonButton`, `IonCheckbox`, `IonLabel`, `IonSelect`, `IonSelectOption`, `IonItem`, `IonList`, `IonDatetime`) or `dangerouslySetInnerHTML`, and every visible string SHALL resolve through `useTranslate` with the shipped `component.cron_builder.*`, `component.cron_selector.*` and `date.weekdays.*` keys unchanged (I4, C7, S1, S2).
29. `package.json`, `package-lock.json`, `scripts/bundle-styles.mjs`, `src/lib/**`, `src/diagrams/**` and the other rows' files SHALL stay preserved, and `package.json` SHALL keep `cronstrue` as an optional peer in `peerDependencies`/`peerDependenciesMeta` and `devDependencies`, with no package added, upgraded or removed (task rules, P2, P3, W8).
30. WHEN the row is delivered THEN `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`, `npm run build:prod && npm run test:lib`, `npm run test:circular`, `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` and `npm run build-storybook` SHALL each exit 0, the Storybook visual check SHALL be recorded in `REPORT.md`, and the five POLICY S2 specs SHALL stay green (POLICY gates, S2).

## Out of scope

| Excluded | Why |
| --- | --- |
| `CronSelector` and its schedule helpers (`CronSelector.tsx`, `CronSelector.css`, `DEFAULT_SCHEDULE`, `HOUR_INTERVALS`, `WEEKDAY_OPTIONS`, `buildCronFromFields`, `createTimedCron`, `describeCronValue`, `extractTime`, `fieldsFromCron`, `isModeHidden`, `resolveCronLocale`, `scheduleToCron`, `splitTime`, `visibleModes`) | AD-001: for-angular has only the cron builder and the cron selector field; R25 deletes the component and the helpers that served only it |
| Compatibility aliases `CronBuilder`, `CronBuilderComponent`, `RgxCronBuilder`, `CronSelectorField`, `CronSelectorFieldComponent`, `RgxCronSelectorField` and any `CronSelector` alias | W6 forbids aliases for removed or renamed components in version 0.0.1 |
| Builders (R18 dashboard/model builder) and the graph editor (`src/diagrams`, R28/AD-010) | Excluded by the owner's task page and AD-010; not touched by R25 |
| Page features: demo rebuild, route shell, page components | Deferred by the owner's task page; only the minimal W2 import/call migration of `demo/pages/CronPage.tsx` and `demo/main.tsx` lands here (R33 owns the demo rebuild) |
| An Angular-exclusive library exclusion | Not needed: the only underlying library is `cronstrue`, a framework-neutral JavaScript package (`cronstrue/i18n`) already declared as an optional peer; neither reference component uses Ionic or an Angular-only runtime, so both components are in scope |
| Adding, upgrading or removing any dependency | `cronstrue` `^3.43.0` is already an optional peer and devDependency; no manifest change is required |
| Entry CSS files or a dedicated `./cron/styles.css` content | The reference SCSS files contain only `:host`; styling is the Tailwind `theme.ts` maps plus the root `styles.css` scan (door 7) |
| Removing the `./cron/styles.css` export or the `scripts/bundle-styles.mjs` cron entry | W3 shared files outside the component scope; the empty bundle stays harmless |
| Editing `src/lib/**`, `src/lib/components/register-defaults.ts` or other entries | R16/lib-close ownership; each entry exports its own registration function |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md` or `roadmap.md` | The task page allows only this row's spec folder; the reference delta has no inventory impact (`evidence/reference-delta.md`) and both files are flagged in `REPORT.md` |
| A public imperative ref handle on either component | The reference exposes no imperative consumer API; the `changeEvent` output and two-way `value` model are the contract |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Parallel with R16 | Plan and build R25 without waiting for R16 | No logical dependency on R16: every composed library piece, i18n key, optional peer and export-map entry exists at the base commit; owner explicitly authorizes waiting-free parallel component rows (`evidence/PROPOSALS.md`) | n - flagged for review |
| Builder and selector public API | Reference inputs/defaults plus React callback props (`onChange`, `onValueChange`, `onDisplayedScheduleChange`, `onLocaleChange`, `onRefreshingChange`, `onListen`), `theme`, `node`; no `ref` handle | POLICY C6/C9, E8; reference has no imperative consumer handle | n - flagged for review |
| Selector form binding | Compose `useRgxField` on `IFormFieldBaseProps` instead of extending `DecafCrudField` | React function components (C9); `DecafCrudField` is uncommitted R13 ownership; `DecafFileUpload` composite-field pattern | n - flagged for review |
| Registration kind | `kind: "field"` for both tags through `registerCronComponents()` | Both reference components declare `formControl`, so the reference `isDisplayOnly` rule marks them fields (POLICY E3) | y - reference engine rule |
| Lazy description boundary | Internal `cronstrue-loader.ts` owns the only dynamic `import("cronstrue/i18n")` | React has no component instance to spy on for import rejection/retry and stale-result cases; single vendor boundary | n - flagged for review |
| Shipped Tailwind utilities | Add `@source "./cron/**/*.{ts,tsx}";` to `src/tailwind.lib.css` and regenerate `src/assets/core.css` in the final shared commit | The shipped `styles.css` otherwise lacks the entry's sizing, grid and disabled utilities; R05 scope flagged | n - flagged for review |
| Demo migration | Minimal import/call migration of `demo/pages/CronPage.tsx` and removal of the three deleted CSS imports from `demo/main.tsx` | W2 requires updating callers of removed symbols; W5 keeps the branch green; R33 owns the rebuild | n - flagged for review |
| Styles export and bundler | Keep the `./cron/styles.css` export and `scripts/bundle-styles.mjs` cron entry (header-only bundle) | W3 shared files outside component scope; packaging contract stays intact | n - flagged for review |
| Reference commit | Reference is `80bb2db4` (`DECAF-26_newForAngular` HEAD); no `src/cron/` path changed from the roadmap pin `b618a724` | Planner compared the R25 paths (`evidence/reference-delta.md`); the inventory is not edited because the task page allows only this folder | n - flagged for review |
| `uid` default | Stable `useId`-based `dcf-cron-builder-<id>` instead of the reference `generateRandomValue` | C9 forbids `Math.random`; the spec checks the `dcf-cron-builder-` prefix and stable ids across renders | y - C9 |
| Entry imports of the library | `src/cron/**` imports `src/lib/**` through relative paths (`../../lib/...`) | Build compiles entries from source and existing entries use relative imports; POLICY P1 permits relative paths where the build requires it | y - build requirement |
| i18n catalogs | No catalog edit; shipped `component.cron_builder.*` and `component.cron_selector.*` keys are used as-is | Verified byte-equal to the for-angular catalogs in `evidence/baseline-gates.md` (R02 copied them whole) | y - verified |
| `cronstrue` framework neutrality | Both components in scope; no Angular-exclusive library exclusion | `cronstrue` is framework-neutral JavaScript already installed as an optional peer; neither reference component uses Ionic | y - verified |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, the POLICY
rules, the task authorization and the assumptions above.

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| Angular `input`/`model`/`output` signals with two-way bindings | Controlled React props plus `onValueChange`, `onChange`, `onDisplayedScheduleChange`, `onLocaleChange`, `onRefreshingChange`, `onListen` and `node.emit("changeEvent", value)` | y - AD-009, AD-015, POLICY E6-E8 |
| `DcfCronBuilderComponent` and `DcfCronSelectorFieldComponent` registered by `@Dynamic()` | `DecafCronBuilder` and `DecafCronSelectorField` function components registered only by `registerCronComponents()` under the same tags | y - AD-015, POLICY E2, E3, C9 |
| `DcfCronSelectorFieldComponent extends DcfCrudFieldComponent` inheriting the form-field directive | `DecafCronSelectorField` takes `IFormFieldBaseProps` and resolves its control with `useRgxField` | y - POLICY E9, E10, C9 |
| `theme` is a plain property on the builder and an input on the selector merged with `crudFieldTheme` | Both components take `theme?: ThemeOverride<...>` and render `mergeTheme` over their type-only theme map | y - POLICY C2 |
| `ngx-decaf-select`, `ngx-decaf-multi-select`, `ngx-decaf-button`, `ngx-decaf-icon`, `ngx-decaf-field-error` Angular components | `DecafSelect`, `DecafMultiSelect`, `DecafButton`, `DecafIcon`, `DecafFieldError` React components | y - C5 |
| `NgxMediaService.toggleClass` effect on the host element | `useRgxBase({ enableDarkMode })` + `dcf-palette-dark` class rendered on the root | y - POLICY C4, E7 |
| `NgxTranslate` `TranslatePipe` and `onLangChange` | `useTranslate` and re-render on language changes through the services context | y - POLICY C7, E13 |
| `cronstrue/i18n` dynamic import inside the component instance, `PendingTasks`, `DestroyRef`, `signal` module cache | `cronstrue-loader.ts` shared promise, loaded-module state, request-id and unmounted refs | y - POLICY E5, E7, C9 |
| Angular `@for (key of [builderKey()])` rebuild loop and `FormControl` | React `key` remount on clear and a structural control-like or `RgxFormControl` bound through `useRgxField` | y - POLICY E6, C9 |
| `baseClassName` and the `IDecafComponent` signal surface | React common props (`className`, `uid`, `locale`, `refreshing`, `enableDarkMode`, `handlers`, `events`) without `baseClassName` (no React form-field base class) | y - POLICY E9, C6 |
| `ngx-decaf-cron-builder` / `ngx-decaf-cron-selector-field` styled by `:host { display: block; }` SCSS | No entry CSS file; the root slots come from the Tailwind `theme.ts` and the shipped `styles.css` | y - door 4, door 7 |
| Angular stories with `darkStory`/`enterDarkMode` decorators | React CSF3 stories with the repository dark-mode story convention and a `ThemeOverride` story | y - AD-008, C1 |

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, I4, S1-S2, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-001, AD-002, AD-008, AD-009, AD-010, AD-013, AD-014, AD-015 and the owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R25 (`cron`), `scopes.json` R25 target `src/cron/`
- [inventory.md](../for-react-new-pattern-program/inventory.md) - `cron` component table, `half-hour-step.ts` create entry, `CronSelector.tsx`/`cron-utils.ts` R25 rows
- for-angular `80bb2db4` (read-only): `src/cron/{public-api.ts,README.md,ng-package.json}`, `src/cron/components/cron-builder/{cron-builder.component.ts,cron-builder.component.html,cron-builder.component.scss,cron-builder.component.spec.ts,cron-builder.lazy.spec.ts,cron-builder.stories.ts,cron-builder.stories.spec.ts,half-hour-step.ts,theme.ts,README.md}`, `src/cron/components/cron-selector-field/{cron-selector-field.component.ts,cron-selector-field.component.html,cron-selector-field.component.scss,cron-selector-field.component.spec.ts,cron-selector-field.stories.ts,cron-selector-field.stories.spec.ts,theme.ts,README.md}`, `src/lib/i18n/data/{en,pt}.json`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - repository component pattern
- `workdocs/ai/specs/features/for-react-new-pattern-program/{POLICY.md,roadmap.md,scopes.json,inventory.md,check-program.mjs}`
- `workdocs/ai/specs/features/cron/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/{plan.md,checks.md}` and `scripts/validate_plan.py`, `validate_checks.py` - spec schema and gates

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every other skill that suits
the row, collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafCronBuilder` and `DecafCronSelectorField`, their
  themes, READMEs, stories and specs.
- `spec-lean` - plan, checks, proofs and slice discipline of this row.
- `typescript` - typed props, the form-control structural type, the lazy module record and the theme unions.
- `context7-mcp` - current React 19 (`StrictMode`, SSR, `useId`, `useSyncExternalStore`), `cronstrue/i18n`
  (`toString` options and locales) and Tailwind 4 `@source` behavior before writing them.
- for-angular `decaf-angular-component` - secondary-entry layout, `theme.ts` contract, README and naming rules (reference).
- for-angular `decaf-angular-styling` - tokens, dark variant, `--dcf-control-height` sizing and no hard-coded values (reference).
- for-angular `decaf-angular-testing` - spec coverage against the reference cases (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the components and helpers.
- `frontend-design` - craft and critique pass; the reference theme and existing kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for accessible names, keyboard operation, roles and focus.
- `security-check` - review of the lazy vendor import and the absence of HTML/URL sinks.
- `playwright-cli` and `playwright-tests` - the Storybook visual check in light and dark.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 7
- Justification: two entry components rewritten to the for-angular contract with two type-only themes (28 and 6 slots),
  two new internal helpers (`cronstrue-loader.ts`, `half-hour-step.ts`), two READMEs, two story files, explicit
  field-kind registration and a nine-name entry surface removing the deleted `CronSelector` and all aliases; four
  new component/integration specs (35 + 4 + 22 + 1 + 3 cases) replacing four legacy specs and an updated packaging
  spec, two demo caller files, a Tailwind source line with regenerated `core.css`; 7 one-way doors and 30 criteria,
  no data migration, no dependency change and no Angular-exclusive library exclusion needed.

## Regression test

required: the existing `tests/unit/styling/styles-bundle.spec.ts` (cron bundle entry), `tests/unit/surface.spec.ts`,
`tests/unit/rendering.spec.tsx`, `tests/unit/components/theme-contract.spec.tsx`,
`tests/unit/components/theme-parity.spec.ts`, the five POLICY S2 specs (`security-f2-html-sinks`,
`security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`),
`tests/unit/engine/contract/**`, `tests/unit/hooks/**` and `tests/unit/services/**` guard the public surface, component
pattern, form hooks, services and security sinks; the new `tests/unit/components/cron-builder.spec.tsx` (35 cases),
`tests/unit/components/cron-builder-lazy.spec.ts` (4 cases),
`tests/unit/components/cron-selector-field.spec.tsx` (23 cases) and
`tests/unit/components/cron-theme-parity.spec.ts` (1 case) guard the entry surface, registration, theme parity, builder
presets/fields/accumulation/description, lazy `cronstrue` loading and the selector field binding rules; the adapted
`tests/integration/cron-packaging.spec.ts` guards the nine-name dual package and the absence of a `cronstrue` import
on entry evaluation; the new `tests/integration/cron-demo.spec.tsx` guards the migrated demo page; `npm run
build:prod && npm run test:lib`, `npm run build-storybook` and `npm run test:all` guard the emitted package, stories
and the whole suite. `checks.md` C26 is the added check whose proofs include those guard specs and gates.
