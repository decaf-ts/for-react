/**
 * @module lib/components/image/three-column-image-grid
 * @description Fixed three-column image grid demo component.
 * @summary Exposes {@link DecafThreeColumnImageGrid}, which renders the fixed
 * `/assets/images/grid-image/image-04.svg`, `image-05.svg` and `image-06.svg` assets inside the
 * `threeColumnImageGridTheme` slots.
 */
import React from "react";
import { safeImageSrc } from "../../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { IThreeColumnImageGridTheme } from "./theme.js";
import { threeColumnImageGridTheme } from "./theme.js";

/** Fixed image sources rendered by the three-column demo grid. */
const FIXED_IMAGES = [
  "/assets/images/grid-image/image-04.svg",
  "/assets/images/grid-image/image-05.svg",
  "/assets/images/grid-image/image-06.svg",
];

/**
 * @description Public props accepted by {@link DecafThreeColumnImageGrid}.
 * @summary The only functional prop is the `theme` override; `locale` and `uid` are accepted
 * for API parity.
 * @memberOf module:for-react
 */
export interface DecafThreeColumnImageGridProps {
  /** @description Consumer theme override merged one level deep over {@link threeColumnImageGridTheme}. */
  theme?: ThemeOverride<IThreeColumnImageGridTheme>;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
}

/**
 * @description Fixed three-column image grid demo.
 * @summary Renders `div[grid] > div > img[image]` for each of its three fixed assets (alt `''`),
 * with every source validated through `safeImageSrc`.
 * @param {DecafThreeColumnImageGridProps} props - Theme and parity props.
 * @returns {React.ReactElement} The rendered three-column grid markup.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafThreeColumnImageGrid theme={{ grid: "gap-3" }} />
 * ```
 */
export function DecafThreeColumnImageGrid({
  theme,
}: DecafThreeColumnImageGridProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IThreeColumnImageGridTheme>(
    threeColumnImageGridTheme,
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
