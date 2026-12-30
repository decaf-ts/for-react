/**
 * @module tests/unit/engine/contract/route-handlers.spec
 * @description Contract for route handler forwarding through the default page and renderer,
 * ported from the for-angular `route-handlers-contract.spec.ts`.
 * @summary Uses generated routes, local decorated models and real renderer materialization to
 * pin route-over-decoration handler override, direct-component output bubbling, decorator
 * fallback, default persistence and no handler leak. Also closes the R15 obligation: generated
 * model routes pass model `@uihandlers` list handlers to the list node, route handlers override
 * matching keys, and an explicit list view tag receives no model handlers.
 */
import React, { Suspense, act } from "react";
import { fireEvent, render } from "@testing-library/react";
import {
  MemoryRouter,
  Routes,
  useNavigate,
  type NavigateFunction,
} from "react-router-dom";
import { Repository, pk } from "@decaf-ts/core";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import {
  uielement,
  uihandlers,
  uilistmodel,
  uilistprop,
  uimodel,
} from "@decaf-ts/ui-decorators";
import { registerDefaultComponents } from "../../../../src/lib/components/register-defaults";
import type { IRgxNode } from "../../../../src/lib/engine/interfaces";
import { provideDecafDbAdapter } from "../../../../src/lib/engine/providers";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import {
  renderReactRoutes,
  toReactRoutes,
  type IDcfUiRouteConfig,
} from "../../../../src/lib/engine/routes";
import { SessionRamAdapter } from "../../../../src/lib/engine/SessionRamAdapter";
import type { KeyValue } from "../../../../src/lib/engine/types";
import type { CrudEvent } from "../../../../src/lib/handlers/types";
import { RgxServicesProvider } from "../../../../src/lib/services/RgxContext";

let routeSubmitCalls = 0;
let modelSubmitCalls = 0;
const modelRenderCalls: unknown[] = [];
const routeRenderCalls: unknown[] = [];
const handlerBindings: Array<{ receiver: unknown; instance: unknown; role: unknown }> = [];
const routeAction = jest.fn();
const listenEvents: unknown[] = [];

/** @description Render hook assigned by model decoration. */
class ModelRenderHandler {
  /** @description Records render hook names. */
  render(_component: unknown, name: unknown): void {
    modelRenderCalls.push(name);
  }
}

/** @description Render hook assigned by a route; it must override the model render handler. */
class RouteRenderHandler {
  /** @description Records render hook names supplied through the route handlers. */
  render(_component: unknown, name: unknown): void {
    routeRenderCalls.push(name);
  }
}

/** @description Local form model without @uihandlers. */
@model()
@uimodel("ngx-decaf-crud-form", { action: "submit" })
class RouteHandlerModel extends Model {
  /** @description Generated primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required form field. */
  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<RouteHandlerModel> = {}) {
    super(args);
  }
}

/** @description Submit handler assigned by model decoration. */
async function modelSubmitHandler(
  this: unknown,
  event: CrudEvent<Model>,
  data: KeyValue,
  instance: unknown,
  role: CrudOperations
): Promise<void> {
  modelSubmitCalls++;
  handlerBindings.push({ receiver: this, instance, role });
  void event;
  await Repository.forModel(DecoratedRouteHandlerModel).create(
    new DecoratedRouteHandlerModel({ ...(data as KeyValue) })
  );
}

/** @description Local form model with submit and render handlers from decoration. */
@model()
@uimodel("ngx-decaf-crud-form", { action: "submit" })
@uihandlers({
  submit: modelSubmitHandler,
  render: ModelRenderHandler,
})
class DecoratedRouteHandlerModel extends Model {
  /** @description Generated primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required form field. */
  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<DecoratedRouteHandlerModel> = {}) {
    super(args);
  }
}

/** @description Form model without a submit handler; the transaction pipeline persists it. */
@model()
@uimodel("ngx-decaf-crud-form")
class DefaultPersistModel extends Model {
  /** @description Generated primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required form field. */
  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<DefaultPersistModel> = {}) {
    super(args);
  }
}

/** @description Model carrying list and CRUD decorations plus one model render handler. */
@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
@uihandlers({ render: ModelRenderHandler })
class ListHandlerModel extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required list/form field. */
  @required()
  @uilistprop("title")
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<ListHandlerModel> = {}) {
    super(args);
  }
}

/** @description Route submit handler factory recording calls and persisting to the target model. */
function makeRouteSubmitHandler(target: typeof Model) {
  return async function routeSubmitHandler(
    this: unknown,
    event: CrudEvent<Model>,
    data: KeyValue,
    instance: unknown,
    role: CrudOperations
  ): Promise<void> {
    routeSubmitCalls++;
    handlerBindings.push({ receiver: this, instance, role });
    void event;
    await Repository.forModel(target).create(
      new (target as unknown as new (args: KeyValue) => Model)({
        ...(data as KeyValue),
      })
    );
  };
}

/** @description Tag-rendered probe that invokes its route callback and bubbles an output. */
function RouteHandlerProbeComponent(
  props: Record<string, unknown>
): React.ReactElement {
  const node = props["node"] as IRgxNode | undefined;
  return (
    <button
      type="button"
      data-testid="route-action"
      onClick={() => {
        node?.emit("routeActionEvent", { name: "routeActionEvent" });
        node?.emit("routeOutputEvent", {
          name: "routeOutputEvent",
          data: "bubbled",
        });
      }}
    >
      Run route action
    </button>
  );
}

const routeConfigs = [
  {
    path: "route-handlers",
    model: RouteHandlerModel,
    handlers: { submit: makeRouteSubmitHandler(RouteHandlerModel) },
  },
  {
    path: "decorated-route-handlers",
    model: DecoratedRouteHandlerModel,
    handlers: { submit: makeRouteSubmitHandler(DecoratedRouteHandlerModel) },
  },
  {
    path: "decorated-no-route-handlers",
    model: DecoratedRouteHandlerModel,
  },
  {
    path: "default-persist",
    model: DefaultPersistModel,
  },
  {
    path: "component-route-handlers",
    views: { list: { tag: "route-handler-probe" } },
    handlers: { routeActionEvent: routeAction },
    page: { onListen: (event: unknown) => listenEvents.push(event) },
  },
] as unknown as IDcfUiRouteConfig[];

const listRouteConfigs = [
  { path: "model-list", model: ListHandlerModel },
  {
    path: "model-list-override",
    model: ListHandlerModel,
    handlers: { render: RouteRenderHandler },
  },
  {
    path: "model-list-explicit",
    model: ListHandlerModel,
    views: { list: { tag: "ngx-decaf-list" } },
  },
] as unknown as IDcfUiRouteConfig[];

let uniqueCounter = 0;

describe("route handlers contract — route data to page to renderer to engine", () => {
  let routes: ReturnType<typeof toReactRoutes>;
  let listRoutes: ReturnType<typeof toReactRoutes>;
  let navigateRef: NavigateFunction | undefined;

  function NavigateProbe(): null {
    navigateRef = useNavigate();
    return null;
  }

  beforeAll(() => {
    registerDefaultComponents();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "route-handlers-contract",
    });
    RgxRenderingEngine.registerComponent(
      "route-handler-probe",
      RouteHandlerProbeComponent,
      { kind: "display" }
    );
    routes = toReactRoutes(routeConfigs);
    listRoutes = toReactRoutes(listRouteConfigs);
  });

  beforeEach(() => {
    routeSubmitCalls = 0;
    modelSubmitCalls = 0;
    modelRenderCalls.length = 0;
    routeRenderCalls.length = 0;
    handlerBindings.length = 0;
    listenEvents.length = 0;
    routeAction.mockClear();
    navigateRef = undefined;
  });

  /**
   * @description Renders routes at a URL inside a MemoryRouter.
   * @param {string} url - Initial URL.
   * @param {ReturnType<typeof toReactRoutes>} [source] - Routes to render.
   * @return {ReturnType<typeof render>} The render result.
   */
  function renderAt(
    url: string,
    source: ReturnType<typeof toReactRoutes> = routes
  ): ReturnType<typeof render> {
    return render(
      <RgxServicesProvider>
        <MemoryRouter initialEntries={[url]}>
          <NavigateProbe />
          <Suspense fallback={null}>
            <Routes>{renderReactRoutes(source)}</Routes>
          </Suspense>
        </MemoryRouter>
      </RgxServicesProvider>
    );
  }

  /**
   * @description Flushes React and awaited effects while polling an assertion.
   * @param {() => void} assertion - Assertion polled until it passes.
   * @param {number} [timeout=4000] - Maximum wait in milliseconds.
   * @return {Promise<void>} Resolves when the assertion passes.
   */
  async function waitForUi(
    assertion: () => void | Promise<void>,
    timeout: number = 4000
  ): Promise<void> {
    const started = Date.now();
    for (;;) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
      try {
        await assertion();
        return;
      } catch (error) {
        if (Date.now() - started > timeout) throw error;
      }
    }
  }

  /**
   * @description Waits for the CRUD form field and returns the container.
   * @param {ReturnType<typeof render>} view - Render result.
   * @return {Promise<HTMLElement>} The render container.
   */
  async function goForm(view: ReturnType<typeof render>): Promise<HTMLElement> {
    await waitForUi(() => {
      expect(
        view.container.querySelector(".dcf-crud-form-component")
      ).toBeTruthy();
      expect(view.container.querySelector('[data-name="name"]')).toBeTruthy();
    });
    return view.container;
  }

  /**
   * @description Fills and submits the rendered CRUD form.
   * @param {HTMLElement} container - Render container.
   * @param {string} name - Name value.
   * @return {Promise<void>} Resolves after the submit dispatch.
   */
  async function submitForm(container: HTMLElement, name: string): Promise<void> {
    const input = container.querySelector(
      '[data-name="name"] input'
    ) as HTMLInputElement;
    const form = container.querySelector(
      "form[data-testid='crud-form']"
    ) as HTMLFormElement;
    expect(input).toBeTruthy();
    expect(form).toBeTruthy();
    fireEvent.change(input, { target: { value: name } });
    await act(async () => {
      fireEvent.submit(form);
    });
  }

  /** @description Generates a unique record name for persistence assertions. */
  function uniqueName(prefix: string): string {
    uniqueCounter += 1;
    return `${prefix} ${uniqueCounter}`;
  }

  /**
   * @description Waits until a repository holds a record with the given name.
   * @param {typeof Model} target - Model class.
   * @param {string} name - Expected name.
   * @return {Promise<void>} Resolves once found.
   */
  async function waitForPersisted(
    target: typeof Model,
    name: string
  ): Promise<void> {
    await waitForUi(async () => {
      const records = await Repository.forModel(target).select().execute();
      expect(records.map((record) => record["name"])).toContain(name);
    });
  }

  it("a model route without uihandlers sends form submit to the route handler", async () => {
    const name = uniqueName("Route handler test");
    const view = renderAt("/route-handlers");
    const container = await goForm(view);
    await submitForm(container, name);
    await waitForUi(() => expect(routeSubmitCalls).toBe(1));
    expect(handlerBindings[0]?.receiver).toBeDefined();
    expect(handlerBindings[0]?.receiver).toBe(handlerBindings[0]?.instance);
    expect(handlerBindings[0]?.role).toBe(OperationKeys.CREATE);
    await waitForPersisted(RouteHandlerModel, name);
  });

  it("route submit overrides only that key and the model render handler remains active", async () => {
    const name = uniqueName("Route handler test");
    const view = renderAt("/decorated-route-handlers");
    await waitForUi(() => expect(modelRenderCalls.length).toBeGreaterThan(0));
    const container = await goForm(view);
    await submitForm(container, name);
    await waitForUi(() => expect(routeSubmitCalls).toBe(1));
    expect(modelSubmitCalls).toBe(0);
    expect(handlerBindings[0]?.receiver).toBe(handlerBindings[0]?.instance);
    expect(handlerBindings[0]?.role).toBe(OperationKeys.CREATE);
    await waitForPersisted(DecoratedRouteHandlerModel, name);
  });

  it("a component by tag route receives route handlers and bubbles its output through the renderer", async () => {
    const view = renderAt("/component-route-handlers");
    await waitForUi(() =>
      expect(view.container.querySelector('[data-testid="route-action"]')).toBeTruthy()
    );
    act(() => {
      fireEvent.click(
        view.container.querySelector('[data-testid="route-action"]') as HTMLButtonElement
      );
    });
    await waitForUi(() => expect(routeAction).toHaveBeenCalled());
    await waitForUi(() => expect(listenEvents.length).toBeGreaterThan(0));
    expect(listenEvents.some((event) => {
      const payload = event as KeyValue;
      return payload["name"] === "routeOutputEvent";
    })).toBe(true);
  });

  it("a route without handlers keeps the model decorator handler behavior", async () => {
    const name = uniqueName("Model handler test");
    const view = renderAt("/decorated-no-route-handlers");
    await waitForUi(() => expect(modelRenderCalls.length).toBeGreaterThan(0));
    const container = await goForm(view);
    await submitForm(container, name);
    await waitForUi(() => expect(modelSubmitCalls).toBe(1));
    expect(routeSubmitCalls).toBe(0);
    expect(handlerBindings[0]?.receiver).toBe(handlerBindings[0]?.instance);
    await waitForPersisted(DecoratedRouteHandlerModel, name);
  });

  it("a model without a submit handler persists through the transaction pipeline", async () => {
    const name = uniqueName("Pipeline persist test");
    const view = renderAt("/default-persist");
    const container = await goForm(view);
    await submitForm(container, name);
    await waitForPersisted(DefaultPersistModel, name);
  });

  it("route handlers do not leak when the same model is rendered on another route without handlers", async () => {
    const first = uniqueName("Route handler test");
    const firstView = renderAt("/decorated-route-handlers");
    const firstContainer = await goForm(firstView);
    await submitForm(firstContainer, first);
    await waitForUi(() => expect(routeSubmitCalls).toBe(1));
    const routeCallsBeforeNavigation = routeSubmitCalls;

    act(() => navigateRef?.("/decorated-no-route-handlers"));
    await waitForUi(() =>
      expect(
        firstView.container.querySelector(".dcf-crud-form-component")
      ).toBeTruthy()
    );
    const second = uniqueName("Model handler test");
    await submitForm(firstView.container, second);
    await waitForUi(() => expect(modelSubmitCalls).toBe(1));
    expect(routeSubmitCalls).toBe(routeCallsBeforeNavigation);
    expect(routeSubmitCalls).toBe(1);
  });

  it("a generated model route passes model uihandlers list handlers to the list node", async () => {
    const view = renderAt("/model-list", listRoutes);
    await waitForUi(() =>
      expect(view.container.querySelector(".dcf-list-component")).toBeTruthy()
    );
    await waitForUi(() => expect(modelRenderCalls.length).toBeGreaterThan(0));
    expect(routeRenderCalls).toEqual([]);
  });

  it("route handlers override matching model uihandlers keys on the generated route list node", async () => {
    const view = renderAt("/model-list-override", listRoutes);
    await waitForUi(() =>
      expect(view.container.querySelector(".dcf-list-component")).toBeTruthy()
    );
    await waitForUi(() => expect(routeRenderCalls.length).toBeGreaterThan(0));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(modelRenderCalls).toEqual([]);
  });

  it("an explicit list view tag on a generated route receives no model handlers", async () => {
    const view = renderAt("/model-list-explicit", listRoutes);
    await waitForUi(() =>
      expect(view.container.querySelector(".dcf-list-component")).toBeTruthy()
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    expect(modelRenderCalls).toEqual([]);
  });
});
