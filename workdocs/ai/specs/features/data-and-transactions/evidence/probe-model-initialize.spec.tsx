/**
 * @module evidence/probe-model-initialize
 * @description Review probe: useRgxModel exposes its own `data` state and never syncs the
 * repository hook's `initialize()` result into it.
 */
import { act, renderHook } from "@testing-library/react";
import { Condition, pk } from "@decaf-ts/core";
import { Model, model, required, type ModelArg } from "@decaf-ts/decorator-validation";
import { provideDecafDbAdapter } from "../../../../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../../../../src/lib/engine/SessionRamAdapter";
import { getModelAndRepository } from "../../../../../../src/lib/engine/helpers";
import { useRgxModel } from "../../../../../../src/lib/hooks/useRgxModel";
import type { DecafRepository } from "../../../../../../src/lib/engine/types";

@model()
class ProbeModelInitRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<ProbeModelInitRecord> = {}) {
    super(args);
  }
}

describe("probe model initialize", () => {
  let repository: DecafRepository<ProbeModelInitRecord>;

  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "probe-model-init",
    });
    repository = getModelAndRepository("ProbeModelInitRecord")!
      .repository as DecafRepository<ProbeModelInitRecord>;
    await repository.create(new ProbeModelInitRecord({ id: 3, name: "three" }));
  });

  it("surfaces data after initialize", async () => {
    const { result } = renderHook(() =>
      useRgxModel({
        modelName: "ProbeModelInitRecord",
        filter: Condition.attribute<ProbeModelInitRecord>("id" as keyof ProbeModelInitRecord) as never,
        modelId: 3,
        notification: false,
      })
    );
    await act(async () => result.current.initialize());
    // eslint-disable-next-line no-console
    console.log("MODEL_DATA_AFTER_INITIALIZE", JSON.stringify(result.current.data));
    expect(result.current.data).toMatchObject([{ id: 3, name: "three" }]);
  });
});
