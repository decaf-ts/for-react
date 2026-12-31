/**
 * @module builders/public-api
 * @description Public API for the Builders secondary entry point.
 * @summary Exposes the model builder component, its theme and the types of its props,
 * configuration, output and state. Mirrors the for-angular `builders` entry; the dashboard
 * builder is not ported yet (it waits for the owner decision on the `gridstack` dependency),
 * so this entry imports no optional vendor and the root bundle never depends on one.
 */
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
