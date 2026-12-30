/**
 * @module tests/unit/engine/contract/list-model-handlers.spec
 * @description Contract for model and request handlers on model-driven lists and CRUD roots
 * (ported from for-angular `list-model-handlers-contract.spec.ts` at the `DecafRenderer`
 * `handlers` boundary).
 * @summary Pins model handlers on model-driven list roots, CRUD form preservation, request
 * handler precedence on list nodes and direct-tag exclusion. R15 owns the generated-route
 * transport proof.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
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
import { DecafRenderer } from "../../../../src/lib/components/renderer/DecafRenderer";
import { provideDecafDbAdapter } from "../../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../../src/lib/engine/SessionRamAdapter";

const modelRenderCalls: unknown[] = [];
const routeRenderCalls: unknown[] = [];

/** @description Model render hook for model-driven roots. */
class ModelRenderProbe {
  /**
   * @description Render hook called when the list or form node mounts.
   * @param {unknown} component - Rendered node.
   * @param {unknown} name - Node name.
   * @return {void}
   */
  render(_component: unknown, name: unknown): void {
    modelRenderCalls.push(name);
  }
}

/** @description Request render hook; it must override the model render handler. */
class RouteRenderProbe {
  /**
   * @description Render hook supplied through the renderer `handlers` input.
   * @param {unknown} component - Rendered node.
   * @param {unknown} name - Node name.
   * @return {void}
   */
  render(_component: unknown, name: unknown): void {
    routeRenderCalls.push(name);
  }
}

/** @description Model carrying list and CRUD decorations plus one model render handler. */
@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
@uihandlers({ render: ModelRenderProbe })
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

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

describe("model handlers on list container contract", () => {
  beforeAll(() => {
    registerDefaultComponents();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "list-model-handlers-contract",
    });
  });

  beforeEach(() => {
    modelRenderCalls.length = 0;
    routeRenderCalls.length = 0;
  });

  it("passes model handlers to a list rendered through the renderer", async () => {
    render(<DecafRenderer model={new ListHandlerModel()} notification={false} />);
    await waitFor(() => expect(modelRenderCalls.length).toBeGreaterThan(0));
    expect(modelRenderCalls).toEqual([""]);
  });

  it("keeps model handlers on the crud form", async () => {
    render(
      <DecafRenderer
        model={new ListHandlerModel()}
        operation={OperationKeys.CREATE}
        notification={false}
      />
    );
    await waitFor(() => expect(modelRenderCalls.length).toBeGreaterThan(0));
  });

  it("lets request handlers override matching model handlers on the list node", async () => {
    render(
      <DecafRenderer
        model={new ListHandlerModel()}
        handlers={{ render: RouteRenderProbe }}
        notification={false}
      />
    );
    await waitFor(() => expect(routeRenderCalls.length).toBeGreaterThan(0));
    await flush();
    expect(routeRenderCalls.length).toBeGreaterThan(0);
    expect(modelRenderCalls).toEqual([]);
  });

  it("renders an explicit list tag as a direct component without model handlers", async () => {
    const view = render(
      <DecafRenderer
        tag="ngx-decaf-list"
        props={{ model: new ListHandlerModel() }}
        notification={false}
      />
    );
    await waitFor(() =>
      expect(view.container.querySelector(".dcf-list-component")).toBeTruthy()
    );
    await flush();
    expect(modelRenderCalls).toEqual([]);
  });
});
