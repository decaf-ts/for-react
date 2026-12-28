/**
 * @module tests/unit/engine/core/dispatch.spec
 * @description Handlers, events, hooks and node runtime (slice S4).
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  uielement,
  uihandlers,
  uimodel,
  uionclick,
  uionrender,
} from "@decaf-ts/ui-decorators";
import {
  RgxRenderingEngine,
  getRgxRenderingEngine,
} from "../../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { useRenderTree } from "../../../../src/lib/hooks/useRenderTree";
import type {
  IRgxNode,
  IRgxRenderRequest,
  IRgxRenderResult,
} from "../../../../src/lib/engine/interfaces";
import type { ReactFieldDefinition } from "../../../../src/lib/engine/types";
import {
  registerCoreFixtures,
  TEST_FIELD_TAG,
  TEST_FORM_TAG,
  TEST_LAYOUT_TAG,
} from "../support/fixtures";

registerCoreFixtures();

const COUNT_FIELD_TAG = "ngx-decaf-count-field";
const CLICK_FIELD_TAG = "ngx-decaf-click-field";
const SIMPLE_INPUT_TAG = "ngx-decaf-simple-input";

const renderCounts: Record<string, number> = {};
function CountingField(props: Record<string, any>): React.ReactElement {
  const { name, visibility, ref } = props;
  renderCounts[name] = (renderCounts[name] ?? 0) + 1;
  return (
    <div
      data-count-node={name}
      data-hidden={String(
        (visibility as Record<string, unknown> | undefined)?.hidden === true
      )}
      hidden={props.hidden === true ? true : undefined}
      ref={ref as React.Ref<HTMLDivElement>}
    />
  );
}

let defaultClicks = 0;
let lastClickEvent: unknown;
function ClickField(props: Record<string, any>): React.ReactElement {
  const { node, name, ref } = props;
  return (
    <button
      type="button"
      data-click={name}
      ref={ref as React.Ref<HTMLButtonElement>}
      onClick={(event) => {
        lastClickEvent = event;
        if (!node?.handleClick) {
          defaultClicks += 1;
          return;
        }
        Promise.resolve(node.handleClick(event)).then(
          () => undefined,
          () => {
            defaultClicks += 1;
          }
        );
      }}
    >
      {name}
    </button>
  );
}

function SimpleInput(props: Record<string, any>): React.ReactElement {
  const { name, ref } = props;
  return (
    <input
      data-simple-node={name}
      ref={ref as React.Ref<HTMLInputElement>}
    />
  );
}

function TreeHost({ request }: { request: IRgxRenderRequest }): React.ReactElement {
  const { root } = useRenderTree(request);
  return root ? <RgxNodeView node={root} /> : null;
}

function CapturingHost({
  request,
  onTree,
}: {
  request: IRgxRenderRequest;
  onTree: (result: IRgxRenderResult) => void;
}): React.ReactElement {
  const result = useRenderTree(request);
  onTree(result);
  return result.root ? <RgxNodeView node={result.root} /> : null;
}

function fieldDefinition(
  name: string,
  props: Record<string, unknown> = {},
  tag = TEST_FIELD_TAG
): ReactFieldDefinition {
  return {
    tag,
    props: { name, label: name, type: "text", ...props },
  } as unknown as ReactFieldDefinition;
}

const handlerCalls: Array<{ thisNode: unknown; args: unknown[] }> = [];
class NamedHandler {
  action(this: unknown, ...args: unknown[]): void {
    handlerCalls.push({ thisNode: this, args });
  }
}
class FallbackHandler {
  handle(this: unknown, ...args: unknown[]): void {
    handlerCalls.push({ thisNode: this, args });
  }
}

@uimodel(TEST_FORM_TAG, {})
@uihandlers({ action: NamedHandler, fallback: FallbackHandler })
@model()
class HandlerClassModel extends Model {
  @uielement(TEST_FIELD_TAG, { label: "a", type: "text" })
  a!: string;
  constructor(args: ModelArg<HandlerClassModel> = {}) {
    super(args);
  }
}

const classEventCalls: Array<{ thisNode: unknown; args: unknown[] }> = [];
class ChangeEventClass {
  changeEvent(this: unknown, ...args: unknown[]): void {
    classEventCalls.push({ thisNode: this, args });
  }
}
class FocusEventClass {
  focusEvent(this: unknown, ...args: unknown[]): void {
    classEventCalls.push({ thisNode: this, args });
  }
}

const hookOrder: string[] = [];
class EventRenderHook {
  render(): void {
    hookOrder.push("event");
  }
}

const siblingFound: Array<string | undefined> = [];
class SiblingFinder {
  render(node: any): void {
    siblingFound.push(node.findComponent("b")?.name);
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class SiblingModel extends Model {
  @uielement(TEST_FIELD_TAG, { label: "a", type: "text" })
  @uionrender(() => SiblingFinder)
  a!: string;

  @uielement(TEST_FIELD_TAG, { label: "b", type: "text" })
  b!: string;

  constructor(args: ModelArg<SiblingModel> = {}) {
    super(args);
  }
}

class ChangeOnlyClass {
  ChangeEvent(this: unknown): void {
    changeOnlyCalls.push({ thisNode: this });
  }
}
const changeOnlyCalls: Array<{ thisNode: unknown }> = [];

@uimodel(TEST_FORM_TAG, {})
@model()
class ClickableModel extends Model {
  @uielement(CLICK_FIELD_TAG, { label: "click", type: "text" })
  @uionclick(() => ClickHandler)
  clickable!: string;

  constructor(args: ModelArg<ClickableModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class PlainClickModel extends Model {
  @uielement(CLICK_FIELD_TAG, { label: "plain", type: "text" })
  plain!: string;

  constructor(args: ModelArg<PlainClickModel> = {}) {
    super(args);
  }
}

const clickCalls: Array<{
  thisNode: unknown;
  args: unknown[];
}> = [];
class ClickHandler {
  handleClick(this: unknown, ...args: unknown[]): unknown {
    clickCalls.push({ thisNode: this, args });
    return undefined;
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class RejectingClickModel extends Model {
  @uielement(CLICK_FIELD_TAG, { label: "boom", type: "text" })
  @uionclick(() => RejectingClickHandler)
  boom!: string;

  constructor(args: ModelArg<RejectingClickModel> = {}) {
    super(args);
  }
}

class RejectingClickHandler {
  handleClick(): Promise<unknown> {
    return Promise.reject(new Error("click boom"));
  }
}

class RejectingChangeHandler {
  changeEvent(): Promise<unknown> {
    return Promise.reject(new Error("callback boom"));
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class PlainModel extends Model {
  @uielement(TEST_FIELD_TAG, { label: "a", type: "text" })
  a!: string;
  constructor(args: ModelArg<PlainModel> = {}) {
    super(args);
  }
}

async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("handlers, events, hooks and node runtime", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent(COUNT_FIELD_TAG, CountingField, {
      kind: "field",
    });
    RgxRenderingEngine.registerComponent(CLICK_FIELD_TAG, ClickField, {
      kind: "field",
    });
    RgxRenderingEngine.registerComponent(SIMPLE_INPUT_TAG, SimpleInput, {
      kind: "field",
    });
  });

  beforeEach(() => {
    handlerCalls.length = 0;
    classEventCalls.length = 0;
    hookOrder.length = 0;
    siblingFound.length = 0;
    changeOnlyCalls.length = 0;
    clickCalls.length = 0;
    defaultClicks = 0;
  });

  it("runs the member of a handler class named like the key", () => {
    const engine = getRgxRenderingEngine();
    const sink = jest.fn();
    const { root } = engine.renderRequest({
      id: "handler-class",
      source: { kind: "model", model: new HandlerClassModel() },
      sink,
    });
    const payload = { value: 1 };
    root?.emit("action", payload);
    expect(handlerCalls).toHaveLength(1);
    expect(handlerCalls[0].thisNode).toBe(root);
    expect(handlerCalls[0].args[0]).toBe(root);
    expect(handlerCalls[0].args[1]).toBe(payload);
    expect(sink).not.toHaveBeenCalled();
  });

  it("falls back to handle in a handler class", () => {
    const engine = getRgxRenderingEngine();
    const sink = jest.fn();
    const { root } = engine.renderRequest({
      id: "handler-fallback",
      source: { kind: "model", model: new HandlerClassModel() },
      sink,
    });
    root?.emit("fallback", { value: 2 });
    expect(handlerCalls).toHaveLength(1);
    expect(handlerCalls[0].thisNode).toBe(root);
    expect(handlerCalls[0].args[0]).toBe(root);
    expect(sink).not.toHaveBeenCalled();
  });

  it("resolves an event factory that returns a class", () => {
    const engine = getRgxRenderingEngine();
    const sink = jest.fn();
    const { root } = engine.renderRequest({
      id: "event-class",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "root",
          events: { changeEvent: () => ChangeEventClass },
        },
      },
      sink,
    });
    const payload = { value: "x" };
    root?.emit("changeEvent", payload);
    expect(classEventCalls).toHaveLength(1);
    expect(classEventCalls[0].thisNode).toBe(root);
    expect(classEventCalls[0].args[0]).toBe(root);
    expect(classEventCalls[0].args[1]).toBe(payload);
    expect(classEventCalls[0].args[2]).toBe("root");
    expect(sink).not.toHaveBeenCalled();
  });

  it("resolves an event factory that returns a promise of a class", async () => {
    const engine = getRgxRenderingEngine();
    const sink = jest.fn();
    const { root } = engine.renderRequest({
      id: "event-promise-class",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "root",
          events: { focusEvent: async () => FocusEventClass },
        },
      },
      sink,
    });
    const payload = { value: "y" };
    root?.emit("focusEvent", payload);
    await flush();
    expect(classEventCalls).toHaveLength(1);
    expect(classEventCalls[0].thisNode).toBe(root);
    expect(classEventCalls[0].args[1]).toBe(payload);
    expect(sink).not.toHaveBeenCalled();
  });

  it("calls an inline event function with the hook arguments", () => {
    const engine = getRgxRenderingEngine();
    const inline = jest.fn(() => undefined);
    const { root } = engine.renderRequest({
      id: "event-inline",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "root",
          events: { inlineEvent: inline },
        },
      },
    });
    const payload = { value: "z" };
    root?.emit("inlineEvent", payload);
    expect(inline).toHaveBeenCalledWith(root, payload, "root");
  });

  it("runs each render hook once under StrictMode, handlers first", () => {
    const handlerHook = jest.fn((node: unknown, name: unknown, value: unknown) => {
      hookOrder.push("handler");
      void node;
      void name;
      void value;
    });
    const request: IRgxRenderRequest = {
      id: "strict-hooks",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "hooked",
          value: "val",
          handlers: { render: handlerHook },
          events: { render: () => EventRenderHook },
        },
      },
    };
    render(
      <React.StrictMode>
        <TreeHost request={request} />
      </React.StrictMode>
    );
    expect(handlerHook).toHaveBeenCalledTimes(1);
    expect(handlerHook).toHaveBeenCalledWith(
      expect.objectContaining({ name: "hooked" }),
      "hooked",
      "val"
    );
    expect(hookOrder).toEqual(["handler", "event"]);
  });

  it("runs the render hook of a node added after the mount", () => {
    const rootHook = jest.fn();
    const addedHook = jest.fn();
    let latest: IRgxRenderResult | undefined;
    function AddedHost({ request }: { request: IRgxRenderRequest }) {
      const result = useRenderTree(request);
      latest = result;
      const [row, setRow] = React.useState<IRgxNode | null>(null);
      return (
        <div>
          <RgxNodeView node={result.root} />
          <button
            data-add
            onClick={() => {
              const added = getRgxRenderingEngine().renderNode(
                fieldDefinition("added", { handlers: { render: addedHook } }),
                { session: result.session, parent: result.root }
              );
              setRow(added ?? null);
            }}
          >
            add
          </button>
          {row ? <RgxNodeView node={row} /> : null}
        </div>
      );
    }
    const request: IRgxRenderRequest = {
      id: "added-hook",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: { name: "root", handlers: { render: rootHook } },
      },
    };
    render(<AddedHost request={request} />);
    expect(rootHook).toHaveBeenCalledTimes(1);
    expect(addedHook).not.toHaveBeenCalled();
    fireEvent.click(document.querySelector("[data-add]")!);
    expect(addedHook).toHaveBeenCalledTimes(1);
    expect(rootHook).toHaveBeenCalledTimes(1);
    expect(latest?.root?.findComponent("added")).toBeDefined();
  });

  it("finds a sibling from a render hook", () => {
    const request: IRgxRenderRequest = {
      id: "sibling-hook",
      source: { kind: "model", model: new SiblingModel() },
      operation: "create",
    };
    render(<TreeHost request={request} />);
    expect(siblingFound).toEqual(["b"]);
  });

  it("skips the render hook of an included hidden field", () => {
    const hiddenHook = jest.fn();
    const request: IRgxRenderRequest = {
      id: "hidden-hook",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          fieldDefinition("hidden-field", {
            visibility: { hidden: true },
            includeHidden: true,
            handlers: { render: hiddenHook },
          }),
        ],
      },
    };
    render(<TreeHost request={request} />);
    expect(hiddenHook).not.toHaveBeenCalled();
  });

  it("does not run the root hook for a child", () => {
    const rootHook = jest.fn();
    let latest: IRgxRenderResult | undefined;
    const request: IRgxRenderRequest = {
      id: "root-hook-child",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: { name: "root", handlers: { render: rootHook } },
        children: [fieldDefinition("child")],
      },
    };
    render(<CapturingHost request={request} onTree={(result) => (latest = result)} />);
    expect(rootHook).toHaveBeenCalledTimes(1);
    expect(rootHook.mock.calls[0][0]).toBe(latest?.root);
    expect(latest?.root?.findComponent("child")).toBeDefined();
  });

  it("accepts the ChangeEvent key only for changeEvent", () => {
    const engine = getRgxRenderingEngine();
    const sink = jest.fn();
    const { root } = engine.renderRequest({
      id: "change-key",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "root",
          events: { ChangeEvent: () => ChangeOnlyClass },
        },
      },
      sink,
    });
    const payload = { value: "1" };
    root?.emit("focusEvent", payload);
    expect(changeOnlyCalls).toHaveLength(0);
    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenLastCalledWith({
      component: TEST_LAYOUT_TAG,
      name: "focusEvent",
      event: payload,
    });
    root?.emit("changeEvent", payload);
    expect(changeOnlyCalls).toHaveLength(1);
    expect(sink).toHaveBeenCalledTimes(1);
  });

  it("sends an undeclared output to the sink with its source", () => {
    const engine = getRgxRenderingEngine();
    const sink = jest.fn();
    const { root } = engine.renderRequest({
      id: "sink-source",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: { name: "root" },
      },
      sink,
    });
    const payload = { value: 42 };
    root?.emit("unknownOutput", payload);
    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink.mock.calls[0][0].component).toBe(root?.tag);
    expect(sink.mock.calls[0][0].name).toBe("unknownOutput");
    expect(sink.mock.calls[0][0].event).toBe(payload);
  });

  it("re-renders only the node whose input changes", () => {
    let latest: IRgxRenderResult | undefined;
    const request: IRgxRenderRequest = {
      id: "set-input-rerender",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          fieldDefinition("a", {}, COUNT_FIELD_TAG),
          fieldDefinition("b", {}, COUNT_FIELD_TAG),
        ],
      },
    };
    render(<CapturingHost request={request} onTree={(result) => (latest = result)} />);
    const nodeB = latest?.root?.findComponent("b");
    expect(nodeB).toBeDefined();
    const beforeA = renderCounts["a"];
    const beforeB = renderCounts["b"];
    act(() => {
      nodeB!.setInput("visibility", { hidden: true });
    });
    expect(renderCounts["a"]).toBe(beforeA);
    expect(renderCounts["b"]).toBeGreaterThan(beforeB);
    const elementB = document.querySelector('[data-count-node="b"]');
    expect(elementB).toHaveAttribute("hidden");
    act(() => {
      nodeB!.setInput("visibility", { hidden: false });
    });
    expect(renderCounts["a"]).toBe(beforeA);
    expect(elementB).not.toHaveAttribute("hidden");
  });

  it("keeps a stable snapshot until an input changes", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "stable-snapshot",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [fieldDefinition("field", { label: "before" })],
      },
    });
    const node = root!.children[0];
    const first = node.getSnapshot();
    expect(node.getSnapshot()).toBe(first);
    const listener = jest.fn();
    const unsubscribe = node.subscribe(listener);
    node.setInput("label", "after");
    expect(listener).toHaveBeenCalledTimes(1);
    const second = node.getSnapshot();
    expect(second).not.toBe(first);
    expect(node.getSnapshot()).toBe(second);
    expect(second["label"]).toBe("after");
    unsubscribe();
    node.setInput("label", "again");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("exposes the root element without a wrapper", () => {
    const request: IRgxRenderRequest = {
      id: "root-element",
      source: {
        kind: "component",
        component: SIMPLE_INPUT_TAG,
        props: { name: "one" },
      },
    };
    let latest: IRgxRenderResult | undefined;
    const { container, unmount } = render(
      <CapturingHost request={request} onTree={(result) => (latest = result)} />
    );
    const node = latest!.root!;
    const element = container.querySelector('[data-simple-node="one"]');
    expect(element).toBeTruthy();
    expect(container.firstElementChild).toBe(element);
    expect(node.element).toBe(element);
    unmount();
    expect(node.element).toBeNull();
  });

  it("drops an event emitted after the unmount", () => {
    const sink = jest.fn();
    const callback = jest.fn();
    const request: IRgxRenderRequest = {
      id: "unmount-event",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "root",
          handlers: { changeEvent: callback },
        },
      },
      sink,
    };
    let latest: IRgxRenderResult | undefined;
    const { unmount } = render(
      <CapturingHost request={request} onTree={(result) => (latest = result)} />
    );
    const node = latest!.root!;
    unmount();
    node.emit("changeEvent", { value: "x" });
    expect(callback).not.toHaveBeenCalled();
    expect(sink).not.toHaveBeenCalled();
  });

  it("drops an async callback that settles after the unmount", async () => {
    let resolveFactory: (value: unknown) => void = () => undefined;
    const factory = () =>
      new Promise((resolve) => {
        resolveFactory = resolve;
      });
    const lateMember = jest.fn();
    class LateEvent {
      changeEvent(...args: unknown[]): void {
        lateMember(...args);
      }
    }
    const sink = jest.fn();
    const request: IRgxRenderRequest = {
      id: "unmount-async",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "root",
          events: { changeEvent: factory },
        },
      },
      sink,
    };
    let latest: IRgxRenderResult | undefined;
    const { unmount } = render(
      <CapturingHost request={request} onTree={(result) => (latest = result)} />
    );
    const node = latest!.root!;
    node.emit("changeEvent", { value: "late" });
    unmount();
    resolveFactory(LateEvent);
    await flush();
    expect(lateMember).not.toHaveBeenCalled();
    expect(sink).not.toHaveBeenCalled();
  });

  it("logs a failing hook and keeps the tree", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const request: IRgxRenderRequest = {
      id: "failing-hook",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: {
          name: "root",
          handlers: {
            render: () => {
              throw new Error("hook boom");
            },
          },
        },
        children: [fieldDefinition("kept")],
      },
    };
    const { container } = render(<TreeHost request={request} />);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-name="kept"]')).toBeTruthy();
    spy.mockRestore();
  });

  it("logs a failing callback and keeps the tree", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const request: IRgxRenderRequest = {
      id: "failing-callback",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: { name: "root" },
        children: [
          fieldDefinition("field", {
            events: { changeEvent: () => RejectingChangeHandler },
          }),
        ],
      },
    };
    let latest: IRgxRenderResult | undefined;
    const { container } = render(
      <CapturingHost request={request} onTree={(result) => (latest = result)} />
    );
    const field = latest!.root!.findComponent("field")!;
    field.emit("changeEvent", { value: "x" });
    await flush();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-name="field"]')).toBeTruthy();
    spy.mockRestore();
  });

  it("calls the click callback with the node and the model", () => {
    const modelInstance = new ClickableModel();
    const request: IRgxRenderRequest = {
      id: "click-callback",
      source: { kind: "model", model: modelInstance },
      operation: "create",
    };
    let latest: IRgxRenderResult | undefined;
    const first = render(
      <CapturingHost request={request} onTree={(result) => (latest = result)} />
    );
    const field = latest!.root!.findComponent("clickable")!;
    expect(field.handleClick).toBeDefined();
    const button = document.querySelector('[data-click="clickable"]')!;
    lastClickEvent = undefined;
    fireEvent.click(button);
    expect(clickCalls).toHaveLength(1);
    const call = clickCalls[0];
    expect(call.thisNode).toBe(field);
    expect(call.args[0]).toBe(field);
    expect(lastClickEvent).toBeDefined();
    expect(call.args[1]).toBe(lastClickEvent);
    expect(call.args[2]).toBe("clickable");
    expect(call.args[3]).toBe("");
    expect(call.args[4]).toBe(modelInstance);
    expect(defaultClicks).toBe(0);
    first.unmount();
    clickCalls.length = 0;
    const idRequest: IRgxRenderRequest = {
      id: "click-props-model-id",
      source: {
        kind: "component",
        component: CLICK_FIELD_TAG,
        props: {
          name: "row",
          modelId: "row-7",
          events: { handleClick: () => ClickHandler },
        },
      },
    };
    const { container } = render(<TreeHost request={idRequest} />);
    fireEvent.click(container.querySelector('[data-click="row"]')!);
    expect(clickCalls).toHaveLength(1);
    expect(clickCalls[0].args[2]).toBe("row");
    expect(clickCalls[0].args[3]).toBe("row-7");
  });

  it("passes an empty modelId when only the model instance has an id", () => {
    const modelInstance = new ClickableModel();
    (modelInstance as unknown as Record<string, unknown>)["id"] = "pk-1";
    const request: IRgxRenderRequest = {
      id: "click-model-id",
      source: { kind: "model", model: modelInstance },
      operation: "create",
    };
    render(<TreeHost request={request} />);
    fireEvent.click(document.querySelector('[data-click="clickable"]')!);
    expect(clickCalls).toHaveLength(1);
    expect(clickCalls[0].args[3]).toBe("");
  });

  it("leaves the default click when no callback is declared", () => {
    const request: IRgxRenderRequest = {
      id: "click-default",
      source: { kind: "model", model: new PlainClickModel() },
      operation: "create",
    };
    let latest: IRgxRenderResult | undefined;
    render(<CapturingHost request={request} onTree={(result) => (latest = result)} />);
    const field = latest!.root!.findComponent("plain")!;
    expect(field.handleClick).toBeUndefined();
    fireEvent.click(document.querySelector('[data-click="plain"]')!);
    expect(defaultClicks).toBe(1);
    expect(clickCalls).toHaveLength(0);
  });

  it("logs a failing click callback without the default", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const request: IRgxRenderRequest = {
      id: "click-failing",
      source: { kind: "model", model: new RejectingClickModel() },
      operation: "create",
    };
    render(<TreeHost request={request} />);
    fireEvent.click(document.querySelector('[data-click="boom"]')!);
    await flush();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(defaultClicks).toBe(0);
    spy.mockRestore();
  });

  it("isolates two trees of the same model", () => {
    const sinkA = jest.fn();
    const sinkB = jest.fn();
    const requestA: IRgxRenderRequest = {
      id: "isolated-a",
      source: { kind: "model", model: new PlainModel() },
      operation: "create",
      sink: sinkA,
    };
    const requestB: IRgxRenderRequest = {
      id: "isolated-b",
      source: { kind: "model", model: new PlainModel() },
      operation: "create",
      sink: sinkB,
    };
    let latestA: IRgxRenderResult | undefined;
    let latestB: IRgxRenderResult | undefined;
    const first = render(
      <CapturingHost request={requestA} onTree={(result) => (latestA = result)} />
    );
    render(<CapturingHost request={requestB} onTree={(result) => (latestB = result)} />);
    const nodeA = latestA!.root!;
    const nodeB = latestB!.root!;
    expect(nodeA).not.toBe(nodeB);
    nodeA.emit("ping", { tree: "a" });
    expect(sinkA).toHaveBeenCalledTimes(1);
    expect(sinkB).not.toHaveBeenCalled();
    nodeB.emit("ping", { tree: "b" });
    expect(sinkB).toHaveBeenCalledTimes(1);
    first.unmount();
    expect(latestA!.session.destroyed).toBe(true);
    expect(latestB!.session.destroyed).toBe(false);
    nodeA.emit("ping", { tree: "a" });
    expect(sinkA).toHaveBeenCalledTimes(1);
    nodeB.emit("ping", { tree: "b" });
    expect(sinkB).toHaveBeenCalledTimes(2);
  });
});

