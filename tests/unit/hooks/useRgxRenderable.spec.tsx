/**
 * @module tests/unit/hooks/useRgxRenderable.spec
 * @description Proves the `useRgxRenderable` hook contract: source selection, operation
 * resolution, context precedence, record refresh and errors, refreshing state, definition
 * session ownership and event routing.
 */
import React from "react";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { Model, model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uilistmodel, uimodel } from "@decaf-ts/ui-decorators";
import { ComponentEventNames } from "../../../src/lib/engine/constants";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { RgxRenderSession } from "../../../src/lib/engine/render-tree";
import { RgxNodeView } from "../../../src/lib/engine/RgxNodeView";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository } from "../../../src/lib/engine/types";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import {
  useRgxRenderable,
  type IRgxRenderable,
  type IRgxRenderableOptions,
} from "../../../src/lib/hooks/useRgxRenderable";
import {
  FIXTURE_LEAF_TAG,
  FIXTURE_NODE_TAG,
  FIXTURE_PLAIN_TAG,
  FIXTURE_READ_TAG,
  FixtureModel,
  registerRendererFixtures,
} from "../engine/support/renderer-fixtures";

@uimodel(FIXTURE_NODE_TAG, {})
@model()
class FormOnlyModel extends Model {
  placeholder?: string;

  constructor(args: ModelArg<FormOnlyModel> = {}) {
    super(args);
  }
}

@uilistmodel(FIXTURE_LEAF_TAG, {})
@model()
class ListOnlyModel extends Model {
  placeholder?: string;

  constructor(args: ModelArg<ListOnlyModel> = {}) {
    super(args);
  }
}

interface IHookHostProps {
  options: IRgxRenderableOptions;
  onHook?: (hook: IRgxRenderable) => void;
  mountRoot?: boolean;
}

function HookTreeHost({
  options,
  onHook,
  mountRoot = true,
}: IHookHostProps): React.ReactElement | null {
  const hook = useRgxRenderable(options);
  onHook?.(hook);
  return mountRoot && hook.root ? <RgxNodeView node={hook.root} /> : null;
}

const declaredCalls: Array<{
  boundToNode: boolean;
  component: unknown;
  event: unknown;
  name: string;
}> = [];

class DeclaredPingHandler {
  ping(component: unknown, event: unknown, name: string): void {
    declaredCalls.push({
      boundToNode: this === component,
      component,
      event,
      name,
    });
  }
}

describe("useRgxRenderable", () => {
  let repository: DecafRepository<FixtureModel>;

  beforeAll(async () => {
    registerRendererFixtures();
    registerDefaultComponents();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "renderable-hook-spec",
    });
    repository = getModelAndRepository("FixtureModel")!
      .repository as DecafRepository<FixtureModel>;
    await repository.create(new FixtureModel({ id: 101, name: "seeded-101" }));
    await repository.create(new FixtureModel({ id: 102, name: "seeded-102" }));
  });

  beforeEach(() => {
    declaredCalls.length = 0;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns an undefined root when no source is supplied", () => {
    const { result } = renderHook(() => useRgxRenderable({}));
    expect(result.current.root).toBeUndefined();
    expect(result.current.session).toBeUndefined();
    expect(result.current.renderModel).toBeUndefined();
    expect(result.current.host).toBeDefined();
  });

  it("selects a lone tag as a component source with context props and children", () => {
    const child = {
      tag: FIXTURE_LEAF_TAG,
      props: { title: "child-leaf" },
    } as never;
    const { result } = renderHook(() =>
      useRgxRenderable({
        tag: FIXTURE_NODE_TAG,
        props: { label: "from-props" },
        globals: { label: "from-globals", value: "V" },
        children: [child],
      })
    );
    const root = result.current.root!;
    expect(root.tag).toBe(FIXTURE_NODE_TAG);
    expect(root.props["label"]).toBe("from-props");
    expect(root.props["value"]).toBe("V");
    expect(root.props["operation"]).toBeUndefined();
    expect(root.children).toHaveLength(1);
    expect(root.children[0].tag).toBe(FIXTURE_LEAF_TAG);
    expect(root.children[0].props["title"]).toBe("child-leaf");
  });

  it("resolves the operation for model and component sources and defaults form only models to create", () => {
    const formOnly = renderHook(() =>
      useRgxRenderable({ model: new FormOnlyModel() })
    );
    expect(formOnly.result.current.root?.props["operation"]).toBe(
      OperationKeys.CREATE
    );

    const listOnly = renderHook(() =>
      useRgxRenderable({ model: new ListOnlyModel() })
    );
    expect(listOnly.result.current.root?.tag).toBe("ngx-decaf-list");
    expect(listOnly.result.current.root?.props["operation"]).toBeUndefined();

    const explicit = renderHook(() =>
      useRgxRenderable({
        tag: FIXTURE_READ_TAG,
        operation: OperationKeys.READ,
      })
    );
    expect(explicit.result.current.root?.props["operation"]).toBe(
      OperationKeys.READ
    );

    const explicitModel = renderHook(() =>
      useRgxRenderable({
        model: new FormOnlyModel(),
        operation: OperationKeys.UPDATE,
      })
    );
    expect(explicitModel.result.current.root?.props["operation"]).toBe(
      OperationKeys.UPDATE
    );
  });

  it("selects the model source applies the explicit tag override and merges context precedence", () => {
    const modelInstance = new FixtureModel({ name: "model-instance" });
    const itemValue = { itemOnly: "item", itemShared: "from-item" };
    const wrappedProps = { wrapOnly: "wrap", wrapShared: "from-wrap" };
    const baseOptions: IRgxRenderableOptions = {
      model: modelInstance,
      tag: FIXTURE_PLAIN_TAG,
      operation: OperationKeys.READ,
      globals: {
        label: "from-globals",
        siblingKey: "sibling",
        operation: OperationKeys.DELETE,
        item: itemValue,
        props: wrappedProps,
      },
      props: {
        label: "from-props",
        itemShared: "from-props",
        wrapOnly: "from-props",
      },
    };
    const { result, rerender } = renderHook(
      ({ options }: { options: IRgxRenderableOptions }) =>
        useRgxRenderable(options),
      { initialProps: { options: baseOptions } }
    );
    const root = result.current.root!;
    expect(root.tag).toBe(FIXTURE_PLAIN_TAG);
    expect(root.props["operation"]).toBe(OperationKeys.READ);
    expect(root.props["model"]).toBe(modelInstance);
    expect(root.props["siblingKey"]).toBe("sibling");
    expect(root.props["wrapShared"]).toBe("from-wrap");
    expect(root.props["wrapOnly"]).toBe("from-props");
    expect(root.props["itemOnly"]).toBeUndefined();
    expect(root.props["itemShared"]).toBe("from-props");
    expect(root.props["item"]).toBe(itemValue);
    expect(root.props["label"]).toBe("from-props");

    rerender({
      options: {
        ...baseOptions,
        globals: {
          label: "from-globals",
          operation: OperationKeys.READ,
          item: itemValue,
        },
        props: { label: "from-props", wrapOnly: "from-props" },
      },
    });
    expect(result.current.root?.props["itemOnly"]).toBe("item");
    expect(result.current.root?.props["itemShared"]).toBe("from-item");
    expect(result.current.root?.props["item"]).toBe(itemValue);
    expect(result.current.root?.props["label"]).toBe("from-props");
    rerender({ options: baseOptions });

    rerender({
      options: {
        ...baseOptions,
        operation: OperationKeys.UPDATE,
        globals: {
          ...(baseOptions.globals as Record<string, unknown>),
          operation: OperationKeys.DELETE,
        },
      },
    });
    expect(result.current.root?.props["operation"]).toBe(OperationKeys.UPDATE);
  });

  it("shares a parent session for a definition source and destroys only the owned session", () => {
    const parentSink = jest.fn();
    const parentSession = new RgxRenderSession(parentSink);
    parentSession.sink = parentSink;
    const definition = {
      tag: FIXTURE_LEAF_TAG,
      props: { title: "shared-definition" },
    } as never;
    let definitionHook: IRgxRenderable | undefined;
    let ownedHook: IRgxRenderable | undefined;
    const view = render(
      <>
        <HookTreeHost
          options={{ definition, session: parentSession }}
          onHook={(hook) => {
            definitionHook = hook;
          }}
        />
        <HookTreeHost
          options={{ tag: FIXTURE_LEAF_TAG, props: { title: "owned" } }}
          onHook={(hook) => {
            ownedHook = hook;
          }}
        />
      </>
    );
    expect(definitionHook?.root?.tag).toBe(FIXTURE_LEAF_TAG);
    expect(definitionHook?.session).toBe(parentSession);
    expect(parentSession.nodes).toContain(definitionHook?.root);
    expect(parentSession.destroyed).toBe(false);
    expect(ownedHook?.session).toBeDefined();
    expect(ownedHook?.session?.destroyed).toBe(false);

    view.unmount();
    expect(parentSession.nodes).toHaveLength(0);
    expect(parentSession.destroyed).toBe(false);
    expect(parentSession.sink).toBe(parentSink);
    expect(parentSink).not.toHaveBeenCalled();
    expect(ownedHook?.session?.destroyed).toBe(true);
  });

  it("renders a definition without a session as an owned component source request", () => {
    const definition = {
      tag: FIXTURE_NODE_TAG,
      props: { label: "definition-root" },
      children: [{ tag: FIXTURE_LEAF_TAG, props: { title: "definition-child" } }],
    } as never;
    let latest: IRgxRenderable | undefined;
    const view = render(
      <HookTreeHost
        options={{ definition, operation: OperationKeys.READ }}
        onHook={(hook) => {
          latest = hook;
        }}
      />
    );
    expect(latest?.root?.tag).toBe(FIXTURE_NODE_TAG);
    expect(latest?.root?.children).toHaveLength(1);
    expect(latest?.root?.children[0].tag).toBe(FIXTURE_LEAF_TAG);
    expect(latest?.root?.props["label"]).toBe("definition-root");
    expect(latest?.session).toBeDefined();
    expect(latest?.session?.destroyed).toBe(false);
    expect(view.container.querySelector('[data-testid="leaf"]')).toBeTruthy();

    view.unmount();
    expect(latest?.session?.destroyed).toBe(true);
  });

  it("loads the record once for read update and delete keyed by model name operation and id", async () => {
    const readSpy = jest.spyOn(repository, "read");
    for (const operation of [
      OperationKeys.READ,
      OperationKeys.UPDATE,
      OperationKeys.DELETE,
    ]) {
      readSpy.mockClear();
      const { result, unmount } = renderHook(() =>
        useRgxRenderable({
          model: new FixtureModel(),
          modelName: "FixtureModel",
          repository,
          operation,
          modelId: 101,
          notification: false,
        })
      );
      expect(result.current.root).toBeUndefined();
      await waitFor(() => expect(result.current.root).toBeDefined());
      expect(readSpy).toHaveBeenCalledTimes(1);
      expect(Number(readSpy.mock.calls[0][0])).toBe(101);
      const loaded = result.current.root!.props["model"] as FixtureModel;
      expect(loaded).toBeInstanceOf(FixtureModel);
      expect(loaded.id).toBe(101);
      expect(loaded.name).toBe("seeded-101");
      expect(result.current.renderModel).toBe(loaded);
      expect(result.current.root!.props["operation"]).toBe(operation);
      expect(result.current.errorMessage).toBeUndefined();
      unmount();
    }
  });

  it("keeps the loaded record across props changes and reloads on a new refresh key", async () => {
    const readSpy = jest.spyOn(repository, "read");
    const modelInstance = new FixtureModel();
    const base: IRgxRenderableOptions = {
      model: modelInstance,
      modelName: "FixtureModel",
      repository,
      operation: OperationKeys.READ,
      modelId: 101,
      props: { label: "first" },
      notification: false,
    };
    const { result, rerender, unmount } = renderHook(
      ({ options }: { options: IRgxRenderableOptions }) =>
        useRgxRenderable(options),
      { initialProps: { options: base } }
    );
    await waitFor(() => expect(result.current.root).toBeDefined());
    const loaded = result.current.root!.props["model"] as FixtureModel;
    expect(loaded.id).toBe(101);
    readSpy.mockClear();

    rerender({ options: { ...base, props: { label: "second" } } });
    await waitFor(() => expect(result.current.root).toBeDefined());
    expect(readSpy).not.toHaveBeenCalled();
    expect(result.current.root!.props["model"]).toBe(loaded);
    expect(result.current.root!.props["label"]).toBe("second");

    rerender({ options: { ...base, modelId: 102 } });
    expect(result.current.root).toBeUndefined();
    await waitFor(() => expect(result.current.root).toBeDefined());
    expect(readSpy).toHaveBeenCalledTimes(1);
    expect(Number(readSpy.mock.calls[0][0])).toBe(102);
    const reloaded = result.current.root!.props["model"] as FixtureModel;
    expect(reloaded.id).toBe(102);
    expect(result.current.renderModel).toBe(reloaded);
    unmount();
  });

  it("surfaces errors.not_found and renders the original model when the read fails", async () => {
    const readSpy = jest.spyOn(repository, "read");
    const original = new FixtureModel({ id: 0, name: "original" });
    const base: IRgxRenderableOptions = {
      model: original,
      modelName: "FixtureModel",
      repository,
      operation: OperationKeys.READ,
      modelId: 101,
      notification: false,
    };
    const { result, rerender, unmount } = renderHook(
      ({ options }: { options: IRgxRenderableOptions }) =>
        useRgxRenderable(options),
      { initialProps: { options: base } }
    );
    await waitFor(() => expect(result.current.root).toBeDefined());
    expect((result.current.root!.props["model"] as FixtureModel).id).toBe(101);

    readSpy.mockClear();
    rerender({ options: { ...base, modelId: "" } });
    await waitFor(() =>
      expect(result.current.errorMessage).toBe("errors.not_found")
    );
    expect(readSpy).not.toHaveBeenCalled();
    expect(result.current.root).toBeDefined();
    expect(result.current.root!.props["model"]).toBe(original);

    rerender({ options: { ...base, modelId: 103 } });
    await waitFor(() =>
      expect(result.current.errorMessage).toBe("errors.not_found")
    );
    await waitFor(() => expect(result.current.root).toBeDefined());
    expect(readSpy).toHaveBeenCalledTimes(1);
    expect(Number(readSpy.mock.calls[0][0])).toBe(103);
    expect(result.current.root!.props["model"]).toBe(original);
    expect(result.current.renderModel).toBe(original);
    unmount();
  });

  it("does not load for create and renders a swapped model instance", async () => {
    const readSpy = jest.spyOn(repository, "read");
    const first = new FixtureModel({ name: "first" });
    const second = new FixtureModel({ name: "second" });
    const base: IRgxRenderableOptions = {
      model: first,
      modelName: "FixtureModel",
      repository,
      operation: OperationKeys.CREATE,
      modelId: 101,
      notification: false,
    };
    const { result, rerender, unmount } = renderHook(
      ({ options }: { options: IRgxRenderableOptions }) =>
        useRgxRenderable(options),
      { initialProps: { options: base } }
    );
    expect(result.current.root!.props["model"]).toBe(first);
    expect(readSpy).not.toHaveBeenCalled();

    rerender({ options: { ...base, model: second } });
    await waitFor(() =>
      expect(result.current.root?.props["model"]).toBe(second)
    );
    expect(readSpy).not.toHaveBeenCalled();

    rerender({ options: { ...base, model: first, modelId: "" } });
    await waitFor(() => expect(result.current.root).toBeDefined());
    expect(result.current.root!.props["model"]).toBe(first);
    expect(readSpy).not.toHaveBeenCalled();
    unmount();
  });

  it("exposes refreshing while the load is pending and clears it after", async () => {
    const readSpy = jest.spyOn(repository, "read");
    let resolveRead!: (value: FixtureModel) => void;
    readSpy.mockImplementationOnce(
      () =>
        new Promise<FixtureModel>((resolve) => {
          resolveRead = resolve;
        })
    );
    const original = new FixtureModel({ id: 0, name: "original" });
    const base: IRgxRenderableOptions = {
      model: original,
      modelName: "FixtureModel",
      repository,
      operation: OperationKeys.READ,
      modelId: 101,
      notification: false,
    };
    const { result, rerender, unmount } = renderHook(
      ({ options }: { options: IRgxRenderableOptions }) =>
        useRgxRenderable(options),
      { initialProps: { options: base } }
    );
    await waitFor(() => expect(result.current.refreshing).toBe(true));
    expect(result.current.root).toBeUndefined();

    await act(async () => {
      resolveRead(new FixtureModel({ id: 101, name: "pending-loaded" }));
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.refreshing).toBe(false));
    await waitFor(() => expect(result.current.root).toBeDefined());
    expect(
      (result.current.root!.props["model"] as FixtureModel).name
    ).toBe("pending-loaded");

    readSpy.mockImplementationOnce(() => Promise.reject(new Error("boom")));
    rerender({ options: { ...base, modelId: 104 } });
    await waitFor(() => expect(result.current.refreshing).toBe(true));
    expect(result.current.root).toBeUndefined();
    await waitFor(() => expect(result.current.refreshing).toBe(false));
    await waitFor(() =>
      expect(result.current.errorMessage).toBe("errors.not_found")
    );
    expect(result.current.root).toBeDefined();
    expect(result.current.root!.props["model"]).toBe(original);
    unmount();
  });

  it("routes declared handlers submit outputs and unmatched events to onListen", async () => {
    const onListen = jest.fn();
    const { result, unmount } = renderHook(() =>
      useRgxRenderable({
        tag: FIXTURE_NODE_TAG,
        props: {
          name: "root",
          handlers: { ping: DeclaredPingHandler },
        },
        isModalChild: true,
        onListen,
      })
    );
    const root = result.current.root!;
    expect(root.handlers.keys()).toContain("ping");

    act(() => {
      root.emit("ping", { value: 1 });
    });
    expect(declaredCalls).toHaveLength(1);
    expect(declaredCalls[0]).toMatchObject({
      boundToNode: true,
      event: { value: 1 },
      name: "root",
    });
    expect(onListen).not.toHaveBeenCalled();

    act(() => {
      root.emit("unmatched", { value: 2 });
    });
    await waitFor(() => expect(onListen).toHaveBeenCalledTimes(1));
    expect(onListen).toHaveBeenLastCalledWith(
      expect.objectContaining({
        component: FIXTURE_NODE_TAG,
        name: "unmatched",
        value: 2,
        isModalChild: true,
      })
    );

    act(() => {
      root.emit("output", {
        name: "custom-name",
        data: { a: 1 },
        component: "CustomComponent",
      });
    });
    await waitFor(() => expect(onListen).toHaveBeenCalledTimes(2));
    expect(onListen).toHaveBeenLastCalledWith(
      expect.objectContaining({
        name: "custom-name",
        component: "CustomComponent",
        data: { a: 1 },
      })
    );
    unmount();

    const createSpy = jest.spyOn(repository, "create");
    const submitOnListen = jest.fn();
    const submitHook = renderHook(() =>
      useRgxRenderable({
        model: new FixtureModel(),
        modelName: "FixtureModel",
        repository,
        operation: OperationKeys.CREATE,
        notification: false,
        onListen: submitOnListen,
      })
    );
    const submitRoot = submitHook.result.current.root!;
    act(() => {
      submitRoot.emit("SubmitEvent", {
        name: ComponentEventNames.SUBMIT,
        role: OperationKeys.CREATE,
        data: { id: 201, name: "from-submit" },
      });
    });
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(submitHook.result.current.modelId).toBe(201));
    expect(submitHook.result.current.host.props["modelId"]).toBe(201);
    expect(submitOnListen).not.toHaveBeenCalled();
    submitHook.unmount();
  });
});
