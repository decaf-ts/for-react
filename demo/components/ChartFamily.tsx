/**
 * @module app/components/ChartFamily
 * @description Family-selectable ECharts host used by the model-driven charts demo.
 * @summary React port of the for-angular `AppChartFamilyComponent`: keeps exactly one concrete
 * chart wrapper in the view, so changing family changes the rendered chart and avoids keeping
 * hidden chart canvases alive. Rendering failures are forwarded through the `chartErrorEvent`
 * node output.
 */
import React from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { IRgxNode } from "../../src/lib/engine/interfaces.js";
import {
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  type ChartConfig,
  type ChartRow,
  type ChartType,
} from "../../src/charts";

/** @description Props accepted by {@link AppChartFamily}. */
export interface AppChartFamilyProps {
  node?: IRgxNode;
  family?: ChartType | string;
  data?: readonly ChartRow[];
  config?: ChartConfig;
  chartHeight?: number;
  className?: string;
  onChartError?: (error: unknown) => void;
}

/**
 * @description Hosts the active ECharts family selected by the model-route handler.
 * @param {AppChartFamilyProps} props - Family, rows, configuration, height and node handle.
 * @returns {React.ReactElement} The active chart wrapper.
 * @memberOf module:app/components/ChartFamily
 */
export function AppChartFamily({
  node,
  family = "line",
  data = [],
  config = {
    xField: "category",
    yField: "value",
    seriesField: "series",
    smooth: true,
    area: false,
  },
  chartHeight = 360,
  className = "",
  onChartError,
}: AppChartFamilyProps): React.ReactElement {
  const handleError = (error: unknown): void => {
    onChartError?.(error);
    node?.emit("chartErrorEvent", error);
  };
  const common = {
    operation: OperationKeys.READ as CrudOperations,
    data: data as readonly unknown[],
    config,
    height: chartHeight,
    onChartError: handleError,
  };
  return (
    <div data-testid="charts-chart" data-chart-family={family} className={className || undefined}>
      {family === "bar" ? (
        <BarChart {...common} />
      ) : family === "pie" ? (
        <PieChart {...common} />
      ) : family === "scatter" ? (
        <ScatterChart {...common} />
      ) : (
        <LineChart {...common} />
      )}
    </div>
  );
}

AppChartFamily.displayName = "AppChartFamily";
