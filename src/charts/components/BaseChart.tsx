/**
 * @module module:for-react.charts.components.BaseChart
 * @description CRD-aware ECharts host shared by every chart family.
 * @summary `READ` renders the ECharts canvas from the resolved dataset rows.
 * `CREATE`/`UPDATE` additionally render the family's decorated configuration
 * model through the React rendering engine; submitting that form applies the
 * configuration and re-renders the chart. Each family is a thin wrapper that
 * only pins the chart type and the `ngx-decaf-<type>-chart` registry key.
 * The chart owns palette-aware rendering (per-axis text/grid colours, series
 * palette, dark-contrast series and patterned dark/forced-colors series,
 * reduced motion) and the accessible alternative (labelled canvas with
 * `aria-details`, capped screen-reader table, live status region and empty
 * state) matching the for-angular `DcfChartComponent`.
 */

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import type { EChartsOption } from "echarts";
import type {
  IBaseCustomEvent,
  ICrudFormEvent,
  IRgxNode,
} from "../../lib/engine/interfaces.js";
import { DecafEmptyState } from "../../lib/components/empty-state/DecafEmptyState.js";
import { DecafRenderer } from "../../lib/components/renderer/DecafRenderer.js";
import { useRgxBase } from "../../lib/hooks/useRgxBase.js";
import { useCurrentLang, useTranslate } from "../../lib/services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../lib/utils/helpers.js";
import {
  buildChartConfigModel,
  toPlainChartConfig,
} from "../chart-config.models.js";
import { buildChartOption, normalizeChartConfig } from "../chart-options.js";
import type {
  ChartConfig,
  ChartConfigInput,
  ChartRow,
  ChartType,
  IChartTheme,
} from "../chart.types.js";
import {
  CHART_BACKGROUND_TOKEN_CHAIN,
  CHART_DARK_SERIES_TOKENS,
  CHART_GRID_TOKEN_CHAIN,
  CHART_LIGHT_SERIES_TOKENS,
  CHART_SERIES_SYMBOLS,
  CHART_TABLE_ROW_LIMIT,
  CHART_TEXT_TOKEN_CHAIN,
} from "../chart.types.js";
import { resolveEChartColorToken } from "../echarts-theme.js";
import { useECharts } from "../hooks/useECharts.js";
import {
  isChartDatasetSource,
  toChartRows,
  type ChartDatasetBinding,
  type VirtualDatasetQuery,
} from "../virtual-dataset.js";
import { chartTheme } from "./theme.js";

/**
 * @description Props accepted by the chart components.
 * @summary Every prop is optional: the component falls back to the family
 * defaults, an empty dataset and `READ` operation. Dataset loading and option
 * building are memoised, and `data` takes precedence over `dataset`.
 * @interface BaseChartProps
 * @property {Array.<unknown>} [data] - Direct rows; takes precedence over `dataset`.
 * @memberOf module:for-react.charts.components.BaseChart
 */
export interface BaseChartProps {
  /** Engine node handle; enables `chartErrorEvent`/`configChangedEvent` emission. */
  node?: IRgxNode;
  /** CRD operation. `READ` renders the chart; `CREATE`/`UPDATE` add the config form. */
  operation?: CrudOperations;
  /** Plain chart configuration or a decorated configuration model instance. */
  config?: ChartConfigInput;
  /** Query source to sub-query from, or an already narrowed dataset view. */
  dataset?: ChartDatasetBinding;
  /** Sub-query applied when `dataset` exposes `subQuery`. */
  datasetQuery?: VirtualDatasetQuery;
  data?: readonly unknown[];
  /** Canvas height in pixels (number) or any CSS height (string). */
  height?: number | string;
  /** Accessible label override for the rendered chart. */
  ariaLabel?: string;
  /** Component name reported through submit events. */
  componentName?: string;
  /** Extra class names applied to the wrapper. */
  className?: string;
  /** Locale identifier retained for component parity. */
  locale?: string;
  /** Stable identifier for this component instance; defaults to a generated React id. */
  uid?: string;
  /** Gates the theme token lookup and dark palette detection; default `true`. */
  enableDarkMode?: boolean;
  /** Consumer theme override merged one level deep over {@link chartTheme}. */
  theme?: ThemeOverride<IChartTheme>;
  /** Whether the host marks the chart busy (loading state). */
  refreshing?: boolean;
  /** Handler callbacks accepted for rendering-engine parity. */
  handlers?: Record<string, UIFunctionLike>;
  /** Event callbacks accepted for rendering-engine parity. */
  events?: Record<string, UIFunctionLike>;
  /** Effective configuration after a submitted create/update form. */
  onConfigChanged?: (config: ChartConfig) => void;
  /** Dataset loading or rendering failures. */
  onChartError?: (error: unknown) => void;
  /** Mirrors the Angular `submitEvent` emitter. */
  onSubmitEvent?: (config: ChartConfig, componentName: string) => void;
  /** Mirrors the Angular `listenEvent` emitter for non-submit child events. */
  onListenEvent?: (event: IBaseCustomEvent | ICrudFormEvent) => void;
}

function componentNameFor(type: ChartType): string {
  return `ngx-decaf-${type}-chart`;
}

function isEditingOperation(operation: CrudOperations): boolean {
  return (
    operation === OperationKeys.CREATE || operation === OperationKeys.UPDATE
  );
}

function coerceConfig(type: ChartType, data: unknown): ChartConfig {
  const plain = toPlainChartConfig(data as ChartConfigInput);
  if (type === "scatter" && plain && typeof plain === "object") {
    const symbolSize = (plain as Record<string, unknown>).symbolSize;
    if (typeof symbolSize === "string" && symbolSize.trim() !== "") {
      const parsed = Number(symbolSize);
      if (Number.isFinite(parsed)) {
        (plain as Record<string, unknown>).symbolSize = parsed;
      }
    }
  }
  return plain;
}

/**
 * @description Formats a data cell for the accessible table.
 * @param {unknown} value - Cell value.
 * @return {string} Rendered text.
 * @memberOf module:for-react.charts.components.BaseChart
 */
function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

/**
 * @description Lightens a palette color only as much as needed to meet the chart contrast target.
 * @param {string} color - Foreground color.
 * @param {string} background - Background color.
 * @param {number} minimum - Minimum contrast ratio.
 * @return {string} The original color or a lightened hex.
 * @memberOf module:for-react.charts.components.BaseChart
 */
function ensureContrast(
  color: string,
  background: string,
  minimum: number
): string {
  const parse = (value: string): number[] | undefined => {
    const match = /^#([\da-f]{6})$/i.exec(value);
    return match
      ? [0, 2, 4].map((index) =>
          Number.parseInt(match[1].slice(index, index + 2), 16)
        )
      : undefined;
  };
  const foreground = parse(color);
  const backdrop = parse(background);
  if (!foreground || !backdrop) return color;
  const luminance = (rgb: number[]): number => {
    const [red, green, blue] = rgb.map((value) => {
      const channel = value / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const contrast = (rgb: number[]): number => {
    const values = [luminance(rgb), luminance(backdrop)].sort(
      (left, right) => right - left
    );
    return ((values[0] ?? 0) + 0.05) / ((values[1] ?? 0) + 0.05);
  };
  if (contrast(foreground) >= minimum) return color;
  let low = 0;
  let high = 1;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const amount = (low + high) / 2;
    const candidate = foreground.map((channel) =>
      Math.round(channel + (255 - channel) * amount)
    );
    if (contrast(candidate) >= minimum) high = amount;
    else low = amount;
  }
  return `#${foreground
    .map((channel) =>
      Math.round(channel + (255 - channel) * high)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

interface ChartPaletteContext {
  style: { getPropertyValue(name: string): string } | null;
  dark: boolean;
  forcedColors: boolean;
  motionReduced: boolean;
}

/**
 * @description Adds palette tokens and reduced-motion behavior to the pure chart option.
 * @summary Mirrors the for-angular `paletteOption`: every colour channel walks its
 * `--dcf-color-*` token chain through {@link resolveEChartColorToken}; the dark palette class and
 * the dark series table follow `enableDarkMode`; forced-colors keeps the system colour keywords
 * and gives every series a distinct dash, symbol and decal; dark mode patterns the series to keep
 * neighbours distinguishable.
 * @param {Record<string, unknown>} option - Pure option built from configuration and rows.
 * @param {ChartPaletteContext} context - Computed style and media preference state.
 * @return {EChartsOption} The option with the palette channels applied.
 * @memberOf module:for-react.charts.components.BaseChart
 */
function applyChartPalette(
  option: Record<string, unknown>,
  context: ChartPaletteContext
): EChartsOption {
  const { style, dark, forcedColors, motionReduced } = context;
  const token = (chain: readonly string[]): string =>
    resolveEChartColorToken(style, chain);
  const text = forcedColors ? "CanvasText" : token(CHART_TEXT_TOKEN_CHAIN);
  const background = forcedColors
    ? "Canvas"
    : token(CHART_BACKGROUND_TOKEN_CHAIN);
  const grid = forcedColors ? "GrayText" : token(CHART_GRID_TOKEN_CHAIN);
  const axis = {
    axisLabel: { color: text },
    axisLine: { lineStyle: { color: text } },
    splitLine: { lineStyle: { color: grid } },
  };
  const base: Record<string, unknown> = { ...option };
  for (const axisName of ["xAxis", "yAxis"]) {
    const current = base[axisName];
    if (current && !Array.isArray(current))
      base[axisName] = { ...(current as object), ...axis };
  }
  const colors = forcedColors
    ? Array.from({ length: 5 }, () => "CanvasText")
    : (dark ? CHART_DARK_SERIES_TOKENS : CHART_LIGHT_SERIES_TOKENS).map(
        (chain) => {
          const color = token(chain);
          return dark ? ensureContrast(color, background, 3) : color;
        }
      );
  const series = Array.isArray(base["series"])
    ? (base["series"] as Record<string, unknown>[])
    : [];
  const patternedSeries = series.map((item, index) => {
    if (!dark && !forcedColors) return item;
    const symbol = CHART_SERIES_SYMBOLS[index % CHART_SERIES_SYMBOLS.length];
    const dash = [8, 2, index + 1, 2];
    return {
      ...item,
      lineStyle: {
        ...((item["lineStyle"] as object | undefined) ?? {}),
        type: dash,
      },
      symbol,
      showSymbol: true,
      itemStyle: {
        ...((item["itemStyle"] as object | undefined) ?? {}),
        decal: {
          color: forcedColors ? "Canvas" : background,
          symbol,
          dashArrayX: [8, index + 1],
          dashArrayY: [index + 1, 2],
          rotation: Math.PI / 4,
        },
      },
      ...(item["type"] === "pie" && Array.isArray(item["data"])
        ? {
            data: (item["data"] as Record<string, unknown>[]).map(
              (point, pointIndex) => {
                const sliceSymbol =
                  CHART_SERIES_SYMBOLS[
                    pointIndex % CHART_SERIES_SYMBOLS.length
                  ];
                return {
                  ...point,
                  itemStyle: {
                    ...((point["itemStyle"] as object | undefined) ?? {}),
                    color: colors[pointIndex % colors.length],
                    decal: {
                      color: forcedColors ? "Canvas" : background,
                      symbol: sliceSymbol,
                      dashArrayX: [8, pointIndex + 1],
                      dashArrayY: [pointIndex + 1, 2],
                      rotation: Math.PI / 4,
                    },
                  },
                };
              }
            ),
          }
        : {}),
    };
  });
  return {
    ...base,
    animation: !motionReduced,
    backgroundColor: background,
    color: colors,
    series: patternedSeries,
    aria: forcedColors
      ? {
          ...((base["aria"] as object | undefined) ?? {}),
          decal: { show: true },
        }
      : base["aria"],
    legend: base["legend"]
      ? { ...(base["legend"] as object), textStyle: { color: text } }
      : undefined,
    textStyle: {
      ...((base["textStyle"] as object | undefined) ?? {}),
      color: text,
    },
    title: base["title"]
      ? { ...(base["title"] as object), textStyle: { color: text } }
      : undefined,
  } as EChartsOption;
}

/**
 * @description Public props of the exposed chart components.
 * @summary {@link BaseChartProps} without `componentName`, which the factory
 * derives from the chart family so each component reports its own registry key.
 * @typedef ChartProps
 * @memberOf module:for-react.charts.components.BaseChart
 */
export type ChartProps = Omit<BaseChartProps, "componentName">;

function createChartComponent(type: ChartType) {
  const Chart: React.FC<ChartProps> = ({
    node,
    operation = OperationKeys.READ,
    config,
    dataset,
    datasetQuery,
    data,
    height = 320,
    ariaLabel,
    className,
    locale,
    uid,
    enableDarkMode = true,
    theme,
    refreshing: refreshingProp,
    onConfigChanged,
    onChartError,
    onSubmitEvent,
    onListenEvent,
  }) => {
    const componentName = componentNameFor(type);
    const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const resolvedUid = uid ?? `dcf-chart-${generatedUid}`;
    const base = useRgxBase({ node, enableDarkMode, locale });
    const translate = useTranslate();
    const lang = useCurrentLang();
    const resolvedTheme = mergeTheme<IChartTheme>(chartTheme, theme);

    const [rows, setRows] = useState<ChartRow[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formConfig, setFormConfig] = useState<ChartConfig | null>(null);
    const [paletteTick, setPaletteTick] = useState(0);
    const loadToken = useRef(0);
    const previousConfig = useRef(config);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const onChartErrorRef = useRef(onChartError);
    onChartErrorRef.current = onChartError;

    const reportError = useCallback(
      (error: unknown): void => {
        onChartErrorRef.current?.(error);
        node?.emit("chartErrorEvent", error);
      },
      [node]
    );

    useEffect(() => {
      if (previousConfig.current === config) return;
      previousConfig.current = config;
      setFormConfig(null);
    }, [config]);

    useEffect(() => {
      // One post-mount tick so the resolved option reads the host computed style.
      setPaletteTick((tick) => tick + 1);
      if (
        typeof window === "undefined" ||
        typeof window.matchMedia !== "function"
      ) {
        return;
      }
      const queries = [
        window.matchMedia("(prefers-reduced-motion: reduce)"),
        window.matchMedia("(forced-colors: active)"),
      ];
      const handleChange = (): void => setPaletteTick((tick) => tick + 1);
      for (const query of queries)
        query.addEventListener?.("change", handleChange);
      return () => {
        for (const query of queries)
          query.removeEventListener?.("change", handleChange);
      };
    }, []);

    const effectiveConfig = formConfig ?? config;

    const resolvedConfig = useMemo(
      () => normalizeChartConfig(type, effectiveConfig),
      [effectiveConfig]
    );

    useEffect(() => {
      const token = ++loadToken.current;
      let cancelled = false;
      setLoadFailed(false);
      setLoading(true);

      const resolveRows = async (): Promise<readonly unknown[]> => {
        if (data !== undefined) return data;
        if (!dataset) return [];
        if (isChartDatasetSource(dataset)) {
          return await dataset.subQuery(datasetQuery).execute();
        }
        return await dataset.execute();
      };

      resolveRows()
        .then((next) => {
          if (cancelled || token !== loadToken.current) return;
          setRows(toChartRows(next));
          setLoaded(true);
          setLoading(false);
        })
        .catch((error: unknown) => {
          if (cancelled || token !== loadToken.current) return;
          setLoadFailed(true);
          setLoading(false);
          reportError(error);
        });

      return () => {
        cancelled = true;
      };
    }, [data, dataset, datasetQuery, reportError]);

    const option = useMemo(() => {
      const pure = buildChartOption(type, effectiveConfig, rows) as Record<
        string,
        unknown
      >;
      const style =
        rootRef.current && typeof getComputedStyle === "function"
          ? getComputedStyle(rootRef.current)
          : null;
      const forcedColors =
        typeof window !== "undefined" &&
        !!window.matchMedia?.("(forced-colors: active)").matches;
      const motionReduced =
        typeof window !== "undefined" &&
        !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      return applyChartPalette(pure, {
        style,
        dark: enableDarkMode !== false && base.isDarkMode,
        forcedColors,
        motionReduced,
      });
      // paletteTick re-resolves the computed style after mount and on media preference changes.
    }, [
      type,
      effectiveConfig,
      rows,
      base.isDarkMode,
      enableDarkMode,
      paletteTick,
    ]);

    const { hostRef } = useECharts({ option, onError: reportError });

    const configModel = useMemo<Model>(
      () => buildChartConfigModel(type, effectiveConfig),
      [effectiveConfig]
    ) as Model;

    const applyConfig = useCallback(
      (submitted: unknown) => {
        const value =
          submitted && typeof submitted === "object" && "data" in submitted
            ? (submitted as ICrudFormEvent).data
            : submitted;
        const next = {
          ...resolvedConfig,
          ...coerceConfig(type, value),
        } as ChartConfig;
        setFormConfig(next);
        onConfigChanged?.(next);
        onSubmitEvent?.(next, componentName);
        node?.emit("configChangedEvent", next);
      },
      [componentName, node, onConfigChanged, onSubmitEvent, resolvedConfig]
    );

    const formGlobals = useMemo(
      () => ({
        operation,
        onSubmit: applyConfig,
        onCancel: () =>
          onListenEvent?.({ name: "cancel", component: componentName }),
      }),
      [applyConfig, componentName, onListenEvent, operation]
    );

    const editing = isEditingOperation(operation);
    const resolvedAriaLabel = useMemo(() => {
      void lang;
      if (ariaLabel) return ariaLabel;
      const title = resolvedConfig.title;
      if (title) return title;
      const familyName = translate(`component.chart.type.${type}`);
      return translate("component.chart.aria_label", { type: familyName });
    }, [ariaLabel, lang, resolvedConfig, translate, type]);

    const tableId = `${resolvedUid}-data`;
    const tableFields = useMemo(() => {
      const configValue = resolvedConfig as {
        xField?: string;
        yField?: string;
        seriesField?: string;
        nameField?: string;
        valueField?: string;
      };
      const fields =
        type === "pie"
          ? [configValue.nameField || "name", configValue.valueField || "value"]
          : [
              configValue.xField || "x",
              configValue.yField || "y",
              configValue.seriesField,
            ].filter((field): field is string => !!field);
      return [...new Set(fields)];
    }, [resolvedConfig, type]);
    const tableRows = rows.slice(0, CHART_TABLE_ROW_LIMIT);
    const tableIsTruncated = rows.length > CHART_TABLE_ROW_LIMIT;

    const busy = refreshingProp === true || loading;
    const showEmptyState =
      !busy && (loadFailed || (loaded && rows.length === 0));
    const emptyStateTitle = loadFailed
      ? "component.chart.load_error"
      : "component.chart.empty";
    const statusKey = busy
      ? "component.chart.loading"
      : loadFailed
        ? "component.chart.load_error"
        : showEmptyState
          ? "component.chart.empty"
          : "";
    const heightStyle = typeof height === "number" ? `${height}px` : height;

    return (
      <div
        ref={rootRef}
        className={[resolvedTheme.root, className]
          .filter(Boolean)
          .join(" ")
          .trim()}
        style={{ height: heightStyle }}
        aria-busy={busy ? "true" : undefined}
      >
        {editing ? (
          <DecafRenderer
            className={resolvedTheme.form}
            model={configModel}
            globals={formGlobals}
          />
        ) : null}
        <div
          ref={hostRef}
          className={resolvedTheme.canvas}
          role="img"
          aria-label={resolvedAriaLabel}
          aria-details={rows.length ? tableId : undefined}
        />
        <span
          className="sr-only"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-chart-status
        >
          {statusKey ? translate(statusKey) : ""}
        </span>
        {rows.length ? (
          <div className={resolvedTheme.tableWrapper}>
            <table className={resolvedTheme.table} id={tableId}>
              <caption className={resolvedTheme.caption}>
                {resolvedAriaLabel}
                {tableIsTruncated ? (
                  <span>
                    {" "}
                    {translate("component.chart.table_truncated", {
                      shown: CHART_TABLE_ROW_LIMIT,
                      total: rows.length,
                    })}
                  </span>
                ) : null}
              </caption>
              <thead>
                <tr>
                  {tableFields.map((field) => (
                    <th key={field} scope="col">
                      {field}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, index) => (
                  <tr key={index}>
                    {tableFields.map((field) => (
                      <td key={field}>{formatCellValue(row[field])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {showEmptyState ? (
          <DecafEmptyState
            title={emptyStateTitle}
            translatable
            showIcon={false}
            className={resolvedTheme.emptyText}
          />
        ) : null}
      </div>
    );
  };

  Chart.displayName = `${type[0].toUpperCase()}${type.slice(1)}Chart`;
  return Chart;
}

/**
 * @description Base chart; defaults to a line chart.
 * @summary Registered as `ngx-decaf-chart` and useful when the family is chosen
 * at runtime or when a host wants the default line rendering.
 * @memberOf module:for-react.charts.components.BaseChart
 */
export const BaseChart = createChartComponent("line");
/** Alias of {@link BaseChart} kept for the Angular `ChartComponent` name. */
export const ChartComponent = BaseChart;
/** Alias of {@link BaseChart} kept for the registry-facing `RgxChart` name. */
export const RgxChart = BaseChart;

/**
 * @description Line chart component.
 * @summary Registered as `ngx-decaf-line-chart`; renders its
 * `LineChartConfigModel` in create/update mode.
 * @memberOf module:for-react.charts.components.BaseChart
 */
export const LineChart = createChartComponent("line");
/**
 * @description Bar chart component.
 * @summary Registered as `ngx-decaf-bar-chart`; renders its
 * `BarChartConfigModel` in create/update mode.
 * @memberOf module:for-react.charts.components.BaseChart
 */
export const BarChart = createChartComponent("bar");
/**
 * @description Pie chart component.
 * @summary Registered as `ngx-decaf-pie-chart`; renders its
 * `PieChartConfigModel` in create/update mode.
 * @memberOf module:for-react.charts.components.BaseChart
 */
export const PieChart = createChartComponent("pie");
/**
 * @description Scatter chart component.
 * @summary Registered as `ngx-decaf-scatter-chart`; renders its
 * `ScatterChartConfigModel` in create/update mode.
 * @memberOf module:for-react.charts.components.BaseChart
 */
export const ScatterChart = createChartComponent("scatter");

/** Alias of {@link LineChart} kept for the Angular `LineChartComponent` name. */
export const LineChartComponent = LineChart;
/** Alias of {@link BarChart} kept for the Angular `BarChartComponent` name. */
export const BarChartComponent = BarChart;
/** Alias of {@link PieChart} kept for the Angular `PieChartComponent` name. */
export const PieChartComponent = PieChart;
/** Alias of {@link ScatterChart} kept for the Angular `ScatterChartComponent` name. */
export const ScatterChartComponent = ScatterChart;

/** Alias of {@link LineChart} kept for the registry-facing `RgxLineChart` name. */
export const RgxLineChart = LineChart;
/** Alias of {@link BarChart} kept for the registry-facing `RgxBarChart` name. */
export const RgxBarChart = BarChart;
/** Alias of {@link PieChart} kept for the registry-facing `RgxPieChart` name. */
export const RgxPieChart = PieChart;
/** Alias of {@link ScatterChart} kept for the registry-facing `RgxScatterChart` name. */
export const RgxScatterChart = ScatterChart;
