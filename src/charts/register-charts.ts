/**
 * @module module:for-react.charts.register-charts
 * @description Self-registration of the chart components in the React registry.
 * @summary Registers the ECharts and ApexCharts family components and the curve editor under
 * their `ngx-decaf-*` keys, matching the names the decorated configuration models, the Angular
 * exports and the chart templates use. Importing the `./charts` subpath runs this once.
 */

import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import {
  ApexBarChart,
  ApexChart,
  ApexFunnelChart,
  ApexHeatmapChart,
  ApexLineChart,
  ApexPieChart,
  ApexRadialChart,
  ApexRadarChart,
  ApexScatterChart,
  ApexTreemapChart,
} from "./components/ApexChart.js";
import {
  BarChart,
  BaseChart,
  LineChart,
  PieChart,
  ScatterChart,
} from "./components/BaseChart.js";
import { CurveEditor } from "./components/CurveEditor.js";

let registered = false;

/**
 * @description Registers the chart components under their registry keys.
 * @summary Idempotent: repeated calls are no-ops, so importing the subpath more
 * than once never double-registers a component. Tags are the shared
 * `ngx-decaf-*` names used by the configuration models' `@uimodel` metadata.
 * @memberOf module:for-react.charts.register-charts
 */
export function registerChartComponents(): void {
  if (registered) return;
  RgxRenderingEngine.registerComponent("ngx-decaf-chart", BaseChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-line-chart", LineChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-bar-chart", BarChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-pie-chart", PieChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-scatter-chart", ScatterChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-chart", ApexChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-bar-chart", ApexBarChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-line-chart", ApexLineChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-pie-chart", ApexPieChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-radar-chart", ApexRadarChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-radial-chart", ApexRadialChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-scatter-chart", ApexScatterChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-funnel-chart", ApexFunnelChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-heatmap-chart", ApexHeatmapChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-apex-treemap-chart", ApexTreemapChart, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent("ngx-decaf-curve-editor", CurveEditor, {
    kind: "display",
  });
  registered = true;
}
