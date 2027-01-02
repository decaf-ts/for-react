/**
 * @module tests/unit/engine/contract/crud-form-read-hook.spec
 * @description Prevents duplicate child render hooks for non-form CRUD operations.
 * @summary Ported from the for-angular contract: a `@uichild` fieldset under a CRUD form
 * renders once in READ and UPDATE, and its `@uionrender` hook runs once per operation.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { Cascade, oneToMany, pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { Model, model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  uichild,
  uielement,
  uihandlers,
  uimodel,
  uionrender,
} from "@decaf-ts/ui-decorators";
import { registerDefaultComponents } from "../../../../src/lib/components/register-defaults";
import { getModelAndRepository } from "../../../../src/lib/engine/helpers";
import { provideDecafDbAdapter } from "../../../../src/lib/engine/providers";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { SessionRamAdapter } from "../../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository } from "../../../../src/lib/engine/types";
import {
  useRgxRenderable,
  type IRgxRenderableOptions,
} from "../../../../src/lib/hooks/useRgxRenderable";

/** @description Recorded operation of every render hook invocation. */
const renderCalls: string[] = [];

/** @description Handler class whose `render` hook records the node operation. */
class HookHandler {
  /**
   * @description Render hook called with the rendered node.
   * @param {{ props: Record<string, unknown> }} component - Rendered render node.
   * @return {void}
   */
  render(component: { props: Record<string, unknown> }): void {
    renderCalls.push(String(component.props["operation"]));
  }
}

/** @description Child model rendered inside the fieldset. */
@uimodel("", {})
@model()
class HookContractChild extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Displayed name. */
  @uielement("ngx-decaf-empty-state", { title: "name" })
  name!: string;

  constructor(args: ModelArg<HookContractChild> = {}) {
    super(args);
  }
}

/** @description CRUD form parent with a collection fieldset child and render hook. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class HookContractParent extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Collection child rendering through the fieldset. */
  @oneToMany(
    () => HookContractChild,
    { update: Cascade.CASCADE, delete: Cascade.CASCADE },
    true
  )
  @uichild(HookContractChild.name, "ngx-decaf-fieldset", { required: true }, true)
  @uionrender(() => HookHandler)
  category!: HookContractChild[];

  constructor(args: ModelArg<HookContractParent> = {}) {
    super(args);
  }
}

/** @description Records the node names whose render hooks fired. */
const nestedHookCalls: string[] = [];

/** @description Handler recording the node name of its render hook. */
class NestedHookHandler {
  /**
   * @description Records one render hook call.
   * @param {unknown} _component - Rendered node.
   * @param {unknown} name - Node name.
   * @return {void}
   */
  render(_component: unknown, name: unknown): void {
    nestedHookCalls.push(String(name));
  }
}

/** @description Grandchild model rendered inside a nested fieldset. */
@uimodel("", {})
@uihandlers({ render: NestedHookHandler })
@model()
class GrandchildHookModel extends Model {
  /** @description Grandchild text field. */
  @uielement("ngx-decaf-empty-state", { title: "grandchildText" })
  grandchildText!: string;

  constructor(args: ModelArg<GrandchildHookModel> = {}) {
    super(args);
  }
}

/** @description Nested child model carrying its own fieldset child. */
@uimodel("", {})
@uihandlers({ render: NestedHookHandler })
@model()
class NestedHookModel extends Model {
  /** @description Nested text field. */
  @uielement("ngx-decaf-empty-state", { title: "nestedText" })
  nestedText!: string;

  /** @description Grandchild fieldset with its own render handler. */
  @uichild(GrandchildHookModel.name, "ngx-decaf-fieldset", { required: true })
  grandchild!: GrandchildHookModel;

  constructor(args: ModelArg<NestedHookModel> = {}) {
    super(args);
  }
}

/** @description Parent form with a nested fieldset child. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class NestedHookParent extends Model {
  /** @description Parent title field. */
  @uielement("ngx-decaf-empty-state", { title: "title" })
  title!: string;

  /** @description Nested fieldset child rendered with its own handler. */
  @uichild(NestedHookModel.name, "ngx-decaf-fieldset", { required: true })
  nested!: NestedHookModel;

  constructor(args: ModelArg<NestedHookParent> = {}) {
    super(args);
  }
}

/** @description Host exposing the renderer hook surface to the contract. */
function HookContractHost({
  options,
}: {
  options: IRgxRenderableOptions;
}): React.ReactElement | null {
  const hook = useRgxRenderable(options);
  return hook.root ? <RgxNodeView node={hook.root} /> : null;
}

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

describe("CRUD form render hook contract", () => {
  let repository: DecafRepository<HookContractParent>;
  let loaded: HookContractParent;

  beforeAll(async () => {
    registerDefaultComponents();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "crud-form-read-hook-contract",
    });
    repository = getModelAndRepository("HookContractParent")!
      .repository as DecafRepository<HookContractParent>;
    await repository.create(
      new HookContractParent({
        id: 891,
        category: [
          new HookContractChild({ id: 1, name: "one" }),
          new HookContractChild({ id: 2, name: "two" }),
        ],
      })
    );
    loaded = (await repository.read(891)) as HookContractParent;
  });

  beforeEach(() => {
    renderCalls.length = 0;
  });

  it("runs nested fieldset render hooks once per rendered node", async () => {
    nestedHookCalls.length = 0;
    const view = render(
      <HookContractHost
        options={{
          model: new NestedHookParent({}),
          operation: OperationKeys.CREATE,
          notification: false,
        }}
      />
    );
    await waitFor(() =>
      expect(
        view.container.querySelector('[data-testid="crud-form"]')
      ).toBeTruthy()
    );
    await waitFor(() => expect(nestedHookCalls.length).toBeGreaterThan(0));
    await flush();
    await flush();
    expect(nestedHookCalls.slice().sort()).toEqual([
      "GrandchildHookModel",
      "NestedHookModel",
    ]);
    view.unmount();
  });

  it("QUIRK renders a @uichild fieldset once in READ and UPDATE", async () => {
    for (const operation of [OperationKeys.READ, OperationKeys.UPDATE]) {
      renderCalls.length = 0;
      const view = render(
        <HookContractHost
          options={{
            model: loaded,
            operation,
            modelId: 891,
            repository,
            notification: false,
          }}
        />
      );
      await waitFor(() => expect(renderCalls.length).toBeGreaterThan(0));
      await waitFor(() =>
        expect(
          view.container.querySelector('[data-testid="crud-form"]')
        ).toBeTruthy()
      );
      await flush();
      await flush();
      expect(renderCalls).toEqual([operation]);
      view.unmount();
    }
  });
});
