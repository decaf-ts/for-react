/**
 * @module module:for-react.charts.curve-editor-theme
 * @description Theme and ECharts palette chains of the curve editor.
 * @summary Holds the wrapper/canvas class strings and the `--dcf-*` colour token chains per color
 * scheme, byte-identical to the for-angular `curveEditorTheme`.
 */

/**
 * @description Color schemes the ECharts palette is keyed on.
 * @summary Mirrors the class-based dark palette (`dcf-palette-dark`) toggled by
 * `NgxMediaService`; the component reads `isDarkModeSignal()` to pick the entry.
 * @typedef {'light' | 'dark'} CurveEditorPalette
 * @memberOf module:for-react.charts.curve-editor-theme
 */
export type CurveEditorPalette = "light" | "dark";

/**
 * @description Ordered `--dcf-*` token chain painted by one ECharts colour channel.
 * @summary The component walks the chain over the host computed style through
 * `resolveEChartColorToken`; the first member that resolves wins and the last member is the
 * terminal `var(...)` fallback. Light and dark chains reorder the same palette tokens.
 * @typedef {readonly string[]} CurveEditorColorChain
 * @memberOf module:for-react.charts.curve-editor-theme
 */
export type CurveEditorColorChain = readonly string[];

/**
 * @description Theme contract of the curve editor.
 * @summary Every slot is either a Tailwind class string or the ECharts color chains
 * for one palette. Class strings carry their `dark:` counterparts inline so light
 * and dark never drift apart; the ECharts colors cannot use `dark:` utilities
 * (canvas rendering) and are therefore keyed by {@link CurveEditorPalette}. Colour
 * values are palette token chains, never hex literals: treating them as values
 * would let an unapproved colour reach the canvas.
 * @property {string} root - Classes always applied to the component host wrapper.
 * @property {string} chart - Classes applied to the canvas host element inside the wrapper.
 * @property {Readonly<Record<CurveEditorPalette, CurveEditorColorChain>>} curveColor - Line/series
 * colour chain for each color scheme.
 * @property {Readonly<Record<CurveEditorPalette, CurveEditorColorChain>>} handleFill - Draggable
 * handle circle fill chain for each color scheme.
 * @property {Readonly<Record<CurveEditorPalette, CurveEditorColorChain>>} handleStroke - Draggable
 * handle circle stroke chain for each color scheme.
 * @interface ICurveEditorTheme
 * @memberOf module:for-react.charts.curve-editor-theme
 */
export interface ICurveEditorTheme {
  readonly root: string;
  readonly chart: string;
  readonly curveColor: Readonly<
    Record<CurveEditorPalette, CurveEditorColorChain>
  >;
  readonly handleFill: Readonly<
    Record<CurveEditorPalette, CurveEditorColorChain>
  >;
  readonly handleStroke: Readonly<
    Record<CurveEditorPalette, CurveEditorColorChain>
  >;
}

/**
 * @description Theme of the curve editor component.
 * @summary `as const` keeps every value literal; `satisfies` forces the palette
 * records to cover both members of {@link CurveEditorPalette}.
 * @const curveEditorTheme
 * @type {ICurveEditorTheme}
 * @memberOf module:for-react.charts.curve-editor-theme
 */
export const curveEditorTheme = {
  root: "dcf-curve-editor block relative w-full min-h-[200px]",
  chart: "dcf-curve-editor__chart h-full w-full",
  curveColor: {
    light: ["--dcf-color-primary-shade", "--dcf-color-primary"],
    dark: ["--dcf-color-primary", "--dcf-color-primary-shade"],
  },
  handleFill: {
    light: ["--dcf-background-color", "--dcf-color-gray-1"],
    dark: ["--dcf-background-color", "--dcf-color-gray-9"],
  },
  handleStroke: {
    light: ["--dcf-color-primary-shade", "--dcf-color-primary"],
    dark: ["--dcf-color-primary", "--dcf-color-primary-shade"],
  },
} as const satisfies ICurveEditorTheme;
