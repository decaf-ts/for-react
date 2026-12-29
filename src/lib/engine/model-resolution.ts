/**
 * @module engine/model-resolution
 * @description Pure model-to-component tag resolution shared by the engine and the overlay
 * components.
 * @summary Lives outside `RgxRenderingEngine` so components that resolve a `model` content
 * source do not import the engine module, keeping the engine -> modal helper -> modal component
 * dependency acyclic.
 */
import type { ComponentType } from "react";
import type { Constructor } from "@decaf-ts/decoration";
import type { Model } from "@decaf-ts/decorator-validation";
import type { IRgxModelSupport } from "./interfaces.js";
import {
  modelConstructorOf,
  uiListModelOf,
  uiModelOf,
} from "./decoration-readers.js";

/** @description Fixed tag used when a model declares list mode. */
export const LIST_CONTAINER_TAG = "ngx-decaf-list";

/** @description Fallback form tag for CRUD operations on list-only models. */
export const FORM_FALLBACK_TAG = "ngx-decaf-crud-form";

/**
 * @description Resolves the model support flags from the model decorations.
 * @param {Model | Constructor<Model> | string} model - Model instance, constructor or registered name.
 * @return {IRgxModelSupport | undefined} The support flags, or `undefined` when unresolved.
 * @function modelSupportOf
 * @memberOf module:for-react
 */
export function modelSupportOf(
  model: Model | Constructor<Model> | string
): IRgxModelSupport | undefined {
  const ctor = modelConstructorOf(model);
  if (!ctor) return undefined;
  try {
    return { form: !!uiModelOf(ctor), list: !!uiListModelOf(ctor) };
  } catch {
    return undefined;
  }
}

/**
 * @description Resolves the component selected for a model-backed source.
 * @summary An explicit tag wins; otherwise CRUD operations select the model's `@uimodel`
 * tag (or the fallback form for list-only models), and list mode selects the fixed list
 * container for models with `@uilistmodel`.
 * @param {Model | Constructor<Model>} model - Model instance or constructor.
 * @param {Object} [opts] - Selection options.
 * @param {string | ComponentType} [opts.explicitTag] - Explicit tag, with highest precedence.
 * @param {string} [opts.operation] - CRUD operation, when active.
 * @return {string | ComponentType | undefined} Selected tag or component type, or `undefined`.
 * @function resolveModelComponent
 * @memberOf module:for-react
 */
export function resolveModelComponent(
  model: Model | Constructor<Model>,
  opts: {
    explicitTag?: string | ComponentType;
    operation?: string;
  } = {}
): string | ComponentType | undefined {
  if (opts.explicitTag) return opts.explicitTag;
  const ctor = modelConstructorOf(model);
  if (!ctor) return undefined;
  const support = modelSupportOf(ctor);
  if (!support) return undefined;
  const tag = uiModelOf(ctor)?.tag;
  if (opts.operation && (tag || (support.list && !support.form))) {
    return tag ?? FORM_FALLBACK_TAG;
  }
  if (support.list) return LIST_CONTAINER_TAG;
  return tag;
}
