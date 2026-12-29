/**
 * @module lib/components/image/two-column-image-grid
 * @description Fixed two-column image grid demo component.
 * @summary Exposes {@link DecafTwoColumnImageGrid}, which renders the fixed
 * `/assets/images/grid-image/image-02.svg` and `image-03.svg` assets inside the
 * `twoColumnImageGridTheme` slots.
 */
import React from "react";
import { safeImageSrc } from "../../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { ITwoColumnImageGridTheme } from "./theme.js";
import { twoColumnImageGridTheme } from "./theme.js";

/** Fixed image sources rendered by the two-column demo grid. */
const FIXED_IMAGES = [
  "/assets/images/grid-image/image-02.svg",
  "/assets/images/grid-image/image-03.svg",
];

/**
 * @description Public props accepted by {@link DecafTwoColumnImageGrid}.
 * @summary The only functional prop is the `theme` override; `locale` and `uid` are accepted
 * for API parity.
 * @memberOf module:for-react
 */
export interface DecafTwoColumnImageGridProps {
  /** @description Consumer theme override merged one level deep over {@link twoColumnImageGridTheme}. */
  theme?: ThemeOverride<ITwoColumnImageGridTheme>;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
}

/**
 * @description Fixed two-column image grid demo.
 * @summary Renders `div[grid] > div > img[image]` for each of its two fixed assets (alt `''`),
 * with every source validated through `safeImageSrc`.
 * @param {DecafTwoColumnImageGridProps} props - Theme and parity props.
 * @returns {React.ReactElement} The rendered two-column grid markup.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafTwoColumnImageGrid theme={{ grid: "gap-3" }} />
 * ```
 */
export function DecafTwoColumnImageGrid({
  theme,
}: DecafTwoColumnImageGridProps): React.ReactElement {
  const resolvedTheme = mergeTheme<ITwoColumnImageGridTheme>(
    twoColumnImageGridTheme,
    theme
  );
  return (
    <div className={resolvedTheme.grid}>
      {FIXED_IMAGES.map((src) => (
        <div key={src}>
          <img
            src={safeImageSrc(src) ?? undefined}
            alt=""
            className={resolvedTheme.image}
          />
        </div>
      ))}
    </div>
  );
}
