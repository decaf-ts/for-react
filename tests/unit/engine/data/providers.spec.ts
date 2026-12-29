/**
 * @module tests/unit/engine/data/providers.spec
 * @description Provider registry, repository resolution and decorator injection specs (S1).
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { Adapter, ModelService, Repository, Service } from "@decaf-ts/core";
import { InternalError } from "@decaf-ts/db-decorators";
import { model, Model, required, type ModelArg } from "@decaf-ts/decorator-validation";
import { pk, service } from "@decaf-ts/core";
import { DB_ADAPTER_PROVIDER } from "../../../../src/lib/for-react-common";
import { RgxTransactionHandler } from "../../../../src/lib/handlers/RgxTransactionHandler";
import type { IRgxNode } from "../../../../src/lib/engine/interfaces";
import { SessionRamAdapter } from "../../../../src/lib/engine/SessionRamAdapter";
import {
  getDbAdapter,
  getDbAdapterFlavour,
  getTransactionHandlerClass,
  provideDecafDbAdapter,
  provideDecafModelTransactionHandler,
  RgxDbAdapterProvider,
  useDbAdapterFlavour,
} from "../../../../src/lib/engine/providers";
import {
  getModelAndRepository,
  parsePkValue,
  type RepositoryAware,
} from "../../../../src/lib/engine/helpers";
import {
  injectRepository,
  injectService,
  isModelLoader,
} from "../../../../src/lib/engine/decorators";

@model()
class ProviderFixtureRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<ProviderFixtureRecord> = {}) {
    super(args);
  }
}

class FixtureAdapter {
  readonly flavour = "fixture";
  constructor(readonly options: Record<string, unknown>) {}
}

class AlreadyRegisteredAdapter {
  readonly flavour = "duplicate";
  constructor() {
    throw new Error("already registered");
  }
}

@service()
class ProviderFixtureService extends Service {
  constructor() {
    super();
  }
}

@service("provider-fixture-alias")
class AliasedProviderService extends Service {
  constructor() {
    super();
  }
}

class AppTransactionHandler extends RgxTransactionHandler<Model> {
  constructor(host: IRgxNode) {
    super(host);
  }
}

function clearRegistry() {
  const view = render(React.createElement(RgxDbAdapterProvider));
  view.unmount();
}

function unregisterCurrentAdapter() {
  try {
    const current = Adapter.current;
    if (current) Adapter.unregister(current.alias);
  } catch {
    // ignore cleanup failures
  }
}

describe("providers", () => {
  beforeEach(() => {
    clearRegistry();
    delete (window as unknown as Record<string, unknown>)[DB_ADAPTER_PROVIDER];
  });

  afterEach(() => {
    clearRegistry();
    delete (window as unknown as Record<string, unknown>)[DB_ADAPTER_PROVIDER];
    unregisterCurrentAdapter();
  });

  it("registers the adapter and flavour and reuses the current adapter on duplicate registration", () => {
    const adapter = provideDecafDbAdapter(FixtureAdapter, { enabled: true });
    expect(adapter).toBeInstanceOf(FixtureAdapter);
    expect(adapter.options).toEqual({ enabled: true });
    expect(getDbAdapter()).toBe(adapter);
    expect(getDbAdapterFlavour()).toBe("fixture");
    expect((window as unknown as Record<string, unknown>)[DB_ADAPTER_PROVIDER]).toBe(
      "fixture"
    );

    const current = new SessionRamAdapter(
      { user: "", dbName: "provider-duplicate" },
      "provider-duplicate"
    );
    const reused = provideDecafDbAdapter(AlreadyRegisteredAdapter);
    expect(reused).toBe(current);
    expect(getDbAdapter()).toBe(current);
    expect(getDbAdapterFlavour()).toBe(current.flavour);
  });

  it("publishes the provider adapter and flavour to the registry and hook", () => {
    const adapter = new SessionRamAdapter(
      { user: "", dbName: "provider-publish" },
      "provider-publish"
    );
    function Probe() {
      const flavour = useDbAdapterFlavour();
      return React.createElement(
        "span",
        { "data-testid": "flavour" },
        flavour ?? "none"
      );
    }
    const view = render(
      React.createElement(
        RgxDbAdapterProvider,
        { adapter: adapter as never, flavour: "published" },
        React.createElement(Probe)
      )
    );
    expect(getDbAdapter()).toBe(adapter);
    expect(getDbAdapterFlavour()).toBe("published");
    expect(screen.getByTestId("flavour")).toHaveTextContent("published");
    view.unmount();
    expect(getDbAdapter()).toBeUndefined();
    expect(getDbAdapterFlavour()).toBe("");
  });

  it("falls back to the window flavour when no adapter is registered", () => {
    (window as unknown as Record<string, unknown>)[DB_ADAPTER_PROVIDER] =
      "window-flavour";
    expect(getDbAdapter()).toBeUndefined();
    expect(getDbAdapterFlavour()).toBe("window-flavour");
  });

  it("registers and clears the application transaction handler class", () => {
    provideDecafModelTransactionHandler(AppTransactionHandler);
    expect(getTransactionHandlerClass()).toBe(AppTransactionHandler);
    provideDecafModelTransactionHandler();
    expect(getTransactionHandlerClass()).toBeUndefined();
  });

  it("resolves the model repository metadata and fills the target", () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "provider-metadata",
    });
    const target: RepositoryAware = {
      repository: undefined,
      model: undefined,
      pk: "",
      modelName: "",
      pkType: "",
    };
    const resolved = getModelAndRepository(
      new ProviderFixtureRecord({ id: 1, name: "fixture" }),
      target
    );
    expect(resolved).toBeDefined();
    expect(resolved?.repository).toBeInstanceOf(Repository);
    expect(resolved?.repository.class).toBe(ProviderFixtureRecord);
    expect(resolved?.model).toBeInstanceOf(ProviderFixtureRecord);
    expect(resolved?.modelName).toBe("ProviderFixtureRecord");
    expect(resolved?.pk).toBe("id");
    expect(resolved?.pkType).toBe("Number");
    expect(target.repository).toBe(resolved?.repository);
    expect(target.model).toBe(resolved?.model);
    expect(target.pk).toBe("id");
    expect(target.modelName).toBe("ProviderFixtureRecord");
    expect(target.pkType).toBe("Number");
  });

  it("returns undefined for an unregistered model", () => {
    expect(getModelAndRepository("UnregisteredProviderModel")).toBeUndefined();
  });

  it("coerces numeric and bigint primary keys to numbers", () => {
    expect(parsePkValue("42", "Number")).toBe(42);
    expect(parsePkValue("42", "BigInt")).toBe(42);
    expect(parsePkValue(7, "String")).toBe(7);
    expect(parsePkValue("abc", "string")).toBe("abc");
  });

  it("resolves model services services and aliases through injectService", () => {
    const modelService = injectService(ProviderFixtureRecord);
    expect(modelService).toBeInstanceOf(ModelService);
    expect(modelService).toBe(ModelService.forModel(ProviderFixtureRecord));
    expect(injectService(ProviderFixtureService)).toBeInstanceOf(
      ProviderFixtureService
    );
    expect(injectService("provider-fixture-alias")).toBeInstanceOf(
      AliasedProviderService
    );
  });

  it("resolves repositories rejects nullish keys and detects model loaders", () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "provider-decorators",
    });
    const repository = injectRepository(ProviderFixtureRecord);
    expect(repository.class).toBe(ProviderFixtureRecord);
    expect(() => injectRepository(null as never)).toThrow(InternalError);
    expect(() => injectService(null as never)).toThrow(InternalError);
    const loader = () => Promise.resolve(ProviderFixtureRecord);
    expect(isModelLoader(loader)).toBe(true);
    expect(isModelLoader(ProviderFixtureRecord)).toBe(false);
    expect(isModelLoader("ProviderFixtureRecord")).toBe(false);
  });
});
