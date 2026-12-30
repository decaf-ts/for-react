/**
 * @module tests/unit/engine/contract/page-component-selection.spec
 * @description Contract for model-owned page renderer selection, ported from the for-angular
 * `page-component-selection-contract.spec.ts`.
 * @summary Without a view tag, the engine selects the list container from model support. A view
 * tag overrides that selection without a generated route `component` key.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { pk } from "@decaf-ts/core";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uilistmodel, uimodel } from "@decaf-ts/ui-decorators";
import { registerDefaultComponents } from "../../../../src/lib/components/register-defaults";
import * as RendererModule from "../../../../src/lib/components/renderer/DecafRenderer";
import {
  DecafPage,
  type DecafPageProps,
} from "../../../../src/lib/components/page/DecafPage";
import { RgxServicesProvider } from "../../../../src/lib/services/RgxContext";

/** @description CRUD model with list mode used by the page selection contract. */
@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
class PageSelectionModel extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required name. */
  @required()
  name!: string;

  constructor(args: ModelArg<PageSelectionModel> = {}) {
    super(args);
  }
}

describe("page model selection contract", () => {
  let rendererSpy: jest.SpyInstance;

  beforeAll(() => {
    rendererSpy = jest.spyOn(RendererModule, "DecafRenderer");
    registerDefaultComponents();
  });

  afterAll(() => {
    rendererSpy.mockRestore();
  });

  beforeEach(() => {
    rendererSpy.mockClear();
  });

  /**
   * @description Renders `DecafPage` directly with route-bound page inputs.
   * @param {DecafPageProps} props - Page inputs.
   * @return {Promise<HTMLElement>} The render container.
   */
  async function renderPage(props: DecafPageProps): Promise<HTMLElement> {
    const view = render(
      <RgxServicesProvider>
        <MemoryRouter initialEntries={["/PageSelection"]}>
          <DecafPage {...props} />
        </MemoryRouter>
      </RgxServicesProvider>
    );
    await waitFor(() =>
      expect(
        view.container.querySelector(
          ".dcf-list-component, .dcf-crud-form-component, .dcf-card"
        )
      ).toBeTruthy()
    );
    return view.container;
  }

  /** @description Props of the last page renderer call. */
  function rendererProps(): Record<string, unknown> {
    const calls = rendererSpy.mock.calls.filter((call) => {
      const props = (call[0] ?? {}) as Record<string, unknown>;
      const globals = props["globals"] as Record<string, unknown> | undefined;
      return !!globals && ("type" in globals || "operation" in globals);
    });
    const call = calls[calls.length - 1] ?? rendererSpy.mock.calls.at(-1);
    return (call?.[0] ?? {}) as Record<string, unknown>;
  }

  it("lets model support select the default list container without a route component pin", async () => {
    const container = await renderPage({
      modelName: PageSelectionModel.name,
      route: "/PageSelection",
    });
    expect(rendererProps()["tag"]).toBeUndefined();
    expect(container.querySelector(".dcf-list-component")).toBeTruthy();
    expect(container.querySelector(".dcf-crud-form-component")).toBeNull();
  });

  it("forwards the optional list tag override and retains model props", async () => {
    const container = await renderPage({
      modelName: PageSelectionModel.name,
      views: {
        list: { tag: "ngx-decaf-card", props: { className: "view-tag" } },
      },
      route: "/PageSelection",
    });
    expect(rendererProps()["tag"]).toBe("ngx-decaf-card");
    expect(container.querySelector(".view-tag")).toBeTruthy();
    expect(container.querySelector(".dcf-list-component")).toBeNull();
  });

  it("renders a supplied model instance through the engine-owned list selection", async () => {
    const container = await renderPage({
      model: new PageSelectionModel({ id: 1, name: "one" }),
    });
    expect(container.querySelector(".dcf-list-component")).toBeTruthy();
  });
});
