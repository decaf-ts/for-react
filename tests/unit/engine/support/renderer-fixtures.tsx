/**
 * @module tests/unit/engine/support/renderer-fixtures
 * @description Neutral React fixture components, fixture models and registration helper for the
 * renderer specs and renderer contracts.
 * @summary The fixtures register under their own `ngx-decaf-fixture-*` and `ngx-decaf-spec-item`
 * tags and never claim a production selector (`ngx-decaf-crud-form`, `ngx-decaf-crud-field`,
 * `ngx-decaf-renderer`). They are test infrastructure and are never exported from the library
 * barrels.
 */
import React from "react";
import { pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  model,
  Model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uimodel } from "@decaf-ts/ui-decorators";
import { ComponentEventNames } from "../../../../src/lib/engine/constants";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";

/** @description Fixture tag for the plain display component. */
export const FIXTURE_PLAIN_TAG = "ngx-decaf-fixture-plain";
/** @description Fixture tag for the operation-state component. */
export const FIXTURE_READ_TAG = "ngx-decaf-fixture-read";
/** @description Fixture tag for the recursive container component. */
export const FIXTURE_NODE_TAG = "ngx-decaf-fixture-node";
/** @description Fixture tag for the leaf component. */
export const FIXTURE_LEAF_TAG = "ngx-decaf-fixture-leaf";
/** @description Fixture tag for the form component. */
export const FIXTURE_FORM_TAG = "ngx-decaf-fixture-form";
/** @description Fixture tag for the field component. */
export const FIXTURE_FIELD_TAG = "ngx-decaf-fixture-field";
/** @description Fixture tag for the event-emitting item component. */
export const SPEC_ITEM_TAG = "ngx-decaf-spec-item";

/** @description The seven fixture tags registered by {@link registerRendererFixtures}. */
export const RENDERER_FIXTURE_TAGS = [
  FIXTURE_PLAIN_TAG,
  FIXTURE_READ_TAG,
  FIXTURE_NODE_TAG,
  FIXTURE_LEAF_TAG,
  FIXTURE_FORM_TAG,
  FIXTURE_FIELD_TAG,
  SPEC_ITEM_TAG,
] as const;

function modelLabel(modelValue: unknown): string {
  if (modelValue === undefined || modelValue === null) return "";
  if (typeof modelValue === "object") {
    const record = modelValue as Record<string, unknown>;
    if (typeof record["name"] === "string") return record["name"];
    const constructor = (modelValue as { constructor?: { name?: string } })
      .constructor;
    return constructor?.name ?? "";
  }
  return String(modelValue);
}

function registryKeys(node: unknown, key: "handlers" | "events"): string {
  const registry = (node as
    | { [k: string]: { keys?: () => string[] } }
    | undefined)?.[key];
  return typeof registry?.keys === "function" ? registry.keys().join(",") : "";
}

/**
 * @description Plain fixture declaring label, value, model, operation and context props.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The plain fixture host element.
 */
export function FixturePlainComponent(
  props: Record<string, any>
): React.ReactElement {
  const { node, ref, onNode, onModel } = props;
  const modelValue = props["model"];
  React.useEffect(() => {
    onNode?.(node);
    onModel?.(modelValue);
  }, [node, onNode, onModel, modelValue]);
  return (
    <div
      data-testid="plain"
      data-label={props["label"] ?? ""}
      data-value={props["value"] ?? ""}
      data-operation={props["operation"] ?? ""}
      data-model={modelLabel(modelValue)}
      data-locale={props["locale"] ?? ""}
      data-color-scheme={props["colorScheme"] ?? ""}
      data-context={
        typeof props["context"] === "string"
          ? props["context"]
          : props["context"] === undefined
            ? ""
            : JSON.stringify(props["context"])
      }
      data-handlers={registryKeys(node, "handlers")}
      data-events={registryKeys(node, "events")}
      hidden={props["hidden"] === true ? true : undefined}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {`${props["label"] ?? ""}:${props["value"] ?? ""}:${props["operation"] ?? ""}:${props["locale"] ?? ""}:${props["colorScheme"] ?? ""}`}
    </div>
  );
}

/**
 * @description Operation-state fixture displaying the resolved operation.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The read fixture host element.
 */
export function FixtureReadComponent(
  props: Record<string, any>
): React.ReactElement {
  const { node, ref, onNode } = props;
  React.useEffect(() => {
    onNode?.(node);
  }, [node, onNode]);
  return (
    <div
      data-testid="read"
      data-operation={props["operation"] ?? ""}
      hidden={props["hidden"] === true ? true : undefined}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {`read:${props["operation"] ?? ""}`}
    </div>
  );
}

/**
 * @description Container fixture rendering its engine-built child nodes.
 * @param props - Engine props plus the node handle and rendered children.
 * @return {React.ReactElement} The node fixture host element.
 */
export function FixtureNodeComponent(
  props: Record<string, any>
): React.ReactElement {
  const { node, ref, onNode, onModel } = props;
  const modelValue = props["model"];
  React.useEffect(() => {
    onNode?.(node);
    onModel?.(modelValue);
  }, [node, onNode, onModel, modelValue]);
  return (
    <div
      data-testid="node"
      data-operation={props["operation"] ?? ""}
      data-label={props["label"] ?? ""}
      data-model={modelLabel(modelValue)}
      data-handlers={registryKeys(node, "handlers")}
      data-events={registryKeys(node, "events")}
      hidden={props["hidden"] === true ? true : undefined}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {props["children"]}
    </div>
  );
}

/**
 * @description Leaf fixture reporting its title, operation and projected children.
 * @param props - Engine props plus the node handle and rendered children.
 * @return {React.ReactElement} The leaf fixture host element.
 */
export function FixtureLeafComponent(
  props: Record<string, any>
): React.ReactElement {
  const { node, ref, onNode } = props;
  React.useEffect(() => {
    onNode?.(node);
  }, [node, onNode]);
  return (
    <div
      data-testid="leaf"
      data-operation={props["operation"] ?? ""}
      data-title={props["title"] ?? ""}
      hidden={props["hidden"] === true ? true : undefined}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {props["title"] ?? ""}
      {props["children"]}
    </div>
  );
}

/**
 * @description Form fixture rendering children and a submit control that emits `SubmitEvent`.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The form fixture host element.
 */
export function FixtureFormComponent(
  props: Record<string, any>
): React.ReactElement {
  const { node, ref, onNode } = props;
  React.useEffect(() => {
    onNode?.(node);
  }, [node, onNode]);
  const operation = (props["operation"] ||
    OperationKeys.UPDATE) as OperationKeys;
  return (
    <form
      data-testid="form"
      data-operation={props["operation"] ?? ""}
      data-handlers={registryKeys(node, "handlers")}
      data-events={registryKeys(node, "events")}
      hidden={props["hidden"] === true ? true : undefined}
      ref={ref as React.Ref<HTMLFormElement>}
    >
      {props["children"]}
      <button
        type="button"
        data-submit=""
        onClick={() =>
          node?.emit("SubmitEvent", {
            name: ComponentEventNames.SUBMIT,
            role: operation,
            data: props["submitData"] ?? { id: 1, name: "after" },
          })
        }
      >
        submit
      </button>
    </form>
  );
}

/**
 * @description Field fixture rendering a label and input bound to the node.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The field fixture host element.
 */
export function FixtureFieldComponent(
  props: Record<string, any>
): React.ReactElement {
  const { node, ref, onNode } = props;
  React.useEffect(() => {
    onNode?.(node);
  }, [node, onNode]);
  const name = props["name"];
  const value = props["value"];
  return (
    <div
      data-testid="field"
      data-name={name ?? ""}
      data-label={props["label"] ?? ""}
      data-operation={props["operation"] ?? ""}
      data-handlers={registryKeys(node, "handlers")}
      data-events={registryKeys(node, "events")}
      hidden={props["hidden"] === true ? true : undefined}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      <label>{props["label"] ?? ""}</label>
      <input
        name={name}
        type={props["type"] === "checkbox" ? "checkbox" : "text"}
        readOnly={props["readonly"] === true}
        value={value === undefined || value === null ? "" : String(value)}
        onChange={(event) =>
          node?.emit("changeEvent", { value: event.target.value })
        }
      />
    </div>
  );
}

/**
 * @description Item fixture emitting `itemClick` with the contract payload shape.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The item fixture button.
 */
export function RendererSpecItemComponent(
  props: Record<string, any>
): React.ReactElement {
  const { node, ref, onNode } = props;
  const uid = (props["uid"] as string | undefined) ?? "";
  React.useEffect(() => {
    onNode?.(node);
  }, [node, onNode]);
  return (
    <button
      type="button"
      data-testid="spec-item"
      hidden={props["hidden"] === true ? true : undefined}
      ref={ref as React.Ref<HTMLButtonElement>}
      onClick={() =>
        node?.emit("itemClick", {
          name: "item-click",
          data: { uid },
          component: "RendererSpecItemComponent",
        })
      }
    >
      {uid}
    </button>
  );
}

/**
 * @description Fixture model rendered through the neutral node component.
 */
@uimodel(FIXTURE_NODE_TAG, {})
@model()
export class FixtureModel extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required plain name. */
  @required()
  name!: string;

  constructor(args: ModelArg<FixtureModel> = {}) {
    super(args);
  }
}

let registered = false;

/**
 * @description Registers the seven renderer fixture tags once per test file.
 * @return {void}
 */
export function registerRendererFixtures(): void {
  if (registered) return;
  registered = true;
  RgxRenderingEngine.registerComponent(
    FIXTURE_PLAIN_TAG,
    FixturePlainComponent,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    FIXTURE_READ_TAG,
    FixtureReadComponent,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    FIXTURE_NODE_TAG,
    FixtureNodeComponent,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    FIXTURE_LEAF_TAG,
    FixtureLeafComponent,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    FIXTURE_FORM_TAG,
    FixtureFormComponent,
    { kind: "display" }
  );
  RgxRenderingEngine.registerComponent(
    FIXTURE_FIELD_TAG,
    FixtureFieldComponent,
    { kind: "field" }
  );
  RgxRenderingEngine.registerComponent(
    SPEC_ITEM_TAG,
    RendererSpecItemComponent,
    { kind: "display" }
  );
}
