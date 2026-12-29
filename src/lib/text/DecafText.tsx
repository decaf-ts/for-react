/**
 * @module lib/text
 * @description Standalone text primitive component.
 * @summary Exposes {@link DecafText}, a semantic inline text element with color, size, case
 * transform and partial theme override support.
 */
import React from "react";
import { useRgxBase } from "../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../utils/helpers.js";
import type { ITextTheme, TextColor, TextSize, TextTransform } from "./theme.js";
import { textTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafText}.
 * @summary Keeps the for-angular text input names, defaults and unions; projected content
 * becomes `children`.
 * @memberOf module:for-react
 */
export interface DecafTextProps {
  /** @description Semantic text color; defaults to `primary`. */
  color?: TextColor;
  /** @description Text size preset; defaults to `none` (no size class). */
  size?: TextSize;
  /** @description Text case transform; defaults to `none`. */
  transform?: TextTransform;
  /** @description Optional text content; wins over `children` when non-empty. */
  content?: string;
  /** @description Additional CSS classes appended to the text element. */
  className?: string;
  /** @description Stable identifier applied to the rendered text element when non-empty. */
  uid?: string;
  /** @description Whether the dark palette toggling is enabled; defaults to `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Consumer theme override merged one level deep over {@link textTheme}. */
  theme?: ThemeOverride<ITextTheme>;
  /** @description Text content rendered when `content` is not set. */
  children?: React.ReactNode;
}

/**
 * @description Inline text primitive with semantic color, size and transform classes.
 * @summary Renders `children` (or `content`) inside a single inline span. Defaults to the
 * primary color, no size class and no transform; `theme` overrides any slot one level deep.
 * @param {DecafTextProps} props - Text content, color, size, transform and theme props.
 * @returns {React.ReactElement} The rendered inline text span.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafText color="error" size="medium" transform="uppercase">Alert</DecafText>
 * ```
 */
export function DecafText({
  color = "primary",
  size = "none",
  transform = "none",
  content,
  className = "",
  uid = "",
  enableDarkMode = true,
  theme,
  children,
}: DecafTextProps): React.ReactElement {
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ITextTheme>(textTheme, theme);
  const elementClass = [
    resolvedTheme.base,
    resolvedTheme.color[color],
    resolvedTheme.size[size],
    resolvedTheme.transform[transform],
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <span className={elementClass} id={uid || undefined}>
      {content ? content : children}
    </span>
  );
}
