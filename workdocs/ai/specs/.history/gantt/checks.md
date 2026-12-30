# Gantt checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run utils: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/gantt-utils.spec.ts`
Run mapping: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/gantt-mapping.spec.ts`
Run locale: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/gantt-locale.spec.ts`
Run detail: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/gantt-task-detail.spec.ts`
Run component: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/gantt.spec.tsx`
Run ssr: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/gantt-ssr.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/gantt-theme-parity.spec.ts`
Run packaging: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/gantt-packaging.spec.ts`
Run demo: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/gantt-demo.spec.tsx`
Run guards: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx tests/unit/components/theme-parity.spec.ts tests/unit/styling/styles-bundle.spec.ts tests/integration/for-react-declaration-resolution.spec.ts`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run full: `npm run test:all`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run storybook: `npm run build-storybook`
Run demo build: `npm run build:demo`
Plan: `workdocs/ai/specs/features/gantt/plan.md`

19 checks in 3 slices · 6 one-way doors · 0 open, of which 0 block

Test names in the proofs below are the names the specs must use; the implementer keeps them as written. Test counts:
utils 12, mapping 12, locale 3, detail 9, component 67, ssr 2, parity 1, packaging 6, demo 8.

## Checks

### S1 - pure modules, theme, locale and task detail

**C1** - theme.ts exports every reference Gantt type, the six-scale constants, the local structural group type and the 35-slot ganttTheme byte-equal to for-angular de3acd1f with only type imports and no Angular vendor import (AC 1)
Proof: run parity | ✓ matches ganttTheme to the for-angular reference at de3acd1f
Proof: run utils | ✓ exports only the nine public helper names through the entry barrel
Proof: `grep -q "export const ganttTheme" src/gantt/components/gantt/theme.ts`
Proof: `! grep -rq "@worktile/gantt" src/gantt`

**C2** - gantt.utils exports the nine public helpers and keeps the bar/range helpers internal with reference date, range, duration, tag, side, dependency and field-map semantics (AC 2)
Proof: run utils | ✓ accepts dates ISO strings and timestamps and rejects impossible input
Proof: run utils | ✓ treats date-only strings as local midnight and ignores invalid locale tags
Proof: run utils | ✓ builds ranges adds days across month and year boundaries and compares instants
Proof: run utils | ✓ formats the locale range for a task and the single date of a milestone
Proof: run utils | ✓ computes inclusive day durations and hour precision durations
Proof: run utils | ✓ renders duration and progress duration alone and hour precision in the bar tag
Proof: run utils | ✓ flips the bar tag side when the bar ends in the right third
Proof: run utils | ✓ resolves the four dependency types and falls back for an unknown one
Proof: run utils | ✓ builds accessors from a field map including group and defaults editable to true
Proof: run utils | ✓ reads absent optional fields without throwing

**C3** - validateGanttModel reports all eleven reference issue codes in stable order (AC 3)
Proof: run utils | ✓ reports each of the eleven issue codes in stable order

**C4** - gantt-mapping rewrites the internal dhtmlx projection with reference parent/milestone/dependency/editability/issue/timeline and group semantics and exposes no mapping names from the entry (AC 4)
Proof: run mapping | ✓ maps tasks parents milestones dependencies and editability
Proof: run mapping | ✓ drops unknown and cyclic parents so those tasks stay as roots
Proof: run mapping | ✓ collapses milestones to a single-day instant
Proof: run mapping | ✓ emits predecessor links with the configured type
Proof: run mapping | ✓ ignores duplicate ids self links unknown dependencies and invalid types
Proof: run mapping | ✓ filters dependency cycles out of renderer links
Proof: run mapping | ✓ keeps invalid-date tasks in the table without a bar and reports them
Proof: run mapping | ✓ clamps unusable progress to null and reports the invalid value
Proof: run mapping | ✓ derives a padded timeline from the valid task range and returns empty when none are usable
Proof: run mapping | ✓ maps declared groups in first-appearance order assigns group ids and counts
Proof: run mapping | ✓ puts ungrouped tasks in the fallback group when groups are declared and leaves tree output unchanged without groups
Proof: run mapping | ✓ converts between our scales and the dhtmlx scale configuration
Proof: `! grep -q "buildGanttMapping" src/gantt/public-api.ts`

**C5** - gantt-locale resolves languages to bundled dhtmlx keys and a local pt table with fallback and no date-fns or Angular vendor import (AC 5)
Proof: run locale | ✓ resolves en de ja ru zh zh-Hant pt and anything else to the bundled keys or English
Proof: run locale | ✓ maps supported app languages without importing date-fns or the Angular vendor
Proof: run locale | ✓ provides a pt table with every key the English table has
Proof: `! grep -rqE "date-fns|@date-fns|@worktile/gantt" src/gantt`

**C6** - task detail model/handler and the old files are adapted to the React engine and removed without legacy aliases or vendor imports (AC 6)
Proof: run detail | ✓ decorates the model as a button-less crud form with the no-op submit handler
Proof: run detail | ✓ prefills the fields and declares the direct-tag element props
Proof: run detail | ✓ drops the end field for a milestone and keeps a distinct host per model instance
Proof: run detail | ✓ routes start end and progress changes to the host commit and leaves the control valid
Proof: run detail | ✓ falls back to the session form group control when the field does not expose one
Proof: run detail | ✓ writes the rejection message on the changed control and clears only that field on its next valid change
Proof: run detail | ✓ writes a progress rejection on the progress control
Proof: run detail | ✓ ignores fields without a chart host an unknown field name or a missing control
Proof: run detail | ✓ consumes the implicit submit as a no-op
Proof: `! test -e src/gantt/components/gantt/Gantt.tsx`
Proof: `! test -e src/gantt/components/gantt/gantt.types.ts`
Proof: `! test -e src/gantt/components/gantt/gantt.css`
Proof: `! grep -rnE "\b(Gantt|GanttComponent|RgxGantt|GanttProps|GanttHandle|GANTT_LOCALES)\b" src/gantt/public-api.ts src/gantt/index.ts`

### S2 - DecafGantt, detail panel and entry surface

**C7** - The component folder, README, 29 stories and registration helper ship with the reference story set and documented contracts (AC 7)
Proof: run component | ✓ ships the component folder theme stories README and registration helper
Proof: run component | ✓ documents the entry and component contracts in the READMEs
Proof: `grep -q "export const Verification" src/gantt/components/gantt/DecafGantt.stories.tsx`
Proof: `grep -q "GroupedRows" src/gantt/components/gantt/DecafGantt.stories.tsx`

**C8** - DecafGantt accepts reference props/defaults, theme merge, node bridge, ref handle, render props and model-write callbacks, uses useId, StrictMode/SSR safely and no forwardRef or Math.random (AC 8)
Proof: run component | ✓ accepts the reference props defaults and node event bridge
Proof: run component | ✓ joins the theme root classes with the caller className and prefixes ids
Proof: run component | ✓ binds readOnly through the readonly alias and controlled viewType
Proof: run component | ✓ renders under StrictMode and never uses forwardRef or Math.random
Proof: `! grep -rq "forwardRef" src/gantt/components/gantt/DecafGantt.tsx`
Proof: `! grep -rq "Math.random" src/gantt/components/gantt/DecafGantt.tsx`

**C9** - DecafGantt renders the reference root, toolbar, states, canvas, issues list, detail offcanvas, help and live region with theme slots and composed controls, SSR placeholder, no HTML string sink and lazy vendor loading (AC 9)
Proof: run component | ✓ shows the toolbar with six scale buttons and hides it when showToolbar is false loading or error
Proof: run component | ✓ shows the loading status instead of the timeline
Proof: run component | ✓ shows the error alert and emits retryRequested from the retry button
Proof: run component | ✓ shows the projected empty template else the empty state when no task maps
Proof: run component | ✓ composes DecafButton DecafSpinner and DecafEmptyState
Proof: run component | ✓ renders renderTaskDetail after the built-in fields and renderEmpty without an HTML string sink
Proof: run ssr | ✓ renders a placeholder and never evaluates the vendor renderer
Proof: run ssr | ✓ renders the empty state instead of a renderer during SSR
Proof: `grep -q 'import("dhtmlx-gantt")' src/gantt/components/gantt/DecafGantt.tsx`
Proof: `! grep -rqE --include="*.ts" --include="*.tsx" "^import .*dhtmlx-gantt|dangerouslySetInnerHTML" src/gantt`

**C10** - Date changes accept with control/keyboard/drag reasons and reject every documented date reason in order, emit callbacks and node events, and never mutate items (AC 10)
Proof: run component | ✓ applyDateChange emits taskDateChanged with reason control and the requested mode
Proof: run component | ✓ Alt+Arrow and Alt+Shift+Arrow move and resize a task one day with reason keyboard
Proof: run component | ✓ a drag end emits reason drag and derives move or resize from the day deltas
Proof: run component | ✓ rejects with readonly disabled non-editable and unknown-task reasons
Proof: run component | ✓ rejects milestone resize invalid dates unchanged ranges and dependency violations in both directions
Proof: run component | ✓ emits no accepted taskDateChanged on any rejection and never mutates items

**C11** - Progress changes accept through setProgress/keyboard/detail and reject every documented progress reason with callbacks and node events (AC 11)
Proof: run component | ✓ setProgress emits taskProgressChanged with reason control
Proof: run component | ✓ the bracket keys step progress by a tenth clamped between zero and one
Proof: run component | ✓ rejects progress with disabled readonly invalid-progress unknown-task and unchanged
Proof: run component | ✓ committing a progress emits taskProgressChanged with reason control

**C12** - Selection, edit requests, detail offcanvas, built-in fields, projected detail template, focus return and task removal follow the reference controlled contract (AC 12)
Proof: run component | ✓ Enter and Space on a bar emit taskSelected and the selectedId change callback
Proof: run component | ✓ restores focus to the reselected bar after controlled click selection
Proof: run component | ✓ E double click requestTaskEdit and the edit button open the detail and emit edit requested
Proof: run component | ✓ Escape and the close button close the detail and return focus to the bar
Proof: run component | ✓ closes the detail when the edited task leaves the items
Proof: run component | ✓ prefills start end and progress from the task with translated labels
Proof: run component | ✓ committing a new range emits taskDateChanged and two consecutive commits keep both
Proof: run component | ✓ Escape inside a date input does not close the dialog
Proof: run component | ✓ commits date changes from pointer selection and keyboard calendar activation
Proof: run component | ✓ shows the rejection reason in the field error slot and emits the rejection output
Proof: run component | ✓ offers a single date for a milestone and read-only text while read-only or disabled

**C13** - Model issues, side rows and group rows render with reference data, fallback and toggle semantics (AC 13)
Proof: run component | ✓ emits modelIssuesChange and renders one warning per issue
Proof: run component | ✓ renders the coloured dot the semibold title and the locale range in each row
Proof: run component | ✓ renders one group row per id with the caret title and task count in flat grouped order
Proof: run component | ✓ keeps the vendor toggle as the only group click handler and toggles once
Proof: run component | ✓ renders no group row and sets no group id when no task declares a group

**C14** - Bars are decorated as accessible buttons with state classes, duration/milestone content, portal renderBar and focus indicator (AC 13)
Proof: run component | ✓ decorates each bar as a focusable button with an accessible label and shortcuts
Proof: run component | ✓ marks the selected bar pressed and every bar disabled while busy
Proof: run component | ✓ toggles the selected milestone and read-only classes
Proof: run component | ✓ renders the duration tag beside the bar the duration alone without progress and the milestone date
Proof: run component | ✓ replaces the default bar title tag and milestone date with renderBar through a portal
Proof: run component | ✓ puts the keyboard focus indicator on the actual focusable vendor bar

**C15** - Translations, overrides, bar labels/announcements, locale/app-language behavior and dark palette follow the reference contract (AC 13)
Proof: run component | ✓ shows the translated default labels from a catalog that differs from the literals
Proof: run component | ✓ lets each label input and viewTypeLabels override the translation
Proof: run component | ✓ builds the bar accessible label and every announcement from the catalog with their parameters
Proof: run component | ✓ follows pt when the app language is pt before mount updates on language change and uses an explicit locale
Proof: run component | ✓ keeps separate vendor locale state for two gantt instances and never marks vendor locale as page language
Proof: run component | ✓ receives the dark palette class from the media service and ignores it when enableDarkMode is false
Proof: run component | ✓ maps vendor palette tokens the 30 and 80 percent progress fill contrast and the dark resize frame

**C16** - Layout, forced-colors, theme slots, typography, autoHeight, read-only/showHelp states and accessibility live contract hold (AC 13)
Proof: run component | ✓ hides the today marker while the axis stays readable
Proof: run component | ✓ declares the 36/32/22 metrics and exposes hour as the sixth scale
Proof: run component | ✓ changes viewType from a scale button and announces the scale without mutating the prop
Proof: run component | ✓ composes forced-colors the narrow toolbar layout and hides the vendor side table below sm
Proof: run component | ✓ renders every theme slot and theme replaces only the given slot with undefined restoring defaults
Proof: run component | ✓ keeps typography on the derived scale and applies exactly one border background and text colour utility per scale state
Proof: run component | ✓ autoHeight follows visible rows collapsed groups the scrollbar and the fixed maximum
Proof: run component | ✓ follows bar editability when dragging is off or no task is editable and ignores loading
Proof: run component | ✓ read-only still selects opens the detail and returns focus and names no edit shortcut on a locked bar
Proof: run component | ✓ showHelp false hides the help on screen and keeps it as the description
Proof: run component | ✓ asserts the announcement after its microtask instead of a synchronous negative
Proof: run component | ✓ names the region from the label or translated default with no dangling id and names the toolbar with aria-pressed
Proof: run component | ✓ exposes loading as status the error as alert one polite live region and catalog-named warnings detail dialog and close button
Proof: run component | ✓ moves focus into the detail when it opens and back to the bar when it closes
Proof: run component | ✓ offers a keyboard equivalent for selecting editing moving resizing and progress

**C17** - The entry exports exactly fourteen runtime names, registers ngx-decaf-gantt explicitly as display and removes old names and vendors (AC 14)
Proof: run component | ✓ does not register ngx-decaf-gantt on import and registers it idempotently as display
Proof: run packaging | ✓ declares ./gantt as a dual ESM+CJS export
Proof: run packaging | ✓ resolves ./gantt through plain-node ESM and exposes the fourteen exports
Proof: run packaging | ✓ loads ./gantt through plain-node CJS and exposes the fourteen exports
Proof: run packaging | ✓ loads no dhtmlx-gantt Angular vendor or date-fns from the gantt entry
Proof: run packaging | ✓ keeps the gantt surface out of the CJS package root
Proof: run packaging | ✓ keeps the gantt surface out of the ESM package root
Proof: `! test -e src/gantt/components/gantt/gantt.types.ts`
Proof: `! test -e src/gantt/components/gantt/gantt.css`

### S3 - callers, styles, packaging and row gates

**C18** - Demo, vendor CSS, Tailwind source/shared core CSS, READMEs, fixed specs and guard specs are migrated with no dependency or package change (AC 15, AC 16)
Proof: run demo | ✓ renders every task bar dependency links and the milestone
Proof: run demo | ✓ renders the group hierarchy and progress column
Proof: run demo | ✓ switches the timeline scale and reports viewTypeChange
Proof: run demo | ✓ localizes the grid and calendar labels from the locale selector
Proof: run demo | ✓ toggles read-only and rejects an edit with the readonly reason
Proof: run demo | ✓ shows loading and error states and clears the error through retry
Proof: run demo | ✓ resets scale locale read-only and the last event
Proof: run demo | ✓ reports selection edit requests the detail panel and keyboard date progress changes
Proof: run component | ✓ ships the component folder theme stories README and registration helper
Proof: run component | ✓ documents the entry and component contracts in the READMEs
Proof: run guards | Test Suites: 6 passed, 6 total
Proof: `grep -q "DecafGantt" demo/pages/GanttPage.tsx`
Proof: `! grep -q "components/gantt/gantt.css" demo/pages/GanttPage.tsx`
Proof: `grep -q 'source "./gantt' src/tailwind.lib.css`
Proof: `grep -q "./gantt/styles.css" package.json`
Proof: `grep -q 'path.join(root, "src", "gantt")' scripts/bundle-styles.mjs`
Proof: `! grep -nE "#[0-9a-fA-F]{3,8}\\b|rgb\\(|hsl\\(" src/gantt/gantt.vendor.css src/gantt/components/gantt/theme.ts`
Proof: `grep -q "dcf-palette-dark" src/gantt/gantt.vendor.css`
Proof: `! test -e tests/unit/gantt.spec.tsx`

**C19** - All row gates, POLICY S2 specs, visual check and concurrent preservation are recorded and green (AC 16)
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run full | Tests:
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run storybook | Storybook build completed successfully
Proof: run demo build | built in
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/gantt/REPORT.md`
Proof: `grep -q "preserved" workdocs/ai/specs/features/gantt/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (6) | helpers theme C1-C6 · component contract C7-C8 · interaction C9-C16 · task detail C6/C12 · entry surface C17 · callers styles C18 | - |
| acceptance criteria (16) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C7 · AC8 C8 · AC9 C9 · AC10 C10 · AC11 C11 · AC12 C12 · AC13 C13-C16 · AC14 C17 · AC15 C18 · AC16 C19 | - |
| theme slots (35) | root C9 · toolbar C9 · toolbarEdit C9 · title C9 · views C9 · view C9 · viewActive C9 · viewInactive C9 · state C9 · loading C9 · spinner C9 · error C9 · retry C9 · empty C9 · canvas C9 · ssrPlaceholder C9 · tableTitle C13 · tableDot C13 · tableRange C13 · tableProgress C13 · groupRow C13 · groupTitle C13 · groupCount C13 · bar C14 · barLabel C14 · barDuration C14 · barMilestone C14 · barMilestoneDiamond C14 · barMilestoneDate C14 · issues C13 · issue C13 · detail C12 · detailFields C12 · help C16 · srOnly C16 | - |
| props and callbacks (50) | config C8 · items C8/C10 · selectedId C8/C12 · readOnly C8/C16 · readonly C8 · disabled C8/C16 · loading C9 · error C9 · viewType C8/C16 · start C8 · end C8 · showToolbar C9 · draggable C16 · selectable C12 · showTodayLine C16 · showTodayMarker C16 · sideWidth C16 · label C15 · emptyLabel C15 · loadingLabel C15 · retryLabel C15 · taskColumnLabel C15 · progressColumnLabel C15 · toolbarLabel C15 · keyboardHelp C16 · showHelp C16 · autoHeight C16 · theme C8/C16 · node C8 · instanceId C8 · viewTypeLabels C15 · className C8 · locale C15 · uid C8 · refreshing C8 · enableDarkMode C15 · renderBar C14 · renderTaskDetail C9/C12 · renderEmpty C9 · ref/handle C10-C12 · onTaskSelected C12 · onTaskEditRequested C12 · onTaskDateChanged C10 · onTaskDateChangeRejected C10 · onTaskProgressChanged C11 · onTaskProgressChangeRejected C11 · onModelIssuesChange C13 · onRetryRequested C9 · onSelectedIdChange C12 · onViewTypeChange C16 | - |
| date rejection reasons (7) | disabled C10 · readonly C10 · invalid-date C10 · milestone C10 · dependency-violation C10 · unknown-task C10 · unchanged C10 | - |
| progress rejection reasons (5) | disabled C11 · readonly C11 · invalid-progress C11 · unknown-task C11 · unchanged C11 | - |
| stories (29) | Default C7 · Empty C7 · ReadOnly C7 · Disabled C7 · Loading C7 · ErrorState C7 · Milestones C7 · Dependencies C7 · DayScale C7 · HourScale C7 · GroupedRows C7 · ReadOnlyAutoHeight C7 · AutoHeightMaximum C7 · ThemeAndHiddenHelp C7 · TodayMarkerOff C7 · CustomTemplates C7 · TaskDetail C7 · TaskDetailMilestone C7 · TaskDetailReadOnly C7 · TaskDetailRejected C7 · Locales C7 · CallerClasses C7 · DarkMode C7 · DarkModeTodayMarkerOff C7 · Verification C7 · VerificationReadOnly C7 · VerificationDisabled C7 · VerificationLoading C7 · VerificationError C7 | - |
| runtime exports (14) | DecafGantt C17 · registerGanttComponents C17 · ganttTheme C1 · GANTT_VIEW_SCALES C1 · GANTT_DEPENDENCY_TYPES C1 · ganttConfigFromFields C2 · normalizeGanttDate C2 · ganttDateOnly C2 · toGanttDateRange C2 · addGanttDays C2 · startOfGanttDay C2 · sameGanttInstant C2 · ganttDependencyType C2 · validateGanttModel C3 | - |
| types (26) | GanttDateInput C1 · GanttViewScale C1 · GanttDependencyType C1 · GanttDependency C1 · GanttDependencyInput C1 · GanttConfig C1 · GanttFieldMap C1 · GanttTaskDateRange C1 · GanttDateChangeReason C1 · GanttDateChangeMode C1 · GanttDateChangeRejectionReason C1 · GanttProgressChangeReason C1 · GanttProgressChangeRejectionReason C1 · GanttTaskSelectionEvent C1 · GanttTaskDateChangeEvent C1 · GanttTaskDateChangeRejectedEvent C1 · GanttTaskProgressChangeEvent C1 · GanttTaskProgressChangeRejectedEvent C1 · GanttBarTemplateContext C1 · GanttGroupTemplateContext C1 · GanttTaskDetailTemplateContext C1 · GanttModelIssueCode C1 · GanttModelIssue C1 · IGanttTheme C1 · DecafGanttProps C8 · DecafGanttHandle C10-C12 | - |
| removed symbols and files (12) | Gantt C6 · GanttComponent C6 · RgxGantt C6 · GanttComponentType C6 · GanttHandle C6 · GANTT_LOCALES C6 · GANTT_LINK_TYPES C4 · buildGanttMapping C4 · ganttLinkType C4 · ganttScales C4 · gantt.types.ts C6 · gantt.css C6 | - |
| row specs (9) | gantt-utils C2 · gantt-mapping C4 · gantt-locale C5 · gantt-task-detail C6 · components/gantt C7-C17 · gantt-ssr C9 · gantt-theme-parity C1 · gantt-packaging C17 · gantt-demo C18 | - |
| guards (6) | surface C18 · rendering C18 · theme-contract C18 · theme-parity C18 · styles-bundle C18 · declaration-resolution C18 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C19 · security-f3-url-allowlist C19 · barcode-sink-gate C19 · fa1-empty-state-xss C19 · fa2-svg-sanitizer C19 | - |
| row gates (9) | lint C19 · tsc C19 · test:all C19 · build:prod C19 · test:lib C19 · circular C19 · check-program C19 · storybook C19 · build:demo C19 | - |

## Swept

- validation: C1-C4, C10-C11, C16 - date normalization/impossible dates, eleven issue codes, parent/dependency cycles, date/progress rejection ladders, invalid progress, unknown ids, milestone resize, autoHeight cap
- failure modes: C2-C4, C10-C12, C15 - invalid locales, invalid dates, missing host/control/field, unknown dependency/parent, rejected detail commits, Lazy vendor absent in SSR, errors/empty/loading states
- idempotency: C6, C12, C17 - idempotent registration, detail commits/rejections keep only the changed field error, controlled props never self-mutate, group toggle once, no item mutation
- authorization: n/a - the Gantt renders caller-supplied props and declares no access policy; read-only/disabled operational gating is proven in C10-C12/C16 and engine auth belongs to form/engine rows
- concurrency: C8, C12, C15, C18 - StrictMode safe effects, focus/announcement microtasks, separate per-instance locale state, one writer per shared file in the final commit; concurrent rows preserved
- data lifecycle: n/a - nothing is persisted, migrated or stored; mapping and event payloads are derived in memory from props (Data: none in plan)
- dependency failure: C5, C9, C17 - no @worktile/gantt/date-fns import, dhtmlx loaded lazily in browser effect, SSR placeholder without vendor, packaging proves entry isolation
- state transitions: C9, C12, C13, C16 - loading/error/empty/canvas states, toolbar/scale/Edit, selection/detail open/close/return/removal, group expand/collapse, read-only/help/today marker states
- observability: n/a - no logging or metrics requirement; live announcements and warnings list are UI contracts (C13/C16) and `REPORT.md` records visual verification and gate outputs

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline measurements recorded at `d42839210fd30e6b0f590e90489b445699e421cd` with the concurrent
  working-tree changes preserved (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`);
  shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`); dependency determination and
  controlled-model/detail/CSS decisions flagged for review
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
