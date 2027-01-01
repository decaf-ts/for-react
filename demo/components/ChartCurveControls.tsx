/**
 * @module app/components/ChartCurveControls
 * @description Model-driven curve editor controls.
 * @summary React port of the for-angular `AppChartCurveControlsComponent`: renders the
 * interpolation selector, formula input and point-count badge in one flex row. Values arrive as
 * props from {@link ChartsHandler}; changes emit the `interpolationChangedEvent` and
 * `formulaInputEvent` node outputs.
 */
import React from "react";
import type { IRgxNode } from "../../src/lib/engine/interfaces.js";
import { DecafBadge } from "../../src/lib/components/badge/DecafBadge.js";
import { DecafInputField } from "../../src/lib/components/form-elements/input-field/DecafInputField.js";
import { DecafSelect } from "../../src/lib/components/form-elements/select/DecafSelect.js";
import type { CurveInterpolation } from "../../src/charts";

/** @description Class hooks and interpolation options for curve controls. */
export const appChartCurveControlsTheme = {
  row: "flex flex-wrap items-end gap-3 rounded-md border border-gray-200 p-3 dark:border-gray-700",
  interpolation: "w-56",
  formula: "block min-w-56 flex-1",
  pointsCount: "pb-2.5 dcf-charts-model-points-count",
} as const;

/** @description Supported interpolation choices rendered by the curve control. */
export const INTERPOLATION_OPTIONS = [
  { value: "monotonic", text: "chartsPage.interpolation_monotonic" },
  { value: "linear", text: "chartsPage.interpolation_linear" },
] as const;

/** @description Props accepted by {@link AppChartCurveControls}. */
export interface AppChartCurveControlsProps {
  node?: IRgxNode;
  interpolation?: CurveInterpolation | string;
  formula?: string;
  pointsCount?: string;
  className?: string;
}

/**
 * @description Renders the interpolation selector, formula input and point-count badge.
 * @param {AppChartCurveControlsProps} props - Values, node handle and classes.
 * @returns {React.ReactElement} The curve controls row.
 * @memberOf module:app/components/ChartCurveControls
 */
export function AppChartCurveControls({
  node,
  interpolation = "monotonic",
  formula = "",
  pointsCount = "5 control points",
  className = "",
}: AppChartCurveControlsProps): React.ReactElement {
  return (
    <div
      className={`${appChartCurveControlsTheme.row} ${className}`.trim()}
      data-app-chart-curve-controls=""
    >
      <div className={appChartCurveControlsTheme.interpolation}>
        <DecafSelect
          label="chartsPage.interpolation_label"
          options={
            INTERPOLATION_OPTIONS as unknown as {
              value: unknown;
              text: string;
            }[]
          }
          translatable
          value={interpolation}
          onValueChange={(value) =>
            node?.emit("interpolationChangedEvent", { value })
          }
        />
      </div>
      <div className={appChartCurveControlsTheme.formula}>
        <DecafInputField
          label="chartsPage.formula_label"
          placeholder="chartsPage.formula_placeholder"
          for="charts-model-formula"
          value={formula}
          onValueChange={(value) => node?.emit("formulaInputEvent", { value })}
        />
      </div>
      <DecafBadge
        className={appChartCurveControlsTheme.pointsCount}
        color="light"
        size="small"
        content={pointsCount}
      />
    </div>
  );
}

AppChartCurveControls.displayName = "AppChartCurveControls";
