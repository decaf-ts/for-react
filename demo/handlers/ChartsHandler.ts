/**
 * @module app/handlers/ChartsHandler
 * @description Handler for the model-driven charts demo.
 * @summary React port of the for-angular `ChartsHandler`. The React engine calls handler members
 * bound to the node handle (AD-004): the render hook captures nodes by tag and seeds their
 * inputs, and the output callbacks update the chart, apex, curve and badge nodes through
 * `node.setInput`. Owns dataset synchronization, chart settings, error feedback and curve
 * control updates.
 */
import { OperationKeys } from "@decaf-ts/db-decorators";
import { defaultTranslateService, RgxEventHandler } from "../../src/lib";
import type { IRgxNode, IRgxRenderSession } from "../../src/lib/engine/interfaces.js";
import {
  curveToLatex,
  type BarChartConfig,
  type ChartConfig,
  type ChartRow,
  type ChartType,
  type CurveInterpolation,
  type CurvePoint,
  type LineChartConfig,
} from "../../src/charts";
import { CHARTS_INITIAL_POINTS, CHARTS_INITIAL_ROWS } from "../models/ChartsPageModel";

type ApexKind = "bar" | "line" | "pie" | "radar" | "radial";

const LABELS = {
  smooth: "chartsPage.smooth_label",
  area: "chartsPage.area_label",
  stack: "chartsPage.stack_label",
  legend: "chartsPage.legend_label",
  tooltip: "chartsPage.tooltip_label",
} as const;

function isFamily(value: unknown): value is ChartType {
  return value === "line" || value === "bar" || value === "pie" || value === "scatter";
}

function isInterpolation(value: unknown): value is CurveInterpolation {
  return value === "linear" || value === "monotonic";
}

function translate(key: string, params?: Record<string, unknown>): string {
  const value = defaultTranslateService.instant(key, params);
  if (value === key && key === "chartsPage.points_count") {
    return `${params?.["count"] ?? 0} control points`;
  }
  return String(value);
}

function nodeTag(node: IRgxNode): string {
  return String(node.tag ?? "");
}

function nodeClassName(node: IRgxNode): string {
  return String(node.props?.["className"] ?? "");
}

function nodesOf(node: IRgxNode): readonly IRgxNode[] {
  return ((node.session as IRgxRenderSession | undefined)?.nodes ?? []) as readonly IRgxNode[];
}

function apexKindOfTag(tag: string): ApexKind | undefined {
  const match = /^ngx-decaf-apex-(bar|line|pie|radar|radial)-chart$/.exec(tag);
  return match ? (match[1] as ApexKind) : undefined;
}

function clones<T>(rows: readonly T[]): T[] {
  return rows.map((row) => ({ ...(row as object) }) as T);
}

/**
 * @description Drives every state path used by the charts route.
 * @class ChartsHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/ChartsHandler
 */
export class ChartsHandler extends RgxEventHandler {
  /** @description Session owning the current statics; a new session resets the state. */
  static session?: IRgxRenderSession;
  /** @description Shared editable rows of the demo page. */
  static rows: ChartRow[] = [];
  /** @description Active ECharts family. */
  static family: ChartType = "line";
  /** @description Smooth option of the line chart. */
  static smooth = true;
  /** @description Area option of the line chart. */
  static area = false;
  /** @description Stack option of the bar chart. */
  static stack = false;
  /** @description Legend option shared by every chart. */
  static legend = true;
  /** @description Tooltip option shared by every chart. */
  static tooltip = true;
  /** @description Curve interpolation mode. */
  static interpolation: CurveInterpolation = "monotonic";
  /** @description Latest curve formula. */
  static formula = "";
  /** @description Current control points of the curve editor. */
  static points: CurvePoint[] = [];

  /**
   * @description Resets the static state for a fresh render tree.
   * @return {void}
   */
  private static reset(): void {
    ChartsHandler.rows = clones(CHARTS_INITIAL_ROWS);
    ChartsHandler.family = "line";
    ChartsHandler.smooth = true;
    ChartsHandler.area = false;
    ChartsHandler.stack = false;
    ChartsHandler.legend = true;
    ChartsHandler.tooltip = true;
    ChartsHandler.interpolation = "monotonic";
    ChartsHandler.points = clones(CHARTS_INITIAL_POINTS);
    ChartsHandler.formula = curveToLatex(ChartsHandler.points, ChartsHandler.interpolation);
  }

  /**
   * @description Captures a node by tag, resets state on a new session and seeds its inputs.
   * @param {unknown} component - Rendered node handle.
   * @return {Promise<void>} Resolves after seeding.
   */
  override async render(component: unknown): Promise<void> {
    const node = component as IRgxNode;
    if (!node || typeof node !== "object") return;
    const session = node.session as IRgxRenderSession | undefined;
    if (ChartsHandler.session !== session) {
      ChartsHandler.session = session;
      ChartsHandler.reset();
    }
    const tag = nodeTag(node);
    const props = node.props ?? {};
    if (tag === "ngx-decaf-editable-table") {
      const initial = clones(ChartsHandler.rows);
      node.setInput("rows", initial);
      ChartsHandler.syncCharts(nodesOf(node));
    } else if (tag === "app-chart-family") {
      node.setInput("family", ChartsHandler.family);
      node.setInput("data", ChartsHandler.rows);
      node.setInput("config", ChartsHandler.echartsConfig());
    } else if (apexKindOfTag(tag)) {
      const kind = apexKindOfTag(tag) as ApexKind;
      node.setInput("operation", OperationKeys.READ);
      node.setInput("data", ChartsHandler.rows);
      node.setInput("config", ChartsHandler.apexConfig(kind));
    } else if (tag === "ngx-decaf-curve-editor") {
      node.setInput("interpolation", ChartsHandler.interpolation);
      node.setInput("points", clones(ChartsHandler.points));
      ChartsHandler.syncPointsCount(nodesOf(node));
    } else if (tag === "app-chart-curve-controls") {
      node.setInput("interpolation", ChartsHandler.interpolation);
      node.setInput(
        "formula",
        ChartsHandler.formula ||
          curveToLatex(ChartsHandler.points, ChartsHandler.interpolation)
      );
      ChartsHandler.syncPointsCount(nodesOf(node));
    } else if (tag === "ngx-decaf-select" && props["label"] === "chartsPage.type_label") {
      node.setInput("value", ChartsHandler.family);
    } else if (tag === "app-chart-controls") {
      ChartsHandler.pushControls(node);
    } else if (tag === "ngx-decaf-badge") {
      // Error badges start empty; the chart error events fill them.
    }
    ChartsHandler.syncPointsCount(nodesOf(node));
  }

  /**
   * @description Applies the family select change.
   * @param {IRgxNode} node - Select node.
   * @param {{ value?: unknown }} event - Change detail.
   * @return {void}
   */
  changeEvent(node: IRgxNode, event?: { value?: unknown }): void {
    const value = event?.value;
    const valid = isFamily(value);
    ChartsHandler.family = valid ? value : "line";
    const nodes = nodesOf(node);
    for (const candidate of nodes) {
      const tag = nodeTag(candidate);
      if (tag === "app-chart-family") candidate.setInput("family", ChartsHandler.family);
      else if (tag === "app-chart-controls") candidate.setInput("family", ChartsHandler.family);
    }
    ChartsHandler.syncEchartsConfig(nodes);
    if (!valid) node.setInput("value", ChartsHandler.family);
  }

  /** @description Applies the smooth checkbox. */
  smoothChangedEvent(node: IRgxNode, event?: { value?: unknown }): void {
    ChartsHandler.handleCheckbox(node, LABELS.smooth, event?.value);
  }

  /** @description Applies the area checkbox. */
  areaChangedEvent(node: IRgxNode, event?: { value?: unknown }): void {
    ChartsHandler.handleCheckbox(node, LABELS.area, event?.value);
  }

  /** @description Applies the stack checkbox. */
  stackChangedEvent(node: IRgxNode, event?: { value?: unknown }): void {
    ChartsHandler.handleCheckbox(node, LABELS.stack, event?.value);
  }

  /** @description Applies the legend checkbox. */
  legendChangedEvent(node: IRgxNode, event?: { value?: unknown }): void {
    ChartsHandler.handleCheckbox(node, LABELS.legend, event?.value);
  }

  /** @description Applies the tooltip checkbox. */
  tooltipChangedEvent(node: IRgxNode, event?: { value?: unknown }): void {
    ChartsHandler.handleCheckbox(node, LABELS.tooltip, event?.value);
  }

  /** @description Synchronizes the shared rows after a cell edit. */
  cellEditEvent(
    node: IRgxNode,
    event?: { rowIndex?: number; row?: Record<string, unknown> }
  ): void {
    const index = Number(event?.rowIndex);
    if (!Number.isInteger(index) || index < 0 || !event?.row) return;
    ChartsHandler.rows = ChartsHandler.rows.map((row, rowIndex) =>
      rowIndex === index ? { ...(event.row as ChartRow) } : row
    );
    ChartsHandler.syncCharts(nodesOf(node));
  }

  /** @description Synchronizes the shared rows after a row is added. */
  rowAddedEvent(node: IRgxNode, event?: { rows?: Record<string, unknown>[] }): void {
    const rows = Array.isArray(event?.rows) ? (event?.rows as ChartRow[]) : [];
    ChartsHandler.rows = clones(rows);
    ChartsHandler.syncCharts(nodesOf(node));
  }

  /** @description Synchronizes the shared rows after a row is removed. */
  rowRemovedEvent(node: IRgxNode, event?: { rows?: Record<string, unknown>[] }): void {
    const rows = Array.isArray(event?.rows) ? (event?.rows as ChartRow[]) : [];
    ChartsHandler.rows = clones(rows);
    ChartsHandler.syncCharts(nodesOf(node));
  }

  /** @description Writes the chart error message (or clears it) on the matching badge. */
  chartErrorEvent(node: IRgxNode, error?: unknown): void {
    const tag = nodeTag(node);
    let marker: string;
    if (tag === "app-chart-family") marker = "dcf-charts-model-echarts-error";
    else {
      const kind = apexKindOfTag(tag);
      if (!kind) return;
      marker = `dcf-charts-model-apex-${kind}-error`;
    }
    const badge = nodesOf(node).find(
      (candidate) =>
        nodeTag(candidate) === "ngx-decaf-badge" &&
        nodeClassName(candidate).includes(marker)
    );
    badge?.setInput("content", error ? translate("chartsPage.chart_error") : "");
  }

  /** @description Records the curve control points after an edit and updates the count badge. */
  pointsChangedEvent(node: IRgxNode, points?: CurvePoint[]): void {
    if (!Array.isArray(points)) return;
    ChartsHandler.points = clones(points);
    node.setInput("points", points);
    ChartsHandler.syncPointsCount(nodesOf(node));
  }

  /** @description Records the curve formula and mirrors it into the controls input. */
  formulaChangedEvent(node: IRgxNode, latex?: unknown): void {
    ChartsHandler.formula = String(latex ?? "");
    const controls = nodesOf(node).find(
      (candidate) => nodeTag(candidate) === "app-chart-curve-controls"
    );
    controls?.setInput("formula", ChartsHandler.formula);
  }

  /** @description Applies the interpolation select change to the curve editor. */
  interpolationChangedEvent(node: IRgxNode, event?: { value?: unknown }): void {
    const value = event?.value;
    const next: CurveInterpolation = isInterpolation(value) ? value : "monotonic";
    ChartsHandler.interpolation = next;
    const nodes = nodesOf(node);
    for (const candidate of nodes) {
      const tag = nodeTag(candidate);
      if (tag === "ngx-decaf-curve-editor") candidate.setInput("interpolation", next);
      if (tag === "app-chart-curve-controls") candidate.setInput("interpolation", next);
    }
  }

  /** @description Applies the formula input change to the curve editor. */
  formulaInputEvent(node: IRgxNode, event?: { value?: unknown }): void {
    ChartsHandler.formula = String(event?.value ?? "");
    const curve = nodesOf(node).find(
      (candidate) => nodeTag(candidate) === "ngx-decaf-curve-editor"
    );
    curve?.setInput("formula", ChartsHandler.formula);
  }

  /**
   * @description Pushes every control value into a chart controls node.
   * @param {IRgxNode} controls - Controls node.
   * @return {void}
   */
  private static pushControls(controls: IRgxNode): void {
    controls.setInput("family", ChartsHandler.family);
    controls.setInput("smooth", ChartsHandler.smooth);
    controls.setInput("area", ChartsHandler.area);
    controls.setInput("stack", ChartsHandler.stack);
    controls.setInput("legend", ChartsHandler.legend);
    controls.setInput("tooltip", ChartsHandler.tooltip);
  }

  /**
   * @description Updates the rows on the family chart and every apex chart node.
   * @param {readonly IRgxNode[]} nodes - Session nodes.
   * @return {void}
   */
  private static syncCharts(nodes: readonly IRgxNode[]): void {
    const rows = ChartsHandler.rows;
    for (const node of nodes) {
      const tag = nodeTag(node);
      if (tag === "app-chart-family" || apexKindOfTag(tag)) {
        node.setInput("data", rows);
      }
    }
  }

  /**
   * @description Builds the ECharts configuration for the active family.
   * @return {ChartConfig} The chart configuration.
   */
  private static echartsConfig(): ChartConfig {
    const common = {
      seriesField: "series",
      legend: ChartsHandler.legend,
      tooltip: ChartsHandler.tooltip,
    };
    switch (ChartsHandler.family) {
      case "bar":
        return {
          ...common,
          xField: "category",
          yField: "value",
          stack: ChartsHandler.stack,
          horizontal: false,
        } as BarChartConfig;
      case "pie":
        return {
          nameField: "category",
          valueField: "value",
          radius: "62%",
          legend: ChartsHandler.legend,
          tooltip: ChartsHandler.tooltip,
        } as ChartConfig;
      case "scatter":
        return {
          ...common,
          xField: "value",
          yField: "weight",
          symbolSize: 14,
        } as ChartConfig;
      default:
        return {
          ...common,
          xField: "category",
          yField: "value",
          smooth: ChartsHandler.smooth,
          area: ChartsHandler.area,
        } as LineChartConfig;
    }
  }

  /**
   * @description Pushes the ECharts configuration to the family chart node.
   * @param {readonly IRgxNode[]} nodes - Session nodes.
   * @return {void}
   */
  private static syncEchartsConfig(nodes: readonly IRgxNode[]): void {
    const config = ChartsHandler.echartsConfig();
    for (const node of nodes) {
      if (nodeTag(node) === "app-chart-family") node.setInput("config", config);
    }
  }

  /**
   * @description Builds the Apex configuration of one chart kind.
   * @param {ApexKind} kind - Apex chart family.
   * @return {Record<string, unknown>} The configuration.
   */
  private static apexConfig(kind: ApexKind): Record<string, unknown> {
    const shared = { legend: ChartsHandler.legend, tooltip: ChartsHandler.tooltip };
    switch (kind) {
      case "line":
        return {
          ...shared,
          xField: "category",
          yField: "value",
          seriesField: "series",
          smooth: false,
          area: true,
        };
      case "pie":
        return { ...shared, nameField: "category", valueField: "value", donut: true };
      case "radar":
        return {
          ...shared,
          xField: "category",
          yField: "value",
          seriesField: "series",
          filled: true,
        };
      case "radial":
        return { ...shared, nameField: "category", valueField: "value", semi: false };
      default:
        return {
          ...shared,
          xField: "category",
          yField: "value",
          seriesField: "series",
          stack: ChartsHandler.stack,
          horizontal: false,
        };
    }
  }

  /**
   * @description Pushes each apex configuration to its chart node.
   * @param {readonly IRgxNode[]} nodes - Session nodes.
   * @return {void}
   */
  private static syncApexConfig(nodes: readonly IRgxNode[]): void {
    for (const node of nodes) {
      const kind = apexKindOfTag(nodeTag(node));
      if (kind) node.setInput("config", ChartsHandler.apexConfig(kind));
    }
  }

  /**
   * @description Applies one checkbox change and refreshes the chart configurations.
   * @param {IRgxNode} node - Emitting controls node.
   * @param {string} label - Control label key.
   * @param {unknown} value - Raw checkbox value.
   * @return {void}
   */
  private static handleCheckbox(node: IRgxNode, label: string, value: unknown): void {
    const checked = value === "true" || value === true;
    if (label === LABELS.smooth) ChartsHandler.smooth = checked;
    else if (label === LABELS.area) ChartsHandler.area = checked;
    else if (label === LABELS.stack) ChartsHandler.stack = checked;
    else if (label === LABELS.legend) ChartsHandler.legend = checked;
    else if (label === LABELS.tooltip) ChartsHandler.tooltip = checked;
    const nodes = nodesOf(node);
    for (const candidate of nodes) {
      if (nodeTag(candidate) === "app-chart-controls") {
        ChartsHandler.pushControls(candidate);
      }
    }
    ChartsHandler.syncEchartsConfig(nodes);
    ChartsHandler.syncApexConfig(nodes);
  }

  /**
   * @description Writes the translated control point count into the controls badge.
   * @param {readonly IRgxNode[]} nodes - Session nodes.
   * @return {void}
   */
  private static syncPointsCount(nodes: readonly IRgxNode[]): void {
    const count = ChartsHandler.points.length || CHARTS_INITIAL_POINTS.length;
    const text = translate("chartsPage.points_count", { count });
    for (const node of nodes) {
      if (nodeTag(node) === "app-chart-curve-controls") {
        node.setInput("pointsCount", text);
      }
    }
  }
}
