/**
 * @module tests/unit/handlers/event-handler.spec
 * @description RgxEventHandler base class contract specs (S2).
 */
import React from "react";
import { render } from "@testing-library/react";
import { Model } from "@decaf-ts/decorator-validation";
import { MiniLogger } from "@decaf-ts/logging";
import { DecafEventHandler } from "@decaf-ts/ui-decorators";
import { ErrorCodesTranslationKeys } from "../../../src/lib/engine/constants";
import { RgxDbAdapterProvider } from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepositoryAdapter } from "../../../src/lib/engine/types";
import * as handlers from "../../../src/lib/handlers";
import { RgxEventHandler } from "../../../src/lib/handlers/RgxEventHandler";
import type { ICrudFormEvent } from "../../../src/lib/engine/interfaces";

class TestRgxEventHandler extends RgxEventHandler {
  get providedAdapter() {
    return this.adapter;
  }
}

class TypedModel extends Model {
  email!: string;
  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

type TypedAdapter = DecafRepositoryAdapter & { consumerAdapter: true };

class TypedRgxEventHandler extends RgxEventHandler<TypedAdapter, TypedModel> {
  get typedAdapter(): TypedAdapter {
    return this.adapter;
  }

  readEmail(event: Partial<ICrudFormEvent<TypedModel>>): string | undefined {
    return event.data?.email;
  }
}

function clearRegistry() {
  const view = render(React.createElement(RgxDbAdapterProvider));
  view.unmount();
}

describe("RgxEventHandler", () => {
  let handler: TestRgxEventHandler;

  beforeEach(() => {
    clearRegistry();
    handler = new TestRgxEventHandler();
  });

  afterEach(() => {
    clearRegistry();
  });

  it("exports the handler types and error code translation keys", () => {
    expect(handlers.RgxEventHandler).toBe(RgxEventHandler);
    expect(handlers.RgxTransactionHandler).toBeDefined();
    expect(ErrorCodesTranslationKeys["400"]).toBe("errors.bad_request");
    expect(ErrorCodesTranslationKeys["404"]).toBe("errors.not_found");
    expect(ErrorCodesTranslationKeys["505"]).toBe(
      "errors.http_version_not_supported"
    );
  });

  it("extends DecafEventHandler and holds typed adapter and event payloads", () => {
    const typedHandler = new TypedRgxEventHandler();
    expect(typedHandler).toBeInstanceOf(DecafEventHandler);
    expect(typedHandler.readEmail({ data: { email: "typed@example.com" } as TypedModel })).toBe(
      "typed@example.com"
    );
    const adapter = new SessionRamAdapter(
      { user: "", dbName: "event-handler-typed" },
      "event-handler-typed"
    );
    const view = render(
      React.createElement(RgxDbAdapterProvider, {
        adapter: adapter as never,
        flavour: "event-handler-typed",
      })
    );
    expect(typedHandler.typedAdapter).toBe(adapter);
    view.unmount();
  });

  it("reads the registered adapter and throws a clear error when none was provided", () => {
    expect(() => handler.providedAdapter).toThrow(/No db adapter provided/);
    const adapter = new SessionRamAdapter(
      { user: "", dbName: "event-handler-adapter" },
      "event-handler-adapter"
    );
    const view = render(
      React.createElement(RgxDbAdapterProvider, {
        adapter: adapter as never,
        flavour: "event-handler-adapter",
      })
    );
    expect(handler.providedAdapter).toBe(adapter);
    view.unmount();
  });

  it("logs custom events in handle and resolves the lifecycle hooks", async () => {
    const logSpy = jest.spyOn(MiniLogger.prototype, "info");
    await handler.handle({ name: "custom" }, { key: "val" } as unknown as Model);
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining("Handle called with args:")
    );
    logSpy.mockRestore();

    await expect(handler.render()).resolves.toBeUndefined();
    await expect(handler.process()).resolves.toBeUndefined();
    await expect(handler.delete()).resolves.toBeUndefined();
    await expect(handler.batchOperation()).resolves.toBeUndefined();
    await expect(handler.beforeCreate()).resolves.toBeUndefined();
    await expect(handler.beforeUpdate()).resolves.toBeUndefined();
    await expect(handler.afterCreate()).resolves.toBeUndefined();
    await expect(handler.afterUpdate()).resolves.toBeUndefined();
  });

  it("returns the current fluent instance on from", () => {
    const result = handler.from("test-source");
    expect(result).toBe(handler);
  });
});
