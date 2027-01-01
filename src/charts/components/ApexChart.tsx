/**
 * @module module:for-react.charts.components.ApexChart
 * @description ApexCharts-backed chart components for the charts entry point.
 * @summary React port of the for-angular `DcfApexChartComponent`. It owns data loading,
 * configuration editing, the accessible data table, palette-aware rendering and the empty and
 * error states. `apexcharts` is loaded lazily on the first render, the chart instance is updated
 * in place (rebuilt only when the active locale or the scatter axis kind changes) and destroyed
 * with the component. The look follows the for-angular Apex family: every list, pie, radial, radar
 * and funnel option comes from {@link buildApexOptions}.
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
import type { ApexOptions } from "apexcharts";
import type { IRgxNode } from "../../lib/engine/interfaces.js";
import { DecafEmptyState } from "../../lib/components/empty-state/DecafEmptyState.js";
import { DecafRenderer } from "../../lib/components/renderer/DecafRenderer.js";
import { useRgxBase } from "../../lib/hooks/useRgxBase.js";
import { useCurrentLang, useTranslate } from "../../lib/services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../lib/utils/helpers.js";
import { buildApexConfigModel, normalizeApexConfig } from "../apex-config.js";
import type { ApexChartConfig, ApexChartType } from "../apex-config.js";
import { buildApexOptions } from "../apex-options.js";
import type { IApexAccessibilityLabels, IApexPalette } from "../apex-options.js";
import { toPlainChartConfig } from "../chart-config.models.js";
import type { ChartConfig, ChartConfigInput, ChartRow, IChartTheme } from "../chart.types.js";
import {
  CHART_DARK_SERIES_TOKENS,
  CHART_LIGHT_SERIES_TOKENS,
  CHART_TABLE_ROW_LIMIT,
} from "../chart.types.js";
import {
  isChartDatasetSource,
  toChartRows,
  type ChartDatasetBinding,
  type VirtualDatasetQuery,
} from "../virtual-dataset.js";
import {
  APEX_GRID_FALLBACK,
  APEX_TEXT_FALLBACK_DARK,
  APEX_TEXT_FALLBACK_LIGHT,
  apexChartTheme,
} from "./theme.js";

/** Accepted value for the Apex `config` prop: a shared chart config, an Apex-only config or a config model. */
export type ApexChartConfigInput =
  | ChartConfigInput
  | ApexChartConfig
  | ApexChartConfigModelInput
  | null;

/** Decorated configuration model instance accepted as `config`. */
type ApexChartConfigModelInput = Model & Record<string, unknown>;

/**
 * @description Props accepted by the Apex chart components.
 * @summary Mirrors the Angular inputs (`operation`, `config`, `dataset`, `datasetQuery`, `data`,
 * `colors`, `height`) as React props and maps the Angular outputs to callbacks and node events
 * (`onConfigChanged` / `configChangedEvent`, `onChartError` / `chartErrorEvent`).
 * @interface ApexChartProps
 * @memberOf module:for-react.charts.components.ApexChart
 */
export interface ApexChartProps {
  /** Engine node handle; enables `chartErrorEvent`/`configChangedEvent` emission. */
  node?: IRgxNode;
  /** CRD operation. `READ` renders the chart; `CREATE`/`UPDATE` add the config form. */
  operation?: CrudOperations;
  /** Plain chart configuration or a decorated configuration model instance. */
  config?: ApexChartConfigInput;
  /** Query source to sub-query from, or an already narrowed dataset view. */
  dataset?: ChartDatasetBinding;
  /** Sub-query applied when `dataset` exposes `subQuery`. */
  datasetQuery?: VirtualDatasetQuery;
  /** Direct rows; when supplied they take precedence over `dataset`. */
  data?: readonly unknown[];
  /** Series colors, in order. Any CSS color string is accepted, `var(--token)` included. */
  colors?: readonly string[];
  /** Canvas height in pixels (number) or any CSS height (string). */
  height?: number | string;
  /** Accessible label override for the rendered chart. */
  ariaLabel?: string;
  /** Extra class names applied to the root container. */
  className?: string;
  /** Locale identifier retained for component parity. */
  locale?: string;
  /** Stable identifier for this component instance; defaults to a generated React id. */
  uid?: string;
  /** Gates the theme token lookup and dark palette detection; default `true`. */
  enableDarkMode?: boolean;
  /** Consumer theme override merged one level deep over {@link apexChartTheme}. */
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
  onListenEvent?: (event: unknown) => void;
}

function componentNameFor(type: ApexChartType): string {
  return `ngx-decaf-apex-${type}-chart`;
}

function isEditingOperation(operation: CrudOperations): boolean {
  return operation === OperationKeys.CREATE || operation === OperationKeys.UPDATE;
}

/**
 * @description Formats a data cell for the accessible table.
 * @param {unknown} value - Cell value.
 * @return {string} Rendered text.
 * @memberOf module:for-react.charts.components.ApexChart
 */
function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

/**
 * @description Resolves a CSS color expression (hex, `rgb()`, `oklch()`, `var()` chain) to
 * `rgb()` through a probe element and a 1px canvas; `fallback` when no DOM or canvas exists.
 * @param {HTMLElement} host - Host element resolving the `var()` chain against its ancestors.
 * @param {string} value - CSS color expression.
 * @param {string} fallback - Value returned when resolution is impossible.
 * @return {string} The resolved color.
 * @memberOf module:for-react.charts.components.ApexChart
 */
function resolveColor(host: HTMLElement, value: string, fallback: string): string {
  if (typeof document === "undefined" || typeof getComputedStyle === "undefined") {
    return fallback;
  }
  const probe = document.createElement("span");
  probe.style.color = value;
  host.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return fallback;
  context.canvas.width = context.canvas.height = 1;
  context.fillStyle = fallback;
  context.fillStyle = resolved;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return `rgb(${red}, ${green}, ${blue})`;
}

/**
 * @description Resolves a CSS custom property holding a font size to its computed value.
 * @summary A probe element resolves the `var()` chain against the host's ancestors; `fallback`
 * when the computed value is empty or a browser cannot resolve it.
 * @param {HTMLElement} host - Host element.
 * @param {string} name - Custom property name.
 * @param {string} fallback - Desktop reference step.
 * @return {string} The resolved font size.
 * @memberOf module:for-react.charts.components.ApexChart
 */
function cssFontSize(host: HTMLElement, name: string, fallback: string): string {
  if (typeof document === "undefined" || typeof getComputedStyle === "undefined") {
    return fallback;
  }
  const probe = document.createElement("span");
  probe.style.fontSize = `var(${name}, ${fallback})`;
  host.appendChild(probe);
  const resolved = getComputedStyle(probe).fontSize;
  probe.remove();
  // environments without CSS custom-property resolution return the literal `var(...)` expression
  return resolved && !resolved.startsWith("var(") ? resolved : fallback;
}

function createApexChartComponent(type: ApexChartType) {
  const ApexChartComponent: React.FC<ApexChartProps> = ({
    node,
    operation = OperationKeys.READ,
    config,
    dataset,
    datasetQuery,
    data,
    colors,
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
    const resolvedUid = uid ?? `dcf-apex-${generatedUid}`;
    const base = useRgxBase({ node, enableDarkMode, locale });
    const translate = useTranslate();
    const lang = useCurrentLang();
    const resolvedTheme = mergeTheme<IChartTheme>(apexChartTheme, theme);

    const rootRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLDivElement | null>(null);
    const chartRef = useRef<{ updateOptions: (...args: unknown[]) => Promise<unknown>; destroy: () => unknown } | null>(
      null
    );
    const renderedLocaleRef = useRef<string | undefined>(undefined);
    const renderedBoundedAxisRef = useRef<boolean | undefined>(undefined);
    const destroyedRef = useRef(false);
    const renderTokenRef = useRef(0);
    const loadTokenRef = useRef(0);
    const resizeObserverRef = useRef<ResizeObserver | null>(null);
    const containerWidthRef = useRef<number | undefined>(undefined);

    const [rows, setRows] = useState<ChartRow[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formConfig, setFormConfig] = useState<ChartConfig | null>(null);
    const [containerWidth, setContainerWidth] = useState<number | undefined>(undefined);
    const previousConfig = useRef(config);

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

    const effectiveConfig = formConfig ?? config;
    const resolvedConfig = useMemo(
      () => normalizeApexConfig(type, effectiveConfig) as ApexChartConfig,
      [effectiveConfig]
    );

    const resolveRows = useCallback(async (): Promise<readonly unknown[]> => {
      if (data !== undefined) return data;
      if (!dataset) return [];
      if (isChartDatasetSource(dataset)) {
        return await dataset.subQuery(datasetQuery).execute();
      }
      return await dataset.execute();
    }, [data, dataset, datasetQuery]);

    useEffect(() => {
      const token = ++loadTokenRef.current;
      let cancelled = false;
      setLoadFailed(false);
      setLoading(true);
      resolveRows()
        .then((next) => {
          if (cancelled || token !== loadTokenRef.current) return;
          setRows(toChartRows(next));
          setLoaded(true);
          setLoading(false);
        })
        .catch((error: unknown) => {
          if (cancelled || token !== loadTokenRef.current) return;
          setLoadFailed(true);
          setLoading(false);
          reportError(error);
        });
      return () => {
        cancelled = true;
      };
    }, [resolveRows, reportError]);

    const configModel = useMemo<Model>(
      () => buildApexConfigModel(type, effectiveConfig),
      [effectiveConfig]
    );

    const editing = isEditingOperation(operation);
    const resolvedAriaLabel = useMemo(() => {
      void lang;
      if (ariaLabel) return ariaLabel;
      const title = (resolvedConfig as { title?: string }).title;
      if (title) return title;
      const familyName = translate(`component.chart.type.${type}`);
      return translate("component.chart.aria_label", { type: familyName });
    }, [ariaLabel, lang, resolvedConfig, translate, type]);

    const applyConfig = useCallback(
      (submitted: unknown) => {
        const value =
          submitted && typeof submitted === "object" && "data" in submitted
            ? (submitted as { data: unknown }).data
            : submitted;
        const next = {
          ...resolvedConfig,
          ...toPlainChartConfig(value as ChartConfigInput),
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
        onCancel: () => onListenEvent?.({ name: "cancel", component: componentName }),
      }),
      [applyConfig, componentName, onListenEvent, operation]
    );

    const tableId = `${resolvedUid}-data`;
    const tableFields = useMemo(() => {
      const configValue = resolvedConfig as {
        xField?: string;
        yField?: string;
        seriesField?: string;
        nameField?: string;
        valueField?: string;
      };
      const fields = ["pie", "radial", "funnel", "treemap"].includes(type)
        ? [configValue.nameField || "name", configValue.valueField || "value"]
        : [configValue.xField || "x", configValue.yField || "y", configValue.seriesField].filter(
            (field): field is string => !!field
          );
      return [...new Set(fields)];
    }, [resolvedConfig]);
    const tableRows = rows.slice(0, CHART_TABLE_ROW_LIMIT);
    const tableIsTruncated = rows.length > CHART_TABLE_ROW_LIMIT;

    const palette = useCallback((): IApexPalette => {
      const host = rootRef.current;
      const enabled = enableDarkMode !== false;
      const dark = enabled && base.isDarkMode;
      const fallbackHost = host ?? null;
      const resolve = (value: string, fallback: string): string =>
        fallbackHost ? resolveColor(fallbackHost, value, fallback) : fallback;
      const token = (name: string, fallback: string): string =>
        enabled ? resolve(`var(${name}, ${fallback})`, fallback) : fallback;
      const fontFamily =
        fallbackHost && typeof getComputedStyle !== "undefined" ? getComputedStyle(fallbackHost).fontFamily : "";
      return {
        colors: colors?.length
          ? colors.map((color) => resolve(color, color))
          : (dark ? CHART_DARK_SERIES_TOKENS : CHART_LIGHT_SERIES_TOKENS).map(([name, terminal]) =>
              token(name, `var(${terminal})`)
            ),
        text: token("--dcf-text-color", dark ? APEX_TEXT_FALLBACK_DARK : APEX_TEXT_FALLBACK_LIGHT),
        grid: token("--dcf-border-color", APEX_GRID_FALLBACK),
        mode: dark ? "dark" : "light",
        fontFamily,
        fontSizes: {
          xs: fallbackHost ? cssFontSize(fallbackHost, "--text-xs", "12px") : "12px",
          sm: fallbackHost ? cssFontSize(fallbackHost, "--text-sm", "14px") : "14px",
          base: fallbackHost ? cssFontSize(fallbackHost, "--text-base", "16px") : "16px",
          lg: fallbackHost ? cssFontSize(fallbackHost, "--text-lg", "17px") : "17px",
          xl: fallbackHost ? cssFontSize(fallbackHost, "--text-xl", "21px") : "21px",
        },
      };
    }, [base.isDarkMode, colors, enableDarkMode]);

    const accessibilityLabels = useCallback((): IApexAccessibilityLabels => {
      const instant = (key: string): string => translate(key);
      return {
        description: resolvedAriaLabel,
        localeName: lang || "en",
        a11y: {
          legendItem: instant("component.chart.a11y.legend_item"),
          visible: instant("component.chart.a11y.visible"),
          hidden: instant("component.chart.a11y.hidden"),
          zoomedIn: instant("component.chart.a11y.zoomed_in"),
          zoomedOut: instant("component.chart.a11y.zoomed_out"),
          zoomReset: instant("component.chart.a11y.zoom_reset"),
          pannedLeft: instant("component.chart.a11y.panned_left"),
          pannedRight: instant("component.chart.a11y.panned_right"),
        },
      };
    }, [lang, resolvedAriaLabel, translate]);

    const renderChart = useCallback(async (): Promise<void> => {
      const canvas = canvasRef.current;
      if (!canvas || destroyedRef.current) return;
      const token = ++renderTokenRef.current;
      try {
        const { default: Apex } = await import("apexcharts");
        if (token !== renderTokenRef.current || destroyedRef.current) return;
        const accessibility = accessibilityLabels();
        const heightValue = typeof height === "number" ? height : height.endsWith("px") ? Number.parseFloat(height) : "100%";
        const options: ApexOptions = buildApexOptions(
          type,
          resolvedConfig,
          rows,
          palette(),
          heightValue,
          containerWidthRef.current,
          translate("component.chart.total"),
          accessibility
        );
        const boundedAxis = options.xaxis?.max !== undefined;
        const chart = chartRef.current;
        if (
          chart &&
          (renderedLocaleRef.current !== accessibility.localeName || renderedBoundedAxisRef.current !== boundedAxis)
        ) {
          chartRef.current = null;
          renderedLocaleRef.current = undefined;
          renderedBoundedAxisRef.current = undefined;
          await Promise.resolve(chart.destroy());
          if (token !== renderTokenRef.current || destroyedRef.current) return;
        }
        if (chartRef.current) {
          await chartRef.current.updateOptions(options, true);
          return;
        }
        const instance = new Apex(canvas, options);
        chartRef.current = instance as unknown as typeof chartRef.current;
        await Promise.resolve(instance.render());
        renderedLocaleRef.current = accessibility.localeName;
        renderedBoundedAxisRef.current = boundedAxis;
      } catch (error: unknown) {
        if (token !== renderTokenRef.current || destroyedRef.current) return;
        reportError(error);
      }
    }, [
      accessibilityLabels,
      containerWidth,
      height,
      palette,
      reportError,
      resolvedConfig,
      rows,
      translate,
      type,
    ]);

    useEffect(() => {
      destroyedRef.current = false;
      return () => {
        destroyedRef.current = true;
        renderTokenRef.current += 1;
        loadTokenRef.current += 1;
        const chart = chartRef.current;
        chartRef.current = null;
        renderedLocaleRef.current = undefined;
        renderedBoundedAxisRef.current = undefined;
        if (chart) void Promise.resolve(chart.destroy()).catch(() => undefined);
        resizeObserverRef.current?.disconnect();
        resizeObserverRef.current = null;
      };
    }, []);

    useEffect(() => {
      const host = rootRef.current;
      if (!host) return;
      const measure = (): void => {
        const width = Math.round(host.getBoundingClientRect().width);
        if (!width || width === containerWidthRef.current) return;
        containerWidthRef.current = width;
        setContainerWidth(width);
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => {
        const before = containerWidthRef.current;
        measure();
        if (containerWidthRef.current !== before) void renderChart();
      });
      resizeObserverRef.current = observer;
      observer.observe(host);
      return () => {
        observer.disconnect();
        if (resizeObserverRef.current === observer) resizeObserverRef.current = null;
      };
      // The observer is created once per mount; the render callback reads the latest props.
    }, []);

    useEffect(() => {
      void renderChart();
    }, [renderChart]);

    const busy = refreshingProp === true || loading;
    const showEmptyState = !busy && (loadFailed || (loaded && rows.length === 0));
    const emptyStateTitle = loadFailed ? "component.chart.load_error" : "component.chart.empty";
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
        className={[resolvedTheme.root, className].filter(Boolean).join(" ").trim()}
        style={{ height: heightStyle }}
        aria-busy={busy ? "true" : undefined}
      >
        {editing ? (
          <DecafRenderer className={resolvedTheme.form} model={configModel} globals={formGlobals} />
        ) : null}
        <div
          ref={canvasRef}
          className={resolvedTheme.canvas}
          role="figure"
          aria-label={resolvedAriaLabel}
          aria-details={rows.length ? tableId : undefined}
        />
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-chart-status>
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

  ApexChartComponent.displayName = `Apex${type[0].toUpperCase()}${type.slice(1)}Chart`;
  return ApexChartComponent;
}

/**
 * @description Base Apex chart; defaults to a bar chart.
 * @summary Registered as `ngx-decaf-apex-chart` and useful when the family is chosen at runtime.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexChart = createApexChartComponent("bar");
/**
 * @description Apex bar chart component; registered as `ngx-decaf-apex-bar-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexBarChart = createApexChartComponent("bar");
/**
 * @description Apex line chart component; registered as `ngx-decaf-apex-line-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexLineChart = createApexChartComponent("line");
/**
 * @description Apex pie/donut chart component; registered as `ngx-decaf-apex-pie-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexPieChart = createApexChartComponent("pie");
/**
 * @description Apex radar chart component; registered as `ngx-decaf-apex-radar-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexRadarChart = createApexChartComponent("radar");
/**
 * @description Apex radial chart component; registered as `ngx-decaf-apex-radial-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexRadialChart = createApexChartComponent("radial");
/**
 * @description Apex scatter chart component; registered as `ngx-decaf-apex-scatter-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexScatterChart = createApexChartComponent("scatter");
/**
 * @description Apex funnel chart component; registered as `ngx-decaf-apex-funnel-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexFunnelChart = createApexChartComponent("funnel");
/**
 * @description Apex heatmap chart component; registered as `ngx-decaf-apex-heatmap-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexHeatmapChart = createApexChartComponent("heatmap");
/**
 * @description Apex treemap chart component; registered as `ngx-decaf-apex-treemap-chart`.
 * @memberOf module:for-react.charts.components.ApexChart
 */
export const ApexTreemapChart = createApexChartComponent("treemap");

/** Alias of {@link ApexChart} kept for the Angular `ApexChartComponent` name. */
export const ApexChartComponent = ApexChart;
/** Alias of {@link ApexBarChart} kept for the Angular `ApexBarChartComponent` name. */
export const ApexBarChartComponent = ApexBarChart;
/** Alias of {@link ApexLineChart} kept for the Angular `ApexLineChartComponent` name. */
export const ApexLineChartComponent = ApexLineChart;
/** Alias of {@link ApexPieChart} kept for the Angular `ApexPieChartComponent` name. */
export const ApexPieChartComponent = ApexPieChart;
/** Alias of {@link ApexRadarChart} kept for the Angular `ApexRadarChartComponent` name. */
export const ApexRadarChartComponent = ApexRadarChart;
/** Alias of {@link ApexRadialChart} kept for the Angular `ApexRadialChartComponent` name. */
export const ApexRadialChartComponent = ApexRadialChart;
/** Alias of {@link ApexScatterChart} kept for the Angular `ApexScatterChartComponent` name. */
export const ApexScatterChartComponent = ApexScatterChart;
/** Alias of {@link ApexFunnelChart} kept for the Angular `ApexFunnelChartComponent` name. */
export const ApexFunnelChartComponent = ApexFunnelChart;
/** Alias of {@link ApexHeatmapChart} kept for the Angular `ApexHeatmapChartComponent` name. */
export const ApexHeatmapChartComponent = ApexHeatmapChart;
/** Alias of {@link ApexTreemapChart} kept for the Angular `ApexTreemapChartComponent` name. */
export const ApexTreemapChartComponent = ApexTreemapChart;
