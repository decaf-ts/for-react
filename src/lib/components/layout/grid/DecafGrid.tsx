/**
 * @module lib/components/layout/grid
 * @description Decaf grid container.
 * @summary Exposes {@link DecafGrid}, a single root element whose class list carries the
 * `dcf-grid` contract plus the gap, match, divider, bordered, child-width and caller classes.
 */
import React from "react";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { LayoutGridGap } from "../../../shared/types.js";
import type { IGridTheme } from "./theme.js";
import { gridTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafGrid}.
 * @summary Keeps the for-angular grid input names, defaults and unions; projected content
 * becomes `children` and the React 19 `ref` prop attaches to the root element.
 * @memberOf module:for-react
 */
export interface DecafGridProps {
  /** @description Consumer theme override merged one level deep over {@link gridTheme}. */
  theme?: ThemeOverride<IGridTheme>;
  /** @description Grid gap preset or custom value; default `small`. Empty renders no gap class. */
  gap?: LayoutGridGap | string;
  /** @description Equal-height columns modifier (`dcf-grid-match`); default `false`. */
  match?: boolean;
  /** @description Divider modifier (`dcf-grid-divider`); default `false`. */
  divider?: boolean;
  /** @description Bordered modifier (`dcf-grid-bordered`); default `false`. */
  bordered?: boolean;
  /** @description Child width modifier emitted as `dcf-child-width-<value>`. */
  childWidth?: string;
  /** @description Additional classes appended to the computed classes. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description React 19 ref attached to the root element. */
  ref?: React.Ref<HTMLDivElement>;
  /** @description Projected grid columns. */
  children?: React.ReactNode;
}

/**
 * @description UIKit-style grid container.
 * @summary Renders one root element whose class list is the merged theme base, the
 * `dcf-grid-<gap>` modifier when `gap` is set, the match, divider and bordered modifiers, the
 * `dcf-child-width-<childWidth>` modifier when `childWidth` is set and the caller classes.
 * @param {DecafGridProps} props - Grid layout, styling and content props.
 * @returns {React.ReactElement} The rendered grid root.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafGrid gap="small" match>
 *   <DecafCol width="half">Left</DecafCol>
 * </DecafGrid>
 * ```
 */
export function DecafGrid({
  theme,
  gap = "small",
  match = false,
  divider = false,
  bordered = false,
  childWidth,
  className = "",
  ref,
  children,
}: DecafGridProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IGridTheme>(gridTheme, theme);
  const classes = [
    resolvedTheme.base,
    gap && `dcf-grid-${gap}`,
    match && "dcf-grid-match",
    divider && "dcf-grid-divider",
    bordered && "dcf-grid-bordered",
    childWidth && `dcf-child-width-${childWidth}`,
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
