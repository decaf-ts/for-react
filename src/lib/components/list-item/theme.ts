/**
 * @module lib/components/list-item/theme
 * @description Theme, resolved-position and popover element types of the list item component.
 * @summary Holds the class map and the resolved-position and Ionic popover element structural
 * contracts consumed by {@link DecafListItem}. Class strings are copied byte for byte from the
 * for-angular `list/list-item/theme.ts` at the pinned reference commit.
 */

/**
 * @description The text positions a list item can render.
 * @summary Keys mirror the shared `ListItemPositions` contract resolved from a record through a
 * mapper or straight from the mapped entry.
 * @typedef IListItemResolved
 * @memberOf module:lib/components/list-item/theme
 */
export interface IListItemResolved {
  uid: string | number | undefined;
  title: string | undefined;
  description: string | undefined;
  info: string | undefined;
  subinfo: string | undefined;
}

/**
 * @description Structural type for the actions popover element reference.
 * @summary Ionic 9 does not export `HTMLIonPopoverElement` from the package root; the needed
 * surface is the imperative `present()` and `dismiss()` calls, the triggering `event` assignment
 * and the `isOpen` flag cleared when the item is destroyed.
 * @typedef PopoverElement
 * @memberOf module:lib/components/list-item/theme
 */
export type PopoverElement = HTMLElement & {
  dismiss(): Promise<boolean>;
  present(): Promise<void>;
  event?: Event;
  isOpen?: boolean;
};

/**
 * @description Class map of the list item component.
 * @summary Exposes the list item root class as a theme slot.
 * @interface IListItemTheme
 * @memberOf module:lib/components/list-item/theme
 */
export interface IListItemTheme {
  readonly base: string;
}

/**
 * @description Default theme of the list item component.
 * @const listItemTheme
 * @type {IListItemTheme}
 * @memberOf module:lib/components/list-item/theme
 */
export const listItemTheme = {
  base: 'dcf-list-item',
} as const satisfies IListItemTheme;
