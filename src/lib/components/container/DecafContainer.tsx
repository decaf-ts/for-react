/**
 * @module lib/components/container
 * @description Flexible layout container component.
 * @summary Exposes {@link DecafContainer}, a single `dcf-container` div with width size
 * modifiers, optional flex positioning of its content, vertical padding control and a
 * fullscreen (viewport height) mode.
 */
import React from "react";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { FlexPosition } from "../../shared/types.js";
import type { ContainerSizes, IContainerTheme } from "./theme.js";
import { ContainerVerticalPaddingClass, containerTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafContainer}.
 * @summary Keeps the for-angular container input names, defaults and unions; projected content
 * becomes `children` and the React 19 `ref` prop attaches to the root div.
 * @memberOf module:for-react
 */
export interface DecafContainerProps {
  /** @description Size preset for the container width; default `expand`. */
  size?: ContainerSizes;
  /** @description Whether to use flex layout; default `true`. */
  flex?: boolean;
  /** @description Flex positioning of the container content; default `center`. */
  position?: FlexPosition;
  /** @description Vertical padding: `true` applies responsive padding, `false` omits it, and a
   * container size selects its matching padding scale; default `small`. */
  verticalPadding?: boolean | ContainerSizes;
  /** @description Whether the container fills the viewport height (`min-h-screen`); default `false`. */
  fullscreen?: boolean;
  /** @description Additional classes appended to the computed classes. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Consumer theme override merged one level deep over {@link containerTheme}. */
  theme?: ThemeOverride<IContainerTheme>;
  /** @description React 19 ref attached to the root container div. */
  ref?: React.Ref<Element>;
  /** @description Projected content rendered inside the container. */
  children?: React.ReactNode;
}

/**
 * @description Flexible layout container.
 * @summary Renders one `<div>` whose class list combines `dcf-container`, the selected size
 * modifier, the vertical padding slot, the flex and position utilities, the fullscreen utility
 * and the caller classes. Sizes without a dedicated modifier keep the default max-width.
 * @param {DecafContainerProps} props - Sizing, padding, layout, theme and content props.
 * @returns {React.ReactElement} The rendered container div.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafContainer size="small" position="center">
 *   <p>Content</p>
 * </DecafContainer>
 * ```
 */
export function DecafContainer({
  size = "expand",
  flex = true,
  position = "center",
  verticalPadding = "small",
  fullscreen = false,
  className = "",
  theme,
  ref,
  children,
}: DecafContainerProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IContainerTheme>(containerTheme, theme);
  const sizeClass = resolvedTheme.size[size] ?? "";
  const verticalPaddingClass =
    typeof verticalPadding === "boolean"
      ? verticalPadding
        ? ContainerVerticalPaddingClass
        : ""
      : resolvedTheme.verticalPadding[verticalPadding] ?? "";
  const flexClass = flex ? `dcf-flex dcf-flex-${position}` : "";
  const fullscreenClass = fullscreen ? "min-h-screen" : "";
  const elementClass =
    `dcf-container ${sizeClass} ${verticalPaddingClass} ${flexClass} ${fullscreenClass} ${className}`.trim();

  return (
    <div className={elementClass} ref={ref as React.Ref<HTMLDivElement>}>
      {children}
    </div>
  );
}
