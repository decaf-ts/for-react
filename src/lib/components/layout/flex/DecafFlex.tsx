/**
 * @module lib/components/layout/flex
 * @description Decaf flex container.
 * @summary Exposes {@link DecafFlex}, a single root element whose class list carries the
 * `dcf-flex` contract plus the configured justify, align, direction, wrap and gap modifiers.
 */
import React from "react";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { LayoutGridGap } from "../../../shared/types.js";
import type { IFlexTheme } from "./theme.js";
import { flexTheme } from "./theme.js";

/**
 * @description Justification values accepted by {@link DecafFlex}.
 * @typeDef FlexJustify
 * @memberOf module:for-react
 */
export type FlexJustify = "left" | "center" | "right" | "between" | "around";

/**
 * @description Alignment values accepted by {@link DecafFlex}.
 * @typeDef FlexAlign
 * @memberOf module:for-react
 */
export type FlexAlign = "stretch" | "top" | "middle" | "bottom";

/**
 * @description Flex direction values accepted by {@link DecafFlex}.
 * @typeDef FlexDirection
 * @memberOf module:for-react
 */
export type FlexDirection = "row" | "row-reverse" | "column" | "column-reverse";

/**
 * @description Wrap values accepted by {@link DecafFlex}.
 * @typeDef FlexWrap
 * @memberOf module:for-react
 */
export type FlexWrap = "wrap" | "nowrap" | "wrap-reverse";

/**
 * @description Public props accepted by {@link DecafFlex}.
 * @summary Keeps the for-angular flex input names, defaults and unions; projected content
 * becomes `children` and the React 19 `ref` prop attaches to the root element.
 * @memberOf module:for-react
 */
export interface DecafFlexProps {
  /** @description Consumer theme override merged one level deep over {@link flexTheme}. */
  theme?: ThemeOverride<IFlexTheme>;
  /** @description Horizontal justification modifier (`dcf-flex-<justify>`). */
  justify?: FlexJustify;
  /** @description Cross-axis alignment modifier (`dcf-flex-<align>`). */
  align?: FlexAlign;
  /** @description Flex direction modifier (`dcf-flex-<direction>`). */
  direction?: FlexDirection;
  /** @description Wrap modifier (`dcf-flex-<wrap>`). */
  wrap?: FlexWrap;
  /** @description Grid gap preset or custom value emitted as `dcf-grid-<gap>`; default empty. */
  gap?: LayoutGridGap | string;
  /** @description Additional classes appended to the computed classes. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description React 19 ref attached to the root element. */
  ref?: React.Ref<HTMLDivElement>;
  /** @description Projected flex children. */
  children?: React.ReactNode;
}

/**
 * @description UIKit-style flex container.
 * @summary Renders one root element whose class list is the merged theme base followed by one
 * `dcf-flex-*` modifier per set input, the `dcf-grid-<gap>` class when `gap` is set and the
 * caller classes. With no modifiers the class list is exactly `dcf-flex`.
 * @param {DecafFlexProps} props - Flex layout, styling and content props.
 * @returns {React.ReactElement} The rendered flex root.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafFlex justify="between" align="middle" gap="small">
 *   <span>Left</span>
 *   <span>Right</span>
 * </DecafFlex>
 * ```
 */
export function DecafFlex({
  theme,
  justify,
  align,
  direction,
  wrap,
  gap = "",
  className = "",
  ref,
  children,
}: DecafFlexProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IFlexTheme>(flexTheme, theme);
  const classes = [
    resolvedTheme.base,
    justify && `dcf-flex-${justify}`,
    align && `dcf-flex-${align}`,
    direction && `dcf-flex-${direction}`,
    wrap && `dcf-flex-${wrap}`,
    gap && `dcf-grid-${gap}`,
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
