/**
 * @module module:for-react.charts.chart.types
 * @description Shared chart types for the `@decaf-ts/for-react/charts` entry point.
 * @summary Plain, framework-free types describing the supported ECharts chart
 * families, the per-type configuration shape and the dataset rows a chart can
 * render. Nothing in this module imports ECharts or React.
 */

import type { Model } from "@decaf-ts/decorator-validation";

/**
 * @description Chart families exposed by this entry point.
 * @summary Each value maps to a dedicated React chart component and a decorated
 * configuration model (see `chart-config.models.ts`).
 * @typedef ChartType
 * @memberOf module:for-react.charts.chart.types
 */
export type ChartType = "line" | "bar" | "pie" | "scatter";

/**
 * @description All chart families supported by the entry point.
 * @summary Runtime companion of {@link ChartType}, used by the demo family
 * switcher and by callers that need to iterate the supported families.
 * @memberOf module:for-react.charts.chart.types
 */
export const CHART_TYPES: readonly ChartType[] = [
  "line",
  "bar",
  "pie",
  "scatter",
];

/**
 * @description A single row rendered by a chart.
 * @summary Charts accept plain records or decaf model instances; the row
 * helpers normalise both into this shape.
 * @typedef ChartRow
 * @memberOf module:for-react.charts.chart.types
 */
export type ChartRow = Record<string, unknown>;

/**
 * @description Fields shared by every cartesian chart configuration.
 * @summary Line, bar and scatter configurations extend this shape; pie charts
 * use their own field set instead of an x/y axis.
 * @typedef CartesianChartConfig
 * @memberOf module:for-react.charts.chart.types
 */
export interface CartesianChartConfig {
  /** Optional chart title. */
  title?: string;
  /** Field used for the horizontal/category axis. */
  xField?: string;
  /** Field used for the value axis. */
  yField?: string;
  /** Optional field whose distinct values become one series each. */
  seriesField?: string;
  /** Whether the legend is rendered. */
  legend?: boolean;
  /** Whether the tooltip is rendered. */
  tooltip?: boolean;
}

/**
 * @description Configuration accepted by a line chart.
 * @summary Extends {@link CartesianChartConfig} with line-specific styling
 * flags (smoothing and area fill).
 * @typedef LineChartConfig
 * @memberOf module:for-react.charts.chart.types
 */
export interface LineChartConfig extends CartesianChartConfig {
  /** Render the line with monotone cubic smoothing. */
  smooth?: boolean;
  /** Fill the area below the line. */
  area?: boolean;
}

/**
 * @description Configuration accepted by a bar chart.
 * @summary Extends {@link CartesianChartConfig} with stacking and horizontal
 * orientation flags.
 * @typedef BarChartConfig
 * @memberOf module:for-react.charts.chart.types
 */
export interface BarChartConfig extends CartesianChartConfig {
  /** Stack series on top of each other. */
  stack?: boolean;
  /** Swap the category and value axes. */
  horizontal?: boolean;
}

/**
 * @description Configuration accepted by a scatter chart.
 * @summary Extends {@link CartesianChartConfig} with the rendered symbol size;
 * both axes are value axes (no category axis).
 * @typedef ScatterChartConfig
 * @memberOf module:for-react.charts.chart.types
 */
export interface ScatterChartConfig extends CartesianChartConfig {
  /** Rendered symbol size in pixels. */
  symbolSize?: number;
}

/**
 * @description Configuration accepted by a pie chart.
 * @summary Not a cartesian chart: instead of axis fields it maps the slice
 * name/value fields plus the ECharts radius expression.
 * @typedef PieChartConfig
 * @memberOf module:for-react.charts.chart.types
 */
export interface PieChartConfig {
  /** Optional chart title. */
  title?: string;
  /** Field used for slice names. */
  nameField?: string;
  /** Field used for slice values. */
  valueField?: string;
  /** ECharts radius expression (for example `'60%'`). */
  radius?: string;
  /** Whether the legend is rendered. */
  legend?: boolean;
  /** Whether the tooltip is rendered. */
  tooltip?: boolean;
}

/**
 * @description Union of every chart configuration.
 * @summary Accepting the union keeps the option builders and config models
 * family-agnostic at the call site.
 * @typedef ChartConfig
 * @memberOf module:for-react.charts.chart.types
 */
export type ChartConfig =
  LineChartConfig | BarChartConfig | PieChartConfig | ScatterChartConfig;

/**
 * @description Accepted value for the `config` prop.
 * @summary A plain configuration object, a decorated configuration model
 * instance, or nothing. Model instances are normalised to a plain object before
 * they are merged with chart defaults.
 * @typedef ChartConfigInput
 * @memberOf module:for-react.charts.chart.types
 */
export type ChartConfigInput = ChartConfig | Model | null | undefined;

/**
 * @description Serializable source produced from dataset rows.
 * @summary Mirrors the subset of the ECharts `dataset` option this entry point
 * needs without exposing ECharts types through the public API.
 * @typedef ChartDatasetSource
 * @memberOf module:for-react.charts.chart.types
 */
export interface ChartDatasetSource {
  /** Rows keyed by dimension name. */
  source: ChartRow[];
  /** Dimension names discovered on the first row. */
  dimensions: string[];
}

/**
 * @description Maximum number of rows included in the screen-reader table.
 * @const CHART_TABLE_ROW_LIMIT
 * @type {number}
 * @memberOf module:for-react.charts.chart.types
 */
export const CHART_TABLE_ROW_LIMIT = 200;

/**
 * @description Series palette chains used for chart series in light mode.
 * @summary Each entry is a two-step `--dcf-color-*` chain: the shade token first, its base token
 * second. The chart component reads the chain from the host computed style, the first token that
 * resolves wins, and the terminal `var(--dcf-color-…)` expression renders when none does.
 * @const CHART_LIGHT_SERIES_TOKENS
 * @type {ReadonlyArray<readonly [string, string]>}
 * @memberOf module:for-react.charts.chart.types
 */
export const CHART_LIGHT_SERIES_TOKENS = [
  ["--dcf-color-primary-shade", "--dcf-color-primary"],
  ["--dcf-color-secondary-shade", "--dcf-color-secondary"],
  ["--dcf-color-tertiary-shade", "--dcf-color-tertiary"],
  ["--dcf-color-danger-shade", "--dcf-color-danger"],
  ["--dcf-color-medium-shade", "--dcf-color-medium"],
] as const;

/**
 * @description Series palette chains used for chart series in dark mode.
 * @summary Each entry is a two-step `--dcf-color-*` chain: the base token first, its shade token
 * second; danger and warning use their own palette tokens. The terminal `var(--dcf-color-…)`
 * expression renders when no token resolves.
 * @const CHART_DARK_SERIES_TOKENS
 * @type {ReadonlyArray<readonly [string, string]>}
 * @memberOf module:for-react.charts.chart.types
 */
export const CHART_DARK_SERIES_TOKENS = [
  ["--dcf-color-primary", "--dcf-color-primary-shade"],
  ["--dcf-color-secondary", "--dcf-color-secondary-shade"],
  ["--dcf-color-tertiary", "--dcf-color-tertiary-shade"],
  ["--dcf-color-danger", "--dcf-color-danger-shade"],
  ["--dcf-color-warning", "--dcf-color-warning-shade"],
] as const;

/**
 * @description Token chain of the chart text channel.
 * @summary `--dcf-text-color` first, the terminal `--dcf-color-gray-9` palette token last.
 * @const CHART_TEXT_TOKEN_CHAIN
 * @type {readonly [string, string]}
 * @memberOf module:for-react.charts.chart.types
 */
export const CHART_TEXT_TOKEN_CHAIN = [
  "--dcf-text-color",
  "--dcf-color-gray-9",
] as const;

/**
 * @description Token chain of the chart background channel.
 * @summary `--dcf-background-color` first, the terminal `--dcf-color-gray-1` palette token last.
 * @const CHART_BACKGROUND_TOKEN_CHAIN
 * @type {readonly [string, string]}
 * @memberOf module:for-react.charts.chart.types
 */
export const CHART_BACKGROUND_TOKEN_CHAIN = [
  "--dcf-background-color",
  "--dcf-color-gray-1",
] as const;

/**
 * @description Token chain of the chart grid and split-line channel.
 * @summary `--dcf-border-color` first, the terminal `--dcf-color-gray-2` palette token last.
 * @const CHART_GRID_TOKEN_CHAIN
 * @type {readonly [string, string]}
 * @memberOf module:for-react.charts.chart.types
 */
export const CHART_GRID_TOKEN_CHAIN = [
  "--dcf-border-color",
  "--dcf-color-gray-2",
] as const;

/** Distinct chart symbols used to supplement series colour in dense and forced-color views. */
export const CHART_SERIES_SYMBOLS = [
  "circle",
  "rect",
  "roundRect",
  "triangle",
  "diamond",
  "pin",
  "arrow",
] as const;

/**
 * @description Tailwind class slots rendered by the chart components.
 * @summary Seven slots shared by the ECharts and ApexCharts chart families: the root container,
 * the configuration form container, the canvas element, the visually hidden data table wrapper,
 * the table itself, its caption and the empty-state text.
 * @interface IChartTheme
 * @memberOf module:for-react.charts.chart.types
 */
export interface IChartTheme {
  /** Root container classes, joined with caller classes. */
  readonly root: string;
  /** Container of the configuration renderer form. */
  readonly form: string;
  /** Chart canvas element classes. */
  readonly canvas: string;
  /** Visually hidden wrapper of the accessible data table. */
  readonly tableWrapper: string;
  /** Accessible data table classes. */
  readonly table: string;
  /** Accessible table caption classes. */
  readonly caption: string;
  /** Empty-state classes shown after a completed empty or failed load. */
  readonly emptyText: string;
}
