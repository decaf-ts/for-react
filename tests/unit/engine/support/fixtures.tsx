/**
 * @module tests/unit/engine/support/fixtures
 * @description Small React fixture components and registration helper for the engine specs.
 */
import React from "react";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";

/** @description Fixture field tag registered for engine specs. */
export const TEST_FIELD_TAG = "ngx-decaf-test-field";
/** @description Fixture layout tag registered for engine specs. */
export const TEST_LAYOUT_TAG = "ngx-decaf-test-layout";
/** @description Fixture form tag registered for engine specs. */
export const TEST_FORM_TAG = "ngx-decaf-test-form";
/** @description Fixture text tag registered for engine specs. */
export const TEST_TEXT_TAG = "ngx-decaf-test-text";

function registryKeys(node: unknown, key: "handlers" | "events"): string {
  const registry = (node as { [k: string]: { keys?: () => string[] } } | undefined)?.[key];
  return typeof registry?.keys === "function" ? registry.keys().join(",") : "";
}

/**
 * @description Field fixture that forwards the node ref to its root element and emits change.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The field host element.
 */
export function FieldFixture(props: Record<string, any>): React.ReactElement {
  const {
    node,
    label,
    name,
    type,
    value,
    readonly,
    ref,
  } = props;
  const [checked, setChecked] = React.useState(
    value === true || value === "true"
  );
  return (
    <div
      data-field=""
      data-name={name}
      data-label={label}
      data-readable=""
      data-readonly={readonly ? "true" : "false"}
      data-type={type ?? ""}
      data-operation={props.operation ?? ""}
      data-handlers={registryKeys(node, "handlers")}
      data-events={registryKeys(node, "events")}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      <label>{label}</label>
      <input
        name={name}
        type={type === "checkbox" ? "checkbox" : type === "number" ? "number" : "text"}
        checked={type === "checkbox" ? checked : undefined}
        readOnly={readonly === true}
        defaultValue={
          type === "checkbox" ? undefined : value === undefined ? "" : String(value)
        }
        onChange={(event) => {
          if (type === "checkbox") {
            const next = event.target.checked;
            setChecked(next);
            node?.emit("changeEvent", { value: String(next) });
          } else {
            node?.emit("changeEvent", { value: event.target.value });
          }
        }}
        onClick={(event) => {
          node?.emit("clickEvent", event);
        }}
      />
    </div>
  );
}

/**
 * @description Layout fixture rendering its children inside a container element.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The layout host element.
 */
export function LayoutFixture(props: Record<string, any>): React.ReactElement {
  const {
    node,
    children,
    handlers: _handlers,
    events: _events,
    visibility: _visibility,
    includeHidden: _includeHidden,
    ref,
  } = props;
  return (
    <div
      data-layout=""
      data-tag={node?.tag}
      data-handlers={registryKeys(node, "handlers")}
      data-events={registryKeys(node, "events")}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {children}
    </div>
  );
}

/**
 * @description Form fixture rendering its children and a submit control.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The form host element.
 */
export function FormFixture(props: Record<string, any>): React.ReactElement {
  const {
    node,
    children,
    handlers: _handlers,
    events: _events,
    visibility: _visibility,
    includeHidden: _includeHidden,
    ref,
  } = props;
  return (
    <form
      data-form=""
      data-tag={node?.tag}
      data-handlers={registryKeys(node, "handlers")}
      data-events={registryKeys(node, "events")}
      ref={ref as React.Ref<HTMLFormElement>}
    >
      {children}
    </form>
  );
}

/**
 * @description Text fixture rendering only a label span.
 * @param props - Engine props plus the node handle.
 * @return {React.ReactElement} The text host element.
 */
export function TextFixture(props: Record<string, any>): React.ReactElement {
  const { node: _node, children: _children, handlers: _handlers, events: _events, visibility: _visibility, includeHidden: _includeHidden, ref, label } = props;
  return (
    <span data-text="" ref={ref as React.Ref<HTMLSpanElement>}>
      {label ?? ""}
    </span>
  );
}

let registered = false;

/**
 * @description Registers the fixture components once per test file.
 */
export function registerCoreFixtures(): void {
  if (registered) return;
  registered = true;
  RgxRenderingEngine.registerComponent(TEST_FIELD_TAG, FieldFixture, {
    kind: "field",
  });
  RgxRenderingEngine.registerComponent(TEST_LAYOUT_TAG, LayoutFixture, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent(TEST_FORM_TAG, FormFixture, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent(TEST_TEXT_TAG, TextFixture, {
    kind: "display",
  });
}
