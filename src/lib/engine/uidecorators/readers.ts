/**
 * @module lib/engine/uidecorators/readers
 * @description Readers for the route decorator metadata.
 * @summary Single reading layer for the class/property route decoration the
 * engine consumes: `@uiroutes`, `@uipage` and `@uiguard`, plus their slot
 * callbacks. Model metadata readers live in `src/lib/engine/decoration-readers.ts`
 * and are reused unchanged.
 */
import { Constructor, DecorationKeys, Metadata } from "@decaf-ts/decoration";
import { RouteActivationHandlerKeys, RouteKeys } from "./constants.js";
import type {
  IUiGuardSlots,
  IUiPageConfig,
  IUiPageEntry,
  IUiRoutesMetadata,
} from "./interfaces.js";
import type { UiGuardMetadata } from "./types.js";

/**
 * @description Reads route collection metadata recorded by `@uiroutes()`.
 * @summary Returns the route table name and optional class properties from its
 * class metadata.
 * @param {Constructor<unknown>} cls - Class carrying route decorator metadata.
 * @return {IUiRoutesMetadata | undefined} Route collection metadata when present.
 * @function uiRoutesOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiRoutesOf(
  cls: Constructor<unknown>
): IUiRoutesMetadata | undefined {
  return Metadata.get(cls, Metadata.key(RouteKeys.REFLECT, RouteKeys.ROUTES)) as
    | IUiRoutesMetadata
    | undefined;
}

/**
 * @description Lists decorated route property names in metadata order.
 * @summary Reads the property metadata map created by route property decorators.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @return {string[]} Route property names, or an empty array when none are decorated.
 * @function uiRoutePropertiesOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiRoutePropertiesOf(cls: Constructor<unknown>): string[] {
  const meta = Metadata.get(
    cls,
    Metadata.key(RouteKeys.REFLECT, DecorationKeys.PROPERTIES)
  ) as Record<string, unknown> | undefined;
  return meta ? Object.keys(meta) : [];
}

/**
 * @description Reads route decoration metadata for one decorated property.
 * @summary Returns either the full metadata map or the value under the
 * requested metadata key.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @param {string} prop - Decorated property name.
 * @param {string} [key] - Optional decoration key whose value should be returned.
 * @return {IUiPageConfig} Selected decoration value or full property metadata; undefined when absent.
 * @function uiRouteDecorationOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiRouteDecorationOf(
  cls: Constructor<unknown>,
  prop: string,
  key?: string
): IUiPageConfig {
  const meta = Metadata.get(
    cls,
    Metadata.key(RouteKeys.REFLECT, DecorationKeys.PROPERTIES, prop)
  ) as Record<string, unknown> | undefined;
  return (meta && key ? meta[key] : meta) as IUiPageConfig;
}

/**
 * @description Reads the `@uipage` configuration stored on one class property.
 * @summary Selects the page configuration from the property's route metadata.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @param {string} prop - Decorated property name.
 * @return {IUiPageConfig | undefined} Page configuration when the property has `@uipage` metadata.
 * @function uiPageOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiPageOf(
  cls: Constructor<unknown>,
  prop: string
): IUiPageConfig | undefined {
  return uiRouteDecorationOf(cls, prop, RouteKeys.PAGE);
}

/**
 * @description Lists every decorated page field in declaration order.
 * @summary Combines each `@uipage` configuration with its reflected field type.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @return {IUiPageEntry[]} Page entries in declaration order.
 * @function uiPagesOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiPagesOf(cls: Constructor<unknown>): IUiPageEntry[] {
  return uiRoutePropertiesOf(cls)
    .map((prop) => ({
      prop,
      config: uiPageOf(cls, prop) as IUiPageConfig,
      type: Metadata.type(cls, prop),
    }))
    .filter((entry) => entry.config !== undefined);
}

/**
 * @description Reads the `@uiguard` configuration recorded on a field.
 * @summary Returns the application keys and inheritance setting unchanged, or
 * `undefined` when absent.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @param {string} prop - Decorated property name.
 * @return {UiGuardMetadata | undefined} Guard configuration when present.
 * @function uiGuardOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiGuardOf(
  cls: Constructor<unknown>,
  prop: string
): UiGuardMetadata | undefined {
  return uiRouteDecorationOf(cls, prop, RouteKeys.GUARD) as unknown as
    | UiGuardMetadata
    | undefined;
}

/**
 * @description Reads the callback or guard class selected for the `canActivate` slot.
 * @summary Looks up the callback using `RouteActivationHandlerKeys.canActivate`.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @param {string} prop - Decorated property name.
 * @return {IUiGuardSlots["canActivate"]} The callback or guard class, when recorded.
 * @function uiCanActivateOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiCanActivateOf(
  cls: Constructor<unknown>,
  prop: string
): IUiGuardSlots["canActivate"] {
  return uiRouteDecorationOf(
    cls,
    prop,
    RouteActivationHandlerKeys.canActivate
  ) as unknown as IUiGuardSlots["canActivate"];
}

/**
 * @description Reads the callback or guard class selected for the `canActivateChild` slot.
 * @summary Looks up the callback using `RouteActivationHandlerKeys.canActivateChild`.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @param {string} prop - Decorated property name.
 * @return {IUiGuardSlots["canActivateChild"]} The callback or guard class, when recorded.
 * @function uiCanActivateChildOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiCanActivateChildOf(
  cls: Constructor<unknown>,
  prop: string
): IUiGuardSlots["canActivateChild"] {
  return uiRouteDecorationOf(
    cls,
    prop,
    RouteActivationHandlerKeys.canActivateChild
  ) as unknown as IUiGuardSlots["canActivateChild"];
}

/**
 * @description Reads the callback or guard class selected for the `canMatch` slot.
 * @summary Looks up the callback using `RouteActivationHandlerKeys.canMatch`.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @param {string} prop - Decorated property name.
 * @return {IUiGuardSlots["canMatch"]} The callback or guard class, when recorded.
 * @function uiCanMatchOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiCanMatchOf(
  cls: Constructor<unknown>,
  prop: string
): IUiGuardSlots["canMatch"] {
  return uiRouteDecorationOf(
    cls,
    prop,
    RouteActivationHandlerKeys.canMatch
  ) as unknown as IUiGuardSlots["canMatch"];
}

/**
 * @description Reads the callback or guard class selected for the `canDeactivate` slot.
 * @summary Looks up the callback using `RouteActivationHandlerKeys.canDeactivate`.
 * @param {Constructor<unknown>} cls - Class carrying route property metadata.
 * @param {string} prop - Decorated property name.
 * @return {IUiGuardSlots["canDeactivate"]} The callback or guard class, when recorded.
 * @function uiCanDeactivateOf
 * @memberOf module:lib/engine/uidecorators/readers
 */
export function uiCanDeactivateOf(
  cls: Constructor<unknown>,
  prop: string
): IUiGuardSlots["canDeactivate"] {
  return uiRouteDecorationOf(
    cls,
    prop,
    RouteActivationHandlerKeys.canDeactivate
  ) as unknown as IUiGuardSlots["canDeactivate"];
}
