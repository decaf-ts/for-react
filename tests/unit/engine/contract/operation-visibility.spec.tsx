/**
 * @module tests/unit/engine/contract/operation-visibility.spec
 * @description Characterization of how the operation shapes the rendered fields.
 * @summary Ported from the for-angular contract: `@hideOn` removes a field for the listed
 * operations; a field hidden on CREATE becomes a read-only text field on UPDATE (AD-024);
 * READ and DELETE make every field read-only; each field receives the operation but does not
 * inherit root handlers.
 */
import React from "react";
import { render } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  hideOn,
  uielement,
  uihandlers,
  uilayout,
  uilayoutprop,
  uimodel,
} from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { useRenderTree } from "../../../../src/lib/hooks/useRenderTree";

/** @description Marker handler for the root-only handler proof. */
class VisibilityHandler {}

/** @description Layout fixture used by the contract. */
function ContractLayout(props: Record<string, any>): React.ReactElement {
  const { node, children, ref } = props;
  const handlers = node?.handlers?.keys?.().join(",") ?? "";
  return (
    <div
      data-layout=""
      data-handlers={handlers}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {children}
    </div>
  );
}

/** @description Field fixture used by the contract. */
function ContractField(props: Record<string, any>): React.ReactElement {
  const { node, name, readonly, type, operation, ref } = props;
  const handlers = node?.handlers?.keys?.().join(",") ?? "";
  return (
    <div
      data-field=""
      data-name={name}
      data-readonly={readonly ? "true" : "false"}
      data-type={type ?? ""}
      data-operation={operation ?? ""}
      data-handlers={handlers}
      ref={ref as React.Ref<HTMLDivElement>}
    />
  );
}

/** @description Flex model with one normal, one audit-like and one create-only field. */
@uimodel("ngx-decaf-layout", {})
@uilayout("ngx-decaf-layout", true, 1)
@uihandlers({ submit: VisibilityHandler })
@model()
class VisibilityRules extends Model {
  /** @description Always visible. */
  @uielement("ngx-decaf-crud-field", { label: "name", type: "text" })
  @uilayoutprop(1)
  name!: string;

  /** @description Hidden on CREATE (audit-like). */
  @uielement("ngx-decaf-crud-field", { label: "audit", type: "text" })
  @hideOn(OperationKeys.CREATE)
  @uilayoutprop(1)
  audit!: string;

  /** @description Hidden on UPDATE and READ. */
  @uielement("ngx-decaf-crud-field", { label: "only-create", type: "text" })
  @hideOn(OperationKeys.UPDATE, OperationKeys.READ)
  @uilayoutprop(1)
  onlyCreate!: string;

  constructor(args: ModelArg<VisibilityRules> = {}) {
    super(args);
  }
}

/** @description Host binding a model and an operation. */
function VisibilityHost({
  source,
  op,
}: {
  source: Model;
  op: string;
}): React.ReactElement | null {
  const { root } = useRenderTree({
    id: "visibility-contract",
    source: { kind: "model", model: source },
    operation: op,
  });
  return root ? <RgxNodeView node={root} /> : null;
}

/** @description What a rendered field reports. */
type FieldState = {
  name: string;
  readonly: boolean;
  type: string;
  operation: string;
  handlers: string[];
};

describe("operation visibility contract — what each operation renders", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent("ngx-decaf-layout", ContractLayout);
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-crud-field",
      ContractField,
      { kind: "field" }
    );
  });

  function renderUnder(operation: string): {
    fields: FieldState[];
    rootHandlers: string[];
  } {
    const { container } = render(
      <VisibilityHost source={new VisibilityRules()} op={operation} />
    );
    const fields = Array.from(
      container.querySelectorAll("[data-field]")
    ).map((el) => ({
      name: el.getAttribute("data-name") ?? "",
      readonly: el.getAttribute("data-readonly") === "true",
      type: el.getAttribute("data-type") ?? "",
      operation: el.getAttribute("data-operation") ?? "",
      handlers: (el.getAttribute("data-handlers") ?? "")
        .split(",")
        .filter(Boolean),
    }));
    const rootHandlers = (
      container.querySelector("[data-layout]")?.getAttribute("data-handlers") ??
      ""
    )
      .split(",")
      .filter(Boolean);
    return { fields, rootHandlers };
  }

  it("CREATE: the audit field is absent; the rest are editable", () => {
    const { fields } = renderUnder(OperationKeys.CREATE);
    expect(fields.map((f) => f.name)).toEqual(["name", "onlyCreate"]);
    expect(fields.every((f) => !f.readonly)).toBe(true);
  });

  it("UPDATE: a field hidden on CREATE becomes a READ-ONLY text field (AD-024); hideOn(UPDATE) fields are gone", () => {
    const { fields } = renderUnder(OperationKeys.UPDATE);
    expect(fields.map((f) => f.name)).toEqual(["name", "audit"]);
    expect(fields.find((f) => f.name === "name")!.readonly).toBe(false);
    expect(fields.find((f) => f.name === "audit")).toMatchObject({
      readonly: true,
      type: "text",
    });
  });

  it("READ: every visible field is read-only and hideOn(READ) fields are gone", () => {
    const { fields } = renderUnder(OperationKeys.READ);
    expect(fields.map((f) => f.name)).toEqual(["name", "audit"]);
    expect(fields.every((f) => f.readonly)).toBe(true);
  });

  it("DELETE: every field is shown (nothing hides on DELETE here) and read-only", () => {
    const { fields } = renderUnder(OperationKeys.DELETE);
    expect(fields.map((f) => f.name)).toEqual([
      "name",
      "audit",
      "onlyCreate",
    ]);
    expect(fields.every((f) => f.readonly)).toBe(true);
  });

  it("every field receives the operation it was rendered under", () => {
    for (const operation of [
      OperationKeys.CREATE,
      OperationKeys.UPDATE,
      OperationKeys.READ,
      OperationKeys.DELETE,
    ]) {
      const { fields } = renderUnder(operation);
      expect(fields.every((f) => f.operation === operation)).toBe(true);
    }
  });

  it("fields do not inherit the root @uihandlers", () => {
    const { fields, rootHandlers } = renderUnder(OperationKeys.UPDATE);
    expect(fields.map((f) => f.handlers)).toEqual([[], []]);
    expect(rootHandlers).toContain("submit");
  });
});
