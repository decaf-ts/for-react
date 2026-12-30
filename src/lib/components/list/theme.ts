/**
 * @module lib/components/list/theme
 * @description List rendering metadata types and theme class map for the list component.
 * @summary Holds the metadata contract derived from a decorated model and the base class applied
 * to the list root element. Class strings are copied byte for byte from the for-angular
 * `list/theme.ts` at the pinned reference commit.
 */
import type { MapperEntry } from "../../engine/types.js";

/**
 * @description List rendering metadata derived from a decorated model.
 * @typedef {Object} IListMetadata
 * @property {string} tag - Registered selector of the list item renderer.
 * @property {Record<string, MapperEntry>} mapper - Mapping from list positions to record fields
 * or parser entries.
 * @memberOf module:lib/components/list/theme
 */
export interface IListMetadata {
  /** @description Registered tag for the component used to render each list item. */
  tag: string;
  /** @description Mapping rules used to populate list item renderer inputs. */
  mapper: Record<string, MapperEntry>;
}

/**
 * @description Base class applied to the list root element, always rendered.
 * @summary Caller classes provided through `className` are appended to this slot. The root wraps
 * the whole list markup (refresher, actions, rows/pager and skeleton/empty states), so
 * `className` stays present while the list is empty or loading. The rows wrapper inside it
 * carries the static `dcf-list-rows` hook instead.
 * @const ListComponentClass
 * @memberOf module:lib/components/list/theme
 */
export const ListComponentClass = "dcf-list-component";

/**
 * @description Class map of the list component.
 * @summary Exposes the list root class as a theme slot so consumers can override it through the
 * `theme` prop.
 * @interface IListTheme
 * @memberOf module:lib/components/list/theme
 */
export interface IListTheme {
  readonly base: string;
}

/**
 * @description Default theme of the list component.
 * @const listTheme
 * @type {IListTheme}
 * @memberOf module:lib/components/list/theme
 */
export const listTheme = {
  base: ListComponentClass,
} as const satisfies IListTheme;
