# Gantt

**Approved**: 2026-12-30 - user: "R28 gantt planning. Plan R28 gantt components with the current for-angular reference in a dedicated spec folder for gantt. Owner authorizes three concurrent component rows; graph/builders excluded; page features deferred. Other agents edit the shared tree uncommitted; preserve all their files, do not run heavy global gates or edit shared files. Inspect current references and assess Angular-exclusive library dependencies; if any library is Angular-exclusive with no framework-neutral core, explicitly exclude the affected capability/component and document it without proposing substitutions. Define exact file ownership, slices, fixed tests and integration boundaries. No implementation, commit, push, install, worktree, subagents or secrets. Write REPORT.md ending STATUS: DONE or STATUS: BLOCKED." (this message is my authorization; program-wide approval of remaining rows in POLICY.md, 2026-12-28)

Row R28 of [the program roadmap](../for-react-new-pattern-program/roadmap.md). Rules:
[POLICY.md](../for-react-new-pattern-program/POLICY.md). Checks: [checks.md](checks.md). Reference: for-angular
`de3acd1fda8ddd8d310d4578fbb5ad29f69523df` (`DECAF-26_newForAngular`, read-only; `src/gantt/` differs from the roadmap pin
`b618a724` only by a five-line waitFor fix in `gantt.component.spec.ts` - `evidence/reference-delta.md`).

**Dependency determination:** `@worktile/gantt` is an Angular-exclusive package with no framework-neutral core: its
published entry points are Angular FESM bundles and its peer dependencies are `@angular/*`. The reference
`DcfGanttComponent` uses it for the timeline, side table, groups, bars and task detail host, plus `date-fns` and
`@date-fns/tz` for the vendor locale tables. POLICY P2 already establishes the vendor mapping for this entry:
for-react keeps `dhtmlx-gantt` for `@worktile/gantt`. That dependency is already a regular dependency of this package
(`^10.0.0`) and the existing `src/gantt` wrapper already uses it, so this plan adopts no new vendored substitution and
excludes no component or capability: the reference contract is ported onto the existing policy-mapped adapter. No file
under `src/gantt/` imports `@worktile/gantt`; `dhtmlx-gantt` is loaded lazily in a browser effect, not at module load.
The optional `date-fns` and `@date-fns/tz` peer declarations stay unused and untouched (no dependency change is allowed
by hand); the React locale adapter maps application languages onto the bundled dhtmlx locale keys plus a local
Portuguese table. This determination is flagged in `REPORT.md` because the task wording names exclusion for an
Angular-exclusive library while POLICY P2 already supplies the dhtmlx mapping.

## Problem

An application that imports `@decaf-ts/for-react/gantt` does not get the current for-angular Gantt contract. The entry
exports the older `Gantt` component with the forbidden `GanttComponent`/`RgxGantt` aliases and `GanttProps`/`GanttHandle`
types, a static `dhtmlx-gantt` import, an old five-scale toolbar (no `hour` scale), and old props that omit
`showTodayMarker`, `showHelp`, `autoHeight`, `group`, `theme`, `refreshing`, `enableDarkMode`, `node` and the reference
`renderBar: ReactNode` contract. It has no `theme.ts`, no 35-slot `ganttTheme`, no component folder, no README/story
layout, no `ngx-decaf-gantt` registration, no `component.gantt.*` translations and hard-coded English defaults and
announcements. Its old `gantt.types.ts` carries `GANTT_LOCALES`, `GanttLocaleName`, `GanttCustomLocale`,
`GanttLocaleInput`, `GanttGridColumn` and only five view scales; its `gantt-mapping.ts` has no group rows, ungrouped
fallback, hour scale or reference group/view helpers; its `gantt.css` is a 339-line hand-written BEM sheet; and it has
no library-owned task detail model/handler: the old detail panel is only a projected React node with no built-in fields,
no date/progress commits, no rejection error slot and no translated detail labels. The public surface leaks mapping and
locale internals that the reference keeps private (`GANTT_LINK_TYPES`, `buildGanttMapping`, `ganttLinkType`,
`ganttScales`), and no packaging spec guards the `./gantt` entry.

The people who pay are every application that embeds a timeline or schedules tasks, every user who edits task dates or
progress, assistive-technology and keyboard users who lose the reference toolbar names, bar button semantics, keyboard
shortcuts, live announcements and focus return, dark-palette and narrow-screen users, consumers that resolve
`ngx-decaf-gantt` from a model, and R33 when it rebuilds the demo and would otherwise carry an old-style entry.

When this ships, `@decaf-ts/for-react/gantt` exports `DecafGantt` with the reference inputs/defaults/unions, type-only
35-slot `ganttTheme` byte-equal to for-angular, reference helpers (`GANTT_VIEW_SCALES` with `hour`,
`GANTT_DEPENDENCY_TYPES`, `ganttConfigFromFields`, `normalizeGanttDate`, `ganttDateOnly`, `toGanttDateRange`,
`addGanttDays`, `startOfGanttDay`, `sameGanttInstant`, `ganttDependencyType`, `validateGanttModel`), the React render
props `renderBar`/`renderTaskDetail`/`renderEmpty`, the built-in decorated task detail model/handler rendered through
`DecafRenderer`/`DecafCrudForm`, all eight upstream event callbacks plus the `selectedId`/`viewType` model-write
callbacks and `node.emit`, the reference controlled date/progress validation ladders, group rows, hour scale, autoHeight,
today marker, translated labels/announcements, dark palette, `ref` methods `applyDateChange`/`setProgress`/
`requestTaskEdit`, and explicit idempotent `registerGanttComponents()` registering `ngx-decaf-gantt` as `display`; the
old component, aliases, types, CSS sheet, leaked internals and stale locale constants are gone.

## Shape

This reuses R01 `RgxRenderingEngine`/`RgxComponentRegistry`/`mergeTheme`/`ThemeOverride`/`IRgxNode`,
R02 `useRgxBase`/`useTranslate`/`useCurrentLang`/`ReactEngineKeys.DARK_PALETTE_CLASS` and the `component.gantt.*`
catalogs (already present in both `en.json` and `pt.json`, 53 keys, no catalog edit), R03 `RgxFormControl`/form store and
`RgxEventHandler`, R06 `DecafButton`/`DecafSpinner`/`DecafEmptyState`/`DecafOffcanvas`/`DecafIcon`, R10/R11
`DecafDatePicker`/`DecafInputField`, R12 `DecafRenderer`, R13 `DecafCrudForm` (working tree), and the already installed
`dhtmlx-gantt` dependency under POLICY P2. The rules that change an outcome (date normalization and validation, eleven
issue codes, config-from-fields, range/duration/bar tags, mapping with parents/groups/dependencies/cycles/timeline,
locale resolution, date/progress acceptance and rejection order, dependency violations, keyboard stepping, detail commits
and rejections, group/toggle/autoHeight state) run in `gantt.utils.ts`, `gantt-mapping.ts`, `gantt-locale.ts`,
`gantt-task-detail.*` and `DecafGantt.tsx`, reachable by Jest through jsdom (the real dhtmlx renderer is already driven
under jsdom by the existing specs) and the node SSR spec.

The path:

1. input: `<DecafGantt ... />` or the registry lookup of `ngx-decaf-gantt` through `DecafRenderer` (exists) renders
   `DecafGantt.tsx` (door 2), which reads translations/dark/language through `useRgxBase`, `useTranslate` and
   `useCurrentLang` (exists), merges `ganttTheme` (door 1) through `mergeTheme` (exists), and resolves ids from
   `instanceId` or a stable `useId` value (`uid`, door 2)
2. `DecafGantt.tsx` (door 2) maps the controlled props through `buildGanttMapping` and `validateGanttModel` (door 1),
   resolves `GANTT_VIEW_SCALES` (six scales) and the locale through `resolveGanttLocale` (door 1), and in a browser-only
   effect lazy-imports `dhtmlx-gantt`, configures CSP/date/link/scale/theme options and mounts the timeline in the
   canvas, portal-rendering `renderBar` React nodes into bar hosts (no HTML string sink)
3. the root renders the reference shell from theme slots: region/toolbar (six scale buttons via `DecafButton`, edit
   button), loading (`DecafSpinner`), error alert + retry, empty (`renderEmpty` or `DecafEmptyState`), canvas with
   side rows/group rows, bar decoration, today marker CSS, autoHeight style, issues list, `DecafOffcanvas` detail panel
   with `DecafRenderer` (`DecafCrudForm` via `@uimodel`) + projected `renderTaskDetail`, help paragraph and polite live
   region (doors 2 and 4)
4. interactions go through one validation path: `applyDateChange` and `setProgress` (also exposed through the React 19
   `ref` handle, door 2) validate readonly/disabled/editability/milestone/date/progress/unchanged/dependency/unknown
   reasons and emit the eight E8 callbacks plus `node.emit` with the original reference event names; selection and scale
   requests emit `onSelectedIdChange`/`onViewTypeChange` plus `node.emit("selectedIdChange"|"viewTypeChange")` without
   mutating props or task objects (door 3)
5. edit requests (`E`, double click, Edit button, `requestTaskEdit`) open the never-unmounted offcanvas detail; its
   decorated `GanttTaskDetailModel` is rendered through `DecafRenderer`/`DecafCrudForm` (read operation when read-only),
   its fields route changes through `GanttTaskDetailHandler` to the model's `detailHost` and the same validation path,
   and rejected values render `component.gantt.detail_rejected` in the field's error slot (door 4)
6. out: `public-api.ts` and `register-gantt.ts` (door 5) export the fourteen runtime names and documented types;
   `registerGanttComponents()` calls `RgxRenderingEngine.registerComponent("ngx-decaf-gantt", DecafGantt, {
   kind: "display" })` with no import side effect; `demo/pages/GanttPage.tsx`, `gantt.vendor.css`,
   `src/tailwind.lib.css`/`src/assets/core.css` and the new/rewritten specs (door 6) close the row

```mermaid
flowchart TD
    A["DecafGantt.tsx (door 2)"] --> B["theme.ts types + ganttTheme (door 1)"]
    A --> C["gantt.utils.ts + validateGanttModel + buildGanttMapping + gantt-mapping.ts + gantt-locale.ts (door 1)"]
    A --> D["useRgxBase + useTranslate + useCurrentLang + mergeTheme (exists)"]
    A --> E["DecafButton / Spinner / EmptyState / Offcanvas (exists)"]
    A --> F["dhtmlx-gantt lazy browser import (POLICY P2)"]
    A --> G["renderBar portal / renderTaskDetail / renderEmpty (door 2)"]
    A --> H["GanttTaskDetailModel + Handler (door 4)"]
    H --> I["DecafRenderer + DecafCrudForm + DecafDatePicker + DecafInputField (exists)"]
    J["register-gantt.ts + public-api.ts (door 5)"] --> K["RgxRenderingEngine.registerComponent (exists)"]
    L["GanttPage.tsx + gantt.vendor.css + tailwind source (door 6)"] --> A
    M["gantt utils/mapping/locale/detail/component/ssr/parity/packaging/demo specs (door 6)"] --> A
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | "gantt" changes from an old single-file dhtmlx wrapper with five scales, hard-coded English, no theme and no built-in detail form to the reference controlled Gantt contract ported onto the existing dhtmlx adapter: six scales, groups, autoHeight, today marker, 35 theme slots, i18n/locale/dark, reference validation and detail model/handler |
| engine | no engine module changes; `RgxRenderingEngine.registerComponent` and `RgxComponentRegistry` register `ngx-decaf-gantt` as `display` from `registerGanttComponents()`; detail model uses the existing React renderer/form pipeline |
| hooks | `useRgxBase`, `useTranslate`, `useCurrentLang`, `useId`, React 19 `useImperativeHandle` and effects; no library hook changes |
| components | new `src/gantt/components/gantt/{DecafGantt.tsx,theme.ts,README.md,DecafGantt.stories.tsx}` plus `gantt.utils.ts`, `gantt-locale.ts`, `gantt-task-detail.handler.ts`, `gantt-task-detail.model.ts`, `src/gantt/gantt.vendor.css`, `src/gantt/register-gantt.ts`; `gantt-mapping.ts` rewritten; old `Gantt.tsx`, `gantt.types.ts`, `gantt.css` deleted |
| stored data | nothing persisted; no storage key, migration or catalog changes; the shipped `component.gantt.*` keys are reused |
| readers | `src/gantt/public-api.ts`, `src/gantt/index.ts`, `src/gantt/README.md`, `src/gantt/gantt.vendor.css`, `demo/pages/GanttPage.tsx`, `src/tailwind.lib.css`, `src/assets/core.css`, the old/new Gantt specs and the stylesheet/packaging specs read the new names and vendor-free entry surface |

Data: none - the Gantt is a controlled presentation/editing surface; it derives mapped rows and event payloads in memory
and never persists, migrates or backfills host task data.

## Surface

None - no HTTP route. The exported TypeScript surface of the `./gantt` subpath (component, registration, theme, helpers,
types) is in `Landing`.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Pure helpers, mapping, locale, theme and vendor boundary | `src/gantt/components/gantt/theme.ts` exports the reference types (`GanttDateInput`, `GanttViewScale` with `'day' \| 'week' \| 'month' \| 'quarter' \| 'year' \| 'hour'`, `GANTT_VIEW_SCALES`, `GanttDependencyType`, `GANTT_DEPENDENCY_TYPES`, `GanttDependency`, `GanttDependencyInput`, `GanttConfig<T>` with optional `group` accessor, `GanttFieldMap<T>` with optional `group`, `GanttTaskDateRange`, the four reason/mode unions, the five event interfaces, `GanttBarTemplateContext<T>`, local structural `GanttGroup<T>` plus `GanttGroupTemplateContext<T>`, `GanttTaskDetailTemplateContext<T>`, `GanttModelIssueCode` with eleven codes, `GanttModelIssue`, `IGanttTheme`) and `ganttTheme` with 35 slots `root`, `toolbar`, `toolbarEdit`, `title`, `views`, `view`, `viewActive`, `viewInactive`, `state`, `loading`, `spinner`, `error`, `retry`, `empty`, `canvas`, `ssrPlaceholder`, `tableTitle`, `tableDot`, `tableRange`, `tableProgress`, `groupRow`, `groupTitle`, `groupCount`, `bar`, `barLabel`, `barDuration`, `barMilestone`, `barMilestoneDiamond`, `barMilestoneDate`, `issues`, `issue`, `detail`, `detailFields`, `help`, `srOnly`, classes byte-equal to for-angular `de3acd1f` with no Angular vendor import (local `GanttGroup` shape instead of `@worktile/gantt`); `gantt.utils.ts` exports nine public helpers and keeps `GanttDurationParts`, `GanttBarTagLabels`, `ganttRangeLabel`, `ganttDurationParts`, `ganttBarTag`, `ganttBarTagSide` internal to the entry; `gantt-mapping.ts` is a rewritten internal dhtmlx projection preserving reference parent/milestone/dependency/editability/issue/groups/first-appearance/ungrouped/fallback/flat-group/timeline semantics and exposes no public entry names; `gantt-locale.ts` maps en/de/ja/ru/zh/zh-Hant/pt to bundled dhtmlx locale keys plus a local pt table with fallback en; old `gantt.types.ts` deleted; no `@worktile/gantt`, `date-fns` or `@date-fns/tz` import under `src/gantt` | Keeping old `gantt.types.ts`/`GANTT_LOCALES`/`GanttGridColumn`/`GanttCustomLocale`/`GanttLocaleInput` or old `ganttLinkType`/`GANTT_LINK_TYPES` public exports: W6 removes aliases/old leaked surface and the reference public-api keeps mapping/locale private; importing `@worktile/gantt` would breach POLICY P2 and the Angular-exclusive dependency boundary; importing dhtmlx at module load breaches lazy-vendor P2 and SSR/root isolation (`evidence/PROPOSALS.md` Fork A) |
| 2. `DecafGantt` folder, props, render props and controlled surface | `src/gantt/components/gantt/{DecafGantt.tsx,theme.ts,README.md,DecafGantt.stories.tsx}`: `DecafGanttProps<T = unknown>` keeps the reference input names/defaults/unions - required `config: GanttConfig<T>`, `items = []`, `selectedId = null`, `readOnly = false` with `readonly` alias, `disabled = false`, `loading = false`, `error = null`, `viewType = 'week'`, `start = null`, `end = null`, `showToolbar = true`, `draggable = true`, `selectable = true`, `showTodayLine = true`, `showTodayMarker = true`, `sideWidth = 280`, `label/emptyLabel/loadingLabel/retryLabel/taskColumnLabel/progressColumnLabel/toolbarLabel/keyboardHelp = ''`, `showHelp = true`, `autoHeight = false`, `theme?: ThemeOverride<IGanttTheme>`, `node?: IRgxNode`, `instanceId = null`, `viewTypeLabels = {}`, `className = ''`, `locale = ''`, `uid` stable `useId` fallback, `refreshing = false`, `enableDarkMode = true`, `renderBar?: (ctx: GanttBarTemplateContext<T>) => React.ReactNode`, `renderTaskDetail?: (ctx: GanttTaskDetailTemplateContext<T>) => React.ReactNode`, `renderEmpty?: () => React.ReactNode`, the eight upstream callbacks `onTaskSelected`, `onTaskEditRequested`, `onTaskDateChanged`, `onTaskDateChangeRejected`, `onTaskProgressChanged`, `onTaskProgressChangeRejected`, `onModelIssuesChange`, `onRetryRequested`, the model-write callbacks `onSelectedIdChange`, `onViewTypeChange`, and `ref?: React.Ref<DecafGanttHandle>` with `applyDateChange(taskId,start,end,mode?)`, `setProgress(taskId,progress)`, `requestTaskEdit(taskId)`; function component, no `forwardRef`, `StrictMode` and SSR safe, no `Math.random`; renders `div.dcf-gantt` with `mergeTheme` root + `className` + `dcf-palette-dark` when dark and enabled + state classes `dcf-gantt-readonly`, `dcf-gantt-disabled`, `dcf-gantt-busy`, `dcf-gantt-today-marker-off`, `dcf-gantt-view-hour`, `role="region"`, `tabIndex=-1`, `aria-label`, `aria-busy`, `aria-describedby`, `data-gantt-instance`; toolbar `role="toolbar" aria-orientation="horizontal"`, title, six `DecafButton` scale controls with `data-gantt-view`, `aria-pressed`, roving `tabIndex`, disabled busy, focus tracking; Edit button when editable disabled unless a selected editable task; loading/error/empty states with `DecafSpinner`, alert + retry `DecafButton`, `renderEmpty` or `DecafEmptyState`; canvas with `data-auto-height`/`--dcf-gantt-content-height`, SSR placeholder, side rows/group rows, issues list, always-mounted `DecafOffcanvas` (`side="right"`, `mode="slide"`, `overlay={false}`, `bgClose={false}`, `escClose={false}`, width `22rem`, closeButtonProps `{ariaLabel: close, className: "dcf-gantt-detail-close"}`) with `DecafRenderer` + projected `renderTaskDetail`, help `p` (`help` or `srOnly`) and polite status live region when not loading; stories Default, Empty, ReadOnly, Disabled, Loading, ErrorState, Milestones, Dependencies, DayScale, HourScale, GroupedRows, ReadOnlyAutoHeight, AutoHeightMaximum, ThemeAndHiddenHelp, TodayMarkerOff, CustomTemplates, TaskDetail, TaskDetailMilestone, TaskDetailReadOnly, TaskDetailRejected, Locales, CallerClasses, DarkMode, DarkModeTodayMarkerOff, Verification, VerificationReadOnly, VerificationDisabled, VerificationLoading, VerificationError | Keeping `Gantt`/`GanttComponent`/`RgxGantt` or old props (`columns`, `style`, string `renderBar`, `GanttHandle.focusTask`/`getGantt`): AD-015, W6, C1/C9, C6 and the reference surface forbid them; keeping the old BEM CSS/detail panel without built-in fields: C4 and reference detail/theme contract (Forks B/D) |
| 3. Controlled interaction, validation, keyboard, i18n, dark and grouping contract | Reference behaviour in `DecafGantt.tsx`: `items`, `selectedId`, `viewType`, `locale`, `refreshing` and `theme` are controlled; selection and scale clicks report `onSelectedIdChange`/`onViewTypeChange` plus `node.emit("selectedIdChange"|"viewTypeChange")` and never self-mutate; `applyDateChange` order: unknown task -> `unknown-task`, not editable -> `readonly`/`disabled`, non-editable task -> `disabled`, milestone resize -> `milestone`, missing/end-before-start -> `invalid-date`, identical range -> `unchanged`, predecessor/successor dependency violation -> `dependency-violation` with `dependencyId`, otherwise accepted event `{task,taskId,previous,current,reason,mode}`; `setProgress` order: unknown -> `unknown-task`, not editable -> `readonly`/`disabled`, non-editable -> `disabled`, non-finite/out of 0..1 -> `invalid-progress`, tolerance 0.0001 unchanged -> `unchanged`, otherwise `{previous,current,reason}`; no accepted callback on rejection and items are never mutated; keyboard on bars Enter/Space select, E edit, Escape close detail, Alt+Arrow move ±1 day, Alt+Shift+Arrow resize, `[`/`]` step progress ±0.1 clamped; toolbar ArrowLeft/ArrowRight roving, scale click changes controlled `viewType` through callback; double-click bar, Edit button and `requestTaskEdit` emit edit request/open detail; selection + edit detail offcanvas, close/focus return, close when task leaves items; error/retry emits `onRetryRequested`/`retryRequestedEvent`; states toolbar hidden while loading/error/showToolbar false; empty when no mapped task; issues list `role`/label from catalog and `onModelIssuesChange` emission; groups first-appearance order with caret/title/count, ungrouped translated fallback, no group rows with no declared groups; autoHeight 36 px header + 32 px visible rows + horizontal scrollbar + 2 px border capped at 32rem (24rem below 640 px); showTodayMarker root class and today/now marker CSS; all labels default from translated `component.gantt.*` keys, props override, `viewTypeLabels` per scale, locale follows explicit prop then `useCurrentLang` then `en`, bar accessible label and announcements use catalog parameters; dark palette class through `useRgxBase`/`ReactEngineKeys.DARK_PALETTE_CLASS`, palette-only vendor CSS; severity props/classes/roles and WCAG 2.2 AA semantics kept | Keeping uncontrolled viewType/selection or mutating items: C9/E7/reference controlled contract; changing validation order or reason names (E8 types/events) breaks host handling; leaving hard-coded English or explicit locale default `'en'` breaks C7 and reference locale tests; using `prefers-color-scheme` or literal colors breaks C4; dropping hour/groups/autoHeight/today marker loses reference capabilities (Fork C) |
| 4. Built-in task detail model/handler and projected templates | `gantt-task-detail.model.ts` declares `GanttTaskDetailModel extends Model` with `@uimodel("ngx-decaf-crud-form", { buttons: { clear: false }, theme: { buttonsGrid: "hidden" } })`, `@uihandlers({ [ComponentEventNames.SUBMIT]: GanttTaskDetailHandler })`, `@model()`, fields `start`/`end` decorated `@uielement("ngx-decaf-date-picker", { label: "component.gantt.detail_start|end", errorPrefix: "" })` and `@uion({ [ComponentEventNames.CHANGE]: () => GanttTaskDetailHandler })`, `progress` decorated `@uielement("ngx-decaf-input", { label: "component.gantt.detail_progress", type: "number", min: "0", max: "100", step: 1, errorPrefix: "" })` with the same change handler, and per-instance `readonly detailHost: IGanttTaskDetailHost`; `ganttTaskDetailDefinition(model, milestone)` builds through `RgxRenderingEngine.instance().getDecorators(model, {})` and removes the `props.name === "end"` child for a milestone; `gantt-task-detail.handler.ts` exports the host/commit/field interfaces and `GanttTaskDetailHandler extends RgxEventHandler` with `ChangeEvent(node, event, name)` and no-op `SubmitEvent()`: it resolves `detailHost` from the rendered session model, accepts only `start`/`end`/`progress`, resolves the control from the field node when present else `session.formGroup.get(field)`, commits through the host, clears only that field's error before committing, writes `{ ganttRejection: message }` on refusal with `control.setErrors`, marks dirty/touched, ignores missing host/unknown field/missing control, and has a no-op submit; the component creates one model/host per edited task, prefills `start`/`end` as `yyyy-MM-dd` and progress as 0-100, renders through `DecafRenderer` with `operation = READ` when read-only/disabled or task non-editable else CREATE, shows single date field for milestones, renders `renderTaskDetail` after the built-in fields, and shows rejection text `component.gantt.detail_rejected` with `reason_*` in the field's own error slot; `renderBar` returns ReactNode rendered through a portal into vendor bar hosts (no `dangerouslySetInnerHTML`/raw HTML sink), `renderEmpty` and `renderTaskDetail` render inline React nodes | Keeping a prop-only detail panel without built-in fields: fails reference detail model/prefill/commit/rejection tests and inventory `R28 gantt, task detail handler and model`; extending `DecafCrudForm` or editing `src/lib/**`: outside ownership (R13 in-flight); keeping `renderBar` as escaped HTML string: loses ReactNode render-prop contract and the reference bar context/tag/milestone behavior (Fork D) |
| 5. Entry surface, explicit registration and removals | `src/gantt/public-api.ts` exports exactly fourteen runtime names `DecafGantt`, `registerGanttComponents`, `ganttTheme`, `GANTT_VIEW_SCALES`, `GANTT_DEPENDENCY_TYPES`, `ganttConfigFromFields`, `normalizeGanttDate`, `ganttDateOnly`, `toGanttDateRange`, `addGanttDays`, `startOfGanttDay`, `sameGanttInstant`, `ganttDependencyType`, `validateGanttModel`, plus the 24 reference types and `DecafGanttProps`/`DecafGanttHandle`; `src/gantt/register-gantt.ts` exports idempotent `registerGanttComponents()` calling `RgxRenderingEngine.registerComponent("ngx-decaf-gantt", DecafGantt, { kind: "display" })`, never called at import; `src/gantt/index.ts` keeps namespace JSDoc and re-exports `public-api.ts`; `Gantt.tsx`, `gantt.types.ts`, `gantt.css` and old aliases/exports are deleted | Exporting `Gantt`, `GanttComponent`, `RgxGantt`, `GanttComponentType`, `GanttHandle`, `GANTT_LOCALES`, `GANTT_LINK_TYPES`, `buildGanttMapping`, `ganttLinkType` or `ganttScales`: W6/reference surface keeps mapping/locale internals private; auto-registering or editing `register-defaults.ts`: E2/E3 and W3 shared ownership; using Angular vendor imports: dependency boundary (Fork E) |
| 6. Callers, styles, packaging, docs and shared-file boundary | `src/gantt/gantt.vendor.css` replaces the deleted old BEM sheet with vendor-internal dhtmlx selectors only (palette variables/color-mix, dark via `.dcf-palette-dark .dcf-gantt`, forced-colors, autoHeight, side table hidden below sm, today/now markers, bar progress 30%/80%, resize frame, group caret), `src/gantt/README.md` and component README document the new contract, 29 stories, `src/tailwind.lib.css` gains `@source "./gantt/**/*.{ts,tsx}";` and `src/assets/core.css` is regenerated with `npm run build:lib-css` in the final shared commit; `package.json` keeps `./gantt` and `./gantt/styles.css`, `scripts/bundle-styles.mjs` keeps the gantt bundle block because the vendor CSS is shipped, `demo/pages/GanttPage.tsx` imports `DecafGantt`/new props and `../../src/gantt/gantt.vendor.css` plus `dhtmlx-gantt/codebase/dhtmlxgantt.css` (page content unchanged), and no dependency is added/removed/upgraded; new/rewritten specs are `tests/unit/gantt-utils.spec.ts` (12), `tests/unit/gantt-mapping.spec.ts` (12), `tests/unit/gantt-locale.spec.ts` (3), `tests/unit/gantt-task-detail.spec.ts` (9), `tests/unit/components/gantt.spec.tsx` (66), `tests/unit/components/gantt-theme-parity.spec.ts` (1), `tests/unit/gantt-ssr.spec.tsx` (2, node env), `tests/integration/gantt-packaging.spec.ts` (6), `tests/integration/gantt-demo.spec.tsx` (8), with old `tests/unit/gantt.spec.tsx` deleted | Deleting `./gantt/styles.css` or bundling the vendor stylesheet into the root: dhtmlx creates DOM Tailwind cannot reach and consumers already import the entry stylesheet path; adding `date-fns`/removing optional peers needs a forbidden dependency change; rebuilding the demo or root docs: R33 owns them; editing `src/lib/**`, `package.json`, `scripts/**` or other rows' files is outside R28 ownership (Fork F) |

- Nothing else in this change is hard to reverse

## Criteria

### S1: Pure modules, theme, locale and task detail (P1)

**Acceptance Criteria**

1. The `src/gantt/components/gantt/theme.ts` module SHALL export every reference Gantt type, including
   `GanttViewScale` with the six scales and `GanttConfig<T>`/`GanttFieldMap<T>` with the optional `group` projection, a
   local structural `GanttGroup<T>` used by `GanttGroupTemplateContext<T>` instead of the Angular vendor type, and
   `IGanttTheme` with the 35 reference slots; `ganttTheme` SHALL be `as const satisfies IGanttTheme` and byte-equal to
   for-angular `de3acd1f`; `GANTT_VIEW_SCALES` SHALL list `day`, `week`, `month`, `quarter`, `year`, `hour` in order and
   `GANTT_DEPENDENCY_TYPES` SHALL list `fs`, `ff`, `ss`, `sf`; `theme.ts` SHALL import only types and never from React,
   Ionic, the DOM or `@worktile/gantt`.
2. The `src/gantt/components/gantt/gantt.utils.ts` module SHALL export exactly the nine reference public helpers
   `ganttConfigFromFields`, `normalizeGanttDate`, `ganttDateOnly`, `toGanttDateRange`, `addGanttDays`, `startOfGanttDay`,
   `sameGanttInstant`, `ganttDependencyType`, `validateGanttModel`, SHALL keep `GanttDurationParts`, `GanttBarTagLabels`,
   `ganttRangeLabel`, `ganttDurationParts`, `ganttBarTag` and `ganttBarTagSide` internal to the entry, and SHALL
   implement the reference date normalization (Date/epoch seconds/ms/`yyyy-MM-dd` local midnight/parseable strings,
   impossible dates rejected), inclusive day/hour duration, localized range/bar tag and tag-side rules, dependency
   normalization and field-map config with `editable` default `true`.
3. The `validateGanttModel` helper SHALL report all eleven reference issue codes (`invalid-id`, `duplicate-id`, `invalid-date`,
   `invalid-progress`, `invalid-dependency-type`, `unknown-parent`, `parent-cycle`, `unknown-dependency`,
   `self-dependency`, `dependency-cycle`, `dependency-violation`) in stable task/code/detail order.
4. The rewritten `src/gantt/components/gantt/gantt-mapping.ts` SHALL produce the internal dhtmlx projection with the
   reference semantics: parent/child tree when no group is declared, milestones collapsed to a single day, all four
   dependency link types, unknown/duplicate/self/cyclic dependencies ignored, dependency cycles filtered, invalid-date
   tasks kept as non-editable rows with `invalid-date` issues, invalid progress clamped to `null` with `invalid-progress`
   issues, padded timeline bounds, declared groups in first-appearance order with `group_id`/counts, ungrouped fallback
   group `dcf-gantt-ungrouped`, flat grouped mode ignoring parent hierarchy, and no group output when no group is
   declared; it SHALL expose no mapping names from the entry barrel.
5. The `src/gantt/components/gantt/gantt-locale.ts` module SHALL resolve `en`, `de`, `ja`, `ru`, `zh`/`zh-Hans`,
   `zh-Hant`/`zh-TW` and `pt`/`pt-*` to the bundled dhtmlx locale keys plus the local Portuguese table, SHALL fall back
   to English for any other tag, SHALL provide a Portuguese table with every key the English table has, and SHALL not
   import `date-fns`, `@date-fns/tz` or `@worktile/gantt`.
6. The `src/gantt/components/gantt/gantt-task-detail.model.ts` and `gantt-task-detail.handler.ts` modules SHALL implement
   the reference decorated `GanttTaskDetailModel` (button-less `ngx-decaf-crud-form` with no-op submit handler,
   `ngx-decaf-date-picker` start/end fields, `ngx-decaf-input` number progress field, translated detail labels and
   per-instance `detailHost`), `ganttTaskDetailDefinition(model, milestone)` dropping the `end` child for a milestone,
   and the `GanttTaskDetailHandler` change/submit contract adapted to `RgxEventHandler`/`RgxFormControl.setErrors`, plus
   deletion of `gantt.types.ts`, `Gantt.tsx` and `gantt.css`; no file under `src/gantt/` SHALL import `@worktile/gantt`
   or `date-fns`.

### S2: `DecafGantt`, detail panel and entry surface (P1)

**Acceptance Criteria**

7. The `src/gantt/components/gantt/` folder SHALL contain `DecafGantt.tsx`, `theme.ts`, `README.md` and
   `DecafGantt.stories.tsx`; the story file SHALL export the 24 reference stories (Default, Empty, ReadOnly, Disabled,
   Loading, ErrorState, Milestones, Dependencies, DayScale, HourScale, GroupedRows, ReadOnlyAutoHeight,
   AutoHeightMaximum, ThemeAndHiddenHelp, TodayMarkerOff, CustomTemplates, TaskDetail, TaskDetailMilestone,
   TaskDetailReadOnly, TaskDetailRejected, Locales, CallerClasses, DarkMode, DarkModeTodayMarkerOff) plus the five
   verification stories (Verification, VerificationReadOnly, VerificationDisabled, VerificationLoading,
   VerificationError); the component README SHALL document props, controlled contract, validation, groups, detail model,
   render props, styling/vendor CSS, accessibility, locale, registration and gotchas.
8. The `DecafGantt` component SHALL be a React 19 function component with no `forwardRef`, `StrictMode` safe, server-renderable
   without `window`, using a stable sanitized `useId` fallback for `uid` and no `Math.random`; it SHALL accept the
   reference props/defaults, `theme?: ThemeOverride<IGanttTheme>` merged through `mergeTheme`, `node`, `ref` handle with
   `applyDateChange`/`setProgress`/`requestTaskEdit`, `renderBar`/`renderTaskDetail`/`renderEmpty` render props and the
   eight upstream callbacks plus `onSelectedIdChange`/`onViewTypeChange`, forwarding `node.emit` with the original
   reference event names and never leaking unknown engine props to the DOM.
9. WHEN `DecafGantt` renders THEN it SHALL render the reference root region, toolbar, state branches, canvas, issues
   list, always-mounted non-modal `DecafOffcanvas` detail panel, keyboard help and polite live region with the
   reference theme slot classes, state classes, `role`/`aria-*`/`data-gantt-*` hooks, composed `DecafButton`/
   `DecafSpinner`/`DecafEmptyState`/`DecafOffcanvas`/`DecafRenderer`, SSR placeholder with no vendor DOM, and no HTML
   string sink; `renderBar` SHALL render React nodes through a portal, `renderTaskDetail` after built-in fields and
   `renderEmpty` instead of the default empty state.
10. The `DecafGantt` component SHALL route every date change through one validation path; WHEN the host or user
    requests a date change THEN `applyDateChange`, keyboard Alt+Arrow/Alt+Shift+Arrow and drag end SHALL emit
    `onTaskDateChanged` and `node.emit("taskDateChangedEvent", payload)` with prior/current ranges,
    reason (`control`/`keyboard`/`drag`) and mode (`move`/`resize`) on acceptance and `onTaskDateChangeRejected` plus
    `node.emit("taskDateChangeRejectedEvent", payload)` with each documented rejection reason on refusal, in the
    reference validation order, emitting no accepted callback on rejection and never mutating `items`.
11. WHEN progress changes through `setProgress`, bracket keys or detail commit THEN it SHALL emit
    `onTaskProgressChanged`/`node.emit("taskProgressChangedEvent", payload)` on acceptance and
    `onTaskProgressChangeRejected`/`node.emit("taskProgressChangeRejectedEvent", payload)` with `disabled`, `readonly`,
    `invalid-progress`, `unknown-task` or `unchanged` on refusal, with keyboard stepping clamped and rounded to tenths.
12. WHEN selection, edit, detail or focus events occur THEN Enter/Space on a bar SHALL select and emit
    `onTaskSelected`/`taskSelectedEvent` plus the controlled selection write, E/double click/Edit button/
    `requestTaskEdit` SHALL emit `onTaskEditRequested`/`taskEditRequestedEvent` and open the detail, the built-in
    detail SHALL prefill translated start/end/progress fields, commit dates/progress through the same validation path,
    show the rejection message in the field error slot and emit the rejection callback/output, drop `end` for a
    milestone, render read-only values for READ, close on Escape/close button with focus return, and close when the
    edited task leaves `items`; `renderTaskDetail` SHALL render after the built-in fields.
13. The component SHALL implement the reference keyboard, accessibility, i18n, locale, dark-palette, grouping,
    autoHeight, today-marker, bar/tag and state contract: bar buttons with role/aria-label/aria-pressed/aria-disabled/
    aria-keyshortcuts, toolbar `aria-pressed`/roving tab index, region label and help `aria-describedby` with no
    dangling id, one polite live region and microtask announcements, catalog defaults and overrides/`viewTypeLabels`,
    locale following explicit prop then app language then `en`, group rows with caret/title/count/ungrouped fallback
    and no group rows when undeclared, 36/32/22 timeline metrics, autoHeight rows/collapsed groups/scrollbar/cap,
    showTodayMarker today underline and now line, bar duration tags (`duration · progress`, hour `1h 30m`, milestone
    date), side table hidden below `sm`, dark palette class only when enabled, and palette-only CSS with WCAG 2.2 AA
    contrast and forced-colors.
14. The `src/gantt/public-api.ts` module SHALL export exactly the fourteen runtime names `DecafGantt`, `registerGanttComponents`,
    `ganttTheme`, `GANTT_VIEW_SCALES`, `GANTT_DEPENDENCY_TYPES`, `ganttConfigFromFields`, `normalizeGanttDate`,
    `ganttDateOnly`, `toGanttDateRange`, `addGanttDays`, `startOfGanttDay`, `sameGanttInstant`, `ganttDependencyType`,
    `validateGanttModel` plus the documented types; `src/gantt/register-gantt.ts` SHALL export idempotent
    `registerGanttComponents()` registering `ngx-decaf-gantt` as `DecafGantt` with kind `display`, never called at
    import; `src/gantt/index.ts` SHALL re-export `public-api.ts`; `Gantt.tsx`, `gantt.types.ts`, `gantt.css` and all
    old aliases/exports SHALL be deleted; no dhtmlx import SHALL be static and no optional/Angular vendor SHALL load on
    entry import.

### S3: Callers, styles, packaging and row gates (P1)

**Acceptance Criteria**

15. The `demo/pages/GanttPage.tsx` page SHALL import `DecafGantt` and the new entry types, map its props to the new callbacks
    (`onTaskSelected`, `onTaskEditRequested`, `onTaskDateChanged`, `onTaskDateChangeRejected`,
    `onTaskProgressChanged`, `onTaskProgressChangeRejected`, `onViewTypeChange`, `onRetryRequested`), use the new
    locale string values and CSS imports (`dhtmlx-gantt/codebase/dhtmlxgantt.css` and
    `../../src/gantt/gantt.vendor.css`) with no page-feature additions; `src/gantt/gantt.vendor.css` SHALL be
    palette-only with `dcf-palette-dark` dark rules; `src/tailwind.lib.css` SHALL include
    `@source "./gantt/**/*.{ts,tsx}";` and `src/assets/core.css` SHALL be regenerated with `npm run build:lib-css` in
    the final shared commit while `package.json` keeps `./gantt` and `./gantt/styles.css`, `scripts/bundle-styles.mjs`
    keeps the gantt bundle block, and no dependency changes.
16. The row specs SHALL use the fixed tests and counts in `checks.md`: `tests/unit/gantt-utils.spec.ts` (12),
    `tests/unit/gantt-mapping.spec.ts` (12), `tests/unit/gantt-locale.spec.ts` (3),
    `tests/unit/gantt-task-detail.spec.ts` (9), `tests/unit/components/gantt.spec.tsx` (66),
    `tests/unit/components/gantt-theme-parity.spec.ts` (1), `tests/unit/gantt-ssr.spec.tsx` (2, node env),
    `tests/integration/gantt-packaging.spec.ts` (6) and `tests/integration/gantt-demo.spec.tsx` (8); old
    `tests/unit/gantt.spec.tsx` SHALL be deleted; both READMEs SHALL document the new contract; the row SHALL exit 0
    on `npm run lint`, `npx tsc --noEmit -p tsconfig.json`, `npm run test:all`,
    `npm run build:prod && npm run test:lib`, `npm run test:circular`,
    `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`, `npm run build-storybook` and
    `npm run build:demo`, keep the five POLICY S2 specs green, record the Storybook visual check in light and dark at
    375 px and 1280 px in `REPORT.md` with no committed screenshots, and preserve the concurrent working-tree changes.

## Out of scope

| Excluded | Why |
| --- | --- |
| Builders, dashboard/model builder (`src/builders`, R18) and the graph editor (`src/diagrams`, AD-010/R17) | Task instruction excludes builders and graph; R28 touches only `src/gantt/**`, its specs and listed callers/styles/shared lines |
| Page features, routes, shell and demo rebuild | R15 owns pages/routes/shell and R33 owns the demo and root docs; R28 only migrates `GanttPage` callee/imports and the stylesheet reference (W2) |
| Importing `@worktile/gantt`, `date-fns`, `@date-fns/tz` or adding a new Gantt vendor | `@worktile/gantt` is Angular-exclusive with no framework-neutral core and POLICY P2 already maps `dhtmlx-gantt`; no dependency changes are allowed without a fresh install and the optional date peers stay untouched |
| `@worktile/gantt`-specific internals (`toGanttVendorDate`, ISO vendor date cast, `GanttGroup` vendor type, its Angular locale tables) | Replaced by the existing dhtmlx adapter/local structural types; the reference public contract and behavior hold without them |
| Editing `workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md`, `roadmap.md`, root `README.md` or `workdocs/` | Task allows only this row's spec folder; inventory/roadmap are program-owned; root docs are R33's |
| Keeping old aliases, `GANTT_LOCALES`/`GanttLocaleName`/`GanttCustomLocale`/`GanttLocaleInput`/`GanttGridColumn`, old `GanttHandle.focusTask`/`getGantt`, old `gantt.css` BEM classes, old CSS parity specs or old `gantt.types.ts` | W6, C1/C4/C6, reference public-api and the inventory rewrite/merge note; old callers/specs migrate in the row |
| New arbitrary Gantt features beyond the reference (resource editing, critical path, auto-scheduling, print/export, recurrence) | dhtmlx Community does not provide them, the reference does not expose them, and the task defers page features; they are not needed for the reference contract |
| Editing `src/lib/**`, `src/lib/components/register-defaults.ts`, `package.json` dependency fields or lockfile | W3/shared ownership and AGENTS dependency rule; entry owns its `registerGanttComponents()` and consumes the shipped R12/R13 components as they are |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Angular-exclusive dependency determination | Use the already-installed POLICY P2 `dhtmlx-gantt` mapping; no component/capability excluded and no new substitution proposed; document `@worktile/gantt` as Angular-exclusive/no neutral core | POLICY P2 names `dhtmlx-gantt` for `@worktile/gantt`, and the existing `src/gantt` wrapper already uses it; replacing it with another vendor or adding `@worktile/gantt` is forbidden by the task/P2; the reference contract is ported onto this adapter (`evidence/PROPOSALS.md` Fork A) | n - flagged for review |
| Vendor feature adaptation | Groups, hour scale, today marker/now line, bar duration tags, task detail model and portal bars are implemented on the dhtmlx adapter and existing vendor CSS; dhtmlx is loaded lazily in a browser effect | The reference contract is portable; current dhtmlx tests already drive a real renderer under jsdom; P2 requires lazy heavy vendors | n - flagged for review |
| Controlled model props in React | `items`, `selectedId`, `viewType`, `locale`, `refreshing` are controlled props; selection/scale clicks emit `onSelectedIdChange`/`onViewTypeChange` plus `node.emit` and never self-mutate; `items`, `locale`, `refreshing` are host-owned | Angular `model()` self-writes do not exist in React props (E4/E7/C9); the reference README says the host owns task data and changes; callbacks are E8 model-write names (Fork C) | n - flagged for review |
| Built-in detail model/handler React adaptation | Port `GanttTaskDetailModel`/`GanttTaskDetailHandler` with the React engine decorators, `RgxRenderingEngine.getDecorators`, `DecafRenderer`/`DecafCrudForm`, `RgxEventHandler` and `RgxFormControl.setErrors`; no `@angular/forms` | The React engine already materializes `@uimodel`/`@uielement`/`@uion`/`@uihandlers`, and `RgxFormControl` exposes errors/dirty/touched; reference detail cases adapt 1:1 | n - flagged for review |
| Render props and security | `renderBar` returns `ReactNode` rendered through a portal into the vendor bar host; `renderTaskDetail`/`renderEmpty` render inline; no HTML string sink anywhere | Inventory maps directives to render props; C9/S1/S2 forbid raw HTML sinks; the old string-returning `renderBar` cannot hold the ReactNode contract | n - flagged for review |
| Styling and vendor CSS | Delete old `gantt.css`; add `src/gantt/gantt.vendor.css` with dhtmlx internal selectors and palette variables only; keep `./gantt/styles.css` export and bundle block; add Tailwind `@source` and regenerate `src/assets/core.css` in the final shared commit | dhtmlx creates DOM outside Tailwind's reach, mirroring the reference component SCSS; C4 forbids old BEM CSS and prefers Tailwind utilities for shell/theme slots; consumers already import the entry stylesheet | n - flagged for review |
| Story set and folder layout | One `DecafGantt.stories.tsx` with 24 reference stories plus the five verification stories; component README and entry README | C1 fixes one story/README per component folder; reference has two story files whose verification stories fold cleanly into one React file | n - flagged for review |
| Locale and translations | Empty `locale` follows `useCurrentLang` then `en`; all 53 `component.gantt.*` keys reused from shipped catalogs; Portuguese table is local and dhtmlx bundled keys handle en/de/ja/ru/zh/zh-Hant; no date-fns import | R02 copied catalogs whole and both locales carry every key; dhtmlx ships its own locale tables and no new dependency is allowed; the reference `date-fns` pt table is replaced by the equivalent local table | n - flagged for review |
| Demo call-site | `demo/pages/GanttPage.tsx` receives only new import/symbol/prop/locale/CSS mapping; keep page controls and task data; no `demo/main.tsx` or root doc edits | W2 updates callers of removed symbols; R33 owns demo rebuild; old task data uses parent hierarchy and still maps through reference mapping | n - flagged for review |
| Optional peers and package | Leave `date-fns`/`@date-fns/tz` optional peer declarations untouched; keep `dhtmlx-gantt` regular dependency; no package/lockfile change | AGENTS forbids dependency add/upgrade/remove by hand and this row runs no install; entry imports neither optional peer | n - flagged for review |
| Parallel execution and R16 dependency | Plan/build R28 concurrently with other component rows and existing R13-R15/R19-R27 work; preserve all uncommitted files; shared W3/style lines only in the final commit | Task authorizes three concurrent component rows and forbids heavy global gates/shared edits; R28 consumes shipped library pieces and never edits `src/lib/**`; roadmap R16 dependency has no logical blocker (`evidence/PLAN.md`) | n - flagged for review |
| Baseline gates | Record scoped lint/Jest/check-program measurements; do not run heavy global gates while concurrent rows write the shared tree; the implementer runs every row gate | Task says no heavy global gates; measured baseline is green on scoped paths (`evidence/baseline-gates.md`) | y - task + `evidence/baseline-gates.md` |
| Inventory/docs | Do not edit `inventory.md`, `roadmap.md` or root docs; document superseded inventory notes in `REPORT.md` | Task allows only this spec folder; no reference path changed materially (`evidence/reference-delta.md`) | n - flagged for review |

**Open questions:** none - every point is covered by the owner decisions in `workdocs/ai/specs/STATE.md`, POLICY rules,
the task authorization and the assumptions above.

## Differences from the source

- `DecafGantt` replaces `DcfGanttComponent` per AD-015; `items`, `selectedId`, `viewType`, `locale`, `refreshing` are
  controlled React props instead of Angular signals/models. `selectedId`/`viewType` writes become
  `onSelectedIdChange`/`onViewTypeChange` plus `node.emit("selectedIdChange"|"viewTypeChange")` and the host applies
  them; `items`/`locale`/`refreshing` remain host-owned.
- The eight Angular outputs become E8 callbacks `onTaskSelected`, `onTaskEditRequested`, `onTaskDateChanged`,
  `onTaskDateChangeRejected`, `onTaskProgressChanged`, `onTaskProgressChangeRejected`, `onModelIssuesChange` and
  `onRetryRequested`, each with the original `node.emit` event name; `handlers`/`events` registries become the `node`
  handle per E4.
- The three template directives (`DcfGanttBarDirective`, `DcfGanttTaskDetailDirective`, `DcfGanttEmptyDirective`) become
  the render props `renderBar`, `renderTaskDetail` and `renderEmpty`; `renderBar` returns a React node through a portal
  and never an HTML string.
- `@worktile/gantt` (Angular-exclusive, no framework-neutral core) is not installed or imported. The existing POLICY P2
  mapping `dhtmlx-gantt` is kept and loaded lazily; its adapter implements groups, hour scale, today/now markers, bar
  tags and detail behavior with vendor CSS selectors instead of `@worktile/gantt` internals. The local structural
  `GanttGroup<T>` replaces the reference import of vendor `GanttGroup`, and `toGanttVendorDate`/vendor ISO casts are
  omitted.
- The reference `date-fns`/`@date-fns/tz` locale tables become a local Portuguese table plus bundled dhtmlx locale keys;
  no date-fns import is added. The reference Angular SCSS becomes the new `gantt.vendor.css` for dhtmlx internal DOM;
  the old hand-written `gantt.css` BEM sheet is deleted. `ganttTheme` classes stay byte-equal to the reference.
- Task detail model/handler use React engine decorators (`@uimodel("ngx-decaf-crud-form")`, `@uielement`, `@uion`,
  `@uihandlers`), `RgxRenderingEngine.instance().getDecorators`, `DecafRenderer`/`DecafCrudForm`, `RgxEventHandler`
  and `RgxFormControl.setErrors` instead of Angular `NgxRenderingEngine`, `NgxEventHandler`, `AbstractControl`
  validators and `NgxCrudForm`; the same per-instance host, prefill, milestone `end` drop, commit and rejection
  behavior is kept. `DecafRenderer` receives the prepared definition and model; the detail operation is READ for
  read-only/disabled or non-editable tasks.
- Public methods `applyDateChange`, `setProgress`, `requestTaskEdit` are exposed through the React 19 `ref` handle
  `DecafGanttHandle` (`useImperativeHandle`; no `forwardRef`); old `focusTask`/`getGantt` are removed. `uid` uses a
  stable `useId` fallback rather than `Math.random` (C9); dark class, translations and language come from
  `useRgxBase`/`useTranslate`/`useCurrentLang` instead of Angular services.
- The reference two-component story layout is folded into one `DecafGantt.stories.tsx` with the 24 reference stories
  plus five verification stories (C1/AD-008); the reference `gantt.styles` `./gantt/styles.css` export and bundle block
  stay because vendor internal CSS is still required, while the Tailwind source for theme utilities is added in the
  final shared commit. `inventory.md` notes `gantt/components/gantt/gantt.types.ts` merges into `theme.ts` and entry
  types (matching this plan); the old `gantt.css` deletion and leaked public exports are recorded in `REPORT.md`
  instead of editing the inventory.

## Sources

- [POLICY.md](../for-react-new-pattern-program/POLICY.md) - E1-E16, C1-C12, S1-S2, P1-P3, W1-W8, gates of every row
- [STATE.md](../../STATE.md) - AD-002, AD-004, AD-008, AD-009, AD-014, AD-015 and owner approval of remaining rows
- [roadmap.md](../for-react-new-pattern-program/roadmap.md) - row R28 (`gantt`) deliverables and `src/gantt/` ownership
- [scopes.json](../for-react-new-pattern-program/scopes.json) - R28 target `src/gantt/` and reference `src/gantt/`
- for-angular `de3acd1fda8ddd8d310d4578fbb5ad29f69523df` (read-only): `src/gantt/**` (`README.md`, `public-api.ts`,
  `components/gantt/{gantt.component.ts,gantt.component.html,gantt.component.scss,gantt-theme.scss,gantt.component.spec.ts,gantt.utils.ts,gantt.utils.spec.ts,gantt-mapping.ts,gantt-mapping.spec.ts,gantt-locale.ts,gantt-locale.spec.ts,gantt-task-detail.model.ts,gantt-task-detail.handler.ts,gantt-task-detail.spec.ts,gantt.stories.ts,gantt-verification.stories.ts,theme.ts,README.md}`,
  `directives/gantt-template.directives.ts`), `workdocs/ai/project/instructions.md`
- `workdocs/ai/specs/features/gantt/evidence/` - `baseline-gates.md`, `reference-delta.md`, `PLAN.md`, `PROPOSALS.md`
- `workdocs/ai/skills/decaf-react-component/SKILL.md` - the repository component pattern
- `/home/demerson/development/saaskit/utils/ai/skills/spec-lean/references/plan.md` and `checks.md` - spec schema

## Skills

Repository-local first: `workdocs/ai/skills/decaf-react-component/SKILL.md` (folder layout, type-only `theme.ts`,
props/output mapping, accessibility, i18n, registration, README, story and spec rules). Every skill that suits the row,
collected from the global catalog and the for-angular reference skills:

- `decaf-react-component` - the React component pattern for `DecafGantt`, its folder, theme, README, story and spec.
- `spec-lean` - plan, checks, proofs and slice discipline for this row.
- `typescript` - typed Gantt props, mapping/group/view types, callbacks, render props and helper signatures.
- `context7-mcp` - current React 19 (`useId`, refs/`useImperativeHandle`, effects, `StrictMode`, SSR), dhtmlx-gantt
  Community APIs and ARIA/toolbar facts before writing them.
- for-angular `decaf-angular-component` - secondary entry layout, `theme.ts`, README, story and registration rules
  (reference; Angular syntax does not apply).
- for-angular `decaf-angular-styling` - tokens, dark variant, palette-only CSS and no hard-coded color values.
- for-angular `decaf-angular-testing` - spec coverage against the reference component/utils/mapping/locale/detail cases
  (adapted to Jest/RTL).
- for-angular `decaf-angular-storybook` - story coverage rule and canonical story set (adapted to React CSF3).
- for-angular `decaf-code-smells` - smells to keep out of the component, helpers and detail adapter.
- for-angular `decaf-angular-renderer` - engine node handle, model decorators and output/event contract (reference).
- `frontend-design` - craft and critique pass; the reference and the kit win over aesthetics.
- `accessibility-audit` - WCAG 2.2 AA checks for toolbar/bar roles, names, keyboard paths, focus return and contrast.
- `playwright-cli` and `playwright-tests` - the Storybook visual check.
- `vitest` - reference only; Jest stays the runner.
- `code-reviewer` - the reviewer's review method; not used by the implementer.

## Complexity

- Score: 8
- Justification: one large React component rewritten to the for-angular contract (reference shell/markup, 35 theme
  slots, six scales, groups, autoHeight, today markers, eight event callbacks + two model-write callbacks + node
  bridge, date/progress validation ladders, keyboard/a11y/live announcements, built-in offcanvas detail with decorated
  model and field handler, ReactNode portal bars), a pure helper module, mapping rewrite with groups/cycles/timeline,
  locale adapter, vendor CSS adapter for dhtmlx internals, entry surface with old component/types/CSS/aliases removed,
  explicit registration, 29 stories, two READMEs, demo caller migration, Tailwind source/shared core CSS regeneration,
  nine rewritten/new specs (119 fixed tests) and packaging/guards; no new dependency, no data migration and no
  `src/lib/**` file touched.

## Regression test

required: the fixed specs `tests/unit/gantt-utils.spec.ts` (12 cases), `tests/unit/gantt-mapping.spec.ts` (12),
`tests/unit/gantt-locale.spec.ts` (3), `tests/unit/gantt-task-detail.spec.ts` (9),
`tests/unit/components/gantt.spec.tsx` (66), `tests/unit/components/gantt-theme-parity.spec.ts` (1),
`tests/unit/gantt-ssr.spec.tsx` (2), `tests/integration/gantt-packaging.spec.ts` (6) and
`tests/integration/gantt-demo.spec.tsx` (8) guard the helper/validation surface, mapping/groups/dependencies, locale
resolution and pt table, detail model/handler routing and rejection errors, component props/markup/theme/keyboard/
events/date-progress validation/detail/accessibility/registration, theme parity, SSR vendor isolation, packaging
surface and demo migration; the guard specs `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
`tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`,
`tests/unit/styling/styles-bundle.spec.ts` and `tests/integration/for-react-declaration-resolution.spec.ts`, the five
POLICY S2 specs and the row gates/browser checks stay green. `checks.md` C1-C19 carry the proofs.
