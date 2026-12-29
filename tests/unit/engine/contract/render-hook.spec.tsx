/**
 * @module tests/unit/engine/contract/render-hook.spec
 * @description Characterization of the `@uionrender` / `@uihandlers({ render })` hooks.
 * @summary Ported from the for-angular `render-hook-contract.spec.ts` with the shared fixture
 * components under their fixture tags. Declares field hooks as `@uionrender(() => Handler)`
 * (lazy class reference) and class hooks as `@uihandlers({ render: Handler })`; proves which
 * declarations reach the render hook, the `handle` fallback, lazy and async factories, hook
 * counts across CREATE/READ/UPDATE, refresh-key caching and stale-data clearing.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  model,
  Model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import {
  uielement,
  uihandlers,
  uimodel,
  uionrender,
} from "@decaf-ts/ui-decorators";
import { getModelAndRepository } from "../../../../src/lib/engine/helpers";
import { provideDecafDbAdapter } from "../../../../src/lib/engine/providers";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { SessionRamAdapter } from "../../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository } from "../../../../src/lib/engine/types";
import {
  useRgxRenderable,
  type IRgxRenderable,
  type IRgxRenderableOptions,
} from "../../../../src/lib/hooks/useRgxRenderable";
import {
  FIXTURE_FIELD_TAG,
  FIXTURE_FORM_TAG,
  registerRendererFixtures,
} from "../support/renderer-fixtures";

/** @description Records every `render` hook invocation. */
const renderCalls: Array<{
  name: unknown;
  value: unknown;
  instanceName: string;
}> = [];

/** @description Handler class whose `render` hook is observable. */
class HookHandler {
  /**
   * @description Render hook called with the component, its name and its value.
   * @param {{ constructor: { name: string } }} component - Rendered component node.
   * @param {unknown} name - Field name.
   * @param {unknown} value - Field value.
   * @return {void}
   */
  render(
    component: { constructor: { name: string } },
    name: unknown,
    value: unknown
  ): void {
    renderCalls.push({ name, value, instanceName: component.constructor.name });
  }
}

/** @description Field hooked through `@uionrender` with a lazy class reference. */
@uimodel(FIXTURE_FORM_TAG, {})
@model()
class LazyHookModel extends Model {
  /** @description Field with the lazy render hook. */
  @uielement(FIXTURE_FIELD_TAG, { label: "a", type: "text" })
  @uionrender(() => HookHandler)
  a!: string;

  /** @description Sibling field without a handler of its own. */
  @uielement(FIXTURE_FIELD_TAG, { label: "b", type: "text" })
  b!: string;

  constructor(args: ModelArg<LazyHookModel> = {}) {
    super(args);
  }
}

/** @description Field hooked through an asynchronous factory. */
@uimodel(FIXTURE_FORM_TAG, {})
@model()
class AsyncLazyHookModel extends Model {
  /** @description Field with an async render hook factory. */
  @uielement(FIXTURE_FIELD_TAG, { label: "c", type: "text" })
  @uionrender(async () => HookHandler)
  c!: string;

  constructor(args: ModelArg<AsyncLazyHookModel> = {}) {
    super(args);
  }
}

/** @description Handler class with no `render` member: resolution falls back to `handle`. */
class HandleOnlyHandler {
  /**
   * @description Fallback invoked when the class has no member named like the key.
   * @param {{ constructor: { name: string } }} component - Rendered component node.
   * @param {unknown} name - Field name.
   * @param {unknown} value - Field value.
   * @return {void}
   */
  handle(
    component: { constructor: { name: string } },
    name: unknown,
    value: unknown
  ): void {
    renderCalls.push({ name, value, instanceName: component.constructor.name });
  }
}

/** @description Model whose class handlers resolve through the `handle` fallback. */
@uimodel(FIXTURE_FORM_TAG, {})
@uihandlers({ render: HandleOnlyHandler })
@model()
class HandleFallbackModel extends Model {
  /** @description Plain field; the hook comes from the class handlers. */
  @uielement(FIXTURE_FIELD_TAG, { label: "b", type: "text" })
  b!: string;

  constructor(args: ModelArg<HandleFallbackModel> = {}) {
    super(args);
  }
}

/** @description Model hooked through the class-level `@uihandlers({ render })`. */
@uimodel(FIXTURE_FORM_TAG, {})
@uihandlers({ render: HookHandler })
@model()
class HandlersHookModel extends Model {
  /** @description Plain field; the hook comes from the class handlers. */
  @uielement(FIXTURE_FIELD_TAG, { label: "b", type: "text" })
  b!: string;

  constructor(args: ModelArg<HandlersHookModel> = {}) {
    super(args);
  }
}

/** @description CRUD model used to prove renderer loads do not duplicate render hooks. */
@uimodel(FIXTURE_FORM_TAG, {})
@uihandlers({ render: HookHandler })
@model()
class RendererLoadHookModel extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required hooked field. */
  @required()
  @uielement(FIXTURE_FIELD_TAG, { label: "name", type: "text" })
  name!: string;

  constructor(args: ModelArg<RendererLoadHookModel> = {}) {
    super(args);
  }
}

/**
 * @description Host exposing the renderer hook surface to the contract.
 * @param props - Hook options and optional hook observer.
 * @return {React.ReactElement | null} The rendered root node, or `null` while pending.
 */
function RenderHookHost({
  options,
  onHook,
}: {
  options: IRgxRenderableOptions;
  onHook?: (hook: IRgxRenderable) => void;
}): React.ReactElement | null {
  const hook = useRgxRenderable(options);
  onHook?.(hook);
  return hook.root ? <RgxNodeView node={hook.root} /> : null;
}

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

describe("render hook contract — @uionrender and @uihandlers({ render })", () => {
  let repository: DecafRepository<RendererLoadHookModel>;

  beforeAll(async () => {
    registerRendererFixtures();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "render-hook-contract",
    });
    repository = getModelAndRepository("RendererLoadHookModel")!
      .repository as DecafRepository<RendererLoadHookModel>;
  });

  beforeEach(() => {
    renderCalls.length = 0;
  });

  /**
   * @description Renders a model and waits for the async initialization of the fields.
   * @param {Model} source - The primary model.
   * @return {Promise<{ container: HTMLElement; unmount: () => void }>} The settled view.
   */
  async function renderModel(
    source: Model
  ): Promise<{ container: HTMLElement; unmount: () => void }> {
    const view = render(
      <RenderHookHost options={{ model: source, notification: false }} />
    );
    await waitFor(() => expect(renderCalls.length).toBeGreaterThan(0));
    await flush();
    return view;
  }

  /**
   * @description Renders a CRUD model source and waits for the rendered form field.
   * @param {Model | string} source - Registered model or instance.
   * @param {string} operation - CRUD operation.
   * @param {number} [modelId] - Persisted record id.
   * @param {Record<string, unknown>} [props] - Caller props.
   * @return {Promise<{ container: HTMLElement; rerender: (options: IRgxRenderableOptions) => void; unmount: () => void }>} The settled view.
   */
  async function renderCrud(
    source: Model | string,
    operation: string,
    modelId?: number,
    props: Record<string, unknown> = {}
  ): Promise<{
    container: HTMLElement;
    rerender: (options: IRgxRenderableOptions) => void;
    unmount: () => void;
  }> {
    let latest: IRgxRenderable | undefined;
    const options: IRgxRenderableOptions = {
      model: source,
      operation,
      modelId,
      props,
      notification: false,
    };
    const view = render(
      <RenderHookHost
        options={options}
        onHook={(hook) => {
          latest = hook;
        }}
      />
    );
    await waitFor(() =>
      expect(view.container.querySelector("[data-testid='field']")).toBeTruthy()
    );
    return {
      container: view.container,
      rerender: (next) => {
        view.rerender(
          <RenderHookHost
            options={next}
            onHook={(hook) => {
              latest = hook;
            }}
          />
        );
      },
      unmount: view.unmount,
    };
  }

  /**
   * @description Reads the rendered value of the `name` field.
   * @param {HTMLElement} container - Rendered container.
   * @return {string} The current field value.
   */
  function renderedName(container: HTMLElement): string {
    const input = container.querySelector(
      '[data-name="name"] input'
    ) as HTMLInputElement | null;
    return input ? String(input.value ?? "") : "";
  }

  it("@uihandlers({ render: Class }) runs only on the root when children declare no handlers", async () => {
    await renderModel(new HandlersHookModel());
    expect(renderCalls.map((call) => call.name)).toEqual([""]);
  });

  it("@uihandlers falls back to the class `handle` method when the class has no member named like the key", async () => {
    await renderModel(new HandleFallbackModel());
    expect(renderCalls.map((call) => call.name)).toEqual([""]);
  });

  it("@uionrender(() => Class) resolves the lazy class and calls its render hook once", async () => {
    await renderModel(new LazyHookModel());
    expect(renderCalls).toHaveLength(1);
    expect(renderCalls[0]).toEqual({
      name: "a",
      value: undefined,
      instanceName: expect.any(String),
    });
  });

  it("a child runs its own render handler while a sibling without handlers does not", async () => {
    await renderModel(new LazyHookModel());
    expect(renderCalls.map((call) => call.name)).toEqual(["a"]);
  });

  it("async @uionrender(() => Class) resolves and calls the class render hook once", async () => {
    await renderModel(new AsyncLazyHookModel());
    expect(renderCalls).toHaveLength(1);
    expect(renderCalls[0]).toEqual({
      name: "c",
      value: undefined,
      instanceName: expect.any(String),
    });
  });

  it.each([
    ["CREATE instance", () => new RendererLoadHookModel(), OperationKeys.CREATE, undefined],
    ["CREATE registered name", () => RendererLoadHookModel.name, OperationKeys.CREATE, undefined],
  ])("%s renders each hook once", async (_label, source, operation, modelId) => {
    await renderCrud(source(), operation, modelId);
    await waitFor(() => expect(renderCalls.length).toBeGreaterThan(0));
    expect(renderCalls.map((call) => call.name)).toEqual([""]);
  });

  it.each([OperationKeys.READ, OperationKeys.UPDATE])(
    "%s loads persisted data and renders each hook once",
    async (operation) => {
      const id = operation === OperationKeys.READ ? 761 : 762;
      await repository.create(
        new RendererLoadHookModel({ id, name: `${operation} loaded` })
      );
      const first = await renderCrud(
        new RendererLoadHookModel(),
        operation,
        id
      );
      expect(renderedName(first.container)).toBe(`${operation} loaded`);
      expect(renderCalls.map((call) => call.name)).toEqual([""]);

      renderCalls.length = 0;
      first.rerender({
        model: new RendererLoadHookModel(),
        operation,
        modelId: id,
        props: { className: "changed-props" },
        notification: false,
      });
      await waitFor(() =>
        expect(
          first.container.querySelector("[data-testid='field']")
        ).toBeTruthy()
      );
      expect(renderedName(first.container)).toBe(`${operation} loaded`);
      expect(renderCalls.map((call) => call.name)).toEqual([""]);
      first.unmount();
    }
  );

  it("uses a swapped input instance when its refresh key is unchanged", async () => {
    const first = await renderCrud(
      new RendererLoadHookModel({ name: "first" }),
      OperationKeys.CREATE
    );
    renderCalls.length = 0;
    first.rerender({
      model: new RendererLoadHookModel({ name: "second" }),
      operation: OperationKeys.CREATE,
      notification: false,
    });
    await waitFor(() => {
      expect(renderedName(first.container)).toBe("second");
      expect(renderCalls.length).toBeGreaterThan(0);
    });
    await flush();
    expect(renderCalls.map((call) => call.name)).toEqual([""]);
    expect(renderedName(first.container)).toBe("second");
    first.unmount();
  });

  it("keeps the loaded record visible when props change after READ", async () => {
    await repository.create(
      new RendererLoadHookModel({ id: 763, name: "loaded" })
    );
    const first = await renderCrud(
      new RendererLoadHookModel(),
      OperationKeys.READ,
      763
    );
    renderCalls.length = 0;
    first.rerender({
      model: new RendererLoadHookModel(),
      operation: OperationKeys.READ,
      modelId: 763,
      props: { className: "changed-props" },
      notification: false,
    });
    await waitFor(() =>
      expect(
        first.container.querySelector("[data-testid='field']")
      ).toBeTruthy()
    );
    expect(renderedName(first.container)).toBe("loaded");
    expect(renderCalls.map((call) => call.name)).toEqual([""]);
    first.unmount();
  });

  it("clears stale data when a READ id is missing", async () => {
    await repository.create(
      new RendererLoadHookModel({ id: 764, name: "previously loaded" })
    );
    let latest: IRgxRenderable | undefined;
    const baseOptions: IRgxRenderableOptions = {
      model: new RendererLoadHookModel(),
      operation: OperationKeys.READ,
      modelId: 764,
      props: {},
      notification: false,
    };
    const view = render(
      <RenderHookHost
        options={baseOptions}
        onHook={(hook) => {
          latest = hook;
        }}
      />
    );
    await waitFor(() =>
      expect(view.container.querySelector("[data-testid='field']")).toBeTruthy()
    );
    expect(renderedName(view.container)).toBe("previously loaded");

    view.rerender(
      <RenderHookHost
        options={{ ...baseOptions, modelId: 765 }}
        onHook={(hook) => {
          latest = hook;
        }}
      />
    );
    await waitFor(() =>
      expect(latest?.errorMessage).toBe("errors.not_found")
    );
    await waitFor(() =>
      expect(view.container.querySelector("[data-testid='field']")).toBeTruthy()
    );
    expect(renderedName(view.container)).toBe("");
    view.unmount();
  });
});
