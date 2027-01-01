/**
 * @module module:for-react.builders.dashboard.dashboard-catalog
 * @description Palette catalog for dashboard-selectable components.
 * @summary React counterpart of the for-angular `DcfDashboardCatalogService`: consumes the
 * flavor-neutral `@dashcomponent()` registry in `@decaf-ts/ui-decorators` and exposes a resolved
 * palette plus a tag whitelist used to validate untrusted persisted compositions (AC-12).
 */

import {
  dashComponentDefinitionOf,
  dashComponents,
} from "@decaf-ts/ui-decorators";
import type { DashPaletteEntry } from "./builder-dashboard.types.js";

/**
 * @description Resolves the dashboard palette from the `@dashcomponent()` registry.
 * @summary Any constructor or function registered by `@dashcomponent()` is statically
 * importable (AC-10) and becomes a palette entry. The palette is bounded by that registry, so
 * undecorated components never appear (AC-2). Entries are deduplicated by tag, so a component
 * decorated from several modules yields a single palette entry.
 * @return {DashPaletteEntry[]} The resolved palette entries.
 * @function dashboardPalette
 * @memberOf module:for-react.builders.dashboard.dashboard-catalog
 */
export function dashboardPalette(): DashPaletteEntry[] {
  const byTag = new Map<string, DashPaletteEntry>();
  for (const ctor of dashComponents()) {
    const entry = { ...dashComponentDefinitionOf(ctor), ctor };
    byTag.set(entry.tag, entry);
  }
  return [...byTag.values()];
}

/**
 * @description Validates a component tag against the palette registry.
 * @summary The tag whitelist for untrusted persisted compositions (AC-12): unknown tags are
 * rejected and never resolved to a component.
 * @param {string} tag - The tag to validate.
 * @return {boolean} True when the tag belongs to a registered palette component.
 * @function isDashboardTagRegistered
 * @memberOf module:for-react.builders.dashboard.dashboard-catalog
 */
export function isDashboardTagRegistered(tag: string): boolean {
  return dashboardPalette().some((entry) => entry.tag === tag);
}

/**
 * @description Resolves a single palette entry by tag.
 * @summary Returns the normalized definition (with constructor) or undefined when the tag is
 * not registered.
 * @param {string} tag - The component tag to resolve.
 * @return {DashPaletteEntry | undefined} The palette entry, or undefined.
 * @function resolveDashboardEntry
 * @memberOf module:for-react.builders.dashboard.dashboard-catalog
 */
export function resolveDashboardEntry(
  tag: string
): DashPaletteEntry | undefined {
  return dashboardPalette().find((entry) => entry.tag === tag);
}

/**
 * @description Catalog object grouping the palette lookups; injectable as the component
 * `catalog` prop for hosts and tests.
 * @interface DashboardCatalog
 * @memberOf module:for-react.builders.dashboard.dashboard-catalog
 */
export interface DashboardCatalog {
  /** Returns the resolved palette entries. */
  palette(): DashPaletteEntry[];
  /** Reports whether a tag belongs to the registered palette. */
  isRegistered(tag: string): boolean;
  /** Resolves one palette entry by tag. */
  resolve(tag: string): DashPaletteEntry | undefined;
}

/** Default catalog over the shared `@dashcomponent()` registry. */
export const dashboardCatalog: DashboardCatalog = {
  palette: dashboardPalette,
  isRegistered: isDashboardTagRegistered,
  resolve: resolveDashboardEntry,
};
