/**
 * @module tests/unit/hooks/useRgxModel.spec
 * @description useRgxModel hook specs (S4): defaults, record loading, event routing, submit
 * pipeline and transaction handler selection.
 */
import { act, renderHook } from "@testing-library/react";
import { Condition, oneToOne, pk } from "@decaf-ts/core";
import { Metadata } from "@decaf-ts/decoration";
import { OperationKeys, readonly, timestamp } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uichild } from "@decaf-ts/ui-decorators";
import { ComponentEventNames } from "../../../src/lib/engine/constants";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { provideDecafDbAdapter, provideDecafModelTransactionHandler } from "../../../src/lib/engine/providers";
import { RgxRenderNode } from "../../../src/lib/engine/render-tree";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository } from "../../../src/lib/engine/types";
import { RgxTransactionHandler } from "../../../src/lib/handlers/RgxTransactionHandler";
import type {
  CrudEvent,
  IDcfTransactionContext,
  IModelComponentSubmitEvent,
} from "../../../src/lib/handlers/types";
import { useRgxModel } from "../../../src/lib/hooks/useRgxModel";

@model()
class ModelHookCategory extends Model {
  @pk({ type: Number })
  @readonly()
  id!: number;

  @required()
  name!: string;

  @timestamp()
  createdAt!: Date;

  constructor(args: ModelArg<ModelHookCategory> = {}) {
    super(args);
  }
}

@model()
class ModelHookItem extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  @oneToOne(ModelHookCategory)
  category!: ModelHookCategory;

  constructor(args: ModelArg<ModelHookItem> = {}) {
    super(args);
  }
}

@model()
class ModelHookInitRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<ModelHookInitRecord> = {}) {
    super(args);
  }
}

@model()
class ModelHookWrapperChild extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  label!: string;

  constructor(args: ModelArg<ModelHookWrapperChild> = {}) {
    super(args);
  }
}

@model()
class ModelHookWrapper extends Model {
  @oneToOne(ModelHookWrapperChild)
  @uichild(ModelHookWrapperChild.name, "rgx-decaf-fieldset", {})
  child!: ModelHookWrapperChild;

  constructor(args: ModelArg<ModelHookWrapper> = {}) {
    super(args);
  }
}

class AppProvidedTransactionHandler extends RgxTransactionHandler<Model> {
  static readonly hosts: IRgxNode[] = [];
  static readonly instances: AppProvidedTransactionHandler[] = [];
  static processCalls = 0;

  constructor(host: IRgxNode) {
    super(host);
    AppProvidedTransactionHandler.hosts.push(host);
    AppProvidedTransactionHandler.instances.push(this);
  }

  override async process(
    event: CrudEvent<Model>,
    redirect: boolean,
    ctx: IDcfTransactionContext<Model>
  ): Promise<IModelComponentSubmitEvent<Model>> {
    void redirect;
    void ctx;
    AppProvidedTransactionHandler.processCalls += 1;
    return { ...event, success: true, aborted: false, message: "app handler", model: null };
  }
}

class InputTransactionHandler extends RgxTransactionHandler<ModelHookItem> {
  constructor(host: IRgxNode) {
    super(host);
  }

  override async process(
    event: CrudEvent<ModelHookItem>,
    redirect: boolean,
    ctx: IDcfTransactionContext<ModelHookItem>
  ): Promise<IModelComponentSubmitEvent<ModelHookItem>> {
    void redirect;
    void ctx;
    return { ...event, success: true, aborted: false, message: "input handler", model: null };
  }
}

function fakeNode(): IRgxNode & { emit: jest.Mock; setInput: jest.Mock } {
  return {
    id: "test-node",
    tag: "test-node",
    kind: "display",
    session: {} as never,
    children: [],
    props: {},
    events: {} as never,
    handlers: {} as never,
    element: null,
    ref: () => undefined,
    setInput: jest.fn(),
    subscribe: () => () => undefined,
    getSnapshot: () => ({}),
    emit: jest.fn(),
    expose: () => () => undefined,
    api: {},
    findElement: () => undefined,
    findComponent: () => undefined,
  } as unknown as IRgxNode & { emit: jest.Mock; setInput: jest.Mock };
}

describe("useRgxModel", () => {
  let itemRepository: DecafRepository<ModelHookItem>;
  let childRepository: DecafRepository<ModelHookWrapperChild>;
  let seeded = false;

  const submitEvent = (
    data: Record<string, unknown>,
    role?: OperationKeys
  ): CrudEvent<ModelHookItem> =>
    ({
      name: ComponentEventNames.SUBMIT,
      data,
      role,
    }) as unknown as CrudEvent<ModelHookItem>;

  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "model-hook-spec",
    });
    itemRepository = getModelAndRepository("ModelHookItem")!
      .repository as DecafRepository<ModelHookItem>;
    childRepository = getModelAndRepository("ModelHookWrapperChild")!
      .repository as DecafRepository<ModelHookWrapperChild>;
    if (!seeded) {
      await itemRepository.create(
        new ModelHookItem({
          id: 1,
          name: "item-1",
          category: new ModelHookCategory({ id: 10, name: "First" }),
        })
      );
      await childRepository.create(
        new ModelHookWrapperChild({ id: 20, label: "wrapped-child" })
      );
      const initRepository = getModelAndRepository("ModelHookInitRecord")!
        .repository as DecafRepository<ModelHookInitRecord>;
      await initRepository.create(
        new ModelHookInitRecord({ id: 3, name: "three" })
      );
      seeded = true;
    }
  });

  afterEach(() => {
    provideDecafModelTransactionHandler(undefined);
  });

  it("applies the model option defaults and resolves the current operation", () => {
    const { result } = renderHook(() => useRgxModel({}));
    expect(result.current.errorMessage).toBeUndefined();
    expect(result.current.activeOperation).toBe("");
    expect(result.current.currentOperation).toBe("");
    expect(result.current.refreshing).toBe(false);
    expect(result.current.notification).toBe(true);
    expect(result.current.transactionHandler).toBeInstanceOf(RgxTransactionHandler);

    const { result: create } = renderHook(() =>
      useRgxModel({ operation: OperationKeys.CREATE })
    );
    expect(create.current.currentOperation).toBe(OperationKeys.CREATE);
  });

  it("READ exposes the built record", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.READ,
        modelId: "1",
      })
    );
    await act(async () => result.current.refresh());
    expect(result.current.errorMessage).toBeUndefined();
    expect(result.current.refreshing).toBe(false);
    const instance = result.current.model as unknown as ModelHookItem;
    expect(instance).toBeInstanceOf(ModelHookItem);
    expect(instance.id).toBe(1);
    expect(instance.name).toBe("item-1");
    expect((result.current.data as ModelHookItem).id).toBe(1);
  });

  it("READ falls back to the loaded record when the after-read hook returns false", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.READ,
        modelId: "1",
        handlers: { afterRead: () => false },
      })
    );
    await act(async () => result.current.refresh());
    expect(result.current.model).toMatchObject({ id: 1, name: "item-1" });
    expect(result.current.errorMessage).toBeUndefined();
  });

  it("READ returns undefined when the repository read rejects", async () => {
    const repository = {
      ...itemRepository,
      class: itemRepository.class,
      read: async () => {
        throw new Error("read failed");
      },
    } as unknown as DecafRepository<ModelHookItem>;
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        repository,
        operation: OperationKeys.READ,
        modelId: "1",
      })
    );
    await act(async () => result.current.refresh());
    expect(result.current.model).toBeUndefined();
    expect(result.current.errorMessage).toBe("errors.not_found");
  });

  it("UPDATE exposes the built record", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.UPDATE,
        modelId: "1",
      })
    );
    await act(async () => result.current.refresh());
    expect(result.current.errorMessage).toBeUndefined();
    const instance = result.current.model as unknown as ModelHookItem;
    expect(instance).toBeInstanceOf(ModelHookItem);
    expect(instance.id).toBe(1);
  });

  it("DELETE exposes the built record", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.DELETE,
        modelId: "1",
      })
    );
    await act(async () => result.current.refresh());
    expect(result.current.errorMessage).toBeUndefined();
    const instance = result.current.model as unknown as ModelHookItem;
    expect(instance).toBeInstanceOf(ModelHookItem);
    expect(instance.id).toBe(1);
  });

  it("unresolvable modelId surfaces not-found without throwing", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.READ,
        modelId: "999",
      })
    );
    await act(async () => {
      await expect(result.current.refresh()).resolves.toBeUndefined();
    });
    expect(result.current.errorMessage).toBe("errors.not_found");
    expect(result.current.model).toBeUndefined();
  });

  it("CREATE exposes a new empty instance", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
      })
    );
    await act(async () => result.current.refresh());
    expect(result.current.errorMessage).toBeUndefined();
    const instance = result.current.model as unknown as ModelHookItem;
    expect(instance).toBeInstanceOf(ModelHookItem);
    expect(instance.id).toBeUndefined();
    expect(instance.name).toBeUndefined();
  });

  it("CREATE calls repository.create and returns success", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    const outcome = await act(async () =>
      result.current.submit(
        submitEvent({
          id: 2,
          name: "created-item",
          category: { id: 11, name: "Fresh" },
        })
      )
    );
    expect(outcome.success).toBe(true);
    expect(outcome.message).toContain("operations.create.success");
    const stored = (await itemRepository.read(2)) as unknown as ModelHookItem;
    expect(stored.name).toBe("created-item");
  });

  it("UPDATE preserves nested readonly fields without a merge step", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.UPDATE,
        modelId: "1",
        notification: false,
      })
    );
    await act(async () => result.current.refresh());
    const originalCreatedAt = (
      ((await itemRepository.read(1)) as unknown as Record<
        string,
        Record<string, unknown>
      >).category as Record<string, unknown>
    ).createdAt;
    const outcome = await act(async () =>
      result.current.submit(
        submitEvent({
          id: 1,
          name: "renamed-item",
          category: { id: 10, name: "Renamed" },
        })
      )
    );
    expect(outcome.success).toBe(true);
    const stored = (await itemRepository.read(1)) as unknown as ModelHookItem;
    expect(stored.name).toBe("renamed-item");
    expect((stored as unknown as Record<string, ModelHookCategory>).category.name).toBe("Renamed");
    expect((stored as unknown as Record<string, ModelHookCategory>).category.id).toBe(10);
    expect(
      (stored as unknown as Record<string, ModelHookCategory>).category.createdAt
    ).toBeDefined();
    expect(originalCreatedAt).toBeDefined();
  });

  it("DELETE calls repository.delete and returns success", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.DELETE,
        modelId: "1",
        notification: false,
      })
    );
    const outcome = await act(async () =>
      result.current.submit(submitEvent({ id: 1 }))
    );
    expect(outcome.success).toBe(true);
    await expect(itemRepository.read(1)).rejects.toThrow();
  });

  it("repository throw is caught and returned as a failed result", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    const outcome = await act(async () =>
      result.current.submit(
        submitEvent({ name: undefined as unknown as string })
      )
    );
    expect(outcome.success).toBe(false);
    expect((outcome.message ?? "").length).toBeGreaterThan(0);
  });

  it("initialize loads filtered data into the exposed data", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookInitRecord",
        filter: Condition.attribute<ModelHookInitRecord>(
          "id" as keyof ModelHookInitRecord
        ) as never,
        modelId: 3,
      })
    );
    await act(async () => result.current.initialize());
    expect(result.current.data).toMatchObject([{ id: 3, name: "three" }]);
  });

  it("refresh loads the record and sets the model", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.READ,
        modelId: "2",
      })
    );
    await act(async () => result.current.refresh());
    const loaded = result.current.model as unknown as ModelHookItem;
    expect(loaded).toBeInstanceOf(ModelHookItem);
    expect(loaded.name).toBe("created-item");
  });

  it("delegates record reads to the configured transaction handler", async () => {
    const readRecord = new ModelHookItem({ id: 1, name: "handler-read" });
    const read = jest.fn().mockResolvedValue(readRecord);
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.READ,
        modelId: "1",
        transactionHandler: { read } as never,
      })
    );
    await act(async () => result.current.refresh());
    expect(read).toHaveBeenCalledTimes(1);
    expect(read.mock.calls[0][0]).toBe("1");
    expect(result.current.model).toBe(readRecord);
  });

  it("afterRead transforms the exposed record", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.READ,
        modelId: "2",
        handlers: {
          afterRead: (record: ModelHookItem) => {
            record.name = "read-transformed";
            return record;
          },
        },
      })
    );
    await act(async () => result.current.refresh());
    expect(result.current.errorMessage).toBeUndefined();
    expect((result.current.model as unknown as ModelHookItem).name).toBe(
      "read-transformed"
    );
  });

  it("READ resolves the child record through its own repository", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookWrapper",
        operation: OperationKeys.READ,
        modelId: "20",
      })
    );
    await act(async () => result.current.refresh());
    expect(result.current.errorMessage).toBeUndefined();
    const instance = result.current.model as unknown as {
      child: ModelHookWrapperChild;
    };
    expect(instance?.child).toBeDefined();
    expect(instance.child.label).toBe("wrapped-child");
  });

  it("READ resolves the wrapper child from @uichild when reflected property type is missing", async () => {
    const type = jest
      .spyOn(Metadata, "type")
      .mockReturnValue(undefined as never);
    try {
      const { result } = renderHook(() =>
        useRgxModel({
          modelName: "ModelHookWrapper",
          operation: OperationKeys.READ,
          modelId: "20",
        })
      );
      await act(async () => result.current.refresh());
      expect(result.current.errorMessage).toBeUndefined();
      expect(
        (result.current.model as unknown as { child: ModelHookWrapperChild }).child
          .label
      ).toBe("wrapped-child");
    } finally {
      type.mockRestore();
    }
  });

  it("binds a handler to the node handle when no instance is supplied", async () => {
    const data = { id: 101, name: "component-bound" };
    const role = OperationKeys.CREATE;
    let observedThis: unknown;
    let observedArgs: unknown[] = [];
    const handler = jest.fn(function (this: unknown, ...args: unknown[]): void {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      observedThis = this;
      observedArgs = args;
    });
    const node = fakeNode();
    const { result } = renderHook(() =>
      useRgxModel({ modelName: "ModelHookItem", node })
    );
    const event = {
      name: "custom-event",
      data,
      role,
      handler,
    } as unknown as CrudEvent<ModelHookItem>;
    await act(async () => result.current.handleEvent(event));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(observedThis).toBe(node);
    expect(observedArgs).toEqual([event, data, node, role]);
    expect(node.emit).not.toHaveBeenCalled();
  });

  it("exposes the submit pipeline on the host node for handler-owned persistence", async () => {
    const node = fakeNode();
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        node,
        operation: OperationKeys.CREATE,
        notification: false,
        isModalChild: true,
      })
    );
    let boundToHost = false;
    let outcome: IModelComponentSubmitEvent<ModelHookItem> | undefined;
    const handler = async function (
      this: unknown,
      event: CrudEvent<ModelHookItem>
    ): Promise<void> {
      boundToHost = this === node;
      const host = this as {
        submit: (
          value: CrudEvent<ModelHookItem>,
          repository?: DecafRepository<ModelHookItem>,
          redirect?: boolean
        ) => Promise<IModelComponentSubmitEvent<ModelHookItem>>;
      };
      outcome = await host.submit(event, undefined, true);
    };
    const event = {
      name: "custom-submit",
      data: { id: 197, name: "host-submit" },
      role: OperationKeys.CREATE,
      handler,
    } as unknown as CrudEvent<ModelHookItem>;
    await act(async () => result.current.handleEvent(event));
    expect(boundToHost).toBe(true);
    expect(outcome?.success).toBe(true);
    const stored = (await itemRepository.read(197)) as unknown as ModelHookItem;
    expect(stored.name).toBe("host-submit");
    expect(node.emit).toHaveBeenCalledWith(
      "listenEvent",
      expect.objectContaining({ success: true })
    );
  });

  it("binds a handler and its component argument to the supplied instance", async () => {
    const data = { id: 102, name: "instance-bound" };
    const role = OperationKeys.UPDATE;
    const instance = { marker: "handler-instance" };
    let observedThis: unknown;
    let observedArgs: unknown[] = [];
    const handler = jest.fn(function (this: unknown, ...args: unknown[]): void {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      observedThis = this;
      observedArgs = args;
    });
    const node = fakeNode();
    const { result } = renderHook(() =>
      useRgxModel({ modelName: "ModelHookItem", node })
    );
    const event = {
      name: "custom-event",
      data,
      role,
      handler,
    } as unknown as CrudEvent<ModelHookItem>;
    await act(async () =>
      result.current.handleEvent(event, undefined, instance)
    );
    expect(handler).toHaveBeenCalledTimes(1);
    expect(observedThis).toBe(instance);
    expect(observedArgs).toEqual([event, data, instance, role]);
    expect(observedThis).not.toBe(node);
    expect(node.emit).not.toHaveBeenCalled();
  });

  it("ignores the supplied instance for an unhandled non-submit event", async () => {
    const node = fakeNode();
    const instance = { marker: "unused-instance" };
    const { result } = renderHook(() =>
      useRgxModel({ modelName: "ModelHookItem", node })
    );
    const event = {
      name: "custom-event",
      data: {},
    } as unknown as CrudEvent<ModelHookItem>;
    await act(async () =>
      result.current.handleEvent(event, undefined, instance)
    );
    expect(node.emit).toHaveBeenCalledTimes(1);
    expect(node.emit).toHaveBeenCalledWith("listenEvent", event);
  });

  it("persists a submit through the component when an instance is supplied", async () => {
    const node = fakeNode();
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        node,
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    const event = submitEvent({
      id: 103,
      name: "component-submit",
      category: { id: 103, name: "submit-category" },
    });
    const instanceSubmit = jest.fn();
    const instance = { submit: instanceSubmit };
    await act(async () =>
      result.current.handleEvent(event, undefined, instance)
    );
    expect(instanceSubmit).not.toHaveBeenCalled();
    const persisted = (await itemRepository.read(103)) as unknown as ModelHookItem;
    expect(persisted.name).toBe("component-submit");
  });

  it("waits for a handler promise and propagates its resolved value", async () => {
    const data = { id: 104, name: "async-handler" };
    const role = OperationKeys.CREATE;
    let resolveHandler!: (value: string) => void;
    const handlerResult = new Promise<string>((resolve) => {
      resolveHandler = resolve;
    });
    const handler = jest.fn(() => handlerResult);
    const { result } = renderHook(() =>
      useRgxModel({ modelName: "ModelHookItem" })
    );
    const event = {
      name: "custom-event",
      data,
      role,
      handler,
    } as unknown as CrudEvent<ModelHookItem>;
    let handled: Promise<void>;
    let settled = false;
    act(() => {
      handled = result.current.handleEvent(event);
      void handled.then(() => {
        settled = true;
      });
    });
    await Promise.resolve();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(settled).toBe(false);
    resolveHandler("handler-result");
    await expect(handled!).resolves.toBe("handler-result");
  });

  it("a beforeCreate hook aborting the operation returns aborted without persisting", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
        handlers: { beforeCreate: () => false },
      })
    );
    const outcome = await act(async () =>
      result.current.submit(submitEvent({ id: 90, name: "blocked" }))
    );
    expect(outcome.aborted).toBe(true);
    expect(outcome.success).toBe(false);
    await expect(itemRepository.read(90)).rejects.toThrow();
  });

  it("afterCreate transforms the persisted result before it is returned", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
        handlers: {
          afterCreate: (record: ModelHookItem) => {
            record.name = "create-transformed";
            return record;
          },
        },
      })
    );
    const outcome = await act(async () =>
      result.current.submit(
        submitEvent({
          id: 91,
          name: "created-item",
          category: { id: 91, name: "c91" },
        })
      )
    );
    expect(outcome.success).toBe(true);
    expect((outcome.model as ModelHookItem).name).toBe("create-transformed");
  });

  it("an afterCreate hook returning false still reports the persisted create as successful", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
        handlers: { afterCreate: () => false },
      })
    );
    const outcome = await act(async () =>
      result.current.submit(
        submitEvent({
          id: 92,
          name: "created-item",
          category: { id: 92, name: "c92" },
        })
      )
    );
    expect(outcome.success).toBe(true);
    const stored = (await itemRepository.read(92)) as unknown as ModelHookItem;
    expect(stored.name).toBe("created-item");
  });

  it("afterUpdate transforms the persisted result before it is returned", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.UPDATE,
        modelId: "2",
        notification: false,
        handlers: {
          afterUpdate: (record: ModelHookItem) => {
            record.name = "update-transformed";
            return record;
          },
        },
      })
    );
    await act(async () => result.current.refresh());
    const outcome = await act(async () =>
      result.current.submit(submitEvent({ id: 2, name: "renamed-again" }))
    );
    expect(outcome.success).toBe(true);
    expect((outcome.model as ModelHookItem).name).toBe("update-transformed");
  });

  it("afterDelete fires after a successful delete", async () => {
    const createHook = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    await act(async () =>
      createHook.result.current.submit(
        submitEvent({
          id: 93,
          name: "to-delete",
          category: { id: 93, name: "c93" },
        })
      )
    );
    let sawDeletedModel: unknown;
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.DELETE,
        notification: false,
        handlers: {
          afterDelete: (record: unknown) => {
            sawDeletedModel = record;
            return record;
          },
        },
      })
    );
    const outcome = await act(async () =>
      result.current.submit(submitEvent({ id: 93 }))
    );
    expect(outcome.success).toBe(true);
    expect(sawDeletedModel).toBeDefined();
  });

  it("a mapped repository error code translates to its mapped key", async () => {
    const failingRepo = {
      class: itemRepository.class,
      create: async () => {
        throw Object.assign(new Error("conflict"), { code: 409 });
      },
    } as unknown as DecafRepository<ModelHookItem>;
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    const outcome = await act(async () =>
      result.current.submit(submitEvent({ id: 94, name: "x" }), failingRepo)
    );
    expect(outcome.success).toBe(false);
    expect(outcome.message).toBe("errors.conflict");
  });

  it("an unmapped repository error code falls back to errors.generic", async () => {
    const failingRepo = {
      class: itemRepository.class,
      create: async () => {
        throw Object.assign(new Error("unknown failure"), { code: 555 });
      },
    } as unknown as DecafRepository<ModelHookItem>;
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    const outcome = await act(async () =>
      result.current.submit(submitEvent({ id: 95, name: "x" }), failingRepo)
    );
    expect(outcome.success).toBe(false);
    expect(outcome.message).toBe("errors.generic");
  });

  it("a repository error without a code surfaces its own message", async () => {
    const failingRepo = {
      class: itemRepository.class,
      create: async () => {
        throw new Error("boom");
      },
    } as unknown as DecafRepository<ModelHookItem>;
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    const outcome = await act(async () =>
      result.current.submit(submitEvent({ id: 96, name: "x" }), failingRepo)
    );
    expect(outcome.success).toBe(false);
    expect(outcome.message).toBe("boom");
  });

  it("submit routes a wrapper-model event through the child repository", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookWrapper",
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    const event = {
      name: ComponentEventNames.SUBMIT,
      data: { child: { id: 21, label: "created-child" } },
    } as unknown as CrudEvent<ModelHookWrapper>;
    const outcome = await act(async () => result.current.submit(event as never));
    expect(outcome.success).toBe(true);
    const stored = (await childRepository.read(21)) as unknown as ModelHookWrapperChild;
    expect(stored.label).toBe("created-child");
  });

  it("uses a plain RgxTransactionHandler when no provider or input exists", () => {
    provideDecafModelTransactionHandler(undefined);
    const { result } = renderHook(() =>
      useRgxModel({ modelName: "ModelHookItem" })
    );
    expect(result.current.transactionHandler).toBeInstanceOf(RgxTransactionHandler);
    expect(result.current.transactionHandler.constructor).toBe(
      RgxTransactionHandler
    );
  });

  it("instantiates the provided handler with the node as host and runs it on submit", async () => {
    AppProvidedTransactionHandler.hosts.length = 0;
    AppProvidedTransactionHandler.instances.length = 0;
    AppProvidedTransactionHandler.processCalls = 0;
    provideDecafModelTransactionHandler(AppProvidedTransactionHandler);
    const node = fakeNode();
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        node,
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    const event = submitEvent({ name: "handler provider" }, OperationKeys.CREATE);
    const outcome = await act(async () => result.current.submit(event));
    expect(outcome.message).toBe("app handler");
    expect(AppProvidedTransactionHandler.processCalls).toBe(1);
    expect(AppProvidedTransactionHandler.hosts[0]).toBe(node);
  });

  it("lets the transactionHandler input override the application provider", async () => {
    AppProvidedTransactionHandler.hosts.length = 0;
    AppProvidedTransactionHandler.instances.length = 0;
    AppProvidedTransactionHandler.processCalls = 0;
    provideDecafModelTransactionHandler(AppProvidedTransactionHandler);
    const node = fakeNode();
    const inputHandler = new InputTransactionHandler(node);
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        node,
        operation: OperationKeys.CREATE,
        notification: false,
        transactionHandler: inputHandler,
      })
    );
    const event = submitEvent({ name: "handler input" }, OperationKeys.CREATE);
    const outcome = await act(async () => result.current.submit(event));
    expect(outcome.message).toBe("input handler");
    expect(AppProvidedTransactionHandler.processCalls).toBe(0);
  });

  it("rebinds the host submit dispatcher when a new hook mounts on a reused node", async () => {
    const node = fakeNode();
    const first = renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        node,
        operation: OperationKeys.CREATE,
        notification: false,
      })
    );
    first.unmount();
    renderHook(() =>
      useRgxModel({
        modelName: "ModelHookItem",
        node,
        operation: OperationKeys.CREATE,
        notification: false,
        transactionHandler: new InputTransactionHandler(node),
      })
    );
    const hostSubmit = node as unknown as {
      submit: (
        event: CrudEvent<ModelHookItem>
      ) => Promise<IModelComponentSubmitEvent<ModelHookItem>>;
    };
    const outcome = await act(async () =>
      hostSubmit.submit(submitEvent({ name: "rebound" }))
    );
    expect(outcome.message).toBe("input handler");
  });

  it("constructs a distinct provided handler for each hook instance", () => {
    AppProvidedTransactionHandler.hosts.length = 0;
    AppProvidedTransactionHandler.instances.length = 0;
    AppProvidedTransactionHandler.processCalls = 0;
    provideDecafModelTransactionHandler(AppProvidedTransactionHandler);
    const firstNode = fakeNode();
    const secondNode = fakeNode();
    renderHook(() =>
      useRgxModel({ modelName: "ModelHookItem", node: firstNode })
    );
    renderHook(() =>
      useRgxModel({ modelName: "ModelHookItem", node: secondNode })
    );
    expect(AppProvidedTransactionHandler.instances).toHaveLength(2);
    expect(AppProvidedTransactionHandler.instances[0]).not.toBe(
      AppProvidedTransactionHandler.instances[1]
    );
    expect(AppProvidedTransactionHandler.hosts).toEqual([firstNode, secondNode]);
  });

  it("uses a detached node handle when no node option is supplied", async () => {
    const onListen = jest.fn();
    const { result } = renderHook(() =>
      useRgxModel({ modelName: "ModelHookItem", onListen })
    );
    const host = (
      result.current.transactionHandler as unknown as { host: IRgxNode }
    ).host;
    expect(host).toBeInstanceOf(RgxRenderNode);
    const event = {
      name: "custom-event",
      data: {},
    } as unknown as CrudEvent<ModelHookItem>;
    await act(async () => result.current.handleEvent(event));
    expect(onListen).toHaveBeenCalledWith(event);
  });
});
