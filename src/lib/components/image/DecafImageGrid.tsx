/**
 * @module lib/components/image/DecafImageGrid
 * @description Responsive image grid with optional captions.
 * @summary Exposes {@link DecafImageGrid}, a responsive grid over an `images` array where
 * captionless entries render a plain cell and captioned entries compose {@link DecafImage}.
 */
import React from "react";
import { safeImageSrc } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafImage } from "./DecafImage.js";
import type { IImageGridTheme } from "./theme.js";
import { imageGridTheme } from "./theme.js";

/**
 * @description One entry of a {@link DecafImageGrid}.
 * @summary Carries the image source, optional alternative text and optional caption; the
 * caption is rendered literally in a `<figcaption>` when non-empty.
 * @interface ImageGridEntry
 * @memberOf module:for-react
 */
export interface ImageGridEntry {
  src: string;
  alt?: string;
  caption?: string;
}

/** Responsive grid classes per logical column count. */
const GRID_COLUMNS: Record<1 | 2 | 3, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3",
};

/**
 * @description Public props accepted by {@link DecafImageGrid}.
 * @summary Keeps the for-angular image grid input names, defaults and unions.
 * @memberOf module:for-react
 */
export interface DecafImageGridProps {
  /** @description Consumer theme override merged one level deep over {@link imageGridTheme}. */
  theme?: ThemeOverride<IImageGridTheme>;
  /** @description Grid images; each cell is keyed by `image.src`. */
  images: ImageGridEntry[];
  /** @description Logical column count; unknown values fall back to `2`. */
  columns?: 1 | 2 | 3;
  /** @description Extra classes appended to the grid wrapper; default `''`. */
  className?: string;
  /** @description Native `loading` attribute forwarded to every rendered `<img>`; default `lazy`. */
  loading?: "eager" | "lazy";
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
}

/**
 * @description Responsive image grid over an `images` array.
 * @summary The wrapper carries `grid gap-5 ${cols[columns]} ${className}`; a captionless entry
 * renders `<div><img/></div>` carrying `imageGridTheme.image`, and a captioned entry renders
 * `<figure>DecafImage + figcaption</figure>`. Every source passes `safeImageSrc`; a rejected
 * value omits the `src` attribute. Cells are keyed by `image.src`.
 * @param {DecafImageGridProps} props - Images, columns, class and theme props.
 * @returns {React.ReactElement} The rendered grid wrapper.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafImageGrid
 *   images={[{ src: "/img/a.svg", alt: "A" }, { src: "/img/b.svg", caption: "B" }]}
 *   columns={2}
 * />
 * ```
 */
export function DecafImageGrid({
  theme,
  images,
  columns = 2,
  className = "",
  loading = "lazy",
}: DecafImageGridProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IImageGridTheme>(imageGridTheme, theme);
  const columnsClass = GRID_COLUMNS[columns] ?? GRID_COLUMNS[2];
  const gridClass = `grid gap-5 ${columnsClass} ${className}`;
  return (
    <div className={gridClass}>
      {images.map((image) =>
        image.caption ? (
          <figure key={image.src} className={resolvedTheme.figure}>
            <DecafImage
              src={image.src}
              alt={image.alt ?? ""}
              loading={loading}
              className={resolvedTheme.image}
            />
            <figcaption className={resolvedTheme.figcaption}>
              {image.caption}
            </figcaption>
          </figure>
        ) : (
          <div key={image.src}>
            <img
              src={safeImageSrc(image.src) ?? undefined}
              alt={image.alt ?? ""}
              loading={loading}
              className={resolvedTheme.image}
            />
          </div>
        )
      )}
    </div>
  );
}
