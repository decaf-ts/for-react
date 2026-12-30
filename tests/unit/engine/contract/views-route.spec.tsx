/**
 * @module tests/unit/engine/contract/views-route.spec
 * @description Contract for route-specific list model selection, ported from the for-angular
 * `views-route-contract.spec.ts`.
 * @summary Exercises list and CRUD view model sources through generated routes, the default
 * page, renderer and repositories with React Router `MemoryRouter`/`Routes`.
 */
import React, { Suspense, act } from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, useNavigate, type NavigateFunction } from "react-router-dom";
import { Repository, pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import {
  uielement,
  uilistmodel,
  uilistprop,
  uimodel,
} from "@decaf-ts/ui-decorators";
import { registerDefaultComponents } from "../../../../src/lib/components/register-defaults";
import * as RendererModule from "../../../../src/lib/components/renderer/DecafRenderer";
import {
  DecafPage,
  type DecafPageProps,
} from "../../../../src/lib/components/page/DecafPage";
import { provideDecafDbAdapter } from "../../../../src/lib/engine/providers";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import {
  renderReactRoutes,
  toReactRoutes,
  type IDcfUiRouteConfig,
} from "../../../../src/lib/engine/routes";
import { SessionRamAdapter } from "../../../../src/lib/engine/SessionRamAdapter";
import { RgxServicesProvider } from "../../../../src/lib/services/RgxContext";

@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
class ListRouteForm extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uilistprop("title")
  @uielement("ngx-decaf-crud-field", { type: "text", label: "name" })
  name!: string;

  constructor(args: ModelArg<ListRouteForm> = {}) {
    super(args);
  }
}

@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
class ListRouteTarget extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uilistprop("title")
  @uielement("ngx-decaf-crud-field", { type: "text", label: "name" })
  name!: string;

  constructor(args: ModelArg<ListRouteTarget> = {}) {
    super(args);
  }
}

/** @description Visible CRUD tag override used to prove model-backed CRUD selection. */
function ViewContractFormComponent(
  props: Record<string, unknown>
): React.ReactElement {
  const modelValue = props["model"];
  const modelName =
    typeof modelValue === "string"
      ? modelValue
      : modelValue && typeof modelValue === "object"
        ? (modelValue as { constructor?: { name?: string } }).constructor?.name ??
          ""
        : "";
  return (
    <div
      data-testid="view-contract-form"
      data-model={modelName}
      data-operation={String(props["operation"] ?? "")}
      data-allow-clear={String(props["allowClear"] ?? "")}
      data-class-name={String(props["className"] ?? "")}
    >
      {modelName}:{String(props["operation"] ?? "")}
    </div>
  );
}

let targetLoaderCalls = 0;
const targetLoader = () => {
  targetLoaderCalls++;
  return Promise.resolve(ListRouteTarget);
};
let delayedLoaderCalls = 0;
let crudLoaderCalls = 0;
let completeDelayedLoader: ((model: typeof ListRouteTarget) => void) | undefined;
const delayedTargetLoader = () => {
  delayedLoaderCalls++;
  return new Promise<typeof ListRouteTarget>(
    (resolve) => (completeDelayedLoader = resolve)
  );
};
const routeModelLoader = () => Promise.resolve(ListRouteForm);
const crudTargetLoader = () => {
  crudLoaderCalls++;
  return Promise.resolve(ListRouteTarget);
};
const routeConfigs: IDcfUiRouteConfig[] = [
  { path: "default-list", model: () => Promise.resolve(ListRouteTarget) },
  {
    path: "list-class",
    model: routeModelLoader,
    views: { list: { model: ListRouteTarget } },
  },
  {
    path: "list-instance",
    model: routeModelLoader,
    views: { list: { model: new ListRouteTarget() } },
  },
  {
    path: "list-loader",
    model: routeModelLoader,
    views: { list: { model: targetLoader } },
  },
  {
    path: "list-name",
    model: routeModelLoader,
    views: { list: { model: ListRouteTarget.name } },
  },
  {
    path: "list-tag-props",
    model: () => Promise.resolve(ListRouteTarget),
    views: { list: { tag: "ngx-decaf-list", props: { createButton: false } } },
  },
  {
    path: "delayed-list",
    model: routeModelLoader,
    views: { list: { model: delayedTargetLoader } },
  },
  {
    path: "crud-class",
    model: routeModelLoader,
    crud: { model: ListRouteTarget },
  },
  {
    path: "crud-instance",
    model: routeModelLoader,
    crud: { model: new ListRouteTarget() },
  },
  {
    path: "crud-loader",
    model: routeModelLoader,
    crud: { model: crudTargetLoader },
  },
  {
    path: "crud-name",
    model: routeModelLoader,
    crud: { model: ListRouteTarget.name },
  },
  {
    path: "crud-tag",
    model: routeModelLoader,
    crud: {
      tag: "app-view-contract-form",
      model: ListRouteTarget,
      props: { allowClear: true, className: "crud-view-props" },
    },
  },
  {
    path: "list-to-crud",
    model: ListRouteTarget,
    list: { model: ListRouteTarget },
    crud: { model: ListRouteForm },
  },
];

describe("views route contract", () => {
  let nextId = 10;
  let recordLabels: [string, string];
  let routes: ReturnType<typeof toReactRoutes>;
  let rendererSpy: jest.SpyInstance;
  let navigateRef: NavigateFunction | undefined;

  function NavigateProbe(): null {
    navigateRef = useNavigate();
    return null;
  }

  beforeAll(() => {
    registerDefaultComponents();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "views-route-contract",
    });
    RgxRenderingEngine.registerComponent(
      "app-view-contract-form",
      ViewContractFormComponent,
      { kind: "display" }
    );
    rendererSpy = jest.spyOn(RendererModule, "DecafRenderer");
    routes = toReactRoutes(routeConfigs);
  });

  afterAll(() => {
    rendererSpy.mockRestore();
  });

  beforeEach(async () => {
    targetLoaderCalls = 0;
    delayedLoaderCalls = 0;
    crudLoaderCalls = 0;
    completeDelayedLoader = undefined;
    rendererSpy.mockClear();
    navigateRef = undefined;
    const repository = Repository.forModel(ListRouteTarget);
    const startId = nextId;
    nextId += 10;
    recordLabels = [
      `Target record ${startId}`,
      `Target record ${startId + 1}`,
    ];
    await repository.create(
      new ListRouteTarget({ id: startId, name: recordLabels[0] })
    );
    await repository.create(
      new ListRouteTarget({ id: startId + 1, name: recordLabels[1] })
    );
  });

  /**
   * @description Renders the generated routes inside a MemoryRouter.
   * @param {string} url - Initial URL.
   * @return {ReturnType<typeof render>} The render result.
   */
  function renderRoutes(url: string): ReturnType<typeof render> {
    return render(
      <RgxServicesProvider>
        <MemoryRouter initialEntries={[url]}>
          <NavigateProbe />
          <Suspense fallback={null}>
            <Routes>{renderReactRoutes(routes)}</Routes>
          </Suspense>
        </MemoryRouter>
      </RgxServicesProvider>
    );
  }

  /**
   * @description Navigates and waits for the target DOM.
   * @param {string} url - Target URL.
   * @param {HTMLElement} container - Render container.
   * @param {string} selector - Selector expected after navigation.
   * @return {Promise<void>} Resolves once the selector appears.
   */
  async function navigateTo(
    url: string,
    container: HTMLElement,
    selector: string
  ): Promise<void> {
    act(() => navigateRef?.(url));
    await waitForUi(() => expect(container.querySelector(selector)).toBeTruthy());
  }

  /**
   * @description Waits for the list records of this test to render.
   * @param {HTMLElement} container - Render container.
   * @return {Promise<void>} Resolves once both seeded records are visible.
   */
  async function waitForListItems(container: HTMLElement): Promise<void> {
    await waitForUi(() => {
      expect(container.querySelector(".dcf-list-component")).toBeTruthy();
      expect(container.textContent).toContain(recordLabels[0]);
      expect(container.textContent).toContain(recordLabels[1]);
    });
  }


  /**
   * @description Waits for a UI assertion while flushing passed React effects inside act.
   * @param {() => void} assertion - Assertion polled until it passes.
   * @param {number} [timeout=4000] - Maximum wait in milliseconds.
   * @return {Promise<void>} Resolves when the assertion passes.
   */
  async function waitForUi(
    assertion: () => void,
    timeout: number = 4000
  ): Promise<void> {
    const started = Date.now();
    for (;;) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
      try {
        assertion();
        return;
      } catch (error) {
        if (Date.now() - started > timeout) throw error;
      }
    }
  }

  /** @description Props of the last page renderer call. */
  function pageRendererProps(): Record<string, unknown> {
    const calls = rendererSpy.mock.calls.filter((call) => {
      const props = (call[0] ?? {}) as Record<string, unknown>;
      const globals = props["globals"] as Record<string, unknown> | undefined;
      return !!globals && ("type" in globals || "operation" in globals);
    });
    const call = calls[calls.length - 1] ?? rendererSpy.mock.calls.at(-1);
    return (call?.[0] ?? {}) as Record<string, unknown>;
  }

  /** @description Waits for the CRUD form fields of the active model. */
  async function waitForCrudForm(container: HTMLElement): Promise<void> {
    await waitForUi(() => {
      expect(container.querySelector(".dcf-crud-form-component")).toBeTruthy();
      expect(container.querySelector('[data-name="name"]')).toBeTruthy();
    });
  }

  /**
   * @description Submits the rendered CRUD form with an optional name value.
   * @param {HTMLElement} container - Render container.
   * @param {string} [name] - New name value.
   * @return {Promise<void>} Resolves after submitting.
   */
  async function submitForm(
    container: HTMLElement,
    name?: string
  ): Promise<void> {
    const input = container.querySelector(
      '[data-name="name"] input'
    ) as HTMLInputElement;
    const form = container.querySelector(
      "form[data-testid='crud-form']"
    ) as HTMLFormElement;
    expect(input).toBeTruthy();
    expect(form).toBeTruthy();
    if (name !== undefined) {
      fireEvent.change(input, { target: { value: name } });
    }
    await act(async () => {
      fireEvent.submit(form);
    });
  }

  it("renders the selected list model repository records for class instance loader and name sources", async () => {
    for (const path of ["list-class", "list-instance", "list-loader", "list-name"]) {
      navigateRef = undefined;
      const view = renderRoutes(`/${path}`);
      await waitForListItems(view.container);
      expect(view.container.querySelector(".dcf-list-create")).toBeTruthy();
      expect(view.container.textContent).not.toContain("ListRouteForm");
      view.unmount();
    }
  });

  it("binds raw views to the page input and leaves tag and props only list behavior unchanged", async () => {
    const route = routes.find((candidate) => candidate.path === "list-tag-props");
    expect(route?.data?.["views"]).toEqual({
      list: { tag: "ngx-decaf-list", props: { createButton: false } },
    });
    const view = renderRoutes("/list-tag-props");
    await waitForListItems(view.container);
    expect(view.container.querySelector(".dcf-list-create")).toBeNull();
  });

  it("leaves a route without views list model on its existing route model", async () => {
    const view = renderRoutes("/default-list");
    await waitForListItems(view.container);
    expect(view.container.querySelector(".dcf-list-component")).toBeTruthy();
  });

  it("keeps CRUD operations on the route model and ignores the list model", async () => {
    const view = renderRoutes("/list-loader/create");
    await waitForCrudForm(view.container);
    expect(view.container.querySelector(".dcf-crud-form-component")).toBeTruthy();
    expect(view.container.querySelector(".dcf-list-component")).toBeNull();
    expect(view.container.querySelector('[data-name="name"]')).toBeTruthy();
    expect(targetLoaderCalls).toBe(0);
  });

  it("keeps update operation on the route model when the list model is configured", async () => {
    const view = renderRoutes("/list-loader/update/999");
    await waitForCrudForm(view.container);
    expect(view.container.querySelector(".dcf-crud-form-component")).toBeTruthy();
    expect(view.container.querySelector(".dcf-list-component")).toBeNull();
    expect(targetLoaderCalls).toBe(0);
  });

  it("uses the crud tag override for create read update and delete", async () => {
    for (const operation of ["create", "read", "update", "delete"]) {
      const id = nextId + 1000;
      nextId += 1;
      await Repository.forModel(ListRouteTarget).create(
        new ListRouteTarget({ id, name: `Crud target ${id}` })
      );
      const suffix =
        operation === "create" ? operation : `${operation}/${id}`;
      navigateRef = undefined;
      const view = renderRoutes(`/crud-tag/${suffix}`);
      await waitForUi(() =>
        expect(
          view.container.querySelector('[data-testid="view-contract-form"]')
        ).toBeTruthy()
      );
      expect(
        view.container.querySelector('[data-testid="view-contract-form"]')
      ).toBeTruthy();
      expect(
        view.container.querySelector(".dcf-crud-form-component")
      ).toBeNull();
      view.unmount();
    }
  });

  it("passes crud view props after page defaults", async () => {
    const view = renderRoutes("/crud-tag/create");
    let element: HTMLElement | null = null;
    await waitForUi(() => {
      element = view.container.querySelector(
        '[data-testid="view-contract-form"]'
      ) as HTMLElement | null;
      expect(element).toBeTruthy();
    });
    element = element as unknown as HTMLElement;
    expect(element.getAttribute("data-allow-clear")).toBe("true");
    expect(element.getAttribute("data-class-name")).toBe("crud-view-props");
  });

  it("loads a crud override through its repository for read and update", async () => {
    for (const operation of [OperationKeys.READ, OperationKeys.UPDATE]) {
      const id = nextId + 2000;
      nextId += 1;
      const record = new ListRouteTarget({
        id,
        name: `Loaded crud target ${id}`,
      });
      await Repository.forModel(ListRouteTarget).create(record);
      navigateRef = undefined;
      const view = renderRoutes(`/crud-class/${operation}/${id}`);
      await waitForCrudForm(view.container);
      await waitForUi(() => {
        const field = view.container.querySelector(
          '[data-name="name"]'
        ) as HTMLElement | null;
        const input = field?.querySelector("input") as HTMLInputElement | null;
        expect(field).toBeTruthy();
        expect(input ? input.value : field?.textContent).toContain(record.name);
      });
      expect(pageRendererProps()["model"]).toBe(ListRouteTarget.name);

      if (operation === OperationKeys.UPDATE) {
        await submitForm(view.container, "Updated through crud view");
        await waitFor(async () => {
          const updated = await Repository.forModel(ListRouteTarget).read(id);
          expect(updated?.name).toBe("Updated through crud view");
        });
        await expect(
          Repository.forModel(ListRouteForm).read(id)
        ).rejects.toThrow();
      }
      view.unmount();
    }
  });

  it("resolves crud model from class instance loader and name sources", async () => {
    for (const path of ["crud-class", "crud-instance", "crud-loader", "crud-name"]) {
      navigateRef = undefined;
      const view = renderRoutes(`/${path}/create`);
      await waitForCrudForm(view.container);
      await waitForUi(() =>
        expect(pageRendererProps()["model"]).toBe(ListRouteTarget.name)
      );
      if (path === "crud-loader") expect(crudLoaderCalls).toBe(1);
      view.unmount();
    }
  });

  it("switches the same page renderer to the crud repository after list to create input changes", async () => {
    const baseProps: DecafPageProps = {
      modelName: ListRouteTarget.name,
      route: "/list-to-crud",
      views: {
        list: { model: ListRouteTarget },
        crud: { model: ListRouteForm },
      },
    };
    const wrap = (props: DecafPageProps) => (
      <RgxServicesProvider>
        <MemoryRouter initialEntries={["/list-to-crud"]}>
          <DecafPage {...props} />
        </MemoryRouter>
      </RgxServicesProvider>
    );
    const view = render(wrap(baseProps));
    await waitForUi(() => {
      expect(view.container.querySelector(".dcf-list-component")).toBeTruthy();
      expect(pageRendererProps()["model"]).toBe(ListRouteTarget.name);
    });

    view.rerender(wrap({ ...baseProps, operation: OperationKeys.CREATE }));
    await waitForUi(() => {
      expect(pageRendererProps()["model"]).toBe(ListRouteForm.name);
      expect(
        view.container.querySelector(".dcf-crud-form-component")
      ).toBeTruthy();
    });

    await submitForm(view.container, "Saved through crud view");
    await waitFor(async () => {
      const records = await Repository.forModel(ListRouteForm)
        .select()
        .execute();
      expect(records.map((record) => record.name)).toContain(
        "Saved through crud view"
      );
    });
    const targetRecords = await Repository.forModel(ListRouteTarget)
      .select()
      .execute();
    expect(targetRecords.map((record) => record.name)).not.toContain(
      "Saved through crud view"
    );
  });

  it("resolves a list loader once across list rendering", async () => {
    const view = renderRoutes("/list-loader");
    await waitForListItems(view.container);
    expect(targetLoaderCalls).toBe(1);
    await navigateTo(
      "/list-loader/create",
      view.container,
      ".dcf-crud-form-component"
    );
    await navigateTo(
      "/list-loader/update",
      view.container,
      ".dcf-crud-form-component"
    );
    expect(targetLoaderCalls).toBe(1);
  });

  it("discards a loader result completed after param only navigation to CRUD mode", async () => {
    const view = renderRoutes("/delayed-list");
    await waitForUi(() => expect(delayedLoaderCalls).toBe(1));
    await navigateTo(
      "/delayed-list/create",
      view.container,
      ".dcf-crud-form-component"
    );
    completeDelayedLoader?.(ListRouteTarget);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(
      view.container.querySelector(".dcf-crud-form-component")
    ).toBeTruthy();
    expect(delayedLoaderCalls).toBe(1);
  });
});
