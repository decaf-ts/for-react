/**
 * @module app/components/ChartControls
 * @description Family-aware ECharts option controls for model-driven demos.
 * @summary React port of the for-angular `AppChartControlsComponent`: renders only the option
 * switches supported by the active ECharts family (`line`: smooth, area; `bar`: stack; every
 * family: legend, tooltip). Each checkbox emits the matching `*ChangedEvent` node output so
 * {@link ChartsHandler} owns the state transition.
 */
import React from "react";
import type { IRgxNode } from "../../src/lib/engine/interfaces.js";
import { DecafCheckbox } from "../../src/lib/components/form-elements/checkbox/DecafCheckbox.js";
import type { ChartType } from "../../src/charts";

/** @description Theme class hook used by chart option controls. */
export const appChartControlsTheme = {
  checkbox: "pb-3",
} as const;

/**
 * @description Props accepted by {@link AppChartControls}.
 * @summary Mirrors the for-angular inputs (`family`, `smooth`, `area`, `stack`, `legend`,
 * `tooltip`, `className`) plus the engine node handle.
 */
export interface AppChartControlsProps {
  node?: IRgxNode;
  family?: ChartType | string;
  smooth?: boolean;
  area?: boolean;
  stack?: boolean;
  legend?: boolean;
  tooltip?: boolean;
  className?: string;
}

/**
 * @description Renders only the option switches supported by the active ECharts family.
 * @param {AppChartControlsProps} props - Family, switch values, node handle and classes.
 * @returns {React.ReactElement} The controls row.
 * @memberOf module:app/components/ChartControls
 */
export function AppChartControls({
  node,
  family = "line",
  smooth = true,
  area = false,
  stack = false,
  legend = true,
  tooltip = true,
  className = "",
}: AppChartControlsProps): React.ReactElement {
  const emit = (eventName: string, checked: boolean): void => {
    node?.emit(eventName, { value: checked ? "true" : "false" });
  };
  const rootClass =
    `flex flex-1 flex-wrap items-end gap-3 ${className}`.trim();
  return (
    <div className={rootClass} data-app-chart-controls="">
      {family === "line" ? (
        <>
          <div className={appChartControlsTheme.checkbox}>
            <DecafCheckbox
              label="chartsPage.smooth_label"
              checked={smooth}
              onCheckedChange={(checked) => emit("smoothChangedEvent", checked)}
            />
          </div>
          <div className={appChartControlsTheme.checkbox}>
            <DecafCheckbox
              label="chartsPage.area_label"
              checked={area}
              onCheckedChange={(checked) => emit("areaChangedEvent", checked)}
            />
          </div>
        </>
      ) : null}
      {family === "bar" ? (
        <div className={appChartControlsTheme.checkbox}>
          <DecafCheckbox
            label="chartsPage.stack_label"
            checked={stack}
            onCheckedChange={(checked) => emit("stackChangedEvent", checked)}
          />
        </div>
      ) : null}
      <div className={appChartControlsTheme.checkbox}>
        <DecafCheckbox
          label="chartsPage.legend_label"
          checked={legend}
          onCheckedChange={(checked) => emit("legendChangedEvent", checked)}
        />
      </div>
      <div className={appChartControlsTheme.checkbox}>
        <DecafCheckbox
          label="chartsPage.tooltip_label"
          checked={tooltip}
          onCheckedChange={(checked) => emit("tooltipChangedEvent", checked)}
        />
      </div>
    </div>
  );
}

AppChartControls.displayName = "AppChartControls";
