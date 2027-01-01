# `DecafGantt`

`DecafGantt` (`ngx-decaf-gantt`) is the controlled Gantt timeline over the dhtmlx-gantt
adapter. The host owns task data and persistence; the component projects tasks through
`GanttConfig`, validates them with `validateGanttModel` and never mutates host records.

## Basic use

```tsx
import { DecafGantt, type GanttConfig } from "@decaf-ts/for-react/gantt";

const config: GanttConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  start: (task) => task.start,
  end: (task) => task.end,
};

<DecafGantt<Task> items={tasks} config={config} viewType="week" onTaskDateChanged={saveDates} />
```

Import the vendor stylesheet (`dhtmlx-gantt/codebase/dhtmlxgantt.css`) and
`gantt.vendor.css` (shipped as `./gantt/styles.css`). `dhtmlx-gantt` is loaded lazily in a
browser effect; SSR renders a placeholder or the empty state.

## Props and controlled contract

Required `config`; defaults `items=[]`, `selectedId=null`, `readOnly=false` (alias `readonly`),
`disabled=false`, `loading=false`, `error=null`, `viewType='week'`, `start=null`, `end=null`,
`showToolbar=true`, `draggable=true`, `selectable=true`, `showTodayLine=true`,
`showTodayMarker=true`, `sideWidth=280`, empty label/help/label props, `showHelp=true`,
`autoHeight=false`, `theme`, `node`, `instanceId=null`, `viewTypeLabels={}`, `className=''`,
`uid` (stable sanitized `useId` fallback), `locale=''`, `refreshing=false`,
`enableDarkMode=true`, render props `renderBar`/`renderTaskDetail`/`renderEmpty`, the eight
upstream callbacks and `onSelectedIdChange`/`onViewTypeChange`.

`items`, `selectedId`, `viewType`, `locale`, `refreshing` and `theme` are controlled. Selecting a
bar or a scale emits the callback plus `node.emit('selectedIdChange'|'viewTypeChange')`; the host
applies them. Every upstream callback also emits its original node event name. The `ref` handle
exposes `applyDateChange`, `setProgress` and `requestTaskEdit`.

## Dates and validation

Task dates accept `Date`, epoch seconds or milliseconds, `yyyy-MM-dd` (local midnight) and
parseable strings; impossible calendar dates are rejected. `applyDateChange` rejects in order:
`unknown-task`, `readonly`/`disabled`, non-editable task (`disabled`), milestone resize
(`milestone`), missing/inverted dates (`invalid-date`), identical range (`unchanged`),
dependency violations in both directions (`dependency-violation` with `dependencyId`); otherwise
it emits `onTaskDateChanged` with `previous`/`current`, reason (`control`, `keyboard`, `drag`) and
mode (`move`, `resize`). `setProgress` rejects `unknown-task`, `disabled`, `readonly`,
`invalid-progress` outside 0..1 and `unchanged` (tolerance 0.0001). Keyboard stepping clamps and
rounds to tenths. Rejections emit only the rejection callback and never the accepted one.

## Groups, scales, markers and layout

`config.group(task)` switches to flat grouped rows in first-appearance order, each with a
caret, title and task count; ungrouped tasks join the translated fallback group. With no group
declared the parent tree is unchanged. Parent rows keep their own bar dates with an inclusive
end day (the same range the Angular timeline draws). The toolbar offers day, week, month,
quarter, year and hour scales with Angular-aligned header rows and column widths: day 35 px
(week period row), week 280 px (year over ordinal week), month 280 px (quarter over month),
quarter 500 px (year over `yyyy Qn`), year 480 px and hour 80 px (day over `HH:mm`). The active
scale aligns the timeline range to the same boundaries the Angular view uses (week for
hour/day/week, quarter for month, year for quarter/year) and starts un-scrolled. `autoHeight`
computes the canvas height from the 36 px header, 32 px visible rows
(collapsed branches excluded), horizontal scrollbar and 2 px border, capped at 32rem (24rem at
or below 640 px). `showTodayMarker` hides the today underline without hiding the tick text;
`showTodayLine` toggles the today cell line. Below 640 px the vendor side grid is hidden.

## Task detail, render props and theming

The always-mounted non-modal `DecafOffcanvas` (right, slide, no overlay, Escape handled by the
gantt) hosts the built-in `GanttTaskDetailModel` rendered through `DecafRenderer`/`DecafCrudForm`:
translated start/end date pickers and a number progress input, no clear or submit action; a
milestone drops the `end` field; read-only/disabled boards render values as text. Detail commits
route through the same validation path; a rejection renders `component.gantt.detail_rejected`
in the changed field's own error slot. `renderTaskDetail` renders after the built-in fields.
`renderBar` returns a React node rendered through a portal into the vendor bar host (never an
HTML string); `renderEmpty` replaces the default `DecafEmptyState`.

`ganttTheme` provides 35 slots (`root` … `srOnly`); `theme` overrides slots one level deep and
`undefined` restores defaults. `gantt.vendor.css` is palette-only (token variables and
`color-mix`, no literal colors), maps dark palette tokens under `.dcf-palette-dark`, keeps the
30% light / 80% dark progress fills and the dark resize frame, forced-colors rules, today/now
markers and group caret. Typography stays on the derived scale and scale states use one border,
background and text colour utility per variant.

## Accessibility and locale

The root is a named region described by the keyboard help; `showHelp=false` moves the help to
the `srOnly` slot and keeps `aria-describedby`. The toolbar is a named roving-tabindex toolbar
with `aria-pressed`; bars are buttons with translated `aria-label`, `aria-pressed`,
`aria-disabled`, `aria-keyshortcuts` and a visible focus outline. Keys: Enter/Space select, E
edit, Escape close detail, Alt+Arrow move, Alt+Shift+Arrow resize, `[`/`]` progress, toolbar
ArrowLeft/ArrowRight move focus. Loading is a status, errors are alerts, there is one polite
live region with microtask announcements, warnings have a translated list name, and focus moves
into the detail on open and returns to the bar on close. An empty `locale` follows the app
language (en/de/ja/ru/zh/zh-Hant/pt with English fallback, Portuguese local table); an explicit
locale wins; each instance keeps separate vendor locale state and never sets `lang`.

## Registration

The entry exports `registerGanttComponents()`, which registers `ngx-decaf-gantt` as a display
component idempotently; importing the entry does not register it.

## Gotchas

`registerGanttComponents()` registers `ngx-decaf-gantt` as `DecafGantt` with kind `display`;
importing the entry does not register it. The component uses `useId` (no random ids), has no
`forwardRef`, is StrictMode and SSR safe, and emits the reference node event names.

- Old `Gantt`, `GanttComponent`, `RgxGantt`, `GanttHandle`, `GanttProps`, `GANTT_LOCALES`,
  `GANTT_LINK_TYPES`, `buildGanttMapping`, `ganttLinkType` and `ganttScales` exports and the old
  BEM stylesheet are removed; migrate callers to `DecafGantt`, `DecafGanttHandle`,
  `DecafGanttProps` and `gantt.vendor.css`.
- `selectedId` and `viewType` do not self-mutate; apply the callbacks in the host.
- The detail fields commit immediately; an implicit Enter is consumed as a no-op.
- Drag and keyboard edits are validated and reported; the timeline resets to host data until
  the host updates `items`.
