/**
 * @module lib/utils/constants
 * @description Shared constants used by the React services, helpers and components.
 * @summary Exposes the CRUD operation roles, the component translation keys, the
 * form layout gap vocabulary, file input error keys and the language storage key.
 */
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { CrudOperations } from "@decaf-ts/db-decorators";
import { LayoutGridGaps } from "@decaf-ts/ui-decorators";

/**
 * @description Runtime list of the supported CRUD operation roles.
 * @summary Mirrors the `CrudOperations` union (a type-only construct) so consumers
 * can validate and normalize route operation values.
 * @const CrudOperationRoles
 * @memberOf module:lib/utils/constants
 */
export const CrudOperationRoles = [
  OperationKeys.CREATE,
  OperationKeys.READ,
  OperationKeys.UPDATE,
  OperationKeys.DELETE,
] as CrudOperations[];

/**
 * @description Translation keys shared by component titles.
 * @summary Holds the fallback title key used when a component has no explicit title.
 * @property {string} title - Default component title translation key.
 * @const ComponentKeys
 * @memberOf module:lib/utils/constants
 */
export const ComponentKeys = {
  title: "title",
};

/**
 * @description Gap values accepted by the `gap` input of the form components.
 * @summary Extends the ui-decorators `LayoutGridGaps` (`small`, `medium`, `large`)
 * with the form vocabulary: `default` is the base grid gutter with no modifier
 * class and `none` collapses the grid.
 * @property {string} default - Base form grid gutter.
 * @property {string} small - Small gutter.
 * @property {string} medium - Medium gutter.
 * @property {string} large - Large gutter.
 * @property {string} none - Collapsed grid with no spacing.
 * @const FormLayoutGaps
 * @memberOf module:lib/utils/constants
 */
export const FormLayoutGaps = {
  default: "default",
  small: LayoutGridGaps.small,
  medium: LayoutGridGaps.medium,
  large: LayoutGridGaps.large,
  none: "none",
} as const;

/**
 * @description Gap a form component uses when its `gap` input and model props declare none.
 * @const FORM_LAYOUT_GAP
 * @memberOf module:lib/utils/constants
 */
export const FORM_LAYOUT_GAP = FormLayoutGaps.medium;

/**
 * @description Validation error keys returned by file constraint checks.
 * @property {string} notAllowed - The file type is not in the accepted list.
 * @property {string} maxSize - The file exceeds the maximum allowed size.
 * @const InputComponentErrors
 * @memberOf module:lib/utils/constants
 */
export const InputComponentErrors = {
  notAllowed: "not_allowed",
  maxSize: "max_size",
} as const;

/**
 * @description Local storage key under which the active language is persisted.
 * @summary Read back by {@link RgxI18nProvider} at bootstrap to restore the last
 * selected language across reloads and written by the language toggle.
 * @const {string}
 * @memberOf module:lib/utils/constants
 */
export const DCF_LANG_STORAGE_KEY = "dcf-lang";
