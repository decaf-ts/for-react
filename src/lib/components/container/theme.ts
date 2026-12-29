/**
 * @module lib/components/container/theme
 * @description Theme constants for the container component.
 * @summary Holds the per-size width modifier classes and vertical padding classes consumed by
 * {@link DecafContainer}. Class strings are copied byte for byte from the for-angular
 * `container/theme.ts` at the pinned reference commit.
 */

/**
 * @description Responsive vertical padding class used when `verticalPadding` is `true` and by
 * the `expand` padding slot.
 * @const ContainerVerticalPaddingClass
 * @memberOf module:lib/components/container/theme
 */
export const ContainerVerticalPaddingClass = 'py-3.75 min-[640px]:py-7.5 min-[992px]:py-10';

/**
 * @description Container size presets that have a dedicated width modifier and padding slot.
 * @typeDef ContainerSizes
 * @memberOf module:lib/components/container/theme
 */
export type ContainerSizes = 'xsmall' | 'small' | 'large' | 'xlarge' | 'expand';

/**
 * @description Vertical padding class per container size.
 * @const ContainerVerticalPaddingClasses
 * @memberOf module:lib/components/container/theme
 */
export const ContainerVerticalPaddingClasses: Record<ContainerSizes, string> = {
  xsmall: 'py-3.75',
  small: 'py-7.5',
  large: 'py-10',
  xlarge: 'py-12.5',
  expand: ContainerVerticalPaddingClass,
};

/**
 * @description Container width modifier class for each supported size.
 * @summary Maps the sizes that have a `dcf-container-*` modifier in the theme's
 * `container.scss`. Sizes without a dedicated modifier resolve to `undefined` and the container
 * keeps its default `1200px` max-width.
 * @const ContainerSizeClasses
 * @memberOf module:lib/components/container/theme
 */
export const ContainerSizeClasses: Partial<Record<ContainerSizes, string>> = {
  xsmall: 'dcf-container-xsmall',
  small: 'dcf-container-small',
  large: 'dcf-container-large',
  xlarge: 'dcf-container-xlarge',
  expand: 'dcf-container-expand',
};

/**
 * @description Class map of the container component.
 * @summary Exposes the width and vertical padding maps as theme slots so consumers can override
 * them through the `theme` prop.
 * @interface IContainerTheme
 * @memberOf module:lib/components/container/theme
 */
export interface IContainerTheme {
  readonly size: Readonly<Partial<Record<ContainerSizes, string>>>;
  readonly verticalPadding: Readonly<Record<ContainerSizes, string>>;
}

/**
 * @description Default theme of the container component.
 * @const containerTheme
 * @type {IContainerTheme}
 * @memberOf module:lib/components/container/theme
 */
export const containerTheme: IContainerTheme = {
  size: ContainerSizeClasses,
  verticalPadding: ContainerVerticalPaddingClasses,
};
