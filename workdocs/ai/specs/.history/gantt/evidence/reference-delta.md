# Reference delta - R28 gantt

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `de3acd1fda8ddd8d310d4578fbb5ad29f69523df` (`de3acd1f DECAF-26 feat(graph): open the node view in a dialog on
  double-click`), inspected 2026-12-30 (read-only).
- The roadmap records `b618a724`. `git -C ../for-angular diff --stat b618a724..HEAD -- src/gantt` reports only
  `src/gantt/components/gantt/gantt.component.spec.ts | 6 +++++-` (`+5 -1`): the close-detail test wraps the null
  assertion in `vi.waitFor` because the offcanvas emits `closeEvent` after the leave transition (320 ms fallback in
  jsdom). No component, utility, mapping, locale, detail, theme, story, directive or public-api behavior changed from
  the roadmap pin. The committed state at `de3acd1f` was inspected; the reference working tree is read-only.
- Dependency determination:
  - `@worktile/gantt` `^21.0.0` is an optional peer of for-angular and is Angular-exclusive: its package exports are
    Angular FESM entries and its peer dependencies are `@angular/*`; it has no framework-neutral core. The reference
    component imports `NgxGanttModule`, `GanttConfigService`, `GANTT_GLOBAL_CONFIG`, `GanttGroup`, `GanttI18nLocale`,
    `GanttViewType`, vendor event types and vendor locale tables.
  - `date-fns` 4 and `@date-fns/tz` 1 are reference locale peers (the pt table uses `date-fns/locale` `ptBR`);
    `html2canvas` 1.4 is referenced by the vendor's lazy print import (not used by this entry's contract).
  - POLICY P2 already maps `dhtmlx-gantt` for `@worktile/gantt`; for-react declares `dhtmlx-gantt` `^10.0.0` as a
    regular dependency and its current `src/gantt` wrapper uses it. No new vendor/substitution is proposed and no
    component/capability is excluded. The reference contract is ported onto the existing dhtmlx adapter; no
    `@worktile/gantt` import and no date-fns import enter `src/gantt`. The optional `date-fns`/`@date-fns/tz` peers in
    for-react stay declared and unused (no dependency edit).
- R28 reference paths inspected at `de3acd1f` (read-only):
  - `src/gantt/README.md` (111 lines; controlled contract, inputs/outputs, scales/markers/groups, projected templates,
    validation, detail model, vendor install notes)
  - `src/gantt/public-api.ts` (component, `ganttTheme`, 24 types, `GANTT_VIEW_SCALES`/`GANTT_DEPENDENCY_TYPES`, nine
    utils helpers, three template directives; mapping/locale internals stay private)
  - `src/gantt/directives/gantt-template.directives.ts` (three standalone directives mapping to `renderBar`,
    `renderTaskDetail`, `renderEmpty` in for-react)
  - `src/gantt/components/gantt/theme.ts` (501 lines): types, six-value `GanttViewScale` including `hour`,
    `GanttConfig<T>.group`, `GanttFieldMap<T>.group`, 11 issue codes, 35-slot `IGanttTheme`/`ganttTheme`
    (`root`, `toolbar`, `toolbarEdit`, `title`, `views`, `view`, `viewActive`, `viewInactive`, `state`, `loading`,
    `spinner`, `error`, `retry`, `empty`, `canvas`, `ssrPlaceholder`, `tableTitle`, `tableDot`, `tableRange`,
    `tableProgress`, `groupRow`, `groupTitle`, `groupCount`, `bar`, `barLabel`, `barDuration`, `barMilestone`,
    `barMilestoneDiamond`, `barMilestoneDate`, `issues`, `issue`, `detail`, `detailFields`, `help`, `srOnly`);
    only import is `import type { GanttGroup } from '@worktile/gantt'`
  - `src/gantt/components/gantt/gantt.utils.ts` (593 lines): nine public helpers (`ganttConfigFromFields`,
    `normalizeGanttDate`, `ganttDateOnly`, `toGanttDateRange`, `toGanttVendorDate`, `addGanttDays`,
    `startOfGanttDay`, `sameGanttInstant`, `ganttRangeLabel`, `ganttDurationParts`, `ganttBarTag`,
    `ganttBarTagSide`, `ganttDependencyType`, `validateGanttModel`; public-api exports nine, keeping the rest
    internal); impossible-date rejection, local midnight date-only, epoch seconds/ms, inclusive day/hour durations,
    localized range/tag/tag-side, stable issue ordering
  - `src/gantt/components/gantt/gantt-mapping.ts` (414 lines): vendor `GanttItem`/`GanttGroup` projection with
    `GANTT_UNGROUPED_GROUP_ID = 'dcf-gantt-ungrouped'`, parent tree when no group, flat grouped mode with
    first-appearance groups/group_id/groupCounts, dependency links fs/ff/ss/sf and cycle filtering, invalid-date rows,
    invalid-progress issues, milestone collapse, editability, padded timeline bounds, `ganttViewType`/`ganttViewScale`
  - `src/gantt/components/gantt/gantt.component.ts` (1468 lines): `DcfGanttComponent<T>` inputs/models (`config`
    required, `items`, `selectedId`, `readOnly` with `readonly` alias, `disabled`, `loading`, `error`, `viewType`,
    `start`, `end`, `showToolbar`, `draggable`, `selectable`, `showTodayLine`, `showTodayMarker`, `sideWidth`, label
    empty defaults, `showHelp`, `autoHeight`, `theme`, `instanceId`, `viewTypeLabels`, `className`, `uid`, `locale`,
    `refreshing`, `enableDarkMode`), eight outputs (`taskSelectedEvent`, `taskEditRequestedEvent`,
    `taskDateChangedEvent`, `taskDateChangeRejectedEvent`, `taskProgressChangedEvent`,
    `taskProgressChangeRejectedEvent`, `modelIssuesChangeEvent`, `retryRequestedEvent`), `handlers`/`events`,
    three content-child templates, methods `applyDateChange(taskId,start,end,mode='move'): boolean`,
    `setProgress(taskId,progress): boolean`, `requestTaskEdit(taskId): void`, validation ladders for date/progress,
    group/autoHeight metrics (header 36, row 32, border 2, 32rem/24rem cap), locale/dark/keyboard/announcement/focus
    behavior, detail host/model/definition/operation, bar/group/template contexts
  - `src/gantt/components/gantt/gantt.component.html` (353 lines): root `.dcf-gantt` region classes (`readonly`,
    `disabled`, `busy`, `today-marker-off`, `view-hour`), toolbar with six `ngx-decaf-button` scales and Edit button,
    loading/error/empty/canvas branches, SSR placeholder, task/date/progress side columns, bar marker/tag/milestone
    templates, group rows with caret/title/count, issues list, always-mounted `ngx-decaf-offcanvas` detail panel with
    `ngx-decaf-renderer` model/definition/operation plus detail template, help paragraph and polite live region
  - `src/gantt/components/gantt/gantt.component.scss` (217 lines) and `gantt-theme.scss` (101 lines): vendor internal
    styles, breakpoints/side table hide below sm, autoHeight, today underline/now line, bar fill 30% light/80% dark
    and resize frame, group caret, palette variables only
  - `src/gantt/components/gantt/gantt-locale.ts` (45 lines): `resolveGanttLocale(language)` for en/de/ja/ru/zh/
    zh-Hant/pt plus `GANTT_PT_LOCALE` (date-fns `ptBR`); fallback en-US
  - `src/gantt/components/gantt/gantt-task-detail.model.ts` (82 lines) and `.handler.ts` (177 lines):
    `GanttTaskDetailModel` decorated `@uimodel('ngx-decaf-crud-form', { buttons:{clear:false}, theme:{buttonsGrid:'hidden'} })`,
    `@uihandlers({ SubmitEvent: GanttTaskDetailHandler })`, `@model()`, `start`/`end` `ngx-decaf-date-picker` +
    `@uion Change`, `progress` `ngx-decaf-input` number 0-100 step 1, per-instance readonly `detailHost`;
    `ganttTaskDetailDefinition(model, milestone)` drops `end` for milestones; handler routes start/end/progress commits
    through host, writes `{ganttRejection: message}` validator on changed control, clears only that field, ignores
    missing host/unknown field/missing control, no-op `SubmitEvent`
  - specs: `gantt.utils.spec.ts` (8 cases / 175 lines), `gantt-mapping.spec.ts` (119 lines), `gantt-locale.spec.ts`
    (31 lines), `gantt-task-detail.spec.ts` (9 cases), `gantt.component.spec.ts` (2267 lines, 88 cases including
    theme/CSS/autoHeight/a11y cases and vendor-instant parameter cases)
  - stories: `gantt.stories.ts` (24 stories: Default, Empty, ReadOnly, Disabled, Loading, ErrorState, Milestones,
    Dependencies, DayScale, HourScale, GroupedRows, ReadOnlyAutoHeight, AutoHeightMaximum, ThemeAndHiddenHelp,
    TodayMarkerOff, CustomTemplates, TaskDetail, TaskDetailMilestone, TaskDetailReadOnly, TaskDetailRejected, Locales,
    CallerClasses, DarkMode, DarkModeTodayMarkerOff) and `gantt-verification.stories.ts` (Verification,
    VerificationReadOnly, VerificationDisabled, VerificationLoading, VerificationError)
  - component `README.md` (226 lines) and entry `README.md` (111 lines): contract details, dates, inputs, groups,
    outputs/methods, projected templates, bars/markers/duration, states/locale, styling/accessibility, detail model,
    validation, vendor notes
- for-react state inspected at base: `src/gantt/components/gantt/Gantt.tsx` (1773 lines, static `dhtmlx-gantt` import,
  `forwardRef`, aliases, old props/handle, five scales, hard-coded English, string `renderBar`, old detail panel),
  `gantt.types.ts` (928 lines, old types/locale/custom locale/grid columns), `gantt-mapping.ts` (510 lines, old
  flat dhtmlx mapping with no groups/hour), `gantt.css` (339 lines BEM), `src/gantt/{index.ts,public-api.ts,README.md}`
  (old 29-ish runtime exports), `tests/unit/gantt.spec.tsx`, `tests/unit/gantt-ssr.spec.tsx`,
  `tests/integration/gantt-demo.spec.tsx`, `demo/pages/GanttPage.tsx`; no gantt theme parity or packaging spec.
- Reused for-react pieces confirmed: `DecafRenderer`, `DecafCrudForm`, `DecafOffcanvas`, `DecafButton`, `DecafSpinner`,
  `DecafEmptyState`, `DecafDatePicker`, `DecafInputField`, `RgxEventHandler`, `RgxFormControl`, `RgxRenderingEngine`
  `getDecorators`/`registerComponent`, `useRgxBase`/`useTranslate`/`useCurrentLang`, `mergeTheme`/`ThemeOverride`,
  `ReactEngineKeys.DARK_PALETTE_CLASS`, 53 `component.gantt.*` keys in both catalogs.
- Inventory impact: `inventory.md:230-233` (`DcfGanttComponent` -> `DecafGantt`, three directives -> `renderBar`/
  `renderTaskDetail`/`renderEmpty`, R28) and `:290-294` (`gantt-locale.ts`, `gantt-mapping.ts` rewrite,
  `gantt-task-detail.handler.ts`, `gantt-task-detail.model.ts`, `gantt.utils.ts` create, R28) and `:453`
  (`gantt.types.ts` merge into theme/entry types) agree with this plan. The old `gantt.css` deletion, old
  `GANTT_LOCALES`/`ganttLinkType`/`GANTT_LINK_TYPES` public exports, old aliases and the new `gantt.vendor.css` are
  recorded in `REPORT.md` because the task allows only this spec folder and inventory is program-owned.
