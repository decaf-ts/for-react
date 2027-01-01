/**
 * @module module:for-react.charts.components.theme
 * @description Theme of the ApexCharts chart components.
 * @summary Family-owned copy of the chart presentation: the seven Tailwind slots rendered by the
 * Apex chart component and the palette fallbacks used when the design tokens do not resolve. The
 * class strings are the byte-identical values of the for-angular ECharts `chartTheme` at the port,
 * so the Apex family can evolve its look without re-skinning on every ECharts change. The shared
 * {@link IChartTheme} interface is reused instead of declaring a local one; only the class map and
 * the fallbacks belong to this family.
 */

import type { IChartTheme } from "../chart.types.js";

/**
 * @description Light-mode text fallback of the chart palette.
 * @summary Resolved when `--dcf-text-color` does not resolve or `enableDarkMode` is false. A system
 * colour keyword, matching the forced-colors vocabulary the ECharts chart already uses.
 * @const APEX_TEXT_FALLBACK_LIGHT
 * @type {string}
 * @memberOf module:for-react.charts.components.theme
 */
export const APEX_TEXT_FALLBACK_LIGHT = "CanvasText";

/**
 * @description Dark-mode text fallback of the chart palette.
 * @summary Resolved when `--dcf-text-color` does not resolve while the dark palette is active.
 * @const APEX_TEXT_FALLBACK_DARK
 * @type {string}
 * @memberOf module:for-react.charts.components.theme
 */
export const APEX_TEXT_FALLBACK_DARK = "#ffffff";

/**
 * @description Grid and border fallback of the chart palette.
 * @summary Resolved when `--dcf-border-color` does not resolve or `enableDarkMode` is false. A
 * system colour keyword, matching the forced-colors vocabulary the ECharts chart already uses.
 * @const APEX_GRID_FALLBACK
 * @type {string}
 * @memberOf module:for-react.charts.components.theme
 */
export const APEX_GRID_FALLBACK = "GrayText";

/**
 * @description Tailwind class slots rendered by the Apex chart component.
 * @summary Same seven slots and class strings as the for-angular Apex `apexChartTheme` at the
 * port. Every slot is referenced by the component or its markup: `root` by the outer container,
 * the other six by the form, canvas, table and empty-state elements.
 * @property {string} root - Root container classes, joined with the caller classes.
 * @property {string} form - Container of the configuration renderer form.
 * @property {string} canvas - Chart canvas element classes.
 * @property {string} tableWrapper - Visually hidden wrapper of the accessible data table.
 * @property {string} table - Accessible data table classes.
 * @property {string} caption - Accessible table caption classes.
 * @property {string} emptyText - Empty-state classes shown after a completed empty or failed load.
 * @const apexChartTheme
 * @type {IChartTheme}
 * @memberOf module:for-react.charts.components.theme
 */
export const apexChartTheme = {
  root: "dcf-chart flex min-h-40 min-w-0 w-full flex-col gap-4 text-gray-900 dark:text-white",
  form: "dcf-chart__form block w-full flex-none",
  canvas: "dcf-chart__canvas block min-h-40 min-w-0 w-full flex-1",
  tableWrapper: "dcf-chart__table-wrapper sr-only",
  table: "dcf-chart__table",
  caption: "dcf-chart__caption",
  emptyText: "dcf-chart__empty text-gray-700 dark:text-gray-300",
} as const satisfies IChartTheme;

/**
 * @description Tailwind class slots rendered by the ECharts chart components.
 * @summary Byte-identical copy of the for-angular ECharts `chartTheme` at the port; the Apex
 * family keeps its own {@link apexChartTheme} with the same slots so each family can evolve its
 * look independently.
 * @property {string} root - Root container classes, joined with the caller classes.
 * @property {string} form - Container of the configuration renderer form.
 * @property {string} canvas - Chart canvas element classes.
 * @property {string} tableWrapper - Visually hidden wrapper of the accessible data table.
 * @property {string} table - Accessible data table classes.
 * @property {string} caption - Accessible table caption classes.
 * @property {string} emptyText - Empty-state classes shown after a completed empty or failed load.
 * @const chartTheme
 * @type {IChartTheme}
 * @memberOf module:for-react.charts.components.theme
 */
export const chartTheme = {
  root: "dcf-chart flex min-h-40 min-w-0 w-full flex-col gap-4 text-gray-900 dark:text-white",
  form: "dcf-chart__form block w-full flex-none",
  canvas: "dcf-chart__canvas block min-h-40 min-w-0 w-full flex-1",
  tableWrapper: "dcf-chart__table-wrapper sr-only",
  table: "dcf-chart__table",
  caption: "dcf-chart__caption",
  emptyText: "dcf-chart__empty text-gray-700 dark:text-gray-300",
} as const satisfies IChartTheme;
