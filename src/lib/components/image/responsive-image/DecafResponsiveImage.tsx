/**
 * @module lib/components/image/responsive-image
 * @description Fixed-layout responsive image demo component.
 * @summary Exposes {@link DecafResponsiveImage}, which renders the fixed
 * `/assets/images/grid-image/image-01.svg` asset inside the `responsiveImageTheme` slots.
 */
import React from "react";
import { safeImageSrc } from "../../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { IResponsiveImageTheme } from "./theme.js";
import { responsiveImageTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafResponsiveImage}.
 * @summary The only functional prop is the `theme` override; `locale` and `uid` are accepted
 * for API parity.
 * @memberOf module:for-react
 */
export interface DecafResponsiveImageProps {
  /** @description Consumer theme override merged one level deep over {@link responsiveImageTheme}. */
  theme?: ThemeOverride<IResponsiveImageTheme>;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
}

/**
 * @description Fixed responsive image demo.
 * @summary Renders `div[wrap] > div[frame] > img[image]` over the fixed
 * `/assets/images/grid-image/image-01.svg` asset (alt `Cover`), with the source validated
 * through `safeImageSrc`.
 * @param {DecafResponsiveImageProps} props - Theme and parity props.
 * @returns {React.ReactElement} The rendered responsive image markup.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafResponsiveImage theme={{ frame: "rounded-xl" }} />
 * ```
 */
export function DecafResponsiveImage({
  theme,
}: DecafResponsiveImageProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IResponsiveImageTheme>(
    responsiveImageTheme,
    theme
  );
  return (
    <div className={resolvedTheme.wrap}>
      <div className={resolvedTheme.frame}>
        <img
          src={safeImageSrc("/assets/images/grid-image/image-01.svg") ?? undefined}
          alt="Cover"
          className={resolvedTheme.image}
        />
      </div>
    </div>
  );
}
