/**
 * @module tests/unit/handlers/transaction-handler.spec
 * @description RgxTransactionHandler pipeline, read, finish and persistence specs (S2).
 */
import { oneToOne, pk } from "@decaf-ts/core";
import { Metadata } from "@decaf-ts/decoration";
import {
  CrudOperations,
  OperationKeys,
  type PrimaryKeyType,
} from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { MiniLogger } from "@decaf-ts/logging";
import { uichild, type UIFunctionLike } from "@decaf-ts/ui-decorators";
import { ComponentEventNames, ErrorCodesTranslationKeys } from "../../../src/lib/engine/constants";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { RgxRenderNode, RgxRenderSession } from "../../../src/lib/engine/render-tree";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { IRgxNode, IRgxNodeEvent } from "../../../src/lib/engine/interfaces";
import type { DecafRepository, KeyValue } from "../../../src/lib/engine/types";
import type {
  CrudEvent,
  IDcfResolvedTransactionContext,
  IDcfTransactionContext,
  IDcfTransactionFinishContext,
  IModelComponentSubmitEvent,
} from "../../../src/lib/handlers/types";
import {
  RgxTransactionHandler,
  type IRgxTransactionHandlerOptions,
} from "../../../src/lib/handlers/RgxTransactionHandler";

@model()
class TransactionHandlerRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<TransactionHandlerRecord> = {}) {
    super(args);
  }
}

@model()
class AlternateTransactionRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<AlternateTransactionRecord> = {}) {
    super(args);
  }
}

@model()
class RelatedTransactionRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  parentId!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<RelatedTransactionRecord> = {}) {
    super(args);
  }
}

@model()
class WrappedTransactionRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  label!: string;

  constructor(args: ModelArg<WrappedTransactionRecord> = {}) {
    super(args);
  }
}

@model()
class TransactionWrapperRecord extends Model {
  @oneToOne(WrappedTransactionRecord)
  @uichild(WrappedTransactionRecord.name, "ngx-decaf-fieldset", {})
  child!: WrappedTransactionRecord;

  constructor(args: ModelArg<TransactionWrapperRecord> = {}) {
    super(args);
  }
}

class InspectableTransactionHandler extends RgxTransactionHandler<TransactionHandlerRecord> {
  build(
    data: Record<string, unknown> | Record<string, unknown>[],
    repository: DecafRepository<TransactionHandlerRecord>,
    operation: CrudOperations,
    ctx: IDcfTransactionContext<TransactionHandlerRecord>
  ): unknown {
    return this.buildTransactionModel(data, repository, operation, ctx);
  }

  begin(
    data: Record<string, unknown>,
    repository: DecafRepository<TransactionHandlerRecord>,
    operation: CrudOperations,
    ctx: IDcfTransactionContext<TransactionHandlerRecord>
  ): Promise<unknown> {
    return this.transactionBegin(data, repository, operation, ctx);
  }

  end(
    model: TransactionHandlerRecord,
    repository: DecafRepository<TransactionHandlerRecord>,
    operation: CrudOperations,
    ctx: IDcfTransactionContext<TransactionHandlerRecord>
  ): Promise<unknown> {
    return this.transactionEnd(model, repository, operation, ctx);
  }
}

class CustomFinishHandler extends RgxTransactionHandler<TransactionHandlerRecord> {
  override async finish(
    outcome: IDcfTransactionFinishContext<TransactionHandlerRecord>
  ): Promise<IModelComponentSubmitEvent<TransactionHandlerRecord>> {
    return {
      ...outcome.event,
      success: true,
      aborted: false,
      message: "custom finish",
      model: null,
    };
  }
}

class CustomContextHandler extends RgxTransactionHandler<TransactionHandlerRecord> {
  constructor(
    host: IRgxNode,
    private readonly alternateRepository: DecafRepository<AlternateTransactionRecord>,
    options: IRgxTransactionHandlerOptions = {}
  ) {
    super(host, options);
  }

  override async getTransactionContext(): Promise<
    IDcfResolvedTransactionContext<TransactionHandlerRecord>
  > {
    return {
      repository: this.alternateRepository as unknown as DecafRepository<TransactionHandlerRecord>,
      data: { name: "context override record" },
    };
  }
}

interface HostInit {
  pk?: string;
  pkType?: string;
  modelId?: PrimaryKeyType;
  modelName?: string;
  operation?: CrudOperations | "";
  handlers?: Record<string, UIFunctionLike>;
  isModalChild?: boolean;
  notification?: boolean;
}

function createHost(init: HostInit = {}): {
  node: IRgxNode;
  emitted: IRgxNodeEvent[];
} {
  const emitted: IRgxNodeEvent[] = [];
  const session = new RgxRenderSession((event) => emitted.push(event));
  const node = new RgxRenderNode({
    id: "transaction-host",
    tag: "rgx-transaction-host",
    kind: "field",
    session,
    props: {
      pk: "id",
      pkType: "Number",
      modelId: "",
      modelName: "TransactionHandlerRecord",
      operation: OperationKeys.CREATE,
      handlers: {},
      notification: true,
      isModalChild: false,
      ...init,
    },
  });
  return { node, emitted };
}

function createServices(overrides: Partial<{
  router: { backToLastPage: jest.Mock };
  translate: { translate: jest.Mock; instant: jest.Mock };
  toast: { success: jest.Mock; error: jest.Mock };
}> = {}) {
  return {
    router: overrides.router ?? { backToLastPage: jest.fn() },
    translate:
      overrides.translate ??
      {
        translate: jest.fn(async (key: string) => `translated:${key}`),
        instant: jest.fn((key: string) => `translated:${key}`),
      },
    toast:
      overrides.toast ??
      {
        success: jest.fn(async () => "ok"),
        error: jest.fn(async () => "ok"),
      },
  };
}

function createHandler(
  node: IRgxNode,
  services = createServices()
): RgxTransactionHandler<TransactionHandlerRecord> {
  return new RgxTransactionHandler<TransactionHandlerRecord>(
    node,
    services as unknown as IRgxTransactionHandlerOptions
  );
}

describe("RgxTransactionHandler", () => {
  let handler: RgxTransactionHandler<TransactionHandlerRecord>;
  let repository: DecafRepository<TransactionHandlerRecord>;
  let services: ReturnType<typeof createServices>;
  let host: { node: IRgxNode; emitted: IRgxNodeEvent[] };

  function event(
    data: Record<string, unknown>,
    role: CrudOperations = OperationKeys.CREATE as CrudOperations
  ): CrudEvent<TransactionHandlerRecord> {
    return {
      name: ComponentEventNames.SUBMIT,
      component: "transaction-handler.spec",
      data,
      role,
    } as unknown as CrudEvent<TransactionHandlerRecord>;
  }

  function context(
    overrides: Partial<IDcfTransactionContext<TransactionHandlerRecord>> = {}
  ): IDcfTransactionContext<TransactionHandlerRecord> {
    return {
      instance: host.node,
      repository,
      current: undefined,
      modelId: "",
      operation: OperationKeys.CREATE,
      pk: "id",
      pkType: "Number",
      handlers: {},
      modelName: "TransactionHandlerRecord",
      ...overrides,
    };
  }

  beforeAll(() => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "transaction-handler-spec",
    });
  });

  beforeEach(() => {
    host = createHost();
    services = createServices();
    handler = createHandler(host.node, services);
    repository = getModelAndRepository("TransactionHandlerRecord")!
      .repository as DecafRepository<TransactionHandlerRecord>;
  });

  it("maps every HTTP error code to its translation key", () => {
    expect(Object.keys(ErrorCodesTranslationKeys)).toHaveLength(16);
    expect(ErrorCodesTranslationKeys["400"]).toBe("errors.bad_request");
    expect(ErrorCodesTranslationKeys["401"]).toBe("errors.unauthorized");
    expect(ErrorCodesTranslationKeys["403"]).toBe("errors.forbidden");
    expect(ErrorCodesTranslationKeys["404"]).toBe("errors.not_found");
    expect(ErrorCodesTranslationKeys["405"]).toBe("errors.method_not_allowed");
    expect(ErrorCodesTranslationKeys["408"]).toBe("errors.request_timeout");
    expect(ErrorCodesTranslationKeys["409"]).toBe("errors.conflict");
    expect(ErrorCodesTranslationKeys["410"]).toBe("errors.gone");
    expect(ErrorCodesTranslationKeys["413"]).toBe("errors.payload_too_large");
    expect(ErrorCodesTranslationKeys["429"]).toBe("errors.too_many_requests");
    expect(ErrorCodesTranslationKeys["500"]).toBe("errors.internal_server_error");
    expect(ErrorCodesTranslationKeys["501"]).toBe("errors.not_implemented");
    expect(ErrorCodesTranslationKeys["502"]).toBe("errors.bad_gateway");
    expect(ErrorCodesTranslationKeys["503"]).toBe("errors.service_unavailable");
    expect(ErrorCodesTranslationKeys["504"]).toBe("errors.gateway_timeout");
    expect(ErrorCodesTranslationKeys["505"]).toBe("errors.http_version_not_supported");
  });

  it("persists create, update and delete and returns success outcomes", async () => {
    const created = await handler.process(event({ name: "created" }), false, context());
    expect(created.success).toBe(true);
    expect(created.aborted).toBe(false);
    expect(created.model).toMatchObject({ name: "created" });
    const id = (created.model as TransactionHandlerRecord).id;

    const updated = await handler.process(
      event({ id, name: "updated" }, OperationKeys.UPDATE),
      false,
      context({ operation: OperationKeys.UPDATE, current: created.model })
    );
    expect(updated.success).toBe(true);
    expect((await repository.read(id))?.name).toBe("updated");

    const deleted = await handler.process(
      event({ id }, OperationKeys.DELETE),
      false,
      context({ operation: OperationKeys.DELETE })
    );
    expect(deleted.success).toBe(true);
    await expect(repository.read(id)).rejects.toThrow();
  });

  it("lets event handlers override context hook keys while retaining other context hooks", async () => {
    const contextBefore = jest.fn((model: TransactionHandlerRecord) => model);
    const eventBefore = jest.fn((model: TransactionHandlerRecord) => {
      model.name = "event hook";
      return model;
    });
    const contextAfter = jest.fn((model: TransactionHandlerRecord) => model);

    const result = await handler.process(
      {
        ...event({ name: "original" }),
        handlers: { beforeCreate: eventBefore },
      } as CrudEvent<TransactionHandlerRecord>,
      false,
      context({
        handlers: { beforeCreate: contextBefore, afterCreate: contextAfter },
      })
    );

    expect(result.success).toBe(true);
    expect(contextBefore).not.toHaveBeenCalled();
    expect(eventBefore).toHaveBeenCalled();
    expect(contextAfter).toHaveBeenCalled();
    expect((result.model as TransactionHandlerRecord).name).toBe("event hook");
  });

  it("runs the handler-owned before hook, supports model transforms, and logs and vetoes hook errors", async () => {
    const inspectable = new InspectableTransactionHandler(
      host.node,
      services as unknown as IRgxTransactionHandlerOptions
    );
    const model = await inspectable.begin(
      { name: "before transform" },
      repository,
      OperationKeys.CREATE,
      context({
        handlers: {
          beforeCreate: (value: TransactionHandlerRecord) => ({
            ...value,
            name: "changed",
          }),
        },
      })
    );
    expect(model).toMatchObject({ name: "changed" });

    const loggedError = jest.spyOn(MiniLogger.prototype, "error");
    const aborted = await handler.process(
      {
        ...event({ name: "hook failure" }),
        handlers: {
          beforeCreate: () => {
            throw new Error("before hook failed");
          },
        },
      } as CrudEvent<TransactionHandlerRecord>,
      false,
      context()
    );
    expect(aborted).toMatchObject({ success: false, aborted: true, model: null });
    expect(loggedError).toHaveBeenCalledWith("before hook failed");
    loggedError.mockRestore();
    expect(await repository.select().execute()).not.toContainEqual(
      expect.objectContaining({ name: "hook failure" })
    );
  });

  it("builds create, update, delete and array transaction models from captured state", () => {
    const inspectable = new InspectableTransactionHandler(
      host.node,
      services as unknown as IRgxTransactionHandlerOptions
    );
    const setInput = jest.spyOn(host.node, "setInput");
    const create = inspectable.build(
      { name: "create model" },
      repository,
      OperationKeys.CREATE,
      context()
    );
    expect(create).toMatchObject({ name: "create model", id: undefined });
    expect(setInput).toHaveBeenCalledTimes(1);
    expect(setInput).toHaveBeenCalledWith("modelId", undefined);

    const update = inspectable.build(
      { name: "update model" },
      repository,
      OperationKeys.UPDATE,
      context({ modelId: "42" })
    );
    expect(update).toMatchObject({ id: 42, name: "update model" });
    expect(
      inspectable.build(
        { id: "42" },
        repository,
        OperationKeys.DELETE,
        context()
      ) as number
    ).toBe(42);

    const array = inspectable.build(
      [
        { id: 42, name: "one" },
        { id: 43, name: "two" },
      ],
      repository,
      OperationKeys.UPDATE,
      context({ modelId: 42 })
    );
    expect(array).toMatchObject([
      { id: 42, name: "one" },
      { id: 43, name: "two" },
    ]);
  });

  it("fills relation-like keys from the captured model identifier", () => {
    const inspectable = new InspectableTransactionHandler(
      host.node,
      services as unknown as IRgxTransactionHandlerOptions
    );
    const relatedRepository = getModelAndRepository(
      new RelatedTransactionRecord({ id: 1, parentId: 1, name: "fixture" })
    )!.repository as unknown as DecafRepository<TransactionHandlerRecord>;
    const related = inspectable.build(
      { name: "related" },
      relatedRepository,
      OperationKeys.CREATE,
      context({ modelId: 51, pk: "parentId" })
    );
    expect(related).toMatchObject({
      id: undefined,
      parentId: 51,
      name: "related",
    });
  });

  it("runs after hooks as handler-owned transformations", async () => {
    const inspectable = new InspectableTransactionHandler(
      host.node,
      services as unknown as IRgxTransactionHandlerOptions
    );
    const model = new TransactionHandlerRecord({ id: 9, name: "before after hook" });
    const transformed = await inspectable.end(
      model,
      repository,
      OperationKeys.CREATE,
      context({
        handlers: {
          afterCreate: (value: TransactionHandlerRecord) => ({
            ...value,
            name: "after hook",
          }),
        },
      })
    );
    expect(transformed).toMatchObject({ id: 9, name: "after hook" });
  });

  it("an afterCreate hook returning false still reports the persisted create as successful", async () => {
    const result = await handler.process(
      event({ name: "after veto persisted" }),
      false,
      context({ handlers: { afterCreate: () => false } })
    );
    expect(result.success).toBe(true);
    expect(result.aborted).toBe(false);
    expect((result.model as TransactionHandlerRecord).name).toBe(
      "after veto persisted"
    );
  });

  it("reads direct records, returns undefined for missing records, and applies READ hooks", async () => {
    await repository.create(
      new TransactionHandlerRecord({ id: 72, name: "read source" })
    );
    const transformed = await handler.read(
      72,
      context({
        handlers: {
          afterRead: (record: TransactionHandlerRecord) => ({
            ...record,
            name: "read result",
          }),
        },
      })
    );
    expect(transformed).toMatchObject({ id: 72, name: "read result" });
    expect(await handler.read(99999, context())).toBeUndefined();

    const vetoed = await handler.read(
      72,
      context({ handlers: { afterRead: () => false } })
    );
    expect(vetoed).toMatchObject({ id: 72, name: "read source" });
    const missingHookResult = await handler.read(
      72,
      context({ handlers: { afterRead: () => undefined } })
    );
    expect(missingHookResult).toMatchObject({ id: 72, name: "read source" });
  });

  it("restores only the direct read pk when it is initially empty", async () => {
    const narrow = createHost({ pk: "", pkType: "" });
    const localHandler = createHandler(narrow.node, services);
    const captured = {
      ...context({ pk: "", pkType: "" }),
      instance: narrow.node,
    };

    expect(await localHandler.read(72, captured)).toMatchObject({ id: 72 });
    expect(narrow.node.props["pk"]).toBe("id");
    expect(narrow.node.props["pkType"]).toBe("");

    narrow.node.setInput("pk", "customId");
    narrow.node.setInput("pkType", "Number");
    expect(
      await localHandler.read(
        72,
        context({
          instance: narrow.node,
          pk: "customId",
          pkType: "Number",
        })
      )
    ).toMatchObject({ id: 72 });
    expect(narrow.node.props["pk"]).toBe("customId");
    expect(narrow.node.props["pkType"]).toBe("Number");
  });

  it("returns undefined when a direct repository read fails", async () => {
    const failing = {
      ...repository,
      class: repository.class,
      read: async () => {
        throw new Error("read failed");
      },
    } as unknown as DecafRepository<TransactionHandlerRecord>;

    expect(
      await handler.read(73, context({ repository: failing }))
    ).toBeUndefined();
  });

  it("reads wrapper children through the @uichild fallback when design:type is missing", async () => {
    const childRepository = getModelAndRepository(
      "WrappedTransactionRecord"
    )!.repository as DecafRepository<WrappedTransactionRecord>;
    await childRepository.create(
      new WrappedTransactionRecord({ id: 74, label: "wrapped read" })
    );
    const wrapperHost = createHost({
      pk: "",
      pkType: "",
      modelName: "TransactionWrapperRecord",
    });
    const localHandler = createHandler(wrapperHost.node, services);
    const contextWithWrapper = context({
      instance: wrapperHost.node,
      repository: undefined,
      modelName: "TransactionWrapperRecord",
      pk: "",
      pkType: "",
    });
    const type = jest
      .spyOn(Metadata, "type")
      .mockReturnValue(undefined as never);
    try {
      const result = await localHandler.read(74, contextWithWrapper);
      expect(result).toBeInstanceOf(TransactionWrapperRecord);
      expect(
        (result as unknown as TransactionWrapperRecord).child.label
      ).toBe("wrapped read");

      expect(wrapperHost.node.props["pk"]).toBe("id");
      expect(wrapperHost.node.props["pkType"]).toBe("Number");

      const afterReadMissing = await localHandler.read(74, {
        ...contextWithWrapper,
        handlers: { afterRead: () => undefined },
      });
      expect(
        (afterReadMissing as unknown as TransactionWrapperRecord).child.label
      ).toBe("wrapped read");

      wrapperHost.node.setInput("pk", "existingPk");
      wrapperHost.node.setInput("pkType", "String");
      const retained = await localHandler.read(74, contextWithWrapper);
      expect(
        (retained as unknown as TransactionWrapperRecord).child.label
      ).toBe("wrapped read");
      expect(wrapperHost.node.props["pk"]).toBe("existingPk");
      expect(wrapperHost.node.props["pkType"]).toBe("String");
    } finally {
      type.mockRestore();
    }
  });

  it("uses a supplied repository override before the context repository", async () => {
    const alternate = getModelAndRepository(
      "AlternateTransactionRecord"
    )!.repository as DecafRepository<AlternateTransactionRecord>;
    const result = await handler.process(
      event({ name: "explicit override" }),
      false,
      context({
        repository: alternate as unknown as DecafRepository<TransactionHandlerRecord>,
      })
    );

    expect(result.success).toBe(true);
    expect((await alternate.select().execute()).map((record) => record.name)).toContain(
      "explicit override"
    );
  });

  it("throws when no repository resolves for the model", async () => {
    const missingHost = createHost({ modelName: "MissingTransactionRecord" });
    const localHandler = createHandler(missingHost.node, services);
    const missingContext = {
      ...context(),
      instance: missingHost.node,
      repository: undefined,
      modelName: "MissingTransactionRecord",
    };
    expect(() =>
      localHandler.getTransactionContext(
        event({ name: "missing repo" }),
        missingContext
      )
    ).toThrow("No repository resolved for model MissingTransactionRecord");
  });

  it("maps known and unknown error codes and keeps un-coded error messages", async () => {
    const makeFailingRepository = (
      failure: unknown
    ): DecafRepository<TransactionHandlerRecord> =>
      ({
        class: repository.class,
        create: async () => {
          throw failure;
        },
      }) as unknown as DecafRepository<TransactionHandlerRecord>;

    const known = await handler.process(
      event({ name: "known error" }),
      false,
      context({ repository: makeFailingRepository({ code: 409 }) })
    );
    expect(known).toMatchObject({
      success: false,
      aborted: false,
      message: "errors.conflict",
      model: null,
    });
    const unknown = await handler.process(
      event({ name: "unknown code" }),
      false,
      context({ repository: makeFailingRepository({ code: 987 }) })
    );
    expect(unknown.message).toBe("errors.generic");
    const plain = await handler.process(
      event({ name: "plain error" }),
      false,
      context({
        repository: makeFailingRepository(new Error("plain failure")),
      })
    );
    expect(plain.message).toBe("plain failure");
    expect(services.toast.error).toHaveBeenCalledTimes(3);
  });

  it("updates modelId, redirects only when requested and not for modal children", async () => {
    const noRedirect = await handler.process(
      event({ name: "no redirect" }),
      false,
      context()
    );
    expect(noRedirect.success).toBe(true);
    expect(host.node.props["modelId"]).toBe(
      (noRedirect.model as TransactionHandlerRecord).id
    );
    expect(services.router.backToLastPage).not.toHaveBeenCalled();

    const redirected = await handler.process(
      event({ name: "redirected" }),
      true,
      context()
    );
    expect(redirected.success).toBe(true);
    expect(host.node.props["modelId"]).toBe(
      (redirected.model as TransactionHandlerRecord).id
    );
    expect(services.router.backToLastPage).toHaveBeenCalledTimes(1);

    host.node.setInput("isModalChild", true);
    await handler.process(event({ name: "modal submit" }), true, context());
    expect(services.router.backToLastPage).toHaveBeenCalledTimes(1);
  });

  it("shows the success feedback before redirecting back", async () => {
    const order: string[] = [];
    const orderedServices = createServices({
      router: {
        backToLastPage: jest.fn(() => {
          order.push("redirect");
        }),
      },
      toast: {
        success: jest.fn(async () => {
          order.push("toast");
          return "ok";
        }),
        error: jest.fn(async () => "ok"),
      },
    });
    const orderedHandler = createHandler(host.node, orderedServices);
    const result = await orderedHandler.process(
      event({ name: "ordered redirect" }),
      true,
      context()
    );
    expect(result.success).toBe(true);
    expect(order).toEqual(["toast", "redirect"]);
  });

  it("shows success and error feedback only when notifications are enabled", async () => {
    await handler.process(event({ name: "toast success" }), false, context());
    expect(services.toast.success).toHaveBeenCalledTimes(1);

    const failing = {
      class: repository.class,
      create: async () => {
        throw new Error("toast error");
      },
    } as unknown as DecafRepository<TransactionHandlerRecord>;
    await handler.process(
      event({ name: "toast error" }),
      false,
      context({ repository: failing })
    );
    expect(services.toast.error).toHaveBeenCalledTimes(1);

    host.node.setInput("notification", false);
    await handler.process(event({ name: "quiet success" }), false, context());
    expect(services.toast.success).toHaveBeenCalledTimes(1);
  });

  it("returns an aborted outcome when a before hook vetoes and does not redirect", async () => {
    const result = await handler.process(
      event({ name: "vetoed" }),
      true,
      context({ handlers: { beforeCreate: () => false } })
    );

    expect(result).toMatchObject({
      success: false,
      aborted: true,
      model: null,
    });
    expect(result.message).toBe("Operation aborted by before hook");
    expect(services.router.backToLastPage).not.toHaveBeenCalled();
    expect(await repository.select().execute()).not.toContainEqual(
      expect.objectContaining({ name: "vetoed" })
    );
  });

  it("emits one successful modal-child outcome with the persisted record without re-entering its own handler", async () => {
    const outcome = await handler.process(
      {
        ...event({ name: "modal saved" }),
        isModalChild: true,
      } as CrudEvent<TransactionHandlerRecord>,
      false,
      context()
    );

    expect(host.emitted).toHaveLength(1);
    const payload = host.emitted[0].event as KeyValue;
    expect(payload).toMatchObject({ success: true, data: outcome.model });
    expect((payload.data as TransactionHandlerRecord).name).toBe("modal saved");
  });

  it("emits one modal cancel outcome with undefined data when a before hook vetoes", async () => {
    const outcome = await handler.process(
      event({ name: "vetoed modal" }),
      false,
      context({
        isModalChild: true,
        handlers: { beforeCreate: () => false },
      })
    );

    expect(host.emitted).toHaveLength(1);
    const payload = host.emitted[0].event as KeyValue;
    expect(payload).toMatchObject({
      data: undefined,
      success: false,
      aborted: true,
      message: outcome.message,
    });
  });

  it("creates updates and deletes with single and array payloads", async () => {
    const single = await handler.create(
      repository,
      new TransactionHandlerRecord({ id: 201, name: "single created" })
    );
    expect(single).toMatchObject({ id: 201, name: "single created" });

    const array = await handler.create(repository, [
      new TransactionHandlerRecord({ id: 202, name: "array one" }),
      new TransactionHandlerRecord({ id: 203, name: "array two" }),
    ]);
    expect(Array.isArray(array)).toBe(true);
    expect(array).toHaveLength(2);

    const updated = await handler.update(
      repository,
      new TransactionHandlerRecord({ id: 201, name: "single updated" }),
      "id"
    );
    expect(updated).toMatchObject({ id: 201, name: "single updated" });

    await handler.delete(201 as unknown as TransactionHandlerRecord, repository);
    await expect(repository.read(201)).rejects.toThrow();

    await handler.delete(
      [202, 203] as unknown as TransactionHandlerRecord[],
      repository
    );
    await expect(repository.read(202)).rejects.toThrow();
    await expect(repository.read(203)).rejects.toThrow();
  });

  it("updates create a missing record and update an existing one", async () => {
    const created = await handler.update(
      repository,
      new TransactionHandlerRecord({ id: 301, name: "upsert created" }),
      "id"
    );
    expect(created).toMatchObject({ id: 301, name: "upsert created" });
    expect((await repository.read(301))?.name).toBe("upsert created");

    await repository.create(
      new TransactionHandlerRecord({ id: 302, name: "existing" })
    );
    const updated = await handler.update(
      repository,
      new TransactionHandlerRecord({ id: 302, name: "updated existing" }),
      "id"
    );
    expect(updated).toMatchObject({ id: 302, name: "updated existing" });
    expect((await repository.read(302))?.name).toBe("updated existing");
  });

  it("returns a custom finish outcome supplied by a transaction-handler subclass", async () => {
    const custom = new CustomFinishHandler(host.node, services as unknown as IRgxTransactionHandlerOptions);
    const result = await custom.process(
      event({ name: "custom finish" }),
      false,
      context()
    );
    expect(result).toMatchObject({
      success: true,
      aborted: false,
      message: "custom finish",
      model: null,
    });
  });

  it("awaits an asynchronous custom context repository and payload from a transaction-handler subclass", async () => {
    const alternate = getModelAndRepository(
      "AlternateTransactionRecord"
    )!.repository as DecafRepository<AlternateTransactionRecord>;
    const custom = new CustomContextHandler(
      host.node,
      alternate,
      services as unknown as IRgxTransactionHandlerOptions
    );

    const result = await custom.process(
      event({ name: "ignored event payload" }),
      false,
      context()
    );

    expect(result.success).toBe(true);
    expect((await alternate.select().execute()).map((record) => record.name)).toContain(
      "context override record"
    );
    expect(await repository.select().execute()).not.toContainEqual(
      expect.objectContaining({ name: "context override record" })
    );
  });

  it("returns the existing failure outcome when no repository resolves", async () => {
    const missingHost = createHost({ modelName: "MissingTransactionRecord" });
    const localHandler = createHandler(missingHost.node, services);
    const result = await localHandler.process(
      event({ name: "missing repo" }),
      false,
      {
        instance: missingHost.node,
        current: undefined,
        modelId: "",
        operation: OperationKeys.CREATE as CrudOperations,
        pk: "id",
        pkType: "Number",
        handlers: {},
        modelName: "MissingTransactionRecord",
      }
    );

    expect(result).toMatchObject({
      success: false,
      aborted: false,
      model: null,
      message: "No repository resolved for model MissingTransactionRecord",
    });
  });

  it("injects the router translate and toast services into the handler", async () => {
    const result = await handler.process(
      event({ name: "services injected" }),
      true,
      context()
    );
    const id = (result.model as TransactionHandlerRecord).id;
    expect(services.router.backToLastPage).toHaveBeenCalledTimes(1);
    expect(services.translate.translate).toHaveBeenCalledWith(
      "operations.create.success",
      { "0": repository.class.name, "1": id }
    );
    expect(services.toast.success).toHaveBeenCalledWith(
      "translated:operations.create.success"
    );
  });

  it("lets a submit handler own persistence with the node handle as this and argument three", async () => {
    const beforeCreate = jest.fn((model: TransactionHandlerRecord) => model);
    const afterCreate = jest.fn((model: TransactionHandlerRecord) => model);
    let handlerCalls = 0;
    let boundToNode = false;
    let thirdArgument: unknown;
    const submitEvent = event({ name: "handler-owned" });
    const ctx = context({ handlers: { beforeCreate, afterCreate } });
    const submitOwner = host.node as IRgxNode & {
      submit: (
        submitted: CrudEvent<TransactionHandlerRecord>
      ) => Promise<IModelComponentSubmitEvent<TransactionHandlerRecord>>;
    };
    submitOwner.submit = (submitted) => handler.process(submitted, false, ctx);
    const submitHandler = async function (
      this: IRgxNode,
      submitted: CrudEvent<TransactionHandlerRecord>,
      _data: unknown,
      instance: unknown
    ) {
      handlerCalls += 1;
      boundToNode = this === host.node;
      thirdArgument = instance;
      return submitOwner.submit(submitted);
    };

    await submitHandler.call(host.node, submitEvent, {}, host.node as unknown);

    expect(handlerCalls).toBe(1);
    expect(boundToNode).toBe(true);
    expect(thirdArgument).toBe(host.node);
    expect(beforeCreate).toHaveBeenCalledTimes(1);
    expect(afterCreate).toHaveBeenCalledTimes(1);
    expect((await repository.select().execute()).map((record) => record.name)).toContain(
      "handler-owned"
    );
  });
});
