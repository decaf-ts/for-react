/**
 * @module lib/components/image/theme
 * @description Theme of the image and image grid components.
 * @summary Holds the class slots consumed by {@link DecafImage} and {@link DecafImageGrid}.
 * Class strings are copied byte for byte from the for-angular `image.theme.ts` and
 * `image-grid.theme.ts` at the pinned reference commit.
 */

/**
 * @description Class map describing the visual contract of the image component.
 * @summary Every slot is a plain Tailwind class string; the caller-supplied `className` prop is
 * appended by the component next to the base slots.
 * @property {string} wrap - Cropping wrapper around the image.
 * @property {string} imageFluid - Fluid width fallback applied when `width` is not provided.
 * @property {string} imageBase - Base rounding of the rendered image.
 * @property {string} figure - Semantic `<figure>` wrapper, rendered only when a caption is set.
 * @property {string} figcaption - Caption text under the image, rendered only when a caption is set.
 * @interface IImageTheme
 * @memberOf module:lib/components/image/theme
 */
export interface IImageTheme {
  readonly wrap: string;
  readonly imageFluid: string;
  readonly imageBase: string;
  readonly figure: string;
  readonly figcaption: string;
}

/**
 * @description Theme of the image component.
 * @summary Written with `as const satisfies` so the literal class strings survive while the
 * compiler checks every slot against {@link IImageTheme}.
 * @const imageTheme
 * @type {IImageTheme}
 * @memberOf module:lib/components/image/theme
 */
export const imageTheme = {
  wrap: 'relative overflow-hidden',
  imageFluid: 'w-full',
  imageBase: 'rounded-xl',
  figure: 'm-0 flex flex-col gap-2',
  figcaption: 'text-sm text-gray-600 dark:text-gray-300',
} as const satisfies IImageTheme;

/**
 * @description Class map describing the visual contract of the image grid component.
 * @summary Every slot is a plain Tailwind class string; a class that changes between palettes
 * carries its `dark:` counterpart in the same string.
 * @property {string} image - Single image inside a grid cell.
 * @property {string} figure - Semantic `<figure>` wrapper of a captioned grid cell.
 * @property {string} figcaption - Caption text under a captioned grid image.
 * @interface IImageGridTheme
 * @memberOf module:lib/components/image/theme
 */
export interface IImageGridTheme {
  readonly image: string;
  readonly figure: string;
  readonly figcaption: string;
}

/**
 * @description Theme of the image grid component.
 * @summary Written with `as const satisfies` so the literal class strings survive while the
 * compiler checks every slot against {@link IImageGridTheme}.
 * @const imageGridTheme
 * @type {IImageGridTheme}
 * @memberOf module:lib/components/image/theme
 */
export const imageGridTheme = {
  image: 'w-full border border-gray-200 rounded-xl dark:border-gray-700',
  figure: 'm-0 flex flex-col gap-2',
  figcaption: 'text-sm text-gray-600 dark:text-gray-300',
} as const satisfies IImageGridTheme;
