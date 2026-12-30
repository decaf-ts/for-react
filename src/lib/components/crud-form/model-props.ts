/**
 * @module lib/components/crud-form/model-props
 * @description Resolves the decorated layout properties of a node's bound model.
 * @summary Mirrors the for-angular base directive `modelProps`: an explicit `modelProps`
 * prop wins; otherwise a `model` model instance (child model injected by `@uichild`)
 * contributes the props of its own class decorations.
 */
import { Model } from "@decaf-ts/decorator-validation";
import type { KeyValue } from "../../engine/types.js";
import { getRgxRenderingEngine } from "../../engine/RgxRenderingEngine.js";

/**
 * @description Resolves the decorated props of a node's model.
 * @summary Returns the explicit `modelProps` prop when supplied, else the field definition
 * props of the decorated `model` instance, else an empty record.
 * @param {KeyValue} props - Component props carrying `modelProps` and/or `model`.
 * @return {KeyValue} The resolved model props.
 * @function resolveModelProps
 * @memberOf module:lib/components/crud-form/model-props
 */
export function resolveModelProps(props: KeyValue): KeyValue {
  const explicit = props["modelProps"];
  if (explicit && typeof explicit === "object") return explicit as KeyValue;
  const model = props["model"];
  if (model instanceof Model) {
    try {
      return (getRgxRenderingEngine().getDecorators(model, {}).props ?? {}) as unknown as KeyValue;
    } catch {
      return {};
    }
  }
  return {};
}
