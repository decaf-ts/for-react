/**
 * @module tests/unit/engine/contract/renderer-update-read.spec
 * @description Prevents UPDATE transactions from rereading a record already loaded by the renderer.
 * @summary Ported from the for-angular `renderer-update-read-contract.spec.ts` with the shared
 * fixture form. The renderer loads the record once, the fixture form submits an UPDATE
 * through `node.emit("SubmitEvent", ...)` and the repository receives one `update` call.
 * The repository reports two `read` calls: the renderer load plus the core
 * `Repository.updatePrefix` validation read (`applyUpdateValidation` defaults to true in
 * `@decaf-ts/core`); the transaction handler adds no existence read of its own (which would
 * raise the count to three). The hook and host `modelId` become the persisted id.
 */
import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  model,
  Model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uielement, uimodel } from "@decaf-ts/ui-decorators";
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

/** @description Model rendered and updated through the fixture form. */
@uimodel(FIXTURE_FORM_TAG, {})
@model()
class RendererUpdateReadModel extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Required plain name. */
  @required()
  @uielement(FIXTURE_FIELD_TAG, { label: "name", type: "text" })
  name!: string;

  constructor(args: ModelArg<RendererUpdateReadModel> = {}) {
    super(args);
  }
}

/**
 * @description Host exposing the renderer hook surface to the contract.
 * @param props - Hook options and hook observer.
 * @return {React.ReactElement | null} The rendered form, or `null` while pending.
 */
function RendererUpdateReadHost({
  options,
  onHook,
}: {
  options: IRgxRenderableOptions;
  onHook: (hook: IRgxRenderable) => void;
}): React.ReactElement | null {
  const hook = useRgxRenderable(options);
  onHook(hook);
  return hook.root ? <RgxNodeView node={hook.root} /> : null;
}

describe("renderer UPDATE read contract", () => {
  let repository: DecafRepository<RendererUpdateReadModel>;

  beforeAll(async () => {
    registerRendererFixtures();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "renderer-update-read-contract",
    });
    repository = getModelAndRepository("RendererUpdateReadModel")!
      .repository as DecafRepository<RendererUpdateReadModel>;
    await repository.create(
      new RendererUpdateReadModel({ id: 1, name: "before" })
    );
  });

  it("loads once and skips the UPDATE existence read when submit has that record loaded", async () => {
    const read = jest.spyOn(repository, "read");
    const update = jest.spyOn(repository, "update");
    let latest: IRgxRenderable | undefined;
    const { container } = render(
      <RendererUpdateReadHost
        options={{
          model: RendererUpdateReadModel.name,
          repository,
          tag: FIXTURE_FORM_TAG,
          operation: OperationKeys.UPDATE,
          modelId: 1,
          notification: false,
        }}
        onHook={(hook) => {
          latest = hook;
        }}
      />
    );
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(container.querySelector("[data-submit]")).toBeTruthy()
    );

    fireEvent.click(container.querySelector("[data-submit]") as HTMLButtonElement);
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(latest?.modelId).toBe(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await waitFor(() => expect(latest?.host.props["modelId"]).toBe(1));
    expect(read).toHaveBeenCalledTimes(2);
  });
});
