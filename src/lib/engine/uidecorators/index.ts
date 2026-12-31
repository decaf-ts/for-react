/**
 * @module lib/engine/uidecorators
 * @description Public barrel for the React-typed route decorator surface.
 * @summary Re-exports the framework-neutral route constants from
 * `@decaf-ts/ui-decorators`, plus the React-narrowed decorators, readers, interfaces and
 * type aliases that live in this folder.
 */
export {
  DEFAULT_INHERIT_KEYS,
  RouteActivationHandlerKeys,
  RouteKeys,
} from "@decaf-ts/ui-decorators";
export * from "./decorators.js";
export * from "./interfaces.js";
export * from "./readers.js";
export * from "./types.js";
