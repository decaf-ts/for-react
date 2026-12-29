/**
 * @module lib/components/card/DecafCardSubtitle
 * @description Subtitle line companion of the card surface.
 * @summary Exposes {@link DecafCardSubtitle}, rendered as a level-3 heading inside a card body.
 */
import React from "react";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { ICardSubtitleTheme } from "./theme.js";
import { cardSubtitleTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafCardSubtitle}.
 * @summary Keeps the for-angular companion input names; projected content becomes `children`.
 * @memberOf module:for-react
 */
export interface DecafCardSubtitleProps {
  /** @description Consumer theme override merged one level deep over {@link cardSubtitleTheme}. */
  theme?: ThemeOverride<ICardSubtitleTheme>;
  /** @description Additional classes appended to the subtitle. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Subtitle content. */
  children?: React.ReactNode;
}

/**
 * @description Subtitle line rendered inside the card body.
 * @summary Renders one `<p role="heading" aria-level="3">` carrying
 * `cardSubtitleTheme.base + className` and its children.
 * @param {DecafCardSubtitleProps} props - Theme, class and content props.
 * @returns {React.ReactElement} The rendered subtitle paragraph.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCardSubtitle>Last 7 days</DecafCardSubtitle>
 * ```
 */
export function DecafCardSubtitle({
  theme,
  className = "",
  children,
}: DecafCardSubtitleProps): React.ReactElement {
  const resolvedTheme = mergeTheme<ICardSubtitleTheme>(cardSubtitleTheme, theme);
  return (
    <p
      role="heading"
      aria-level={3}
      className={resolvedTheme.base + className}
    >
      {children}
    </p>
  );
}
