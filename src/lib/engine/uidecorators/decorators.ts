/**
 * @module lib/engine/uidecorators/decorators
 * @description Decorators that record route declarations and guard callbacks.
 * @summary Exposes `@uiroutes`, `@uipage`, and `@uiguard`, plus slot-specific
 * guard decorators. `@uiguard(config?, inheritKeys?, handler?)` accepts a bare
 * handler function or guard class as `canActivate` or an `IUiGuardSlots`
 * object; each slot decorator delegates to `@uiguard` with its selected slot.
 */
import { Decoration, Metadata, metadata, propMetadata } from "@decaf-ts/decoration";
import { getUIAttributeKey } from "@decaf-ts/ui-decorators";
import { RouteActivationHandlerKeys, RouteKeys } from "./constants.js";
import type {
  IUiGuardSlots,
  IUiPageConfig,
  IUiRoutesMetadata,
  UiGuardClass,
  UiGuardFunction,
} from "./interfaces.js";
import type { UiGuardInheritance } from "./types.js";

/**
 * @description Marks a class as a route table.
 * @summary Records the class name and optional properties for `toReactRoutes` to
 * recognize as a source of `@uipage` declarations.
 * @param {Record<string, unknown>} [props] - Optional metadata associated with the route table.
 * @return {ClassDecorator} A class decorator that records route collection metadata.
 * @function uiroutes
 * @category Class Decorators
 */
export function uiroutes(props?: Record<string, unknown>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (original: any) => {
    const meta: IUiRoutesMetadata = { name: original.name, props };
    return metadata(Metadata.key(RouteKeys.REFLECT, RouteKeys.ROUTES), meta)(
      original
    );
  };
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (original: any, propertyKey?: any) =>
    propMetadata(getUIAttributeKey(propertyKey, RouteKeys.PAGE), config)(
      original,
      propertyKey
    );
}

/**
 * @description Records route access keys, inheritance policy, and optional guard callbacks.
 * @summary The third argument accepts a bare function or guard class for
 * `canActivate` or an `IUiGuardSlots` object selecting one or more slots. Slot
 * decorators delegate to this decorator. When `config` is omitted, callback
 * metadata is recorded without guard configuration, allowing the slot decorators
 * to stack with `@uiguard(config)` on the same field.
 * @template G - Shape of the application-specific access keys.
 * @param {G} [config] - Application access keys recorded on the route.
 * @param {UiGuardInheritance} [inheritKeys=true] - Inheritance mode for this route and descendants.
 * @param {UiGuardFunction | UiGuardClass<"canActivate"> | IUiGuardSlots} [handler={}] - Callback or guard class for `canActivate`, or callbacks keyed by guard slot.
 * @return {PropertyDecorator} A property decorator that records guard settings and callbacks.
 * @function uiguard
 * @category Property Decorators
 */
export function uiguard<G extends object = Record<string, unknown>>(
  config?: G,
  inheritKeys: UiGuardInheritance = true,
  handler: UiGuardFunction | UiGuardClass<"canActivate"> | IUiGuardSlots = {}
) {
  // A bare function or guard class fills `canActivate`; the object form selects other slots.
  const handlerFn: IUiGuardSlots =
    typeof handler === "function" ? { canActivate: handler } : handler;
  function uiguard(config: G | undefined, inheritKeys: UiGuardInheritance, slots: IUiGuardSlots) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (original: any, propertyKey?: any) => {
      if (config)
        propMetadata(
          getUIAttributeKey(propertyKey, RouteKeys.GUARD),
          { props: config, inheritKeys }
        )(original, propertyKey);
      for (const slot of Object.keys(slots) as (keyof IUiGuardSlots)[])
        propMetadata(
          getUIAttributeKey(propertyKey, RouteActivationHandlerKeys[slot]),
          slots[slot]
        )(original, propertyKey);
    };
  }
  return Decoration.for(RouteKeys.GUARD)
    .define({ decorator: uiguard, args: [config, inheritKeys, handlerFn] })
    .apply();
}

/**
 * @description Selects the `canActivate` slot for a route.
 * @summary Delegates to `uiguard` with the callback assigned to the `canActivate` slot.
 * @param {UiGuardFunction | UiGuardClass<"canActivate">} fn - Callback or guard class recorded for the route's activation check.
 * @return {PropertyDecorator} A property decorator that records the callback.
 * @function uicanactivate
 * @category Property Decorators
 */
export function uicanactivate(fn: UiGuardFunction | UiGuardClass<"canActivate">) {
  return uiguard(undefined, true, { canActivate: fn });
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
  return uiguard(undefined, true, { canActivateChild: fn });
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
  return uiguard(undefined, true, { canMatch: fn });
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
  return uiguard(undefined, true, {
    canDeactivate: fn as IUiGuardSlots["canDeactivate"],
  });
}
