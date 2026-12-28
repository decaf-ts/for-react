/**
 * @module engine/decoration-readers
 * @description Typed readers for the ui-decorators metadata the engine consumes.
 * @summary Single reading layer for `@uimodel`, `@uilistmodel` and per-property ui
 * decorations. Model statics such as `Model.uiModelOf` are runtime-attached by
 * ui-decorators without type declarations, so every consumer goes through these typed
 * wrappers instead of reading `Metadata` directly.
 */
import { Constructor, DecorationKeys, Metadata } from "@decaf-ts/decoration";
import { Model } from "@decaf-ts/decorator-validation";
import {
  UIKeys,
  type UIListModelMetadata,
  type UIModelMetadata,
} from "@decaf-ts/ui-decorators";

/**
 * @description Reads the `@uimodel` metadata of a model class.
 * @summary Mirrors the runtime `Model.uiModelOf` attachment through a typed wrapper.
 * @param {Constructor<unknown>} cls - Decorated model class.
 * @return {UIModelMetadata | undefined} The recorded metadata, or `undefined` when undecorated.
 * @memberOf module:for-react
 */
export function uiModelOf(cls: Constructor<unknown>): UIModelMetadata | undefined {
  return Metadata.get(cls, Metadata.key(UIKeys.REFLECT, UIKeys.UIMODEL)) as
    | UIModelMetadata
    | undefined;
}

/**
 * @description Reads the `@uilistmodel` metadata of a model class.
 * @summary Mirrors the runtime `Model.uiListModelOf` attachment through a typed wrapper.
 * @param {Constructor<unknown>} cls - Decorated model class.
 * @return {UIListModelMetadata | undefined} The recorded metadata, or `undefined` when undecorated.
 * @memberOf module:for-react
 */
export function uiListModelOf(
  cls: Constructor<unknown>
): UIListModelMetadata | undefined {
  return Metadata.get(cls, Metadata.key(UIKeys.REFLECT, UIKeys.UILISTMODEL)) as
    | UIListModelMetadata
    | undefined;
}

/**
 * @description Lists the property names carrying ui decorations on a model class.
 * @summary Mirrors the runtime `Model.uiPropertiesOf` attachment through a typed wrapper.
 * @param {Constructor<unknown>} cls - Decorated model class.
 * @return {string[]} Decorated property names, in decoration order.
 * @memberOf module:for-react
 */
export function uiPropertiesOf(cls: Constructor<unknown>): string[] {
  const meta = Metadata.get(
    cls,
    Metadata.key(UIKeys.REFLECT, DecorationKeys.PROPERTIES)
  );
  return meta ? Object.keys(meta) : [];
}

/**
 * @description Reads every decoration recorded on one model property.
 * @summary Mirrors the runtime `Model.uiDecorationOf` attachment (the whole decoration map,
 * keyed by `UIKeys` values).
 * @param {Constructor<unknown>} cls - Decorated model class.
 * @param {string} prop - Decorated property name.
 * @return {Record<string, unknown>} The decoration map keyed by decoration key, or `{}`.
 * @memberOf module:for-react
 */
export function uiDecorationOf(
  cls: Constructor<unknown>,
  prop: string
): Record<string, unknown> {
  const meta = Metadata.get(
    cls,
    Metadata.key(UIKeys.REFLECT, DecorationKeys.PROPERTIES, prop)
  );
  return (meta as Record<string, unknown>) ?? {};
}

/**
 * @description Resolves the decorated constructor of a model source.
 * @summary Instances contribute their class, registered names resolve through `Model.get`,
 * lazy loaders (functions without prototype) and unregistered names resolve to `undefined`.
 * @param {Model | Constructor<Model> | string} model - Model instance, registered name or constructor.
 * @return {Constructor<Model> | undefined} The constructor carrying the decoration, if readable.
 * @memberOf module:for-react
 */
export function modelConstructorOf(
  model: Model | Constructor<Model> | string
): Constructor<Model> | undefined {
  if (!model) return undefined;
  if (typeof model === "function")
    return "prototype" in model ? (model as Constructor<Model>) : undefined;
  if (typeof model === "string")
    return Model.get(model) as Constructor<Model> | undefined;
  return model.constructor as Constructor<Model>;
}
