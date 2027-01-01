/**
 * @module app/handlers/GanttHandler
 * @description Handler for the gantt model route: view-scale select, selection/date/progress
 * commits and the last-event badge.
 * @summary Ported from `../for-angular/src/app/handlers/GanttHandler.ts`. The React engine calls
 * handler members bound to the node handle (AD-004): the render hook captures the select, the
 * chart and the badge, and the chart outputs update the captured nodes through `setInput`.
 */
import { RgxEventHandler } from "../../src/lib";
import type { GanttViewScale } from "../../src/gantt";

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  readonly props: Record<string, unknown>;
  setInput(key: string, value: unknown): void;
}

/** @description Demo task row. */
interface IGanttDemoTask {
  id: string;
  title: string;
  start: string;
  end: string;
  progress: number;
}

/** @description Task selection payload emitted by the chart. */
interface IGanttTaskSelectionEvent {
  readonly taskId: string;
}

/** @description Task date change payload emitted by the chart. */
interface IGanttTaskDateChangeEvent {
  readonly taskId: string;
  readonly current: { readonly startDate?: string; readonly endDate?: string };
}

/** @description Task progress change payload emitted by the chart. */
interface IGanttTaskProgressChangeEvent {
  readonly taskId: string;
  readonly current: number;
}

/**
 * @description Owns the gantt demo state and applies every chart event.
 * @class GanttHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/GanttHandler
 */
export class GanttHandler extends RgxEventHandler {
  /** @description View-scale select node captured by the render hook. */
  static select?: IRgxNodeHandle;
  /** @description Chart node captured by the render hook. */
  static chart?: IRgxNodeHandle;
  /** @description Last-event badge node captured by the render hook. */
  static badge?: IRgxNodeHandle;
  /** @description Task rows the chart renders; date and progress commits replace them. */
  static tasks: IGanttDemoTask[] = [];

  /**
   * @description Writes an event text into the badge.
   * @param {string} text - Badge text.
   * @return {void}
   */
  static report(text: string): void {
    GanttHandler.badge?.setInput("content", text);
  }

  /**
   * @description Applies a view scale to the chart.
   * @param {GanttViewScale} scale - Scale to apply.
   * @return {void}
   */
  static applyViewScale(scale: GanttViewScale): void {
    GanttHandler.chart?.setInput("viewType", scale);
    GanttHandler.report(`View: ${scale}`);
  }

  /**
   * @description Replaces the stored start/end dates of one task after a drag or resize.
   * @param {IGanttTaskDateChangeEvent} event - Date change reported by the chart.
   * @return {void}
   */
  static commitDates(event: IGanttTaskDateChangeEvent): void {
    GanttHandler.tasks = GanttHandler.tasks.map((task) =>
      task.id === event.taskId
        ? {
            ...task,
            start: event.current.startDate ?? task.start,
            end: event.current.endDate ?? task.end,
          }
        : task
    );
    GanttHandler.chart?.setInput("items", [...GanttHandler.tasks]);
    GanttHandler.report(`Moved ${event.taskId}`);
  }

  /**
   * @description Replaces the stored progress of one task.
   * @param {IGanttTaskProgressChangeEvent} event - Progress change reported by the chart.
   * @return {void}
   */
  static commitProgress(event: IGanttTaskProgressChangeEvent): void {
    GanttHandler.tasks = GanttHandler.tasks.map((task) =>
      task.id === event.taskId ? { ...task, progress: event.current } : task
    );
    GanttHandler.chart?.setInput("items", [...GanttHandler.tasks]);
    GanttHandler.report(
      `Progress ${event.taskId} → ${Math.round(event.current * 100)}%`
    );
  }

  /**
   * @description Captures the select, the chart and the badge by field name.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(component: unknown, name?: unknown): Promise<void> {
    const node = component as IRgxNodeHandle;
    if (name === "viewScale") {
      GanttHandler.select = node;
      return;
    }
    if (name === "lastEvent") {
      GanttHandler.badge = node;
      return;
    }
    if (name === "chart") {
      GanttHandler.chart = node;
      const items = node.props["items"];
      GanttHandler.tasks = Array.isArray(items)
        ? [...(items as IGanttDemoTask[])]
        : [];
    }
  }

  /**
   * @description Handles `changeEvent` on the view scale select.
   * @param {unknown} _component - Emitting node handle.
   * @param {{ value?: unknown }} [detail] - Change event detail.
   * @return {void}
   */
  changeEvent(_component: unknown, detail?: { value?: unknown }): void {
    void _component;
    if (typeof detail?.value === "string") {
      GanttHandler.applyViewScale(detail.value as GanttViewScale);
    }
  }

  /**
   * @description Handles the chart toolbar `viewTypeChange` output.
   * @param {unknown} _component - Emitting chart node handle.
   * @param {unknown} [scale] - Scale selected in the toolbar.
   * @return {void}
   */
  viewTypeChange(_component: unknown, scale?: unknown): void {
    void _component;
    if (typeof scale !== "string") return;
    GanttHandler.applyViewScale(scale as GanttViewScale);
    GanttHandler.select?.setInput("value", scale);
  }

  /**
   * @description Handles the chart `taskSelectedEvent`.
   * @param {unknown} _component - Emitting chart node handle.
   * @param {IGanttTaskSelectionEvent} [event] - Selection payload.
   * @return {void}
   */
  taskSelectedEvent(
    _component: unknown,
    event?: IGanttTaskSelectionEvent
  ): void {
    void _component;
    if (!event?.taskId) return;
    GanttHandler.chart?.setInput("selectedId", event.taskId);
    GanttHandler.report(`Selected ${event.taskId}`);
  }

  /**
   * @description Handles the chart `taskDateChangedEvent`.
   * @param {unknown} _component - Emitting chart node handle.
   * @param {IGanttTaskDateChangeEvent} [event] - Date change payload.
   * @return {void}
   */
  taskDateChangedEvent(
    _component: unknown,
    event?: IGanttTaskDateChangeEvent
  ): void {
    void _component;
    if (event?.taskId) GanttHandler.commitDates(event);
  }

  /**
   * @description Handles the chart `taskProgressChangedEvent`.
   * @param {unknown} _component - Emitting chart node handle.
   * @param {IGanttTaskProgressChangeEvent} [event] - Progress change payload.
   * @return {void}
   */
  taskProgressChangedEvent(
    _component: unknown,
    event?: IGanttTaskProgressChangeEvent
  ): void {
    void _component;
    if (event?.taskId) GanttHandler.commitProgress(event);
  }
}
