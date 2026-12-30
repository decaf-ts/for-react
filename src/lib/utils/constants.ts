/**
 * @module lib/utils/constants
 * @description Shared constants used by the React services, helpers and components.
 * @summary Exposes the CRUD operation roles, the component translation keys, the
 * form layout gap vocabulary, file input error keys and the language storage key.
 */
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { CrudOperations } from "@decaf-ts/db-decorators";
import { LayoutGridGaps } from "@decaf-ts/ui-decorators";
import type {
  DecafSpinnerOptions,
  DecafToastOptions,
} from "@decaf-ts/ui-decorators";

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
 * @description Default modal presentation options.
 * @summary Supplies the baseline behavior used when library components open a modal:
 * backdrop, animation, dismissal and focus-trap settings.
 * @property {string} component - Component identifier or selector for the modal content.
 * @property {boolean} showBackdrop - Whether the modal backdrop is visible.
 * @property {boolean} backdropDismiss - Whether backdrop interaction dismisses the modal.
 * @property {boolean} animated - Whether modal transitions are animated.
 * @property {boolean} canDismiss - Whether the modal can be dismissed.
 * @property {boolean} showBackdropTapClose - Whether backdrop taps close the modal.
 * @property {boolean} focusTrap - Whether focus remains trapped inside the modal.
 * @const DefaultModalOptions
 * @memberOf module:lib/utils/constants
 */
export const DefaultModalOptions = {
  component: "",
  showBackdrop: true,
  backdropDismiss: false,
  animated: true,
  canDismiss: true,
  showBackdropTapClose: true,
  focusTrap: true,
};

/**
 * @description Baseline loading overlay settings merged before any caller override.
 * @summary Defines the default message, spinner design, classes and backdrop behavior for the
 * shared loading overlay.
 * @const DEFAULT_SPINNER_OPTIONS
 * @type {DecafSpinnerOptions}
 * @memberOf module:lib/utils/constants
 */
export const DEFAULT_SPINNER_OPTIONS: DecafSpinnerOptions = {
  cssClass: "decaf-loading",
  duration: undefined,
  message: "Loading...",
  spinner: "crescent",
  backdropDismiss: false,
  showBackdrop: true,
  animated: true,
};

/**
 * @description Baseline toast settings merged before any caller override.
 * @summary Defines the default duration, position and animation behavior for created toasts.
 * @const DEFAULT_TOAST_OPTIONS
 * @type {Partial<DecafToastOptions>}
 * @memberOf module:lib/utils/constants
 */
export const DEFAULT_TOAST_OPTIONS: Partial<DecafToastOptions> = {
  duration: 3000,
  position: "top",
  animated: true,
};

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
 * @description Mapping of form gap values to layout grid presets.
 * @summary Translates the form gap vocabulary into the `DecafLayout`/`DecafGrid` gap
 * values: `default` is the base gutter with no modifier class, `none` collapses the grid.
 * @property {string} default - Base grid gutter, mapped to `LayoutGridGaps.none` (no modifier).
 * @property {string} small - Small gutter.
 * @property {string} medium - Medium gutter.
 * @property {string} large - Large gutter.
 * @property {string} none - Collapsed grid.
 * @const FORM_LAYOUT_GRID_GAPS
 * @memberOf module:lib/utils/constants
 */
export const FORM_LAYOUT_GRID_GAPS = {
  default: LayoutGridGaps.none,
  small: LayoutGridGaps.small,
  medium: LayoutGridGaps.medium,
  large: LayoutGridGaps.large,
  none: LayoutGridGaps.collapse,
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
