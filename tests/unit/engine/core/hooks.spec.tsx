/**
 * @module tests/unit/engine/core/hooks.spec
 * @description React hook ownership of the render tree (slice S5).
 */
import React from "react";
import { render } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uielement, uimodel } from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { useRenderTree } from "../../../../src/lib/hooks/useRenderTree";
import type {
  IRgxRenderRequest,
  IRgxRenderResult,
} from "../../../../src/lib/engine/interfaces";
import {
  registerCoreFixtures,
  TEST_FIELD_TAG,
  TEST_FORM_TAG,
  TEST_LAYOUT_TAG,
  TEST_TEXT_TAG,
} from "../support/fixtures";

registerCoreFixtures();

const EXPOSE_TAG = "ngx-decaf-expose-field";

const focusImpl = jest.fn();

function ExposeField(props: Record<string, any>): React.ReactElement {
  const { node, name, ref } = props;
  React.useEffect(() => {
    if (!node) return undefined;
    return node.expose({ focus: focusImpl });
  }, [node]);
  return (
    <button data-expose={name} ref={ref as React.Ref<HTMLButtonElement>} />
  );
}

@uimodel(TEST_FORM_TAG, {})
@model()
class HookModelA extends Model {
  @uielement(TEST_FIELD_TAG, { label: "a", type: "text" })
  a!: string;
  constructor(args: ModelArg<HookModelA> = {}) {
    super(args);
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class HookModelB extends Model {
  @uielement(TEST_FIELD_TAG, { label: "b", type: "text" })
  b!: string;
  constructor(args: ModelArg<HookModelB> = {}) {
    super(args);
  }
}

function HookHost({
  request,
  onTree,
}: {
  request: IRgxRenderRequest;
  onTree: (result: IRgxRenderResult) => void;
}): React.ReactElement | null {
  const result = useRenderTree(request);
  onTree(result);
  return result.root ? <RgxNodeView node={result.root} /> : null;
}

function renderHost(request: IRgxRenderRequest): {
  latest: () => IRgxRenderResult;
  rerender: (next: IRgxRenderRequest) => void;
  unmount: () => void;
} {
  let latest: IRgxRenderResult | undefined;
  const view = render(
    <HookHost
      request={request}
      onTree={(result) => {
        latest = result;
      }}
    />
  );
  return {
    latest: () => latest!,
    rerender: (next: IRgxRenderRequest) => {
      view.rerender(
        <HookHost
          request={next}
          onTree={(result) => {
            latest = result;
          }}
        />
      );
    },
    unmount: () => view.unmount(),
  };
}

describe("useRenderTree", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent(EXPOSE_TAG, ExposeField, {
      kind: "field",
    });
  });

  it("builds a new tree when the model changes", () => {
    const host = renderHost({
      id: "model-change",
      source: { kind: "model", model: new HookModelA() },
      operation: "create",
    });
    const first = host.latest();
    host.rerender({
      id: "model-change",
      source: { kind: "model", model: new HookModelB() },
      operation: "create",
    });
    const second = host.latest();
    expect(second.session).not.toBe(first.session);
    expect(first.session.destroyed).toBe(true);
  });

  it("builds a new tree when the operation changes", () => {
    const modelInstance = new HookModelA();
    const host = renderHost({
      id: "operation-change",
      source: { kind: "model", model: modelInstance },
      operation: "create",
    });
    const first = host.latest();
    host.rerender({
      id: "operation-change",
      source: { kind: "model", model: modelInstance },
      operation: "read",
    });
    const second = host.latest();
    expect(second.session).not.toBe(first.session);
    expect(first.session.destroyed).toBe(true);
  });

  it("builds a new tree when the tag changes", () => {
    const modelInstance = new HookModelA();
    const host = renderHost({
      id: "tag-change",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      tag: TEST_LAYOUT_TAG,
    });
    const first = host.latest();
    host.rerender({
      id: "tag-change",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      tag: TEST_TEXT_TAG,
    });
    const second = host.latest();
    expect(second.session).not.toBe(first.session);
    expect(first.session.destroyed).toBe(true);
  });

  it("builds a new tree when the handlers change", () => {
    const modelInstance = new HookModelA();
    const host = renderHost({
      id: "handlers-change",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      handlers: { submit: jest.fn() },
    });
    const first = host.latest();
    host.rerender({
      id: "handlers-change",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      handlers: { submit: jest.fn() },
    });
    const second = host.latest();
    expect(second.session).not.toBe(first.session);
    expect(first.session.destroyed).toBe(true);
  });

  it("builds a new tree when the globals change", () => {
    const modelInstance = new HookModelA();
    const host = renderHost({
      id: "globals-change",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      globals: { locale: "pt-BR" },
    });
    const first = host.latest();
    host.rerender({
      id: "globals-change",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      globals: { locale: "fr-FR" },
    });
    const second = host.latest();
    expect(second.session).not.toBe(first.session);
    expect(first.session.destroyed).toBe(true);
  });

  it("keeps the session when the request is equal", () => {
    const modelInstance = new HookModelA();
    const submit = jest.fn();
    const hook = jest.fn();
    const host = renderHost({
      id: "equal-request",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      handlers: { submit, render: hook },
      globals: { locale: "pt-BR" },
    });
    const first = host.latest();
    expect(hook).toHaveBeenCalledTimes(1);
    host.rerender({
      id: "equal-request",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      handlers: { submit, render: hook },
      globals: { locale: "pt-BR" },
    });
    const second = host.latest();
    expect(second.session).toBe(first.session);
    expect(second.root).toBe(first.root);
    expect(hook).toHaveBeenCalledTimes(1);
  });

  it("keeps the session alive after a StrictMode remount", () => {
    const changeEvent = jest.fn();
    let latest: IRgxRenderResult | undefined;
    const request: IRgxRenderRequest = {
      id: "strict-remount",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "root",
          handlers: { changeEvent },
        },
      },
    };
    render(
      <React.StrictMode>
        <HookHost
          request={request}
          onTree={(result) => {
            latest = result;
          }}
        />
      </React.StrictMode>
    );
    expect(latest?.session.destroyed).toBe(false);
    const payload = { value: "still-alive" };
    latest?.root?.emit("changeEvent", payload);
    expect(changeEvent).toHaveBeenCalledTimes(1);
    expect(changeEvent).toHaveBeenCalledWith(latest?.root, payload, "root");
  });

  it("updates the session sink when the request changes or drops it", () => {
    const modelInstance = new HookModelA();
    const sinkA = jest.fn();
    const sinkB = jest.fn();
    const base: IRgxRenderRequest = {
      id: "sink-change",
      source: { kind: "model", model: modelInstance },
      operation: "create",
      sink: sinkA,
    };
    const host = renderHost(base);
    const root = host.latest().root!;
    root.emit("ping", { n: 1 });
    expect(sinkA).toHaveBeenCalledTimes(1);
    host.rerender({ ...base, sink: sinkB });
    expect(host.latest().session).toBe(host.latest().session);
    root.emit("ping", { n: 2 });
    expect(sinkB).toHaveBeenCalledTimes(1);
    expect(sinkA).toHaveBeenCalledTimes(1);
    host.rerender({ id: base.id, source: base.source, operation: base.operation });
    root.emit("ping", { n: 3 });
    expect(sinkB).toHaveBeenCalledTimes(1);
    expect(sinkA).toHaveBeenCalledTimes(1);
  });

  it("exposes component methods until the unmount", () => {
    const host = renderHost({
      id: "expose-methods",
      source: {
        kind: "component",
        component: EXPOSE_TAG,
        props: { name: "focusable" },
      },
    });
    const root = host.latest().root!;
    const child = root.findComponent("focusable")!;
    expect(child).toBeDefined();
    expect(child.api.focus).toBe(focusImpl);
    expect(root.findComponent("focusable")?.api.focus).toBe(focusImpl);
    host.unmount();
    expect(child.api.focus).toBeUndefined();
    expect(root.findComponent("focusable")?.api.focus).toBeUndefined();
  });
});
