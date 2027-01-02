/**
 * @module tests/unit/engine/core/tree.spec
 * @description Render tree rules (slice S3).
 */
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  hideOn,
  uichild,
  uielement,
  uihandlers,
  uilistmodel,
  uilistprop,
  uimodel,
  uionrender,
} from "@decaf-ts/ui-decorators";
import {
  RgxRenderingEngine,
  getRgxRenderingEngine,
} from "../../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { RgxRenderSession } from "../../../../src/lib/engine/render-tree";
import { useRenderTree } from "../../../../src/lib/hooks/useRenderTree";
import type {
  IRgxNode,
  IRgxRenderRequest,
  IRgxRenderResult,
} from "../../../../src/lib/engine/interfaces";
import type { ReactFieldDefinition } from "../../../../src/lib/engine/types";
import {
  LayoutFixture,
  registerCoreFixtures,
  TEST_FIELD_TAG,
  TEST_FORM_TAG,
  TEST_LAYOUT_TAG,
  TEST_TEXT_TAG,
} from "../support/fixtures";

registerCoreFixtures();

class DecoratedSubmit {
  submit(): void {}
}

class KeepHandler {
  keep(): void {}
}

class GoHandler {
  go(): void {}
}

@uimodel(TEST_FORM_TAG, { title: "class-title" })
@model()
class PlainModel extends Model {
  @uielement(TEST_FIELD_TAG, { label: "a", type: "text" })
  a!: string;
  constructor(args: ModelArg<PlainModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_FORM_TAG, { title: "class-title" })
@uihandlers({ submit: DecoratedSubmit, keep: KeepHandler })
@model()
class HandlerModel extends Model {
  @uielement(TEST_FIELD_TAG, { label: "a", type: "text" })
  a!: string;
  constructor(args: ModelArg<HandlerModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_TEXT_TAG, {})
@model()
class ChildModel extends Model {
  @uielement(TEST_FIELD_TAG, { label: "c", type: "text" })
  c!: string;
  @uielement(TEST_FIELD_TAG, { label: "d", type: "text" })
  d!: string;
  constructor(args: ModelArg<ChildModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_FORM_TAG, {})
@uihandlers({ submit: DecoratedSubmit })
@model()
class ChildDeclaringModel extends Model {
  @uichild(ChildModel.name, TEST_LAYOUT_TAG, {
    operation: OperationKeys.READ,
    model: "declared-model",
    handlers: { go: GoHandler },
  })
  child!: ChildModel;

  @uichild(ChildModel.name, TEST_LAYOUT_TAG, {})
  plain!: ChildModel;

  constructor(args: ModelArg<ChildDeclaringModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class ContextModel extends Model {
  @uielement(TEST_FIELD_TAG, { label: "root-field", type: "text" })
  rootField!: string;

  @uichild(ChildModel.name, TEST_LAYOUT_TAG, {})
  child!: ChildModel;

  constructor(args: ModelArg<ContextModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_TEXT_TAG, {})
@model()
class DeclaredLocaleChild extends Model {
  @uielement(TEST_FIELD_TAG, { label: "loc", type: "text", locale: "fr" })
  loc!: string;

  @uielement(TEST_FIELD_TAG, { label: "plain", type: "text" })
  plain!: string;

  constructor(args: ModelArg<DeclaredLocaleChild> = {}) {
    super(args);
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class LocaleModel extends Model {
  @uichild(DeclaredLocaleChild.name, TEST_LAYOUT_TAG, {})
  child!: DeclaredLocaleChild;

  constructor(args: ModelArg<LocaleModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class ReadonlyFalseModel extends Model {
  @hideOn(OperationKeys.CREATE)
  @uielement(TEST_FIELD_TAG, {
    label: "Editable",
    type: "number",
    readonly: false,
  })
  editable!: number;

  constructor(args: ModelArg<ReadonlyFalseModel> = {}) {
    super(args);
  }
}

const eventFactory = jest.fn(() => undefined);

@uimodel(TEST_FORM_TAG, {})
@model()
class EngineSideEffectModel extends Model {
  @uielement(TEST_FIELD_TAG, { label: "a", type: "text" })
  @uionrender(eventFactory)
  a!: string;
  constructor(args: ModelArg<EngineSideEffectModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_FIELD_TAG, {})
@uilistmodel(TEST_LAYOUT_TAG, {})
@model()
class ArrayItemModel extends Model {
  @uilistprop("title")
  @uielement(TEST_FIELD_TAG, { label: "n", type: "text" })
  n!: string;
  constructor(args: ModelArg<ArrayItemModel> = {}) {
    super(args);
  }
}

@uimodel(TEST_FORM_TAG, {})
@model()
class ArrayParentModel extends Model {
  @uichild(ArrayItemModel.name, TEST_LAYOUT_TAG, {}, true)
  items!: ArrayItemModel[];
  constructor(args: ModelArg<ArrayParentModel> = {}) {
    super(args);
  }
}

function TreeHost({ request }: { request: IRgxRenderRequest }): React.ReactElement {
  const { root } = useRenderTree(request);
  return root ? <RgxNodeView node={root} /> : null;
}

function CapturingTreeHost({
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

function UnregisteredModelComponent(
  props: Record<string, any>
): React.ReactElement {
  return (
    <div data-unregistered-tag="" ref={props.ref as React.Ref<HTMLDivElement>}>
      {props.children}
    </div>
  );
}

const LEGACY_CAPTURE_TAG = "ngx-decaf-legacy-capture";
const legacyProps: Array<Record<string, unknown>> = [];

function LegacyCaptureField(props: Record<string, any>): React.ReactElement {
  legacyProps.push(props);
  return <div ref={props.ref as React.Ref<HTMLDivElement>} />;
}

@uimodel(TEST_FORM_TAG, {})
@model()
class LegacyHiddenOnModel extends Model {
  @hideOn(OperationKeys.CREATE)
  @uielement(LEGACY_CAPTURE_TAG, { label: "a", type: "text" })
  a!: string;

  constructor(args: ModelArg<LegacyHiddenOnModel> = {}) {
    super(args);
  }
}

function collectIds(node: IRgxNode | undefined): string[] {
  if (!node) return [];
  return [node.id, ...node.children.flatMap((child) => collectIds(child))];
}

function fieldDefinition(
  name: string,
  props: Record<string, unknown> = {},
  children?: ReactFieldDefinition[]
): ReactFieldDefinition {
  return {
    tag: TEST_FIELD_TAG,
    props: { name, label: name, type: "text", ...props },
    children,
  } as unknown as ReactFieldDefinition;
}

function layoutDefinition(
  name: string,
  props: Record<string, unknown> = {},
  children?: ReactFieldDefinition[]
): ReactFieldDefinition {
  return {
    tag: TEST_LAYOUT_TAG,
    props: { name, ...props },
    children,
  } as unknown as ReactFieldDefinition;
}

describe("render tree rules", () => {
  it("gives the session its own globals copy so session writes do not leak into the request", () => {
    const globals = { locale: "en" };
    const session = new RgxRenderSession(undefined, { globals });
    (session.globals as Record<string, unknown>)["fieldOptionsRegistry"] = {
      mutated: true,
    };
    expect(globals).toEqual({ locale: "en" });
  });

  it("builds a tree from a component source", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "component-tree",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        props: { title: "from-props" },
        children: [fieldDefinition("x", { label: "X" })],
      },
    });
    expect(root?.tag).toBe(TEST_LAYOUT_TAG);
    expect(root?.props["title"]).toBe("from-props");
    expect(root?.children).toHaveLength(1);
    expect(root?.children[0].tag).toBe(TEST_FIELD_TAG);
    expect(root?.children[0].name).toBe("x");
    expect(root?.children[0].props["label"]).toBe("X");
    const typed = engine.renderRequest({
      id: "component-type-tree",
      source: {
        kind: "component",
        component: LayoutFixture,
        props: { title: "typed" },
        children: [fieldDefinition("typed-child", { label: "Typed child" })],
      },
    });
    expect(typed.root?.tag).toBe(TEST_LAYOUT_TAG);
    expect(typed.root?.props["title"]).toBe("typed");
    expect(typed.root?.children).toHaveLength(1);
    expect(typed.root?.children[0].name).toBe("typed-child");
    expect(typed.root?.children[0].props["label"]).toBe("Typed child");
  });

  it("renders a model request with a component-type tag", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "model-component-tag",
      source: { kind: "model", model: new PlainModel() },
      tag: UnregisteredModelComponent,
    });
    expect(
      (root as unknown as { componentType?: unknown })?.componentType
    ).toBe(UnregisteredModelComponent);
    const { container } = render(<RgxNodeView node={root!} />);
    expect(container.querySelector("[data-unregistered-tag]")).toBeTruthy();
  });

  it("reports session nodes only while their views are mounted", () => {
    let latest: IRgxRenderResult | undefined;
    function BareHost({
      request,
    }: {
      request: IRgxRenderRequest;
    }): React.ReactElement | null {
      latest = useRenderTree(request);
      return null;
    }
    const request: IRgxRenderRequest = {
      id: "view-attached-bare",
      source: { kind: "model", model: new PlainModel() },
      operation: OperationKeys.CREATE,
    };
    const bare = render(<BareHost request={request} />);
    expect(latest?.session.nodes).toHaveLength(0);
    expect(latest?.root?.findComponent("a")).toBeUndefined();
    bare.unmount();
    let mounted: IRgxRenderResult | undefined;
    render(
      <CapturingTreeHost
        request={{ ...request, id: "view-attached-mounted" }}
        onTree={(result) => {
          mounted = result;
        }}
      />
    );
    expect(mounted?.session.nodes.length).toBeGreaterThan(0);
    expect(mounted?.root?.findComponent("a")).toBeDefined();
  });

  it("does not leak the hiddenOn prop on the request render path", () => {
    RgxRenderingEngine.registerComponent(LEGACY_CAPTURE_TAG, LegacyCaptureField, {
      kind: "field",
    });
    legacyProps.length = 0;
    render(
      <TreeHost
        request={{
          id: "legacy-hidden-on",
          source: { kind: "model", model: new LegacyHiddenOnModel() },
          operation: OperationKeys.UPDATE,
        }}
        onTree={() => undefined}
      />
    );
    expect(legacyProps.length).toBeGreaterThan(0);
    expect("hiddenOn" in legacyProps[0]).toBe(false);
  });

  it("uses the explicit tag of the request", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "explicit-tag",
      source: { kind: "model", model: new PlainModel() },
      tag: TEST_LAYOUT_TAG,
    });
    expect(root?.tag).toBe(TEST_LAYOUT_TAG);
  });

  it("lets globals override class props but not the tag", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "globals-root",
      source: { kind: "model", model: new PlainModel() },
      globals: { title: "global-title", tag: TEST_LAYOUT_TAG },
    });
    expect(root?.props["title"]).toBe("global-title");
    expect(root?.tag).toBe(TEST_FORM_TAG);
  });

  it("merges request handlers over decorated handlers", () => {
    const engine = getRgxRenderingEngine();
    const requestHandler = jest.fn();
    const { root } = engine.renderRequest({
      id: "handlers-merge",
      source: { kind: "model", model: new HandlerModel() },
      handlers: { submit: requestHandler },
    });
    expect(root?.handlers.get("submit")).toBe(requestHandler);
    expect(root?.handlers.get("keep")).toBe(KeepHandler.prototype.keep);
  });

  it("keeps the operation, model and handlers a child declares", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "child-declared",
      source: { kind: "model", model: new ChildDeclaringModel() },
      operation: OperationKeys.CREATE,
    });
    const child = root?.children.find(
      (node) => node.name === "ChildModel" || node.props["childOf"] === "child"
    );
    expect(child).toBeDefined();
    expect(child?.props["operation"]).toBe(OperationKeys.READ);
    expect(child?.props["model"]).toBe("declared-model");
    expect(child?.handlers.keys()).toContain("go");
    expect(child?.handlers.get("go")).toBe(GoHandler.prototype.go);
  });

  it("gives the session operation to a child without one", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "child-session-operation",
      source: { kind: "model", model: new ChildDeclaringModel() },
      operation: OperationKeys.CREATE,
    });
    const child = root?.children.find(
      (node) => node.props["childOf"] === "plain"
    );
    expect(child).toBeDefined();
    expect(child?.props["operation"]).toBe(OperationKeys.CREATE);
  });

  it("copies only the context globals to descendants", () => {
    const engine = getRgxRenderingEngine();
    const context = { tenant: "alpha" };
    const { root } = engine.renderRequest({
      id: "context-globals",
      source: { kind: "model", model: new LocaleModel() },
      globals: {
        locale: "pt-BR",
        colorScheme: "dark",
        context,
        title: "global-title",
      },
    });
    const child = root?.children[0];
    expect(child?.props["locale"]).toBe("pt-BR");
    expect(child?.props["colorScheme"]).toBe("dark");
    expect(child?.props["context"]).toBe(context);
    expect(child?.props["title"]).toBeUndefined();
    const declared = child?.children.find((node) => node.name === "loc");
    const plain = child?.children.find((node) => node.name === "plain");
    expect(declared?.props["locale"]).toBe("fr");
    expect(plain?.props["locale"]).toBe("pt-BR");
    expect(plain?.props["title"]).toBeUndefined();
  });

  it("omits a denied node with its descendants", () => {
    const engine = getRgxRenderingEngine();
    const denied = {
      ...layoutDefinition("denied", {}, [fieldDefinition("grandchild")]),
      renderSatisfied: false,
    } as unknown as ReactFieldDefinition;
    const { root } = engine.renderRequest({
      id: "denied-node",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [denied, fieldDefinition("kept")],
      },
    });
    expect(root?.children.map((node) => node.name)).toEqual(["kept"]);
  });

  it("omits a hidden node with its descendants", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "hidden-node",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          layoutDefinition(
            "hidden-parent",
            { visibility: { hidden: true } },
            [fieldDefinition("child")]
          ),
          fieldDefinition("visible"),
        ],
      },
    });
    expect(root?.children.map((node) => node.name)).toEqual(["visible"]);
  });

  it("creates a hidden node when includeHidden is on the field", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "include-field",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          fieldDefinition(
            "hidden-field",
            {
              visibility: { hidden: true },
              includeHidden: true,
            },
            [fieldDefinition("hidden-child")]
          ),
        ],
      },
    });
    const hidden = root?.children[0];
    expect(hidden).toBeDefined();
    expect((hidden?.props["visibility"] as Record<string, unknown>)["hidden"]).toBe(
      true
    );
    const child = hidden?.children[0];
    expect(child).toBeDefined();
    expect(child?.name).toBe("hidden-child");
    expect(
      (child?.props["visibility"] as Record<string, unknown>)["hidden"]
    ).toBe(true);
    expect(child?.props["includeHidden"]).toBe(true);
  });

  it("creates a hidden node when includeHidden is on an ancestor", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "include-ancestor",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          layoutDefinition(
            "ancestor",
            { includeHidden: true },
            [
              fieldDefinition("hidden-child", {
                visibility: { hidden: true },
              }),
              fieldDefinition("grandchild"),
            ]
          ),
        ],
      },
    });
    const ancestor = root?.children[0];
    const hiddenChild = ancestor?.children[0];
    expect(hiddenChild).toBeDefined();
    expect(
      (hiddenChild?.props["visibility"] as Record<string, unknown>)["hidden"]
    ).toBe(true);
  });

  it("creates a hidden node when includeHidden is in the globals", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "include-globals",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          fieldDefinition("hidden-field", {
            visibility: { hidden: true },
          }),
        ],
      },
      globals: { includeHidden: true },
    });
    const hidden = root?.children[0];
    expect(hidden).toBeDefined();
    expect((hidden?.props["visibility"] as Record<string, unknown>)["hidden"]).toBe(
      true
    );
  });

  it("puts the hidden attribute on an included hidden field", () => {
    const request: IRgxRenderRequest = {
      id: "hidden-attribute",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          fieldDefinition("hidden-field", {
            visibility: { hidden: true },
            includeHidden: true,
          }),
          fieldDefinition("visible-field"),
        ],
      },
    };
    const { container } = render(<TreeHost request={request} />);
    const hidden = container.querySelector('[data-name="hidden-field"]');
    const visible = container.querySelector('[data-name="visible-field"]');
    expect(hidden).toHaveAttribute("hidden");
    expect(visible).not.toHaveAttribute("hidden");
  });

  it("keeps a field editable when it declares readonly false", () => {
    const engine = getRgxRenderingEngine();
    const { root } = engine.renderRequest({
      id: "readonly-false",
      source: { kind: "model", model: new ReadonlyFalseModel() },
      operation: OperationKeys.UPDATE,
    });
    const field = root?.children[0];
    expect(field?.props["readonly"]).toBe(false);
    expect(field?.props["type"]).toBe("number");
  });

  it("gives the same node ids for the same request", () => {
    const engine = getRgxRenderingEngine();
    const request: IRgxRenderRequest = {
      id: "same-ids",
      source: { kind: "model", model: new ContextModel() },
      operation: OperationKeys.CREATE,
    };
    const first = collectIds(engine.renderRequest(request).root);
    const second = collectIds(engine.renderRequest(request).root);
    expect(second).toEqual(first);
    expect(first.length).toBeGreaterThan(1);
  });

  it("builds a tree without side effects", () => {
    const engine = getRgxRenderingEngine();
    eventFactory.mockClear();
    const handler = jest.fn();
    const sink = jest.fn();
    const before = RgxRenderingEngine.components();
    const request: IRgxRenderRequest = {
      id: "no-side-effects",
      source: { kind: "model", model: new EngineSideEffectModel() },
      handlers: { submit: handler },
      sink,
    };
    const first = engine.renderRequest(request);
    const second = engine.renderRequest(request);
    expect(eventFactory).not.toHaveBeenCalled();
    expect(handler).not.toHaveBeenCalled();
    expect(sink).not.toHaveBeenCalled();
    expect(RgxRenderingEngine.components()).toEqual(before);
    expect(first.session.nodes).toHaveLength(0);
    expect(second.session.nodes).toHaveLength(0);
  });

  it("applies the tree rules to a node added later", () => {
    const engine = getRgxRenderingEngine();
    const create = engine.renderRequest({
      id: "added-create",
      source: { kind: "model", model: new PlainModel() },
      operation: OperationKeys.CREATE,
      globals: { locale: "pt-BR" },
    });
    const addedCreate = engine.renderNode(fieldDefinition("added"), {
      session: create.session,
      parent: create.root,
    });
    expect(addedCreate?.props["operation"]).toBe(OperationKeys.CREATE);
    expect(addedCreate?.props["locale"]).toBe("pt-BR");
    expect(addedCreate?.props["readonly"]).toBeUndefined();

    const read = engine.renderRequest({
      id: "added-read",
      source: { kind: "model", model: new PlainModel() },
      operation: OperationKeys.READ,
    });
    const addedRead = engine.renderNode(fieldDefinition("added-readonly"), {
      session: read.session,
      parent: read.root,
    });
    expect(addedRead?.props["readonly"]).toBe(true);

    const hidden = engine.renderNode(
      fieldDefinition("added-hidden", { visibility: { hidden: true } }),
      { session: create.session, parent: create.root }
    );
    expect(hidden).toBeUndefined();
  });

  it("tracks an added node only while it is mounted", () => {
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
                fieldDefinition("row"),
                { session: result.session, parent: result.root }
              );
              setRow(added ?? null);
            }}
          >
            add
          </button>
          <button data-remove onClick={() => setRow(null)}>
            remove
          </button>
          {row ? <RgxNodeView node={row} /> : null}
        </div>
      );
    }
    const request: IRgxRenderRequest = {
      id: "added-tracked",
      source: { kind: "model", model: new PlainModel() },
      operation: OperationKeys.CREATE,
    };
    render(<AddedHost request={request} />);
    expect(latest?.root?.findComponent("row")).toBeUndefined();
    fireEvent.click(screen.getByText("add"));
    expect(latest?.root?.findComponent("row")).toBeDefined();
    expect(latest?.session.nodes.some((node) => node.name === "row")).toBe(true);
    fireEvent.click(screen.getByText("remove"));
    expect(latest?.root?.findComponent("row")).toBeUndefined();
    expect(latest?.session.nodes.some((node) => node.name === "row")).toBe(false);
  });

  it("passes an array child as data with its mapper", () => {
    const engine = getRgxRenderingEngine();
    const item = new ArrayItemModel({ n: "first" });
    const items = [item];
    const model = new ArrayParentModel({ items });
    const { root } = engine.renderRequest({
      id: "array-child",
      source: { kind: "model", model },
      operation: OperationKeys.CREATE,
    });
    const child = root?.children.find(
      (node) => node.props["childOf"] === "items" || node.name === "items"
    );
    expect(child).toBeDefined();
    expect(child?.props["_data"]).toBe(items);
    expect(child?.props["mapper"]).toEqual(
      RgxRenderingEngine.toItemDefinition(item)?.mapper
    );
    expect(model.items).toBe(items);
    expect(model.items).toHaveLength(1);
  });

  it("passes an empty array child without a mapper", () => {
    const engine = getRgxRenderingEngine();
    const items: ArrayItemModel[] = [];
    const model = new ArrayParentModel({ items });
    const { root } = engine.renderRequest({
      id: "empty-array-child",
      source: { kind: "model", model },
      operation: OperationKeys.CREATE,
    });
    const child = root?.children.find(
      (node) => node.props["childOf"] === "items" || node.name === "items"
    );
    expect(child).toBeDefined();
    expect(child?.props["_data"]).toBe(items);
    expect("mapper" in (child?.props ?? {})).toBe(false);
  });
});
