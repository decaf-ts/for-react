/**
 * @module lib/components/renderer/theme
 * @description Theme contract of the renderer component.
 * @summary The renderer has no visual slots of its own; it keeps the empty theme contract so
 * every library component exposes the same `theme` prop.
 */

/**
 * @description Class map of the renderer component (no visual slots).
 * @interface IRendererTheme
 * @memberOf module:for-react
 */
export interface IRendererTheme {
  readonly base: string;
}

/**
 * @description Default theme of the renderer component.
 * @const rendererTheme
 * @type {IRendererTheme}
 * @memberOf module:for-react
 */
export const rendererTheme = {
  base: "",
} as const satisfies IRendererTheme;
