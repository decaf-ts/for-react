/**
 * @file Engine barrel.
 * @description Re-exports the rendering engine, component registry, form service, providers,
 * constants, types and adapters that implement Decaf model-driven rendering in React.
 * @summary Single import point for the engine surface.
 */
export * from "./constants.js";
export * from "./types.js";
export * from "./interfaces.js";
export * from "./ComponentRegistry.js";
export * from "./RgxRenderingEngine.js";
export * from "./RgxNodeView.js";
export * from "./render-tree.js";
export * from "./callback-registry.js";
export * from "./form-controls.js";
export * from "./form-field-config.js";
export * from "./form-context.js";
export * from "./RgxFormService.js";
export * from "./ValidatorFactory.js";
export * from "./SessionRamAdapter.js";
export * from "./helpers.js";
export * from "./providers.js";
export * from "./decorators.js";
export {
  DEFAULT_INHERIT_KEYS,
  RouteActivationHandlerKeys,
  RouteKeys,
  uicanactivate,
  uicanactivatechild,
  uicandeactivate,
  uicanmatch,
  uiguard,
  uiCanActivateChildOf,
  uiCanActivateOf,
  uiCanDeactivateOf,
  uiCanMatchOf,
  uiGuardOf,
  uipage,
  uiPageOf,
  uiPagesOf,
  uiroutes,
  uiRouteDecorationOf,
  uiRoutePropertiesOf,
  uiRoutesOf,
  type IDcfUiRouteView,
  type IUiGuardSlots,
  type IUiPageConfig,
  type IUiPageEntry,
  type IUiRoutesMetadata,
  type UiGuardHandler,
  type UiGuardInheritance,
  type UiGuardMetadata,
  type UiPageProps,
} from "@decaf-ts/ui-decorators";
export * from "./routes.js";
export * from "../guards/index.js";
