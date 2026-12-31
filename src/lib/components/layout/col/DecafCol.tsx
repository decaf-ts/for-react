/**
 * @module lib/components/layout/col
 * @description Decaf layout column.
 * @summary Exposes {@link DecafCol}, a single root element whose class list carries the width
 * fraction at the breakpoint, the first-column and hidden helpers and the caller classes.
 */
import React from "react";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { IColTheme } from "./theme.js";
import { ColBreakPointSuffix, colTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafCol}.
 * @summary Keeps the for-angular column input names, defaults and unions; projected content
 * becomes `children` and the React 19 `ref` prop attaches to the root element.
 * @memberOf module:for-react
 */
export interface DecafColProps {
  /** @description Consumer theme override merged one level deep over {@link colTheme}. */
  theme?: ThemeOverride<IColTheme>;
  /** @description Column width fraction or alias; `half` maps to `1-2`, `full` to `1-1`. */
  width?: string;
  /** @description Breakpoint name or suffix; default `medium`. */
  breakpoint?: string;
  /** @description Whether to add `dcf-hidden`; default `false`. */
  hidden?: boolean;
  /** @description Whether to add `dcf-first-column`; default `false`. */
  first?: boolean;
  /** @description Additional classes appended to the computed classes. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description React 19 ref attached to the root element. */
  ref?: React.Ref<HTMLDivElement>;
  /** @description Projected column content. */
  children?: React.ReactNode;
}

/**
 * @description Resolves a declared width to its class fraction.
 * @summary The layout hands over already-resolved fractions, so the column passes them through
 * untouched — only the `UILayoutCol` aliases (`half`/`full`) map here for standalone use.
 * @param {string} width - Declared width alias or fraction.
 * @return {string} The fraction emitted in the width class.
 * @function resolveColWidth
 * @memberOf module:for-react
 */
function resolveColWidth(width: string): string {
  return width === "half" ? "1-2" : width === "full" ? "1-1" : width;
}

/**
 * @description Layout column applying width and visibility classes to its root element.
 * @summary Renders one root element carrying the merged theme base, the
 * `dcf-width-<width>@<suffix>` class when the resolved width is non-empty, `dcf-first-column`
 * when `first` is true, `dcf-hidden` when `hidden` is true and the caller classes.
 * @param {DecafColProps} props - Column layout, styling and content props.
 * @returns {React.ReactElement} The rendered column root.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCol width="half" breakpoint="large" first>
 *   Content
 * </DecafCol>
 * ```
 */
export function DecafCol({
  theme,
  width = "",
  breakpoint = "medium",
  hidden = false,
  first = false,
  className = "",
  ref,
  children,
}: DecafColProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IColTheme>(colTheme, theme);
  const resolvedWidth = resolveColWidth(width);
  const suffix =
    ColBreakPointSuffix[String(breakpoint).toLowerCase()] ?? String(breakpoint);
  const classes = [
    resolvedTheme.base,
    "dcf-col",
    resolvedWidth && `dcf-width-${resolvedWidth}@${suffix}`,
    first && "dcf-first-column",
    hidden && "dcf-hidden",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div ref={ref} className={classes}>
      {children}
    </div>
  );
}
