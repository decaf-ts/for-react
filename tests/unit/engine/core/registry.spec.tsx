/**
 * @module tests/unit/engine/core/registry.spec
 * @description Registry and render-request refusal rules (slice S2).
 */
import { InternalError } from "@decaf-ts/db-decorators";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  RgxRenderingEngine,
  getRgxRenderingEngine,
} from "../../../../src/lib/engine/RgxRenderingEngine";
import { RgxComponentRegistry } from "../../../../src/lib/engine/ComponentRegistry";
import { registerDefaultComponents } from "../../../../src/lib/components/register-defaults";
import type { IRgxNodeEvent } from "../../../../src/lib/engine/interfaces";

/** @description Registered fixture used to prove the kind defaults and node kind. */
const DisplayComp = () => null;
/** @description Second component for duplicate registration tests. */
const OtherComp = () => null;
/** @description Replacement component for override tests. */
const ReplacementComp = () => null;
/** @description Field-kind fixture. */
const FieldComp = () => null;

/** @description Undecorated model: no component can be resolved for it. */
@model()
class BareModel extends Model {
  constructor(args: ModelArg<BareModel> = {}) {
    super(args);
  }
}

describe("component registry", () => {
  it("rejects a second component for a tag and keeps the first", () => {
    RgxRenderingEngine.registerComponent("ngx-decaf-core-first", DisplayComp);
    expect(() =>
      RgxRenderingEngine.registerComponent("ngx-decaf-core-first", OtherComp)
    ).toThrow(new InternalError("Component already registered under ngx-decaf-core-first"));
    expect(RgxRenderingEngine.components("ngx-decaf-core-first").component).toBe(
      DisplayComp
    );
  });

  it("accepts the same component twice", () => {
    RgxRenderingEngine.registerComponent("ngx-decaf-core-same", DisplayComp);
    expect(() =>
      RgxRenderingEngine.registerComponent("ngx-decaf-core-same", DisplayComp)
    ).not.toThrow();
    expect(
      RgxRenderingEngine.components().filter(
        (entry) => entry.tag === "ngx-decaf-core-same"
      )
    ).toHaveLength(1);
  });

  it("replaces a component with override", () => {
    RgxRenderingEngine.registerComponent("ngx-decaf-core-override", DisplayComp);
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-core-override",
      ReplacementComp,
      { override: true }
    );
    expect(
      RgxRenderingEngine.components("ngx-decaf-core-override").component
    ).toBe(ReplacementComp);
  });

  it("rejects an unknown tag", () => {
    expect(() =>
      RgxRenderingEngine.components("ngx-decaf-missing")
    ).toThrow(new InternalError("No Component registered under ngx-decaf-missing"));
  });

  it("returns a snapshot of the registered components", () => {
    RgxRenderingEngine.registerComponent("ngx-decaf-core-snapshot", DisplayComp);
    const before = RgxRenderingEngine.components();
    expect(before.some((entry) => entry.tag === "ngx-decaf-core-snapshot")).toBe(
      true
    );
    before.length = 0;
    expect(
      RgxRenderingEngine.components().some(
        (entry) => entry.tag === "ngx-decaf-core-snapshot"
      )
    ).toBe(true);
  });

  it("defaults kind to display and passes field to the node", () => {
    RgxRenderingEngine.registerComponent("ngx-decaf-core-display", DisplayComp);
    RgxRenderingEngine.registerComponent("ngx-decaf-core-field", FieldComp, {
      kind: "field",
    });
    expect(RgxRenderingEngine.components("ngx-decaf-core-display").kind).toBe(
      "display"
    );
    const field = RgxRenderingEngine.components("ngx-decaf-core-field");
    expect(field.kind).toBe("field");

    const engine = getRgxRenderingEngine();
    const result = engine.renderRequest({
      id: "kind-field",
      source: { kind: "component", component: "ngx-decaf-core-field" },
    });
    expect(result.root?.kind).toBe("field");

    const display = engine.renderRequest({
      id: "kind-display",
      source: { kind: "component", component: "ngx-decaf-core-display" },
    });
    expect(display.root?.kind).toBe("display");
  });

  it("registers the default components once", () => {
    registerDefaultComponents();
    const first = RgxRenderingEngine.components();
    expect(first.length).toBeGreaterThan(0);
    expect(() => registerDefaultComponents()).not.toThrow();
    expect(RgxRenderingEngine.components()).toEqual(first);
  });

  it("removes the legacy silent register API", () => {
    expect(
      (RgxComponentRegistry as unknown as Record<string, unknown>)["register"]
    ).toBeUndefined();
    RgxRenderingEngine.registerComponent("ngx-decaf-core-legacy", DisplayComp);
    expect(() =>
      RgxRenderingEngine.registerComponent(
        "ngx-decaf-core-legacy",
        ReplacementComp
      )
    ).toThrow(
      new InternalError(
        "Component already registered under ngx-decaf-core-legacy"
      )
    );
    expect(
      RgxRenderingEngine.components("ngx-decaf-core-legacy").component
    ).toBe(DisplayComp);
  });

  it("rejects a request that cannot be resolved", () => {
    const engine = getRgxRenderingEngine();
    const sink = jest.fn<void, [IRgxNodeEvent]>();
    const invalidRequests = [
      {
        id: "empty-model",
        source: { kind: "model" as const, model: undefined as never },
        sink,
      },
      {
        id: "empty-component",
        source: { kind: "component" as const, component: "" },
        sink,
      },
      {
        id: "unknown-model",
        source: { kind: "model" as const, model: "NoSuchRegisteredModel" },
        sink,
      },
      {
        id: "no-component",
        source: { kind: "model" as const, model: BareModel },
        sink,
      },
      {
        id: "unknown-tag",
        source: { kind: "component" as const, component: "ngx-decaf-missing" },
        sink,
      },
    ];
    for (const request of invalidRequests) {
      expect(() => engine.renderRequest(request)).toThrow(InternalError);
    }
    expect(sink).not.toHaveBeenCalled();
  });
});
