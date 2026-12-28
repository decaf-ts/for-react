/**
 * @module tests/unit/engine/contract/base-directive-findelement.spec
 * @description Characterization of leaf element lookup on engine-materialized nodes.
 * @summary Ported from the for-angular contract: a leaf node resolves its own and a
 * sibling's host element by node name or by node handle.
 */
import React from "react";
import { render } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  uielement,
  uilayout,
  uimodel,
} from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { useRenderTree } from "../../../../src/lib/hooks/useRenderTree";
import type { IRgxRenderResult } from "../../../../src/lib/engine/interfaces";

/** @description Layout fixture used by the contract. */
function ContractLayout(props: Record<string, any>): React.ReactElement {
  const { children, ref } = props;
  return (
    <div data-layout="" ref={ref as React.Ref<HTMLDivElement>}>
      {children}
    </div>
  );
}

/** @description Field fixture used by the contract. */
function ContractField(props: Record<string, any>): React.ReactElement {
  const { name, ref } = props;
  return (
    <div data-name={name} ref={ref as React.Ref<HTMLDivElement>} />
  );
}

/** @description Layout root with two CRUD-field leaves, one per model property. */
@uimodel("ngx-decaf-layout", {})
@uilayout("ngx-decaf-layout", true, 1)
@model()
class FindElementContractModel extends Model {
  /** @description First field. */
  @uielement("ngx-decaf-crud-field", { label: "a", type: "text" })
  a!: string;

  /** @description Second field. */
  @uielement("ngx-decaf-crud-field", { label: "b", type: "text" })
  b!: string;

  constructor(args: ModelArg<FindElementContractModel> = {}) {
    super(args);
  }
}

/** @description Host rendering a model and exposing its render result. */
function FindElementHost({
  source,
  onTree,
}: {
  source: Model;
  onTree: (result: IRgxRenderResult) => void;
}): React.ReactElement | null {
  const result = useRenderTree({
    id: "findelement-contract",
    source: { kind: "model", model: source },
    operation: "create",
  });
  onTree(result);
  return result.root ? <RgxNodeView node={result.root} /> : null;
}

describe("base directive findElement contract — a leaf created by the engine resolves host elements", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent("ngx-decaf-layout", ContractLayout);
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-crud-field",
      ContractField,
      { kind: "field" }
    );
  });

  it("the leaf receives the hoisted session and resolves sibling and own host elements", () => {
    let latest: IRgxRenderResult | undefined;
    const { container } = render(
      <FindElementHost
        source={new FindElementContractModel({ a: "one", b: "two" })}
        onTree={(result) => (latest = result)}
      />
    );
    expect(latest?.root).toBeDefined();
    const first = latest!.root!.findComponent("a")!;
    const second = latest!.root!.findComponent("b")!;
    expect(first).toBeDefined();
    expect(second).toBeDefined();

    const hostsA = container.querySelector(
      '[data-name="a"]'
    ) as HTMLElement;
    const hostsB = container.querySelector(
      '[data-name="b"]'
    ) as HTMLElement;
    expect(hostsA).toBeTruthy();
    expect(hostsB).toBeTruthy();

    expect(first.session.nodes.length).toBeGreaterThanOrEqual(2);
    expect(first.findElement("b")).toBe(hostsB);
    expect(second.findElement("a")).toBe(hostsA);
    expect(first.findElement(first)).toBe(hostsA);
    expect(second.findElement(second)).toBe(hostsB);
    expect(first.findElement("missing")).toBeUndefined();
  });
});
