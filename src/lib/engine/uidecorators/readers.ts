/**
 * @module lib/engine/uidecorators/readers
 * @description Typed readers for route decorator metadata.
 * @summary Single reading layer for the class/property route decoration the
 * engine consumes. Route metadata is read through the `@decaf-ts/ui-decorators`
 * readers; the guard slot readers narrow their wide result to the React callback
 * and `RgxGuard` class types. Model metadata readers live in
 * `src/lib/engine/decoration-readers.ts`.
 */
import { Constructor } from "@decaf-ts/decoration";
import {
  uiCanActivateChildOf as packageCanActivateChildOf,
  uiCanActivateOf as packageCanActivateOf,
  uiCanDeactivateOf as packageCanDeactivateOf,
  uiCanMatchOf as packageCanMatchOf,
} from "@decaf-ts/ui-decorators";
import type { IUiGuardSlots } from "./interfaces.js";

export {
  uiGuardOf,
  uiPageOf,
  uiPagesOf,
  uiRouteDecorationOf,
  uiRoutePropertiesOf,
  uiRoutesOf,
} from "@decaf-ts/ui-decorators";

/**
 * @description Reads the callback or guard class selected for the `canActivate` slot.
 * @summary Looks up the callback through the `@decaf-ts/ui-decorators` reader and narrows the
 * wide handler to the React `canActivate` callback or an `RgxGuard` class.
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
  return packageCanActivateOf(cls, prop) as IUiGuardSlots["canActivate"];
}

/**
 * @description Reads the callback or guard class selected for the `canActivateChild` slot.
 * @summary Looks up the callback through the `@decaf-ts/ui-decorators` reader and narrows the
 * wide handler to the React `canActivateChild` callback or an `RgxGuard` class.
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
  return packageCanActivateChildOf(
    cls,
    prop
  ) as IUiGuardSlots["canActivateChild"];
}

/**
 * @description Reads the callback or guard class selected for the `canMatch` slot.
 * @summary Looks up the callback through the `@decaf-ts/ui-decorators` reader and narrows the
 * wide handler to the React `canMatch` callback or an `RgxGuard` class.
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
  return packageCanMatchOf(cls, prop) as IUiGuardSlots["canMatch"];
}

/**
 * @description Reads the callback or guard class selected for the `canDeactivate` slot.
 * @summary Looks up the callback through the `@decaf-ts/ui-decorators` reader and narrows the
 * wide handler to the React `canDeactivate` callback or an `RgxGuard` class.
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
  return packageCanDeactivateOf(
    cls,
    prop
  ) as IUiGuardSlots["canDeactivate"];
}
