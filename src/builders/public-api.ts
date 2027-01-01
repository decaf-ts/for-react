/**
 * @module builders/public-api
 * @description Public API for the Builders secondary entry point.
 * @summary Exposes the dashboard builder component, its theme, catalog and types, and the model
 * builder component with its theme and the types of its props, configuration, output and state.
 * Mirrors the for-angular `builders` entry. Lives in its own entry point so the root bundle
 * does not import `gridstack`; because the entry is one bundle, a consumer of the model builder
 * installs `gridstack` too (optional peer).
 */
export { DecafBuilderDashboard } from "./dashboard/DecafBuilderDashboard.js";
export type {
  DecafBuilderDashboardHandle,
  DecafBuilderDashboardProps,
} from "./dashboard/DecafBuilderDashboard.js";
export type {
  DashDocument,
  DashPaletteEntry,
  DashPlacement,
} from "./dashboard/builder-dashboard.types.js";
export {
  buildDashboardModel,
  gridNodesToPlacements,
  placementToNode,
  serializeDocument,
} from "./dashboard/builder-dashboard.utils.js";
export {
  dashboardCatalog,
  dashboardPalette,
  isDashboardTagRegistered,
  resolveDashboardEntry,
} from "./dashboard/dashboard-catalog.js";
export type { DashboardCatalog } from "./dashboard/dashboard-catalog.js";
export {
  BUILDER_DASHBOARD_EDIT_BUTTON_POSITIONS,
  builderDashboardTheme,
  DASHBOARD_CELL_HEIGHTS,
  DASHBOARD_GAP_MARGINS,
  PALETTE_DRAG_CLASS,
  PALETTE_DRAG_SELECTOR,
} from "./dashboard/theme.js";
export type {
  BuilderDashboardEditButtonPosition,
  BuilderDashboardMode,
  DashboardDensity,
  DashboardGap,
  DashboardLayout,
  IBuilderDashboardTheme,
} from "./dashboard/theme.js";
export { DecafModelBuilder } from "./model/DecafModelBuilder.js";
export type { DecafModelBuilderProps } from "./model/DecafModelBuilder.js";
export { ModelBuilderBlacklist } from "./model/model-builder.helpers.js";
export type { ModelBuilderBlacklistKey } from "./model/model-builder.helpers.js";
export { modelBuilderTheme } from "./model/theme.js";
export type {
  ComponentTag,
  InnerModelErrors,
  IModelBuilderTheme,
  LayoutCol,
  ModelBuilderDefinitionState,
  ModelConfig,
  OrderValue,
  PropType,
  PropertyConfig,
  RenderComponentExtra,
  RenderComponentExtraKind,
  RenderComponentOption,
  UIElementConfig,
  UILayoutConfig,
  UiChildConfig,
  ValidatorConfig,
} from "./model/theme.js";
export { registerBuilderComponents } from "./register-builders.js";
