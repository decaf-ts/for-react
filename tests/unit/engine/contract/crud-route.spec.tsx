/**
 * @module tests/unit/engine/contract/crud-route.spec
 * @description End-to-end characterization: `toReactRoutes` -> React Router -> `DecafPage` ->
 * renderer, ported from the for-angular `crud-route-contract.spec.ts`.
 * @summary Drives real navigation through routes generated from a declarative config (default
 * page, RAM adapter): a CRUD route renders the LIST at its path and the CRUD FORM under
 * `:operation`; list view props override the page defaults.
 */
import React, { Suspense } from "react";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes } from "react-router-dom";
import { pk } from "@decaf-ts/core";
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
import * as CrudFormModule from "../../../../src/lib/components/crud-form/DecafCrudForm";
import * as ListModule from "../../../../src/lib/components/list/DecafList";
import { provideDecafDbAdapter } from "../../../../src/lib/engine/providers";
import {
  renderReactRoutes,
  toReactRoutes,
  type IDcfUiRouteConfig,
} from "../../../../src/lib/engine/routes";
import { SessionRamAdapter } from "../../../../src/lib/engine/SessionRamAdapter";
import { RgxServicesProvider } from "../../../../src/lib/services/RgxContext";

/** @description CRUD model with list mode used by the generated routes. */
@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
class CrudRouteThing extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required name, shown as the item title. */
  @required()
  @uilistprop("title")
  @uielement("ngx-decaf-crud-field", { label: "name", type: "text" })
  name!: string;

  constructor(args: ModelArg<CrudRouteThing> = {}) {
    super(args);
  }
}

const routeConfigs: IDcfUiRouteConfig[] = [
  { path: "Things", model: CrudRouteThing },
  {
    path: "ThingsWithViews",
    model: CrudRouteThing,
    views: { list: { tag: "ngx-decaf-list", props: { createButton: false } } },
  },
];

describe("crud route contract — routes to page to renderer", () => {
  let listSpy: jest.SpyInstance;
  let formSpy: jest.SpyInstance;
  let routes: ReturnType<typeof toReactRoutes>;

  beforeAll(() => {
    listSpy = jest.spyOn(ListModule, "DecafList");
    formSpy = jest.spyOn(CrudFormModule, "DecafCrudForm");
    registerDefaultComponents();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "crud-route-contract",
    });
    routes = toReactRoutes(routeConfigs);
  });

  afterAll(() => {
    listSpy.mockRestore();
    formSpy.mockRestore();
  });

  beforeEach(() => {
    listSpy.mockClear();
    formSpy.mockClear();
  });

  /**
   * @description Renders the generated routes at one URL and waits for the page tree.
   * @param {string} url - Target URL.
   * @return {HTMLElement} The render container.
   */
  function renderAt(url: string): HTMLElement {
    const view = render(
      <RgxServicesProvider>
        <MemoryRouter initialEntries={[url]}>
          <Suspense fallback={null}>
            <Routes>{renderReactRoutes(routes)}</Routes>
          </Suspense>
        </MemoryRouter>
      </RgxServicesProvider>
    );
    return view.container;
  }

  /**
   * @description Navigates and lets the lazy page and its async tree settle.
   * @param {string} url - Target URL.
   * @return {Promise<HTMLElement>} The render container once a list or form appears.
   */
  async function go(url: string): Promise<HTMLElement> {
    const container = renderAt(url);
    await waitFor(() =>
      expect(
        container.querySelector(
          ".dcf-list-component, .dcf-crud-form-component"
        )
      ).toBeTruthy()
    );
    return container;
  }

  /** @description Reads the latest rendered list props. */
  function listProps(): Record<string, unknown> {
    const call = listSpy.mock.calls[listSpy.mock.calls.length - 1];
    return (call?.[0] ?? {}) as Record<string, unknown>;
  }

  it("the CRUD route path renders the LIST and no form", async () => {
    const container = await go("/Things");
    expect(container.querySelector(".dcf-list-component")).toBeTruthy();
    expect(container.querySelector(".dcf-crud-form-component")).toBeNull();
  });

  it("operation renders the CRUD FORM through the model uimodel tag and no list", async () => {
    const container = await go("/Things/create");
    expect(container.querySelector(".dcf-crud-form-component")).toBeTruthy();
    expect(container.querySelector(".dcf-list-component")).toBeNull();
  });

  it("the page list receives the default list props createButton true and infinite", async () => {
    await go("/Things");
    const props = listProps();
    expect(props["createButton"]).toBe(true);
    expect(props["type"]).toBe("infinite");
  });

  it("views list props overrides the default createButton value", async () => {
    await go("/ThingsWithViews");
    expect(listProps()["createButton"]).toBe(false);
    expect(formSpy).not.toHaveBeenCalled();
  });
});
