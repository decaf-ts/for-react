/**
 * @module module:for-react.charts.register-charts
 * @description Self-registration of the chart components in the React registry.
 * @summary Registers the family components under their `ngx-decaf-*-chart`
 * keys, matching the names the decorated configuration models and the Angular
 * exports use. Importing the `./charts` subpath runs this once.
 */

import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import {
  BarChart,
  BaseChart,
  LineChart,
  PieChart,
  ScatterChart,
} from "./components/BaseChart.js";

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
  registered = true;
}
