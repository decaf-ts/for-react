# Cron checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run builder: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/cron-builder.spec.tsx`
Run lazy: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/cron-builder-lazy.spec.ts`
Run field: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/cron-selector-field.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/cron-theme-parity.spec.ts`
Run demo: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/cron-demo.spec.tsx tests/integration/cron-packaging.spec.ts`
Run surface: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Run storybook: `npm run build-storybook`
Plan: `workdocs/ai/specs/features/cron/plan.md`

26 checks in 4 slices · 7 one-way doors · 0 open, of which 0 block

The new specs live at `tests/unit/components/cron-builder.spec.tsx` (35 cases),
`tests/unit/components/cron-builder-lazy.spec.ts` (4 cases), `tests/unit/components/cron-selector-field.spec.tsx`
(23 cases) and `tests/unit/components/cron-theme-parity.spec.ts` (1 case); the four legacy specs
(`tests/unit/cron-builder.spec.tsx`, `tests/unit/cron-selector-field.spec.tsx`, `tests/unit/cron-utils.spec.ts`,
`tests/unit/cron-selector.spec.tsx`) are removed. Test names in the proofs below are the names the specs must use;
the implementer keeps them as written. Fixed counts: builder 35, lazy 4, field 23, parity 1, demo 3, packaging 4.

## Checks

### S1 - entry surface, themes, registration and component folders

**C1** - The entry exports the nine runtime names and five types and removes every old alias and schedule helper (AC1, door 1)
Proof: run builder | ✓ exports the entry surface without the removed cron aliases
Proof: run demo | ✓ resolves ./cron through plain-node ESM and exposes the nine exports
Proof: run demo | ✓ loads ./cron through plain-node CJS and exposes the nine exports

**C2** - registerCronComponents registers both tags with kind field, idempotently and without import side effects (AC2, door 6)
Proof: run builder | ✓ registers ngx-decaf-cron-builder as field idempotently without import side effects
Proof: run field | ✓ registers ngx-decaf-cron-selector-field as field idempotently without import side effects

**C3** - Both component folders carry the pattern files, type-only themes, READMEs and the reference story sets (AC3, AC6)
Proof: run builder | ✓ ships the component folder with a type-only theme, README and stories
Proof: run field | ✓ ships the component folder with a type-only theme, README and stories
Proof: run builder | ✓ documents the entry and component contracts in the READMEs and stories

**C4** - Both theme maps deep-equal the reference at 80bb2db4, every slot renders and the theme override reaches the DOM (AC4, AC5, door 4)
Proof: run parity | ✓ matches cronBuilderTheme and cronSelectorFieldTheme to the for-angular reference
Proof: run builder | ✓ merges the theme override into every active slot
Proof: run builder | ✓ renders every builder theme slot across the default compact description active disabled read-only and accumulated states
Proof: run field | ✓ merges the theme override into every active slot
Proof: run field | ✓ renders the field wrapper header label required-mark and body theme slots

**C5** - DecafCronBuilder declares the reference props and defaults, is a function component safe under StrictMode and SSR, and exposes no removed alias (AC3, AC5, door 2)
Proof: run builder | ✓ exposes the for-angular props with their defaults and unions
Proof: run builder | ✓ renders under StrictMode and on the server without window and never uses forwardRef

**C6** - DecafCronSelectorField declares the reference and common props on IFormFieldBaseProps without the removed aliases (AC18, door 3)
Proof: run field | ✓ renders the field wrapper with the operation and caller classes from the common props
Proof: run field | ✓ exports DecafCronSelectorField without the removed selector field aliases
Proof: run field | ✓ renders under StrictMode and on the server without window and never uses forwardRef

### S2 - builder behavior and lazy description

**C7** - The builder root carries role group, the root and disabled slots, the caller class, the dark palette class and the compact class per state (AC7)
Proof: run builder | ✓ applies role group and button activation on the every toggle
Proof: run builder | ✓ toggles the dark palette class through the media service and honours enableDarkMode

**C8** - Initial values parse into the five raw fields, direct edits update the expression and blanks normalize to star (AC8)
Proof: run builder | ✓ parses the initial value into the five raw cron fields
Proof: run builder | ✓ reacts to direct edits on the raw fields and normalizes blanks back to star

**C9** - Presets write the reference expressions for every-minutes, stepped hours, daily-at, weekdays with the all marker, monthly and typed steps (AC9)
Proof: run builder | ✓ applies the every-minutes preset overwriting all fields including zero
Proof: run builder | ✓ applies the every-hour preset and refuses to enable the step on zero
Proof: run builder | ✓ defaults the every-minutes and daily-at preset inputs from the default cron
Proof: run builder | ✓ applies the weekdays preset treats the all marker as star and applies monthly
Proof: run builder | ✓ updates the cron while typing in a preset input and stores a half-hour step as two expressions

**C10** - Chevron controls clamp and keep half-hour decimals, and the step inputs keep the reference maxlength and accessible names (AC10)
Proof: run builder | ✓ limits the step fields through the native maxlength (4 for hour, 2 for the others)
Proof: run builder | ✓ steps the minute preset and half-hour steps with the chevrons without losing the decimal
Proof: run builder | ✓ labels the every-step inputs and the increment and decrement buttons

**C11** - The compact layout renders the intake cards without the presets title or inner frame and keeps a day step through clearAt (AC11)
Proof: run builder | ✓ applies the daily-at preset and the clear-at flow in compact mode

**C12** - hideDaily, hideInterval and hideWeekly hide their presets independently and hideFields hides the raw fields (AC12)
Proof: run builder | ✓ hides interval daily and weekly presets independently and hides the raw fields

**C13** - Disabled suppresses changes while bound formControl and callback props receive every generated expression (AC13, door 2)
Proof: run builder | ✓ does not change the value while disabled
Proof: run builder | ✓ propagates changes to a bound formControl and emits onChange on every change

**C14** - The description renders in the active language and updates on language change (AC14)
Proof: run builder | ✓ renders a human readable schedule in the active language when describeCron is enabled
Proof: run builder | ✓ updates the description when the active language changes

**C15** - cronstrue loads only on demand, retries after failure, updates chips and drops stale or post-unmount results (AC14, AC15, AC24, door 5)
Proof: run lazy | ✓ does not import cronstrue when descriptions are off and no chip needs one
Proof: run lazy | ✓ falls back to the raw expression after import failure and retries on the next description
Proof: run lazy | ✓ updates accumulated chips after their synchronous raw fallback
Proof: run lazy | ✓ drops stale refresh results and ignores a result after unmount
Proof: run builder | ✓ describes each accumulated cron after the lazy locale module loads
Proof: run demo | ✓ does not evaluate cronstrue when importing the cron entry

**C16** - Multiple accumulation joins semicolon values, resets the grid, suppresses duplicates, parses init values and removes entries (AC15)
Proof: run builder | ✓ accumulates crons joins semicolon values suppresses duplicates and resets the grid
Proof: run builder | ✓ keeps the current cron display separate from the accumulated form value and removes an accumulated cron
Proof: run builder | ✓ parses a semicolon separated value into accumulated crons on init
Proof: run builder | ✓ hides the add-another action when multiple is disabled and ignores an empty expression

**C17** - A blank value starts empty and completes on first edit, half-hour steps round-trip, and the read-only branch renders the value and description (AC16)
Proof: run builder | ✓ starts blank on an explicit empty value and completes untouched fields on the first edit
Proof: run builder | ✓ renders the read-only branch and describes a stored multi-expression value
Proof: run builder | ✓ updates the cron while typing in a preset input and stores a half-hour step as two expressions

**C18** - Copy flashes the copied label and logs failures, and the clear button, step inputs and stepper buttons carry accessible names (AC17)
Proof: run builder | ✓ copies the current expression flashes the copied label and logs a copy failure
Proof: run builder | ✓ labels the every-step inputs and the increment and decrement buttons
Proof: run builder | ✓ names the daily-at clear button and exposes no unnamed focusable controls inside aria-hidden content

### S3 - selector field and its form binding

**C19** - The selector toggle, required and allowEmpty rules open and hide the builder and compute showSelector per the reference contract (AC19)
Proof: run field | ✓ shows the eye button and hides the builder when no value is set
Proof: run field | ✓ forces the builder open and hides the toggle when required and not allowEmpty
Proof: run field | ✓ opens the builder and keeps a saved value on a non-required field
Proof: run field | ✓ keeps an optional collapsed field empty instead of falling back to default cron
Proof: run field | ✓ computes showSelector from allowEmpty and the current value
Proof: run field | ✓ exports DecafCronSelectorField without the removed selector field aliases

**C20** - Mount seeds the default cron only for required CREATE fields, renders read-only blank on READ/DELETE and never seeds on update (AC20)
Proof: run field | ✓ reveals the builder and seeds the default cron on toggle and keeps a required value when closed
Proof: run field | ✓ opens read-only fields blank and does not seed the default cron on update
Proof: run field | ✓ opens the builder blank on create when not required
Proof: run field | ✓ keeps an optional collapsed field empty instead of falling back to default cron

**C21** - Toggle labels resolve by state, closing keeps required and clears optional values, and clear recreates the builder (AC21)
Proof: run field | ✓ names the toggle after what it does
Proof: run field | ✓ clears the value when toggled off on a non-required field
Proof: run field | ✓ clears an optional value and recreates the builder when not collapsable

**C22** - Writes reach the bound form control, read-only ignores changes, and a required empty control shows the error and blocks submit (AC22, door 3)
Proof: run field | ✓ updates the bound form control through the builder and ignores changes when read-only
Proof: run field | ✓ keeps required validation visible when the closed field is empty and blocks submit
Proof: run field | ✓ sets a default cron when opened and lets the form submit

**C23** - The selector forwards every reference flag to the child builder and composes the React kit controls (AC23)
Proof: run field | ✓ forwards describeCron hide flags compact hideFields and multiple to the child builder

### S4 - callers, shared files, tests and gates

**C24** - The demo page and main entry migrate to the new symbols and the demo integration spec stays green (AC24)
Proof: run demo | ✓ renders the migrated cron demo page with the builder and selector field
Proof: run demo | ✓ updates the builder output when a preset is applied
Proof: run demo | ✓ updates the selector field value through the cron builder

**C25** - The legacy cron specs are removed and replaced by the new component, lazy, parity, packaging and demo specs (AC25, AC26)
Proof: run builder | ✓ ships the component folder with a type-only theme, README and stories
Proof: run parity | ✓ matches cronBuilderTheme and cronSelectorFieldTheme to the for-angular reference
Proof: run demo | ✓ declares ./cron as a dual ESM+CJS export
Proof: run demo | ✓ does not evaluate cronstrue when importing the cron entry
Proof: `test ! -e tests/unit/cron-builder.spec.tsx && test ! -e tests/unit/cron-selector-field.spec.tsx && test ! -e tests/unit/cron-utils.spec.ts && test ! -e tests/unit/cron-selector.spec.tsx`

**C26** - Tailwind scans the cron entry, the row gates exit 0, the POLICY S2 specs stay green and the concurrent work stays preserved (AC27, AC28, AC29, AC30, door 7)
Proof: `grep -q '@source "./cron/\*\*/\*.{ts,tsx}";' src/tailwind.lib.css`
Proof: run surface | PASS tests/unit/surface.spec.ts
Proof: run surface | PASS tests/unit/components/theme-contract.spec.tsx
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Test Suites:
Proof: run full | Tests:
Proof: run storybook | Storybook build completed successfully
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/cron/REPORT.md`
Proof: `grep -q "R13-R15 preserved" workdocs/ai/specs/features/cron/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (7) | 1 entry surface C1 · 2 builder API C5 · 3 selector API C6 · 4 theme contract C4 · 5 lazy vendor C15 · 6 registration C2 · 7 styling source C26 | - |
| components (2) | DecafCronBuilder C5 · DecafCronSelectorField C6 | - |
| exported runtime symbols (9) | CRON_FIELD_KEYS C1 · DEFAULT_CRON C1 · DEFAULT_FIELD_VALUES C1 · parseIntervalValue C1 · DecafCronBuilder C1 · cronBuilderTheme C1 · DecafCronSelectorField C1 · cronSelectorFieldTheme C1 · registerCronComponents C1 | - |
| exported types (5) | CronFieldKey C1 · ICronBuilderTheme C1 · DecafCronBuilderProps C1 · ICronSelectorFieldTheme C1 · DecafCronSelectorFieldProps C1 | - |
| removed component names (9) | CronSelector C1 · CronSelectorComponent C1 · RgxCronSelector C1 · CronBuilder C1 · CronBuilderComponent C1 · RgxCronBuilder C1 · CronSelectorField C1 · CronSelectorFieldComponent C1 · RgxCronSelectorField C1 | - |
| removed schedule helpers (13) | DEFAULT_SCHEDULE C1 · HOUR_INTERVALS C1 · WEEKDAY_OPTIONS C1 · buildCronFromFields C1 · createTimedCron C1 · describeCronValue C1 · extractTime C1 · fieldsFromCron C1 · isModeHidden C1 · resolveCronLocale C1 · scheduleToCron C1 · splitTime C1 · visibleModes C1 | - |
| builder props (30) | node C5 · theme C5 · className C5 · uid C5 · locale C5 · refreshing C5 · enableDarkMode C5 · formControl C5 · cron C5 · label C5 · isReadOnlyOperation C5 · fields C5 · value C5 · describeCron C5 · disabled C5 · hideDaily C5 · hideInterval C5 · hideWeekly C5 · multiple C5 · hideFields C5 · compact C5 · displayedSchedule C5 · handlers C5 · events C5 · onChange C5 · onValueChange C5 · onDisplayedScheduleChange C5 · onLocaleChange C5 · onRefreshingChange C5 · onListen C5 | - |
| selector props (30) | node C6 · formControl C6 · formGroup C6 · operation C6 · name C6 · path C6 · label C6 · required C6 · readonly C6 · disabled C6 · value C6 · className C6 · uid C6 · locale C6 · enableDarkMode C6 · onValueChange C6 · onListenEvent C6 · theme C6 · refreshing C6 · handlers C6 · events C6 · allowEmpty C6 · collapsable C6 · hideDaily C6 · hideInterval C6 · hideWeekly C6 · hideFields C6 · compact C6 · describeCron C6 · multiple C6 | - |
| builder theme slots (28) | root C4 · rootDisabled C4 · readonlyGroup C4 · readonlyLabel C4 · readonlyCode C4 · readonlyDescription C4 · presetsTitle C4 · presetsGrid C4 · presetCard C4 · presetCardCompact C4 · everyToggle C4 · everyToggleActive C4 · presetInput C4 · stepper C4 · stepperButton C4 · presetHint C4 · fieldsGrid C4 · fieldLabel C4 · fieldInput C4 · resultBlock C4 · expressionRow C4 · expressionCode C4 · description C4 · accumulatedList C4 · accumulatedRow C4 · accumulatedIconWrap C4 · accumulatedReadable C4 · accumulatedControls C4 | - |
| selector theme slots (6) | field C4 · header C4 · label C4 · labelFixed C4 · body C4 · requiredMark C4 | - |
| for-angular builder spec cases (52) | 1 C5 · 2 C10 · 3 C5 · 4 C5 · 5 C7 · 6 C7 · 7 C18 · 8 C18 · 9 C18 · 10 C2 · 11 C8 · 12 C8 · 13 C8 · 14 C9 · 15 C9 · 16 C9 · 17 C9 · 18 C9 · 19 C9 · 20 C10 · 21 C10 · 22 C9 · 23 C9 · 24 C9 · 25 C12 · 26 C13 · 27 C13 · 28 C13 · 29 C14 · 30 C14 · 31 C16 · 32 C16 · 33 C16 · 34 C16 · 35 C15 · 36 C16 · 37 C16 · 38 C9 · 39 C11 · 40 C17 · 41 C12 · 42 C4 · 43 C4 · 44 C4 · 45 C4 · 46 C4 · 47 C4 · 48 C4 · 49 C17 · 50 C16 · 51 C17 · 52 C17 | - |
| for-angular selector field spec cases (29) | 1 C6 · 2 C6 · 3 C2 · 4 C19 · 5 C19 · 6 C19 · 7 C20 · 8 C21 · 9 C21 · 10 C21 · 11 C23 · 12 C22 · 13 C22 · 14 C19 · 15 C19 · 16 C19 · 17 C22 · 18 C22 · 19 C22 · 20 C4 · 21 C4 · 22 C19 · 23 C20 · 24 C20 · 25 C20 · 26 C21 · 27 C4 · 28 C20 · 29 C20 | - |
| for-angular lazy spec cases (4) | 1 C15 · 2 C15 · 3 C15 · 4 C15 | - |
| row gates (7) | lint C26 · tsc C26 · test:all C26 · build:prod and test:lib C26 · circular C26 · check-program C26 · build:storybook C26 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C26 · security-f3-url-allowlist C26 · barcode-sink-gate C26 · fa1-empty-state-xss C26 · fa2-svg-sanitizer C26 | - |
| row callers and shared files (4) | demo/pages/CronPage.tsx C24 · demo/main.tsx C24 · tests/integration/cron-demo.spec.tsx C24 · src/tailwind.lib.css and src/assets/core.css C26 | - |
| acceptance criteria (30) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C4 · AC6 C3 · AC7 C7 · AC8 C8 · AC9 C9 · AC10 C10 · AC11 C11 · AC12 C12 · AC13 C13 · AC14 C15 · AC15 C16 · AC16 C17 · AC17 C18 · AC18 C6 · AC19 C19 · AC20 C20 · AC21 C21 · AC22 C22 · AC23 C23 · AC24 C24 · AC25 C25 · AC26 C25 · AC27 C26 · AC28 C26 · AC29 C26 · AC30 C26 | - |

## Swept

- validation: C8, C9, C10, C11, C15, C21
- failure modes: C15, C22
- idempotency: C2, C13, C15
- authorization: n/a - client-side cron editor with no authorisation boundary, remote call or stored data
- concurrency: C15, C22
- data lifecycle: C16, C17
- dependency failure: C15
- state transitions: C19, C20, C21, C22
- observability: C18 (copy failure logging)

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the uncommitted R13-R15/R19-R21/R24 work preserved (`evidence/baseline-gates.md`; `npx tsc --noEmit` is red on the concurrent R21 code-editor caller migration outside R25 paths); reference delta recorded (`evidence/reference-delta.md`); shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
