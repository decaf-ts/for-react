/**
 * @module lib/components/image
 * @description Image surface with optional caption.
 * @summary Exposes {@link DecafImage}, a single `<img>` in a cropping wrapper whose source
 * passes `safeImageSrc` and whose non-empty caption wraps the output in a semantic `<figure>`.
 */
import React from "react";
import { safeImageSrc } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { IImageTheme } from "./theme.js";
import { imageTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafImage}.
 * @summary Keeps the for-angular image input names, defaults and unions; the React 19 `ref` prop
 * is intentionally not exposed (the image family has no engine registration).
 * @memberOf module:for-react
 */
export interface DecafImageProps {
  /** @description Consumer theme override merged one level deep over {@link imageTheme}. */
  theme?: ThemeOverride<IImageTheme>;
  /** @description Image URL; validated through `safeImageSrc` before rendering. */
  src: string;
  /** @description Alternative text rendered on the img element; default `''`. */
  alt?: string;
  /** @description Extra classes appended to the img element; default `''`. */
  className?: string;
  /** @description Optional explicit pixel width; without it the img carries the fluid fallback. */
  width?: number | string;
  /** @description Optional caption rendered in a `<figcaption>`; empty renders no figure. */
  caption?: string;
  /** @description Native `loading` attribute of the rendered `<img>`; default `lazy`. */
  loading?: "eager" | "lazy";
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
}

/**
 * @description Single image in a cropping wrapper with an optional caption.
 * @summary Without `width` the img carries `imageTheme.imageFluid` plus `imageTheme.imageBase`;
 * with `width` the fluid class is dropped and the attribute is set. A rejected `src` (per
 * `safeImageSrc`) omits the attribute and never reaches the DOM. A non-empty `caption` wraps the
 * wrapper in `figure[imageTheme.figure]` and adds `figcaption[imageTheme.figcaption]`.
 * @param {DecafImageProps} props - Source, alt, width, caption and theme props.
 * @returns {React.ReactElement} The rendered image markup.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafImage src="/assets/images/grid-image/image-01.svg" alt="Cover" caption="Figure 1" />
 * ```
 */
export function DecafImage({
  theme,
  src,
  alt = "",
  className = "",
  width,
  caption = "",
  loading = "lazy",
}: DecafImageProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IImageTheme>(imageTheme, theme);
  const safeSrc = safeImageSrc(src) ?? undefined;
  const imageClass = `${!width ? resolvedTheme.imageFluid : ""} ${resolvedTheme.imageBase} ${className}`.trim();
  const img = (
    <img
      src={safeSrc}
      alt={alt}
      width={width}
      loading={loading}
      className={imageClass}
    />
  );
  if (caption) {
    return (
      <figure className={resolvedTheme.figure}>
        <div className={resolvedTheme.wrap}>{img}</div>
        <figcaption className={resolvedTheme.figcaption}>{caption}</figcaption>
      </figure>
    );
  }
  return <div className={resolvedTheme.wrap}>{img}</div>;
}
