# `@decaf-ts/for-react/gantt`

`DecafGantt` is the controlled Gantt timeline entry of `@decaf-ts/for-react`. It projects typed
host tasks through a `GanttConfig` onto the dhtmlx-gantt adapter (POLICY P2) and reports every
date, progress, selection and edit request to the host; task objects are never mutated by the
component.

## Install and import

The entry ships as the `./gantt` subpath. When the application uses the timeline, import the
component and the vendor stylesheet next to the dhtmlx timeline CSS:

```tsx
import { useRef } from "react";
import { DecafGantt, registerGanttComponents, type DecafGanttHandle, type GanttConfig } from "@decaf-ts/for-react/gantt";
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";
import "@decaf-ts/for-react/gantt/styles.css"; // or the source gantt.vendor.css in this repository
```

`registerGanttComponents()` explicitly registers `DecafGantt` as `ngx-decaf-gantt` (kind
`display`) for models that resolve the component by selector; importing the entry has no
registration side effect. `dhtmlx-gantt` is loaded lazily in a browser effect, never at import
time and never during server rendering.

## Usage

```tsx
interface Task { id: string; title: string; start: string; end: string; progress: number; }

const config: GanttConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  start: (task) => task.start,
  end: (task) => task.end,
  progress: (task) => task.progress,
};

function Timeline({ tasks }: { tasks: Task[] }) {
  const gantt = useRef<DecafGanttHandle>(null);
  return (
    <DecafGantt<Task>
      ref={gantt}
      items={tasks}
      config={config}
      selectedId={null}
      viewType="week"
      onTaskDateChanged={(event) => saveDates(event.taskId, event.current)}
      onTaskProgressChanged={(event) => saveProgress(event.taskId, event.current)}
      onSelectedIdChange={(id) => select(id)}
      onViewTypeChange={(scale) => setScale(scale)}
    />
  );
}
```

`items`, `selectedId`, `viewType`, `locale`, `refreshing` and `theme` are controlled props.
Selection and scale clicks emit `onSelectedIdChange`/`onViewTypeChange` and the matching
`node.emit` event; the host applies them. Until the host supplies updated `items`, the timeline
renders the original values.

## Public surface

The entry exports exactly fourteen runtime names: `DecafGantt`, `registerGanttComponents`,
`ganttTheme`, `GANTT_VIEW_SCALES` (day, week, month, quarter, year, hour), `GANTT_DEPENDENCY_TYPES`
(fs, ff, ss, sf), the nine pure helpers `ganttConfigFromFields`, `normalizeGanttDate`,
`ganttDateOnly`, `toGanttDateRange`, `addGanttDays`, `startOfGanttDay`, `sameGanttInstant`,
`ganttDependencyType` and `validateGanttModel`, plus the reference types and
`DecafGanttProps`/`DecafGanttHandle`. Mapping and locale modules are internal.

## Props, callbacks and handle

The component accepts the reference props and defaults: `config`, `items`, `selectedId`,
`readOnly` with the `readonly` alias, `disabled`, `loading`, `error`, `viewType`, `start`, `end`,
`showToolbar`, `draggable`, `selectable`, `showTodayLine`, `showTodayMarker`, `sideWidth`,
`label`, `emptyLabel`, `loadingLabel`, `retryLabel`, `taskColumnLabel`, `progressColumnLabel`,
`toolbarLabel`, `keyboardHelp`, `showHelp`, `autoHeight`, `theme`, `node`, `instanceId`,
`viewTypeLabels`, `className`, `uid`, `locale`, `refreshing`, `enableDarkMode`, the render props
`renderBar`, `renderTaskDetail`, `renderEmpty`, the eight upstream callbacks `onTaskSelected`,
`onTaskEditRequested`, `onTaskDateChanged`, `onTaskDateChangeRejected`,
`onTaskProgressChanged`, `onTaskProgressChangeRejected`, `onModelIssuesChange`,
`onRetryRequested`, and the controlled writes `onSelectedIdChange` and `onViewTypeChange`.

The `ref` handle exposes `applyDateChange(taskId, start, end, mode?)`, `setProgress(taskId,
progress)` and `requestTaskEdit(taskId)`. Each callback also emits its original node event name
(`taskSelectedEvent`, `taskEditRequestedEvent`, `taskDateChangedEvent`,
`taskDateChangeRejectedEvent`, `taskProgressChangedEvent`, `taskProgressChangeRejectedEvent`,
`modelIssuesChangeEvent`, `retryRequestedEvent`, `selectedIdChange`, `viewTypeChange`).

## Validation and controlled edits

Every edit routes through one validation path. Date changes reject in this order: `unknown-task`,
`readonly`/`disabled`, non-editable task (`disabled`), milestone resize (`milestone`), missing or
inverted dates (`invalid-date`), identical range (`unchanged`), predecessor/successor dependency
violations (`dependency-violation` with `dependencyId`), otherwise emit the accepted event with
`previous`, `current`, `reason` (`control`, `keyboard`, `drag`) and `mode` (`move`, `resize`).
Progress changes reject with `unknown-task`, `disabled`, `readonly`, `invalid-progress` (outside
0..1) and `unchanged` (tolerance 0.0001). No accepted callback fires on a refusal, and `items` is
never mutated. `validateGanttModel` reports eleven issue codes in stable order and
`onModelIssuesChange` publishes them.

## Groups, scales, markers and detail

`GanttConfig.group(task)` switches the timeline to flat grouped rows in first-appearance order
with a caret, title and count; tasks without a group join the translated ungrouped fallback. No
group accessor keeps the parent tree unchanged. The toolbar exposes six scales including `hour`
(time-of-day axis). `autoHeight` sizes the canvas from the 36 px header, 32 px visible rows
(collapsed branches excluded), the horizontal scrollbar and 2 px border, capped at 32rem (24rem
at or below 640 px). `showTodayMarker` toggles the today underline while keeping the tick text.

The detail panel is a non-modal offcanvas holding the library-owned decorated
`GanttTaskDetailModel` rendered through `DecafRenderer`/`DecafCrudForm` with translated start,
end and progress fields; milestones drop the end field and read-only/disabled boards render
values as text. Rejected detail commits render the translated rejection message in that field's
own error slot. `renderTaskDetail` projects after the built-in fields, `renderBar` returns a
React node rendered through a portal into the vendor bar host, and `renderEmpty` replaces the
default empty state. There is no HTML string sink.

## Styling and accessibility

`ganttTheme` owns 35 Tailwind slots and is merged one level with `theme`; an absent or
`undefined` override restores the default slot. `gantt.vendor.css` styles dhtmlx-internal DOM
with palette variables and `color-mix` only (no literal colors), maps dark palette tokens under
`.dcf-palette-dark`, keeps the 30% light / 80% dark progress fills, the dark resize frame,
forced-colors rules, the today/now markers, the group caret and the 32rem/24rem autoHeight caps.
The root region is named from `label`, described by the keyboard help (`showHelp` false moves it
to the `srOnly` slot) and exposes one polite live region with microtask announcements. Bars are
buttons with translated names, pressed/disabled state and `aria-keyshortcuts`; the toolbar is a
named roving-tabindex toolbar with `aria-pressed` scale controls. Keyboard: Enter/Space select,
E or double click edit, Escape close detail, Alt+Arrow move, Alt+Shift+Arrow resize, `[`/`]`
progress ±10%, toolbar ArrowLeft/ArrowRight move focus.

## Locale and registration

An empty `locale` follows the application language and updates on language change; an explicit
locale wins. The locale adapter maps en/de/ja/ru/zh/zh-Hant/pt onto bundled dhtmlx keys plus a
local Portuguese table without extra dependencies. Each component instance owns its vendor
locale state and never marks the vendor locale as the page language. Call `registerGanttComponents()`
during boot to expose `ngx-decaf-gantt`.

## Gotchas

- `items`, `selectedId`, `viewType`, `locale` and `refreshing` are controlled; update the props
  from the callbacks or the timeline keeps the previous values.
- The component never mutates host tasks; persist accepted events and pass the updated `items`.
- `dhtmlx-gantt` is loaded lazily and only in the browser; SSR renders the placeholder or empty
  state without vendor DOM.
- The detail form commits immediately on field change and consumes the implicit submit as a
  no-op; open it through `requestTaskEdit`, the `E` shortcut, double click or the toolbar Edit
  button.
- Old `Gantt`/`GanttComponent`/`RgxGantt` aliases, old grid-column props and the old BEM sheet are
  removed; migrate to `DecafGantt` and the vendor stylesheet.
