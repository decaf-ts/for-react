/**
 * Public surface of the `@decaf-ts/for-react/charts` subpath.
 *
 * Chart and curve-editing surfaces backed by ECharts, ApexCharts and the Cortex
 * compute engine. Install the optional peers of the families you use
 * (`echarts`, `apexcharts`, `@cortex-js/compute-engine`) before importing this
 * entry point.
 */
export {
  BarChart,
  BarChartComponent,
  BaseChart,
  ChartComponent,
  LineChart,
  LineChartComponent,
  PieChart,
  PieChartComponent,
  RgxBarChart,
  RgxChart,
  RgxLineChart,
  RgxPieChart,
  RgxScatterChart,
  ScatterChart,
  ScatterChartComponent,
} from "./components/BaseChart.js";
export type { BaseChartProps, ChartProps } from "./components/BaseChart.js";
export {
  ApexBarChart,
  ApexBarChartComponent,
  ApexChart,
  ApexChartComponent,
  ApexFunnelChart,
  ApexFunnelChartComponent,
  ApexHeatmapChart,
  ApexHeatmapChartComponent,
  ApexLineChart,
  ApexLineChartComponent,
  ApexPieChart,
  ApexPieChartComponent,
  ApexRadialChart,
  ApexRadialChartComponent,
  ApexRadarChart,
  ApexRadarChartComponent,
  ApexScatterChart,
  ApexScatterChartComponent,
  ApexTreemapChart,
  ApexTreemapChartComponent,
} from "./components/ApexChart.js";
export type {
  ApexChartConfigInput,
  ApexChartProps,
} from "./components/ApexChart.js";
export {
  apexChartTheme,
  chartTheme,
  APEX_GRID_FALLBACK,
  APEX_TEXT_FALLBACK_DARK,
  APEX_TEXT_FALLBACK_LIGHT,
} from "./components/theme.js";
export { resolveEChartColorToken } from "./echarts-theme.js";
export { curveEditorTheme } from "./curve-editor-theme.js";
export type {
  CurveEditorColorChain,
  CurveEditorPalette,
  ICurveEditorTheme,
} from "./curve-editor-theme.js";
export {
  CurveEditor,
  CurveEditorComponent,
  RgxCurveEditor,
} from "./components/CurveEditor.js";
export type {
  CurveEditorHandle,
  CurveEditorPointEvent,
  CurveEditorProps,
} from "./components/CurveEditor.js";
export { useECharts } from "./hooks/useECharts.js";
export type {
  UseEChartsOptions,
  UseEChartsResult,
} from "./hooks/useECharts.js";
export {
  curveToLatex,
  dataToPixel,
  evaluateCurve,
  formatLatexNumber,
  computeMonotoneTangents,
  pixelToData,
  polynomialLatex,
  sampleCurve,
  sortCurvePoints,
} from "./curve-interpolation.js";
export type {
  CurveInterpolation,
  CurvePixelPoint,
  CurvePlotRect,
  CurvePoint,
} from "./curve-interpolation.js";
export {
  BarChartConfigModel,
  CHART_CONFIG_DEFAULTS,
  CHART_CONFIG_MODELS,
  LineChartConfigModel,
  PieChartConfigModel,
  ScatterChartConfigModel,
  buildChartConfigModel,
  chartConfigModelFor,
  toPlainChartConfig,
} from "./chart-config.models.js";
export type { ChartConfigModelConstructor } from "./chart-config.models.js";
export {
  buildChartOption,
  chartCategories,
  chartRowValue,
  groupChartRows,
  normalizeChartConfig,
  seriesValues,
} from "./chart-options.js";
export {
  CHART_BACKGROUND_TOKEN_CHAIN,
  CHART_DARK_SERIES_TOKENS,
  CHART_GRID_TOKEN_CHAIN,
  CHART_LIGHT_SERIES_TOKENS,
  CHART_SERIES_SYMBOLS,
  CHART_TABLE_ROW_LIMIT,
  CHART_TEXT_TOKEN_CHAIN,
  CHART_TYPES,
} from "./chart.types.js";
export type {
  BarChartConfig,
  CartesianChartConfig,
  ChartConfig,
  ChartConfigInput,
  ChartDatasetSource,
  ChartRow,
  ChartType,
  IChartTheme,
  LineChartConfig,
  PieChartConfig,
  ScatterChartConfig,
} from "./chart.types.js";
export {
  APEX_CONFIG_DEFAULTS,
  ApexFunnelChartConfigModel,
  ApexHeatmapChartConfigModel,
  ApexPieChartConfigModel,
  ApexRadialChartConfigModel,
  ApexRadarChartConfigModel,
  ApexTreemapChartConfigModel,
  APEX_DEFAULT_TYPE,
  buildApexConfigModel,
  normalizeApexConfig,
} from "./apex-config.js";
export type {
  ApexChartConfig,
  ApexChartType,
  ApexFunnelChartConfig,
  ApexHeatmapChartConfig,
  ApexPieChartConfig,
  ApexRadialChartConfig,
  ApexRadarChartConfig,
  ApexTreemapChartConfig,
} from "./apex-config.js";
export {
  APEX_FONT_SIZE_FALLBACKS,
  APEX_LABEL_ROTATION_WIDTH,
  apexCompact,
  apexCycleColors,
  apexXAxisLabels,
  buildApexBarOptions,
  buildApexFunnelOptions,
  buildApexHeatmapOptions,
  buildApexLineOptions,
  buildApexOptions,
  buildApexPieOptions,
  buildApexRadialOptions,
  buildApexRadarOptions,
  buildApexScatterOptions,
  buildApexTreemapOptions,
} from "./apex-options.js";
export type {
  IApexAccessibilityLabels,
  IApexAccessibilityStrings,
  IApexAxisLabels,
  IApexFontSizes,
  IApexPalette,
} from "./apex-options.js";
export {
  VirtualDataset,
  VirtualDatasetView,
  applyVirtualDatasetQueryOptions,
  combineVirtualDatasetConditions,
  intersectVirtualDatasetProjection,
  isChartDatasetSource,
  isChartDatasetView,
  mergeVirtualDatasetQuery,
  normalizeVirtualDatasetQuery,
  toChartDatasetSource,
  toChartRows,
} from "./virtual-dataset.js";
export type {
  ChartDatasetBinding,
  ChartDatasetSourceProvider,
  ChartDatasetView,
  VirtualDatasetDescriptor,
  VirtualDatasetLoader,
  VirtualDatasetQuery,
} from "./virtual-dataset.js";
export { registerChartComponents } from "./register-charts.js";
