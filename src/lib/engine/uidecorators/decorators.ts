/**
 * @module lib/engine/uidecorators/decorators
 * @description React-typed wrappers over the `@decaf-ts/ui-decorators` route and guard decorators.
 * @summary Exposes `@uiroutes`, `@uipage`, and `@uiguard`, plus slot-specific guard decorators.
 * The decorators are implemented by `@decaf-ts/ui-decorators`; these wrappers only narrow the
 * guard callback and page component types for this library's consumers.
 * `@uiguard(config?, inheritKeys?, handler?)` accepts a bare handler function or guard class as
 * `canActivate` or an `IUiGuardSlots` object; each slot decorator delegates to `@uiguard` with its
 * selected slot.
 */
import {
  uicanactivate as uidecoratorsUicanactivate,
  uicanactivatechild as uidecoratorsUicanactivatechild,
  uicandeactivate as uidecoratorsUicandeactivate,
  uicanmatch as uidecoratorsUicanmatch,
  uiguard as uidecoratorsUiguard,
  uipage as uidecoratorsUipage,
  uiroutes as uidecoratorsUiroutes,
  type UIFunctionLike,
} from "@decaf-ts/ui-decorators";
import type { IUiGuardSlots, IUiPageConfig } from "./interfaces.js";
import type { UiGuardInheritance } from "./types.js";
import type {
  UiGuardClass,
  UiGuardFunction,
} from "./interfaces.js";

/**
 * @description Marks a class as a route table.
 * @summary Records the class name and optional properties for `toReactRoutes` to recognize as a
 * source of `@uipage` declarations.
 * @param {Record<string, unknown>} [props] - Optional metadata associated with the route table.
 * @return {ClassDecorator} A class decorator that records route collection metadata.
 * @function uiroutes
 * @category Class Decorators
 */
export function uiroutes(props?: Record<string, unknown>) {
  return uidecoratorsUiroutes(props);
}

/**
 * @description Declares a routed page on a class field.
 * @summary Records the route configuration; the field's reflected type can
 * select its page component during route transformation.
 * @template P - Page component shape used to type page inputs.
 * @param {IUiPageConfig<P>} config - Route and page configuration to record.
 * @return {PropertyDecorator} A property decorator that records the route configuration.
 * @function uipage
 * @category Property Decorators
 */
export function uipage<P = Record<string, unknown>>(config: IUiPageConfig<P>) {
  return uidecoratorsUipage(config);
}

/**
 * @description Records route access keys, inheritance policy, and optional React guard callbacks.
 * @summary The third argument accepts a bare function or guard class for `canActivate` or an
 * `IUiGuardSlots` object selecting one or more slots. Slot decorators delegate to this decorator.
 * When `config` is omitted, callback metadata is recorded without guard configuration, allowing
 * the slot decorators to stack with `@uiguard(config)` on the same field.
 * @template G - Shape of the application-specific access keys.
 * @param {G} [config] - Application access keys recorded on the route.
 * @param {UiGuardInheritance} [inheritKeys=true] - Inheritance mode for this route and descendants.
 * @param {UIFunctionLike | UiGuardFunction | UiGuardClass<"canActivate"> | IUiGuardSlots} [handler={}] - Callback or guard class for `canActivate`, or callbacks keyed by guard slot.
 * @return {PropertyDecorator} A property decorator that records guard settings and callbacks.
 * @function uiguard
 * @category Property Decorators
 */
export function uiguard<G extends object = Record<string, unknown>>(
  config?: G,
  inheritKeys: UiGuardInheritance = true,
  handler:
    | UIFunctionLike
    | UiGuardFunction
    | UiGuardClass<"canActivate">
    | IUiGuardSlots = {}
) {
  return uidecoratorsUiguard(config, inheritKeys, handler as UIFunctionLike);
}

/**
 * @description Selects the `canActivate` slot for a route.
 * @summary Delegates to `uiguard` with the callback assigned to the `canActivate` slot.
 * @param {UiGuardFunction | UiGuardClass<"canActivate">} fn - Callback or guard class recorded for the route's activation check.
 * @return {PropertyDecorator} A property decorator that records the callback.
 * @function uicanactivate
 * @category Property Decorators
 */
export function uicanactivate(
  fn: UiGuardFunction | UiGuardClass<"canActivate">
) {
  return uidecoratorsUicanactivate(fn as UIFunctionLike);
}

/**
 * @description Selects the `canActivateChild` slot for a route.
 * @summary Delegates to `uiguard` with the callback assigned to the `canActivateChild` slot.
 * @param {UiGuardFunction | UiGuardClass<"canActivateChild">} fn - Callback or guard class recorded for child activation checks.
 * @return {PropertyDecorator} A property decorator that records the callback.
 * @function uicanactivatechild
 * @category Property Decorators
 */
export function uicanactivatechild(
  fn: UiGuardFunction | UiGuardClass<"canActivateChild">
) {
  return uidecoratorsUicanactivatechild(fn as UIFunctionLike);
}

/**
 * @description Selects the `canMatch` slot for a route.
 * @summary Delegates to `uiguard` with the callback assigned to the `canMatch` slot.
 * @param {UiGuardFunction | UiGuardClass<"canMatch">} fn - Callback or guard class recorded for route matching.
 * @return {PropertyDecorator} A property decorator that records the callback.
 * @function uicanmatch
 * @category Property Decorators
 */
export function uicanmatch(fn: UiGuardFunction | UiGuardClass<"canMatch">) {
  return uidecoratorsUicanmatch(fn as UIFunctionLike);
}

/**
 * @description Selects the `canDeactivate` slot for a route component.
 * @summary Delegates to `uiguard` with the callback assigned to the `canDeactivate` slot.
 * @param {UiGuardFunction | UiGuardClass<"canDeactivate">} fn - Callback or guard class recorded for component deactivation.
 * @return {PropertyDecorator} A property decorator that records the callback.
 * @function uicandeactivate
 * @category Property Decorators
 */
export function uicandeactivate(
  fn: UiGuardFunction | UiGuardClass<"canDeactivate">
) {
  return uidecoratorsUicandeactivate(fn as UIFunctionLike);
}
