/**
 * @module app/models/GanttPageModel
 * @description Route model for the gantt demo: a controls section (view-scale select and
 * last-event badge) and the chart, rendered through the default page's renderer with no page
 * class. The host-owned commit pipeline lives in {@link GanttHandler}.
 * @summary Ported from `../for-angular/src/app/models/GanttPageModel.ts`.
 */
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";
import "../../src/gantt/gantt.vendor.css";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  HTML5InputTypes,
  uichild,
  uielement,
  uilayout,
  uilayoutprop,
  uion,
  uionrender,
} from "@decaf-ts/ui-decorators";
import type { GanttConfig, GanttViewScale } from "../../src/gantt";
import { GanttHandler } from "../handlers/GanttHandler";

/** @description Demo task row the config accessors read. */
interface IGanttDemoTask {
  id: string;
  title: string;
  start: string;
  end: string;
  progress: number;
  parentId?: string;
  dependencies?: string[];
  milestone?: boolean;
}

const DEFAULT_TASKS: IGanttDemoTask[] = [
  {
    id: "discovery",
    title: "Discovery and compatibility gate",
    start: "2026-10-05",
    end: "2026-10-09",
    progress: 1,
  },
  {
    id: "adapter",
    title: "Typed Gantt adapter",
    start: "2026-10-12",
    end: "2026-10-20",
    progress: 0.65,
    parentId: "discovery",
    dependencies: ["discovery"],
  },
  {
    id: "mapping",
    title: "Task and dependency mapping",
    start: "2026-10-14",
    end: "2026-10-23",
    progress: 0.4,
    parentId: "discovery",
    dependencies: ["adapter"],
  },
  {
    id: "theme",
    title: "Theme adapter and stylesheet isolation",
    start: "2026-10-21",
    end: "2026-10-27",
    progress: 0.2,
    dependencies: ["adapter"],
  },
  {
    id: "review",
    title: "Compatibility review",
    start: "2026-10-28",
    end: "2026-10-28",
    progress: 0,
    milestone: true,
    dependencies: ["mapping", "theme"],
  },
];

const GANTT_CONFIG: GanttConfig<IGanttDemoTask> = {
  id: (task) => task.id,
  title: (task) => task.title,
  start: (task) => task.start,
  end: (task) => task.end,
  progress: (task) => task.progress,
  parent: (task) => task.parentId,
  dependencies: (task) => task.dependencies,
  milestone: (task) => Boolean(task.milestone),
  editable: () => true,
  tooltip: (task) => `${task.title} (${task.progress * 100}%)`,
};

const VIEW_SCALES: GanttViewScale[] = ["day", "week", "month", "quarter", "year"];
const VIEW_SCALE_OPTIONS = VIEW_SCALES.map((scale) => ({
  value: scale,
  text: scale,
}));

/**
 * Controls section of the gantt route: the view-scale select and the last-event badge.
 * Options carry plain text values, so the select renders untranslatable.
 */
@uilayout("ngx-decaf-section", true)
@model()
export class GanttControlsModel extends Model {
  constructor(args: ModelArg<GanttPageModel> = {}) {
    super(args);
    this.viewScale = "week";
    this.lastEvent = "Ready";
  }

  @uielement("ngx-decaf-select", {
    label: "ganttPage.viewScale",
    type: HTML5InputTypes.SELECT,
    options: VIEW_SCALE_OPTIONS,
    translatable: false,
    className: "w-full md:w-[220px]",
  })
  @uion({ render: () => GanttHandler, changeEvent: () => GanttHandler })
  @uilayoutprop(4)
  viewScale!: string;

  @uielement("ngx-decaf-badge", {
    color: "light",
    size: "small",
    content: "Ready",
    className: "dcf-flex dcf-flex-right",
  })
  @uionrender(() => GanttHandler)
  @uilayoutprop("expand")
  lastEvent!: string;
}

/**
 * Root model for the gantt route.
 * A `@uichild` replaces its linked model's class props wholesale: the section props live here.
 */
@uilayout("ngx-decaf-section", true)
@model()
export class GanttPageModel extends Model {
  constructor(args: ModelArg<GanttPageModel> = {}) {
    super(args);
  }

  @uichild(GanttControlsModel.name, "ngx-decaf-section", {
    flexMode: true,
    framed: true,
    className: "w-full",
  })
  @uilayoutprop(1)
  controls?: GanttControlsModel;

  @uielement("ngx-decaf-gantt", {
    items: DEFAULT_TASKS,
    config: GANTT_CONFIG,
    selectedId: "adapter",
    readonly: false,
    disabled: false,
    loading: false,
    error: null,
    viewType: "week",
    showToolbar: true,
    draggable: true,
    selectable: true,
    showTodayLine: true,
  })
  @uion({
    render: () => GanttHandler,
    viewTypeChange: () => GanttHandler,
    taskSelectedEvent: () => GanttHandler,
    taskDateChangedEvent: () => GanttHandler,
    taskProgressChangedEvent: () => GanttHandler,
  })
  @uilayoutprop("full")
  chart?: GanttControlsModel;
}
