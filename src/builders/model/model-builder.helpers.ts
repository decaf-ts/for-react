/**
 * @module builders/model/model-builder.helpers
 * @description Decorator-metadata helpers and section blacklist keys of the model builder.
 * @summary Carries the runtime decorator helpers ported from the for-angular builders theme
 * (`clearUiMetadata`, `clearMetadata`, `mergeModelMetadata`) and the
 * {@link ModelBuilderBlacklist} keys used by the `blacklist` prop.
 */
import { apply, DecorationKeys, Metadata, metadata, propMetadata } from "@decaf-ts/decoration";
import type { Constructor } from "@decaf-ts/decoration";
import {
  hideOn,
  UIKeys,
  uichild,
  uielement,
  uilayout,
  uilayoutprop,
  uilistmodel,
  uilistprop,
  uiorder,
} from "@decaf-ts/ui-decorators";

/**
 * @description Sections of the builder that a host can hide through the `blacklist` prop.
 * @summary Keys mirror the decorator names (`uielement.name`, ...) so a host passes the same
 * strings the metadata carries. Ported from the upstream `ModelBuilderBlacklist` numeric enum
 * as an `as const` object.
 *
 * @const ModelBuilderBlacklist
 * @type {Record}
 * @memberOf module:builders/model/model-builder.helpers
 */
export const ModelBuilderBlacklist = {
  UILAYOUT: uilayout.name,
  UILAYOUTPROP: uilayoutprop.name,
  HIDEON: hideOn.name,
  UIELEMENT: uielement.name,
  UILISTMODEL: uilistmodel.name,
  UILISTPROP: uilistprop.name,
  UIORDER: uiorder.name,
  UICHILD: uichild.name,
} as const;

/**
 * @description Blacklist key accepted by the `blacklist` prop.
 *
 * @typedef ModelBuilderBlacklistKey
 * @memberOf module:builders/model/model-builder.helpers
 */
export type ModelBuilderBlacklistKey =
  (typeof ModelBuilderBlacklist)[keyof typeof ModelBuilderBlacklist];

/**
 * @description Creates a metadata clearer that removes one decorator key from a model or property.
 * @summary Ported from the upstream model builder: reads the metadata object at the given
 * location (the UI reflect bucket for the property when no location is given), deletes the
 * decorator key and rewrites the bucket. Applied through {@link clearMetadata} so it can ride
 * the `ModelBuilder` decorator pipeline.
 *
 * @function clearUiMetadata
 * @memberOf module:builders/model/model-builder.helpers
 * @param {string} decoratorKey - Metadata key to delete (e.g. `uielement.name`).
 * @param {string} [metadataLocation] - Explicit metadata location; defaults to the UI reflect
 * bucket of the property.
 * @return {Function} The clearer function `(model, prop?) => void`.
 */
export function clearUiMetadata(decoratorKey: string, metadataLocation?: string) {
  return function clearMetadata(model: unknown, prop?: unknown): void {
    const targetModel =
      typeof model === "function"
        ? model
        : ((model as { constructor?: Constructor }).constructor ?? model);

    let location = metadataLocation;
    if (!location) {
      location = Metadata.key(UIKeys.REFLECT);
      if (prop)
        location = Metadata.key(location, DecorationKeys.PROPERTIES, String(prop));
    }
    const uiMetadata = Metadata.get(targetModel as Constructor, location) as
      | Record<string, unknown>
      | undefined;
    if (!uiMetadata || !(decoratorKey in uiMetadata)) return;
    delete uiMetadata[decoratorKey];
    if (prop) propMetadata(location, uiMetadata)(targetModel, prop);
    else metadata(location, uiMetadata)(targetModel);
  };
}

/**
 * @description Wraps {@link clearUiMetadata} as an applicable decorator.
 * @summary The `ModelBuilder.decorateClass` / `attr.decorate` pipelines expect decorators, so
 * the clearer goes through `apply`.
 *
 * @function clearMetadata
 * @memberOf module:builders/model/model-builder.helpers
 * @param {string} decoratorKey - Metadata key to delete.
 * @param {string} [metadataKey] - Explicit metadata location (see {@link clearUiMetadata}).
 * @return {Function} The applicable decorator.
 */
export function clearMetadata(decoratorKey: string, metadataKey?: string) {
  return apply(clearUiMetadata(decoratorKey, metadataKey));
}

/**
 * @description Deep-merges the source metadata into the target constructor.
 * @summary Ported from the upstream model builder: after a rebuild whose generated class name
 * matches the input model class, the builder's fresh `properties`, `validation` and `ui`
 * buckets merge into the registered source class, which keeps the registered model (and its
 * repository/database decorators) while absorbing the rebuilt attributes, validation and UI
 * configuration.
 *
 * @function mergeModelMetadata
 * @memberOf module:builders/model/model-builder.helpers
 * @param {Constructor} source - The updated (generated) constructor.
 * @param {Constructor} target - The initial (input) constructor receiving the merge.
 * @return {void}
 */
export function mergeModelMetadata(
  source: Constructor,
  target: Constructor
): void {
  const merge = (current: unknown, next: unknown): unknown => {
    if (
      !current ||
      !next ||
      typeof current !== "object" ||
      typeof next !== "object" ||
      Array.isArray(current) ||
      Array.isArray(next)
    ) {
      return Array.isArray(next) ? [...next] : next;
    }

    const result = { ...(current as Record<string, unknown>) };
    for (const [key, value] of Object.entries(
      next as Record<string, unknown>
    )) {
      result[key] =
        value && typeof value === "object" && !Array.isArray(value)
          ? merge(result[key], value)
          : Array.isArray(value)
            ? [...value]
            : value;
    }
    return result;
  };

  // Keep the registered model class (and its repository/database decorators),
  // while bringing across the builder's attributes, validation, and UI config.
  for (const key of ["properties", "validation", "ui"]) {
    const sourceValue = Metadata.get(source, key);
    if (sourceValue === undefined) continue;
    Metadata.set(target, key, merge(Metadata.get(target, key), sourceValue));
  }
}
